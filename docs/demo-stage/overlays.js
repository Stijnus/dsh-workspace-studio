/* dsh-workspace-studio · README demo — native product-UI overlays
 *
 * The real client renders these surfaces as plain DOM with inline styles.
 * Menus, dialogs and toasts are rebuilt here in the same visual language so
 * they can pop in over the real screenshots instead of hard-cutting to a
 * separate full-page capture:
 *
 *   panel padding 20 · radius 12 · 0.5px border · title 16/24 600
 *   body 13/20 secondary · options 8px 10px, radius 8, 4px gap
 *   brand #4d6bfe / danger #d93a3a · menus radius 8, 30px rows
 *
 * All geometry is authored in the 1440×900 app viewport (the screenshots are
 * that exact viewport at DPR 2) and exported through geometry() so the focus
 * rings in timeline.js line up with the built DOM automatically.
 */
window.STAGE_OVERLAYS = (function () {
  "use strict";

  var BRAND = "#4d6bfe";
  var VIOLET = "rgba(124, 92, 255, 0.10)";

  var DATA = {
    workspaces: [
      { id: "acme-web", title: "acme-web", path: "~/Projects/acme-web", current: true },
      { id: "acme-mobile", title: "acme-mobile", path: "~/Projects/acme-mobile" },
      { id: "design-system", title: "design-system", path: "~/Projects/design-system" },
      { id: "acme-api", title: "acme-api", path: "~/Projects/acme-api" },
      { id: "billing-service", title: "billing-service", path: "~/Projects/billing-service" },
      { id: "infra", title: "infra", path: "~/Projects/infra" },
      { id: "analytics", title: "analytics", path: "~/Projects/analytics" },
      { id: "docs-site", title: "docs-site", path: "~/Projects/docs-site" },
    ],
    conversation: "Ship the pricing page",
    groups: [
      {
        id: "pricing",
        name: "Pricing page",
        badge: "CREATE",
        path: "~/Projects/acme-web/pricing",
        rows: ["Ship the pricing page", "Ship the pricing page (2)", "Ship the pricing page (3)"],
      },
      {
        id: "checkout",
        name: "Checkout flow",
        badge: "REUSE",
        path: "~/Projects/acme-web",
        rows: ["Fix the checkout redirect", "Checkout copy pass"],
      },
    ],
  };

  /* ── geometry (CSS px in the 1440×900 viewport) ───────────────────────── */

  var GEO = {
    conversationMenu: { x: 80, y: 368, w: 196, h: 116 },
    workspaceMenu: { x: 24, y: 338, w: 197, h: 219 },
    moveDialog: { x: 480, y: 183, w: 480, h: 534 },
    organizeDialog: { x: 460, y: 207, w: 520, h: 486 },
    deleteDialog: { x: 500, y: 330, w: 440, h: 240 },
    toastMove: { x: 540, y: 768, w: 360, h: 46 },
    toastOrganize: { x: 520, y: 768, w: 400, h: 46 },
    toastUndo: { x: 580, y: 768, w: 280, h: 46 },
    branchChip: { x: 214, y: 378, w: 44, h: 17 },
  };

  function geo(name, rect) {
    GEO[name] = rect;
  }


  /* ── small DOM helpers ────────────────────────────────────────────────── */

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function button(cls, text, attrs) {
    var b = el("button", cls, text);
    b.type = "button";
    if (attrs) Object.keys(attrs).forEach(function (k) {
      b.setAttribute(k, attrs[k]);
    });
    return b;
  }
  function svg(paths, size) {
    var s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("viewBox", "0 0 16 16");
    s.setAttribute("width", size || 14);
    s.setAttribute("height", size || 14);
    s.setAttribute("fill", "none");
    s.innerHTML = paths;
    return s;
  }
  var ICON_CHECK =
    '<path d="M3.2 8.4l3.1 3.1 6.5-6.9" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>';
  var ICON_FOLDER =
    '<path d="M2 4.4c0-.7.55-1.2 1.2-1.2h3l1.4 1.5h5.2c.65 0 1.2.55 1.2 1.2v6c0 .65-.55 1.2-1.2 1.2H3.2c-.65 0-1.2-.55-1.2-1.2V4.4z" stroke="currentColor" stroke-width="1.3"/>';
  var ICON_EDIT =
    '<path d="M3 13h2.2l7-7a1.6 1.6 0 0 0-2.2-2.2l-7 7V13z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/>';
  var ICON_LAYERS =
    '<path d="M8 2.6 14 6 8 9.4 2 6l6-3.4z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/><path d="M2 9.2 8 12.6l6-3.4" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/>';
  var ICON_ARCHIVE =
    '<rect x="2.2" y="3" width="11.6" height="3" rx="1" stroke="currentColor" stroke-width="1.3"/><path d="M3.2 6v6.2c0 .7.5 1.2 1.2 1.2h7.2c.7 0 1.2-.5 1.2-1.2V6M6.4 9h3.2" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>';
  var ICON_TRASH =
    '<path d="M3 4.4h10M6.2 4.4V3c0-.5.4-.9.9-.9h1.8c.5 0 .9.4.9.9v1.4M4.4 4.4l.6 8.2c0 .6.5 1 1.1 1h3.8c.6 0 1.1-.4 1.1-1l.6-8.2" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>';
  var ICON_CHEVRON =
    '<path d="M6.2 3.6 10.4 8l-4.2 4.4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>';
  var ICON_BRANCH =
    '<path d="M5 3.4v9M5 6.2c0 1.4 1.2 2.4 2.8 2.4h3.4M5 12.6c0-1.4 1.2-2.4 2.8-2.4h3.4M11.2 3.2v3.4" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/><circle cx="5" cy="3" r="1.5" stroke="currentColor" stroke-width="1.3"/><circle cx="12.2" cy="2.4" r="1.2" stroke="currentColor" stroke-width="1.3"/>';

  /* ── menus ────────────────────────────────────────────────────────────── */

  function menuPanel(items) {
    var m = el("div", "ui-menu");
    items.forEach(function (it) {
      if (it.sep) {
        m.appendChild(el("div", "ui-sep"));
        return;
      }
      var b = button("ui-mi" + (it.danger ? " danger" : ""), it.label, {
        "data-act": it.act,
      });
      if (it.icon) b.insertBefore(svg(it.icon), b.firstChild);
      if (it.chevron) b.appendChild(svg(ICON_CHEVRON, 12));
      m.appendChild(b);
    });
    return m;
  }

  function conversationMenu() {
    return menuPanel([
      { label: "Move to workspace…", act: "move", icon: ICON_FOLDER },
      { label: "Archive", act: "archive", icon: ICON_ARCHIVE },
      { sep: true },
      { label: "Delete conversation…", act: "delete", danger: true, icon: ICON_TRASH },
    ]);
  }

  function conversationMenuDelete() {
    return conversationMenu();
  }

  function workspaceMenu() {
    return menuPanel([
      { label: "Rename", act: "rename", icon: ICON_EDIT },
      { label: "Organize conversations…", act: "organize", icon: ICON_LAYERS },
      { label: "Show in Finder", act: "finder", icon: ICON_FOLDER },
      { label: "Move to section", act: "move-section", chevron: true },
      { label: "Archive all sessions", act: "archive-all", icon: ICON_ARCHIVE },
      { sep: true },
      { label: "Delete workspace", act: "delete-workspace", danger: true, icon: ICON_TRASH },
    ]);
  }

  /* ── shared dialog scaffold ───────────────────────────────────────────── */

  function dialog(title, desc, body, footLeft, footRight) {
    var d = el("div", "ui-dialog");
    var head = el("div", "ui-dlg-head");
    head.appendChild(el("div", "ui-dlg-title", title));
    if (desc) head.appendChild(el("div", "ui-dlg-desc", desc));
    d.appendChild(head);
    d.appendChild(body);
    var foot = el("div", "ui-dlg-foot");
    var left = el("div", "ui-foot-left");
    (footLeft || []).forEach(function (b) { left.appendChild(b); });
    foot.appendChild(left);
    (footRight || []).forEach(function (b) { foot.appendChild(b); });
    d.appendChild(foot);
    return d;
  }

  /* ── move dialog ──────────────────────────────────────────────────────── */

  function moveDialog() {
    var body = el("div", "ui-dlg-body");
    var list = el("div", "ui-list", null);
    list.setAttribute("role", "listbox");
    DATA.workspaces.forEach(function (w) {
      var o = button("ui-opt" + (w.current ? " is-current" : ""), "", {
        "data-target": w.id,
        role: "option",
      });
      var main = el("span", "ui-opt-main");
      main.appendChild(el("span", "ui-opt-title", w.title));
      main.appendChild(el("span", "ui-opt-path", w.path));
      o.appendChild(main);
      var radio = el("span", "ui-radio");
      o.appendChild(radio);
      if (w.current) o.appendChild(el("span", "ui-pill", "Current"));
      list.appendChild(o);
    });
    body.appendChild(list);

    var note = el("div", "ui-note");
    note.appendChild(el("span", "ui-note-dot"));
    note.appendChild(
      el("span", null, "Full history moves over. The moved conversation gets a new session ID; the original stays archived.")
    );
    body.appendChild(note);

    var newWs = button("ui-btn ghost", "New workspace…", { "data-act": "new-workspace" });
    var cancel = button("ui-btn", "Cancel", { "data-act": "cancel" });
    var move = button("ui-btn primary", "Move", { "data-act": "move" });

    return dialog(
      "Move to workspace",
      "Move “" + DATA.conversation + "” into another workspace.",
      body,
      [newWs],
      [cancel, move]
    );
  }

  /* ── organize dialog ──────────────────────────────────────────────────── */

  function organizeDialog() {
    var body = el("div", "ui-dlg-body");
    dataGroups(body);

    var note = el("div", "ui-note");
    note.appendChild(el("span", "ui-note-dot"));
    note.appendChild(el("span", null, "Nothing changes until you press Organize."));
    body.appendChild(note);

    var cancel = button("ui-btn", "Cancel", { "data-act": "cancel" });
    var go = button("ui-btn primary", "Organize 5", { "data-act": "organize" });

    return dialog(
      "Organize conversations",
      "Only conversations in “acme-web” are considered.",
      body,
      [],
      [cancel, go]
    );
  }

  function dataGroups(body) {
    DATA.groups.forEach(function (g, gi) {
      var card = el("div", "ui-group");
      card.setAttribute("data-group", g.id);
      var head = el("div", "ui-group-head");
      head.appendChild(el("span", "ui-check"));
      head.appendChild(el("span", "ui-group-name", g.name));
      head.appendChild(el("span", "ui-badge " + g.badge.toLowerCase(), g.badge));
      head.appendChild(el("span", "ui-group-count", g.rows.length + " conversations"));
      card.appendChild(head);
      card.appendChild(el("div", "ui-group-path", g.path));
      var rows = el("div", "ui-group-rows");
      g.rows.forEach(function (r) {
        var row = el("div", "ui-group-row");
        row.appendChild(el("span", "ui-row-dot"));
        row.appendChild(el("span", "ui-row-title", r));
        row.appendChild(el("span", "ui-row-tag", "move"));
        rows.appendChild(row);
      });
      card.appendChild(rows);
      body.appendChild(card);
    });
  }

  /* ── delete dialog ────────────────────────────────────────────────────── */

  function deleteDialog() {
    var body = el("div", "ui-dlg-body");
    var p = el("div", "ui-body-text");
    p.appendChild(document.createTextNode("Permanently delete “"));
    p.appendChild(el("b", null, DATA.conversation));
    p.appendChild(document.createTextNode("”?"));
    body.appendChild(p);
    body.appendChild(
      el("div", "ui-body-text", "The stored log is removed. This cannot be undone.")
    );
    var hint = el("div", "ui-hint");
    hint.setAttribute("data-act", "archive-hint");
    hint.appendChild(svg(ICON_FOLDER, 13));
    hint.appendChild(el("span", null, "Archive instead if you may want it back."));
    body.appendChild(hint);

    var cancel = button("ui-btn", "Cancel", { "data-act": "cancel" });
    var del = button("ui-btn danger", "Delete conversation", { "data-act": "delete" });
    return dialog("Delete conversation", "", body, [], [cancel, del]);
  }

  /* ── toasts ───────────────────────────────────────────────────────────── */

  function toast(text, action) {
    var t = el("div", "ui-toast");
    var icon = el("span", "ui-toast-icon");
    icon.appendChild(svg(ICON_CHECK, 13));
    t.appendChild(icon);
    t.appendChild(el("span", "ui-toast-text", text));
    if (action) {
      t.appendChild(button("ui-toast-action", action, { "data-act": "undo" }));
    }
    return t;
  }

  function toastMove() { return toast("Moved to acme-api.", "Undo"); }
  function toastOrganize() { return toast("Organized 3 conversations.", "Undo"); }
  function toastUndo() { return toast("Change undone."); }

  /* ── branch chip (client .dsh-fork-chip, purple tinted) ───────────────── */

  function branchChip() {
    var c = button("ui-branchchip", "", { "data-act": "branch" });
    c.appendChild(svg(ICON_BRANCH, 11));
    c.appendChild(el("span", "ui-branchchip-count", "2"));
    return c;
  }

  /* ── focus-ring geometry for controls the timeline points at ──────────── */

  function geometry() {
    var move = GEO.moveDialog;
    var org = GEO.organizeDialog;
    var del = GEO.deleteDialog;
    var wm = GEO.workspaceMenu;
    var cm = GEO.conversationMenu;
    var chip = GEO.branchChip;

    var g = {
      /* conversation menu */
      moveMenuItem: { x: cm.x + 4, y: cm.y + 4, w: cm.w - 8, h: 34 },
      deleteMenuItem: { x: cm.x + 4, y: cm.y + 78.5, w: cm.w - 8, h: 34 },
      /* workspace menu: second row */
      organizeMenuItem: { x: wm.x + 4, y: wm.y + 38, w: wm.w - 8, h: 34 },
      /* move dialog: list starts 20+24+6+40+12 below the panel top */
      moveTargetRow: { x: 501, y: 390, w: 436, h: 38 },
      moveConfirm: { x: 876, y: 664, w: 64, h: 32 },
      /* organize dialog */
      organizeGroup: { x: 481, y: 288, w: 478, h: 137 },
      organizeConfirm: { x: 862, y: 640, w: 98, h: 32 },
      /* delete dialog */
      deleteArchiveHint: { x: 521, y: 453, w: 398, h: 29 },
      deleteCancel: { x: 685, y: 517, w: 73, h: 32 },
      /* branch chip */
      branchChip: { x: chip.x, y: chip.y, w: chip.w, h: chip.h },
    };
    return g;
  }

  return {
    data: DATA,
    geo: GEO,
    geometry: geometry,
    conversationMenu: conversationMenu,
    conversationMenuDelete: conversationMenuDelete,
    workspaceMenu: workspaceMenu,
    moveDialog: moveDialog,
    organizeDialog: organizeDialog,
    deleteDialog: deleteDialog,
    toastMove: toastMove,
    toastOrganize: toastOrganize,
    toastUndo: toastUndo,
    branchChip: branchChip,
  };
})();
