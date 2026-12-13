# Demo stage — storyboard & renderer

A deterministic, 1920×1080 / 30 fps motion stage for the `dsh-workspace-studio`
README demo: warm paper backdrop, one crisp app window with a soft shadow,
slow camera moves into the real UI, a hand cursor with click ripples, small
lower-left captions, and menus/dialogs/toasts that pop in natively over a
dimmed window instead of hard-cutting between full-page states.

Everything is driven by `window.seek(t)` — the stage is a pure function of
time, so any frame can be re-rendered byte-identically.

| file | role |
| --- | --- |
| `index.html` | stage skeleton (paper, camera, window, rail, title cards, cursor) |
| `stage.css` | design tokens + every visual style; no CSS transitions anywhere |
| `defaults.js` | built-in viewport, fallback hotspots, window layout, rail guard |
| `timeline.js` | the edit decision list: camera, clips, native overlays, beats, rings, cursor, clicks, chapters |
| `stage.js` | renderer: manifest loading, layering, camera, easing, `seek()` |
| `overlays.js` | native product UI rebuilt in the client's style: menus, dialogs, option lists, toasts, fork chip |
| `manifest.json` | real captures + calibrated hotspot rectangles |
| `render.py` | Playwright Chromium frame renderer (stills, sequences, GIF, determinism check) |

---

## 1. Storyboard

**Length 42.6 s · 1278 frames @ 30 fps.** Nine feature chapters after a 3.2 s
title card, closed by a 3.0 s outro. No scene is ever fully static: each hold
carries a slow camera drift of 0.5–1.5 % so the eye never lands on a frozen
frame.

| # | start | dur | chapter | base state | camera | motion beats |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0.0 | 3.2 | *intro* | paper | 0.88→1.0, centred | icon, wordmark, tagline, four pills rise in sequence; window fades in behind from 2.45 |
| 1 | 3.2 | 3.6 | 01 Sections & counts | `sidebarClean` | push to sidebar `u .1 v .49 z 1.55` | cursor enters 3.55; ring on APPS header 4.55, on its count 5.25; drift |
| 2 | 6.8 | 2.6 | 02 Collapse to make room | `sidebarClean` ↔ `sidebarCollapsed` | sidebar, tilt to GROWTH header | click GROWTH 7.85 → 240 ms dissolve to the folded state; ring on the folded header + count 8.15–9.25 |
| 3 | 9.4 | 3.0 | 03 File by dragging | `sidebarClean` | sidebar `z 1.56→1.6` | press acme-mobile 9.75; ghost chip travels to the PLATFORM header; green drop ring 9.7–12.0; release ripple 11.5 |
| 4 | 12.4 | 4.0 | 04 Edit the sections | `sectionsEditor` | pull out `z 1.12`, push to `1.23` | name field ring 13.55 + click; colour swatch 14.4; grip 15.1; Save click 16.15 |
| 5 | 16.4 | 3.2 | 05 Auto-placement rules | `rules` (scrolled editor) | tilt down to `v .66 z 1.25` | rules card ring 16.85–19.45; cursor parked, drift only |
| 6 | 19.6 | 4.8 | 06 The AI organizer | `organizer` → `organizerRecent` | `z 1.18→1.27` | master toggle ring 20.25; **Run now** click 21.05; dissolve to Recent changes 22.44; ring 22.4; **Undo** click 23.4 |
| 7 | 24.4 | 5.4 | 07 Move a conversation | `sidebarClean` + native menu/dialog → toast | sidebar `z 1.5` → dialog `z 1.1` → result | row ring 24.65; click … 24.9; native menu 24.95–25.55 ("Move to workspace…", hover, click 25.35); dialog pops 25.62 (dim .35); acme-api hover/select + click 26.55; Move click 27.45; dialog out; "Moved to acme-api." toast 28.2–29.45 (Undo) |
| 8 | 29.8 | 3.55 | 08 Organize a folder | `sidebarClean` + native menu/dialog | `z 1.08→1.22` | workspace … click 29.85; native menu (Rename / Organize conversations… / Show in Finder / Move to section › / Archive all sessions / Delete workspace); Organize click 30.2; preview dialog 30.5–33.0 (dim .35); collapse Checkout flow group at 31.55 (checkbox + "Organize 3"); Organize click 32.55; "Organized 3 conversations." toast 33.02, Undo click 33.2, "Change undone." 33.36–33.68 |
| 9 | 33.35 | 3.1 | 09 Delete asks first | `sidebarClean` + native menu/dialog | `z 1.1→1.18` | conversation … click 33.95; delete row ring (warn); dialog 34.26–36.15 (dim .35); ring on the Archive hint 34.65; ring on **Cancel**, click 35.75 → dialog out |
| 10 | 36.45 | 3.15 | 10 Branch rail | `branchRail` (real ⑂ 2 chip) | pull out, push to sidebar `z 1.55` | ring on the fork chip 37.0, click 37.2, ring on the two indented children 37.6–38.6 |
| 11 | 39.6 | 3.0 | *outro* | paper | pull back `z 1.0→0.90` | window fades 39.85–40.55; icon, wordmark, tagline, install command, footer line rise |

Exact keyframes, clip in/out times, overlay boxes and click times live in
[`timeline.js`](timeline.js) — edit that file, not the renderer.

### Transition rules

* **No cuts.** Window state changes are 160–240 ms dissolves; camera moves are
  600–1100 ms with `inOutQuint` / `inOut` easing; every caption fades over
  300 ms and rises 8 px.
* **Popups pop.** Menus scale from 0.94 with a 6 px rise (top-left origin),
  dialogs from 0.965 with an 8 px rise, toasts rise 14 px. Dim scrims fade with
  their dialog (0 → 0.35 for modals; menus have none).
* **UI state is time-driven.** Hover / selected / disabled states are "beats"
  in the timeline (`{t, until, sel, cls, text}`), so the cursor, the highlight
  ring and the control state always agree, and nothing depends on CSS hover.
* **Camera keeps the caption rail clear.** The window's stage-space left edge
  is clamped at `x = 404`, so the lower-left caption never sits on the UI.
* **The cursor is glued to UI coordinates**, resolved through the live camera
  each frame; click ripples are 0.66 s, two offset rings.
* **No overlay covers the UI** other than the modal scrim the real app itself
  uses and the small focus ring; captions live in the paper gutter.

---

## 2. Design direction

| token | value |
| --- | --- |
| paper | `#f4f0e9` → `#e9e2d6` radial, light from upper-left, 5 % multiply grain, warm vignette |
| ink | `#1b1917`; secondary `#5b554e`; tertiary `#8d857a` |
| accent | `#4d6bfe` (app brand), text-safe `#3a55e0` |
| matchers | violet `#7a63c8`, success `#4aa072`, warn `#c65c4a` — only in state tinting |
| type | `system-ui / SF Pro`; wordmark 104 px / -0.038 em; caption title 23 px 620; caption sub 14 px |
| mono | `ui-monospace / SF Mono` for chapter index, brand, tags, install command |
| window | 1240×775 (16:10 from the 1440×900 capture viewport), radius 16 px, three-layer shadow + 1 px inner ring |
| cursor | hand pointer, 34 px, screen-space size with gentle zoom compensation |
| caption rail | 444 px paper gutter left of the window: brand top-left, chapter ticks + `01 / 10` + title + sub + progress rule bottom-left |

---

## 3. Asset model

The stage composites, bottom → top:

1. **base layer** — a real full-page app screenshot (1440×900 @ DPR 2). Dissolves
   between states.
2. **dim layer** — `rgba(13,12,11,.35)` scrim, only for modal dialogs,
   composited by the stage.
3. **native overlay layers** — product UI rebuilt in HTML/CSS from the client's
   own styles (see §4), placed at exact CSS coordinates in the capture viewport,
   with the stage's shadow, radius mask and pop-in motion.
4. **focus rings** — normalised rectangles, measured from the captures
   (`manifest.json → hotspots`) or derived exactly from the native overlay
   geometry (`overlays.js → geometry()`).
5. **cursor, ripple, drag ghost** — screen space, above everything.

If an overlay has no native builder, `stage.js` can still place a supplied
element PNG at its captured CSS box (`elements.<id>.src`); if neither exists a
labelled wireframe placeholder is used.

### Capture slots (base layers)

| id | file | shows |
| --- | --- | --- |
| `sidebarClean` | `sidebar-clean.png` | clean sidebar, 3 sections + counts, branch parent/children, no chip |
| `sidebarCollapsed` | `sidebar-collapsed.png` | GROWTH section folded to its header + count |
| `sidebar` / `branchRail` | `sidebar.png` / `sidebar-branch.png` | same layout with the real `⑂ 2` fork chip |
| `sectionsEditor` | `sections-editor.png` | sections editor, Sections tab |
| `rules` | `rules.png` | sections editor scrolled to Auto-placement rules |
| `organizer` | `organizer.png` | AI organizer tab |
| `organizerRecent` | `organizer-recent.png` | AI organizer scrolled to Recent changes + Undo |
| `sidebarAfterEditor` | `sidebar-after-editor.png` | unused spare state |

Capture contract: viewport **1440×900 CSS at device_scale_factor 2**
(2880×1800 PNG). The manifest maps it into a 1240×775 window on the stage.

### Native overlays

| id | kind | built by | notes |
| --- | --- | --- | --- |
| `conversationMenu` | menu | `overlays.js` | Move to workspace… / Archive / Delete conversation… (danger), 197×113 CSS at the row |
| `moveDialog` | dialog | `overlays.js` | 480×534; 8 target workspaces with paths, acme-web marked Current, acme-api selected, Move / Cancel / New workspace… |
| `toastMove` | toast | `overlays.js` | "Moved to acme-api." + Undo |
| `workspaceMenu` | menu | `overlays.js` | real labels/metrics from the captured menu: Rename / Organize conversations… / Show in Finder / Move to section › / Archive all sessions / Delete workspace (red) |
| `organizeDialog` | dialog | `overlays.js` | 520×486; scope line; Pricing page (CREATE, 3) and Checkout flow (REUSE, 2) groups with checkboxes; "Organize 3" after the deselect |
| `toastOrganize` / `toastUndo` | toast | `overlays.js` | "Organized 3 conversations." + Undo → "Change undone." |
| `deleteDialog` | dialog | `overlays.js` | 440×240; names the conversation, permanent-deletion warning, Archive hint, Cancel / Delete conversation |
| fork chip | (baked) | capture | real `⑂ 2` chip at CSS 42,347.31 (28.75×16), purple tint, radius 5 |

Demo content uses realistic paths (`~/Projects/acme-api`, …) rather than the
fixture's `/tmp` locations. Menus/dialogs/toasts use the client values: panel padding 20, radius 12,
0.5 px border, title 16/24 600, body 13/20 secondary, option rows 8×10 / radius 8
/ 4 px gap, 34 px menu rows.

---

## 4. Hotspot calibration

Hotspots are normalised to the 1440×900 viewport. Screenshot-backed values in
`manifest.json` were measured from the captures (and `bboxes.json`):

| hotspot | x | y | w | h | source |
| --- | --- | --- | --- | --- | --- |
| `secHeader` (APPS) | 8 | 274 | 264 | 28 | bboxes |
| `secCount` | 216 | 281 | 32 | 20 | measured |
| `secHeader2` (PLATFORM) | 8 | 584 | 264 | 28 | bboxes |
| `growthHeader` | 8 | 826 | 264 | 28 | bboxes |
| `convRow` (parent) | 8 | 339 | 264 | 32 | measured |
| `branchChip` | 42 | 347.3 | 28.75 | 16 | bboxes |
| `branchArea` (children) | 20 | 364 | 248 | 77 | measured |
| `editorName` | 420 | 212 | 426 | 28 | measured |
| `editorSwatch` | 862 | 212 | 126 | 28 | measured |
| `editorGrip` | 392 | 216 | 16 | 22 | measured |
| `editorSave` | 998 | 786 | 57 | 26 | measured |
| `rulesCard` | 380 | 504 | 680 | 247 | bboxes |
| `organizerMaster` | 1014 | 269 | 37 | 22 | measured |
| `organizerRun` | 974 | 472 | 74 | 33 | measured |
| `organizerRecent` | 380 | 544 | 680 | 206 | measured (scrolled capture) |
| `organizerUndo` | 402 | 701 | 57 | 28 | measured (scrolled capture) |

Native control rings (`moveTargetRow`, `moveConfirm`, `organizeGroup`,
`organizeConfirm`, `deleteMenuItem`, `deleteArchiveHint`, `deleteCancel`,
`moveMenuItem`, `organizeMenuItem`, `branchChip`) resolve automatically from
`overlays.js → geometry()` in real CSS px — they cannot drift from the DOM.
For anything else, edit `manifest.json → hotspots` and verify with
`index.html?debug=1` (10 % grid + camera read-out).

---

## 5. Rendering

```sh
# 12 review stills (intro, sections, drag, editor, rules, AI, move, toast,
# organize, delete, branch, outro)
python3 docs/demo-stage/render.py --shots-dir /tmp/dsws-demo-shots \
  --times 1.6,5.4,11.2,14.2,18.2,22.9,27.2,28.6,31.9,34.9,38.4,41.4 \
  --out /tmp/dsws-motion-samples

# full sequence, 1920×1080 @ 30 fps
# → /tmp/dsws-motion-frames/frame_00000.png … frame_01277.png
# → 1278 frames = 42.6 s; frame N is at t = N/30
python3 docs/demo-stage/render.py --shots-dir /tmp/dsws-demo-shots \
  --frames --fps 30 --out /tmp/dsws-motion-frames

# encode (any ffmpeg with libx264)
ffmpeg -framerate 30 -i /tmp/dsws-motion-frames/frame_%05d.png \
  -c:v libx264 -pix_fmt yuv420p -crf 16 docs/demo.mp4

# small review GIF straight from rendered frames
python3 docs/demo-stage/render.py --frames --gif --out /tmp/dsws-motion-frames

# determinism check (same t, different seek order → identical SHA-256)
python3 docs/demo-stage/render.py --shots-dir /tmp/dsws-demo-shots --times 5.4 --check
```

Options: `--manifest`, `--viewport 1440x900`, `--start/--end`, `--fps`,
`--check`, `--gif`, `--keep-staging`. `render.py` stages a temp directory,
symlinks the shots dir as `/shots` and merges `bboxes.json` when present.

### Preview in a browser

```sh
python3 -m http.server 8123 --directory docs/demo-stage
# http://127.0.0.1:8123/?play=1          autoplay
# http://127.0.0.1:8123/?t=27.2&still=1 freeze a frame
# http://127.0.0.1:8123/?debug=1         grid + focus read-out
```

`space` play/pause · `←/→` step one frame · `Home/End` jump. Add `?fit` to
scale the 1920×1080 stage into a smaller window.

### Poster frames

Best stills for a README hero / social card (1920×1080, same code path):

| time | frame | why |
| --- | --- | --- |
| **14.2 s** | `frame_00426.png` | sections editor, name field focus ring, cursor mid-edit — clear product + caption |
| **27.2 s** | `frame_00816.png` | native Move dialog with the target list selected over the dimmed sidebar — most distinctive |
| 22.9 s | `frame_00687.png` | AI organizer with Recent changes + Undo ringed |
| 5.40 s | `frame_00162.png` | close push into the real sidebar sections and counts |
| 41.4 s | `frame_01242.png` | clean outro title card with the install command |

---

## 6. Known limits / open items

* **Chapter 02 "collapse" state is a hover-state capture.** The recaptured
  `sidebar-collapsed.png` differs from `sidebar.png` only in the GROWTH header
  hover highlight (GROWTH is the last section and its children sit below the
  fold), so the fold itself is not visible as an animation. It reads as a
  focused folded-section state with the count; a capture with a *visible middle
  section* folded (e.g. PLATFORM rows removed, GROWTH shifted up) would make the
  240 ms dissolve legible and can be dropped in without code changes.
* **Conversation menu, move dialog and toasts cannot be captured** with this
  fixture: sessions are title-less blank rows with no conversation context-menu
  trigger and no model credentials to send a message (demo-lab's blocker). They
  are native overlays by design and match the client's styles; the workspace
  menu was verified against the real capture (`workspace-menu-page.png`).
* **`afterMove` / `sidebarOrganized` states are not captured**, so the result of
  a move is a toast over the unchanged sidebar and the drop result is a green
  drop ring rather than a re-filtered list.
* Toast placement is bottom-centre of the app window; the real client may put
  it bottom-centre of the page — verify against a real toast capture if one
  becomes available.
* The final MP4 must stay under GitHub's README media expectations; a
  1920×1080 H.264 at 42.6 s is far smaller than the retired 5.3 MB GIF.
  `docs/demo.mp4` is the release master and `docs/demo-hero.gif` is the inline
  README trailer.
