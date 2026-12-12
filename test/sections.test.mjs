import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Readable } from "node:stream";
import test from "node:test";

const moduleUrl = new URL("../sections.js", import.meta.url).href;

async function harness(workspaceRegistry) {
  const profile = mkdtempSync(join(tmpdir(), "dsh-workspace-studio-"));
  const handlers = [];
  const ctx = {
    connection: { admit: () => ({ peer: { principal: { kind: "owner" } } }) },
    logger: { warn() {} },
    effect(fn) {
      const dispose = fn();
      return typeof dispose === "function" ? dispose : () => {};
    },
    get(name) {
      if (name === "webServer") {
        return {
          register(options) {
            handlers.push(options);
            return () => {};
          }
        };
      }
      if (name === "profileContext") return { dir: profile };
      if (name === "workspaceRegistry") return workspaceRegistry;
      return undefined;
    }
  };
  const module = await import(moduleUrl);
  module.apply(ctx);
  const handler = handlers.find((item) => item.path.endsWith("/sections"))?.handler;
  const branchHandler = handlers.find((item) => item.path.endsWith("/branch"))?.handler;
  const attach = handlers.find((item) => item.path.endsWith("/attach"))?.handler;
  const undo = handlers.find((item) => item.path.endsWith("/organizer/undo"))?.handler;
  const organizer = handlers.find((item) => item.path.endsWith("/workspace-studio/organizer"))?.handler;
  assert.equal(typeof handler, "function");
  assert.equal(typeof branchHandler, "function");
  assert.equal(typeof attach, "function");
  assert.equal(typeof undo, "function");
  assert.equal(typeof organizer, "function");
  return {
    handler,
    branchHandler,
    attach,
    undo,
    organizer,
    profile,
    storePath: join(profile, "plugin-data", "dsh-workspace-studio", "sections.json"),
    branchesPath: join(profile, "plugin-data", "dsh-workspace-studio", "branches.json"),
    logPath: join(profile, "plugin-data", "dsh-workspace-studio", "organizer-log.json")
  };
}

function request(method, body, url = "/api/workspace-studio/sections") {
  const stream = Readable.from(body === undefined ? [] : [Buffer.from(body)]);
  stream.method = method;
  stream.url = url;
  return stream;
}

function response() {
  let code = 0;
  let text = "";
  return {
    writeHead(value) {
      code = value;
    },
    end(value) {
      text += value ?? "";
    },
    get result() {
      return { code, text };
    }
  };
}

const validPlan = {
  version: 1,
  sections: [
    { id: "pinned", name: "Pinned", icon: "📌", color: "#4D6BFE", ids: [] },
    { id: "plugins", name: "DSH Plugins", icon: "", color: "", ids: ["plugins-a"] }
  ],
  collapsed: ["pinned", "pinned", "missing"],
  rules: [{ id: "rule-1", pattern: "Deepseek Plugins", sectionId: "plugins" }]
};

test("normalizes and persists appearance, collapse, and rules", async () => {
  const { handler, storePath } = await harness();
  const post = response();
  await handler(request("POST", JSON.stringify(validPlan)), post);
  assert.equal(post.result.code, 200);

  const stored = JSON.parse(readFileSync(storePath, "utf8"));
  assert.deepEqual(stored.collapsed, ["pinned"]);
  assert.equal(stored.sections[0].icon, "📌");
  assert.equal(stored.sections[0].color, "#4d6bfe");
  assert.deepEqual(stored.rules, validPlan.rules);

  const get = response();
  await handler(request("GET"), get);
  assert.equal(get.result.code, 200);
  assert.deepEqual(JSON.parse(get.result.text).collapsed, ["pinned"]);
});

test("rejects malformed colours", async () => {
  const { handler } = await harness();
  const plan = structuredClone(validPlan);
  plan.sections[0].color = "blue";
  const post = response();
  await handler(request("POST", JSON.stringify(plan)), post);
  assert.equal(post.result.code, 400);
  assert.match(post.result.text, /invalid colour/);
});

test("rejects rules that name an unknown section", async () => {
  const { handler } = await harness();
  const plan = structuredClone(validPlan);
  plan.rules = [{ id: "rule-1", pattern: "x", sectionId: "missing" }];
  const post = response();
  await handler(request("POST", JSON.stringify(plan)), post);
  assert.equal(post.result.code, 400);
  assert.match(post.result.text, /unknown section/);
});


test("host places a forked child directly after its parent", async () => {
  const ids = ["session-child", "session-parent", "session-tail"];
  const workspace = {
    workspaceId: "workspace-1",
    sessionIds: ids,
    async insertSessionBefore(sessionId, beforeSessionId) {
      const from = ids.indexOf(sessionId);
      if (from < 0) throw new Error("not a member");
      ids.splice(from, 1);
      const to = beforeSessionId === undefined ? ids.length : ids.indexOf(beforeSessionId);
      ids.splice(to < 0 ? ids.length : to, 0, sessionId);
    }
  };
  const { branchHandler, branchesPath } = await harness({ list: () => [workspace] });
  const post = response();
  await branchHandler(request("POST", JSON.stringify({
    childId: "session-child",
    parentId: "session-parent"
  })), post);
  assert.equal(post.result.code, 200);
  assert.deepEqual(ids, ["session-parent", "session-child", "session-tail"]);
  assert.deepEqual(JSON.parse(readFileSync(branchesPath, "utf8")), {
    "session-child": "session-parent"
  });
});

test("attaches an ungrouped session by its cwd", async () => {
  const cwd = mkdtempSync(join(tmpdir(), "dsh-attach-"));
  const attached = [];
  const workspace = {
    id: "ws-1",
    path: cwd,
    sessionIds: [],
    async attachSession(id) {
      attached.push(id);
      this.sessionIds.push(id);
    }
  };
  const { attach } = await harness({ list: () => [workspace] });
  const post = response();
  await attach(request("POST", JSON.stringify({ sessionId: "session-child", cwd })), post);
  assert.equal(post.result.code, 200);
  assert.deepEqual(attached, ["session-child"]);
  assert.match(post.result.text, /"workspaceId":"ws-1"/);
});

test("rejects attach for a path with no workspace", async () => {
  const cwd = mkdtempSync(join(tmpdir(), "dsh-no-workspace-"));
  const { attach } = await harness({ list: () => [] });
  const post = response();
  await attach(request("POST", JSON.stringify({ sessionId: "session-child", cwd })), post);
  assert.equal(post.result.code, 404);
});

test("client widens the Workspaces action strip so Add workspace is not clipped", () => {
  const source = readFileSync(new URL("../client.js", import.meta.url), "utf8");
  const rule = source
    .split("\n")
    .find((line) => line.includes("data-sidebar-workspace-header") && line.includes("max-width:92px"));
  assert.ok(rule, "expected a header action-strip rule scoped to the host Workspaces header");
  assert.match(rule, /:has\(> \.dsh-sec-edit:not\(\[hidden\]\)\)/);
  assert.match(rule, /:not\(\[class\*="headerActionsHidden"\]\)/);
  assert.match(source, /\.dsh-sec-edit\[hidden\]\{display:none\}/);
});

test("client reorders the list by moving rows instead of replacing them", () => {
  const source = readFileSync(new URL("../client.js", import.meta.url), "utf8");
  assert.doesNotMatch(source, /list\.replaceChildren\(/, "replacing the list detaches every row and drops hover, focus and the title marquee");
  assert.match(source, /function reorderChildren\(list, desired\)/);
  assert.match(source, /reorderChildren\(list, desired\);/);
});

test("a fork chip rewrites its markup only when the rendered count changes", () => {
  const source = readFileSync(new URL("../client.js", import.meta.url), "utf8");
  const body = source.slice(source.indexOf("function ensureForkChip"), source.indexOf("function nestBranchRows"));
  assert.match(body, /forkChipMarkup\.get\(chip\) !== markup/, "the markup write must be guarded");
  const guard = body.indexOf("forkChipMarkup.get(chip) !== markup");
  const write = body.indexOf("chip.innerHTML = markup");
  assert.ok(guard !== -1 && write > guard, "innerHTML must only be assigned inside the guard");
  assert.match(body, /forkChipMarkup\.set\(chip, markup\)/);
});

test("remembered fork links survive a cold sessions snapshot", () => {
  const source = readFileSync(new URL("../client.js", import.meta.url), "utf8");
  const body = source.slice(source.indexOf("function collectBranchCounts"), source.indexOf("function collectRunningCounts"));
  const guard = body.indexOf("if (present.size === 0) return counts;");
  const prune = body.indexOf("branchIds.delete(id)");
  assert.ok(guard !== -1, "an empty sessions store must not be treated as the truth");
  assert.ok(prune !== -1 && guard < prune, "the guard must run before any branch id is pruned");
});

test("the design B fork caret reserves its box so hover cannot reflow the title", () => {
  const source = readFileSync(new URL("../client.js", import.meta.url), "utf8");
  const rule = source
    .split("\n")
    .find((line) => line.includes('data-dsh-fork-design="B"') && line.includes(".dsh-fork-caret{"));
  assert.ok(rule, "expected the design B caret rule");
  assert.match(rule, /visibility:hidden/);
  assert.doesNotMatch(rule, /display:none/, "display:none reflows the row when the caret appears on hover");
});

test("the fork anchor is identified by its single session row, not by child count", () => {
  const source = readFileSync(new URL("../client.js", import.meta.url), "utf8");
  const body = source.slice(source.indexOf("function forkItemOf"), source.indexOf("function readForkCollapsed"));
  assert.match(body, /querySelectorAll\('\[data-row-key\^="session:"\]'\)\.length === 1/);
  assert.doesNotMatch(
    body,
    /childElementCount === 1/,
    "the hover card appends a status span to the anchor, so child count changes mid-hover and flips the fork order",
  );
});

test("header badges only write changed text so the observer cannot self-trigger", () => {
  const source = readFileSync(new URL("../client.js", import.meta.url), "utf8");
  const body = source.slice(source.indexOf("function headerFor"), source.indexOf("function setGroupVisible"));
  assert.doesNotMatch(
    body,
    /\.textContent\s*=/,
    "every textContent write replaces the text node, which the body observer answers with another apply pass",
  );
  assert.match(body, /setText\(activity, /);
  assert.match(body, /setText\(branchBadge, /);
});

test("a save from a stale revision is refused", async () => {
  const { handler } = await harness();
  const first = response();
  await handler(request("POST", JSON.stringify(validPlan)), first);
  assert.equal(first.result.code, 200);
  const firstRevision = JSON.parse(first.result.text).revision;
  assert.equal(typeof firstRevision, "string");

  const second = response();
  await handler(
    request("POST", JSON.stringify(validPlan), "/api/workspace-studio/sections?revision=" + encodeURIComponent(firstRevision)),
    second
  );
  assert.equal(second.result.code, 200);
  const secondRevision = JSON.parse(second.result.text).revision;
  assert.notEqual(secondRevision, firstRevision, "every write must mint a new revision");

  const stale = response();
  await handler(
    request("POST", JSON.stringify(validPlan), "/api/workspace-studio/sections?revision=" + encodeURIComponent(firstRevision)),
    stale
  );
  assert.equal(stale.result.code, 409);
  assert.equal(JSON.parse(stale.result.text).code, "stale-revision");

  const fresh = response();
  await handler(
    request("POST", JSON.stringify(validPlan), "/api/workspace-studio/sections?revision=" + encodeURIComponent(secondRevision)),
    fresh
  );
  assert.equal(fresh.result.code, 200);
});

test("the plan response carries the revision the client must save from", async () => {
  const { handler } = await harness();
  const post = response();
  await handler(request("POST", JSON.stringify(validPlan)), post);
  const get = response();
  await handler(request("GET"), get);
  assert.equal(get.result.code, 200);
  assert.equal(JSON.parse(get.result.text).revision, JSON.parse(post.result.text).revision);
});

const undoBeforePlan = {
  version: 1,
  sections: [{ id: "pinned", name: "Pinned", icon: "", color: "", ids: ["w1"] }],
  collapsed: [],
  rules: []
};
const undoAfterPlan = {
  version: 1,
  sections: [
    { id: "pinned", name: "Pinned", icon: "", color: "", ids: ["w1"] },
    { id: "plugins", name: "Plugins", icon: "", color: "", ids: ["w2"] }
  ],
  collapsed: ["plugins"],
  rules: []
};

function undoLog(before, after) {
  return {
    version: 1,
    entries: [
      {
        id: "run-1",
        at: new Date().toISOString(),
        trigger: "manual",
        status: "applied",
        summary: "test pass",
        changes: [],
        provider: "test",
        model: "test",
        durationMs: 1,
        tokens: null,
        before,
        after,
        undoneAt: null
      }
    ]
  };
}

function undoRequest(body) {
  return request("POST", JSON.stringify(body), "/api/workspace-studio/organizer/undo");
}

test("undo restores a pass only while the plan still matches it", async () => {
  const { handler, undo, logPath } = await harness();
  const applied = response();
  await handler(request("POST", JSON.stringify(undoAfterPlan)), applied);
  assert.equal(applied.result.code, 200);
  mkdirSync(join(logPath, ".."), { recursive: true });
  writeFileSync(logPath, JSON.stringify(undoLog(undoBeforePlan, undoAfterPlan)));

  const undone = response();
  await undo(undoRequest({ id: "run-1" }), undone);
  assert.equal(undone.result.code, 200);
  const after = JSON.parse(readFileSync(logPath, "utf8")).entries[0];
  assert.notEqual(after.undoneAt, null);

  const get = response();
  await handler(request("GET"), get);
  assert.deepEqual(JSON.parse(get.result.text).sections, undoBeforePlan.sections);
});

test("undo refuses to revert a pass that newer changes replaced", async () => {
  const { handler, undo, logPath } = await harness();
  const applied = response();
  await handler(request("POST", JSON.stringify(undoAfterPlan)), applied);
  const newer = response();
  await handler(request("POST", JSON.stringify(undoBeforePlan)), newer);
  assert.equal(newer.result.code, 200);
  mkdirSync(join(logPath, ".."), { recursive: true });
  writeFileSync(logPath, JSON.stringify(undoLog(undoBeforePlan, undoAfterPlan)));

  const refused = response();
  await undo(undoRequest({ id: "run-1" }), refused);
  assert.equal(refused.result.code, 409);
  assert.match(JSON.parse(refused.result.text).error, /changed after that pass/);

  const get = response();
  await handler(request("GET"), get);
  assert.deepEqual(JSON.parse(get.result.text).sections, undoBeforePlan.sections);

  const again = response();
  await undo(undoRequest({ id: "run-1" }), again);
  assert.equal(again.result.code, 409, "a refused undo must not mark the entry undone");
});

test("toggling a section persists through the plan save queue", () => {
  const source = readFileSync(new URL("../client.js", import.meta.url), "utf8");
  const toggle = source.slice(source.indexOf("function toggle(id)"), source.indexOf("function orderMatches"));
  assert.match(toggle, /persistCollapsed\(\)/);
  assert.doesNotMatch(toggle, /writeCollapsed\(/, "localStorage alone is overwritten by the next plan load");
});

test("disposing the section layer removes fork decoration and the open menu", () => {
  const source = readFileSync(new URL("../client.js", import.meta.url), "utf8");
  const start = source.slice(source.indexOf("function start(ctx)"), source.indexOf("const inject = ["));
  assert.match(start, /undecorateBranchRows\(list\)/);
  assert.match(start, /closeSectionMenu\(\)/);
});

test("the section layer leaves workspace drags to the tree view", () => {
  const source = readFileSync(new URL("../client.js", import.meta.url), "utf8");
  const drag = source.slice(source.indexOf("function onSidebarDragStart"), source.indexOf("function onSidebarDragOver"));
  assert.match(drag, /workspaceViewMode\(boundList\) === "tree"/);
});

test("the fork rail survives an empty section plan", () => {
  const source = readFileSync(new URL("../client.js", import.meta.url), "utf8");
  const empty = source.slice(
    source.indexOf("if (plan.sections.length === 0)"),
    source.indexOf("const desired = [];")
  );
  assert.match(empty, /decorateBranchRows\(list\)/);
  assert.match(empty, /nestBranchRows\(list\)/);
});

test("editor saves go through the plan save queue and notice rule edits", () => {
  const source = readFileSync(new URL("../client.js", import.meta.url), "utf8");
  const save = source.slice(source.indexOf("async function saveEditor"), source.indexOf("async function resetEditor"));
  assert.match(save, /planSaveChain\.then\(\(\) => savePlan\(plan\)\)/);
  assert.match(save, /rules: previous\.rules/);
});

test("a corrupt organizer.json is kept instead of being replaced with defaults", async () => {
  const { organizer, profile } = await harness();
  const directory = join(profile, "plugin-data", "dsh-workspace-studio");
  mkdirSync(directory, { recursive: true });
  const file = join(directory, "organizer.json");
  writeFileSync(file, "{not json");
  const get = response();
  await organizer(request("GET", undefined, "/api/workspace-studio/organizer"), get);
  assert.equal(get.result.code, 200);
  assert.equal(readFileSync(file, "utf8"), "{not json");
});
