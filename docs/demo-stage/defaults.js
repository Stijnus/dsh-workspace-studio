/* dsh-workspace-studio · README demo — built-in defaults
 *
 * Loaded before stage.js. Everything here can be overridden by manifest.json,
 * which is fetched at runtime (and left empty in the repo until real captures
 * land). Hotspot rectangles are normalised to the captured viewport; they are
 * deliberately approximate and are meant to be recalibrated from a real
 * full-page screenshot (see STORYBOARD.md § Calibrating hotspots).
 */
window.STAGE_DEFAULTS = {
  viewport: { w: 1440, h: 900 },

  /* Focus rings, u/v/w/h normalised to the app viewport.
   * Keys are stable ids referenced by timeline.highlights[].hot. */
  hotspots: {
    secHeader:       { u: 0.015, v: 0.312, w: 0.19,  h: 0.042 },
    secCount:        { u: 0.182, v: 0.316, w: 0.022, h: 0.03  },
    secHeader2:      { u: 0.015, v: 0.462, w: 0.19,  h: 0.042 },
    movedRow:        { u: 0.015, v: 0.5,   w: 0.19,  h: 0.028 },
    convRow:         { u: 0.03,  v: 0.52,  w: 0.16,  h: 0.028 },
    editorName:      { u: 0.27,  v: 0.175, w: 0.3,   h: 0.045 },
    editorSwatch:    { u: 0.6,   v: 0.17,  w: 0.14,  h: 0.04  },
    editorGrip:      { u: 0.245, v: 0.165, w: 0.022, h: 0.035 },
    editorSave:      { u: 0.7,   v: 0.83,  w: 0.06,  h: 0.04  },
    rulesCard:       { u: 0.24,  v: 0.44,  w: 0.52,  h: 0.34  },
    organizerMaster: { u: 0.6,   v: 0.3,   w: 0.16,  h: 0.045 },
    organizerRun:    { u: 0.66,  v: 0.6,   w: 0.09,  h: 0.045 },
    organizerRecent: { u: 0.24,  v: 0.66,  w: 0.52,  h: 0.22  },
    organizerUndo:   { u: 0.28,  v: 0.86,  w: 0.08,  h: 0.04  },
    moveMenuItem:    { u: 0.19,  v: 0.475, w: 0.11,  h: 0.026 },
    moveTargetRow:   { u: 0.31,  v: 0.4,   w: 0.42,  h: 0.036 },
    moveConfirm:     { u: 0.66,  v: 0.8,   w: 0.1,   h: 0.045 },
    organizeGroup:   { u: 0.27,  v: 0.3,   w: 0.46,  h: 0.085 },
    organizeConfirm: { u: 0.66,  v: 0.83,  w: 0.1,   h: 0.045 },
    deleteMenuItem:  { u: 0.19,  v: 0.6,   w: 0.14,  h: 0.026 },
    deleteArchiveHint: { u: 0.28, v: 0.55, w: 0.44,  h: 0.05  },
    deleteCancel:    { u: 0.44,  v: 0.72,  w: 0.1,   h: 0.045 },
    branchChip:      { u: 0.14,  v: 0.55,  w: 0.035, h: 0.024 },
  },

  /* Window layout on the 1920×1080 stage. Aspect follows the manifest
   * viewport, so 1440×900 gives a 1240×775 window. */
  window: { width: 1240, left: 444, centerY: 540 },

  /* Keeps the left caption rail clear: the window's stage-space left edge is
   * clamped to never cross this x. */
  railGuard: 404,
};
