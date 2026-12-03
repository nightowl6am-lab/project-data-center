/* =============================================================================
   Santé et sécurité au travail en centre de données — BTS TSMM 326
   Logique de la présentation. Aucune dépendance, aucune requête réseau.

   1. navigation     2. scène (moteur de rendu)     3. risques
   4. consignation   5. gaz                         6. travail isolé
   ========================================================================== */

(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var pad = function (n) { return String(n).padStart(2, "0"); };

  /* ======================================================== 1. navigation */

  var slides = Array.prototype.slice.call(document.querySelectorAll(".slide"));
  var railButtons = Array.prototype.slice.call(document.querySelectorAll(".rail button"));
  var bar = document.getElementById("bar");
  var count = document.getElementById("count");
  var current = 0;

  var stacked = window.matchMedia("(max-width: 900px)");

  function go(index) {
    var next = Math.max(0, Math.min(slides.length - 1, index));
    if (next === current && slides[current].getAttribute("data-active") === "true") {
      paintChrome(next); slideHooks(next, true); return;
    }
    current = next;
    slides.forEach(function (s, i) { s.setAttribute("data-active", String(i === current)); });
    paintChrome(current);
    slideHooks(current, false);
    if (stacked.matches) {
      slides[current].scrollIntoView({ behavior: reduceMotion.matches ? "auto" : "smooth", block: "start" });
    }
  }

  function paintChrome(i) {
    railButtons.forEach(function (b, k) { b.setAttribute("aria-current", String(k === i)); });
    count.textContent = pad(i + 1) + " / " + pad(slides.length);
    bar.style.width = ((i + 1) / slides.length) * 100 + "%";
  }

  railButtons.forEach(function (b, i) { b.addEventListener("click", function () { go(i); }); });
  document.getElementById("prev").addEventListener("click", function () { go(current - 1); });
  document.getElementById("next").addEventListener("click", function () { go(current + 1); });

  window.addEventListener("keydown", function (e) {
    if (e.target && e.target.matches && e.target.matches("input, textarea, select")) return;
    var k = e.key;
    if (k === "ArrowRight" || k === "PageDown" || k === " " || k === "Enter") {
      e.preventDefault(); go(current + 1);
    } else if (k === "ArrowLeft" || k === "PageUp") {
      e.preventDefault(); go(current - 1);
    } else if (k === "Home") {
      e.preventDefault(); go(0);
    } else if (k === "End") {
      e.preventDefault(); go(slides.length - 1);
    } else if (/^[1-8]$/.test(k)) {
      e.preventDefault(); go(Number(k) - 1);
    } else if (k === "f" || k === "F") {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(function () {});
      } else if (document.exitFullscreen) {
        document.exitFullscreen().catch(function () {});
      }
    }
  });

  /* =============================================================== 2. scène */

  var sceneEl = document.getElementById("scene");
  var canvas = document.getElementById("sceneCanvas");
  var pinsBox = document.getElementById("pins");
  var ctx = canvas.getContext("2d");
  var V = { w: 1, h: 1, dpr: 1 };

  var ROOM = { x0: -340, x1: 340, z0: -310, z1: 215, wallH: 262 };

  var BOXES = [
    { id: "a",   x: -170, z: -120, w: 64,  h: 208, d: 90,  type: "it"  },
    { id: "b",   x: -62,  z: -192, w: 64,  h: 208, d: 90,  type: "it"  },
    { id: "bat", x: 80,   z: -58,  w: 86,  h: 150, d: 82,  type: "bat" },
    { id: "gen", x: 208,  z: -176, w: 126, h: 118, d: 94,  type: "gen" }
  ];

  var COLORS = {
    it:  [104, 112, 126],
    bat: [92, 88, 82],
    gen: [96, 100, 110],
    wall: [34, 38, 46]
  };

  var LABELS = [
    { t: "BAIE A",    x: -170, z: -52 },
    { t: "BAIE B",    x: -62,  z: -128 },
    { t: "BATTERIES", x: 80,   z: 16 },
    { t: "GROUPE",    x: 208,  z: -100 }
  ];

  var PIN_ANCHORS = {
    elec: [-170, 172, -72],
    fire: [58, 126, -20],
    lone: [-62, 54, -150]
  };

  var LIGHTS = [
    { x: -132, z: -140, w: 34, d: 300 },
    { x: 118,  z: -140, w: 34, d: 300 }
  ];

  /* --- caméra ------------------------------------------------------------ */

  var VIEWS = {
    base: { yaw: -0.56, pitch: 0.235, dist: 830, tx: 4,   ty: 104, tz: -86 },
    elec: { yaw: -0.44, pitch: 0.215, dist: 690, tx: -140, ty: 122, tz: -104 },
    fire: { yaw: -0.70, pitch: 0.210, dist: 700, tx: 58,  ty: 96,  tz: -54 },
    lone: { yaw: -0.50, pitch: 0.300, dist: 760, tx: -34, ty: 48,  tz: -84 }
  };

  var view = Object.assign({}, VIEWS.base);
  var desired = Object.assign({}, VIEWS.base);
  var pointer = { x: 0, y: 0 };
  var selected = "a";
  var RAF = null, lastT = 0, clock = 0, active = false;

  function ease(a, b, k) { return a + (b - a) * k; }

  function basis() {
    var cy = Math.cos(view.yaw), sy = Math.sin(view.yaw);
    var cp = Math.cos(view.pitch), sp = Math.sin(view.pitch);
    var px = view.tx + view.dist * sy * cp;
    var py = view.ty + view.dist * sp;
    var pz = view.tz + view.dist * cy * cp;

    var fx = view.tx - px, fy = view.ty - py, fz = view.tz - pz;
    var fl = Math.hypot(fx, fy, fz) || 1;
    fx /= fl; fy /= fl; fz /= fl;

    var rx = -fz, ry = 0, rz = fx;
    var rl = Math.hypot(rx, ry, rz) || 1;
    rx /= rl; ry /= rl; rz /= rl;

    var ux = ry * fz - rz * fy;
    var uy = rz * fx - rx * fz;
    var uz = rx * fy - ry * fx;

    return { px: px, py: py, pz: pz, f: [fx, fy, fz], r: [rx, ry, rz], u: [ux, uy, uz] };
  }

  var B = null;

  function project(p) {
    var vx = p[0] - B.px, vy = p[1] - B.py, vz = p[2] - B.pz;
    var ez = vx * B.f[0] + vy * B.f[1] + vz * B.f[2];
    if (ez < 40) return null;
    var ex = vx * B.r[0] + vy * B.r[1] + vz * B.r[2];
    var ey = vx * B.u[0] + vy * B.u[1] + vz * B.u[2];
    var f = V.h * 1.78;
    return { x: V.w / 2 + (ex * f) / ez, y: V.h / 2 - (ey * f) / ez, z: ez };
  }

  var L1 = [-0.42, 0.86, 0.28];
  var L2 = [0.62, 0.30, 0.22];

  function shade(n) {
    var a = n[0] * L1[0] + n[1] * L1[1] + n[2] * L1[2];
    var b = n[0] * L2[0] + n[1] * L2[1] + n[2] * L2[2];
    return 0.30 + 0.66 * Math.max(0, a) + 0.18 * Math.max(0, b);
  }

  function rgb(c, k, a) {
    return "rgba(" + Math.round(c[0] * k) + "," + Math.round(c[1] * k) + "," +
      Math.round(c[2] * k) + "," + (a === undefined ? 1 : a) + ")";
  }

  function quad(pts3) {
    var out = [];
    for (var i = 0; i < pts3.length; i++) {
      var p = project(pts3[i]);
      if (!p) return null;
      out.push(p);
    }
    return out;
  }

  function fillPoly(pts, fill, stroke, lw) {
    if (!pts || pts.length < 3) return;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.stroke(); }
  }

  /* --- sol --------------------------------------------------------------- */

  function drawFloor() {
    var g = ctx.createLinearGradient(0, V.h * 0.25, 0, V.h);
    g.addColorStop(0, "#2a3038");
    g.addColorStop(0.6, "#20252b");
    g.addColorStop(1, "#161a1f");

    var whole = quad([[ROOM.x0, 0, ROOM.z0], [ROOM.x1, 0, ROOM.z0], [ROOM.x1, 0, ROOM.z1], [ROOM.x0, 0, ROOM.z1]]);
    fillPoly(whole, g, null);

    // dalles
    for (var x = ROOM.x0; x < ROOM.x1; x += 85) {
      for (var z = ROOM.z0; z < ROOM.z1; z += 85) {
        var q = quad([[x, 0.2, z], [x + 85, 0.2, z], [x + 85, 0.2, z + 85], [x, 0.2, z + 85]]);
        var odd = ((x / 85) + (z / 85)) % 2 === 0;
        fillPoly(q, "rgba(255,255,255," + (odd ? 0.016 : 0.009) + ")", null);
        if (q) {
          ctx.strokeStyle = "rgba(140,156,176,0.10)";
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
    }

    // flaques de lumière sous les luminaires
    LIGHTS.forEach(function (l) {
      var c = project([l.x, 0.3, l.z]);
      if (!c) return;
      var r = Math.max(60, 9000 / c.z);
      var rg = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, r * 3.4);
      rg.addColorStop(0, "rgba(186,206,232,0.10)");
      rg.addColorStop(0.55, "rgba(186,206,232,0.035)");
      rg.addColorStop(1, "rgba(186,206,232,0)");
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.scale(1, 0.42);
      ctx.translate(-c.x, -c.y);
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.arc(c.x, c.y, r * 3.4, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });
  }

  function drawWall() {
    var pts = quad([
      [ROOM.x0, 0, ROOM.z0], [ROOM.x1, 0, ROOM.z0],
      [ROOM.x1, ROOM.wallH, ROOM.z0], [ROOM.x0, ROOM.wallH, ROOM.z0]
    ]);
    var g = ctx.createLinearGradient(0, 0, 0, V.h);
    g.addColorStop(0, "#191d23");
    g.addColorStop(0.55, "#12161b");
    g.addColorStop(1, "#0d1014");
    fillPoly(pts, g, null);

    // plinthe
    var skirt = quad([
      [ROOM.x0, 0, ROOM.z0 + 1], [ROOM.x1, 0, ROOM.z0 + 1],
      [ROOM.x1, 18, ROOM.z0 + 1], [ROOM.x0, 18, ROOM.z0 + 1]
    ]);
    fillPoly(skirt, "rgba(255,255,255,0.045)", null);

    // porte technique
    var door = quad([
      [-30, 0, ROOM.z0 + 2], [46, 0, ROOM.z0 + 2], [46, 196, ROOM.z0 + 2], [-30, 196, ROOM.z0 + 2]
    ]);
    fillPoly(door, "rgba(255,255,255,0.030)", "rgba(190,205,225,0.15)", 1);

    // signalétique de sortie
    var sign = quad([[6, 168, ROOM.z0 + 3], [30, 168, ROOM.z0 + 3], [30, 178, ROOM.z0 + 3], [6, 178, ROOM.z0 + 3]]);
    if (sign) {
      fillPoly(sign, "rgba(64,170,132,0.55)", null);
      var c = { x: (sign[0].x + sign[2].x) / 2, y: (sign[0].y + sign[2].y) / 2 };
      var rg = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, 46);
      rg.addColorStop(0, "rgba(90,200,160,0.22)");
      rg.addColorStop(1, "rgba(90,200,160,0)");
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.arc(c.x, c.y, 46, 0, Math.PI * 2); ctx.fill();
    }

    // plafond
    var ceil = quad([
      [ROOM.x0, ROOM.wallH, ROOM.z0], [ROOM.x1, ROOM.wallH, ROOM.z0],
      [ROOM.x1, ROOM.wallH, ROOM.z1], [ROOM.x0, ROOM.wallH, ROOM.z1]
    ]);
    fillPoly(ceil, "#0c0f13", null);
  }

  function drawCeilingLights() {
    LIGHTS.forEach(function (l) {
      var q = quad([
        [l.x - l.w / 2, ROOM.wallH - 6, l.z - l.d / 2],
        [l.x + l.w / 2, ROOM.wallH - 6, l.z - l.d / 2],
        [l.x + l.w / 2, ROOM.wallH - 6, l.z + l.d / 2],
        [l.x - l.w / 2, ROOM.wallH - 6, l.z + l.d / 2]
      ]);
      if (!q) return;
      fillPoly(q, "rgba(214,228,244,0.80)", null);
      var cx = (q[0].x + q[2].x) / 2, cyy = (q[0].y + q[2].y) / 2;
      var rg = ctx.createRadialGradient(cx, cyy, 0, cx, cyy, 130);
      rg.addColorStop(0, "rgba(200,220,240,0.24)");
      rg.addColorStop(1, "rgba(200,220,240,0)");
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.arc(cx, cyy, 130, 0, Math.PI * 2); ctx.fill();
    });
  }

  /* --- caisses ----------------------------------------------------------- */

  function faces(b) {
    var hx = b.w / 2, hz = b.d / 2;
    var x0 = b.x - hx, x1 = b.x + hx, z0 = b.z - hz, z1 = b.z + hz;
    return {
      front: { pts: [[x0, 0, z1], [x1, 0, z1], [x1, b.h, z1], [x0, b.h, z1]], n: [0, 0, 1] },
      back:  { pts: [[x1, 0, z0], [x0, 0, z0], [x0, b.h, z0], [x1, b.h, z0]], n: [0, 0, -1] },
      left:  { pts: [[x0, 0, z0], [x0, 0, z1], [x0, b.h, z1], [x0, b.h, z0]], n: [-1, 0, 0] },
      right: { pts: [[x1, 0, z1], [x1, 0, z0], [x1, b.h, z0], [x1, b.h, z1]], n: [1, 0, 0] },
      top:   { pts: [[x0, b.h, z1], [x1, b.h, z1], [x1, b.h, z0], [x0, b.h, z0]], n: [0, 1, 0] }
    };
  }

  function drawReflection(b) {
    var base = COLORS[b.type] || COLORS.it;
    var z = b.z + b.d / 2;
    var q = quad([
      [b.x - b.w / 2, -0.5, z],
      [b.x + b.w / 2, -0.5, z],
      [b.x + b.w / 2, -b.h * 0.42, z],
      [b.x - b.w / 2, -b.h * 0.42, z]
    ]);
    if (!q) return;
    var g = ctx.createLinearGradient(q[0].x, q[0].y, q[3].x, q[3].y);
    g.addColorStop(0, rgb(base, 0.55, 0.20 * (selected === b.id ? 1 : 0.5)));
    g.addColorStop(1, rgb(base, 0.4, 0));
    fillPoly(q, g, null);
  }

  function drawShadow(b) {
    var kx = 0.42, kz = -0.30;
    var hx = b.w / 2, hz = b.d / 2;
    var pts = quad([
      [b.x - hx + kx * 6, 1, b.z + hz + kz * 6],
      [b.x + hx + kx * 6, 1, b.z + hz + kz * 6],
      [b.x + hx + b.h * kx, 1, b.z + hz + b.h * kz],
      [b.x - hx + b.h * kx, 1, b.z + hz + b.h * kz]
    ]);
    if (!pts) return;
    ctx.save();
    ctx.filter = "blur(14px)";
    fillPoly(pts, "rgba(0,0,0,0.85)", null);
    ctx.restore();

    // occlusion au pied
    var c = project([b.x, 0.5, b.z]);
    if (!c) return;
    var r = Math.max(30, 5600 / c.z);
    var rg = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, r);
    rg.addColorStop(0, "rgba(0,0,0,0.72)");
    rg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.scale(1, 0.40);
    ctx.translate(-c.x, -c.y);
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(c.x, c.y, r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawBox(b) {
    var f = faces(b);
    var base = COLORS[b.type] || COLORS.it;
    var dim = selected === b.id ? 1 : 0.62;
    var list = [];

    Object.keys(f).forEach(function (name) {
      var face = f[name];
      var n = face.n;
      var c = [
        (face.pts[0][0] + face.pts[1][0] + face.pts[2][0] + face.pts[3][0]) / 4,
        (face.pts[0][1] + face.pts[1][1] + face.pts[2][1] + face.pts[3][1]) / 4,
        (face.pts[0][2] + face.pts[1][2] + face.pts[2][2] + face.pts[3][2]) / 4
      ];
      if (n[0] * (B.px - c[0]) + n[1] * (B.py - c[1]) + n[2] * (B.pz - c[2]) <= 0) return;
      var pts = quad(face.pts);
      if (!pts) return;
      list.push({
        name: name, pts: pts, n: n,
        depth: (pts[0].z + pts[1].z + pts[2].z + pts[3].z) / 4,
        top: Math.min(pts[0].y, pts[1].y), bottom: Math.max(pts[0].y, pts[1].y)
      });
    });

    list.sort(function (p, q) { return q.depth - p.depth; });

    list.forEach(function (fc) {
      var k = shade(fc.n) * dim;
      var g;
      if (fc.n[1] > 0.5) {
        g = ctx.createLinearGradient(0, fc.top, 0, fc.bottom);
        g.addColorStop(0, rgb(base, k * 1.1, 1));
        g.addColorStop(1, rgb(base, k * 0.86, 1));
      } else {
        g = ctx.createLinearGradient(0, fc.top, 0, fc.bottom);
        g.addColorStop(0, rgb(base, k * 1.16, 1));
        g.addColorStop(0.55, rgb(base, k, 1));
        g.addColorStop(1, rgb(base, k * 0.62, 1));
      }
      fillPoly(fc.pts, g, null);
      ctx.strokeStyle = "rgba(206,220,238," + (dim < 1 ? 0.10 : 0.20) + ")";
      ctx.lineWidth = 1;
      ctx.stroke();
    });

    // plinthe au pied de l'armoire : l'objet touche le sol
    var tail = quad([
      [b.x - b.w / 2 - 3, 0, b.z + b.d / 2 + 0.4],
      [b.x + b.w / 2 + 3, 0, b.z + b.d / 2 + 0.4],
      [b.x + b.w / 2 + 3, 9, b.z + b.d / 2 + 0.4],
      [b.x - b.w / 2 - 3, 9, b.z + b.d / 2 + 0.4]
    ]);
    fillPoly(tail, "rgba(6,7,9," + (0.85 * dim) + ")", null);

    if (b.type === "it") drawRackFront(b, f, dim);
    if (b.type === "bat") drawBatteryFront(b, f, dim);
    if (b.type === "gen") drawGenFront(b, f, dim);
  }

  function faceVisible(face) {
    var c = [
      (face.pts[0][0] + face.pts[2][0]) / 2,
      (face.pts[0][1] + face.pts[2][1]) / 2,
      (face.pts[0][2] + face.pts[2][2]) / 2
    ];
    return face.n[0] * (B.px - c[0]) + face.n[1] * (B.py - c[1]) + face.n[2] * (B.pz - c[2]) > 0;
  }

  function drawRackFront(b, f, dim) {
    if (!faceVisible(f.front)) return;
    var z = b.z + b.d / 2;
    var x0 = b.x - b.w / 2, x1 = b.x + b.w / 2;

    // cadre de porte
    var door = quad([[x0 + 5, 8, z + 0.6], [x1 - 5, 8, z + 0.6], [x1 - 5, b.h - 8, z + 0.6], [x0 + 5, b.h - 8, z + 0.6]]);
    fillPoly(door, "rgba(0,0,0," + (0.30 * dim) + ")", "rgba(200,215,235," + (0.12 * dim) + ")", 1);

    // unités
    var n = 16;
    for (var i = 1; i < n; i++) {
      var y = 10 + (b.h - 22) * (i / n);
      var a = project([x0 + 6, y, z + 0.8]);
      var c = project([x1 - 6, y, z + 0.8]);
      if (!a || !c) continue;
      ctx.strokeStyle = "rgba(0,0,0," + (0.5 * dim) + ")";
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(c.x, c.y); ctx.stroke();
    }

    // poignée
    var h1 = project([x1 - 9, 70, z + 1.2]);
    var h2 = project([x1 - 9, 104, z + 1.2]);
    if (h1 && h2) {
      ctx.strokeStyle = "rgba(215,228,244," + (0.34 * dim) + ")";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(h1.x, h1.y); ctx.lineTo(h2.x, h2.y); ctx.stroke();
    }

    // bandeau lumineux supérieur
    var l1 = project([x0 + 6, b.h - 12, z + 1]);
    var l2 = project([x1 - 6, b.h - 12, z + 1]);
    if (l1 && l2) {
      ctx.strokeStyle = "rgba(150,220,255," + (0.5 * dim) + ")";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(l1.x, l1.y); ctx.lineTo(l2.x, l2.y); ctx.stroke();
    }

    leds(b, z, x0, x1, dim, 4);
  }

  function drawBatteryFront(b, f, dim) {
    if (!faceVisible(f.front)) return;
    var z = b.z + b.d / 2;
    var x0 = b.x - b.w / 2, x1 = b.x + b.w / 2;

    for (var i = 1; i < 5; i++) {
      var y = (b.h / 5) * i;
      var a = project([x0 + 4, y, z + 0.7]);
      var c = project([x1 - 4, y, z + 0.7]);
      if (!a || !c) continue;
      ctx.strokeStyle = "rgba(0,0,0," + (0.55 * dim) + ")";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(c.x, c.y); ctx.stroke();
    }
    leds(b, z, x0, x1, dim, 3);
  }

  function drawGenFront(b, f, dim) {
    if (!faceVisible(f.front)) return;
    var z = b.z + b.d / 2;
    var x0 = b.x - b.w / 2, x1 = b.x + b.w / 2;
    for (var i = 0; i < 12; i++) {
      var y = 12 + i * ((b.h - 24) / 12);
      var a = project([x0 + 8, y, z + 0.7]);
      var c = project([x1 - 8, y, z + 0.7]);
      if (!a || !c) continue;
      ctx.strokeStyle = "rgba(0,0,0," + (0.38 * dim) + ")";
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(c.x, c.y); ctx.stroke();
    }
  }

  function leds(b, z, x0, x1, dim, count) {
    for (var j = 0; j < count; j++) {
      var y = b.h * (0.14 + j * (0.7 / count));
      var x = x0 + 12 + (j % 2) * 9;
      var p = project([x, y, z + 1.4]);
      if (!p) continue;
      var blink = 0.55 + 0.45 * Math.sin(clock * 1.7 + j * 2.1 + b.x * 0.01);
      var col = (j === 1) ? "236,170,80" : "104,214,168";
      var r = Math.max(1.1, 240 / p.z);
      var g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 5);
      g.addColorStop(0, "rgba(" + col + "," + (0.85 * blink * dim) + ")");
      g.addColorStop(1, "rgba(" + col + ",0)");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(p.x, p.y, r * 5, 0, Math.PI * 2); ctx.fill();
    }
  }

  /* --- étiquettes posées au sol ------------------------------------------ */

  function drawLabels() {
    LABELS.forEach(function (l) {
      var o = project([l.x, 1, l.z]);
      var dx = project([l.x + 40, 1, l.z]);
      var dz = project([l.x, 1, l.z + 40]);
      if (!o || !dx || !dz) return;
      var a = (dx.x - o.x) / 40, b2 = (dx.y - o.y) / 40;
      var c = (dz.x - o.x) / 40, d = (dz.y - o.y) / 40;

      ctx.save();
      ctx.setTransform(V.dpr * a, V.dpr * b2, V.dpr * c, V.dpr * d, V.dpr * o.x, V.dpr * o.y);
      ctx.font = "600 13px 'JBM', monospace";
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(178,190,204,0.55)";
      ctx.fillText(l.t, 0, 0);
      ctx.restore();
    });
  }

  function drawVignette() {
    var g = ctx.createRadialGradient(V.w * 0.52, V.h * 0.5, V.h * 0.22, V.w * 0.52, V.h * 0.5, V.h * 1.0);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, "rgba(0,0,0,0.45)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, V.w, V.h);
  }

  function render(t) {
    ctx.setTransform(V.dpr, 0, 0, V.dpr, 0, 0);
    ctx.clearRect(0, 0, V.w, V.h);

    var dt = Math.min(48, (t - lastT) || 16);
    lastT = t;
    clock += dt / 1000;

    if (!reduceMotion.matches) {
      var k = 1 - Math.exp(-dt / 240);
      view.yaw = ease(view.yaw, desired.yaw + pointer.x * 0.045, k);
      view.pitch = ease(view.pitch, desired.pitch - pointer.y * 0.028, k);
      view.dist = ease(view.dist, desired.dist, k);
      view.tx = ease(view.tx, desired.tx, k);
      view.ty = ease(view.ty, desired.ty, k);
      view.tz = ease(view.tz, desired.tz, k);
    } else {
      view = Object.assign({}, desired);
    }

    B = basis();
    drawWall();
    drawFloor();

    var order = BOXES.slice().sort(function (p, q) {
      var pp = project([p.x, p.h / 2, p.z]);
      var qq = project([q.x, q.h / 2, q.z]);
      return (qq ? qq.z : 0) - (pp ? pp.z : 0);
    });
    order.forEach(drawReflection);
    order.forEach(drawShadow);
    order.forEach(drawBox);

    drawCeilingLights();
    drawLabels();
    drawVignette();
    placePins();

    if (active && !reduceMotion.matches) RAF = requestAnimationFrame(render);
    else RAF = null;
  }

  /* --- pastilles --------------------------------------------------------- */

  var pinEls = {};

  Object.keys(PIN_ANCHORS).forEach(function (key, i) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "pin";
    b.dataset.risk = key;
    b.textContent = String(i + 1);
    b.setAttribute("aria-label", "Risque " + (i + 1));
    b.setAttribute("aria-pressed", "false");
    b.addEventListener("click", function () { selectRisk(key); });
    pinsBox.appendChild(b);
    pinEls[key] = b;
  });

  function placePins() {
    Object.keys(PIN_ANCHORS).forEach(function (key) {
      var el = pinEls[key];
      var p = project(PIN_ANCHORS[key]);
      if (!p || p.x < 8 || p.y < 8 || p.x > V.w - 8 || p.y > V.h - 8) { el.style.opacity = "0"; return; }
      el.style.opacity = "1";
      el.style.left = p.x + "px";
      el.style.top = p.y + "px";
    });
  }

  function resizeScene() {
    var r = sceneEl.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return;
    V.dpr = Math.min(2, window.devicePixelRatio || 1);
    V.w = Math.round(r.width);
    V.h = Math.round(r.height);
    canvas.width = Math.round(V.w * V.dpr);
    canvas.height = Math.round(V.h * V.dpr);
    if (!RAF) render(performance.now());
  }

  function startScene() {
    if (active) return;
    active = true;
    resizeScene();
    lastT = performance.now();
    if (!RAF && !reduceMotion.matches) RAF = requestAnimationFrame(render);
  }

  function stopScene() {
    active = false;
    if (RAF) cancelAnimationFrame(RAF);
    RAF = null;
  }

  if ("ResizeObserver" in window) {
    new ResizeObserver(function () { resizeScene(); }).observe(sceneEl);
  } else {
    window.addEventListener("resize", resizeScene);
  }

  sceneEl.addEventListener("pointermove", function (e) {
    var r = sceneEl.getBoundingClientRect();
    pointer.x = ((e.clientX - r.left) / r.width - 0.5) * 2;
    pointer.y = ((e.clientY - r.top) / r.height - 0.5) * 2;
  });
  sceneEl.addEventListener("pointerleave", function () { pointer.x = 0; pointer.y = 0; });

  /* ============================================================== 3. risques */

  var RISKS = {
    elec: {
      box: "a",
      title: "Électrique — le risque permanent",
      text: "Armoires basse tension, haute tension à l'arrivée, onduleurs, batteries, groupe de secours. Ce risque n'est pas occasionnel comme sur un chantier : le bâtiment est conçu pour faire passer beaucoup de courant dans des locaux où l'on entre. Effets : électrisation, électrocution, brûlures par arc, chute consécutive.",
      ref: "Décret n° 75-503 du 28 juillet 1975 · Arrêté du 6 février 1992 (NT 87-41 à 87-50, NT 88-90)"
    },
    fire: {
      box: "bat",
      title: "Incendie — le piège du gaz",
      text: "Sources : batteries qui s'emballent, câbles surchargés, armoires, carburant du groupe. Le moyen d'extinction doit être compatible avec une présence humaine : le CO2 asphyxie, il est interdit dans un local habituellement occupé.",
      ref: "Loi n° 2009-11 du 2 mars 2009 (art. 11 à 14, moyens de lutte)"
    },
    lone: {
      box: "b",
      title: "Travail isolé — un risque d'organisation",
      text: "Un seul technicien, personne pour donner l'alerte. Électrisé, asphyxié ou blessé par une chute : personne ne le sait avant la relève du matin. Ce n'est pas un risque de machine, donc il se corrige par l'organisation : binôme, ronde, plan de travail isolé, dispositif d'alerte.",
      ref: "Manutention des baies : arrêté du 14 février 2007"
    }
  };

  var detail = document.getElementById("riskDetail");
  var riskButtons = Array.prototype.slice.call(document.querySelectorAll(".risk-item"));

  function selectRisk(key) {
    var d = RISKS[key];
    if (!d) return;
    selected = d.box;
    desired = Object.assign({}, VIEWS[key] || VIEWS.base);
    if (reduceMotion.matches) view = Object.assign({}, desired);

    detail.replaceChildren();
    var h = document.createElement("h3");
    h.textContent = d.title;
    var p = document.createElement("p");
    p.textContent = d.text;
    var r = document.createElement("span");
    r.className = "ref";
    r.textContent = d.ref;
    detail.append(h, p, r);

    riskButtons.forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.risk === key)); });
    Object.keys(pinEls).forEach(function (k) { pinEls[k].setAttribute("aria-pressed", String(k === key)); });

    if (reduceMotion.matches && !RAF) render(performance.now());
  }

  riskButtons.forEach(function (b) {
    b.addEventListener("click", function () { selectRisk(b.dataset.risk); });
  });
  selectRisk("elec");

  /* ========================================================== 4. consignation */

  var ORDER = ["couper", "condamner", "etiqueter", "vat", "intervenir"];
  var NAMES = {
    couper: "Disjoncteur coupé",
    condamner: "Cadenas posé",
    etiqueter: "Étiquette posée",
    vat: "Absence de tension vérifiée",
    intervenir: "Intervention"
  };
  var STATE_LABEL = {
    hot: "sous tension",
    dead: "coupé, non vérifié",
    condamne: "condamné",
    etiquete: "étiqueté",
    safe: "hors tension"
  };

  var stepButtons = Array.prototype.slice.call(document.querySelectorAll("#steps .step"));
  var logEl = document.getElementById("log");
  var stepCount = document.getElementById("stepCount");
  var stateTxt = document.getElementById("stateTxt");
  var rack = document.getElementById("rackvis");
  var voltNum = document.getElementById("voltNum");
  var voltCap = document.getElementById("voltCap");
  var slots = document.getElementById("slots");

  for (var s = 0; s < 10; s++) slots.appendChild(document.createElement("i"));

  var done = [];
  var locked = false;

  function logLine(msg, kind) {
    var li = document.createElement("li");
    if (kind) li.className = kind;
    li.textContent = msg;
    logEl.appendChild(li);
    logEl.scrollTop = logEl.scrollHeight;
  }

  function refresh() {
    stepCount.textContent = done.length + " / 5";
    stepButtons.forEach(function (b) {
      var st = b.dataset.step;
      var pos = done.indexOf(st);
      b.dataset.done = String(pos > -1);
      b.disabled = pos > -1;
      b.querySelector(".idx").textContent = pos > -1 ? String(pos + 1) : "";
    });
  }

  function wrongMessage(step) {
    var has = function (x) { return done.indexOf(x) > -1; };
    if (step === "intervenir") {
      return "Intervenir avant d'avoir vérifié l'absence de tension — c'est exactement le scénario de 03:12.";
    }
    if (step === "vat" && !has("condamner")) {
      return "Vérifier la tension sans avoir condamné : quelqu'un peut refermer le disjoncteur pendant la vérification.";
    }
    if (step === "etiqueter" && !has("condamner")) {
      return "L'étiquette prévient. Le cadenas empêche. Sans cadenas, elle ne protège personne.";
    }
    if (step === "condamner" && !has("couper")) {
      return "Condamner un disjoncteur encore fermé ne protège rien : le courant passe toujours.";
    }
    return "Pas maintenant : une étape doit venir avant celle-ci.";
  }

  function attempt(step) {
    if (locked || done.indexOf(step) > -1) return;

    if (step !== ORDER[done.length]) {
      logLine(wrongMessage(step), "bad");
      var btn = stepButtons.filter(function (b) { return b.dataset.step === step; })[0];
      if (btn) {
        btn.dataset.wrong = "true";
        setTimeout(function () { btn.dataset.wrong = "false"; }, 700);
      }
      return;
    }

    done.push(step);
    logLine(NAMES[step], "good");

    if (step === "couper") {
      rack.dataset.state = "dead";
      stateTxt.textContent = STATE_LABEL.dead;
      voltNum.textContent = "0";
      voltCap.textContent = "coupé, non vérifié";
      logLine("Attention : coupé n'est pas hors tension. Les onduleurs et condensateurs tiennent.", "bad");
    }
    if (step === "condamner") {
      rack.dataset.state = "condamne";
      stateTxt.textContent = STATE_LABEL.condamne;
      voltCap.textContent = "cadenas posé";
    }
    if (step === "etiqueter") {
      rack.dataset.state = "etiquete";
      stateTxt.textContent = STATE_LABEL.etiquete;
      voltCap.textContent = "étiqueté";
    }
    if (step === "vat") {
      rack.dataset.state = "safe";
      stateTxt.textContent = STATE_LABEL.safe;
      voltCap.textContent = "vérifié";
      logLine("Absence de tension mesurée. À partir d'ici, la baie est sûre.", "good");
    }
    if (step === "intervenir") {
      locked = true;
      logLine("Procédure complète. C'est ce qui manquait à 03:12.", "good");
    }

    refresh();
  }

  stepButtons.forEach(function (b) {
    b.addEventListener("click", function () { attempt(b.dataset.step); });
  });

  document.getElementById("reset").addEventListener("click", function () {
    done = [];
    locked = false;
    logEl.replaceChildren();
    var hint = document.createElement("li");
    hint.className = "hint";
    hint.textContent = "Premier geste.";
    logEl.appendChild(hint);
    rack.dataset.state = "hot";
    stateTxt.textContent = STATE_LABEL.hot;
    voltNum.textContent = "230";
    voltCap.textContent = "sous tension";
    refresh();
  });

  refresh();

  /* ================================================================ 5. gaz */

  var GAS = {
    co2: {
      pct: 34,
      lead: "34 % de CO2",
      rest: " dans la salle. Au-delà de 10 %, la respiration devient impossible en quelques minutes. Le technicien qui entre pendant ou juste après le déclenchement ne ressort pas. C'est pourquoi le CO2 est interdit dans un local habituellement occupé.",
      color: "var(--danger)"
    },
    fm200: {
      pct: 7,
      lead: "7 % de FM-200.",
      rest: " Concentration d'extinction compatible avec une présence humaine : le technicien peut sortir. NOAEL 9 %. C'est le gaz des salles occupées — FM-200, Novec 1230, ou un inerte comme l'IG-541.",
      color: "var(--safe)"
    }
  };

  var room = document.getElementById("room");
  var gasFill = document.getElementById("gasFill");
  var gasPct = document.getElementById("gasPct");
  var gasVerdict = document.getElementById("gasVerdict");
  var gasButtons = Array.prototype.slice.call(document.querySelectorAll(".choice button"));

  gasButtons.forEach(function (b) {
    b.addEventListener("click", function () {
      var key = b.dataset.gas;
      var g = GAS[key];
      room.dataset.gas = key;
      gasButtons.forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      gasFill.style.width = (g.pct / 40) * 100 + "%";
      gasFill.style.background = g.color;

      var start = performance.now();
      var step = function (t) {
        var k = Math.min(1, (t - start) / 900);
        gasPct.textContent = Math.round(g.pct * (1 - Math.pow(1 - k, 3))) + " %";
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);

      var strong = document.createElement("strong");
      strong.textContent = g.lead;
      gasVerdict.replaceChildren(strong, document.createTextNode(g.rest));
    });
  });

  /* ======================================================== 6. travail isolé */

  var WINDOW_MIN = 200;
  var DELAYS = { "1-0": 168, "1-1": 2, "2-0": 8, "2-1": 1 };
  var VERDICTS = {
    "1-0": "2 h 48 sans secours. La relève de 06:00 découvre le corps. C'est le scénario du début — et le réglage par défaut d'une astreinte d'une personne sans dispositif.",
    "1-1": "2 minutes. Le PTI détecte l'immobilité et alerte. Seul, mais pas sans secours.",
    "2-0": "8 minutes. Le collègue s'inquiète et monte. Un binôme fait passer le délai de 2 h 48 à 8 minutes.",
    "2-1": "1 minute. Binôme + PTI : c'est la configuration à demander."
  };

  var people = 1, pti = 0;
  var evDiscover = document.getElementById("evDiscover");
  var gapBar = document.getElementById("gapBar");
  var gapLabel = document.getElementById("gapLabel");
  var isoVerdict = document.getElementById("isoVerdict");
  var timeline = document.getElementById("timeline");

  var MARKS = [
    { at: 0, label: "03:12" },
    { at: 48, label: "04:00" },
    { at: 108, label: "05:00" },
    { at: 168, label: "06:00" },
    { at: 198, label: "06:30" }
  ];

  MARKS.forEach(function (m) {
    var pct = Math.min(100, (m.at / WINDOW_MIN) * 100);
    var tick = document.createElement("div");
    tick.className = "tick";
    tick.style.left = pct + "%";
    var lab = document.createElement("div");
    lab.className = "tmark";
    lab.style.left = pct + "%";
    lab.textContent = m.label;
    timeline.append(tick, lab);
  });

  function humanDelay(mins) {
    if (mins < 60) return mins + (mins > 1 ? " minutes" : " minute");
    var h = Math.floor(mins / 60), m = mins % 60;
    return h + " h" + (m ? " " + String(m).padStart(2, "0") : "");
  }

  function renderIso() {
    var key = people + "-" + pti;
    var mins = DELAYS[key];
    var pct = Math.min(100, (mins / WINDOW_MIN) * 100);

    evDiscover.style.left = pct + "%";
    gapBar.style.left = "0%";
    gapBar.style.width = pct + "%";
    gapLabel.style.left = Math.max(14, Math.min(86, pct / 2)) + "%";
    gapLabel.textContent = humanDelay(mins);
    isoVerdict.textContent = VERDICTS[key];
  }

  Array.prototype.forEach.call(document.querySelectorAll("[data-people]"), function (b) {
    b.addEventListener("click", function () {
      people = Number(b.dataset.people);
      Array.prototype.forEach.call(document.querySelectorAll("[data-people]"), function (x) {
        x.setAttribute("aria-pressed", String(x === b));
      });
      renderIso();
    });
  });

  Array.prototype.forEach.call(document.querySelectorAll("[data-pti]"), function (b) {
    b.addEventListener("click", function () {
      pti = Number(b.dataset.pti);
      Array.prototype.forEach.call(document.querySelectorAll("[data-pti]"), function (x) {
        x.setAttribute("aria-pressed", String(x === b));
      });
      renderIso();
    });
  });

  renderIso();

  /* ============================================================ 7. slides */

  function slideHooks(index) {
    if (index === 2) startScene();
    else stopScene();
  }

  slides.forEach(function (s, i) { s.setAttribute("data-active", String(i === 0)); });
  paintChrome(0);
  window.addEventListener("beforeunload", stopScene);
})();
