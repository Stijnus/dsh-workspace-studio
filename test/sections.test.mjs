import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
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
  assert.equal(typeof handler, "function");
  assert.equal(typeof branchHandler, "function");
  assert.equal(typeof attach, "function");
  return {
    handler,
    branchHandler,
    attach,
    profile,
    storePath: join(profile, "plugin-data", "dsh-workspace-studio", "sections.json"),
    branchesPath: join(profile, "plugin-data", "dsh-workspace-studio", "branches.json")
  };
}

function request(method, body) {
  const stream = Readable.from(body === undefined ? [] : [Buffer.from(body)]);
  stream.method = method;
  stream.url = "/api/workspace-studio/sections";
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
