/* dsh-workspace-studio · README demo — edit decision list
 *
 * All times are seconds. The stage is 1920×1080 @ 30 fps; total 42.6 s.
 * `window.seek(t)` is a pure function of this data — every hold still drifts,
 * every cut is a crossfade, nothing depends on wall-clock time.
 *
 * Coordinate spaces
 *   u, v   normalised point inside the captured app viewport (0..1, top-left)
 *   ax, ay desired screen position of the focus point (camera clamps x so the
 *          window never covers the caption rail: window left edge >= 404 px)
 *   z      camera zoom (1 = window laid out at 1240×775 on the stage)
 *   box    native overlay geometry in the 1440×900 app viewport (CSS px)
 *
 * Base layers are real screenshots (manifest.json). Menus, dialogs, toasts and
 * the fork chip are rebuilt natively in overlays.js in the app's own style.
 */

window.STAGE_TIMELINE = {
  duration: 42.6,
  fps: 30,

  intro: {
    t0: 0,
    t1: 3.2,
    title: "Workspace studio",
    tagline: "A tidier DeepSeek Harness sidebar",
    pills: ["Sections", "AI organizer", "Moves", "Branch rail"],
  },

  outro: {
    t0: 39.6,
    t1: 42.6,
    title: "Workspace studio",
    tagline: "Sections, an AI organizer, and real moves.",
    cmd: "dsh plugin --profile <profile> add dsh-workspace-studio",
    foot: "Sections · AI organizer · Moves · Branch rail",
  },

  /* ── camera ─────────────────────────────────────────────────────────── */
  camera: [
    /* intro — the window fades in behind the title, already drifting */
    { t: 0.0, u: 0.5, v: 0.5, z: 0.88, ax: 1020, ay: 528, e: "inOut" },
    { t: 2.4, u: 0.5, v: 0.5, z: 0.92, ax: 1044, ay: 534, e: "inOut" },
    { t: 3.2, u: 0.5, v: 0.5, z: 1.0, ax: 1060, ay: 540, e: "inOutQuint" },

    /* 01 · sections & counts — push into the sidebar */
    { t: 3.9, u: 0.5, v: 0.5, z: 1.04, ax: 1054, ay: 540, e: "inOut" },
    { t: 4.9, u: 0.1, v: 0.49, z: 1.55, ax: 650, ay: 528, e: "inOutQuint" },
    { t: 6.4, u: 0.1, v: 0.5, z: 1.57, ax: 648, ay: 530, e: "inOut" },

    /* 02 · collapse — click GROWTH, then settle as it folds */
    { t: 7.0, u: 0.1, v: 0.52, z: 1.55, ax: 648, ay: 540, e: "inOut" },
    { t: 7.8, u: 0.1, v: 0.6, z: 1.53, ax: 648, ay: 580, e: "inOut" },
    { t: 8.3, u: 0.1, v: 0.78, z: 1.49, ax: 648, ay: 716, e: "inOut" },
    { t: 9.3, u: 0.1, v: 0.8, z: 1.49, ax: 648, ay: 724, e: "inOut" },

    /* 03 · drag to file — acme-mobile onto PLATFORM */
    { t: 9.9, u: 0.11, v: 0.55, z: 1.56, ax: 652, ay: 552, e: "inOutQuint" },
    { t: 11.2, u: 0.1, v: 0.58, z: 1.58, ax: 648, ay: 562, e: "inOut" },
    { t: 12.2, u: 0.1, v: 0.6, z: 1.6, ax: 648, ay: 566, e: "inOut" },

    /* 04 · sections editor */
    { t: 13.0, u: 0.5, v: 0.5, z: 1.12, ax: 1080, ay: 540, e: "inOutQuint" },
    { t: 14.2, u: 0.5, v: 0.45, z: 1.18, ax: 1080, ay: 528, e: "inOut" },
    { t: 15.4, u: 0.52, v: 0.47, z: 1.22, ax: 1096, ay: 532, e: "inOut" },
    { t: 16.1, u: 0.52, v: 0.48, z: 1.23, ax: 1096, ay: 534, e: "inOut" },

    /* 05 · auto-placement rules — tilt down the form */
    { t: 17.0, u: 0.5, v: 0.58, z: 1.22, ax: 1080, ay: 552, e: "inOut" },
    { t: 18.1, u: 0.5, v: 0.64, z: 1.24, ax: 1080, ay: 560, e: "inOut" },
    { t: 19.3, u: 0.5, v: 0.66, z: 1.25, ax: 1080, ay: 562, e: "inOut" },

    /* 06 · AI organizer */
    { t: 20.0, u: 0.5, v: 0.45, z: 1.18, ax: 1080, ay: 528, e: "inOut" },
    { t: 20.9, u: 0.5, v: 0.4, z: 1.22, ax: 1080, ay: 520, e: "inOut" },
    { t: 21.8, u: 0.5, v: 0.42, z: 1.23, ax: 1080, ay: 522, e: "inOut" },
    { t: 22.8, u: 0.5, v: 0.62, z: 1.26, ax: 1080, ay: 558, e: "inOut" },
    { t: 24.0, u: 0.5, v: 0.64, z: 1.27, ax: 1080, ay: 560, e: "inOut" },

    /* 07 · move a conversation */
    { t: 24.9, u: 0.11, v: 0.44, z: 1.5, ax: 652, ay: 520, e: "inOutQuint" },
    { t: 25.7, u: 0.11, v: 0.46, z: 1.52, ax: 652, ay: 524, e: "inOut" },
    { t: 26.25, u: 0.5, v: 0.5, z: 1.1, ax: 1080, ay: 540, e: "inOutQuint" },
    { t: 27.2, u: 0.5, v: 0.52, z: 1.16, ax: 1080, ay: 544, e: "inOut" },
    { t: 28.0, u: 0.5, v: 0.54, z: 1.18, ax: 1080, ay: 548, e: "inOut" },
    { t: 28.4, u: 0.12, v: 0.5, z: 1.5, ax: 654, ay: 528, e: "inOutQuint" },
    { t: 29.1, u: 0.1, v: 0.72, z: 1.46, ax: 648, ay: 648, e: "inOut" },
    { t: 29.7, u: 0.1, v: 0.74, z: 1.46, ax: 648, ay: 654, e: "inOut" },

    /* 08 · organize a folder */
    { t: 30.2, u: 0.11, v: 0.42, z: 1.5, ax: 652, ay: 514, e: "inOutQuint" },
    { t: 30.9, u: 0.5, v: 0.5, z: 1.08, ax: 1080, ay: 540, e: "inOutQuint" },
    { t: 31.6, u: 0.5, v: 0.52, z: 1.14, ax: 1080, ay: 544, e: "inOut" },
    { t: 32.4, u: 0.5, v: 0.55, z: 1.2, ax: 1080, ay: 548, e: "inOut" },
    { t: 33.0, u: 0.52, v: 0.57, z: 1.22, ax: 1094, ay: 552, e: "inOut" },
    { t: 33.4, u: 0.1, v: 0.55, z: 1.5, ax: 652, ay: 540, e: "inOutQuint" },
    { t: 33.9, u: 0.11, v: 0.47, z: 1.52, ax: 652, ay: 526, e: "inOut" },

    /* 09 · delete asks first */
    { t: 34.55, u: 0.5, v: 0.5, z: 1.1, ax: 1080, ay: 540, e: "inOutQuint" },
    { t: 35.3, u: 0.5, v: 0.54, z: 1.16, ax: 1080, ay: 546, e: "inOut" },
    { t: 36.05, u: 0.5, v: 0.56, z: 1.18, ax: 1080, ay: 548, e: "inOut" },

    /* 10 · branch rail */
    { t: 36.3, u: 0.1, v: 0.5, z: 1.5, ax: 652, ay: 534, e: "inOutQuint" },
    { t: 37.1, u: 0.11, v: 0.4, z: 1.55, ax: 654, ay: 514, e: "inOutQuint" },
    { t: 38.5, u: 0.11, v: 0.41, z: 1.58, ax: 654, ay: 516, e: "inOut" },
    { t: 39.4, u: 0.11, v: 0.42, z: 1.6, ax: 654, ay: 518, e: "inOut" },

    /* outro — pull back */
    { t: 40.2, u: 0.5, v: 0.5, z: 1.0, ax: 1060, ay: 540, e: "inOutQuint" },
    { t: 40.9, u: 0.5, v: 0.5, z: 0.94, ax: 1020, ay: 530, e: "inOut" },
    { t: 42.6, u: 0.5, v: 0.5, z: 0.9, ax: 1006, ay: 524, e: "inOut" },
  ],

  /* ── window content layers (real screenshots) ────────────────────────── */
  clips: [
    { shot: "sidebarClean", t0: 2.5, t1: 8.02, fi: 0.7, fo: 0.16 },
    /* GROWTH folds away; its header keeps the count */
    { shot: "sidebarCollapsed", t0: 7.86, t1: 9.6, fi: 0.24, fo: 0.2 },
    { shot: "sidebarClean", t0: 9.4, t1: 13.32, fi: 0.2, fo: 0.22 },
    { shot: "sectionsEditor", t0: 12.68, t1: 17.36, fi: 0.22, fo: 0.2 },
    { shot: "rules", t0: 17.2, t1: 19.76, fi: 0.2, fo: 0.18 },
    { shot: "organizer", t0: 19.6, t1: 22.62, fi: 0.2, fo: 0.18 },
    { shot: "organizerRecent", t0: 22.44, t1: 24.64, fi: 0.18, fo: 0.2 },
    { shot: "sidebarClean", t0: 24.5, t1: 29.6, fi: 0.2, fo: 0.2 },
    { shot: "sidebarClean", t0: 29.4, t1: 33.5, fi: 0.2, fo: 0.22 },
    { shot: "sidebarClean", t0: 33.4, t1: 36.5, fi: 0.2, fo: 0.2 },
    { shot: "branchRail", t0: 36.3, t1: 40.6, fi: 0.2, fo: 0.3 },
  ],

  /* ── native popup / toast / chip layers ──────────────────────────────────
   * `native` names a builder in overlays.js; `box` is its CSS-px geometry in
   * the 1440×900 app viewport. `beats` drive hover / selected / disabled
   * states purely from time so the cursor and the UI always agree.
   */
  elements: [
    {
      id: "conversationMenu", native: "conversationMenu", kind: "menu",
      t0: 24.95, t1: 25.55, appear: 0.18, disappear: 0.16, dim: 0,
      box: { x: 80, y: 370, w: 197, h: 113 },
      beats: [
        { t: 25.1, until: 25.55, sel: '[data-act="move"]', cls: "is-hot" },
      ],
    },
    {
      id: "moveDialog", native: "moveDialog", kind: "dialog",
      t0: 25.62, t1: 28.02, appear: 0.22, disappear: 0.2, dim: 0.35,
      box: { x: 480, y: 183, w: 480, h: 534 },
      beats: [
        { t: 26.28, until: 26.68, sel: '[data-target="acme-api"]', cls: "is-hot" },
        { t: 26.62, sel: '[data-target="acme-api"]', cls: "is-sel" },
        { t: 27.2, until: 27.55, sel: '[data-act="move"]', cls: "is-hot" },
      ],
    },
    {
      id: "toastMove", native: "toastMove", kind: "toast",
      t0: 28.2, t1: 29.45, appear: 0.24, disappear: 0.22, dim: 0,
      box: { x: 540, y: 768, w: 360, h: 46 },
    },
    {
      id: "workspaceMenu", native: "workspaceMenu", kind: "menu",
      t0: 29.85, t1: 30.42, appear: 0.18, disappear: 0.16, dim: 0,
      box: { x: 24, y: 338, w: 197, h: 219 },
      beats: [
        { t: 30.05, until: 30.45, sel: '[data-act="organize"]', cls: "is-hot" },
      ],
    },
    {
      id: "organizeDialog", native: "organizeDialog", kind: "dialog",
      t0: 30.5, t1: 33.0, appear: 0.22, disappear: 0.2, dim: 0.35,
      box: { x: 460, y: 207, w: 520, h: 486 },
      beats: [
        { t: 31.3, until: 31.68, sel: '[data-group="checkout"]', cls: "is-hot" },
        { t: 31.62, sel: '[data-group="checkout"]', cls: "is-off" },
        { t: 31.62, sel: '[data-act="organize"]', text: "Organize 3" },
        { t: 32.4, until: 32.7, sel: '[data-act="organize"]', cls: "is-hot" },
      ],
    },
    {
      id: "toastOrganize", native: "toastOrganize", kind: "toast",
      t0: 33.02, t1: 33.34, appear: 0.16, disappear: 0.14, dim: 0,
      box: { x: 520, y: 768, w: 400, h: 46 },
      beats: [
        { t: 32.95, sel: '[data-act="undo"]', text: "Undo" },
      ],
    },
    {
      id: "toastUndo", native: "toastUndo", kind: "toast",
      t0: 33.36, t1: 33.68, appear: 0.18, disappear: 0.14, dim: 0,
      box: { x: 580, y: 768, w: 280, h: 46 },
    },
    {
      id: "conversationMenuDelete", native: "conversationMenuDelete", kind: "menu",
      t0: 33.72, t1: 34.22, appear: 0.18, disappear: 0.16, dim: 0,
      box: { x: 80, y: 370, w: 197, h: 113 },
      beats: [
        { t: 33.7, until: 34.08, sel: '[data-act="delete"]', cls: "is-hot" },
      ],
    },
    {
      id: "deleteDialog", native: "deleteDialog", kind: "dialog",
      t0: 34.26, t1: 36.15, appear: 0.22, disappear: 0.2, dim: 0.35,
      box: { x: 500, y: 330, w: 440, h: 240 },
      beats: [
        { t: 34.55, until: 35.0, sel: '[data-act="archive-hint"]', cls: "is-hot" },
        { t: 35.35, until: 35.7, sel: '[data-act="cancel"]', cls: "is-hot" },
      ],
    },
  ],

  /* ── focus rings (hotspots resolved from manifest / native geometry) ──── */
  highlights: [
    { t0: 4.55, t1: 6.55, hot: "secHeader" },
    { t0: 5.25, t1: 6.55, hot: "secCount" },
    { t0: 7.15, t1: 7.95, hot: "growthHeader" },
    { t0: 8.15, t1: 9.25, hot: "growthHeader" },
    { t0: 9.7, t1: 12.0, hot: "secHeader2", tone: "drop" },
    { t0: 13.55, t1: 14.55, hot: "editorName" },
    { t0: 14.35, t1: 15.2, hot: "editorSwatch" },
    { t0: 15.1, t1: 16.0, hot: "editorGrip" },
    { t0: 16.0, t1: 16.42, hot: "editorSave" },
    { t0: 16.85, t1: 19.45, hot: "rulesCard" },
    { t0: 20.25, t1: 21.15, hot: "organizerMaster" },
    { t0: 21.1, t1: 21.75, hot: "organizerRun" },
    { t0: 22.4, t1: 23.3, hot: "organizerRecent" },
    { t0: 23.25, t1: 23.85, hot: "organizerUndo" },
    { t0: 24.65, t1: 25.12, hot: "convRow" },
    { t0: 25.12, t1: 25.55, hot: "moveMenuItem" },
    { t0: 26.3, t1: 27.25, hot: "moveTargetRow" },
    { t0: 27.2, t1: 27.62, hot: "moveConfirm" },
    { t0: 31.2, t1: 31.9, hot: "organizeGroup" },
    { t0: 32.4, t1: 32.95, hot: "organizeConfirm" },
    { t0: 33.85, t1: 34.22, hot: "deleteMenuItem", tone: "warn" },
    { t0: 34.65, t1: 35.3, hot: "deleteArchiveHint" },
    { t0: 35.45, t1: 35.95, hot: "deleteCancel" },
    { t0: 37.0, t1: 37.6, hot: "branchChip" },
    { t0: 37.7, t1: 38.6, hot: "branchArea" },
  ],

  /* ── cursor path (u,v; resolves through the live camera) ──────────────── */
  cursor: [
    { t: 3.55, u: 0.42, v: 0.62 },
    { t: 4.55, u: 0.105, v: 0.318 },
    { t: 5.6, u: 0.15, v: 0.315 },
    { t: 6.6, u: 0.105, v: 0.34 },
    { t: 7.2, u: 0.105, v: 0.665 },
    { t: 7.85, u: 0.105, v: 0.933 },
    { t: 8.4, u: 0.125, v: 0.93 },
    { t: 9.0, u: 0.12, v: 0.93 },
    { t: 9.4, u: 0.135, v: 0.55, e: "inOut" },
    { t: 9.75, u: 0.14, v: 0.509 },
    { t: 10.9, u: 0.11, v: 0.66 },
    { t: 11.5, u: 0.11, v: 0.665 },
    { t: 12.2, u: 0.2, v: 0.5 },
    { t: 13.5, u: 0.44, v: 0.251 },
    { t: 14.4, u: 0.64, v: 0.251 },
    { t: 15.2, u: 0.278, v: 0.251 },
    { t: 15.9, u: 0.45, v: 0.3 },
    { t: 16.15, u: 0.713, v: 0.887 },
    { t: 16.85, u: 0.5, v: 0.58 },
    { t: 18.2, u: 0.5, v: 0.66 },
    { t: 19.4, u: 0.46, v: 0.7 },
    { t: 20.2, u: 0.72, v: 0.312 },
    { t: 21.05, u: 0.702, v: 0.542 },
    { t: 22.0, u: 0.55, v: 0.6 },
    { t: 23.4, u: 0.3, v: 0.79 },
    { t: 24.3, u: 0.4, v: 0.5 },
    { t: 24.9, u: 0.18, v: 0.392 },
    { t: 25.35, u: 0.124, v: 0.434 },
    { t: 26.1, u: 0.5, v: 0.5 },
    { t: 26.55, u: 0.4993, v: 0.4544 },
    { t: 27.45, u: 0.6306, v: 0.7556 },
    { t: 28.15, u: 0.45, v: 0.7 },
    { t: 29.85, u: 0.153, v: 0.358 },
    { t: 30.2, u: 0.085, v: 0.435 },
    { t: 30.9, u: 0.5, v: 0.45 },
    { t: 31.55, u: 0.347, v: 0.506 },
    { t: 32.55, u: 0.63, v: 0.73 },
    { t: 33.2, u: 0.611, v: 0.879 },
    { t: 33.95, u: 0.124, v: 0.517 },
    { t: 35.15, u: 0.43, v: 0.6 },
    { t: 35.75, u: 0.501, v: 0.5922 },
    { t: 36.4, u: 0.5, v: 0.55 },
    { t: 37.2, u: 0.0376, v: 0.39 },
    { t: 38.2, u: 0.038, v: 0.391 },
    { t: 39.2, u: 0.039, v: 0.391 },
  ],

  /* ── clicks (screen-space ripple, cursor press) ───────────────────────── */
  clicks: [
    { t: 7.85, u: 0.105, v: 0.933 },
    { t: 9.75, u: 0.14, v: 0.509 },
    { t: 11.5, u: 0.11, v: 0.665 },
    { t: 13.5, u: 0.44, v: 0.251 },
    { t: 14.4, u: 0.64, v: 0.251 },
    { t: 16.15, u: 0.713, v: 0.887 },
    { t: 21.05, u: 0.702, v: 0.542 },
    { t: 23.4, u: 0.3, v: 0.79 },
    { t: 25.35, u: 0.124, v: 0.434 },
    { t: 26.55, u: 0.4993, v: 0.4544 },
    { t: 27.45, u: 0.6306, v: 0.7556 },
    { t: 29.85, u: 0.153, v: 0.358 },
    { t: 30.2, u: 0.085, v: 0.435 },
    { t: 31.55, u: 0.347, v: 0.506 },
    { t: 32.55, u: 0.63, v: 0.73 },
    { t: 33.2, u: 0.611, v: 0.879 },
    { t: 33.95, u: 0.124, v: 0.517 },
    { t: 35.75, u: 0.501, v: 0.5922 },
    { t: 37.2, u: 0.038, v: 0.39 },
  ],

  /* ── drag gesture: workspace row → section header ─────────────────────── */
  drag: [
    {
      t0: 9.75, t1: 11.5,
      from: { u: 0.14, v: 0.509 },
      to: { u: 0.11, v: 0.665 },
      label: "acme-mobile",
    },
  ],

  /* ── chapters (caption lower third) ───────────────────────────────────── */
  chapters: [
    {
      t0: 3.2, t1: 6.8, idx: 1,
      title: "Sections & counts",
      sub: "Named, collapsible headers above the native Workspaces rows — with a live count.",
    },
    {
      t0: 6.8, t1: 9.4, idx: 2,
      title: "Collapse to make room",
      sub: "Click a header to fold it; the count stays visible while the rows make room.",
    },
    {
      t0: 9.4, t1: 12.4, idx: 3,
      title: "File by dragging",
      sub: "Drop a workspace on a header — or on Unsorted to remove it from its section.",
    },
    {
      t0: 12.4, t1: 16.4, idx: 4,
      title: "Edit the sections",
      sub: "Rename, icon, colour, reorder. Save writes sections.json and applies it at once.",
    },
    {
      t0: 16.4, t1: 19.6, idx: 5,
      title: "Auto-placement rules",
      sub: "New workspaces land in the right section. A manual move always wins.",
    },
    {
      t0: 19.6, t1: 24.4, idx: 6,
      title: "The AI organizer",
      sub: "Background passes merge duplicates and file workspaces. Run now, review, undo.",
    },
    {
      t0: 24.4, t1: 29.8, idx: 7,
      title: "Move a conversation",
      sub: "Pick a target and confirm: full history, a new session, the original archived.",
    },
    {
      t0: 29.8, t1: 33.7, idx: 8,
      title: "Organize a folder",
      sub: "Preview CREATE / REUSE groups, deselect what you don't want, then Organize.",
    },
    {
      t0: 33.7, t1: 36.45, idx: 9,
      title: "Delete asks first",
      sub: "It names the conversation, warns that it cannot be undone, and points at Archive.",
    },
    {
      t0: 36.45, t1: 39.6, idx: 10,
      title: "Branch rail",
      sub: "Forks sit under their parent on one rail; the fork chip toggles the branch.",
    },
  ],
};
