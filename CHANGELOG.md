# Changelog

## [Unreleased]

## 0.3.16 — 2027-01-01

### Fixed

- **My Plugins → Latest release:** the Host version route now reads the installed
  `package.json` version on every request instead of the version captured when the
  Host module loaded, and a cached npm answer re-evaluates the status when that
  version changes. A version bump in a linked checkout — or a release published
  without reloading the plugin — no longer shows **Update available** for a copy
  that is already current.

## 0.3.15 — 2027-01-01

### Added

- **My Plugins → Workspace studio → Settings** now shows the organizer
  preferences (automatic passes, check interval, keep Pinned untouched) that
  the sidebar's AI organizer tab edits, saved through the same host route into
  `plugin-data/dsh-workspace-studio/organizer.json`.
- **Latest release** in the plugin page's right-hand **Version information**
  rail (below the native Current version, Code source and Package name facts)
  compares the installed version with the latest npm release, shows the latest
  version and the time of the last check, links to a newer GitHub release, and
  has **Check again**. It stays beside the settings form instead of scrolling
  below it; the card is mounted into the rail with a React portal because DSH
  exposes no slot inside that rail. The Host route
  `GET /api/workspace-studio/version` reads the npm registry (with npm's
  mainland mirror as fallback), caches a successful answer for five minutes,
  and reports unpublished and unreachable states instead of failing the page.
  `?refresh=1` bypasses the cache.

## 0.3.14 — 2027-01-01

### Fixed

- **Organize reads conversation titles through the shipped projection reader.**
  The Host asked `sessionProjectionCache.cachedSnapshot`, which DeepSeek Harness
  0.4 removed, so every title was empty and catch-all conversations never matched
  a project workspace. Titles now come from
  `sessionProjections.getProjectionsFromCache(header, ['title'], {
  acceptLowerFormatVersion: true })`. The Host test now stubs that real service and
  asserts that a titled conversation is filed while an untitled one stays put.

## 0.3.13 — 2026-12-29

### Fixed

- **Conversation moves and Organize work on DeepSeek Harness 0.4 again.** The
  Host read the removed `Workspace.path`; it now resolves the workspace's
  directory through `environments.mainDirectory(workspace.defaultEnvironmentId)`
  (with a 0.3 fallback) for moving, organizing, planning, and attaching to a
  workspace by folder.

### Changed

- Support DeepSeek Harness 0.4.0-rc.1: `engines.dsh` now accepts
  `>=0.4.0-rc.1 <0.5.0-0` and the Host injects the renamed
  `connection:authentication` sub-service key.

## 0.3.12 — 2026-12-24

### Fixed

- Dragging an Unsorted workspace above or below another could snap back to
  its old position even though the Host accepted the reorder. The section
  layer now rebuilds Unsorted from the Host's workspace order instead of
  the reconciled DOM order, including when no sections exist.

## 0.3.11 — 2026-12-24

### Changed

- The README's Install section now explains that a bare `dsh plugin add`
  skips releases younger than 24 hours, and shows the exact-version command
  that installs the version just announced.

### Fixed

- Dragging a workspace row above or below another row in **Unsorted** now
  reorders the Host's durable workspace list instead of doing nothing. A
  workspace dragged out of a section lands at the dropped position, and a
  rejected Host reorder leaves the sidebar unchanged.
- AI organizer log entries written by older versions now derive their
  headline from the validated change list instead of the model's prose, and
  an unchanged sidebar reads as waiting for changes rather than an overdue
  next pass.

## 0.3.10 — 2026-12-13

### Changed

- The README now carries the 0.3.5 broken-image caveat directly. npm renders
  the README but not `CHANGELOG.md`, so the published note belongs on the page
  users actually see.

## 0.3.9 — 2026-12-13

### Changed

- Removed the retired 5.3 MB `docs/demo.gif` from `main`. The published 0.3.5
  README still embeds it, so the 0.3.5 npm page may show a broken demo image;
  0.3.6 and later are unaffected.

## 0.3.8 — 2026-12-13

### Fixed

- The README demo is now an inline 8-second trailer GIF linked to the full
  42-second 1080p MP4. GitHub's README renderer strips `<video>`, so the 0.3.7
  README displayed an empty demo block.

## 0.3.7 — 2026-12-13

### Changed

- The README now starts with a 42-second 1080p feature tour rendered from the
  real UI: sections and live counts, collapse, drag-to-file, the sections editor
  and auto-placement rules, the AI organizer with per-pass undo, conversation
  moves, bulk organize, delete confirmation and the branch rail. The video is
  served from jsDelivr and stays out of the npm tarball.
- The old demo GIF was retained on `main` at release time for already-published
  0.3.5 READMEs; see the 0.3.5 note below.

## 0.3.6 — 2026-12-13

### Changed

- Declare the package author (`stijnus`) so npm metadata matches the plugin
  market listing.

## 0.3.5 — 2026-12-13

### Fixed

- npm now displays the English `README.md`; the Chinese translation is
  `README_zh-CN.md`, so npm's readme glob no longer picks it first.

### Note

- This version's npm README still embeds `docs/demo.gif`. That file was removed
  from `main` after 0.3.8, so the 0.3.5 npm page may show a broken demo image.
  0.3.6 and later use the inline trailer and full MP4 instead. The installed
  package and plugin behavior are unaffected.

## 0.3.4 — 2026-12-13

### Changed

- `engines.dsh` is widened to `>=0.2.2-rc.5 <0.4.0-0`, so a DSH 0.4 install can
  use the plugin; the published 0.3.3 still declared `<0.3.0-0`.
- The npm package no longer ships the 5.3 MB `docs/demo.gif`; the README loads
  it from the repository. The packed size drops from ~5.4 MB to ~0.1 MB.

## 0.3.3 — 2026-12-12

### Changed

- The AI organizer no longer asks the model for a prose summary. The change log
  summary is derived from the validated diff, so it cannot claim a move that
  reconciliation dropped. The prompt now also asks the model to leave existing
  icons and colours alone unless it is intentionally changing them.
- The organizer prompt now includes auto-placement rules and tells the model to
  keep the sections those rules target, so a pass cannot silently delete a
  section the user's auto-placement depends on.
- Section ids proposed by the organizer keep any existing id verbatim, even when
  it uses characters outside the organiser's suggested pattern, and suffixed
  duplicates stay inside the host plan's 64-character limit.
- The organizer cadence can be selected while automatic passes are switched off,
  so the setting is ready when they are enabled again.

### Fixed

- A manual organizer run or undo now returns the new plan `revision`; the
  browser records it immediately, so the next drag, toggle or editor save cannot
  fail with `stale-revision` in the polling window.
- A no-op pass records the fingerprint of the unchanged plan rather than of a
  proposal that was never written, so the automatic scheduler cannot re-run the
  same call because of a dropped-but-equal proposal.
- An unreadable or oversized `sections.json` blocks an organizer pass with an
  error instead of silently organising the packaged defaults and overwriting the
  user's file.
- An unreadable or oversized `organizer-log.json` now blocks a pass and **Undo**
  with a clear error instead of being replaced by a fresh one-entry log, which
  dropped the history it still held.
- The organizer reply parser now finds the plan when prose contains braces or an
  example JSON object appears before the real plan, instead of failing on the
  first balanced object.
- Section names proposed by the model are truncated on a code-point boundary, so
  a long name can no longer end in a lone surrogate.
- A failed pass keeps the model that failed in `lastModel` instead of clearing
  it.

## 0.3.2 — 2026-12-12

### Changed

- Maintenance release with no functional changes since 0.3.1. It tags the tree
  that carries the market-index update.

## 0.3.1 — 2026-12-12

### Changed

- Retired the last `dsh-sidebar-sections` compatibility layer. The host no
  longer imports `plugin-data/dsh-sidebar-sections/`, and the browser moves its
  state to the `dsh.workspace-studio.*` `localStorage` namespace, importing the
  former keys once on first read so remembered collapse, branch and cached-plan
  state survives the rename.
- `dsh-workspace-studio` is now the only implementation of sidebar sections,
  the branch rail and the AI organizer; the standalone plugin is deleted.

### Fixed

- Organizer **Undo** only restores a pass while the live plan still equals that
  pass's result; an older entry (after later edits or passes) answers 409
  instead of silently discarding the newer work.
- The organizer writes its change log together with the plan: a failed log
  write restores the previous plan and reports an error, so a pass can never
  change the sidebar without an undo record.
- An oversized organizer log is no longer read as "missing" (which made the
  next pass rewrite it and drop the history), and a corrupt `organizer.json` is
  kept instead of being replaced with defaults.
- Section collapse now persists: header toggles save through the plan queue
  instead of writing `localStorage` only, so a collapsed section stays
  collapsed across a reload and is not lost on the next plan sync.
- Plan saves state the revision they edited from; a stale write answers 409
  with `stale-revision` instead of overwriting a plan another window saved.
- Disabling or hot-reloading the plugin removes the fork decoration
  (attributes, inline order, chips, badges, design flag) and closes an open
  section popover instead of leaving the sidebar stuck.
- Workspace drags are left to the Host in the Workspace Tree view; the section
  layer no longer swallows the tree's own reorder and nesting drag.
- The fork rail keeps working when every section was deleted, and failed
  auto-place/attach requests back off for a minute instead of retrying on
  every apply pass.
- A failed conversation move removes the copy it had already attached, so a
  refused move no longer leaves a duplicate conversation behind.
- Section icons are truncated on code-point boundaries, so an emoji is never
  cut into a replacement glyph.
- Editor saves go through the same save queue as drags and moves, and an
  edit that only changes auto-placement rules now offers Undo.
- Hovering a branched conversation no longer flips the list. The host appends a
  status line to the hover card's anchor while the card is open, so the old
  "anchor = parent with one child" test changed the anchor's identity mid-hover:
  the hovered row fell out of its group's fork order and swapped places with its
  child under the pointer.
- Sidebar rows are no longer re-attached wholesale when a group moves. The
  plugin now moves only the rows that are out of position, so a workspace
  promotion no longer drops `:hover`, restarts the host's title marquee, or
  resets scroll and keyboard focus.
- A rendered fork chip and the section-header counts no longer rewrite
  unchanged text on every pass. Those writes are child-list mutations that the
  body observer answers with another apply, so a single branch kept the sidebar
  in a permanent ~150 ms repaint loop (measured: ~20 mutations/s while idle).
- Remembered fork links are kept when the sessions store is still hydrating;
  an empty snapshot used to prune every branch id and persist the empty tree.
- The design B fork caret reserves its box instead of toggling `display`, so
  hovering a chip cannot shift the conversation title beside it.

## 0.3.0 — 2026-12-07

### Changed

- **Merged the private `dsh-sidebar-sections` plugin into this package** and
  renamed it to `dsh-workspace-studio`. The GitHub repository was renamed in
  place, so its stars, issues and history are preserved.
- One bundle now carries two Host rows: conversation moves, organize and delete
  in `index.js`; workspace sections, the branch rail and the AI organizer in
  `sections.js`. The browser half registers both surfaces under one client
  module, and a failure in the DOM-level section layer cannot take down
  move/delete.
- All endpoints moved under `/api/workspace-studio/`. The section and organizer
  write routes now require the owner session instead of being anonymous.
- Profile data moved to `plugin-data/dsh-workspace-studio/`; the first run
  copies `sections.json`, `branches.json`, `organizer.json` and
  `organizer-log.json` from `plugin-data/dsh-sidebar-sections/`.
- The package's default section plan is empty; an existing plan migrates.

### Added

- Collapsible workspace sections with drag reordering, auto-placement rules,
  icons and colours, running-session counts, and a branch rail for forked
  conversations.
- An AI organizer with scheduled passes, a reviewable change log and per-pass
  undo.
- Owner-guarded section, organizer and attach/branch routes.

### Fixed

- The fork branch-count chip sits at the start of the row and remains clickable
  when another sidebar plugin paints an overlay over the hover-actions zone.

## 0.2.0 — 2026-12-05

### Changed

- Session actions now contribute through Harness's shared context menu
  (`ctx.contextMenus`) instead of the legacy slot. Move and Delete keep their
  icons and ordering; Delete picks up the native destructive styling and sits in
  the footer below Archive. The plugin now requires DeepSeek Harness
  `0.2.2-rc.5` or newer.
- Removed the plugin's Rename row. Harness registers its own structured Rename
  action, so the legacy shadow produced a second Rename entry that could not be
  elected away.
- **Organize conversations…** now lives on a workspace's **…** menu and plans
  only that workspace: its conversations plus ungrouped conversations inside its
  folder. Other workspaces are left alone. A conversation outside every
  workspace folder gets **Organize all conversations…** in its own menu.
- Organize reports partial failures with localized reasons, removes the
  conversations that already moved from the preview so a retry cannot re-archive
  them, keeps the dialog open with an `Organized N conversations` confirmation,
  and traps/restores focus like the move dialog.
- Organize apply results keep `sessionId` for the original conversation and add
  `newSessionId` for the copy; a global plan is still available when no
  `workspaceId` is sent.
- Workspace containment checks use the platform path separator, so organize
  works on Windows as well.

### Fixed

- Delete resolves the stored log through the public
  `SessionPersistenceSnapshot.location` instead of the backend's private
  `locate` helper.
- Delete validates that the location is the conversation's own directory before
  removing anything recursively, and refuses an unmaterialized log or a
  malformed Session id.
- Delete no longer clears workspace/archive/pin state before it knows the log is
  removable: the steps are ordered and rolled back when removal fails, and the
  failure reports whether the grouping was restored.
- Delete honors `DSH_HOME` when it removes the projection-cache row.
- A move and a delete for the same conversation can no longer overlap.

### Added

- Host tests for deletion: success, unsafe location, missing log, live session,
  unknown/subagent/malformed ids, detach failure, removal failure with rollback,
  cache cleanup, and the route-level id refusal.
- Host tests for scoped organization: the scope filter, a scoped plan that
  excludes another workspace, and the unknown-workspace refusal.
- Client tests for the footer Delete action and the ungrouped-only global
  organize entry.

## 0.1.13 — 2026-10-28

### Changed

- Replaced the timed, one-time "star the suite" overlay prompt with a quiet,
  user-initiated star link in the plugin's own UI. It never interrupts or
  auto-opens; it links to the Stijnus DSH plugin suite on GitHub.

## 0.1.12 — 2026-10-28

### Added

- A one-time, dismissible "star the suite" prompt in the app overlay links to
  the five Stijnus plugin repositories. It shows at most once per browser and
  the whole suite shares the marker, so installing all five cannot stack five
  prompts.

## 0.1.11 — 2026-10-25

### Changed

- Advertise a catalog category so plugin markets place it under Workflow, and note the repo topics that catalogue discovery needs.

## 0.1.9 — 2026-10-25

- Copy, flush and attach the target before archiving the original. Failed copies leave the original visible.
- Reject active conversations before copying and recheck the source transcript before archival.
- Keep the conversation title in the move dialog instead of showing undefined.
- Cover transfer ordering and append, flush, attach, archive and concurrent-change failures.

All notable changes to this package are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and this project
adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.10] — 2026-10-25

### Fixed

- A folder registered under more than one path spelling — a symlink next to its
  target, for example — is one workspace, not two. The planner now resolves every
  registered path before matching conversations to folders, so an already
  registered folder is reused instead of offered as a new target.
- Applying a group reuses the workspace that already owns its folder under any
  spelling. Before, `apply` computed that check and then called `create()`
  unconditionally, so a symlinked working copy produced a second workspace row
  for the same folder.
- A newly registered workspace that adopts the Sessions stored below its folder
  now releases the ones another workspace already accounts for. One Session
  with two owners makes the stored registry inconsistent, and an inconsistent
  registry stops the whole workspace domain from loading on the next start: the
  app then shows no workspaces and no conversations.

### Added

- `scripts/registry-doctor.mjs` (`npm run registry-doctor`) reports and repairs a
  registry that already has duplicate folder rows or shared conversations.
  Report only by default; `--fix` writes a backup first and requires the app to
  be closed.

## [0.1.8] - 2026-10-25

### Fixed

- The confirming Rename shadow uses priority -1, which outranks the built-in
  row (a numerically lower priority wins). 0.1.7's priority 1 registered but
  lost the election, leaving the built-in Rename as the active row.

## [0.1.7] - 2026-10-25

### Fixed

- The confirming Rename row now registers with a distinct shadowing priority,
  so it replaces the built-in row instead of failing registration. In 0.1.6 the
  same-priority registration aborted the Client half, which also removed the
  plugin's other menu entries until reload.

## [0.1.6] - 2026-10-25

### Changed

- The conversation row's **Rename** row is now provided by the plugin and always
  opens a confirmation dialog: the title is prefilled and saved only after the
  user confirms; Cancel leaves it untouched. It shadows the built-in Rename row
  so the menu keeps a single entry. The built-in rename shortcut still opens the
  native rename dialog.

## [0.1.5] - 2026-10-25

### Added

- **Delete conversation…** next to Archive in the conversation row menu. A
  confirmation dialog states that the stored log is removed permanently and
  that archiving is the recoverable alternative; nothing is deleted until the
  user confirms.
- Deleting detaches the conversation from its workspace, clears archive/pin
  membership, removes the log directory and its projection-cache row, and
  removes the row from connected Clients. Deletion is refused for a
  conversation that is currently open (a live Session holds the log) and for
  subagent child sessions, with a stable error code.
- `POST /delete-session` with `{ sessionId }` for the confirmed deletion.

## [0.1.4] - 2026-10-25

### Added

- **Organize conversations…** in every conversation's row menu. The Host builds
  a dry-run preview of the workspaces it would create or reuse and the
  conversations it would move; nothing changes until the user selects the
  groups and confirms. Grouping uses each conversation's recorded project
  folder, and falls back to an unambiguous title match against project folders
  under catch-all workspaces and the user's GitHub folder. Already grouped,
  ambiguous, and generic locations (home, /tmp) are reported as staying put.
- `POST /organize` with `{ mode: 'plan' }` and `{ mode: 'apply', targets }` for
  computing and applying the selection.

## [0.1.3] - 2026-10-25

### Fixed

- Moving a real conversation no longer leaves DeepSeek delivery markers naming
  the source Session. Copies now rewrite
  `session-log-deepseek/delivery-accepted` markers to the moved Session id, so
  the copied log loads instead of failing with "current-generation delivery
  marker names the wrong Session". Message content that merely mentions the old
  id is preserved untouched.

## [0.1.2] - 2026-10-25

### Changed

- README: added npm version, npm provenance (SLSA v1), release workflow and
  license badges, plus a **Release provenance** section that documents OIDC
  trusted publishing and how to verify an attestation.
- RELEASING.md: recorded the configured GitHub Actions trusted publisher, the
  tokenless OIDC flow, and the `dist.attestations` / `npm audit signatures`
  verification commands.
- Documentation-only release; no runtime or behaviour change.

Published from GitHub Actions by the tag-triggered trusted-publishing workflow;
the npm tarball for this version carries a SLSA
`https://slsa.dev/provenance/v1` attestation.

## [0.1.1] - 2026-10-25

### Changed

- Published from GitHub Actions through npm trusted publishing (OIDC) with a
  SLSA provenance attestation. No runtime or behaviour change; this release
  validates the tag-triggered release workflow.

## [0.1.0] - 2026-10-25

### Added

- **Move to workspace…** in a conversation's sidebar row menu: copies the full
  transcript into a new Session bound to the chosen workspace, archives the
  original in its old workspace, restores its pinned state, and opens the moved
  conversation.
- **New workspace…** inside the move dialog: picks a folder through the composed
  directory picker, registers it as a workspace, and selects it as the target.
- In-place attach when the conversation's recorded directory is already the
  chosen workspace's directory (the session ID is preserved).
- Authenticated same-origin `POST /move-to-workspace` Host endpoint with stable
  failure codes, including a running-work refusal that names what to stop.
- English and Chinese labels, plugin icon, and a format-1 market index.

[Unreleased]: https://github.com/Stijnus/dsh-workspace-studio/compare/v0.1.2...HEAD
[0.1.2]: https://github.com/Stijnus/dsh-workspace-studio/compare/v0.1.1...v0.1.2
[0.1.1]: https://github.com/Stijnus/dsh-workspace-studio/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/Stijnus/dsh-workspace-studio/releases/tag/v0.1.0
