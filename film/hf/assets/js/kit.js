/* Karo Desk film: shared helpers. Time helpers, async build gate, the browser
   window on the exercise-book paper, camera moves, and the red-pen marks that
   track the real UI. Nothing here reads a clock: scenes pass timeline time in. */
(function () {
  "use strict";
  const KD = (window.KD = window.KD || {});
  const W = 1920;
  const H = 1080;

  KD.css = {
    paper: "#f7f8fc",
    rule: "#dfe4f3",
    margin: "#d9534f",
    ink: "#1d2550",
    inkSoft: "#4a5280",
    blue: "#2b3a8f",
    red: "#d9534f",
    gold: "#f2a93b",
    green: "#145c37",
    redInk: "#9b2420",
    maroon: "#6b1f3a",
    maroonGold: "#e7c873",
  };
  KD.font = { serif: '"EB Garamond"', sans: '"Nunito"', mono: '"JetBrains Mono"' };

  // ---- time --------------------------------------------------------------
  const E = (KD.ease = {
    lin: (t) => t,
    inOut2: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
    inOut3: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    out3: (t) => 1 - Math.pow(1 - t, 3),
    in3: (t) => t * t * t,
    outExpo: (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  });
  KD.clamp01 = (x) => Math.max(0, Math.min(1, x));
  KD.seg = (t, a, b) => KD.clamp01((t - a) / (b - a));
  KD.lerp = (a, b, p) => a + (b - a) * p;

  // A small seeded generator, so every wobble is the same on every frame and render.
  KD.rng = function (seed) {
    let s = seed >>> 0 || 1;
    return () => {
      s ^= s << 13;
      s ^= s >>> 17;
      s ^= s << 5;
      return ((s >>> 0) % 100000) / 100000;
    };
  };

  // ---- build gate ----------------------------------------------------------
  KD.fontsReady = Promise.all([
    document.fonts.load('700 120px "EB Garamond"'),
    document.fonts.load('400 40px "EB Garamond"'),
    document.fonts.load('600 40px "Nunito"'),
    document.fonts.load('700 40px "Nunito"'),
    document.fonts.load('400 40px "Nunito"'),
    document.fonts.load('400 40px "JetBrains Mono"'),
  ]).catch(() => null);
  KD.loadImg = (src) =>
    new Promise((resolve, reject) => {
      const im = new Image();
      im.onload = () => resolve(im);
      im.onerror = reject;
      im.src = src;
    });
  // Fonts, then images, then build(images); the renderer waits on buildReady[key].
  KD.whenReady = function (key, images, build) {
    window.__hf = window.__hf || {};
    window.__hf.buildReady = window.__hf.buildReady || {};
    const p = KD.fontsReady.then(() => Promise.all(images.map(KD.loadImg))).then(build);
    window.__hf.buildReady[key] = p;
    return p;
  };
  KD.roundRect = function (g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  };

  // ---- pen strokes ----------------------------------------------------------
  // Polylines with a total length, drawn at constant pen speed: part(p) gives
  // the points of the first p of the stroke, tip(p) where the pen is.
  KD.stroke = function (pts) {
    const lens = [0];
    for (let i = 1; i < pts.length; i++) lens.push(lens[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const total = lens[lens.length - 1] || 1;
    function at(d) {
      let i = 1;
      while (i < pts.length - 1 && lens[i] < d) i++;
      const a = pts[i - 1];
      const b = pts[i];
      const u = (d - lens[i - 1]) / Math.max(1e-6, lens[i] - lens[i - 1]);
      return [KD.lerp(a[0], b[0], KD.clamp01(u)), KD.lerp(a[1], b[1], KD.clamp01(u))];
    }
    return {
      pts,
      length: total,
      tip: (p) => at(KD.clamp01(p) * total),
      part(p) {
        const d = KD.clamp01(p) * total;
        const out = [];
        for (let i = 0; i < pts.length && lens[i] <= d; i++) out.push(pts[i]);
        if (d > 0) out.push(at(d));
        return out;
      },
    };
  };
  KD.svgPath = (pts) => (pts.length ? "M" + pts.map((p) => p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" L") : "");
  // A hand-drawn ring round a rect: one loop and a short overlap, seeded wobble.
  KD.ringPts = function (x, y, w, h, seed) {
    const r = KD.rng(seed || 7);
    const cx = x + w / 2;
    const cy = y + h / 2;
    const rx = w / 2 + 10 + r() * 6;
    const ry = h / 2 + 8 + r() * 5;
    const pts = [];
    const start = -2.6 + r() * 0.3;
    const N = 64;
    for (let i = 0; i <= N; i++) {
      const a = start + (i / N) * (Math.PI * 2 + 0.55);
      const k = 1 + 0.035 * Math.sin(a * 3 + r() * 0.4) + (i / N) * 0.05;
      pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
    }
    return pts;
  };
  // A pen line from a to b with a slight bow and a flick at the end.
  KD.linePts = function (x1, y1, x2, y2, seed) {
    const r = KD.rng(seed || 3);
    const bow = (r() - 0.5) * 6;
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      const u = i / 24;
      pts.push([KD.lerp(x1, x2, u), KD.lerp(y1, y2, u) + Math.sin(u * Math.PI) * bow + (r() - 0.5) * 0.8]);
    }
    pts.push([x2 + 6, y2 - 5]);
    return pts;
  };

  // ---- the browser window on the paper --------------------------------------
  const WIN = (KD.WIN = { x: 160, y: 67, bar: 46, w: 1600, h: 900 });
  KD.pageToStage = (k, px, py) => [WIN.x + px * k, WIN.y + WIN.bar + py * k];
  KD.camFor = function (k, shot) {
    if (!shot.rect) {
      const s = shot.s || 1;
      return { x: 960 - 960 * s, y: 540 - 540 * s, scale: s };
    }
    const r = shot.rect;
    const c = KD.pageToStage(k, r[0] + r[2] / 2, r[1] + r[3] / 2);
    const a = shot.anchor || [960, 540];
    return { x: a[0] - shot.s * c[0], y: a[1] - shot.s * c[1], scale: shot.s };
  };
  // shots: [{t, rect?, s, anchor?, dur?, ease?}]; the first is the opening framing.
  KD.camMoves = function (tl, cam, k, shots) {
    let prev = KD.camFor(k, shots[0]);
    tl.set(cam, Object.assign({ transformOrigin: "0 0" }, prev), 0);
    for (let i = 1; i < shots.length; i++) {
      const to = KD.camFor(k, shots[i]);
      tl.fromTo(cam, Object.assign({}, prev), Object.assign({ duration: shots[i].dur || 0.6, ease: shots[i].ease || "power2.inOut", immediateRender: false }, to), shots[i].t);
      prev = to;
    }
    return prev;
  };

  // A red-pen mark round a page rect, inside the camera so it tracks the UI.
  // el: <div class="kd-mark" style="left/top/width/height in page px"><svg><path/></svg><span class="kd-note">…</span></div>
  // o: {t, out, k, s, kind: "ring"|"under"|"strike", seed, below}. The pen moves at
  // about 900 screen px a second; the note lands as the stroke ends.
  KD.mark = function (tl, el, o) {
    const scale = o.k * o.s;
    const w = el.offsetWidth || parseFloat(el.style.width);
    const h = el.offsetHeight || parseFloat(el.style.height);
    let pts;
    if (o.kind === "under") pts = KD.linePts(-4, h + 6, w + 4, h + 3, o.seed);
    else if (o.kind === "strike") pts = KD.linePts(-6, h * 0.55, w + 6, h * 0.5, o.seed);
    else pts = KD.ringPts(0, 0, w, h, o.seed);
    const st = KD.stroke(pts);
    const svg = el.querySelector("svg");
    const path = el.querySelector("path");
    const pad = 40;
    svg.setAttribute("viewBox", -pad + " " + -pad + " " + (w + pad * 2) + " " + (h + pad * 2));
    Object.assign(svg.style, { left: -pad + "px", top: -pad + "px", width: w + pad * 2 + "px", height: h + pad * 2 + "px" });
    path.setAttribute("d", KD.svgPath(pts));
    path.setAttribute("pathLength", "1");
    path.style.strokeWidth = (4 / scale).toFixed(3) + "px";
    const dur = Math.max(0.22, Math.min(0.6, (st.length * scale) / 900));
    const note = el.querySelector(".kd-note");
    if (note) {
      note.style.fontSize = (30 / scale).toFixed(2) + "px";
      note.style.marginTop = (14 / scale).toFixed(2) + "px";
      note.style.marginBottom = (14 / scale).toFixed(2) + "px";
      if (o.below) {
        note.style.top = "100%";
        note.style.bottom = "auto";
      }
    }
    tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.04, ease: "none" }, o.t);
    tl.fromTo(path, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: dur, ease: "none" }, o.t);
    if (note) tl.fromTo(note, { opacity: 0, filter: "blur(5px)" }, { opacity: 1, filter: "blur(0px)", duration: 0.18, ease: "power2.out" }, o.t + dur * 0.8);
    if (o.out != null) tl.to(el, { opacity: 0, duration: 0.15, ease: "power2.in" }, o.out);
    return o.t + dur;
  };

  // A rubber stamp: three-frame press (1.12 → 0.98 → 1.0) with the ink at full.
  // rot: the stamp's tilt in degrees, set here so no CSS transform fights GSAP's.
  KD.stamp = function (tl, el, t, rot) {
    tl.fromTo(el, { opacity: 0, scale: 1.12, rotation: rot || 0 }, { opacity: 1, scale: 0.98, rotation: rot || 0, duration: 0.07, ease: "power3.in" }, t);
    tl.to(el, { scale: 1, duration: 0.06, ease: "power2.out" }, t + 0.07);
  };

  // Titles per word: light grey to navy, 0.1 s apart, no translate.
  KD.words = function (tl, el, t, gap, from) {
    const ws = el.querySelectorAll(".w");
    ws.forEach((w, i) => tl.fromTo(w, { opacity: 0.0, color: from || "#c9cde3" }, { opacity: 1, color: w.dataset.ink || KD.css.ink, duration: 0.16, ease: "power2.out" }, t + i * (gap || 0.1)));
    return t + ws.length * (gap || 0.1);
  };
  KD.wordsOut = function (tl, el, t, gap) {
    el.querySelectorAll(".w").forEach((w, i) => tl.to(w, { opacity: 0, duration: 0.14, ease: "power2.in" }, t + i * (gap || 0.03)));
  };
})();
