import { createHash } from "node:crypto";

/**
 * Pure helpers for the AI sidebar organizer.
 *
 * The host half of the plugin owns persistence and the model call; this module
 * holds the parts that are worth testing without a profile, a model, or a
 * browser: the organizer settings shape, the prompt, reply parsing, turning a
 * reply into a valid section plan, and the human-readable diff that is stored
 * in the change log.
 */

/** Stored settings/log schema version. */
export const ORGANIZER_VERSION = 1;

/** Default cadence for automatic passes. */
export const DEFAULT_INTERVAL_MINUTES = 360;

/** Automatic passes run hourly at the fastest. */
export const MIN_INTERVAL_MINUTES = 60;

/** Once a day is the slowest selectable cadence. */
export const MAX_INTERVAL_MINUTES = 1440;

/** A reply with more sections than this is truncated before validation. */
export const MAX_PROPOSAL_SECTIONS = 24;

/** Newest change-log entries kept on disk. */
export const MAX_LOG_ENTRIES = 40;

/** Longest accepted section name; the host plan schema accepts the same 64. */
export const MAX_SECTION_NAME = 64;

/** Longest accepted section icon (a single emoji is typically 2 units). */
export const MAX_SECTION_ICON = 8;

/** How often the scheduler checks whether a pass is due. */
export const ORGANIZER_TICK_MS = 60_000;

/** Delay after a host start before the first due check. */
export const ORGANIZER_WARMUP_MS = 10_000;

/** Whole-pass deadline for the auxiliary model call. */
export const ORGANIZER_TIMEOUT_MS = 120_000;

/**
 * Output budget for one plan. The selected model may spend part of this budget
 * on reasoning tokens, so keep a wide margin over the JSON itself: a smaller
 * cap produced cut-off replies and incomplete JSON during QA.
 */
export const ORGANIZER_MAX_TOKENS = 8_192;

/** Section id the organizer never reassigns when "keep Pinned unchanged" is on. */
export const PINNED_SECTION_ID = "pinned";

const STATUSES = new Set(["applied", "noop", "error"]);
const TRIGGERS = new Set(["auto", "manual"]);
const CHANGE_KINDS = new Set([
  "section-added",
  "section-removed",
  "section-renamed",
  "section-restyled",
  "sections-reordered",
  "workspaces-reordered",
  "workspace-moved"
]);
const COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;
const SIGNATURE_PATTERN = /^[a-f0-9]{64}$/;

/**
 * Fresh organizer settings for a profile that has never run the organizer.
 * Automatic passes are enabled by default; the first one is only due after a
 * full interval, so installing the plugin never spends tokens immediately.
 *
 * @param {number} [now] - Epoch milliseconds used for `installedAt`.
 */
export function defaultOrganizerConfig(now = Date.now()) {
  return {
    version: ORGANIZER_VERSION,
    enabled: true,
    intervalMinutes: DEFAULT_INTERVAL_MINUTES,
    protectPinned: true,
    installedAt: new Date(now).toISOString(),
    lastRunAt: null,
    lastStatus: null,
    lastSummary: "",
    lastError: "",
    lastModel: "",
    lastSignature: null
  };
}

/**
 * Coerce stored settings into the supported shape, clamping the cadence and
 * dropping unknown or malformed fields. A missing `enabled` means enabled.
 *
 * @param {unknown} value - Stored settings object.
 * @param {number} [now] - Epoch milliseconds used when `installedAt` is absent.
 */
export function normalizeOrganizerConfig(value, now = Date.now()) {
  const source = value !== null && typeof value === "object" && !Array.isArray(value) ? value : {};
  const rawInterval = Number(source.intervalMinutes);
  const intervalMinutes = Number.isFinite(rawInterval)
    ? Math.min(MAX_INTERVAL_MINUTES, Math.max(MIN_INTERVAL_MINUTES, Math.round(rawInterval)))
    : DEFAULT_INTERVAL_MINUTES;
  return {
    version: ORGANIZER_VERSION,
    enabled: source.enabled !== false,
    intervalMinutes,
    protectPinned: source.protectPinned !== false,
    installedAt: isoOrNull(source.installedAt) ?? new Date(now).toISOString(),
    lastRunAt: isoOrNull(source.lastRunAt),
    lastStatus: typeof source.lastStatus === "string" && STATUSES.has(source.lastStatus) ? source.lastStatus : null,
    lastSummary: truncated(source.lastSummary, 300),
    lastError: truncated(source.lastError, 600),
    lastModel: truncated(source.lastModel, 120),
    lastSignature:
      typeof source.lastSignature === "string" && SIGNATURE_PATTERN.test(source.lastSignature)
        ? source.lastSignature
        : null
  };
}

/**
 * Apply a settings patch from the client and clamp the result. Changing
 * `protectPinned` invalidates the stored signature so the next automatic pass
 * re-evaluates the sidebar under the new rule.
 *
 * @param {ReturnType<typeof normalizeOrganizerConfig>} current - Current settings.
 * @param {unknown} patch - Partial `{enabled, intervalMinutes, protectPinned}`.
 * @param {number} [now] - Epoch milliseconds used when `installedAt` is absent.
 */
export function mergeOrganizerSettings(current, patch, now = Date.now()) {
  const source = patch !== null && typeof patch === "object" && !Array.isArray(patch) ? patch : {};
  const next = { ...current };
  if (source.enabled !== undefined) next.enabled = source.enabled === true;
  if (source.intervalMinutes !== undefined) next.intervalMinutes = source.intervalMinutes;
  if (source.protectPinned !== undefined) next.protectPinned = source.protectPinned === true;
  const normalized = normalizeOrganizerConfig(next, now);
  if (normalized.protectPinned !== current.protectPinned) normalized.lastSignature = null;
  return normalized;
}

/**
 * Next instant an automatic pass is due, or `null` when the organizer is
 * disabled. `lastRunAt` is the anchor; a profile that never ran is anchored at
 * `installedAt`.
 *
 * @param {ReturnType<typeof normalizeOrganizerConfig>} config - Organizer settings.
 */
export function organizerNextRunAt(config) {
  if (!config?.enabled) return null;
  const anchor = Date.parse(config.lastRunAt ?? config.installedAt ?? "");
  if (!Number.isFinite(anchor)) return null;
  return new Date(anchor + config.intervalMinutes * 60_000).toISOString();
}

/**
 * Whether the automatic scheduler will skip the next due pass because the
 * sidebar has not changed since the previous run. In that state there is no
 * meaningful clock time for a pass: it happens after the sidebar changes.
 *
 * @param {ReturnType<typeof normalizeOrganizerConfig>} config - Organizer settings.
 * @param {{sections?: Array<object>}} plan - Current section plan.
 * @param {Array<{id: string}>} workspaces - Current workspace list.
 */
export function organizerWaitingForChanges(config, plan, workspaces) {
  if (!config?.enabled) return false;
  if (config.lastSignature === null) return false;
  if (!Array.isArray(workspaces) || workspaces.length === 0) return false;
  return config.lastSignature === workspaceFingerprint(plan, workspaces);
}

/**
 * Stable digest of everything a pass reads: the current section plan and the
 * workspace list. Used to skip automatic passes when nothing changed, so an
 * idle sidebar costs no model tokens.
 *
 * @param {{sections?: Array<{id: string, name: string, icon?: string, color?: string, ids?: string[]}>}} plan
 * @param {Array<{id: string, title?: string, path?: string, sessions?: number}>} workspaces
 */
export function workspaceFingerprint(plan, workspaces) {
  const sections = (Array.isArray(plan?.sections) ? plan.sections : []).map((section) => [
    section.id,
    section.name,
    section.icon ?? "",
    section.color ?? "",
    [...(Array.isArray(section.ids) ? section.ids : [])]
  ]);
  const list = (Array.isArray(workspaces) ? workspaces : [])
    .map((workspace) => [
      String(workspace?.id ?? ""),
      String(workspace?.title ?? ""),
      String(workspace?.path ?? ""),
      Number(workspace?.sessions ?? 0)
    ])
    .sort((left, right) => (left[0] < right[0] ? -1 : left[0] > right[0] ? 1 : 0));
  return createHash("sha256").update(JSON.stringify({ sections, workspaces: list })).digest("hex");
}

const SYSTEM_PROMPT = [
  "You organize the Workspaces sidebar of DeepSeek Harness, a coding agent app.",
  "The sidebar lists project directories (workspaces). The user groups them into named, collapsible sections that act as folders. You receive the current sections, the auto-placement rules, and every workspace, and you return a tidier section plan.",
  "",
  "Goals:",
  "- Group related projects: same product, repository family, client, or purpose.",
  "- Use concrete, scannable names in sentence case, for example \"DSH plugins\", \"Client apps\", \"Finance demos\".",
  "- Keep the plan small: usually 2-6 sections, never one section per workspace.",
  "- Put the most important or most active groups near the top.",
  "- Keep an existing section id when you keep or rename that section. Invent a short lowercase id only for a genuinely new section.",
  "- Add an icon (one emoji) and an accent colour (#rrggbb) only when it helps scanning; otherwise use an empty string.",
  "- Keep an existing section's icon and colour unless there is a clear reason to change them, and do not restyle a section you are otherwise leaving alone.",
  "- Prefer stability. If the current grouping already makes sense, return it unchanged. Move a workspace only when it clearly belongs elsewhere.",
  "- Auto-placement rules file matching workspaces into a section. Keep the target section and its id so those rules keep working.",
  `- Stay within ${MAX_PROPOSAL_SECTIONS} sections and ${MAX_SECTION_NAME} characters per section name.`,
  "- Sections marked \"locked\": true must be returned exactly as given: same id, name, icon, colour, workspace ids, and the same position among the other sections.",
  "",
  "Output rules:",
  "- Reply with exactly one JSON object and nothing else: no markdown fences, no commentary.",
  "- Put every workspace id exactly once across all sections.",
  "- Never invent workspace ids and never drop a workspace.",
  "- Use this shape:",
  '{"sections":[{"id":"plugins","name":"DSH plugins","icon":"🔌","color":"#4d6bfe","workspaceIds":["id1","id2"]}]}'
].join("\n");

/**
 * Build the system/user messages for one organizing pass.
 *
 * @param {{plan: object, workspaces: Array<object>, protectPinned: boolean}} input
 */
export function buildOrganizerPrompt({ plan, workspaces, protectPinned }) {
  const sections = (Array.isArray(plan?.sections) ? plan.sections : []).map((section) => {
    const entry = {
      id: section.id,
      name: section.name,
      icon: section.icon ?? "",
      color: section.color ?? "",
      workspaceIds: [...(Array.isArray(section.ids) ? section.ids : [])]
    };
    if (protectPinned && section.id === PINNED_SECTION_ID) entry.locked = true;
    return entry;
  });
  const payload = {
    sections,
    // Rules are not the organizer's to change, but naming their target sections
    // stops it from deleting a section the user's auto-placement depends on.
    rules: (Array.isArray(plan?.rules) ? plan.rules : [])
      .filter((rule) => rule !== null && typeof rule === "object")
      .map((rule) => ({ pattern: String(rule.pattern ?? ""), sectionId: String(rule.sectionId ?? "") })),
    workspaces: (Array.isArray(workspaces) ? workspaces : []).map((workspace) => ({
      id: String(workspace.id ?? ""),
      title: String(workspace.title ?? ""),
      path: String(workspace.path ?? ""),
      sessions: Number(workspace.sessions ?? 0)
    }))
  };
  return { system: SYSTEM_PROMPT, user: JSON.stringify(payload, null, 2) };
}

/**
 * Parse a model reply into `{summary, sections}` without checking it against
 * the real workspace list. Accepts either `workspaceIds` or `ids` per section.
 *
 * @param {string} text - Raw model output.
 */
export function parseOrganizerReply(text) {
  const scan = scanJsonObjects(text);
  /*
   * Prefer the first object that actually carries a sections array. A model
   * that wraps the plan in an envelope, or mentions an example object in prose,
   * should not make the real plan unreachable.
   */
  const reply =
    scan.objects.find((item) => Array.isArray(item?.sections) && item.sections.length > 0) ??
    scan.objects.find((item) => Array.isArray(item?.sections)) ??
    scan.objects[0] ??
    null;
  if (reply === null) throw new Error(scan.error);
  const rawSections = Array.isArray(reply?.sections) ? reply.sections : null;
  if (rawSections === null) {
    throw new Error("The organizer reply did not contain a sections array.");
  }
  const sections = [];
  for (const item of rawSections.slice(0, MAX_PROPOSAL_SECTIONS)) {
    if (item === null || typeof item !== "object" || Array.isArray(item)) continue;
    const idsSource = Array.isArray(item.workspaceIds) ? item.workspaceIds : Array.isArray(item.ids) ? item.ids : [];
    const ids = [];
    for (const value of idsSource.slice(0, 2_000)) {
      if (typeof value !== "string") continue;
      const trimmed = value.trim();
      if (trimmed !== "") ids.push(trimmed);
    }
    sections.push({
      id: typeof item.id === "string" ? item.id.trim() : "",
      name: typeof item.name === "string" ? item.name.trim() : "",
      icon: typeof item.icon === "string" ? item.icon.trim() : "",
      color: typeof item.color === "string" ? item.color.trim() : "",
      ids
    });
  }
  if (sections.length === 0) {
    throw new Error("The organizer reply contained no usable sections.");
  }
  const summary = typeof reply.summary === "string" ? reply.summary.trim().slice(0, 200) : "";
  return { summary, sections };
}

/**
 * Turn a parsed reply into a plan that is safe to persist: known workspace ids
 * only, no duplicates, valid names/icons/colours, a locked Pinned section
 * restored verbatim, and omitted workspaces kept where they were before.
 *
 * @param {{proposal: {sections: Array<object>}, currentPlan: object, workspaces: Array<object>, protectPinned: boolean}} input
 */
export function buildOrganizerPlan({ proposal, currentPlan, workspaces, protectPinned }) {
  /** @type {Map<string, object>} */
  const known = new Map();
  for (const workspace of Array.isArray(workspaces) ? workspaces : []) {
    const id = typeof workspace?.id === "string" ? workspace.id : "";
    if (id !== "") known.set(id, workspace);
  }
  if (known.size === 0) throw new Error("There are no workspaces to organize.");

  const currentSections = Array.isArray(currentPlan?.sections) ? currentPlan.sections : [];
  /*
   * Section ids that already exist may contain characters the organizer's own
   * id pattern rejects. Reusing such an id verbatim keeps the section (and its
   * collapsed state and rules) stable instead of turning it into remove+add.
   */
  const existingSectionIds = new Set(
    currentSections
      .map((section) => (typeof section?.id === "string" ? section.id : ""))
      .filter((id) => id !== "")
  );
  const lockedSection =
    protectPinned === true
      ? currentSections.find((section) => section.id === PINNED_SECTION_ID) ?? null
      : null;
  const lockedIds = new Set(Array.isArray(lockedSection?.ids) ? lockedSection.ids : []);
  const reserved = new Set(lockedSection === null ? [] : [lockedSection.id]);
  const used = new Set(lockedIds);
  const proposed = Array.isArray(proposal?.sections) ? proposal.sections : [];

  const working = [];
  let lockedProposalIndex = -1;
  for (const raw of proposed) {
    if (raw === null || typeof raw !== "object") continue;
    const rawId = typeof raw.id === "string" ? raw.id.trim() : "";
    if (lockedSection !== null && rawId === lockedSection.id) {
      lockedProposalIndex = working.length;
      continue;
    }
    const id = uniqueSectionId(rawId, raw.name, reserved, existingSectionIds);
    const name = sectionName(raw.name);
    const icon = sectionIcon(raw.icon);
    const color = sectionColor(raw.color);
    const existedBefore = currentSections.some((section) => section.id === id);
    const ids = [];
    const sourceIds = Array.isArray(raw.ids) ? raw.ids : Array.isArray(raw.workspaceIds) ? raw.workspaceIds : [];
    for (const value of sourceIds) {
      const workspaceId = typeof value === "string" ? value.trim() : "";
      if (workspaceId === "" || !known.has(workspaceId) || used.has(workspaceId)) continue;
      used.add(workspaceId);
      ids.push(workspaceId);
    }
    // A brand-new empty section is dropped; an existing one is kept for now so
    // omitted workspaces below can fall back to the section they were in.
    if (ids.length === 0 && !existedBefore) continue;
    working.push({ id, name, icon, color, ids });
  }

  if (lockedSection !== null) {
    const originalIndex = currentSections.findIndex((section) => section.id === lockedSection.id);
    const fallbackIndex = originalIndex < 0 ? 0 : originalIndex;
    const insertAt = Math.max(
      0,
      Math.min(lockedProposalIndex >= 0 ? lockedProposalIndex : fallbackIndex, working.length)
    );
    // The locked section is restored verbatim: the current plan is already
    // validated by the host, so its name is not re-truncated or re-sanitised.
    working.splice(insertAt, 0, {
      id: lockedSection.id,
      name: typeof lockedSection.name === "string" && lockedSection.name.trim() !== "" ? lockedSection.name : "Pinned",
      icon: typeof lockedSection.icon === "string" ? lockedSection.icon : "",
      color: typeof lockedSection.color === "string" ? lockedSection.color : "",
      ids: [...lockedIds]
    });
  }

  // Keep workspaces the model forgot where they were before instead of losing
  // them from the plan; a workspace with no surviving section stays in Unsorted.
  for (const id of known.keys()) {
    if (used.has(id)) continue;
    const previous = currentSections.find((section) => Array.isArray(section.ids) && section.ids.includes(id));
    if (previous === undefined) continue;
    const target = working.find((section) => section.id === previous.id);
    if (target === undefined) continue;
    target.ids.push(id);
    used.add(id);
  }

  // An existing empty section is a deliberate editor state (it stays hidden
  // until it holds a workspace) and auto-placement rules may already target it.
  // Keep such a section, and its rules, even when the model omitted it. Brand
  // new empty sections were skipped when the proposal was read above.
  for (const section of currentSections) {
    if (working.some((item) => item.id === section.id)) continue;
    if (section.id === lockedSection?.id) continue;
    if (Array.isArray(section.ids) && section.ids.length > 0) continue;
    const targeted = (Array.isArray(currentPlan?.rules) ? currentPlan.rules : []).some(
      (rule) => rule !== null && typeof rule === "object" && rule.sectionId === section.id
    );
    if (!targeted) continue;
    const originalIndex = currentSections.findIndex((item) => item.id === section.id);
    const insertAt = Math.max(0, Math.min(originalIndex < 0 ? working.length : originalIndex, working.length));
    working.splice(insertAt, 0, {
      id: section.id,
      name: typeof section.name === "string" && section.name.trim() !== "" ? section.name : "Untitled section",
      icon: typeof section.icon === "string" ? section.icon : "",
      color: typeof section.color === "string" ? section.color : "",
      ids: []
    });
  }

  if (working.length === 0) {
    throw new Error("The organizer reply contained no sections with known workspaces.");
  }

  const sectionIds = new Set(working.map((section) => section.id));
  const collapsed = (Array.isArray(currentPlan?.collapsed) ? currentPlan.collapsed : []).filter((id) =>
    sectionIds.has(id)
  );
  const rules = (Array.isArray(currentPlan?.rules) ? currentPlan.rules : []).filter(
    (rule) => rule !== null && typeof rule === "object" && sectionIds.has(rule.sectionId)
  );
  return {
    version: 1,
    sections: working.map((section) => ({
      id: section.id,
      name: section.name,
      icon: section.icon,
      color: section.color,
      ids: [...section.ids]
    })),
    collapsed,
    rules: rules.map((rule) => ({ id: String(rule.id), pattern: String(rule.pattern), sectionId: String(rule.sectionId) }))
  };
}

/**
 * Describe every user-visible difference between two plans as change records
 * the change log and the review UI can render.
 *
 * @param {object} before - Previous plan.
 * @param {object} after - New plan.
 * @param {(workspaceId: string) => string} [titleOf] - Workspace display title resolver.
 * @param {Set<string>} [validWorkspaceIds] - Ids that still exist; others are ignored.
 */
export function diffPlans(before, after, titleOf, validWorkspaceIds) {
  const changes = [];
  const beforeSections = Array.isArray(before?.sections) ? before.sections : [];
  const afterSections = Array.isArray(after?.sections) ? after.sections : [];
  const beforeById = new Map(beforeSections.map((section) => [section.id, section]));
  const afterById = new Map(afterSections.map((section) => [section.id, section]));

  for (const section of afterSections) {
    if (!beforeById.has(section.id)) {
      changes.push({ kind: "section-added", sectionId: section.id, name: section.name });
    }
  }
  for (const section of beforeSections) {
    if (!afterById.has(section.id)) {
      changes.push({ kind: "section-removed", sectionId: section.id, name: section.name });
    }
  }
  for (const section of afterSections) {
    const previous = beforeById.get(section.id);
    if (previous === undefined) continue;
    if (previous.name !== section.name) {
      changes.push({ kind: "section-renamed", sectionId: section.id, from: previous.name, to: section.name });
    }
    const iconChanged = (previous.icon ?? "") !== (section.icon ?? "");
    const colorChanged = (previous.color ?? "") !== (section.color ?? "");
    if (iconChanged || colorChanged) {
      changes.push({ kind: "section-restyled", sectionId: section.id, name: section.name, iconChanged, colorChanged });
    }
  }
  const commonBefore = beforeSections.filter((section) => afterById.has(section.id)).map((section) => section.id);
  const commonAfter = afterSections.filter((section) => beforeById.has(section.id)).map((section) => section.id);
  if (commonBefore.join("\u0000") !== commonAfter.join("\u0000")) {
    changes.push({
      kind: "sections-reordered",
      before: commonBefore.map((id) => beforeById.get(id).name),
      after: commonAfter.map((id) => afterById.get(id).name)
    });
  }

  const sectionOf = (sections) => {
    const map = new Map();
    for (const section of sections) {
      for (const id of Array.isArray(section.ids) ? section.ids : []) map.set(id, section);
    }
    return map;
  };
  const beforeMap = sectionOf(beforeSections);
  const afterMap = sectionOf(afterSections);
  const universe = new Set([...beforeMap.keys(), ...afterMap.keys()]);
  for (const id of [...universe]) {
    if (validWorkspaceIds instanceof Set && !validWorkspaceIds.has(id)) universe.delete(id);
  }
  for (const id of universe) {
    const from = beforeMap.get(id) ?? null;
    const to = afterMap.get(id) ?? null;
    if ((from?.id ?? null) === (to?.id ?? null)) continue;
    const title = typeof titleOf === "function" ? titleOf(id) : "";
    changes.push({
      kind: "workspace-moved",
      workspaceId: id,
      title: typeof title === "string" && title !== "" ? title : id,
      fromSectionId: from?.id ?? null,
      fromName: from?.name ?? "Unsorted",
      toSectionId: to?.id ?? null,
      toName: to?.name ?? "Unsorted"
    });
  }

  // Same-section order is part of the plan too; a pure reorder still has to be
  // applied and shown in the log.
  for (const section of afterSections) {
    const previous = beforeById.get(section.id);
    if (previous === undefined) continue;
    const afterIds = new Set(Array.isArray(section.ids) ? section.ids : []);
    const beforeIds = new Set(Array.isArray(previous.ids) ? previous.ids : []);
    const sharedBefore = (Array.isArray(previous.ids) ? previous.ids : []).filter((id) => afterIds.has(id));
    const sharedAfter = (Array.isArray(section.ids) ? section.ids : []).filter((id) => beforeIds.has(id));
    if (sharedBefore.join("\u0000") === sharedAfter.join("\u0000")) continue;
    changes.push({ kind: "workspaces-reordered", sectionId: section.id, name: section.name });
  }
  return changes;
}

/**
 * One-sentence summary of a change list, used when the model returned no
 * summary of its own.
 *
 * @param {Array<object>} changes
 */
export function describeChanges(changes) {
  const list = Array.isArray(changes) ? changes : [];
  let moves = 0;
  let added = 0;
  let removed = 0;
  let renamed = 0;
  let restyled = 0;
  let reordered = false;
  let reorderedWorkspaces = 0;
  for (const change of list) {
    if (change?.kind === "workspace-moved") moves += 1;
    else if (change?.kind === "section-added") added += 1;
    else if (change?.kind === "section-removed") removed += 1;
    else if (change?.kind === "section-renamed") renamed += 1;
    else if (change?.kind === "section-restyled") restyled += 1;
    else if (change?.kind === "sections-reordered") reordered = true;
    else if (change?.kind === "workspaces-reordered") reorderedWorkspaces += 1;
  }
  const parts = [];
  if (moves > 0) parts.push(`moved ${moves} workspace${moves === 1 ? "" : "s"}`);
  if (added > 0) parts.push(`added ${added} section${added === 1 ? "" : "s"}`);
  if (removed > 0) parts.push(`removed ${removed} section${removed === 1 ? "" : "s"}`);
  if (renamed > 0) parts.push(`renamed ${renamed} section${renamed === 1 ? "" : "s"}`);
  if (restyled > 0) parts.push(`updated ${restyled} section${restyled === 1 ? "" : "s"}`);
  if (reordered) parts.push("reordered the sections");
  if (reorderedWorkspaces > 0) {
    parts.push(`reordered workspaces in ${reorderedWorkspaces} section${reorderedWorkspaces === 1 ? "" : "s"}`);
  }
  if (parts.length === 0) return "No changes.";
  const joined =
    parts.length === 1
      ? parts[0]
      : `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
  return `${joined.charAt(0).toUpperCase()}${joined.slice(1)}.`;
}

/**
 * Coerce the on-disk change log, dropping malformed entries and keeping only
 * the newest `MAX_LOG_ENTRIES` applied runs that still have both plan snapshots.
 *
 * @param {unknown} value
 */
export function normalizeOrganizerLog(value) {
  const entries = [];
  const raw = Array.isArray(value?.entries) ? value.entries : [];
  for (const item of raw) {
    const entry = normalizeLogEntry(item);
    if (entry === null) continue;
    entries.push(entry);
    if (entries.length >= MAX_LOG_ENTRIES) break;
  }
  return { version: ORGANIZER_VERSION, entries };
}

/**
 * Prepend one applied-run entry to a log and trim it to the retention cap.
 *
 * @param {{entries: Array<object>}} log
 * @param {object} entry
 */
export function appendOrganizerEntry(log, entry) {
  const entries = [entry, ...(Array.isArray(log?.entries) ? log.entries : [])].slice(0, MAX_LOG_ENTRIES);
  return { version: ORGANIZER_VERSION, entries };
}

/** Strip plan snapshots before sending log entries to the browser. */
export function publicLogEntries(log) {
  return (Array.isArray(log?.entries) ? log.entries : []).map((entry) => ({
    id: entry.id,
    at: entry.at,
    trigger: entry.trigger,
    status: entry.status,
    summary: entry.summary,
    changes: entry.changes,
    provider: entry.provider,
    model: entry.model,
    durationMs: entry.durationMs,
    tokens: entry.tokens,
    undoneAt: entry.undoneAt
  }));
}

function normalizeLogEntry(item) {
  if (item === null || typeof item !== "object" || Array.isArray(item)) return null;
  const id = truncated(item.id, 80);
  const at = isoOrNull(item.at);
  const trigger = typeof item.trigger === "string" && TRIGGERS.has(item.trigger) ? item.trigger : "auto";
  if (id === "" || at === null) return null;
  const before = snapshotPlan(item.before);
  const after = snapshotPlan(item.after);
  if (before === null || after === null) return null;
  const changes = Array.isArray(item.changes)
    ? item.changes.filter((change) => change !== null && typeof change === "object" && CHANGE_KINDS.has(change.kind))
    : [];
  /*
   * Older versions stored the model's prose as the entry summary. That text
   * could claim moves that reconciliation had dropped, leaving an entry whose
   * headline disagreed with the changes listed beneath it. Summaries are
   * derived from the validated diff now, so do the same when reading the old
   * entries instead of repeating their unverified claims forever.
   */
  const summary = describeChanges(changes);
  const tokens =
    item.tokens !== null && typeof item.tokens === "object" && !Array.isArray(item.tokens)
      ? {
          inputTokens: Number.isFinite(Number(item.tokens.inputTokens)) ? Number(item.tokens.inputTokens) : 0,
          outputTokens: Number.isFinite(Number(item.tokens.outputTokens)) ? Number(item.tokens.outputTokens) : 0
        }
      : null;
  return {
    id,
    at,
    trigger,
    status: "applied",
    summary,
    changes,
    provider: truncated(item.provider, 80),
    model: truncated(item.model, 120),
    durationMs: Number.isFinite(Number(item.durationMs)) ? Math.max(0, Math.round(Number(item.durationMs))) : 0,
    tokens,
    before,
    after,
    undoneAt: isoOrNull(item.undoneAt)
  };
}

function snapshotPlan(value) {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return null;
  if (!Array.isArray(value.sections)) return null;
  const sections = [];
  for (const section of value.sections) {
    if (section === null || typeof section !== "object" || Array.isArray(section)) return null;
    if (typeof section.id !== "string" || section.id === "") return null;
    if (typeof section.name !== "string") return null;
    if (!Array.isArray(section.ids) || section.ids.some((id) => typeof id !== "string")) return null;
    sections.push({
      id: section.id,
      name: section.name,
      icon: typeof section.icon === "string" ? section.icon : "",
      color: typeof section.color === "string" ? section.color : "",
      ids: [...section.ids]
    });
  }
  const collapsed = Array.isArray(value.collapsed)
    ? value.collapsed.filter((id) => typeof id === "string")
    : [];
  const rules = Array.isArray(value.rules)
    ? value.rules
        .filter((rule) => rule !== null && typeof rule === "object")
        .map((rule) => ({
          id: String(rule.id ?? ""),
          pattern: String(rule.pattern ?? ""),
          sectionId: String(rule.sectionId ?? "")
        }))
        .filter((rule) => rule.id !== "" && rule.pattern !== "" && rule.sectionId !== "")
    : [];
  return { version: 1, sections, collapsed, rules };
}

const SECTION_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

/**
 * Pick a section id that is free in `reserved`, keeping a proposed id when it
 * is either already in use by this plan or well formed. Numeric suffixes keep
 * the id within the host plan schema's 64-character cap.
 *
 * @param {string} rawId - proposed id.
 * @param {string} rawName - proposed name, used to derive an id when needed.
 * @param {Set<string>} reserved - ids already claimed; the result is added.
 * @param {Set<string>} existingIds - ids that exist in the current plan.
 */
function uniqueSectionId(rawId, rawName, reserved, existingIds) {
  const cleaned = typeof rawId === "string" ? rawId.trim().slice(0, MAX_SECTION_NAME) : "";
  const keepProposed = cleaned !== "" && (existingIds.has(cleaned) || SECTION_ID_PATTERN.test(cleaned));
  const base = keepProposed ? cleaned : slugify(rawName) || "section";
  let id = base;
  let counter = 2;
  while (reserved.has(id)) {
    const suffix = `-${counter}`;
    id = `${base.slice(0, Math.max(1, MAX_SECTION_NAME - suffix.length))}${suffix}`;
    counter += 1;
  }
  reserved.add(id);
  return id;
}

function sectionName(value) {
  const name = truncatedCodePoints(value, MAX_SECTION_NAME);
  return name === "" ? "Untitled section" : name;
}

function sectionIcon(value) {
  const icon = truncatedCodePoints(value, MAX_SECTION_ICON);
  return icon.replaceAll("\n", "").replaceAll("\r", "");
}

/**
 * Truncate by whole code points within a UTF-16 budget. A plain `slice` can cut
 * an emoji in half and leave a lone surrogate, which renders as `�`.
 * @param {unknown} value - candidate text.
 * @param {number} limit - maximum UTF-16 units to keep.
 * @returns {string} the trimmed prefix.
 */
function truncatedCodePoints(value, limit) {
  if (typeof value !== "string") return "";
  let out = "";
  for (const character of value.trim()) {
    if (out.length + character.length > limit) break;
    out += character;
  }
  return out;
}

function sectionColor(value) {
  const color = typeof value === "string" ? value.trim() : "";
  return COLOR_PATTERN.test(color) ? color.toLowerCase() : "";
}

function slugify(value) {
  return String(value ?? "")
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

/**
 * Collect every balanced top-level JSON object in a model reply. Small models
 * sometimes wrap the plan in prose or emit an example object before the real
 * one, so scanning all candidates is more useful than trusting the first `{`.
 *
 * @param {string} text - raw model output.
 * @returns {{objects: Array<object>, error: string}} parsed objects and the
 *   reason the scan failed when it found none.
 */
function scanJsonObjects(text) {
  if (typeof text !== "string") {
    return { objects: [], error: "The organizer reply was empty." };
  }
  let source = text.trim();
  if (source === "") {
    return { objects: [], error: "The organizer reply was empty." };
  }
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(source);
  if (fenced !== null) source = fenced[1].trim();
  if (source === "") {
    return { objects: [], error: "The organizer reply was empty." };
  }
  if (source.indexOf("{") < 0) {
    return { objects: [], error: "The organizer reply did not contain a JSON object." };
  }
  const objects = [];
  let sawComplete = false;
  let parseError = null;
  for (let start = source.indexOf("{"); start >= 0; start = source.indexOf("{", start + 1)) {
    const end = balancedObjectEnd(source, start);
    if (end < 0) continue;
    sawComplete = true;
    try {
      objects.push(JSON.parse(source.slice(start, end + 1)));
    } catch (error) {
      if (parseError === null) parseError = error;
    }
  }
  if (objects.length > 0) return { objects, error: "" };
  if (sawComplete) {
    const message = parseError instanceof Error ? parseError.message : String(parseError);
    return { objects: [], error: `The organizer reply was not valid JSON (${message}).` };
  }
  return { objects: [], error: "The organizer reply ended before the JSON object was complete." };
}

/**
 * Index of the `}` that closes the object opening at `start`, or -1 when the
 * object is unfinished. Braces inside JSON strings do not count.
 *
 * @param {string} source
 * @param {number} start
 */
function balancedObjectEnd(source, start) {
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let index = start; index < source.length; index += 1) {
    const character = source[index];
    if (inString) {
      if (escaped) escaped = false;
      else if (character === "\\") escaped = true;
      else if (character === '"') inString = false;
      continue;
    }
    if (character === '"') {
      inString = true;
      continue;
    }
    if (character === "{") depth += 1;
    else if (character === "}") {
      depth -= 1;
      if (depth === 0) return index;
    }
  }
  return -1;
}

function isoOrNull(value) {
  if (typeof value !== "string") return null;
  const time = Date.parse(value);
  return Number.isFinite(time) ? new Date(time).toISOString() : null;
}

function truncated(value, limit) {
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  return trimmed.length > limit ? trimmed.slice(0, limit) : trimmed;
}
