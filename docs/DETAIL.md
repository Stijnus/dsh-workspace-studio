# Workspace studio

Workspace studio has two layers that share the sidebar:

- **Sections** restructure the native Workspaces list in the browser. They are a
  view layer: the Host still owns the workspace registry.
- **Conversation moves** copy a session into a new Session bound to another
  workspace, archive the original, organize a folder in bulk, and delete a
  closed conversation. These are Host operations.

The Host runs them as two Loader rows (`index.js` for moves, `sections.js` for
sections), and the browser half registers both under one client module so a
failure in the DOM-level section layer cannot take down move/delete.

## Sections

A fresh profile starts with an empty plan; create sections with the pencil in
the Workspaces header. A profile migrating from the private
`dsh-workspace-studio` plugin keeps its plan: the first run copies
`plugin-data/dsh-workspace-studio/` into
`plugin-data/dsh-workspace-studio/`. Order inside a section is by how actively
the workspace is used, so the current project is usually the first row.

## Dragging in the sidebar

Workspace rows in the sidebar are drop sources and rows and section headers are
drop targets:

- Section header: move the workspace into that section. The top half inserts at
  the start and the bottom half at the end, so it also works for a collapsed
  section.
- Row inside a section: insert before/after that row, following that row's
  section. Dropping above/below a row in the same section reorders it.
- Row in the unsorted leftovers: take the workspace out of its section.

Drops are applied optimistically and saved immediately; a failed save restores
the previous plan. The editor remains the keyboard-friendly alternative.

The same move is available from the workspace row's context menu:
**Move to section** opens a submenu of the sections plus **Unsorted**. The
workspace's current section is disabled; choosing a target saves the plan and
shows a confirmation toast. A failed save restores the previous plan and
reports the failure in the toast.

## Header actions

Each section header shows a **⋯** button on hover/focus. It offers:

- **Rename section…** — inline text field, Enter/blur commits, Escape cancels;
- **Add workspace…** — opens the host folder picker, registers the folder as a
  workspace, and appends it to that section (unavailable hosts report a toast);
- **Edit sections…** — opens the full editor;
- **Move section up/down**;
- **Collapse all sections / Expand all sections**;
- **Delete section** — moves its workspaces to Unsorted and offers Undo in the
  toast.

## Editing sections

Open the editor with the pencil button in the **Workspaces** header, next to
Search, View options and Add workspace. The host sizes that action strip to
exactly two 28px buttons and clips overflow, so the plugin widens it to 92px
(from the `data-sidebar-workspace-header` ancestor) to keep the native Add
workspace button visible; the host's search-expanded collapse is preserved.

- **Rename** a section by editing its name field.
- **Reorder** a section by dragging its grip handle in the card header, or by
  focusing the handle and pressing the up/down arrow keys. **Delete** it with
  Delete (its workspaces move to Unsorted).
- **Move a workspace** by dragging its row grip onto another section card, onto
  a row inside another section (before/after it), or onto the Unsorted card.
  The dropdown on its row remains as a keyboard-friendly alternative.
- **Reorder inside a section** by dragging its row grip above or below another
  row; the row's up/down arrows still work, and × removes it from the section.
- **Reorder in Unsorted** by dragging a row above or below another Unsorted
  row; the Host's durable workspace order is updated, and a row dropped from
  a section lands at that same position in Unsorted.
- **Add section** appends a new empty section.
- **Reset to defaults** loads the package plan into the draft.

**Save** persists the plan to the current profile
(`plugin-data/dsh-workspace-studio/sections.json`), updates the sidebar
immediately and writes a `.bak` of the previous file. **Cancel** discards the
draft. Empty sections are allowed but stay hidden in the sidebar until they
contain a workspace.

## Active conversation first

Each workspace group is a column whose selected session row is ordered before
its siblings, directly under the workspace row. The group containing the
active session is also moved to the front of its section in the rendered list.
The native session order and the saved workspace plan are left untouched; the
session order is CSS keyed on `aria-selected`, and the group promotion is
recomputed on every render, so switching conversations moves the new active
row and group to the top.

## Appearance and activity

Each section in the plan may carry `icon` (up to 8 characters, typically an
emoji) and `color` (`#rrggbb`, lower-cased by the host). The header renders the
icon, a dot using the colour, and a running-session badge. The badge sums
`workspace.sessionIds` whose session summary reports `running` from the client
workspace and session services; the two-second apply loop refreshes it even
when a workspace's session rows are collapsed.

## View modes

The section layer is only valid for the flat **WorkSpace** grouping. Detection
uses the presence of a workspace row nested inside a group section; that marks
**Workspace Tree**. With no workspace row in the list, the native **In one
list** mode is active. In either case `applyNow` removes section headers,
restores every top-level group, hides the custom edit button, and leaves native
ordering to the view. Branch-row decoration still runs against the tree.

## Branches

Native branch children are ordinary Sessions attached to the source Workspace;
their section membership therefore follows that Workspace. The plugin wraps
`uiWorkspace.forkSession`, receives the exact child id, stores
`child -> parent`, and calls `workspaces.insertSessionBefore` to place the child
immediately after the parent (and after earlier siblings). The link is stored
in `dsh.workspace-studio.branch-parents.v1`; branch ids are stored in
`dsh.workspace-studio.branches.v1`, so renames do not break the tree. A
title-based fallback runs only for branches that predate the hook. The header
badge sums branch ids currently in each section's workspaces; the indentation
and tree line are CSS on the workspace-group session rows.

## Auto-placement rules

`rules` in the plan is an ordered list of `{ id, pattern, sectionId }`. For a
workspace not present in any section, the client compares the rule pattern to
the canonical host path and the display title, case-insensitively and ignoring
a trailing slash: a path matches itself or a child path, and a title matches a
prefix. The first matching rule wins, and the workspace is appended to that
section and saved. Rules only run for unassigned workspaces; a manual move is
never overridden. The editor preview evaluates rules against the current
unassigned set, and a failed automatic save reports a toast.

## Undo and failures

Plan changes made from the sidebar (drag, context-menu move, rename, section
reorder, delete, add workspace) are applied optimistically and saved. On
success a toast offers **Undo**; on failure the previous plan is restored and
the toast reports the error. The last change can also be undone with **⌘Z**
(Ctrl+Z outside text fields) or the header menu's **Undo last change**. Editor
saves show failures inline and offer Undo in the success toast.

## AI organizer

The editor dialog has two tabs. **Sections** is the manual editor described
above; **AI organizer** configures a background pass over the same plan.

### What a pass does

The host half collects the current plan, its auto-placement rules and every
workspace (display title, directory path, session count), builds a compact
prompt, and calls the profile's default model through `ctx.llm.prepareCall`
with the default route. The call pins the model's lowest advertised reasoning
effort and a generous output budget, because reasoning tokens are paid from the
same budget as the JSON, and a reply cut off by the budget is reported as
truncation instead of a parse failure. The model is asked for one JSON object
holding a section list (invented ids, names up to the host plan's 64 characters,
optional emoji icon, optional `#rrggbb` accent, and workspace ids). The reply is
parsed defensively: a plan wrapped in prose or preceded by an example object is
still found; the host then reconciles it against reality:

- unknown workspace ids are dropped, duplicate ids are kept once, and a
  workspace missing from the reply stays in the section it came from (or in
  Unsorted when that section no longer exists);
- section ids and names are sanitised, duplicate ids get a numeric suffix, and
  brand-new empty sections are dropped;
- existing empty sections are preserved (an empty section is a deliberate
  editor state); one targeted by an auto-placement rule is kept even when the
  reply omitted it, so the rule keeps working;
- with **Keep Pinned untouched** on, the existing `pinned` section is restored
  verbatim at the position the model gave it (or its previous position when the
  reply omitted it), and its workspaces cannot be reassigned;
- collapsed ids and auto-placement rules are preserved for sections that still
  exist; rules pointing at removed sections are dropped.

The reconciled plan is diffed against the current plan. Section additions,
removals, renames, appearance changes, section/workspace reorders and workspace
moves each become a change record. The log summary is generated from that diff,
not from the model's own narrative, so it never claims a move that validation
dropped. If the change list is empty the run is a no-op and writes nothing.
Otherwise the plan is saved through the same atomic writer as the editor, and a
log entry with before/after snapshots is appended. A no-op records the
fingerprint of the unchanged plan, so the scheduler does not repeat the call.

### Scheduling and cost

Settings live in `organizer.json`: `enabled` (default true), `intervalMinutes`
(default 360, clamped 60–1440) and `protectPinned` (default true). The first
ever plan is anchored at `installedAt`, so the first automatic pass is only due
one interval after installation. A one-minute timer checks whether a pass is
due; before calling the model it compares a SHA-256 fingerprint of the current
plan plus workspace list with the fingerprint stored after the previous pass.
When they match, the pass is skipped silently, so an unchanged sidebar costs no
tokens. The organizer status reports that it is waiting for the sidebar to
change rather than showing an overdue next-pass time. Manual **Run now** bypasses
the fingerprint and interval. A failed pass stores its error and the plan is
unchanged.

### Change log and undo

`organizer-log.json` keeps the newest 40 applied passes. Each entry stores the
id, timestamp, trigger (automatic/manual), model, duration, token usage,
deterministic summary, change records and the complete `before`/`after` plans. The browser
receives the entries without the plan snapshots. **Undo** POSTs the entry id;
the host restores `before` through the normal plan writer, marks the entry
`undoneAt`, and records the restored plan's fingerprint so the next automatic
pass does not immediately re-apply the same change. An entry can be undone once,
and only while the live plan still equals that entry's `after` snapshot: undoing
an older pass after later edits or passes would silently discard them, so the
host answers 409 instead. The plan and its log entry are written together; if the
log write fails the previous plan is restored and the pass reports an error. A
corrupt or oversized log is never treated as empty: the pass and Undo refuse it
and leave the file untouched, so its snapshots are not silently discarded.

### Live updates

The browser polls `GET /api/workspace-studio/sections?meta=1` every eight
seconds. When the plan revision (profile file mtime/size plus a write counter)
changes, it reloads the plan. If the section editor is open, the new plan is
held until the dialog closes so an unsaved draft is never overwritten; the
editor status line says
the sections changed outside the dialog. A **Run now** from the AI tab adopts
the returned plan immediately. While the AI tab is open it also refreshes the
organizer status and log every six seconds.

### Endpoints

- `GET /api/workspace-studio/sections` — the stored plan plus its `revision`;
  `?defaults=1` serves the packaged defaults, `?meta=1` only the revision.
- `POST` the same path with the plan document. The optional `revision` query
  must match the stored revision; a stale value answers 409 with
  `code: "stale-revision"`, so two open windows cannot overwrite each other.
  The response carries the new `revision`.
- `DELETE /api/workspace-studio/sections` — removes the stored plan and returns
  the defaults with a new `revision`.
- `GET /api/workspace-studio/organizer` — settings, last-run state and
  public log entries.
- `PUT` the same path with `{enabled?, intervalMinutes?, protectPinned?}`.
- `POST /api/workspace-studio/organizer/run` — one manual pass; returns
  `{status, summary, error, plan?}` plus the refreshed organizer payload.
- `POST /api/workspace-studio/organizer/undo` with `{id}` — restores that
  entry's plan and returns the refreshed payload plus the restored plan.
- Both responses carry the new plan `revision`, so the browser can keep saving
  from the plan it just adopted without a stale-revision round trip.

## Moving a conversation

Open a conversation's **…** menu and choose **Move to workspace…**. The dialog
lists every workspace except the one that currently owns the conversation;
**New workspace…** opens the composed directory picker, registers the chosen
folder and selects it as the target.

The Host refuses while the conversation has a running turn, subagent, background
job or scheduled task. It then:

1. reads the source event log and checks its identity,
2. copies the complete log into a new Session whose header points at the target
   workspace, and flushes it durably,
3. attaches the copy, checking that the source transcript did not change,
4. archives the original, restores its pinned state on the copy, and announces
   the new Session.

When the conversation's recorded directory is already the target workspace's
directory, the Host attaches the existing Session instead of copying it, so the
session id is preserved. A copy or attachment failure leaves the original
visible. A source that changes or starts work during copying refuses archival;
an already attached copy remains available alongside the original.

### Consequences

- The moved conversation gets a **new session id**. Links, running jobs and
  scheduled tasks that reference the old id stay with the archived original.
- The original log stays on disk, archived and hidden by the default filter. It
  is not deleted.
- The archived original keeps its position under the old workspace, so
  unarchiving returns it there rather than to the target.
- The copy is an ordinary Session: no fork marker and no invented parent link.

## Organizing conversations

A workspace's **…** menu offers **Organize conversations…**. The plan considers
only that workspace: conversations it already accounts for, plus ungrouped
conversations whose recorded folder is inside it. A conversation outside every
workspace folder gets **Organize all conversations…** in its own menu.

The Host builds a dry-run plan. A conversation whose recorded folder is a
project folder is grouped into a workspace at that folder, reused when one is
registered and created when not. A conversation that started in a catch-all
workspace is matched by an unambiguous title/folder-name match against project
folders under catch-all workspaces and under `~/Developer/GitHub`.

The preview lists each workspace group with **CREATE** or **REUSE**, its path,
its conversations and whether each is moved (copied) or attached in place.
Deselecting a group excludes it; nothing changes until **Organize** is pressed.
Applying uses the same copy-attach-archive operation as **Move to workspace…**,
reports per-conversation failures, and removes already-moved conversations from
the preview so a retry cannot re-archive them.

## Deleting a conversation

The row menu's **Delete conversation…** sits below Archive and permanently
removes the stored log. It always asks first: the confirmation names the
conversation, warns that deletion cannot be undone, and points at Archive as the
recoverable alternative.

The Host verifies that the stored location is the conversation's own directory,
detaches it from its workspace, clears archive and pin membership, deletes the
log directory and its projection-cache row, and removes the row from connected
Clients. A failed removal restores the grouping and reports whether rollback
succeeded. Deletion is refused while the conversation is open, for subagent
children, for a log that has not been written, and for an unsafe location.

## Conversation endpoints

All endpoints are same-origin and require the owner session; failures answer
`{"ok": false, "code": "...", "message": "..."}`. The section routes are
described under **Endpoints** below.

| Endpoint | Body | Result |
| --- | --- | --- |
| `POST /api/workspace-studio/move` | `{ sessionId, workspaceId }` | `{ ok, sessionId, workspaceId, copied }`; running work refusals include `activity` (`turn`, `subagent`, `job`, `schedule`). |
| `POST /api/workspace-studio/organize` | `{ mode: "plan", workspaceId? }` | `{ ok, plan }` with `create`/`reuse` groups, per-conversation `move`/`attach`, and the counts that stay put. |
| `POST /api/workspace-studio/organize` | `{ mode: "apply", targets: [{ path, sessionIds }] }` | `{ ok, workspaces, sessions }` with per-workspace and per-conversation results. |
| `POST /api/workspace-studio/delete-session` | `{ sessionId }` | `{ ok, sessionId, removedLog, logDirectory, cacheRemoved, missing? }`; refusals carry a stable code and a failed removal carries `restored`. |

## Persistence

- Live plan: `<profile>/plugin-data/dsh-workspace-studio/sections.json`
  (created on first save, atomic rename on every save, also written by sidebar
  drag drops). The document carries `version`, `sections`, and `collapsed` (the
  ids of collapsed sections).
- Defaults: the package's `sections.json`. A fresh profile and **Reset to
  defaults** use that file; it is never overwritten by the UI.
- Collapsed sections: saved with the live plan. Header toggles are serialized
  through the same save queue as section moves; a failed save keeps the local
  view and reports the error. `localStorage` key
  `dsh.workspace-studio.collapsed.v1` mirrors the collapsed ids for the first
  paint.
- Last applied plan: `localStorage` key `dsh.workspace-studio.plan.v1`, used for
  the first paint while the host plan loads.
- Organizer settings: `<profile>/plugin-data/dsh-workspace-studio/organizer.json`
  (`enabled`, `intervalMinutes`, `protectPinned`, install/run instants, last
  status/error/model and the workspace fingerprint). Created with defaults on
  first read and rewritten atomically on every settings change, run outcome
  and undo.
- Organizer change log:
  `<profile>/plugin-data/dsh-workspace-studio/organizer-log.json` (newest 40
  applied passes with before/after plan snapshots; read cap 2 MiB).

## Limits

- The plugin arranges the host's existing rows in the browser. It does not
  change the host workspace registry, so a surface that reads the registry
  directly can still show a different order.
- It depends on the host's `data-row-key="workspace:<id>"` anchors. If a future
  host release changes that markup, the plugin degrades to no-op instead of
  breaking the sidebar.
- Sections and workspaces are reordered by dragging their grip handles. The
  editor does not implement multi-select drag or drop between browser windows.
- The organizer needs a default model selected in the profile. Without one,
  automatic passes stay idle and **Run now** reports the missing selection.
- Each organizer pass sends the workspace display titles, directory paths,
  section plan and workspace session counts to the configured default model;
  those values leave the machine as part of the model request. The persisted
  log also contains workspace titles and directory paths in its plan snapshots.
- The move and organize copy runs in-process on the Host thread; very large
  transcripts make the request proportionally longer.
- **New workspace…** needs a composed directory picker; without one the dialog
  says a workspace cannot be created there.
- Delete has no undo, unlike Archive. It refuses an open conversation, subagent
  children, an unwritten log and an unsafe location.
