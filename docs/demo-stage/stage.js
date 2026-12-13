/* dsh-workspace-studio · README demo stage
 *
 * Deterministic renderer. The only public surface:
 *
 *   window.seek(t)        draw the stage at time t (seconds, clamped)
 *   window.duration()     total length in seconds
 *   window.fps()          capture frame rate (30)
 *   window.__STAGE_READY  Promise, resolves after manifest + fonts + images
 *   window.__stabilize()  Promise, resolves when the current frame is painted
 *
 * Everything is derived from window.STAGE_TIMELINE + manifest.json. No CSS
 * transitions, no setTimeout, no wall-clock reads — same t, same pixels.
 */
(function () {
  "use strict";

  var TL = window.STAGE_TIMELINE;
  var DEF = window.STAGE_DEFAULTS;
  var STAGE_W = 1920;
  var STAGE_H = 1080;
  var DUR = TL.duration;
  var FPS = TL.fps || 30;

  var $ = function (sel, root) {
    return (root || document).querySelector(sel);
  };
  function el(tag, cls) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    return n;
  }
  function clamp(v, a, b) {
    return v < a ? a : v > b ? b : v;
  }
  function clamp01(v) {
    return clamp(v, 0, 1);
  }
  function lerp(a, b, p) {
    return a + (b - a) * p;
  }
  var EASE = {
    linear: function (p) { return p; },
    inOut: function (p) {
      return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
    },
    inOutQuint: function (p) {
      return p < 0.5 ? 16 * p * p * p * p * p : 1 - Math.pow(-2 * p + 2, 5) / 2;
    },
    outQuint: function (p) { return 1 - Math.pow(1 - p, 5); },
    outCubic: function (p) { return 1 - Math.pow(1 - p, 3); },
    inCubic: function (p) { return p * p * p; },
    outBack: function (p) {
      var c1 = 1.12, c3 = c1 + 1;
      return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2);
    },
  };
  function ease(p, name) {
    return (EASE[name] || EASE.inOut)(clamp01(p));
  }
  function seg(t, a, b) {
    var d = b - a;
    if (Math.abs(d) < 1e-6) return t >= a ? 1 : 0;
    return clamp01((t - a) / d);
  }
  /* 1 → 0 across the last `dur` seconds before `end` (eased falloff). */
  function fall(t, end, dur, name) {
    return 1 - ease(seg(t, end - dur, end), name || "inCubic");
  }
  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = (h * 16777619) >>> 0;
    }
    return h;
  }
  function rng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  /* ── manifest ─────────────────────────────────────────────────────────── */

  var params = new URLSearchParams(location.search);
  var manifestURL = params.get("manifest") || "manifest.json";

  var state = {
    manifest: null,
    viewport: DEF.viewport,
    shots: {},
    elements: {},
    hotspots: DEF.hotspots,
    avail: { shots: {}, elements: {} },
    natural: { elements: {} },
    win: { w: 0, h: 0, l: 0, t: 0, k: 1 },
    clips: [],
    elems: [],
    hotspotsOn: false,
    ready: false,
  };

  function normalizeEntry(v) {
    if (!v) return null;
    if (typeof v === "string") return { src: v };
    return v;
  }

  function fetchManifest() {
    return fetch(manifestURL, { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; });
  }

  function mergeManifest(m) {
    m = m || {};
    var out = {
      viewport: Object.assign({}, DEF.viewport, m.viewport || {}),
      shots: {},
      elements: {},
      hotspots: Object.assign({}, DEF.hotspots, m.hotspots || {}),
      basePath: m.basePath || "",
    };
    Object.keys(m.shots || {}).forEach(function (k) {
      var e = normalizeEntry(m.shots[k]);
      if (e) out.shots[k] = e;
    });
    Object.keys(m.elements || {}).forEach(function (k) {
      var e = normalizeEntry(m.elements[k]);
      if (e) out.elements[k] = e;
    });
    return out;
  }

  function resolveSrc(src) {
    var base = state.manifest && state.manifest.basePath;
    if (!base || !src) return src;
    if (/^(https?:|data:|\/|file:)/.test(src)) return src;
    return base.replace(/\/?$/, "/") + src;
  }

  function loadImage(src) {
    return new Promise(function (resolve) {
      if (!src) return resolve(null);
      var img = new Image();
      img.decoding = "async";
      img.onload = function () { resolve(img); };
      img.onerror = function () { resolve(null); };
      img.src = resolveSrc(src);
    });
  }

  /* ── geometry ─────────────────────────────────────────────────────────── */

  function setupGeometry() {
    var vp = state.viewport;
    var w = DEF.window.width;
    var h = Math.round((w * vp.h) / vp.w);
    var l = DEF.window.left;
    var t = Math.round(DEF.window.centerY - h / 2);
    state.win = { w: w, h: h, l: l, t: t, k: w / vp.w };
    var win = $("#window");
    win.style.width = w + "px";
    win.style.height = h + "px";
    win.style.left = l + "px";
    win.style.top = t + "px";
  }

  function camResolve(c) {
    var w = state.win;
    var z = c.z;
    /* the window lives inside .camera, so its layout origin is scaled too:
       stage_x = (L + local_x) * z + tx                                   */
    var tx = c.ax - (w.l + c.u * w.w) * z;
    var ty = c.ay - (w.t + c.v * w.h) * z;
    var minTx = DEF.railGuard - w.l * z;
    if (tx < minTx) tx = minTx;
    return { u: c.u, v: c.v, z: z, ax: c.ax, ay: c.ay, tx: tx, ty: ty };
  }

  function camAt(t) {
    var ks = TL.camera;
    if (!ks.length) return camResolve({ u: 0.5, v: 0.5, z: 1, ax: 1060, ay: 540 });
    if (t <= ks[0].t) return camResolve(ks[0]);
    for (var i = 1; i < ks.length; i++) {
      var a = ks[i - 1], b = ks[i];
      if (t <= b.t) {
        var p = seg(t, a.t, b.t);
        var e = ease(p, b.e || "inOut");
        return camResolve({
          u: lerp(a.u, b.u, e),
          v: lerp(a.v, b.v, e),
          z: lerp(a.z, b.z, e),
          ax: lerp(a.ax, b.ax, e),
          ay: lerp(a.ay, b.ay, e),
        });
      }
    }
    return camResolve(ks[ks.length - 1]);
  }

  function toStage(cam, u, v) {
    var w = state.win;
    return {
      x: (w.l + u * w.w) * cam.z + cam.tx,
      y: (w.t + v * w.h) * cam.z + cam.ty,
    };
  }

  /* ── placeholder art ──────────────────────────────────────────────────── */

  function placeholderBase(id) {
    var ph = el("div", "ph");
    var seed = hash(id || "shot");
    var rand = rng(seed);
    var side = el("div", "ph-side");

    var head = el("div", "ph-side-head");
    head.appendChild(el("div", "ph-btn"));
    side.appendChild(head);

    var body = el("div", "ph-side-body");
    body.appendChild(el("div", "ph-label"));
    for (var g = 0; g < 3; g++) {
      var sec = el("div", "ph-sec");
      sec.appendChild(el("div", "dot"));
      var lbl = el("div", "lbl");
      lbl.style.width = 26 + Math.round(rand() * 22) + "%";
      sec.appendChild(lbl);
      sec.appendChild(el("div", "count"));
      sec.appendChild(el("div", "chev"));
      body.appendChild(sec);
      var rows = g === 0 ? 3 : 2;
      for (var r = 0; r < rows; r++) {
        var row = el("div", "ph-row");
        row.appendChild(el("div", "ic"));
        var bar = el("div", "bar");
        bar.style.width = 44 + Math.round(rand() * 40) + "%";
        row.appendChild(bar);
        row.appendChild(el("div", "cnt"));
        body.appendChild(row);
      }
      if (g < 2) {
        var l2 = el("div", "ph-label");
        l2.style.width = 32 + Math.round(rand() * 18) + "%";
        body.appendChild(l2);
      }
    }
    side.appendChild(body);

    var main = el("div", "ph-main");
    var hero = el("div", "ph-hero");
    hero.appendChild(el("div", "ph-orb"));
    hero.appendChild(el("div", "ph-h1"));
    hero.appendChild(el("div", "ph-h2"));
    main.appendChild(hero);
    main.appendChild(el("div", "ph-composer"));
    var chips = el("div", "ph-chips");
    for (var c = 0; c < 3; c++) chips.appendChild(el("div", "ph-chip"));
    main.appendChild(chips);

    /* states captured with the sections editor / AI organizer open get a
       modal silhouette so the camera push reads as a dialog, not a blank page */
    if (/(editor|rules|organizer|preview|dialog|delete)/i.test(id || "")) {
      ph.appendChild(el("div", "ph-shade"));
      var modal = el("div", "ph-modal");
      var mhead = el("div", "ph-modal-head");
      mhead.appendChild(el("div", "t"));
      mhead.appendChild(el("div", "s"));
      mhead.appendChild(el("div", "x"));
      modal.appendChild(mhead);
      var tabs = el("div", "ph-modal-tabs");
      tabs.appendChild(el("i", "on"));
      tabs.appendChild(el("i"));
      modal.appendChild(tabs);
      var mbody = el("div", "ph-modal-body");
      for (var mc = 0; mc < 2; mc++) {
        var mcard = el("div", "ph-modal-card");
        for (var mr = 0; mr < 3; mr++) {
          var mrow = el("div", "ph-modal-row");
          mrow.appendChild(el("i", "k"));
          var mbar = el("i", "b");
          mbar.style.width = 30 + ((mr * 11 + mc * 7) % 22) + "%";
          mrow.appendChild(mbar);
          mrow.appendChild(el("i", "b2"));
          mcard.appendChild(mrow);
        }
        mbody.appendChild(mcard);
      }
      modal.appendChild(mbody);
      ph.appendChild(modal);
    }

    var tag = el("div", "ph-tag");
    tag.appendChild(el("div", "ph-dot"));
    var b = document.createElement("b");
    b.textContent = prettyId(id || "shot");
    tag.appendChild(b);
    var span = document.createElement("span");
    span.textContent = "placeholder";
    tag.appendChild(span);

    ph.appendChild(side);
    ph.appendChild(main);
    ph.appendChild(tag);
    return ph;
  }

  function placeholderElement(ev, box) {
    var ph = el("div", "elph");
    ph.dataset.kind = ev.kind;

    if (ev.kind === "toast") {
      ph.appendChild(el("div", "elph-dot"));
      var tbar = el("div", "elph-bar");
      tbar.style.width = "52%";
      ph.appendChild(tbar);
      var act = el("div", "elph-bar");
      act.style.marginLeft = "auto";
      act.style.width = "58px";
      ph.appendChild(act);
    } else if (ev.kind === "menu") {
      var mbody = el("div", "elph-body");
      for (var i = 0; i < 5; i++) {
        var mrow = el("div", "elph-row");
        mrow.appendChild(el("div", "elph-dot"));
        var mbar = el("div", "elph-bar");
        mbar.style.width = 48 + ((i * 13) % 30) + "%";
        mrow.appendChild(mbar);
        mbody.appendChild(mrow);
      }
      ph.appendChild(mbody);
    } else {
      var dhead = el("div", "elph-head");
      var title = el("div", "elph-title");
      title.style.width = "42%";
      dhead.appendChild(title);
      dhead.appendChild(el("div", "elph-x"));
      ph.appendChild(dhead);
      var dbody = el("div", "elph-body");
      for (var j = 0; j < 4; j++) {
        var drow = el("div", "elph-row");
        if (j < 3) drow.appendChild(el("div", "elph-box"));
        var dbar = el("div", "elph-bar");
        dbar.style.width = j === 3 ? "68%" : 42 + ((j * 17) % 34) + "%";
        drow.appendChild(dbar);
        dbody.appendChild(drow);
      }
      ph.appendChild(dbody);
      var foot = el("div", "elph-foot");
      foot.appendChild(el("div", "elph-btn"));
      foot.appendChild(el("div", "elph-btn primary"));
      ph.appendChild(foot);
    }

    var tag = el("div", "elph-tag");
    tag.textContent =
      prettyId(ev.id) + " · " + Math.round(box.cssW) + "×" + Math.round(box.cssH);
    ph.appendChild(tag);
    return ph;
  }

  function prettyId(id) {
    return String(id)
      .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
      .replace(/[-_]+/g, " ")
      .toLowerCase();
  }

  /* ── build ────────────────────────────────────────────────────────────── */

  var dom = {
    stage: null,
    paper: null,
    camera: null,
    window: null,
    screen: null,
    overlay: null,
    cursor: null,
    rippleWrap: null,
    ghost: null,
    caption: null,
    capIndex: null,
    capTitle: null,
    capSub: null,
    capTicks: null,
    progress: null,
    brand: null,
    intro: null,
    outro: null,
  };

  function buildDom() {
    dom.stage = $("#stage");
    dom.paper = $(".paper", dom.stage);
    dom.camera = $("#camera");
    dom.window = $("#window");
    dom.screen = $("#screen");
    dom.overlay = $("#overlay");
    dom.caption = $(".caption", dom.stage);
    dom.capIndex = $(".cap-index", dom.stage);
    dom.capTitle = $(".cap-title", dom.stage);
    dom.capSub = $(".cap-sub", dom.stage);
    dom.capTicks = $(".cap-ticks", dom.stage);
    dom.progress = $(".cap-rule > i", dom.stage);
    dom.brand = $(".brand", dom.stage);
    dom.intro = $("#intro");
    dom.outro = $("#outro");

    /* chapter ticks */
    TL.chapters.forEach(function () {
      dom.capTicks.appendChild(el("i"));
    });

    /* cursor + ripples + drag ghost all live in screen space */
    dom.cursor = $(".cursor", dom.overlay);
    dom.rippleWrap = $("#ripples");
    dom.ghost = $(".ghost", dom.overlay);

    /* preview scaling (1.0 in a 1920×1080 capture viewport) */
    var fit = params.has("fit");
    function resize() {
      var sc = 1;
      if (fit) sc = Math.min(innerWidth / STAGE_W, innerHeight / STAGE_H);
      dom.stage.style.transform = sc === 1 ? "none" : "scale(" + sc + ")";
    }
    resize();
    addEventListener("resize", resize);
  }

  function buildClips() {
    dom.screen.innerHTML = "";
    state.clips = TL.clips.map(function (c) {
      return Object.assign({}, c);
    });

    /* element → full-page fallback when the element PNG is missing */
    state.elems = TL.elements.map(function (ev) {
      var entry = state.elements[ev.id] || null;
      var hasEl = !!(entry && entry.src && state.avail.elements[ev.id]);
      if (!hasEl && ev.fallback && state.avail.shots[ev.fallback]) {
        state.clips.push({
          shot: ev.fallback,
          t0: ev.t0,
          t1: ev.t1,
          fi: 0.16,
          fo: 0.18,
          synthetic: true,
        });
        return Object.assign({}, ev, { skip: true, entry: null });
      }
      return Object.assign({}, ev, { skip: false, entry: entry });
    });

    state.clips.sort(function (a, b) { return a.t0 - b.t0; });
    state.clips.forEach(function (clip) {
      var layer = el("div", "layer");
      layer.dataset.shot = clip.shot;
      if (state.avail.shots[clip.shot]) {
        var img = document.createElement("img");
        img.src = resolveSrc(state.shots[clip.shot].src);
        img.alt = clip.shot;
        img.draggable = false;
        layer.appendChild(img);
      } else {
        layer.appendChild(placeholderBase(clip.shot));
      }
      dom.screen.appendChild(layer);
      clip._node = layer;
    });
  }

  var KIND_RADIUS = { menu: 9, dialog: 12, toast: 10 };

  function buildElements() {
    state.elems.forEach(function (ev) {
      if (ev.skip) return;
      var node = el("div", "el");
      node.dataset.kind = ev.kind;
      node.dataset.id = ev.id;

      var box = elementBox(ev);
      node.style.left = box.left + "px";
      node.style.top = box.top + "px";
      node.style.width = box.w + "px";
      node.style.height = box.h + "px";
      var radius = ev.entry && ev.entry.radius != null
        ? ev.entry.radius
        : KIND_RADIUS[ev.kind] || 10;
      node.style.borderRadius = radius * state.win.k + "px";

      var native = ev.native && window.STAGE_OVERLAYS && STAGE_OVERLAYS[ev.native];
      if (native) {
        /* rebuilt client UI in real CSS px, scaled into the window */
        node.classList.add("native");
        node.style.borderRadius = "0";
        var inner = el("div", "uiscale");
        inner.style.width = box.cssW + "px";
        inner.style.height = box.cssH + "px";
        inner.style.transform = "scale(" + state.win.k + ")";
        inner.appendChild(STAGE_OVERLAYS[ev.native]());
        node.appendChild(inner);
        ev._native = inner.firstChild;
      } else if (ev.entry && ev.entry.src && state.avail.elements[ev.id]) {
        var img = document.createElement("img");
        img.src = resolveSrc(ev.entry.src);
        img.alt = ev.id;
        img.draggable = false;
        node.appendChild(img);
      } else {
        node.appendChild(placeholderElement(ev, box));
      }
      dom.screen.appendChild(node);
      ev._node = node;

      if (ev.dim) {
        var dim = el("div", "dim");
        dim.style.zIndex = 1;
        dom.screen.appendChild(dim);
        ev._dim = dim;
      }
    });
  }

  function elementBox(ev) {
    var vp = state.viewport;
    var entry = ev.entry || {};
    var k = state.win.k;
    var cssW, cssH, x, y;
    var nat = state.natural.elements[ev.id];

    if (ev.native && ev.box) {
      x = ev.box.x; y = ev.box.y; cssW = ev.box.w; cssH = ev.box.h;
    } else if (entry.x != null && entry.y != null && entry.w != null && entry.h != null) {
      x = entry.x; y = entry.y; cssW = entry.w; cssH = entry.h;
    } else {
      if (nat) {
        var dpr = entry.dpr || 2;
        cssW = nat.w / dpr;
        cssH = nat.h / dpr;
      } else {
        cssW = (ev.size && ev.size.w) || 320;
        cssH = (ev.size && ev.size.h) || 220;
      }
      if (ev.place === "center") {
        x = (vp.w - cssW) / 2;
        y = (vp.h - cssH) / 2;
      } else if (ev.place === "toast") {
        x = (vp.w - cssW) / 2;
        y = vp.h * ((ev.anchor && ev.anchor.v) || 0.85) - cssH / 2;
      } else {
        x = ((ev.anchor && ev.anchor.u) || 0.15) * vp.w;
        y = ((ev.anchor && ev.anchor.v) || 0.5) * vp.h;
      }
    }
    return {
      left: x * k, top: y * k, w: cssW * k, h: cssH * k,
      cssW: cssW, cssH: cssH,
    };
  }

  function hotspotRect(name) {
    /* native overlays know their own control geometry exactly */
    if (window.STAGE_OVERLAYS && STAGE_OVERLAYS.geometry) {
      var g = STAGE_OVERLAYS.geometry()[name];
      if (g) {
        var k = state.win.k;
        return { left: g.x * k, top: g.y * k, width: g.w * k, height: g.h * k };
      }
    }
    var h = state.hotspots[name];
    if (!h) return null;
    var w = state.win;
    return {
      left: h.u * w.w,
      top: h.v * w.h,
      width: h.w * w.w,
      height: h.h * w.h,
    };
  }

  function buildHighlights() {
    state.hitNodes = TL.highlights.map(function (h) {
      var rect = hotspotRect(h.hot);
      if (!rect) return null;
      var node = el("div", "hl");
      node.dataset.hot = h.hot;
      if (h.tone) node.dataset.tone = h.tone;
      node.style.left = rect.left + "px";
      node.style.top = rect.top + "px";
      node.style.width = rect.width + "px";
      node.style.height = rect.height + "px";
      dom.screen.appendChild(node);
      return node;
    });
  }

  function buildRipples() {
    TL.clicks.forEach(function (c) {
      var wrap = el("div", "ripple");
      var a = el("i");
      var b = el("i");
      wrap.appendChild(a);
      wrap.appendChild(b);
      dom.rippleWrap.appendChild(wrap);
      c._node = wrap;
      c._rings = [a, b];
      var cam = camAt(c.t);
      var p = toStage(cam, c.u, c.v);
      c._pos = p;
      wrap.style.left = p.x + "px";
      wrap.style.top = p.y + "px";
    });
  }

  /* ── application of the edit decision list ────────────────────────────── */

  function clipAlpha(c, t) {
    var inP = c.fi ? ease((t - c.t0) / c.fi, "outCubic") : t >= c.t0 ? 1 : 0;
    var outP = c.fo ? fall(t, c.t1, c.fo) : t <= c.t1 ? 1 : 0;
    if (t < c.t0 || t > c.t1) return 0;
    return Math.min(inP, outP);
  }

  function applyClips(t) {
    state.clips.forEach(function (c) {
      var a = clipAlpha(c, t);
      c._node.style.opacity = a;
      c._node.style.visibility = a > 0.002 ? "visible" : "hidden";
    });
  }

  function activeShotReal(t) {
    for (var i = 0; i < state.clips.length; i++) {
      var c = state.clips[i];
      if (c.synthetic) continue;
      if (t >= c.t0 && t <= c.t1 && state.avail.shots[c.shot]) return true;
    }
    return false;
  }

  var HOT_ELEMENT = {
    moveTargetRow: "moveDialog",
    moveConfirm: "moveDialog",
    organizeGroup: "organizeDialog",
    organizeConfirm: "organizeDialog",
    deleteArchiveHint: "deleteDialog",
    deleteCancel: "deleteDialog",
    deleteMenuItem: "conversationMenuDelete",
    moveMenuItem: "conversationMenu",
    organizeMenuItem: "workspaceMenu",
    convRow: null,
  };

  function hotspotVisible(name, t) {
    var elId = HOT_ELEMENT[name];
    if (elId) {
      var ev = state.elems.filter(function (e) { return e.id === elId; })[0];
      if (!ev) return false;
      if (ev.native) return true;
      if (ev.skip) {
        return !!(ev.fallback && state.avail.shots[ev.fallback]);
      }
      return !!(ev.entry && state.avail.elements[ev.id]);
    }
    return activeShotReal(t);
  }

  function applyHighlights(t) {
    TL.highlights.forEach(function (h, i) {
      var node = state.hitNodes[i];
      if (!node) return;
      var a = 0;
      if (hotspotVisible(h.hot, t)) {
        a = Math.min(ease(seg(t, h.t0, h.t0 + 0.22), "outCubic"),
                     fall(t, h.t1, 0.26));
      }
      node.style.opacity = Math.max(0, a);
      node.style.transform = "scale(" + (0.986 + 0.014 * a) + ")";
    });
  }

  function applyElements(t) {
    state.elems.forEach(function (ev) {
      if (ev.skip) return;
      var inP = ease(seg(t, ev.t0, ev.t0 + (ev.appear || 0.26)), "outCubic");
      var outP = fall(t, ev.t1, ev.disappear || 0.22);
      var a = Math.min(inP, outP);
      var node = ev._node;
      node.style.opacity = a;
      node.style.visibility = a > 0.002 ? "visible" : "hidden";
      var s = 0.965 + 0.035 * inP;
      var ty = (1 - inP) * 8 - (1 - outP) * 6;
      if (ev.kind === "menu") { s = 0.94 + 0.06 * inP; ty = (1 - inP) * 6; }
      if (ev.kind === "toast") { ty = (1 - inP) * 14; }
      node.style.transform = "translateY(" + ty + "px) scale(" + s + ")";
      applyBeats(node, ev, t);
      if (ev._dim) {
        ev._dim.style.opacity = Math.max(0, Math.min(1, a)) * ev.dim;
        ev._dim.style.visibility = a > 0.002 ? "visible" : "hidden";
      }
    });
  }

  /* interaction beats: hover / selected / disabled states driven by time, so
   * the cursor and the UI agree without any CSS transitions. */
  function applyBeats(node, ev, t) {
    if (!ev.beats || !ev.beats.length) return;
    ev.beats.forEach(function (b) {
      var active = t >= b.t && (b.until == null || t < b.until);
      var targets = b.sel === "@self"
        ? [ev._native || node]
        : Array.prototype.slice.call(node.querySelectorAll(b.sel));
      targets.forEach(function (n) {
        if (b.cls) n.classList.toggle(b.cls, active);
        if (b.text != null && active && n.textContent !== b.text) n.textContent = b.text;
      });
    });
  }

  function applyCamera(cam) {
    dom.camera.style.transform =
      "translate3d(" + cam.tx + "px," + cam.ty + "px,0) scale(" + cam.z + ")";
    dom.camera.style.setProperty("--z", cam.z.toFixed(4));
  }

  function applyWindow(t) {
    var inP = ease(seg(t, 2.45, 3.2), "outCubic");
    /* the last clip leaves at 39.8 s — fade the empty window out with it */
    var outP = fall(t, 40.55, 0.7);
    var a = Math.min(inP, outP);
    dom.window.style.opacity = a;
    dom.window.style.visibility = a > 0.002 ? "visible" : "hidden";
    dom.window.style.transform =
      "translateY(" + ((1 - inP) * 12 - (1 - outP) * 8) + "px)";
  }

  function applyIntro(t) {
    var I = TL.intro;
    if (!dom.intro) return;
    if (t > I.t1 + 0.1) {
      dom.intro.style.opacity = 0;
      return;
    }
    var outP = ease(seg(t, I.t1 - 0.62, I.t1 - 0.04), "inCubic");
    var body = $(".card-inner", dom.intro);
    body.style.transform =
      "translateY(" + (1 - outP) * -12 + "px) scale(" + (1 - 0.015 * outP) + ")";
    dom.intro.style.opacity = 1 - outP;
    stagger(dom.intro, t, [
      [".mark", 0.08, 0.72],
      [".wordmark", 0.26, 0.82],
      [".tagline", 0.5, 0.8],
      [".pills span", 0.72, 0.7, 0.09],
    ]);
  }

  function applyOutro(t) {
    var O = TL.outro;
    if (!dom.outro) return;
    var inP = ease(seg(t, O.t0 + 0.72, O.t0 + 1.62), "outCubic");
    dom.outro.style.opacity = inP;
    var body = $(".card-inner", dom.outro);
    body.style.transform =
      "translateY(" + (1 - inP) * 16 + "px) scale(" + (0.99 + 0.01 * inP) + ")";
    stagger(dom.outro, t, [
      [".mark", O.t0 + 0.72, 0.8],
      [".wordmark", O.t0 + 0.84, 0.85],
      [".tagline", O.t0 + 1.0, 0.85],
      [".cmd", O.t0 + 1.16, 0.9],
      [".outro-foot", O.t0 + 1.38, 0.9],
    ]);
  }

  function stagger(root, t, parts) {
    parts.forEach(function (p) {
      var nodes = root.querySelectorAll(p[0]);
      var start = p[1], dur = p[2], inc = p[3] || 0.06;
      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        var v = ease(seg(t, start + i * inc, start + i * inc + dur), "outCubic");
        n.style.opacity = v;
        n.style.transform = "translateY(" + (1 - v) * 18 + "px)";
      }
    });
  }

  function cursorAt(t) {
    var ks = TL.cursor;
    if (!ks.length) return null;
    var first = ks[0], last = ks[ks.length - 1];
    if (t < first.t - 0.3 || t > last.t + 0.6) return null;
    var pos;
    if (t <= first.t) pos = { u: first.u, v: first.v };
    else if (t >= last.t) pos = { u: last.u, v: last.v };
    else {
      pos = { u: last.u, v: last.v };
      for (var i = 1; i < ks.length; i++) {
        var a = ks[i - 1], b = ks[i];
        if (t <= b.t) {
          var e = ease(seg(t, a.t, b.t), b.e || "inOut");
          pos = { u: lerp(a.u, b.u, e), v: lerp(a.v, b.v, e) };
          break;
        }
      }
    }
    var a = Math.min(
      ease(seg(t, first.t - 0.28, first.t), "outCubic"),
      fall(t, last.t + 0.58, 0.28)
    );
    /* press from the last click */
    var press = 0;
    for (var j = TL.clicks.length - 1; j >= 0; j--) {
      var c = TL.clicks[j];
      var dt = t - c.t;
      if (dt >= 0 && dt < 0.2) {
        press = 1 - ease(dt / 0.2, "outCubic");
        break;
      }
    }
    return { u: pos.u, v: pos.v, alpha: clamp01(a), press: press };
  }

  function applyCursor(t, cam) {
    if (!dom.cursor) return;
    var c = cursorAt(t);
    if (!c) {
      dom.cursor.style.opacity = 0;
      return;
    }
    var p = toStage(cam, c.u, c.v);
    var s = (0.95 + Math.min(0.3, Math.max(0, cam.z - 1) * 0.2)) * (1 - 0.11 * c.press);
    dom.cursor.style.transform =
      "translate3d(" + (p.x - 4) + "px," + (p.y - 3) + "px,0) scale(" + s + ")";
    dom.cursor.style.opacity = c.alpha;
  }

  function applyRipples(t) {
    TL.clicks.forEach(function (c) {
      var wrap = c._node;
      if (!wrap) return;
      var age = t - c.t;
      if (age < 0 || age > 0.66) {
        wrap.style.visibility = "hidden";
        return;
      }
      wrap.style.visibility = "visible";
      for (var i = 0; i < 2; i++) {
        var ring = c._rings[i];
        var local = (age - i * 0.075) / 0.58;
        if (local < 0) {
          ring.style.opacity = 0;
          continue;
        }
        var p = clamp01(local);
        var sc = 0.16 + 1.55 * ease(p, "outCubic");
        ring.style.transform = "scale(" + sc + ")";
        ring.style.opacity = Math.pow(1 - p, 1.5) * (i ? 0.5 : 1);
      }
    });
  }

  function applyDrag(t) {
    if (!dom.ghost) return;
    var active = null;
    (TL.drag || []).forEach(function (d) {
      if (t >= d.t0 && t <= d.t1) active = d;
    });
    if (!active) {
      dom.ghost.style.opacity = 0;
      return;
    }
    var cam = camAt(t);
    var p = seg(t, active.t0, active.t1);
    var e = ease(p, "inOut");
    var u = lerp(active.from.u, active.to.u, e);
    var v = lerp(active.from.v, active.to.v, e);
    var pos = toStage(cam, u, v);
    var a = Math.min(ease(seg(t, active.t0, active.t0 + 0.16), "outCubic"),
                     fall(t, active.t1, 0.12));
    var gs = 0.92 + Math.min(0.4, Math.max(0, cam.z - 1) * 0.28);
    if (dom.ghost.dataset.label !== active.label) {
      dom.ghost.dataset.label = active.label;
      $("#ghost-label").textContent = active.label;
    }
    dom.ghost.style.transform =
      "translate3d(" + (pos.x + 16) + "px," + (pos.y + 18) + "px,0) scale(" + gs + ")";
    dom.ghost.style.opacity = a;
  }

  function applyCaption(t) {
    var ch = null;
    for (var i = 0; i < TL.chapters.length; i++) {
      if (t >= TL.chapters[i].t0 && t < TL.chapters[i].t1) ch = TL.chapters[i];
    }
    var a = 0;
    if (ch) {
      a = Math.min(
        ease(seg(t, ch.t0, ch.t0 + 0.34), "outCubic"),
        fall(t, ch.t1, 0.3)
      );
      if (lastChapterIdx !== ch.idx) {
        lastChapterIdx = ch.idx;
        dom.capIndex.textContent = pad(ch.idx) + " / " + TL.chapters.length;
        dom.capTitle.textContent = ch.title;
        dom.capSub.textContent = ch.sub;
      }
    }
    dom.caption.style.opacity = a;
    dom.caption.style.transform = "translateY(" + (1 - a) * 8 + "px)";

    var ticks = dom.capTicks.children;
    for (var j = 0; j < ticks.length; j++) {
      var idx = j + 1;
      ticks[j].className =
        ch && idx === ch.idx ? "on" : ch && idx < ch.idx ? "past" : "";
    }
  }

  function pad(n) {
    return String(n).padStart(2, "0");
  }

  function applyProgress(t) {
    if (dom.progress) dom.progress.style.width = (clamp01(t / DUR) * 100).toFixed(3) + "%";
    if (dom.brand) {
      var a = ease(seg(t, 0.55, 1.35), "outCubic") * (1 - ease(seg(t, 40.7, 41.2), "inCubic"));
      dom.brand.style.opacity = a * 0.9;
    }
  }

  /* ── seek ─────────────────────────────────────────────────────────────── */

  var currentT = -1;
  var lastChapterIdx = null;

  function seek(t) {
    t = clamp(Number(t) || 0, 0, DUR);
    currentT = t;
    var cam = camAt(t);
    applyCamera(cam);
    applyWindow(t);
    applyClips(t);
    applyElements(t);
    applyHighlights(t);
    applyCursor(t, cam);
    applyRipples(t);
    applyDrag(t);
    applyCaption(t);
    applyProgress(t);
    applyIntro(t);
    applyOutro(t);
    if (debugOn) applyDebug(t);
    dom.stage.dataset.t = t.toFixed(3);
  }

  /* ── debug overlay ────────────────────────────────────────────────────── */

  var debugOn = params.has("debug");

  function buildDebug() {
    if (!debugOn) return;
    var d = $("#debug");
    d.classList.add("on");
    var g = el("div", "g");
    d.appendChild(g);
    var reads = el("div", "reads");
    reads.id = "debug-reads";
    d.appendChild(reads);
    Object.keys(state.hotspots).forEach(function (name) {
      var h = state.hotspots[name];
      var n = el("div", "hot");
      n.style.left = h.u * 100 + "%";
      n.style.top = h.v * 100 + "%";
      n.style.width = h.w * 100 + "%";
      n.style.height = h.h * 100 + "%";
      n.textContent = name;
      d.appendChild(n);
    });
  }

  function applyDebug(t) {
    var r = $("#debug-reads");
    if (!r) return;
    var cam = camAt(t);
    var p = toStage(cam, 0.5, 0.5);
    r.textContent =
      "t " + t.toFixed(2) + "s · z " + cam.z.toFixed(3) +
      " · focus " + cam.u.toFixed(3) + "," + cam.v.toFixed(3) +
      " · center " + Math.round(p.x) + "," + Math.round(p.y);
  }

  /* ── preview playback ─────────────────────────────────────────────────── */

  var playing = false;
  var rafId = null;
  var playStart = 0;
  var playFrom = 0;
  var stillMode = params.has("still") || params.has("t");

  function tick(now) {
    if (!playing) return;
    var t = playFrom + (now - playStart) / 1000;
    if (t >= DUR) {
      t = DUR;
      seek(t);
      playing = false;
      return;
    }
    seek(t);
    rafId = requestAnimationFrame(tick);
  }

  function play(from) {
    playing = true;
    playFrom = from || 0;
    playStart = performance.now();
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(tick);
  }

  function pause() {
    playing = false;
    cancelAnimationFrame(rafId);
  }

  function bindKeys() {
    addEventListener("keydown", function (e) {
      if (e.key === " ") {
        e.preventDefault();
        if (playing) pause();
        else play(currentT >= DUR ? 0 : currentT);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        pause();
        seek(currentT + 1 / FPS);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        pause();
        seek(currentT - 1 / FPS);
      } else if (e.key === "Home") {
        pause();
        seek(0);
      } else if (e.key === "End") {
        pause();
        seek(DUR);
      }
    });
  }

  /* ── init ─────────────────────────────────────────────────────────────── */

  function init() {
    buildDom();
    fillCopy();
    return fetchManifest()
      .then(function (m) {
        state.manifest = mergeManifest(m);
        state.viewport = state.manifest.viewport;
        state.shots = state.manifest.shots;
        state.elements = state.manifest.elements;
        state.hotspots = state.manifest.hotspots;
        setupGeometry();

        var jobs = [];
        Object.keys(state.shots).forEach(function (id) {
          var e = state.shots[id];
          if (!e || !e.src) return;
          jobs.push(loadImage(e.src).then(function (img) {
            state.avail.shots[id] = !!img;
          }));
        });
        Object.keys(state.elements).forEach(function (id) {
          var e = state.elements[id];
          if (!e || !e.src) return;
          jobs.push(loadImage(e.src).then(function (img) {
            state.avail.elements[id] = !!img;
            if (img) {
              state.natural.elements[id] = {
                w: img.naturalWidth || img.width,
                h: img.naturalHeight || img.height,
              };
            }
          }));
        });
        return Promise.all(jobs);
      })
      .then(function () {
        buildDebug();
        buildClips();
        buildElements();
        buildHighlights();
        buildRipples();
        bindKeys();

        var t0 = params.has("t") ? parseFloat(params.get("t")) : 0;
        seek(clamp(t0, 0, DUR));

        if (!stillMode) play(0);

        window.__STAGE_READY = Promise.resolve(true);
        state.ready = true;
        return true;
      });
  }

  /* Intro/outro copy is authored in timeline.js; mirror it into the DOM so
   * there is exactly one source of truth. */
  function fillCopy() {
    var I = TL.intro;
    var O = TL.outro;
    if (dom.intro) {
      $(".wordmark", dom.intro).textContent = I.title;
      $(".tagline", dom.intro).textContent = I.tagline;
      var pills = $(".pills", dom.intro);
      while (pills.firstChild) pills.removeChild(pills.firstChild);
      I.pills.forEach(function (p) {
        var s = document.createElement("span");
        s.textContent = p;
        pills.appendChild(s);
      });
    }
    if (dom.outro) {
      $(".wordmark", dom.outro).textContent = O.title;
      $(".tagline", dom.outro).textContent = O.tagline;
      $(".cmd span", dom.outro).textContent = O.cmd;
      $(".outro-foot", dom.outro).textContent = O.foot;
    }
  }

  window.seek = function (t) {
    if (!state.ready) return;
    seek(t);
  };
  window.duration = function () { return DUR; };
  window.fps = function () { return FPS; };
  window.stageTime = function () { return currentT; };
  /* inspection hook for motion QA (camera state is otherwise internal) */
  window.__camAt = function (t) {
    var c = camAt(clamp(Number(t) || 0, 0, DUR));
    return { t: t, z: c.z, tx: c.tx, ty: c.ty, u: c.u, v: c.v };
  };
  window.play = function () { play(currentT >= DUR ? 0 : currentT); };
  window.pause = pause;
  window.__stabilize = function () {
    return new Promise(function (resolve) {
      requestAnimationFrame(function () {
        requestAnimationFrame(function () { resolve(true); });
      });
    });
  };
  window.__STAGE_READY = init().catch(function (err) {
    console.error("[stage] init failed", err);
    return false;
  });

  if (document.fonts && document.fonts.ready) {
    window.__STAGE_READY = window.__STAGE_READY.then(function () {
      return document.fonts.ready.then(function () { return state.ready; });
    });
  }
})();
