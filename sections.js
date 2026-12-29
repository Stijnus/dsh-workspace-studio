import { copyFileSync, existsSync, mkdirSync, readFileSync, realpathSync, renameSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  MAX_SECTION_ICON,
  MAX_SECTION_NAME,
  ORGANIZER_MAX_TOKENS,
  ORGANIZER_TICK_MS,
  ORGANIZER_TIMEOUT_MS,
  ORGANIZER_WARMUP_MS,
  appendOrganizerEntry,
  buildOrganizerPlan,
  buildOrganizerPrompt,
  defaultOrganizerConfig,
  describeChanges,
  diffPlans,
  mergeOrganizerSettings,
  normalizeOrganizerConfig,
  normalizeOrganizerLog,
  organizerNextRunAt,
  organizerWaitingForChanges,
  parseOrganizerReply,
  publicLogEntries,
  workspaceFingerprint
} from "./organizer.js";

const here = dirname(fileURLToPath(import.meta.url));
const defaultsFile = join(here, "sections.json");
const MAX_BODY_BYTES = 256 * 1024;
const MAX_ORGANIZER_SETTINGS_BYTES = 64 * 1024;
/*
 * Read cap for the change log. The log holds at most 40 entries, each carrying
 * two plan snapshots, so a legitimate file is easily larger than the old 2 MB
 * bound; reading it as "missing" made the next pass discard the whole history
 * (and every undo snapshot with it). Keep a generous ceiling and warn instead.
 */
const MAX_ORGANIZER_LOG_BYTES = 32 * 1024 * 1024;
const DATA_DIR = "dsh-workspace-studio";

/**
 * Host half of dsh-workspace-studio (sidebar sections).
 *
 * Serves the section plan and persists edits made in the browser half. The
 * editable copy lives in the current profile's plugin-data (never inside the
 * installed package), and the package's sections.json is the defaults used for
 * a fresh profile or an explicit reset.
 */
export const name = "workspace-studio-sections";
export const inject = ["webServer", "connection", "connection:authentication"];

/**
 * Read the main folder of a Workspace on DSH 0.3 and 0.4.
 * @param registry - Workspace registry.
 * @param workspace - Workspace record.
 * @returns absolute directory path, or undefined when unavailable.
 */
function workspaceDirectory(registry, workspace) {
  const environments = registry?.environments;
  if (environments !== undefined && typeof environments.mainDirectory === "function" && workspace?.defaultEnvironmentId !== undefined) {
    try {
      return environments.mainDirectory(workspace.defaultEnvironmentId);
    } catch {
      // Fall back to the 0.3 field when the stored environment cannot be read.
    }
  }
  return typeof workspace?.path === "string" ? workspace.path : undefined;
}

function resolveProfileDir(ctx) {
  try {
    const launched = ctx.get?.("profileContext");
    if (launched && typeof launched.dir === "string" && isAbsolute(launched.dir)) {
      return resolve(launched.dir);
    }
  } catch {
    void 0;
  }
  if (process.env.DSH_PROFILE_DIR) return resolve(process.env.DSH_PROFILE_DIR);
  const home = process.env.DSH_HOME ?? join(homedir(), ".dsh");
  const profile = (process.env.DSH_PROFILE ?? "web").trim() || "web";
  return join(home, "profiles", profile);
}

function dataDirectory(ctx) {
  return join(resolveProfileDir(ctx), "plugin-data", DATA_DIR);
}

function dataPath(ctx, file) {
  return join(dataDirectory(ctx), file);
}

function storePath(ctx) {
  return dataPath(ctx, "sections.json");
}

function defaultDocument() {
  return JSON.parse(readFileSync(defaultsFile, "utf8"));
}

function normalizeDocument(value) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error("Sections data must be an object.");
  }
  if (!Array.isArray(value.sections)) throw new Error("Sections data is missing a sections array.");
  if (value.sections.length > 100) throw new Error("Too many sections (limit 100).");
  const seenSections = new Set();
  const seenWorkspaces = new Set();
  const sections = value.sections.map((item, index) => {
    if (typeof item !== "object" || item === null || Array.isArray(item)) {
      throw new Error(`Section ${index + 1} is not an object.`);
    }
    const id = typeof item.id === "string" ? item.id.trim() : "";
    if (id === "" || id.length > MAX_SECTION_NAME) throw new Error(`Section ${index + 1} has an invalid id.`);
    if (seenSections.has(id)) throw new Error(`Duplicate section id: ${id}.`);
    seenSections.add(id);
    const name = typeof item.name === "string" ? item.name.trim() : "";
    if (name === "" || name.length > MAX_SECTION_NAME) throw new Error(`Section "${id}" has an invalid name.`);
    if (!Array.isArray(item.ids)) throw new Error(`Section "${id}" is missing an ids array.`);
    if (item.ids.length > 2000) throw new Error(`Section "${id}" has too many workspaces.`);
    const ids = item.ids.map((member) => {
      if (typeof member !== "string" || member.trim() === "" || member.length > 128) {
        throw new Error(`Section "${id}" contains an invalid workspace id.`);
      }
      const workspaceId = member.trim();
      if (seenWorkspaces.has(workspaceId)) {
        throw new Error(`The same workspace appears in more than one section: ${workspaceId}.`);
      }
      seenWorkspaces.add(workspaceId);
      return workspaceId;
    });
    const icon = typeof item.icon === "string" ? item.icon.trim() : "";
    if (icon.length > MAX_SECTION_ICON) throw new Error(`Section "${id}" has an invalid icon.`);
    const color = typeof item.color === "string" ? item.color.trim() : "";
    if (color !== "" && !/^#[0-9a-fA-F]{6}$/.test(color)) {
      throw new Error(`Section "${id}" has an invalid colour.`);
    }
    return { id, name, ids, icon, color: color.toLowerCase() };
  });
  const sectionIds = new Set(sections.map((section) => section.id));
  const collapsed = [];
  const rawCollapsed = Array.isArray(value.collapsed) ? value.collapsed : [];
  for (const item of rawCollapsed) {
    if (typeof item !== "string" || item.trim() === "") continue;
    const id = item.trim();
    if (!sectionIds.has(id) || collapsed.includes(id)) continue;
    collapsed.push(id);
  }
  const rules = [];
  const seenRules = new Set();
  if (Array.isArray(value.rules)) {
    if (value.rules.length > 100) throw new Error("Too many auto-placement rules (limit 100).");
    for (const item of value.rules) {
      if (typeof item !== "object" || item === null || Array.isArray(item)) {
        throw new Error("An auto-placement rule is not an object.");
      }
      const id = typeof item.id === "string" ? item.id.trim() : "";
      if (id === "" || id.length > 64 || seenRules.has(id)) {
        throw new Error("An auto-placement rule has an invalid id.");
      }
      seenRules.add(id);
      const pattern = typeof item.pattern === "string" ? item.pattern.trim() : "";
      if (pattern === "" || pattern.length > 256) {
        throw new Error(`Auto-placement rule "${id}" has an invalid pattern.`);
      }
      const sectionId = typeof item.sectionId === "string" ? item.sectionId.trim() : "";
      if (!sectionIds.has(sectionId)) {
        throw new Error(`Auto-placement rule "${id}" points at an unknown section.`);
      }
      rules.push({ id, pattern, sectionId });
    }
  }
  return { version: 1, sections, collapsed, rules };
}

function readStoredDocument(ctx) {
  const path = storePath(ctx);
  if (!existsSync(path)) return null;
  try {
    const text = readFileSync(path, "utf8");
    if (text.length > MAX_BODY_BYTES) return null;
    return normalizeDocument(JSON.parse(text));
  } catch {
    return null;
  }
}

/**
 * Write a JSON document atomically: write a sibling temporary file, keep a
 * best-effort `.bak` of the previous content, then rename over the target.
 * The organizer plan, the branch map, the settings and the change log all use
 * this single writer so a crash can never leave a half-written file.
 *
 * @param {string} path - destination file.
 * @param {unknown} value - JSON-serializable value.
 */
function writeJsonAtomic(path, value) {
  mkdirSync(dirname(path), { recursive: true });
  const temporary = `${path}.${process.pid}.tmp`;
  try {
    writeFileSync(temporary, `${JSON.stringify(value, null, 2)}\n`, "utf8");
    if (existsSync(path)) {
      try {
        copyFileSync(path, `${path}.bak`);
      } catch {
        void 0;
      }
    }
    renameSync(temporary, path);
  } catch (error) {
    try {
      if (existsSync(temporary)) unlinkSync(temporary);
    } catch {
      void 0;
    }
    throw error;
  }
}

function writeStoredDocument(ctx, document) {
  writeJsonAtomic(storePath(ctx), document);
  bumpRevision();
}

async function readBody(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw new Error("Sections data is too large.");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}

function branchesPath(ctx) {
  return dataPath(ctx, "branches.json");
}

function readJsonFile(path, maxBytes) {
  try {
    const text = readFileSync(path, "utf8");
    if (text.length > maxBytes) return null;
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function readBranches(ctx) {
  const parsed = readJsonFile(branchesPath(ctx), MAX_BODY_BYTES);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
  return Object.fromEntries(
    Object.entries(parsed).filter(([child, parent]) => typeof child === "string" && typeof parent === "string")
  );
}

function writeBranches(ctx, branches) {
  writeJsonAtomic(branchesPath(ctx), branches);
}

function organizerSettingsPath(ctx) {
  return dataPath(ctx, "organizer.json");
}

function organizerLogPath(ctx) {
  return dataPath(ctx, "organizer-log.json");
}

function readOrganizerConfig(ctx) {
  const path = organizerSettingsPath(ctx);
  const stored = readJsonFile(path, MAX_ORGANIZER_SETTINGS_BYTES);
  const config = normalizeOrganizerConfig(stored);
  /*
   * Create the file only when it is genuinely absent. A parse error or an
   * oversized file also reads as null, and overwriting it with defaults threw
   * away the user's enabled/interval/protectPinned settings without a trace.
   */
  if (stored === null) {
    if (!existsSync(path)) writeJsonAtomic(path, config);
    else {
      try {
        ctx.logger?.warn?.("workspace-studio: organizer.json could not be read; keeping the file untouched.");
      } catch {
        void 0;
      }
    }
  }
  return config;
}

function writeOrganizerConfig(ctx, config) {
  writeJsonAtomic(organizerSettingsPath(ctx), config);
}

/**
 * Read the change log and say whether the file exists but cannot be used.
 * Callers that would rewrite the log must check `unreadable` first, otherwise a
 * corrupt or oversized file is silently replaced by a fresh one-entry log and
 * every older undo snapshot is lost.
 *
 * @param ctx - host context.
 */
function readOrganizerLogState(ctx) {
  const path = organizerLogPath(ctx);
  let text;
  try {
    text = readFileSync(path, "utf8");
  } catch {
    return { log: normalizeOrganizerLog(null), unreadable: false };
  }
  if (text.length > MAX_ORGANIZER_LOG_BYTES) {
    try {
      ctx.logger?.warn?.("workspace-studio: the organizer log exceeds the read limit; the history was not loaded.");
    } catch {
      void 0;
    }
    return { log: normalizeOrganizerLog(null), unreadable: true };
  }
  try {
    return { log: normalizeOrganizerLog(JSON.parse(text)), unreadable: false };
  } catch {
    return { log: normalizeOrganizerLog(null), unreadable: true };
  }
}

function readOrganizerLog(ctx) {
  return readOrganizerLogState(ctx).log;
}

function writeOrganizerLog(ctx, log) {
  writeJsonAtomic(organizerLogPath(ctx), log);
}

/*
 * Monotonic write counter folded into the plan revision. File mtime has a
 * coarse granularity, so two saves inside the same tick with the same byte
 * length would otherwise produce an identical revision and let a stale client
 * overwrite a fresh plan.
 */
let revisionSerial = 0;

function bumpRevision() {
  revisionSerial += 1;
}

/** Cheap change token for the client: the profile plan file's identity. */
function planRevision(ctx) {
  try {
    const stats = statSync(storePath(ctx));
    return `${stats.mtimeMs}-${stats.size}-${revisionSerial}`;
  } catch {
    return `defaults-${revisionSerial}`;
  }
}

/** The workspaces the organizer may file, in registry order. */
function organizerWorkspaces(ctx) {
  try {
    const registry = ctx.get("workspaceRegistry");
    const items = typeof registry?.list === "function" ? registry.list() : [];
    const workspaces = [];
    for (const item of Array.isArray(items) ? items : []) {
      const id = typeof item?.id === "string" ? item.id : "";
      if (id === "") continue;
      workspaces.push({
        id,
        title: typeof item.title === "string" ? item.title : "",
        path: workspaceDirectory(registry, item) ?? "",
        sessions: Array.isArray(item.sessionIds) ? item.sessionIds.length : 0
      });
    }
    return workspaces;
  } catch {
    return [];
  }
}

function organizerPlan(ctx) {
  const stored = readStoredDocument(ctx);
  if (stored !== null) return stored;
  /*
   * Treat a corrupt or oversized store as an error instead of silently using
   * the packaged defaults: a pass would otherwise rewrite the user's plan with
   * a fresh one, destroying whatever the unreadable file still held.
   */
  if (existsSync(storePath(ctx))) {
    throw new Error(
      "The saved sections could not be read, so the organizer did not run. Repair or remove sections.json first."
    );
  }
  return defaultDocument();
}

function resolveOrganizerRoute(ctx) {
  const selection = ctx.get("agentDefaultModel")?.currentSelection?.();
  if (
    selection !== null &&
    typeof selection === "object" &&
    typeof selection.provider === "string" &&
    typeof selection.model === "string"
  ) {
    return { provider: selection.provider, model: selection.model };
  }
  return null;
}

function organizerPayload(ctx, runtime) {
  const config = readOrganizerConfig(ctx);
  const log = readOrganizerLog(ctx);
  let waitingForChanges = false;
  if (config.enabled && config.lastSignature !== null) {
    try {
      const workspaces = organizerWorkspaces(ctx);
      if (workspaces.length > 0) {
        waitingForChanges = organizerWaitingForChanges(config, organizerPlan(ctx), workspaces);
      }
    } catch {
      // A corrupt plan already surfaces through the section and run routes.
      // Keep its organizer status readable instead of failing this payload.
      waitingForChanges = false;
    }
  }
  return {
    // The plan revision after any write done by the pass/undo, so the browser
    // can keep saving from the plan it just adopted.
    revision: planRevision(ctx),
    config: {
      enabled: config.enabled,
      intervalMinutes: config.intervalMinutes,
      protectPinned: config.protectPinned
    },
    state: {
      installedAt: config.installedAt,
      nextRunAt: organizerNextRunAt(config),
      waitingForChanges,
      lastRunAt: config.lastRunAt,
      lastStatus: config.lastStatus,
      lastSummary: config.lastSummary,
      lastError: config.lastError,
      lastModel: config.lastModel,
      running: runtime.running,
      startedAt: runtime.startedAt === 0 ? null : new Date(runtime.startedAt).toISOString()
    },
    entries: publicLogEntries(log)
  };
}

function saveOrganizerOutcome(ctx, patch, passSettings = undefined) {
  const current = readOrganizerConfig(ctx);
  const next = normalizeOrganizerConfig({ ...current, ...patch });
  // A pass computes its fingerprint under the settings it started with. When
  // "Keep Pinned untouched" changed while the pass was running, do not persist
  // that stale fingerprint: it would make the next automatic pass skip the new
  // rule. Leave the signature cleared instead.
  if (
    passSettings !== undefined &&
    passSettings.protectPinned !== current.protectPinned &&
    Object.prototype.hasOwnProperty.call(patch, "lastSignature")
  ) {
    next.lastSignature = null;
  }
  writeOrganizerConfig(ctx, next);
  return next;
}

function failureReason(finish) {
  const failure = finish?.failure;
  if (typeof failure?.message === "string" && failure.message !== "") return failure.message;
  if (typeof failure?.code === "string" && failure.code !== "") return failure.code;
  return "The model request failed.";
}

function errorMessage(error) {
  const message = error instanceof Error ? error.message : String(error);
  return message.length > 400 ? `${message.slice(0, 400)}…` : message;
}

/** Status for a handler failure: an oversized body is 413, anything else 400. */
function httpStatusFor(error) {
  return /too large/i.test(errorMessage(error)) ? 413 : 400;
}

/**
 * One organizing pass: read the sidebar, ask the default model for a plan,
 * validate it against the real workspace list, and persist it with a log entry
 * that can be reverted later.
 */
async function runOrganizerPass(ctx, runtime, trigger) {
  if (runtime.running) return { status: "busy" };
  runtime.running = true;
  runtime.startedAt = Date.now();
  const startedAt = Date.now();
  let model = "";
  try {
    const llm = ctx.get("llm");
    if (!llm || typeof llm.prepareCall !== "function") {
      throw new Error("The model service is unavailable in this profile.");
    }
    const route = resolveOrganizerRoute(ctx);
    if (route === null) {
      throw new Error("No default model is selected. Choose a default model in Settings first.");
    }
    model = `${route.provider}/${route.model}`;
    const config = readOrganizerConfig(ctx);
    const workspaces = organizerWorkspaces(ctx);
    if (workspaces.length === 0) {
      saveOrganizerOutcome(ctx, {
        lastRunAt: new Date().toISOString(),
        lastStatus: "noop",
        lastSummary: "No workspaces to organize yet.",
        lastError: "",
        lastModel: model,
        lastSignature: null
      });
      return { status: "noop", summary: "No workspaces to organize yet.", model };
    }
    const plan = organizerPlan(ctx);
    /*
     * Refuse before spending model tokens: a pass appends to this log, and
     * appending to an unreadable file would replace it and drop the undo
     * snapshots it still holds.
     */
    const logState = readOrganizerLogState(ctx);
    if (logState.unreadable) {
      throw new Error(
        "The organizer change log could not be read, so the pass did not run. Repair or remove organizer-log.json first."
      );
    }
    const revisionBeforeRun = planRevision(ctx);
    // The fingerprint belongs to the plan actually on disk, so a no-op pass
    // records the same value the scheduler compares against next time.
    const fingerprintBeforeRun = workspaceFingerprint(plan, workspaces);
    const prompt = buildOrganizerPrompt({ plan, workspaces, protectPinned: config.protectPinned });
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(new Error("The organizer request timed out.")), ORGANIZER_TIMEOUT_MS);
    timeout.unref?.();
    let text = "";
    let finish;
    let usage = null;
    try {
      const call = await llm.prepareCall(
        { provider: route.provider, model: route.model, maxTokens: ORGANIZER_MAX_TOKENS },
        controller.signal,
        (controls, modelInfo) => {
          // A background organizer does not need the profile's deep reasoning
          // effort, and reasoning tokens are paid from the same output budget.
          // Pin the model's lowest advertised effort when it has any.
          const effort = modelInfo?.reasoning?.efforts?.[0]?.id;
          return effort === undefined ? controls : { ...controls, reasoningEffort: effort };
        }
      );
      const messages = [{ role: "user", content: [{ type: "text", text: prompt.user }] }];
      for await (const chunk of call.stream({ ...call.config, messages, system: prompt.system, signal: controller.signal })) {
        if (chunk?.type === "text-delta" && typeof chunk.text === "string") {
          text += chunk.text;
        } else if (chunk?.type === "usage" && chunk.usage !== null && typeof chunk.usage === "object") {
          usage = {
            inputTokens: Number(chunk.usage.inputTokens) || 0,
            outputTokens: Number(chunk.usage.outputTokens) || 0
          };
        } else if (chunk?.type === "finish") {
          finish = chunk.reason;
        }
      }
    } finally {
      clearTimeout(timeout);
    }
    if (finish === undefined) throw new Error("The model call ended without a result.");
    if (finish.kind !== "stop" && finish.kind !== "max-tokens") throw new Error(failureReason(finish));
    if (finish.kind === "max-tokens") {
      throw new Error(
        "The organizer reply was cut off before a complete plan was produced. Raise the organizer output budget or lower its reasoning effort."
      );
    }
    const proposal = parseOrganizerReply(text);
    const nextPlan = buildOrganizerPlan({
      proposal,
      currentPlan: plan,
      workspaces,
      protectPinned: config.protectPinned
    });
    const validIds = new Set(workspaces.map((workspace) => workspace.id));
    const titles = new Map(workspaces.map((workspace) => [workspace.id, workspace.title]));
    const changes = diffPlans(plan, nextPlan, (id) => titles.get(id) ?? "", validIds);
    const nowIso = new Date().toISOString();
    if (changes.length === 0) {
      saveOrganizerOutcome(
        ctx,
        {
          lastRunAt: nowIso,
          lastStatus: "noop",
          lastSummary: "No changes needed.",
          lastError: "",
          lastModel: model,
          lastSignature: fingerprintBeforeRun
        },
        { protectPinned: config.protectPinned }
      );
      return { status: "noop", summary: "No changes needed.", model };
    }
    if (planRevision(ctx) !== revisionBeforeRun) {
      throw new Error("The sections changed while the organizer was working. Run it again.");
    }
    const signature = workspaceFingerprint(nextPlan, workspaces);
    writeStoredDocument(ctx, nextPlan);
    /*
     * Derive the log summary from the diff, not from the model's own sentence:
     * a model regularly describes moves that reconciliation dropped (duplicate
     * or unknown ids), which made the log claim changes that never happened.
     */
    const summary = describeChanges(changes);
    const entry = {
      id: `run-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      at: nowIso,
      trigger,
      status: "applied",
      summary,
      changes,
      provider: route.provider,
      model: route.model,
      durationMs: Date.now() - startedAt,
      tokens: usage,
      before: plan,
      after: nextPlan,
      undoneAt: null
    };
    /*
     * The plan and its change log must agree: the log is what makes the pass
     * undoable. If the log cannot be written, put the previous plan back so the
     * sidebar never changes without a record the user (and Undo) can see.
     */
    try {
      writeOrganizerLog(ctx, appendOrganizerEntry(logState.log, entry));
    } catch (logError) {
      try {
        writeStoredDocument(ctx, plan);
      } catch (restoreError) {
        throw new Error(
          "The organizer changed the sections but could not record the change, and restoring the previous plan failed: " +
            errorMessage(restoreError)
        );
      }
      throw new Error(
        "The organizer changed the sections but could not record the change, so the previous plan was restored: " +
          errorMessage(logError)
      );
    }
    saveOrganizerOutcome(
      ctx,
      {
        lastRunAt: nowIso,
        lastStatus: "applied",
        lastSummary: summary,
        lastError: "",
        lastModel: model,
        lastSignature: signature
      },
      { protectPinned: config.protectPinned }
    );
    return { status: "applied", summary, model, plan: nextPlan };
  } catch (error) {
    const message = errorMessage(error);
    try {
      saveOrganizerOutcome(ctx, {
        lastRunAt: new Date().toISOString(),
        lastStatus: "error",
        lastSummary: "",
        lastError: message,
        lastModel: model
      });
    } catch {
      void 0;
    }
    return { status: "error", error: message };
  } finally {
    runtime.running = false;
    runtime.startedAt = 0;
  }
}

/**
 * Key-order-independent form of a normalized plan. Snapshots and normalized
 * documents carry the same fields in different orders, so a plain JSON string
 * would report a false difference.
 * @param {{sections: Array<object>, collapsed: Array<string>, rules?: Array<object>}} document
 * @returns {string} canonical serialization.
 */
function canonicalPlan(document) {
  return JSON.stringify({
    sections: document.sections.map((section) => [
      section.id,
      section.name,
      section.icon ?? "",
      (section.color ?? "").toLowerCase(),
      section.ids
    ]),
    collapsed: document.collapsed ?? [],
    rules: (document.rules ?? []).map((rule) => [rule.id, rule.pattern, rule.sectionId])
  });
}

/** Restore the plan snapshot taken before one logged pass. */
function undoOrganizerEntry(ctx, entryId) {
  const logState = readOrganizerLogState(ctx);
  if (logState.unreadable) {
    return { status: 500, error: "The organizer change log could not be read, so Undo is unavailable." };
  }
  const log = logState.log;
  const index = log.entries.findIndex((entry) => entry.id === entryId);
  if (index < 0) return { status: 404, error: "That change is no longer in the log." };
  const entry = log.entries[index];
  if (entry.undoneAt !== null) return { status: 409, error: "That change was already undone." };
  let plan;
  try {
    plan = normalizeDocument(entry.before);
  } catch {
    return { status: 422, error: "The saved state for that change cannot be restored." };
  }
  /*
   * Undo restores a whole snapshot. If the live plan no longer matches what
   * that pass produced, something else changed it afterwards — a later pass, a
   * section edit, a move — and restoring would silently throw those changes
   * away. Only an entry whose result is still the current plan may be undone.
   */
  let current = null;
  let expected = null;
  try {
    current = normalizeDocument(readStoredDocument(ctx) ?? defaultDocument());
  } catch {
    current = null;
  }
  try {
    expected = normalizeDocument(entry.after);
  } catch {
    expected = null;
  }
  if (current === null || expected === null || canonicalPlan(current) !== canonicalPlan(expected)) {
    return {
      status: 409,
      error: "The sections changed after that pass, so undoing it would discard newer changes."
    };
  }
  writeStoredDocument(ctx, plan);
  log.entries[index] = { ...entry, undoneAt: new Date().toISOString() };
  writeOrganizerLog(ctx, log);
  // Treat the restored plan as already reviewed so the next automatic pass does
  // not immediately re-apply the change the user just reverted.
  try {
    const config = readOrganizerConfig(ctx);
    writeOrganizerConfig(
      ctx,
      normalizeOrganizerConfig({
        ...config,
        lastSignature: workspaceFingerprint(plan, organizerWorkspaces(ctx))
      })
    );
  } catch {
    void 0;
  }
  return { plan };
}

function startOrganizerScheduler(ctx, runtime) {
  ctx.effect(() => {
    let disposed = false;
    const tick = async () => {
      if (disposed || runtime.running) return;
      try {
        const config = readOrganizerConfig(ctx);
        if (!config.enabled) return;
        const nextRunAt = organizerNextRunAt(config);
        if (nextRunAt === null || Date.now() < Date.parse(nextRunAt)) return;
        if (!ctx.get("llm")) return;
        if (resolveOrganizerRoute(ctx) === null) return;
        const workspaces = organizerWorkspaces(ctx);
        if (workspaces.length === 0) return;
        const plan = organizerPlan(ctx);
        if (organizerWaitingForChanges(config, plan, workspaces)) return;
        await runOrganizerPass(ctx, runtime, "auto");
      } catch {
        void 0;
      }
    };
    const interval = setInterval(() => {
      void tick();
    }, ORGANIZER_TICK_MS);
    interval.unref?.();
    const warmup = setTimeout(() => {
      void tick();
    }, ORGANIZER_WARMUP_MS);
    warmup.unref?.();
    return () => {
      disposed = true;
      clearInterval(interval);
      clearTimeout(warmup);
    };
  }, "workspace-studio: organizer scheduler");
}

/**
 * Admit one owner-scoped request, answering the refusal itself.
 * @param ctx - host context.
 * @param request - incoming HTTP request.
 * @param response - outgoing HTTP response.
 * @param json - JSON response helper.
 * @returns whether the caller may continue.
 */
function admitOwner(ctx, request, response, json) {
  const connection = ctx.connection ?? ctx.get?.("connection");
  if (!connection || typeof connection.admit !== "function") {
    json(response, 503, { error: "The owner session is unavailable." });
    return false;
  }
  let admission;
  try {
    admission = connection.admit(request);
  } catch {
    admission = { rejection: 403 };
  }
  if (admission && "rejection" in admission) {
    const status = admission.rejection === 401 ? 401 : 403;
    json(response, status, {
      error: status === 401 ? "This browser is not signed in." : "Only the owner may change workspace sections."
    });
    return false;
  }
  if (admission?.peer?.principal?.kind !== "owner") {
    json(response, 403, { error: "Only the owner may change workspace sections." });
    return false;
  }
  return true;
}

/** Register the organizer endpoints and start its periodic pass. */
function registerOrganizer(ctx, runtime) {
  const webServer = ctx.get("webServer");
  if (!webServer || typeof webServer.register !== "function") return () => {};
  const json = sendJson;
  const disposeSettings = webServer.register({
    kind: "exact",
    path: "/api/workspace-studio/organizer",
    handler: async (request, response) => {
      if (!admitOwner(ctx, request, response, json)) return;
      try {
        if (request.method === "GET" || request.method === "HEAD") {
          json(response, 200, organizerPayload(ctx, runtime));
          return;
        }
        if (request.method === "PUT" || request.method === "POST") {
          const body = await readBody(request);
          let parsed;
          try {
            parsed = JSON.parse(body === "" ? "{}" : body);
          } catch {
            json(response, 400, { error: "Organizer settings are not valid JSON." });
            return;
          }
          const current = readOrganizerConfig(ctx);
          writeOrganizerConfig(ctx, mergeOrganizerSettings(current, parsed));
          json(response, 200, organizerPayload(ctx, runtime));
          return;
        }
        response.writeHead(405);
        response.end();
      } catch (error) {
        json(response, httpStatusFor(error), { error: errorMessage(error) });
      }
    }
  });
  const disposeRun = webServer.register({
    kind: "exact",
    path: "/api/workspace-studio/organizer/run",
    handler: async (request, response) => {
      if (!admitOwner(ctx, request, response, json)) return;
      if (request.method !== "POST" && request.method !== "PUT") {
        response.writeHead(405);
        response.end();
        return;
      }
      try {
        await readBody(request);
      } catch {
        void 0;
      }
      if (runtime.running) {
        json(response, 409, { error: "The organizer is already running." });
        return;
      }
      const result = await runOrganizerPass(ctx, runtime, "manual");
      if (result.status === "busy") {
        json(response, 409, { error: "The organizer is already running." });
        return;
      }
      json(response, 200, {
        ...organizerPayload(ctx, runtime),
        result: {
          status: result.status,
          summary: result.summary ?? "",
          error: result.error ?? "",
          model: result.model ?? "",
          plan: result.plan ?? null
        }
      });
    }
  });
  const disposeUndo = webServer.register({
    kind: "exact",
    path: "/api/workspace-studio/organizer/undo",
    handler: async (request, response) => {
      if (!admitOwner(ctx, request, response, json)) return;
      if (request.method !== "POST" && request.method !== "PUT") {
        response.writeHead(405);
        response.end();
        return;
      }
      if (runtime.running) {
        json(response, 409, { error: "The organizer is running. Try again when it finishes." });
        return;
      }
      try {
        const body = await readBody(request);
        let parsed;
        try {
          parsed = JSON.parse(body === "" ? "{}" : body);
        } catch {
          json(response, 400, { error: "The undo request is not valid JSON." });
          return;
        }
        const entryId = typeof parsed.id === "string" ? parsed.id.trim() : "";
        if (entryId === "") {
          json(response, 400, { error: "The undo request needs a change id." });
          return;
        }
        const result = undoOrganizerEntry(ctx, entryId);
        if (result.error !== undefined) {
          json(response, result.status, { error: result.error });
          return;
        }
        json(response, 200, { ...organizerPayload(ctx, runtime), plan: result.plan });
      } catch (error) {
        json(response, httpStatusFor(error), { error: errorMessage(error) });
      }
    }
  });
  return () => {
    disposeSettings?.();
    disposeRun?.();
    disposeUndo?.();
  };
}

function sendJson(response, status, body) {
  response.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store"
  });
  response.end(JSON.stringify(body));
}

export function apply(ctx) {
  const runtime = { running: false, startedAt: 0 };
  ctx.effect(() => {
    const webServer = ctx.get("webServer");
    if (!webServer || typeof webServer.register !== "function") return () => {};

    const json = sendJson;

    const dispose = webServer.register({
      kind: "exact",
      path: "/api/workspace-studio/sections",
        handler: async (request, response) => {
        if (!admitOwner(ctx, request, response, json)) return;
        const url = new URL(request.url ?? "/", "http://localhost");
        try {
          if (request.method === "GET" || request.method === "HEAD") {
            if (url.searchParams.get("defaults") === "1") {
              json(response, 200, { ...defaultDocument(), source: "defaults", revision: planRevision(ctx) });
              return;
            }
            if (url.searchParams.get("meta") === "1") {
              json(response, 200, { revision: planRevision(ctx) });
              return;
            }
            const stored = readStoredDocument(ctx);
            json(response, 200, stored
              ? { ...stored, source: "store", revision: planRevision(ctx) }
              : { ...defaultDocument(), source: "defaults", revision: planRevision(ctx) });
            return;
          }
          if (request.method === "POST" || request.method === "PUT") {
            const body = await readBody(request);
            if (body.trim() === "") {
              json(response, 400, { error: "Missing sections data." });
              return;
            }
            let parsed;
            try {
              parsed = JSON.parse(body);
            } catch {
              json(response, 400, { error: "Sections data is not valid JSON." });
              return;
            }
            const normalized = normalizeDocument(parsed);
            /*
             * The whole document is replaced, so a client that loaded before
             * another window saved would silently drop that window's edits.
             * When the client states the revision it edited from, refuse the
             * write if the stored plan has moved on.
             */
            const expectedRevision = url.searchParams.get("revision");
            const currentRevision = planRevision(ctx);
            if (expectedRevision !== null && expectedRevision !== currentRevision) {
              json(response, 409, {
                error: "The sections changed since this page loaded. Reload the sidebar and try again.",
                code: "stale-revision",
                revision: currentRevision
              });
              return;
            }
            writeStoredDocument(ctx, normalized);
            json(response, 200, {
              ok: true,
              revision: planRevision(ctx),
              sections: normalized.sections.length,
              collapsed: normalized.collapsed.length,
              rules: normalized.rules.length
            });
            return;
          }
          if (request.method === "DELETE") {
            const path = storePath(ctx);
            try {
              if (existsSync(path)) unlinkSync(path);
            } catch (error) {
              json(response, 500, { error: "The stored sections could not be removed: " + errorMessage(error) });
              return;
            }
            bumpRevision();
            json(response, 200, { ok: true, revision: planRevision(ctx), ...defaultDocument() });
            return;
          }
          response.writeHead(405);
          response.end();
        } catch (error) {
          json(response, httpStatusFor(error), { error: errorMessage(error) });
        }
      }
    });
    const disposeAttach = webServer.register({
      kind: "exact",
      path: "/api/workspace-studio/attach",
        handler: async (request, response) => {
        if (!admitOwner(ctx, request, response, json)) return;
        if (request.method !== "POST" && request.method !== "PUT") {
          response.writeHead(405);
          response.end();
          return;
        }
        try {
          const body = await readBody(request);
          const parsed = JSON.parse(body || "{}");
          const sessionId = typeof parsed.sessionId === "string" ? parsed.sessionId.trim() : "";
          const cwd = typeof parsed.cwd === "string" ? parsed.cwd.trim() : "";
          if (sessionId === "" || cwd === "" || !isAbsolute(cwd)) {
            json(response, 400, { error: "Attach requires a session id and an absolute cwd." });
            return;
          }
          const registry = ctx.get("workspaceRegistry");
          if (!registry || typeof registry.list !== "function") {
            json(response, 503, { error: "Workspace registry is unavailable." });
            return;
          }
          const canonical = (value) => {
            try {
              return realpathSync(value);
            } catch {
              return resolve(value);
            }
          };
          const targetPath = canonical(cwd);
          const workspace = registry.list().find((candidate) => canonical(workspaceDirectory(registry, candidate) ?? "") === targetPath);
          if (!workspace) {
            json(response, 404, { error: "No workspace matches that path." });
            return;
          }
          if (workspace.sessionIds.includes(sessionId)) {
            json(response, 200, { ok: true, already: true, workspaceId: workspace.id });
            return;
          }
          await workspace.attachSession(sessionId);
          json(response, 200, { ok: true, workspaceId: workspace.id });
        } catch (error) {
          json(response, httpStatusFor(error), { error: errorMessage(error) });
        }
      }
    });
    const disposeBranch = webServer.register({
      kind: "exact",
      path: "/api/workspace-studio/branch",
        handler: async (request, response) => {
        if (!admitOwner(ctx, request, response, json)) return;
        if (request.method !== "POST" && request.method !== "PUT") {
          response.writeHead(405);
          response.end();
          return;
        }
        try {
          const body = await readBody(request);
          const parsed = JSON.parse(body || "{}");
          const childId = typeof parsed.childId === "string" ? parsed.childId.trim() : "";
          const parentId = typeof parsed.parentId === "string" ? parsed.parentId.trim() : "";
          if (childId === "" || parentId === "" || childId === parentId) {
            json(response, 400, { error: "childId and parentId are required and must differ." });
            return;
          }
          const registry = ctx.get("workspaceRegistry");
          const workspaces = typeof registry?.list === "function" ? registry.list() : [];
          const workspace = workspaces.find((item) => (item.sessionIds ?? []).includes(parentId));
          if (!workspace) {
            json(response, 409, { error: "The parent session is not attached to a workspace." });
            return;
          }
          if (!(workspace.sessionIds ?? []).includes(childId)) {
            json(response, 409, { error: "The child session is not attached to the parent workspace." });
            return;
          }
          const branches = readBranches(ctx);
          const ids = [...(workspace.sessionIds ?? [])];
          const isDescendant = (candidate, ancestor) => {
            let current = candidate;
            for (let depth = 0; depth < 64; depth += 1) {
              if (current === ancestor) return true;
              current = branches[current];
              if (current === undefined) return false;
            }
            return false;
          };
          let anchor = parentId;
          let index = ids.indexOf(anchor);
          if (index < 0) {
            json(response, 409, { error: "The parent session is not in the workspace order." });
            return;
          }
          while (index + 1 < ids.length && isDescendant(ids[index + 1], parentId)) {
            anchor = ids[index + 1];
            index += 1;
          }
          const nextId = ids[index + 1];
          if (nextId === childId) {
            branches[childId] = parentId;
            writeBranches(ctx, branches);
            json(response, 200, { ok: true, workspaceId: workspace.id, unchanged: true });
            return;
          }
          await workspace.insertSessionBefore(childId, nextId);
          branches[childId] = parentId;
          writeBranches(ctx, branches);
          json(response, 200, { ok: true, workspaceId: workspace.id });
        } catch (error) {
          json(response, httpStatusFor(error), { error: errorMessage(error) });
        }
      }
    });
    const disposeOrganizer = registerOrganizer(ctx, runtime);
    return () => {
      disposeOrganizer?.();
      disposeAttach?.();
      disposeBranch?.();
      dispose?.();
    };
  }, "workspace-studio: sections endpoint");
  startOrganizerScheduler(ctx, runtime);
}
