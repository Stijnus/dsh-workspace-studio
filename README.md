# Workspace studio

[English](./README.md) · [中文](./README.zh-CN.md)

[![npm version](https://img.shields.io/npm/v/dsh-workspace-studio?label=npm&color=blue)](https://www.npmjs.com/package/dsh-workspace-studio)
[![release](https://github.com/Stijnus/dsh-workspace-studio/actions/workflows/release.yml/badge.svg)](https://github.com/Stijnus/dsh-workspace-studio/actions/workflows/release.yml)
[![license](https://img.shields.io/npm/l/dsh-workspace-studio)](LICENSE)

Organize the DeepSeek Harness sidebar. Group workspaces into collapsible
sections, move conversations between workspaces, tidy a folder in bulk, and
remove closed conversations — all from the sidebar.

## What it does

- **Workspace sections.** Named, collapsible headers above the native Workspaces
  rows, with drag reordering, per-section icons and colours, and a running
  session count. The native search, rename and session expansion still work.
- **AI organizer.** A background pass asks the profile's default model to merge
  near-duplicate sections, rename them, and file workspaces where they belong.
  Every applied pass has a reviewable log and per-pass undo.
- **Move conversations.** A conversation's **…** menu gains **Move to
  workspace…**. The full transcript is copied into a new conversation bound to
  the target workspace and the original is archived, so the move is restorable.
- **Organize a folder.** A workspace's **…** menu gains **Organize
  conversations…**, which previews grouping its current conversations into
  project workspaces. Nothing changes until you confirm.
- **Delete a conversation.** A closed conversation can be permanently removed
  from its **…** menu, after a confirmation that names it.
- **Branch rail.** Forked conversations sit directly under their parent on one
  rail; the branch-count chip toggles the branch and survives overlays from
  other sidebar plugins.

## Provenance

0.3.0 was the bootstrap release and was published manually to claim the package
name; it does **not** carry an npm provenance attestation. From 0.3.1 onward,
the GitHub release workflow publishes with trusted publishing and SLSA
provenance. Verify with `npm view dsh-workspace-studio@<version>
dist.attestations`.

## Install

From the plugin market or a profile:

```sh
dsh plugin --profile <profile> add dsh-workspace-studio
```

Or install a local checkout as a bundle: sidebar → **Plugins** → **Add plugin**
→ the absolute path to this directory, or:

```sh
dsh plugin --profile <profile> add /absolute/path/to/dsh-workspace-studio
```

A new browser half may need a page reload (⌘R) to appear. Remove it with
`dsh plugin --profile <profile> remove dsh-workspace-studio`.

## Sections

Click the pencil button in the **Workspaces** header (next to Search, View
options and Add workspace). The editor has **Sections** and **AI organizer**
tabs.

In **Sections** you can rename a section, drag it by its grip handle, delete it,
add a section, and drag workspaces between sections or onto **Unsorted**. Save
writes the plan to the current profile's
`plugin-data/dsh-workspace-studio/sections.json` and applies it immediately.
The package's own `sections.json` is the default plan for a fresh profile; new
profiles start with no sections.

With **Group by → WorkSpace**, sections are drawn in the sidebar. Drag a
workspace row onto a section header to move it there, or onto another row to
insert it before or after that row. The workspace row's **…** menu also has
**Move to section**. With **Workspace Tree** or **In one list**, the plugin backs
off and leaves the native layout alone; switch back to **WorkSpace** to edit or
use sections.

The selected conversation is always the first session row inside its workspace
group, and that group is brought to the front of its section. The order is
visual only.

## AI organizer

The **AI organizer** tab keeps the section plan tidy in the background. It asks
the profile's default model for a better grouping (merged or renamed sections,
icons and colours, workspaces filed where they belong), validates the reply
against the real workspace list, and saves the result.

Automatic passes are on by default and run every 6 hours (1, 3, 6, 12 hours, or
daily). A pass only calls the model when the sidebar changed since the last
pass; an idle sidebar costs nothing. **Run now** always runs immediately. **Keep
Pinned untouched** locks the `Pinned` section's workspaces, name, appearance
and position.

Every applied pass is recorded in **Recent changes** with a summary derived from
the actual diff, model, duration, token usage, and a readable list of moves,
renames, additions, removals and reorders. **Undo** restores the exact plan from before that pass
and tells the organizer not to re-apply the same change. The log keeps the
latest 40 applied passes at
`plugin-data/dsh-workspace-studio/organizer-log.json`; settings live in
`organizer.json`.

Workspace titles, paths, the section plan and its auto-placement rules are sent
to the configured default model on each pass; everything else stays on the
host. A failed pass leaves the
plan untouched and reports the reason in **Last pass**.

## Move to workspace

Open a conversation's **…** menu and choose **Move to workspace…**, then pick a
target workspace — or register a new folder from the same dialog with **New
workspace…** — and confirm. The conversation appears under the target workspace
with its full history and title, continues there, and the original is archived
in its old workspace (restorable with **Unarchive**).

DSH binds a conversation to a workspace through the directory the conversation
started in, and persisted session logs are append-only. An existing conversation
therefore cannot be re-pointed at a folder in place. The plugin performs the
supported equivalent:

1. checks for running turns, subagents, background jobs and scheduled tasks,
2. copies the complete event log into a new Session and flushes it durably,
3. attaches the copy to the target workspace and checks that the source
   transcript has not changed,
4. archives the original, restores its pin on the copy, and announces the new
   Session.

Copy or attachment failures leave the original visible. If the source changes or
starts work during copying, archival is refused; an already attached copy
remains available alongside the original. When the conversation's recorded
directory already is the target workspace directory, the plugin attaches the
existing Session instead of copying it, so the ID is preserved.

### Consequences

- The moved conversation has a **new session ID**. Links, running jobs and
  scheduled tasks referencing the old ID stay with the archived original.
- The original log stays on disk (archived, hidden by the default filter). It is
  not deleted; DSH has no session-deletion primitive except the explicit
  **Delete conversation…** action below.
- The archived original keeps its position under the old workspace, so
  unarchiving returns it there rather than to the target.
- Copies made with this plugin are ordinary Sessions: no fork marker and no
  invented parent link for a top-level conversation.

## Organize conversations

Open the **…** menu on a workspace row and choose **Organize conversations…**.
The plan considers only that workspace: conversations it already accounts for,
plus ungrouped conversations whose recorded folder is inside it. For a
conversation outside every workspace folder, its own **…** menu offers
**Organize all conversations…** instead.

For current (non-archived, non-subagent) conversations the plugin builds a dry
run:

- a conversation whose recorded folder is a project folder is grouped into a
  workspace at that folder — reused when one is registered, created when not;
- a conversation that started in a catch-all workspace is matched by an
  unambiguous title/folder-name match against project folders under catch-all
  workspaces and under `~/Developer/GitHub`.

The preview lists each workspace group with **CREATE** or **REUSE**, its path,
the conversations it would receive, and whether each conversation is moved or
attached in place. Deselect any group before confirming; **nothing changes until
you press Organize**. Ambiguous matches and generic locations stay put.

## Delete a conversation

The row menu's **Delete conversation…** sits below Archive and permanently
removes the stored session log. It always asks first: the confirmation names the
conversation, warns that the deletion cannot be undone, and points at Archive as
the recoverable alternative.

On confirmation the Host checks that the stored log location really is this
conversation's own directory, then detaches it from its workspace, clears its
archive and pin membership, deletes the log directory and its projection-cache
row, and removes the row from connected Clients. A failed removal puts the
grouping back and reports whether that rollback succeeded.

Deletion is refused while the conversation is open, for subagent children, for a
conversation whose log has not been written yet, and for an unsafe location.
There is no undo.

## Limits

- Sections are a DOM-level enhancement over the host's Workspaces list; a future
  host markup change can break the anchors. It fails quietly: without the
  anchors the section layer does nothing, and the move/delete actions keep
  working.
- The host reserves exactly 60px for the two native header actions; the plugin
  widens that strip for the Workspaces header to keep the section pencil and the
  native Add workspace button visible.
- Sections are a view layer. The host's workspace registry order is unchanged,
  so other surfaces that list workspaces may use a different order.
- The move and organize copy runs in-process on the Host thread; very large
  transcripts make the request proportionally longer.
- The move needs the target workspace directory to exist. **New workspace…**
  needs a composed directory picker.
- The plugin requires DeepSeek Harness `>=0.2.2-rc.5 <0.3.0-0`; the current
  release is `0.2.2-rc.5`.

## Migrating

This package is the merged successor to `dsh-move-to-workspace` and the private
`dsh-sidebar-sections` plugin. The GitHub repository was renamed in place, so
stars, issues and history are preserved. Install `dsh-workspace-studio` and
remove the old plugin: the retired package's profile directory
(`plugin-data/dsh-sidebar-sections/`) is no longer read. Browser-local collapse,
branch and plan state is imported once from the former
`dsh.sidebar-sections.*` keys and rewritten under `dsh.workspace-studio.*`. The
old npm package (`dsh-move-to-workspace`) is deprecated in favour of this one and
remains installable.

## Development

```sh
npm test
npm pack --dry-run
```

The Host half is split into two Loader rows: `index.js` owns conversation moves,
organize and delete; `sections.js` owns the section plan, the AI organizer and
the branch order. The browser half (`client.js`) registers both surfaces under
one client module so a failure in one cannot take down the other.

## License

MIT
