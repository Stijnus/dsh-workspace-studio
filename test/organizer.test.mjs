import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Readable } from "node:stream";
import test from "node:test";

import {
  MAX_SECTION_NAME,
  ORGANIZER_MAX_TOKENS,
  buildOrganizerPlan,
  buildOrganizerPrompt,
  describeChanges,
  diffPlans,
  mergeOrganizerSettings,
  normalizeOrganizerConfig,
  normalizeOrganizerLog,
  organizerNextRunAt,
  organizerWaitingForChanges,
  parseOrganizerReply,
  workspaceFingerprint
} from "../organizer.js";

const workspaces = [
  { id: "ws-a", title: "Alpha", path: "/tmp/alpha", sessions: 2 },
  { id: "ws-b", title: "Beta", path: "/tmp/beta", sessions: 0 },
  { id: "ws-c", title: "Gamma", path: "/tmp/gamma", sessions: 0 }
];

const basePlan = {
  version: 1,
  sections: [
    { id: "pinned", name: "Pinned", icon: "📌", color: "#4d6bfe", ids: ["ws-a"] },
    { id: "plugins", name: "DSH Plugins", icon: "", color: "", ids: ["ws-b"] }
  ],
  collapsed: ["pinned"],
  rules: [{ id: "rule-1", pattern: "Alpha", sectionId: "pinned" }]
};

const appliedReply = {
  summary: "Filed Gamma with the plugins.",
  sections: [
    { id: "pinned", name: "Pinned", icon: "📌", color: "#4d6bfe", workspaceIds: ["ws-a"] },
    { id: "plugins", name: "DSH plugins", icon: "🔌", color: "#4d6bfe", workspaceIds: ["ws-b", "ws-c"] }
  ]
};

const noopReply = {
  summary: "Already tidy.",
  sections: [
    { id: "pinned", name: "Pinned", icon: "📌", color: "#4d6bfe", workspaceIds: ["ws-a"] },
    { id: "plugins", name: "DSH Plugins", icon: "", color: "", workspaceIds: ["ws-b"] }
  ]
};

test("organizer settings clamp the cadence and default to enabled", () => {
  const defaults = normalizeOrganizerConfig(null, Date.parse("2026-12-07T10:00:00Z"));
  assert.equal(defaults.enabled, true);
  assert.equal(defaults.intervalMinutes, 360);
  assert.equal(defaults.protectPinned, true);
  assert.equal(defaults.installedAt, "2026-12-07T10:00:00.000Z");
  assert.equal(organizerNextRunAt(defaults), "2026-12-07T16:00:00.000Z");

  const clamped = normalizeOrganizerConfig({ enabled: false, intervalMinutes: 5, protectPinned: false });
  assert.equal(clamped.enabled, false);
  assert.equal(clamped.intervalMinutes, 60);
  assert.equal(clamped.protectPinned, false);
  assert.equal(organizerNextRunAt(clamped), null);

  const slow = normalizeOrganizerConfig({ intervalMinutes: 10_000 });
  assert.equal(slow.intervalMinutes, 1440);

  const merged = mergeOrganizerSettings(
    { ...defaults, lastSignature: "a".repeat(64) },
    { protectPinned: false },
    Date.parse("2026-12-07T10:00:00Z")
  );
  assert.equal(merged.protectPinned, false);
  assert.equal(merged.lastSignature, null);
});

test("the prompt marks Pinned as locked and lists every workspace", () => {
  const prompt = buildOrganizerPrompt({ plan: basePlan, workspaces, protectPinned: true });
  const payload = JSON.parse(prompt.user);
  assert.equal(payload.sections[0].locked, true);
  assert.equal(payload.sections[1].locked, undefined);
  assert.deepEqual(payload.workspaces.map((workspace) => workspace.id), ["ws-a", "ws-b", "ws-c"]);
  assert.deepEqual(payload.rules, [{ pattern: "Alpha", sectionId: "pinned" }]);
  assert.match(prompt.system, /exactly one JSON object/);
  assert.match(prompt.system, /Auto-placement rules/);

  const unlocked = buildOrganizerPrompt({ plan: basePlan, workspaces, protectPinned: false });
  assert.equal(JSON.parse(unlocked.user).sections[0].locked, undefined);
});

test("parses a fenced or plain JSON reply and rejects junk", () => {
  const fenced = parseOrganizerReply(`Here is the plan:\n\`\`\`json\n${JSON.stringify(appliedReply)}\n\`\`\``);
  assert.equal(fenced.summary, "Filed Gamma with the plugins.");
  assert.equal(fenced.sections.length, 2);
  assert.deepEqual(fenced.sections[1].ids, ["ws-b", "ws-c"]);

  const plain = parseOrganizerReply(JSON.stringify(appliedReply));
  assert.equal(plain.sections[0].name, "Pinned");

  assert.throws(() => parseOrganizerReply("no json here"), /JSON object/);
  assert.throws(() => parseOrganizerReply('{"sections":[]}'), /no usable sections/);
  assert.throws(() => parseOrganizerReply('{"sections":['), /ended before/);
});

test("reconciles a reply into a safe plan", () => {
  const plan = buildOrganizerPlan({
    proposal: {
      sections: [
        { id: "pinned", name: "Not allowed", icon: "", color: "", ids: ["ws-b"] },
        {
          id: "plugins",
          name: "DSH plugins",
          icon: "too-long-icon",
          color: "blue",
          ids: ["ws-b", "ws-b", "ws-unknown", "ws-c"]
        },
        { id: "empty", name: "Empty", ids: [] }
      ]
    },
    currentPlan: basePlan,
    workspaces,
    protectPinned: true
  });

  assert.equal(plan.sections[0].id, "pinned");
  assert.equal(plan.sections[0].name, "Pinned");
  assert.deepEqual(plan.sections[0].ids, ["ws-a"]);
  assert.equal(plan.sections.length, 2);
  assert.deepEqual(plan.sections[1].ids, ["ws-b", "ws-c"]);
  assert.equal(plan.sections[1].icon, "too-long");
  assert.equal(plan.sections[1].color, "");
  assert.deepEqual(plan.collapsed, ["pinned"]);
  assert.deepEqual(plan.rules, basePlan.rules);
});

test("keeps omitted workspaces in their previous section", () => {
  const plan = buildOrganizerPlan({
    proposal: {
      sections: [
        { id: "pinned", name: "Pinned", icon: "📌", color: "#4d6bfe", ids: ["ws-a"] },
        { id: "plugins", name: "DSH Plugins", icon: "", color: "", ids: [] }
      ]
    },
    currentPlan: basePlan,
    workspaces,
    protectPinned: true
  });
  assert.deepEqual(plan.sections[1].ids, ["ws-b"]);
  assert.equal(plan.collapsed.includes("plugins"), false);
});

test("finds duplicate section ids and sanitises names", () => {
  const plan = buildOrganizerPlan({
    proposal: {
      sections: [
        { id: "same", name: "One", ids: ["ws-a"] },
        { id: "same", name: "Two", ids: ["ws-b"] },
        { id: "", name: "   ", ids: ["ws-c"] }
      ]
    },
    currentPlan: { sections: [], collapsed: [], rules: [] },
    workspaces,
    protectPinned: false
  });
  const ids = plan.sections.map((section) => section.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(ids[0], "same");
  assert.equal(ids[1], "same-2");
  assert.ok(plan.sections[2].name.length > 0);
});

test("diffs plans into reviewable changes", () => {
  const nextPlan = buildOrganizerPlan({
    proposal: appliedReply,
    currentPlan: basePlan,
    workspaces,
    protectPinned: true
  });
  const changes = diffPlans(basePlan, nextPlan, (id) => workspaces.find((item) => item.id === id)?.title ?? "");
  assert.deepEqual(
    changes.map((change) => change.kind),
    ["section-renamed", "section-restyled", "workspace-moved"]
  );
  const move = changes.find((change) => change.kind === "workspace-moved");
  assert.equal(move.title, "Gamma");
  assert.equal(move.fromName, "Unsorted");
  assert.equal(move.toName, "DSH plugins");
  assert.equal(describeChanges(changes), "Moved 1 workspace, renamed 1 section and updated 1 section.");
});

test("fingerprints are stable and change with the plan", () => {
  const left = workspaceFingerprint(basePlan, workspaces);
  const right = workspaceFingerprint(structuredClone(basePlan), [...workspaces].reverse());
  assert.equal(left, right);
  const changed = workspaceFingerprint(
    { ...basePlan, sections: [{ ...basePlan.sections[0], name: "Kept" }, basePlan.sections[1]] },
    workspaces
  );
  assert.notEqual(left, changed);
});

test("legacy log summaries come from the validated changes, not the old model prose", () => {
  const changes = ["plugins", "apps", "experiments"].map((sectionId) => ({
    kind: "section-restyled",
    sectionId,
    name: sectionId,
    iconChanged: true,
    colorChanged: true
  }));
  const snapshot = structuredClone(basePlan);
  const log = normalizeOrganizerLog({
    version: 1,
    entries: [
      {
        id: "run-legacy",
        at: "2026-12-12T12:01:23.466Z",
        trigger: "manual",
        summary: "Kept the grouping; experiments now includes the two loose folders.",
        changes,
        provider: "deepseek-account",
        model: "deepseek-flash",
        durationMs: 10,
        tokens: null,
        before: snapshot,
        after: snapshot,
        undoneAt: null
      }
    ]
  });
  assert.equal(log.entries[0].summary, "Updated 3 sections.");
  assert.deepEqual(log.entries[0].changes, changes);
});

test("unchanged sidebar is reported as waiting for changes, not a due time", () => {
  const config = normalizeOrganizerConfig({
    enabled: true,
    intervalMinutes: 60,
    lastSignature: workspaceFingerprint(basePlan, workspaces)
  });
  assert.equal(organizerWaitingForChanges(config, basePlan, workspaces), true);
  assert.equal(
    organizerWaitingForChanges({ ...config, enabled: false }, basePlan, workspaces),
    false
  );
  assert.equal(organizerWaitingForChanges({ ...config, lastSignature: null }, basePlan, workspaces), false);
  assert.equal(
    organizerWaitingForChanges(config, basePlan, [
      ...workspaces,
      { id: "ws-d", title: "Delta", path: "/tmp/delta", sessions: 0 }
    ]),
    false
  );
});

/* ------------------------------------------------------------------------ */
/* Host endpoints                                                            */
/* ------------------------------------------------------------------------ */

function fakeLlm(reply, options = {}) {
  return {
    calls: 0,
    configs: [],
    async prepareCall(config, signal, configure) {
      this.calls += 1;
      let prepared = config;
      if (typeof configure === "function" && options.modelInfo !== undefined) {
        prepared = configure({ ...config }, options.modelInfo);
      }
      this.configs.push(prepared);
      return {
        config: prepared,
        async *stream() {
          if (typeof options.onStream === "function") await options.onStream();
          if (typeof reply === "string") {
            yield { type: "text-delta", text: reply };
          } else {
            yield { type: "text-delta", text: JSON.stringify(reply) };
          }
          yield { type: "usage", usage: { inputTokens: 120, outputTokens: 45 } };
          yield { type: "finish", reason: options.finish ?? { kind: "stop" } };
        }
      };
    }
  };
}

async function harness(options = {}) {
  const profile = mkdtempSync(join(tmpdir(), "dsh-sidebar-organizer-"));
  const handlers = [];
  const registryList = options.workspaces ?? [
    { id: "ws-a", title: "Alpha", path: "/tmp/alpha", sessionIds: ["s1", "s2"] },
    { id: "ws-b", title: "Beta", path: "/tmp/beta", sessionIds: [] },
    { id: "ws-c", title: "Gamma", path: "/tmp/gamma", sessionIds: [] }
  ];
  const ctx = {
    connection: { admit: () => ({ peer: { principal: { kind: "owner" } } }) },
    effect(fn) {
      const dispose = fn();
      return typeof dispose === "function" ? dispose : () => {};
    },
    get(name) {
      if (name === "webServer") {
        return {
          register(handler) {
            handlers.push(handler);
            return () => {};
          }
        };
      }
      if (name === "profileContext") return { dir: profile };
      if (name === "workspaceRegistry") return { list: () => registryList };
      if (name === "llm") return options.llm ?? null;
      if (name === "agentDefaultModel") {
        return { currentSelection: () => options.selection ?? { provider: "test", model: "fake-model" } };
      }
      return undefined;
    }
  };
  const module = await import(new URL("../sections.js", import.meta.url).href);
  module.apply(ctx);
  const find = (suffix) => handlers.find((item) => item.path === `/api/workspace-studio/${suffix}`)?.handler;
  const sections = find("sections");
  const organizer = find("organizer");
  const run = find("organizer/run");
  const undo = find("organizer/undo");
  assert.equal(typeof sections, "function");
  assert.equal(typeof organizer, "function");
  assert.equal(typeof run, "function");
  assert.equal(typeof undo, "function");
  return {
    sections,
    organizer,
    run,
    undo,
    profile,
    storePath: join(profile, "plugin-data", "dsh-workspace-studio", "sections.json"),
    logPath: join(profile, "plugin-data", "dsh-workspace-studio", "organizer-log.json"),
    settingsPath: join(profile, "plugin-data", "dsh-workspace-studio", "organizer.json")
  };
}

function call(method, body, url = "/api/workspace-studio/organizer") {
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
      return { code, text, body: text === "" ? null : JSON.parse(text) };
    }
  };
}

test("the organizer endpoint reports defaults on first read", async () => {
  const { organizer, settingsPath } = await harness();
  const get = response();
  await organizer(call("GET"), get);
  assert.equal(get.result.code, 200);
  assert.equal(get.result.body.config.enabled, true);
  assert.equal(get.result.body.config.intervalMinutes, 360);
  assert.deepEqual(get.result.body.entries, []);
  const stored = JSON.parse(readFileSync(settingsPath, "utf8"));
  assert.equal(stored.enabled, true);
});

test("settings changes persist and are clamped", async () => {
  const { organizer } = await harness();
  const put = response();
  await organizer(
    call("PUT", JSON.stringify({ enabled: false, intervalMinutes: 2, protectPinned: false })),
    put
  );
  assert.equal(put.result.code, 200);
  assert.equal(put.result.body.config.enabled, false);
  assert.equal(put.result.body.config.intervalMinutes, 60);
  assert.equal(put.result.body.config.protectPinned, false);

  const get = response();
  await organizer(call("GET"), get);
  assert.equal(get.result.body.config.enabled, false);
});

test("a run applies the proposed plan, logs it, and can be undone", async () => {
  const { sections, organizer, run, undo, storePath, logPath } = await harness({ llm: fakeLlm(appliedReply) });

  const save = response();
  await sections(call("POST", JSON.stringify(basePlan)), save);
  assert.equal(save.result.code, 200);

  const runResponse = response();
  await run(call("POST"), runResponse);
  assert.equal(runResponse.result.code, 200);
  assert.equal(runResponse.result.body.result.status, "applied");
  assert.ok(runResponse.result.body.result.plan);
  assert.equal(runResponse.result.body.entries.length, 1);
  assert.equal(
    runResponse.result.body.entries[0].summary,
    "Moved 1 workspace, renamed 1 section and updated 1 section."
  );
  assert.equal(runResponse.result.body.entries[0].changes.length, 3);

  const stored = JSON.parse(readFileSync(storePath, "utf8"));
  assert.equal(stored.sections[1].name, "DSH plugins");
  assert.deepEqual(stored.sections[1].ids, ["ws-b", "ws-c"]);
  assert.ok(readFileSync(logPath, "utf8").includes("Moved 1 workspace"));

  const log = JSON.parse(readFileSync(logPath, "utf8"));
  assert.equal(log.entries[0].tokens.inputTokens, 120);
  assert.equal(log.entries[0].before.sections[0].id, "pinned");

  const undoResponse = response();
  await undo(call("POST", JSON.stringify({ id: log.entries[0].id })), undoResponse);
  assert.equal(undoResponse.result.code, 200);
  assert.ok(undoResponse.result.body.plan);
  assert.notEqual(
    undoResponse.result.body.revision,
    runResponse.result.body.revision,
    "undo writes the plan and must return the new revision"
  );
  const restored = JSON.parse(readFileSync(storePath, "utf8"));
  assert.equal(restored.sections[1].name, "DSH Plugins");
  assert.deepEqual(restored.sections[1].ids, ["ws-b"]);

  const entries = undoResponse.result.body.entries;
  assert.equal(entries.length, 1);
  assert.ok(typeof entries[0].undoneAt === "string");

  const again = response();
  await undo(call("POST", JSON.stringify({ id: log.entries[0].id })), again);
  assert.equal(again.result.code, 409);
});

test("a run with no changes logs nothing", async () => {
  const { sections, run } = await harness({ llm: fakeLlm(noopReply) });
  await sections(call("POST", JSON.stringify(basePlan)), response());

  const runResponse = response();
  await run(call("POST"), runResponse);
  assert.equal(runResponse.result.code, 200);
  assert.equal(runResponse.result.body.result.status, "noop");
  assert.deepEqual(runResponse.result.body.entries, []);
  assert.equal(runResponse.result.body.state.lastStatus, "noop");
});

test("a broken reply reports an error and leaves the plan alone", async () => {
  const { sections, run, storePath } = await harness({ llm: fakeLlm("I could not decide.") });
  await sections(call("POST", JSON.stringify(basePlan)), response());

  const runResponse = response();
  await run(call("POST"), runResponse);
  assert.equal(runResponse.result.code, 200);
  assert.equal(runResponse.result.body.result.status, "error");
  assert.match(runResponse.result.body.result.error, /JSON object/);
  assert.deepEqual(runResponse.result.body.entries, []);
  const stored = JSON.parse(readFileSync(storePath, "utf8"));
  assert.equal(stored.sections[1].name, "DSH Plugins");
});

test("a bad undo id is a 404", async () => {
  const { undo } = await harness();
  const result = response();
  await undo(call("POST", JSON.stringify({ id: "nope" })), result);
  assert.equal(result.result.code, 404);
});

test("the sections meta revision changes after a save", async () => {
  const { sections } = await harness();
  const metaUrl = "/api/workspace-studio/sections?meta=1";
  const first = response();
  await sections(call("GET", undefined, metaUrl), first);
  assert.equal(first.result.code, 200);
  const revision = first.result.body.revision;
  assert.equal(typeof revision, "string");
  await sections(call("POST", JSON.stringify(basePlan), "/api/workspace-studio/sections"), response());
  const second = response();
  await sections(call("GET", undefined, metaUrl), second);
  assert.notEqual(second.result.body.revision, revision);
});

test("a same-section reorder is still a change", () => {
  const before = { version: 1, sections: [{ id: "a", name: "A", icon: "", color: "", ids: ["w1", "w2"] }], collapsed: [], rules: [] };
  const after = { version: 1, sections: [{ id: "a", name: "A", icon: "", color: "", ids: ["w2", "w1"] }], collapsed: [], rules: [] };
  const changes = diffPlans(before, after);
  assert.deepEqual(changes, [{ kind: "workspaces-reordered", sectionId: "a", name: "A" }]);
  assert.equal(describeChanges(changes), "Reordered workspaces in 1 section.");
});

test("undo records the restored fingerprint so a pass is not re-applied", async () => {
  const { sections, run, undo, settingsPath } = await harness({ llm: fakeLlm(appliedReply) });
  await sections(call("POST", JSON.stringify(basePlan)), response());
  const runResponse = response();
  await run(call("POST"), runResponse);
  assert.equal(runResponse.result.body.result.status, "applied");

  const entry = runResponse.result.body.entries[0];
  const undoResponse = response();
  await undo(call("POST", JSON.stringify({ id: entry.id })), undoResponse);
  assert.equal(undoResponse.result.code, 200);

  const settings = JSON.parse(readFileSync(settingsPath, "utf8"));
  assert.match(settings.lastSignature, /^[a-f0-9]{64}$/);
  const restored = JSON.parse(readFileSync(join(settingsPath, "..", "sections.json"), "utf8"));
  const { workspaceFingerprint } = await import("../organizer.js");
  assert.equal(
    settings.lastSignature,
    workspaceFingerprint(restored, [
      { id: "ws-a", title: "Alpha", path: "/tmp/alpha", sessions: 2 },
      { id: "ws-b", title: "Beta", path: "/tmp/beta", sessions: 0 },
      { id: "ws-c", title: "Gamma", path: "/tmp/gamma", sessions: 0 }
    ])
  );
});

test("the client wires the AI organizer tab", () => {
  const source = readFileSync(new URL("../client.js", import.meta.url), "utf8");
  assert.match(source, /AI organizer/);
  assert.match(source, /ORGANIZER_RUN_ENDPOINT/);
  assert.match(source, /ORGANIZER_UNDO_ENDPOINT/);
  assert.match(source, /setAttribute\("role", "switch"\)/);
  assert.match(source, /Recent changes/);
  assert.match(source, /Keep Pinned untouched/);
});

test("a plan edited mid-run aborts instead of overwriting it", async () => {
  const profileEdit = (storePath) => {
    const current = JSON.parse(readFileSync(storePath, "utf8"));
    current.sections[1].name = "Edited while the organizer was thinking";
    // A different byte size keeps the revision check deterministic.
    writeFileSync(storePath, `${JSON.stringify(current, null, 2)}\n`);
  };
  let storePath = "";
  const llm = {
    async prepareCall(config) {
      return {
        config,
        async *stream() {
          profileEdit(storePath);
          yield { type: "text-delta", text: JSON.stringify(appliedReply) };
          yield { type: "finish", reason: { kind: "stop" } };
        }
      };
    }
  };
  const h = await harness({ llm });
  storePath = h.storePath;
  await h.sections(call("POST", JSON.stringify(basePlan)), response());

  const runResponse = response();
  await h.run(call("POST"), runResponse);
  assert.equal(runResponse.result.code, 200);
  assert.equal(runResponse.result.body.result.status, "error");
  assert.match(runResponse.result.body.result.error, /changed while the organizer was working/);
  const stored = JSON.parse(readFileSync(storePath, "utf8"));
  assert.equal(stored.sections[1].name, "Edited while the organizer was thinking");
  assert.deepEqual(runResponse.result.body.entries, []);
});

test("uses a generous output budget and the lowest reasoning effort", async () => {
  const llm = fakeLlm(appliedReply, {
    modelInfo: { reasoning: { efforts: [{ id: "minimal" }, { id: "high" }] } }
  });
  const { sections, run } = await harness({ llm });
  await sections(call("POST", JSON.stringify(basePlan)), response());
  const result = response();
  await run(call("POST"), result);
  assert.equal(result.result.body.result.status, "applied");
  assert.equal(ORGANIZER_MAX_TOKENS, 8_192);
  assert.equal(llm.configs.length, 1);
  assert.equal(llm.configs[0].maxTokens, ORGANIZER_MAX_TOKENS);
  assert.equal(llm.configs[0].reasoningEffort, "minimal");
});

test("reports a cut-off reply as truncation, not invalid JSON", async () => {
  const llm = fakeLlm('{"summary":"cut","sections":[{"id":"plugins","name":"Plugins","workspaceIds":["ws-b"]}', {
    finish: { kind: "max-tokens" }
  });
  const { sections, run, storePath } = await harness({ llm });
  await sections(call("POST", JSON.stringify(basePlan)), response());
  const result = response();
  await run(call("POST"), result);
  assert.equal(result.result.body.result.status, "error");
  assert.match(result.result.body.result.error, /cut off/);
  assert.match(result.result.body.result.error, /output budget/i);
  const stored = JSON.parse(readFileSync(storePath, "utf8"));
  assert.equal(stored.sections[1].name, "DSH Plugins");
});

test("keeps existing 64-character section names and locked names verbatim", () => {
  const longName = "N".repeat(64);
  assert.equal(MAX_SECTION_NAME, 64);
  const currentPlan = {
    version: 1,
    sections: [
      { id: "pinned", name: "P".repeat(60), icon: "📌", color: "#4d6bfe", ids: ["ws-a"] },
      { id: "apps", name: longName, icon: "", color: "", ids: ["ws-b"] }
    ],
    collapsed: [],
    rules: []
  };
  const plan = buildOrganizerPlan({
    proposal: {
      sections: [
        { id: "pinned", name: "ignored", icon: "", color: "", ids: [] },
        { id: "apps", name: longName, icon: "", color: "", ids: ["ws-b"] }
      ]
    },
    currentPlan,
    workspaces,
    protectPinned: true
  });
  assert.equal(plan.sections[0].name, "P".repeat(60));
  assert.equal(plan.sections[1].name, longName);
});

test("preserves an existing empty section and the rules that target it", () => {
  const currentPlan = {
    version: 1,
    sections: [
      { id: "apps", name: "Apps", icon: "", color: "", ids: ["ws-a"] },
      { id: "holding", name: "Holding", icon: "", color: "", ids: [] }
    ],
    collapsed: [],
    rules: [{ id: "rule-holding", pattern: "later-project", sectionId: "holding" }]
  };
  const plan = buildOrganizerPlan({
    proposal: {
      sections: [{ id: "apps", name: "Apps", icon: "", color: "", ids: ["ws-a", "ws-b"] }]
    },
    currentPlan,
    workspaces,
    protectPinned: false
  });
  const holding = plan.sections.find((section) => section.id === "holding");
  assert.ok(holding, "existing empty section should survive the pass");
  assert.deepEqual(holding.ids, []);
  assert.deepEqual(plan.rules, currentPlan.rules);
});

test("does not persist a stale signature when protectPinned changes mid-pass", async () => {
  let settingsPath = "";
  const llm = fakeLlm(appliedReply, {
    onStream: async () => {
      const current = JSON.parse(readFileSync(settingsPath, "utf8"));
      current.protectPinned = false;
      writeFileSync(settingsPath, `${JSON.stringify(current, null, 2)}\n`);
    }
  });
  const h = await harness({ llm });
  settingsPath = h.settingsPath;
  await h.sections(call("POST", JSON.stringify(basePlan)), response());
  const result = response();
  await h.run(call("POST"), result);
  assert.equal(result.result.body.result.status, "applied");
  const stored = JSON.parse(readFileSync(settingsPath, "utf8"));
  assert.equal(stored.protectPinned, false);
  assert.equal(stored.lastSignature, null);
});

test("client sync remembers a revision only after a successful plan fetch", () => {
  const source = readFileSync(new URL("../client.js", import.meta.url), "utf8");
  const sync = source.slice(
    source.indexOf("function syncPlanFromServer"),
    source.indexOf("function workspaceFacts")
  );
  assert.ok(sync.length > 0);
  assert.match(sync, /let nextRevision = ""/);
  assert.ok(sync.indexOf("nextRevision = revision") < sync.indexOf("return fetchPlan()"));
  assert.ok(sync.indexOf("serverRevision = nextRevision") > sync.indexOf("return fetchPlan()"));
});

test("undo refuses to discard unsaved section edits", () => {
  const source = readFileSync(new URL("../client.js", import.meta.url), "utf8");
  const undo = source.slice(
    source.indexOf("function undoOrganizerChange"),
    source.indexOf("function organizerSwitch")
  );
  assert.match(undo, /editorSectionsDirty\(\)/);
  assert.match(undo, /Save or discard your unsaved section edits first/);
});

test("an oversized icon is truncated on a code-point boundary", () => {
  const plan = buildOrganizerPlan({
    proposal: {
      sections: [{ id: "bulk", name: "Bulk", icon: "🔌🔌🔌🔌🔌🔌", ids: ["ws-a"] }]
    },
    currentPlan: { version: 1, sections: [], collapsed: [], rules: [] },
    workspaces,
    protectPinned: false
  });
  const icon = plan.sections[0].icon;
  assert.equal(icon, "🔌🔌🔌🔌");
  assert.equal(icon.length, 8, "the host plan allows eight UTF-16 units");
  assert.doesNotMatch(icon, /[\uD800-\uDBFF]$/, "a truncated icon must not end in a lone surrogate");
});

test("colliding section ids stay inside the host's 64-character cap", () => {
  const longId = "a".repeat(64);
  const plan = buildOrganizerPlan({
    proposal: {
      sections: [
        { id: longId, name: "One", ids: ["ws-a"] },
        { id: longId, name: "Two", ids: ["ws-b"] },
        { id: longId, name: "Three", ids: ["ws-c"] }
      ]
    },
    currentPlan: { version: 1, sections: [], collapsed: [], rules: [] },
    workspaces,
    protectPinned: false
  });
  assert.equal(plan.sections[0].id, longId);
  for (const section of plan.sections) assert.ok(section.id.length <= 64, section.id);
  assert.equal(new Set(plan.sections.map((section) => section.id)).size, 3);
});

test("a section name is truncated on a code-point boundary", () => {
  const plan = buildOrganizerPlan({
    proposal: { sections: [{ id: "bulk", name: `${"a".repeat(63)}🔌`, ids: ["ws-a"] }] },
    currentPlan: { version: 1, sections: [], collapsed: [], rules: [] },
    workspaces,
    protectPinned: false
  });
  const name = plan.sections[0].name;
  assert.equal(name, "a".repeat(63), "the two-unit emoji does not fit in the 64-unit budget");
  assert.doesNotMatch(name, /[\uD800-\uDBFF]$/, "a truncated name must not end in a lone surrogate");
});

test("keeps an existing section id that does not match the id pattern", () => {
  const currentPlan = {
    version: 1,
    sections: [{ id: "my section", name: "Mine", icon: "", color: "", ids: ["ws-a"] }],
    collapsed: ["my section"],
    rules: [{ id: "rule-1", pattern: "a", sectionId: "my section" }]
  };
  const plan = buildOrganizerPlan({
    proposal: { sections: [{ id: "my section", name: "Mine", ids: ["ws-a", "ws-b"] }] },
    currentPlan,
    workspaces,
    protectPinned: false
  });
  assert.equal(plan.sections[0].id, "my section");
  assert.deepEqual(plan.collapsed, ["my section"]);
  assert.deepEqual(plan.rules, currentPlan.rules);
});

test("parses the plan after an earlier example object or prose braces", () => {
  const text = `Use {"note":"context"} as a hint, {not json}.\n${JSON.stringify(appliedReply)}`;
  const parsed = parseOrganizerReply(text);
  assert.equal(parsed.sections.length, 2);
  assert.deepEqual(parsed.sections[1].ids, ["ws-b", "ws-c"]);

  const emptyExample = `{"sections":[]}\n${JSON.stringify(appliedReply)}`;
  assert.equal(parseOrganizerReply(emptyExample).sections.length, 2);
});

test("a run response carries the revision the client must save from", async () => {
  const { sections, run } = await harness({ llm: fakeLlm(appliedReply) });
  await sections(call("POST", JSON.stringify(basePlan)), response());

  const before = response();
  await sections(call("GET", undefined, "/api/workspace-studio/sections?meta=1"), before);
  const revisionBefore = before.result.body.revision;

  const runResponse = response();
  await run(call("POST"), runResponse);
  assert.equal(runResponse.result.body.result.status, "applied");
  const revisionAfter = runResponse.result.body.revision;
  assert.equal(typeof revisionAfter, "string");
  assert.notEqual(revisionAfter, revisionBefore, "the run writes the plan and must mint a new revision");

  const meta = response();
  await sections(call("GET", undefined, "/api/workspace-studio/sections?meta=1"), meta);
  assert.equal(meta.result.body.revision, revisionAfter, "the client can save from the returned revision");
});

test("a no-op pass records the fingerprint of the unchanged plan", async () => {
  const { sections, run, settingsPath } = await harness({ llm: fakeLlm(noopReply) });
  await sections(call("POST", JSON.stringify(basePlan)), response());
  const runResponse = response();
  await run(call("POST"), runResponse);
  assert.equal(runResponse.result.body.result.status, "noop");

  const settings = JSON.parse(readFileSync(settingsPath, "utf8"));
  assert.equal(settings.lastSignature, workspaceFingerprint(basePlan, workspaces));
});

test("organizer status reports waiting for sidebar changes after an unchanged pass", async () => {
  const registry = [
    { id: "ws-a", title: "Alpha", path: "/tmp/alpha", sessionIds: ["s1", "s2"] },
    { id: "ws-b", title: "Beta", path: "/tmp/beta", sessionIds: [] },
    { id: "ws-c", title: "Gamma", path: "/tmp/gamma", sessionIds: [] }
  ];
  const { sections, run, organizer } = await harness({ llm: fakeLlm(noopReply), workspaces: registry });
  await sections(call("POST", JSON.stringify(basePlan)), response());
  const runResponse = response();
  await run(call("POST"), runResponse);
  assert.equal(runResponse.result.body.result.status, "noop");
  assert.equal(runResponse.result.body.state.waitingForChanges, true);

  const waiting = response();
  await organizer(call("GET"), waiting);
  assert.equal(waiting.result.body.state.waitingForChanges, true);

  registry[0].sessionIds.push("s3");
  const changed = response();
  await organizer(call("GET"), changed);
  assert.equal(changed.result.body.state.waitingForChanges, false);
});

test("a corrupt sections store blocks a pass instead of organising the defaults", async () => {
  const { sections, run, storePath } = await harness({ llm: fakeLlm(appliedReply) });
  await sections(call("POST", JSON.stringify(basePlan)), response());
  writeFileSync(storePath, "{not json");

  const runResponse = response();
  await run(call("POST"), runResponse);
  assert.equal(runResponse.result.body.result.status, "error");
  assert.match(runResponse.result.body.result.error, /could not be read/);
  assert.equal(readFileSync(storePath, "utf8"), "{not json", "the unreadable store must be left untouched");
});

test("client remembers the organizer revision only when it adopts the plan", () => {
  const source = readFileSync(new URL("../client.js", import.meta.url), "utf8");
  const helpers = source.slice(
    source.indexOf("function adoptOrganizerPayload"),
    source.indexOf("function saveOrganizerSettings")
  );
  assert.match(helpers, /function rememberOrganizerRevision/);
  assert.match(helpers, /serverRevision = body\.revision/);

  const run = source.slice(source.indexOf("function runOrganizerNow"), source.indexOf("function undoOrganizerChange"));
  assert.match(run, /if \(adoptOrganizerPlan\(result\.plan\)\) rememberOrganizerRevision\(body\)/);
  assert.equal(
    run.match(/rememberOrganizerRevision\(body\)/g)?.length,
    1,
    "only the applied branch may trust the server revision"
  );

  const undo = source.slice(source.indexOf("function undoOrganizerChange"), source.indexOf("function organizerSwitch"));
  assert.match(undo, /if \(body\.plan && adoptOrganizerPlan\(body\.plan\)\) rememberOrganizerRevision\(body\)/);
});

test("client fetches organizer state through a single loader", () => {
  const source = readFileSync(new URL("../client.js", import.meta.url), "utf8");
  const section = source.slice(
    source.indexOf("function loadOrganizerData"),
    source.indexOf("function adoptOrganizerPayload")
  );
  assert.equal(section.match(/fetch\(ORGANIZER_ENDPOINT/g)?.length, 1);
  assert.match(section, /function ensureOrganizerData/);
  assert.match(section, /function refreshOrganizerData/);
  assert.match(section, /loadOrganizerData\(\{ force \}\)/);
  assert.match(section, /loadOrganizerData\(\{ silent: true \}\)/);
});

test("a corrupt change log blocks a pass instead of overwriting the history", async () => {
  const h = await harness({ llm: fakeLlm(appliedReply) });
  await h.sections(call("POST", JSON.stringify(basePlan)), response());
  writeFileSync(h.logPath, "{broken");

  const runResponse = response();
  await h.run(call("POST"), runResponse);
  assert.equal(runResponse.result.body.result.status, "error");
  assert.match(runResponse.result.body.result.error, /change log could not be read/);
  assert.equal(readFileSync(h.logPath, "utf8"), "{broken", "the unreadable log must be left untouched");

  const stored = JSON.parse(readFileSync(h.storePath, "utf8"));
  assert.equal(stored.sections[1].name, "DSH Plugins", "the plan must not change when the pass refuses");

  const undoResult = response();
  await h.undo(call("POST", JSON.stringify({ id: "run-1" })), undoResult);
  assert.equal(undoResult.result.code, 500);
  assert.match(undoResult.result.body.error, /change log could not be read/);
});
