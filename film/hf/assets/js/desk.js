/* Karo Desk film: the one 3D world, a wooden desk in morning light with the
   admission letter and a red pen. Built with three.js r147 (global THREE).
   Every figure on the letter is Achieng's sample letter from karo-desk's
   js/sample-data.js and Tausi Ridge's own record; all of it is fictional. */
(function () {
  "use strict";
  const KD = (window.KD = window.KD || {});
  const W = 1920;
  const H = 1080;
  THREE.ColorManagement.legacyMode = false;

  // ---- the letter (canvas px, 1240 x 1754 = A4 at 150 dpi) -------------------
  const LC = { w: 1240, h: 1754, left: 110, right: 1130 };
  const LINES = [
    ["Boarding Equipment & Stores (B.E.S)", 30385],
    ["Electricity, Water & Conservancy", 9000],
    ["Personal Emoluments (BOM staff)", 8500],
    ["Administration", 2871],
    ["R.M.I", 2000],
    ["Activity", 798],
    ["Remedial classes", 4000],
    ["Development levy", 5000],
    ["Lab & exam fee", 1500],
    ["Motivation & prize-giving", 1200],
  ];
  const ROW0 = 690;
  const ROWH = 60;
  const rowY = (i) => ROW0 + i * ROWH; // baseline of fee line i
  KD.letterLayout = {
    rowMid: (i) => rowY(i) - 10,
    flagged: [6, 7, 8, 9], // remedial, development levy, lab & exam (tuition), motivation: KES 11,700
    totalY: ROW0 + LINES.length * ROWH + 34,
    accountY: 1500,
    blankY: 1600,
  };
  const fmt = (n) => n.toLocaleString("en-KE");

  function drawLetter(g, mark) {
    const F = KD.font;
    g.fillStyle = "#fbfbf8";
    g.fillRect(0, 0, LC.w, LC.h);
    // paper fibre, seeded
    const r = KD.rng(11);
    g.globalAlpha = 0.035;
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = r() < 0.5 ? "#8a8a80" : "#ffffff";
      g.fillRect(r() * LC.w, r() * LC.h, 1 + r() * 2, 1);
    }
    g.globalAlpha = 1;
    if (mark) g.drawImage(mark, LC.left, 74, 96, 96);
    g.fillStyle = KD.css.maroon;
    g.font = "700 46px " + F.serif;
    g.fillText("Tausi Ridge Senior School", 226, 126);
    const nameW = g.measureText("Tausi Ridge Senior School").width;
    g.fillStyle = "#7d7a78";
    g.font = "400 26px " + F.serif;
    g.fillText("(fictional)", 236 + nameW, 126);
    g.font = "400 21px " + F.sans;
    g.fillText("P.O. Box 0000, Tausi Ridge · Office hours Monday to Friday, 8.00 am to 5.00 pm", 226, 162);
    g.fillStyle = KD.css.maroonGold;
    g.fillRect(LC.left, 204, LC.right - LC.left, 4);

    g.fillStyle = "#1f1b1c";
    g.font = "700 40px " + F.serif;
    g.fillText("Grade 10 admission, 2027", LC.left, 284);
    const facts = [
      ["Learner", "Achieng Atieno (made up)", F.sans],
      ["Admission number", "TRS/G10/27/0417", F.mono],
      ["Letter check code", "TR-K7Q4", F.mono],
      ["Reporting", "Tuesday 12 January 2027", F.sans],
    ];
    facts.forEach(([k, v, f], i) => {
      const y = 348 + i * 48;
      g.fillStyle = "#6c6866";
      g.font = "400 24px " + F.sans;
      g.fillText(k, LC.left, y);
      g.fillStyle = "#1f1b1c";
      g.font = (f === F.mono ? "600 26px " : "600 26px ") + f;
      g.fillText(v, LC.left + 280, y);
    });

    g.fillStyle = "#1f1b1c";
    g.font = "700 32px " + F.serif;
    g.fillText("Fee structure, 2027", LC.left, 600);
    g.fillStyle = "#6c6866";
    g.font = "400 22px " + F.sans;
    g.textAlign = "right";
    g.fillText("KES a year", LC.right, 600);
    g.textAlign = "left";
    g.fillStyle = "#cfc9c0";
    g.fillRect(LC.left, 622, LC.right - LC.left, 2);
    LINES.forEach(([words, amount], i) => {
      const y = rowY(i);
      g.fillStyle = "#1f1b1c";
      g.font = "400 27px " + F.sans;
      g.fillText(words, LC.left, y);
      g.font = "400 28px " + F.mono;
      g.textAlign = "right";
      g.fillText(fmt(amount), LC.right, y);
      g.textAlign = "left";
      g.fillStyle = "#e6e2da";
      g.fillRect(LC.left, y + 20, LC.right - LC.left, 1);
    });
    const ty = KD.letterLayout.totalY;
    g.fillStyle = "#1f1b1c";
    g.fillRect(LC.left, ty - 40, LC.right - LC.left, 2);
    g.fillRect(LC.left, ty - 35, LC.right - LC.left, 2);
    g.font = "700 30px " + F.sans;
    g.fillText("Total", LC.left, ty);
    g.font = "700 30px " + F.mono;
    g.textAlign = "right";
    g.fillText(fmt(65254), LC.right, ty);
    g.textAlign = "left";

    const ay = KD.letterLayout.accountY;
    g.fillStyle = "#6c6866";
    g.font = "400 24px " + F.sans;
    g.fillText("Pay fees into", LC.left, ay);
    g.fillStyle = "#1f1b1c";
    g.font = "600 26px " + F.sans;
    g.fillText("Mfano Bank (fictional)", LC.left + 200, ay);
    g.font = "600 27px " + F.mono;
    g.fillText("Account 0100 2266 7713", LC.left + 520, ay);

    g.fillStyle = "#8b8784";
    g.font = "400 20px " + F.sans;
    g.fillText("Every school, learner, bank and account on this letter is made up.", LC.left, 1712);
  }

  // Single-stroke figures for the pen (unit box, y down). No handwriting font.
  const GLYPH = {
    "−": { adv: 0.62, strokes: [[[0.06, 0.52], [0.5, 0.5]]] },
    "1": { adv: 0.44, strokes: [[[0.08, 0.24], [0.3, 0.02], [0.3, 1.0]]] },
    "7": { adv: 0.62, strokes: [[[0.04, 0.04], [0.54, 0.02], [0.2, 1.0]]] },
    ",": { adv: 0.26, strokes: [[[0.12, 0.86], [0.04, 1.14]]] },
    "0": {
      adv: 0.62,
      strokes: [
        Array.from({ length: 27 }, (_, i) => {
          const a = -Math.PI / 2 - (i / 26) * Math.PI * 2.08;
          return [0.28 + Math.cos(a) * 0.24, 0.5 + Math.sin(a) * 0.48];
        }),
      ],
    },
  };
  function writePlan(text, x, y, size, seed) {
    const r = KD.rng(seed);
    const out = [];
    let cx = x;
    for (const ch of text) {
      const gl = GLYPH[ch];
      gl.strokes.forEach((s) => out.push(KD.stroke(s.map(([u, v]) => [cx + u * size + (r() - 0.5) * 1.5, y + v * size + (r() - 0.5) * 1.5]))));
      cx += gl.adv * size;
    }
    return out;
  }

  // The red-pen plan for the cold open: strike the four flagged lines, then the margin figure.
  // Times are scene seconds; each stroke has [start, end].
  KD.penPlan = function () {
    const plan = [];
    let t = 0.6;
    KD.letterLayout.flagged.forEach((i, k) => {
      const y = KD.letterLayout.rowMid(i);
      plan.push({ s: KD.stroke(KD.linePts(LC.left - 12, y + 2, LC.right + 14, y - 3, 40 + k)), a: t, b: t + 0.34 });
      t += 0.45;
    });
    t += 0.05;
    const figure = writePlan("−11,700", LC.right - 330, KD.letterLayout.totalY + 30, 64, 9);
    figure.forEach((s) => {
      const d = 0.05 + s.length / 900;
      plan.push({ s, a: t, b: t + d });
      t += d + 0.06;
    });
    return plan;
  };

  // ---- the desk world ----------------------------------------------------------
  function std(color, rough, metal) {
    return new THREE.MeshStandardMaterial({ color, roughness: rough == null ? 0.7 : rough, metalness: metal || 0 });
  }
  function woodTexture() {
    const c = document.createElement("canvas");
    c.width = 2048;
    c.height = 1024;
    const g = c.getContext("2d");
    const grad = g.createLinearGradient(0, 0, 0, 1024);
    grad.addColorStop(0, "#a8723f");
    grad.addColorStop(0.5, "#b07a4a");
    grad.addColorStop(1, "#8a5a34");
    g.fillStyle = grad;
    g.fillRect(0, 0, 2048, 1024);
    const r = KD.rng(23);
    for (let i = 0; i < 420; i++) {
      const y0 = r() * 1024;
      const amp = 4 + r() * 18;
      const freq = 0.002 + r() * 0.004;
      const ph = r() * 10;
      g.strokeStyle = r() < 0.6 ? "rgba(70,40,18,0.10)" : "rgba(230,190,140,0.08)";
      g.lineWidth = 0.6 + r() * 2.4;
      g.beginPath();
      for (let x = 0; x <= 2048; x += 16) {
        const y = y0 + Math.sin(x * freq + ph) * amp + Math.sin(x * freq * 3.1 + ph * 2) * amp * 0.25;
        if (x === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.stroke();
    }
    // two knots
    [[520, 300], [1500, 760]].forEach(([x, y]) => {
      for (let k = 0; k < 9; k++) {
        g.strokeStyle = "rgba(60,32,14," + (0.1 - k * 0.008) + ")";
        g.lineWidth = 2;
        g.beginPath();
        g.ellipse(x, y, 10 + k * 9, 4 + k * 4, 0, 0, Math.PI * 2);
        g.stroke();
      }
    });
    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 8;
    return t;
  }

  KD.desk = function (canvas, tausiMark) {
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(1);
    renderer.setSize(W, H, false);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x4a3220);
    scene.fog = new THREE.Fog(0x4a3220, 3.2, 9);
    scene.add(new THREE.HemisphereLight(0xfff3e2, 0x5a3c22, 0.55));
    const key = new THREE.DirectionalLight(0xfff4e0, 2.4);
    key.position.set(-5.2, 3.0, 1.6); // morning window light from the left, about 30° up
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -2.5, right: 2.5, top: 2.5, bottom: -2.5, near: 0.5, far: 14 });
    key.shadow.bias = -0.0003;
    key.shadow.normalBias = 0.01;
    scene.add(key, key.target);
    const fill = new THREE.DirectionalLight(0xdfe8ff, 0.4);
    fill.position.set(4, 3, 3);
    scene.add(fill);

    const top = new THREE.Mesh(new THREE.PlaneGeometry(9, 6), new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.55 }));
    top.rotation.x = -Math.PI / 2;
    top.receiveShadow = true;
    scene.add(top);

    // An exercise book at the back left and a loose sheet under the letter, for depth.
    const book = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.025, 1.26), [std(0xeef0f8), std(0xeef0f8), std(0x2b3a8f, 0.6), std(0x2b3a8f), std(0xeef0f8), std(0xeef0f8)]);
    book.position.set(-1.25, 0.0125, -0.55);
    book.rotation.y = 0.32;
    book.castShadow = book.receiveShadow = true;
    const label = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.16), std(0xf7f8fc, 0.8));
    label.rotation.x = -Math.PI / 2;
    label.position.set(0, 0.0131, -0.22);
    book.add(label);
    scene.add(book);
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 1.188), std(0xf1f0ea, 0.9));
    sheet.rotation.set(-Math.PI / 2, 0, -0.09);
    sheet.position.set(0.08, 0.002, -0.06);
    sheet.receiveShadow = true;
    scene.add(sheet);

    // The letter: a gently curled A4 sheet; its canvas is redrawn from timeline time.
    const LW = 0.84;
    const LH = 1.188;
    const base = document.createElement("canvas");
    base.width = LC.w;
    base.height = LC.h;
    drawLetter(base.getContext("2d"), tausiMark);
    const live = document.createElement("canvas");
    live.width = LC.w;
    live.height = LC.h;
    const lg = live.getContext("2d");
    const tex = new THREE.CanvasTexture(live);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 8;

    const curl = (u, v) => 0.004 + 0.045 * Math.pow(Math.max(0, u - 0.84) / 0.16, 2) + 0.03 * Math.pow(Math.max(0, 0.08 - v) / 0.08, 2);
    // canvas px -> world point on the letter's surface
    const ROT = -0.06; // the letter sits a little askew
    function letterPoint(px, py, lift) {
      const u = px / LC.w;
      const v = py / LC.h;
      const x = (u - 0.5) * LW;
      const z = (v - 0.5) * LH;
      return new THREE.Vector3(x * Math.cos(ROT) + z * Math.sin(ROT), curl(u, v) + (lift || 0), -x * Math.sin(ROT) + z * Math.cos(ROT));
    }
    const geo = new THREE.PlaneGeometry(LW, LH, 24, 32);
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const p = letterPoint(uv.getX(i) * LC.w, (1 - uv.getY(i)) * LC.h);
      pos.setXYZ(i, p.x, p.y, p.z);
    }
    geo.computeVertexNormals();
    const letter = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.82, side: THREE.DoubleSide }));
    letter.castShadow = letter.receiveShadow = true;
    scene.add(letter);

    // The red pen: white barrel, red cap and grip, a cone tip at the origin.
    const pen = new THREE.Group();
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.62, 24), std(0xf2f1ee, 0.35));
    barrel.position.y = 0.39;
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.0205, 0.018, 0.12, 24), std(0xc8352f, 0.45));
    grip.position.y = 0.11;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.05, 24), std(0xdedbd5, 0.3, 0.6));
    cone.rotation.x = Math.PI;
    cone.position.y = 0.03;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.07, 24), std(0xd9534f, 0.4));
    cap.position.y = 0.72;
    const clip = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.16, 0.012), std(0xd9534f, 0.4));
    clip.position.set(0, 0.62, 0.024);
    [barrel, grip, cone, cap, clip].forEach((m) => {
      m.castShadow = true;
      pen.add(m);
    });
    scene.add(pen);
    const writeQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.32, 0.5, -0.5, "YXZ"));
    const restQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, -0.42, "XYZ"));
    const restP = new THREE.Vector3(0.78, 0.02, 0.32);

    const plan = KD.penPlan();
    const camera = new THREE.PerspectiveCamera(30, W / H, 0.02, 40);

    function paint(t, hl) {
      lg.drawImage(base, 0, 0);
      // gold highlighter on the account line
      if (hl > 0) {
        const y = KD.letterLayout.accountY;
        lg.save();
        lg.globalAlpha = 0.45;
        lg.globalCompositeOperation = "multiply";
        lg.fillStyle = KD.css.gold;
        const x0 = LC.left - 12;
        const x1 = KD.lerp(x0, LC.right - 60, hl);
        lg.beginPath();
        lg.moveTo(x0, y - 34);
        lg.lineTo(x1, y - 36);
        lg.lineTo(x1 + 6, y + 12);
        lg.lineTo(x0 + 4, y + 14);
        lg.closePath();
        lg.fill();
        lg.restore();
      }
      lg.strokeStyle = KD.css.red;
      lg.lineCap = "round";
      lg.lineJoin = "round";
      lg.lineWidth = 6.5;
      lg.globalAlpha = 0.93;
      plan.forEach((st) => {
        const p = KD.seg(t, st.a, st.b);
        if (p <= 0) return;
        const pts = st.s.part(p);
        lg.beginPath();
        pts.forEach((q, i) => (i ? lg.lineTo(q[0], q[1]) : lg.moveTo(q[0], q[1])));
        lg.stroke();
      });
      lg.globalAlpha = 1;
      tex.needsUpdate = true;
    }

    // Where the pen tip is at time t: on a stroke, hopping between strokes, or at rest.
    function penAt(t) {
      const first = plan[0].a;
      const last = plan[plan.length - 1].b;
      let tip;
      let lift = 0;
      for (let i = 0; i < plan.length; i++) {
        const st = plan[i];
        if (t >= st.a && t <= st.b) {
          const q = st.s.tip(KD.seg(t, st.a, st.b));
          tip = letterPoint(q[0], q[1]);
          break;
        }
        const nx = plan[i + 1];
        if (nx && t > st.b && t < nx.a) {
          const u = KD.ease.inOut2(KD.seg(t, st.b, nx.a));
          const qa = st.s.tip(1);
          const qb = nx.s.tip(0);
          tip = letterPoint(KD.lerp(qa[0], qb[0], u), KD.lerp(qa[1], qb[1], u));
          lift = Math.sin(u * Math.PI) * 0.03;
          break;
        }
      }
      const writeIn = KD.ease.inOut3(KD.seg(t, first - 0.45, first));
      const writeOut = KD.ease.inOut3(KD.seg(t, last + 0.05, last + 0.65));
      if (!tip) {
        const q = t < first ? plan[0].s.tip(0) : plan[plan.length - 1].s.tip(1);
        tip = letterPoint(q[0], q[1]);
        lift = 0.05;
      }
      tip.y += lift + 0.002;
      const w = writeIn * (1 - writeOut);
      pen.position.copy(restP).lerp(tip, w);
      pen.position.y = KD.lerp(restP.y, tip.y, w) + Math.sin(w * Math.PI) * 0.12 * (1 - w);
      pen.quaternion.copy(restQ).slerp(writeQ, w);
    }

    return {
      renderer,
      scene,
      camera,
      letterPoint,
      render(t, cam, hl) {
        paint(t, hl);
        penAt(t);
        camera.position.set(cam.pos[0], cam.pos[1], cam.pos[2]);
        if (camera.fov !== cam.fov) {
          camera.fov = cam.fov;
          camera.updateProjectionMatrix();
        }
        camera.lookAt(cam.look[0], cam.look[1], cam.look[2]);
        renderer.render(scene, camera);
      },
      project(v) {
        const p = v.clone().project(camera);
        return { x: (p.x * 0.5 + 0.5) * W, y: (-p.y * 0.5 + 0.5) * H };
      },
    };
  };

  // Camera keys: [{t, pos, look, fov, ease}], each key's ease shapes the move that ends on it.
  KD.camAt = function (keys, t) {
    let i = 0;
    while (i < keys.length - 1 && t >= keys[i + 1].t) i++;
    const a = keys[i];
    const b = keys[Math.min(i + 1, keys.length - 1)];
    if (a === b || t <= a.t) return { pos: a.pos, look: a.look, fov: a.fov };
    const p = (KD.ease[b.ease || "inOut2"] || KD.ease.inOut2)(KD.seg(t, a.t, b.t));
    const mix = (u, v) => u.map((x, k) => KD.lerp(x, v[k], p));
    return { pos: mix(a.pos, b.pos), look: mix(a.look, b.look), fov: KD.lerp(a.fov, b.fov, p) };
  };
})();
