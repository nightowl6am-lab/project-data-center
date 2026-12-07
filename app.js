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

  function reportFullscreenError(err) {
    if (window.console && typeof window.console.warn === "function") {
      window.console.warn("Plein écran indisponible :", err);
    }
  }

  window.addEventListener("keydown", function (e) {
    if (e.target && e.target.matches && e.target.matches("input, textarea, select")) return;
    var k = e.key;
    // Enter / Espace sur un contrôle natif : laisser le navigateur l'activer.
    if ((k === " " || k === "Enter") && e.target && e.target.closest &&
        e.target.closest("button, a, [role='button'], [role='link'], summary, label")) return;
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
        document.documentElement.requestFullscreen().catch(reportFullscreenError);
      } else if (document.exitFullscreen) {
        document.exitFullscreen().catch(reportFullscreenError);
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

  // Décor : plus de volume sans toucher aux quatre objets pilotés par les risques.
  var PROPS = [
    { x: -292, z: -46,  w: 76, h: 188, d: 72, type: "crac" },
    { x: 298,  z: 42,   w: 72, h: 184, d: 68, type: "crac" },
    { x: 252,  z: -36,  w: 72, h: 162, d: 60, type: "ups"  },
    { x: -266, z: -228, w: 62, h: 196, d: 80, type: "it"   },
    { x: 32,   z: -252, w: 62, h: 196, d: 78, type: "it"   }
  ];

  var COLORS = {
    it:   [104, 112, 126],
    bat:  [92, 88, 82],
    gen:  [96, 100, 110],
    crac: [112, 122, 134],
    ups:  [82, 94, 110],
    wall: [34, 38, 46]
  };

  var LABELS = [
    { t: "BAIE A",    x: -170, z: -52  },
    { t: "BAIE B",    x: -62,  z: -128 },
    { t: "BATTERIES", x: 80,   z: 16   },
    { t: "GROUPE",    x: 208,  z: -100 },
    { t: "CRAC",      x: -292, z: 26   },
    { t: "CRAC",      x: 298,  z: 108  },
    { t: "UPS",       x: 252,  z: 22   }
  ];

  var PIN_ANCHORS = {
    elec: [-170, 172, -72],
    fire: [58, 126, -20],
    lone: [-62, 54, -150]
  };

  var LIGHTS = [
    { x: -132, z: -140, w: 34, d: 290 },
    { x: 118,  z: -140, w: 34, d: 290 },
    { x: -8,   z: 120,  w: 30, d: 130 }
  ];

  var ACCENT = "169,200,220";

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

  // Poussières déterministes : même salle à chaque chargement.
  var MOTES = (function () {
    var seed = 0x6d2b79f5;
    function rnd() {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    var out = [];
    for (var i = 0; i < 32; i++) {
      out.push({
        light: i % LIGHTS.length,
        ox: (rnd() - 0.5) * 76,
        oz: (rnd() - 0.5) * 250,
        y: 18 + rnd() * 222,
        phase: rnd() * Math.PI * 2,
        speed: 0.25 + rnd() * 0.45,
        size: 0.7 + rnd() * 1.5
      });
    }
    return out;
  })();

  var cache = { w: 0, h: 0, floor: null, vignette: null };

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

  function clipPoly(pts) {
    if (!pts || pts.length < 3) return;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
    ctx.clip();
  }

  function line3(a, b, color, lw) {
    var pa = project(a), pb = project(b);
    if (!pa || !pb) return;
    ctx.strokeStyle = color;
    ctx.lineWidth = lw || 1;
    ctx.beginPath();
    ctx.moveTo(pa.x, pa.y);
    ctx.lineTo(pb.x, pb.y);
    ctx.stroke();
  }

  function label3(text, x, y, z, size, color, weight) {
    var p = project([x, y, z]);
    if (!p) return;
    ctx.font = (weight || 600) + " " + size + "px 'JBM', monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = color;
    ctx.fillText(text, p.x, p.y);
  }

  function ellipseGlow(x, y, rx, ry, inner, mid, outer) {
    if (rx <= 0 || ry <= 0) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / rx);
    var g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, inner);
    g.addColorStop(0.55, mid);
    g.addColorStop(1, outer);
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.restore();
  }

  function floorGradient() {
    if (cache.floor && cache.w === V.w && cache.h === V.h) return cache.floor;
    cache.w = V.w;
    cache.h = V.h;
    var g = ctx.createLinearGradient(0, V.h * 0.18, 0, V.h);
    g.addColorStop(0, "#2b323b");
    g.addColorStop(0.52, "#20262d");
    g.addColorStop(1, "#14181d");
    cache.floor = g;
    var vg = ctx.createRadialGradient(V.w * 0.52, V.h * 0.5, V.h * 0.22,
      V.w * 0.52, V.h * 0.5, V.h * 1.06);
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(0.68, "rgba(0,0,0,0.16)");
    vg.addColorStop(1, "rgba(0,0,0,0.54)");
    cache.vignette = vg;
    return cache.floor;
  }

  /* --- architecture ------------------------------------------------------ */

  function drawBackWall() {
    var pts = quad([
      [ROOM.x0, 0, ROOM.z0], [ROOM.x1, 0, ROOM.z0],
      [ROOM.x1, ROOM.wallH, ROOM.z0], [ROOM.x0, ROOM.wallH, ROOM.z0]
    ]);
    var g = ctx.createLinearGradient(0, 0, 0, V.h);
    g.addColorStop(0, "#1a1f26");
    g.addColorStop(0.55, "#12171d");
    g.addColorStop(1, "#0c1014");
    fillPoly(pts, g, null);

    // joints de panneaux et plinthe
    for (var x = ROOM.x0 + 34; x < ROOM.x1; x += 96) {
      line3([x, 0, ROOM.z0 + 1], [x, ROOM.wallH, ROOM.z0 + 1], "rgba(140,166,190,0.055)", 1);
    }
    var skirt = quad([
      [ROOM.x0, 0, ROOM.z0 + 1], [ROOM.x1, 0, ROOM.z0 + 1],
      [ROOM.x1, 18, ROOM.z0 + 1], [ROOM.x0, 18, ROOM.z0 + 1]
    ]);
    fillPoly(skirt, "rgba(255,255,255,0.045)", null);

    // porte technique
    var frame = quad([
      [-36, 0, ROOM.z0 + 2], [52, 0, ROOM.z0 + 2],
      [52, 200, ROOM.z0 + 2], [-36, 200, ROOM.z0 + 2]
    ]);
    fillPoly(frame, "rgba(8,10,13,0.58)", "rgba(190,205,225,0.15)", 1);
    var door = quad([
      [-30, 2, ROOM.z0 + 2.4], [46, 2, ROOM.z0 + 2.4],
      [46, 194, ROOM.z0 + 2.4], [-30, 194, ROOM.z0 + 2.4]
    ]);
    fillPoly(door, "rgba(30,36,44,0.62)", "rgba(190,205,225,0.16)", 1);
    line3([42, 78, ROOM.z0 + 3], [42, 104, ROOM.z0 + 3], "rgba(215,228,244,0.32)", 2);

    // signalétique de sortie
    var sign = quad([[4, 166, ROOM.z0 + 3], [32, 166, ROOM.z0 + 3],
      [32, 178, ROOM.z0 + 3], [4, 178, ROOM.z0 + 3]]);
    if (sign) {
      fillPoly(sign, "rgba(58,164,126,0.72)", "rgba(140,230,194,0.35)", 1);
      var c = { x: (sign[0].x + sign[2].x) / 2, y: (sign[0].y + sign[2].y) / 2 };
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      var rg = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, 52);
      rg.addColorStop(0, "rgba(90,210,166,0.20)");
      rg.addColorStop(1, "rgba(90,210,166,0)");
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.arc(c.x, c.y, 52, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      label3("SORTIE", 18, 172, ROOM.z0 + 3.6, 7, "rgba(225,250,240,0.95)", 600);
    }

    // armoire électrique murale : donne l'échelle du fond
    var cab = quad([[-258, 98, ROOM.z0 + 2], [-190, 98, ROOM.z0 + 2],
      [-190, 204, ROOM.z0 + 2], [-258, 204, ROOM.z0 + 2]]);
    fillPoly(cab, "rgba(28,34,42,0.94)", "rgba(169,200,220,0.22)", 1);
    var cabIn = quad([[-252, 104, ROOM.z0 + 2.5], [-196, 104, ROOM.z0 + 2.5],
      [-196, 198, ROOM.z0 + 2.5], [-252, 198, ROOM.z0 + 2.5]]);
    fillPoly(cabIn, "rgba(13,17,21,0.9)", "rgba(169,200,220,0.10)", 1);
    for (var by = 112; by < 190; by += 9) {
      line3([-246, by, ROOM.z0 + 3], [-202, by, ROOM.z0 + 3], "rgba(140,160,178,0.18)", 1);
    }
    line3([-242, 112, ROOM.z0 + 3], [-242, 190, ROOM.z0 + 3], "rgba(169,200,220,0.30)", 1);
    label3("TGBT", -224, 92, ROOM.z0 + 3, 8, "rgba(169,200,220,0.62)", 600);

    // gaines qui montent vers le plafond
    line3([-244, 204, ROOM.z0 + 3], [-244, 252, ROOM.z0 + 3], "rgba(120,145,168,0.32)", 2);
    line3([-238, 204, ROOM.z0 + 3], [-238, 252, ROOM.z0 + 3], "rgba(120,145,168,0.20)", 1);
    line3([-258, 238, ROOM.z0 + 3], [110, 238, ROOM.z0 + 3], "rgba(120,145,168,0.18)", 1);
  }

  function sideWall(x, light) {
    var pts = quad([
      [x, 0, ROOM.z0], [x, 0, ROOM.z1],
      [x, ROOM.wallH, ROOM.z1], [x, ROOM.wallH, ROOM.z0]
    ]);
    if (!pts) return;
    var g = ctx.createLinearGradient(0, 0, 0, V.h);
    g.addColorStop(0, light ? "#171c22" : "#14181e");
    g.addColorStop(0.6, "#101419");
    g.addColorStop(1, "#0a0d11");
    fillPoly(pts, g, null);

    for (var z = ROOM.z0 + 42; z < ROOM.z1; z += 74) {
      line3([x, 0, z], [x, ROOM.wallH, z], "rgba(140,166,190,0.045)", 1);
    }
    var skirt = quad([
      [x, 0, ROOM.z0], [x, 0, ROOM.z1],
      [x, 20, ROOM.z1], [x, 20, ROOM.z0]
    ]);
    fillPoly(skirt, "rgba(255,255,255,0.03)", null);
    line3([x, ROOM.wallH - 20, ROOM.z0], [x, ROOM.wallH - 20, ROOM.z1],
      "rgba(120,145,168,0.18)", 1);
    line3([x, ROOM.wallH - 14, ROOM.z0], [x, ROOM.wallH - 14, ROOM.z1],
      "rgba(120,145,168,0.10)", 1);
  }

  function drawSideWalls() {
    sideWall(ROOM.x0, true);
    sideWall(ROOM.x1, false);
  }

  function drawFloor() {
    var whole = quad([[ROOM.x0, 0, ROOM.z0], [ROOM.x1, 0, ROOM.z0],
      [ROOM.x1, 0, ROOM.z1], [ROOM.x0, 0, ROOM.z1]]);
    if (!whole) return;
    fillPoly(whole, floorGradient(), null);

    // dalles techniques
    var xi = 0;
    for (var x = ROOM.x0; x < ROOM.x1; x += 85, xi++) {
      var zi = 0;
      for (var z = ROOM.z0; z < ROOM.z1; z += 85, zi++) {
        var q = quad([[x, 0.2, z], [x + 85, 0.2, z],
          [x + 85, 0.2, z + 85], [x, 0.2, z + 85]]);
        var odd = (xi + zi) % 2 === 0;
        if (q) {
          fillPoly(q, "rgba(255,255,255," + (odd ? 0.018 : 0.010) + ")", null);
          ctx.strokeStyle = "rgba(150,176,200," + (odd ? 0.10 : 0.075) + ")";
          ctx.lineWidth = 1;
          ctx.stroke();
          if ((xi * 7 + zi * 3) % 11 === 0) {
            fillPoly(q, "rgba(169,200,220,0.022)", null);
          }
        }
      }
    }

    // allée technique
    for (var dz = ROOM.z0 + 26; dz < ROOM.z1 - 10; dz += 34) {
      line3([-10, 0.6, dz], [-10, 0.6, dz + 14], "rgba(169,200,220,0.16)", 2);
    }

    hazardPatch(130, -126, 246, -44);

    // reflet diffus du plafond et des luminaires
    var sheen = ctx.createLinearGradient(V.w * 0.12, V.h * 0.2, V.w * 0.9, V.h);
    sheen.addColorStop(0, "rgba(176,204,228,0.055)");
    sheen.addColorStop(0.48, "rgba(176,204,228,0.018)");
    sheen.addColorStop(1, "rgba(0,0,0,0.07)");
    fillPoly(whole, sheen, null);

    LIGHTS.forEach(function (l) {
      var c = project([l.x, 0.3, l.z]);
      if (!c) return;
      var r = Math.max(56, 8800 / c.z);
      var rg = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, r * 3.3);
      rg.addColorStop(0, "rgba(196,216,238,0.115)");
      rg.addColorStop(0.5, "rgba(196,216,238,0.040)");
      rg.addColorStop(1, "rgba(196,216,238,0)");
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.scale(1, 0.42);
      ctx.translate(-c.x, -c.y);
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.arc(c.x, c.y, r * 3.3, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });
  }

  function hazardPatch(x0, z0, x1, z1) {
    var patch = quad([[x0, 0.55, z0], [x1, 0.55, z0],
      [x1, 0.55, z1], [x0, 0.55, z1]]);
    if (!patch) return;
    ctx.save();
    clipPoly(patch);
    fillPoly(patch, "rgba(7,9,12,0.42)", null);
    var len = z1 - z0;
    var shift = len * 0.55;
    for (var s = x0 - shift; s < x1 + shift; s += 27) {
      var q = quad([[s, 0.7, z0], [s + 13, 0.7, z0],
        [s + 13 + shift, 0.7, z1], [s + shift, 0.7, z1]]);
      fillPoly(q, "rgba(190,160,96,0.17)", null);
    }
    ctx.restore();
    fillPoly(patch, "rgba(0,0,0,0)", "rgba(190,170,120,0.20)", 1);
  }

  function drawCeiling() {
    var ceil = quad([
      [ROOM.x0, ROOM.wallH, ROOM.z0], [ROOM.x1, ROOM.wallH, ROOM.z0],
      [ROOM.x1, ROOM.wallH, ROOM.z1], [ROOM.x0, ROOM.wallH, ROOM.z1]
    ]);
    var g = ctx.createLinearGradient(0, 0, 0, V.h);
    g.addColorStop(0, "#0b0e12");
    g.addColorStop(0.55, "#10141a");
    g.addColorStop(1, "#0a0d11");
    fillPoly(ceil, g, null);
  }

  function drawCableTray(x, y) {
    var z0 = ROOM.z0 + 18, z1 = ROOM.z1 - 10, w = 22;
    var base = quad([[x - w / 2, y, z0], [x + w / 2, y, z0],
      [x + w / 2, y, z1], [x - w / 2, y, z1]]);
    fillPoly(base, "rgba(22,27,33,0.86)", "rgba(150,175,200,0.16)", 1);
    line3([x - w / 2, y + 2, z0], [x - w / 2, y + 2, z1], "rgba(140,165,190,0.24)", 1);
    line3([x + w / 2, y + 2, z0], [x + w / 2, y + 2, z1], "rgba(140,165,190,0.24)", 1);
    for (var z = z0; z < z1; z += 26) {
      line3([x - w / 2 + 2, y + 1, z], [x + w / 2 - 2, y + 1, z],
        "rgba(90,110,130,0.34)", 1);
    }
  }

  function drawCeilingStructure() {
    // poutres transversales
    for (var z = ROOM.z0 + 34; z < ROOM.z1; z += 74) {
      var beam = quad([[ROOM.x0, ROOM.wallH - 12, z - 4], [ROOM.x1, ROOM.wallH - 12, z - 4],
        [ROOM.x1, ROOM.wallH - 12, z + 4], [ROOM.x0, ROOM.wallH - 12, z + 4]]);
      fillPoly(beam, "rgba(27,32,39,0.94)", "rgba(150,175,200,0.10)", 1);
      var edge = quad([[ROOM.x0, ROOM.wallH - 12, z + 4], [ROOM.x1, ROOM.wallH - 12, z + 4],
        [ROOM.x1, ROOM.wallH - 3, z + 4], [ROOM.x0, ROOM.wallH - 3, z + 4]]);
      fillPoly(edge, "rgba(15,19,24,0.92)", null);
    }

    drawCableTray(-212, ROOM.wallH - 31);
    drawCableTray(194, ROOM.wallH - 31);

    // conduits et chemins de câbles
    for (var i = 0; i < 3; i++) {
      var px = 262 + i * 12;
      line3([px, ROOM.wallH - 22, ROOM.z0 + 12], [px, ROOM.wallH - 22, ROOM.z1 - 8],
        "rgba(111,132,152," + (0.34 - i * 0.05) + ")", 3 - i * 0.5);
      line3([px, ROOM.wallH - 18, ROOM.z0 + 12], [px, ROOM.wallH - 18, ROOM.z1 - 8],
        "rgba(190,208,226,0.10)", 1);
    }
    for (var j = 0; j < 2; j++) {
      var lx = -318 + j * 10;
      line3([lx, ROOM.wallH - 34, ROOM.z0 + 12], [lx, ROOM.wallH - 34, ROOM.z1 - 8],
        "rgba(120,142,164," + (0.28 - j * 0.06) + ")", 2.5 - j);
    }
  }

  function drawCeilingLights() {
    LIGHTS.forEach(function (l, idx) {
      var housing = quad([
        [l.x - l.w / 2 - 5, ROOM.wallH - 4, l.z - l.d / 2 - 5],
        [l.x + l.w / 2 + 5, ROOM.wallH - 4, l.z - l.d / 2 - 5],
        [l.x + l.w / 2 + 5, ROOM.wallH - 4, l.z + l.d / 2 + 5],
        [l.x - l.w / 2 - 5, ROOM.wallH - 4, l.z + l.d / 2 + 5]
      ]);
      fillPoly(housing, "rgba(30,36,44,0.96)", "rgba(169,200,220,0.16)", 1);

      var q = quad([
        [l.x - l.w / 2, ROOM.wallH - 6, l.z - l.d / 2],
        [l.x + l.w / 2, ROOM.wallH - 6, l.z - l.d / 2],
        [l.x + l.w / 2, ROOM.wallH - 6, l.z + l.d / 2],
        [l.x - l.w / 2, ROOM.wallH - 6, l.z + l.d / 2]
      ]);
      if (!q) return;
      fillPoly(q, "rgba(214,228,244,0.86)", null);
      var cx = (q[0].x + q[2].x) / 2, cyy = (q[0].y + q[2].y) / 2;
      var flicker = reduceMotion.matches ? 0 : Math.sin(clock * 0.7 + idx * 1.9) * 0.008;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      var rg = ctx.createRadialGradient(cx, cyy, 0, cx, cyy, 142);
      rg.addColorStop(0, "rgba(200,220,240," + (0.23 + flicker) + ")");
      rg.addColorStop(0.45, "rgba(200,220,240,0.07)");
      rg.addColorStop(1, "rgba(200,220,240,0)");
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.arc(cx, cyy, 142, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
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
    var isSel = b.id && selected === b.id;
    var z = b.z + b.d / 2;
    var q = quad([
      [b.x - b.w / 2, -0.5, z],
      [b.x + b.w / 2, -0.5, z],
      [b.x + b.w / 2, -b.h * 0.42, z],
      [b.x - b.w / 2, -b.h * 0.42, z]
    ]);
    if (!q) return;
    var g = ctx.createLinearGradient(q[0].x, q[0].y, q[3].x, q[3].y);
    var a = isSel ? 0.24 : (b.id ? 0.10 : 0.07);
    g.addColorStop(0, rgb(base, 0.66, a));
    g.addColorStop(0.55, rgb(base, 0.48, a * 0.45));
    g.addColorStop(1, rgb(base, 0.4, 0));
    fillPoly(q, g, null);
  }

  function drawContactShadow(b) {
    var kx = 0.42, kz = -0.30;
    var hx = b.w / 2, hz = b.d / 2;
    for (var i = 0; i < 4; i++) {
      var spread = 3 + i * 4;
      var drift = i * 3;
      var pts = quad([
        [b.x - hx - spread + kx * 6, 1, b.z + hz + kz * 6 + spread * 0.25],
        [b.x + hx + spread + kx * 6, 1, b.z + hz + kz * 6 + spread * 0.25],
        [b.x + hx + b.h * kx + drift, 1, b.z + hz + b.h * kz + spread],
        [b.x - hx + b.h * kx + drift, 1, b.z + hz + b.h * kz + spread]
      ]);
      fillPoly(pts, "rgba(0,0,0," + (0.092 + i * 0.045) + ")", null);
    }

    var c = project([b.x, 0.5, b.z]);
    if (!c) return;
    var r = Math.max(28, 5400 / c.z);
    ellipseGlow(c.x, c.y, r, r * 0.38,
      "rgba(0,0,0,0.58)", "rgba(0,0,0,0.24)", "rgba(0,0,0,0)");
  }

  function drawBox(b) {
    var f = faces(b);
    var base = COLORS[b.type] || COLORS.it;
    var isSel = b.id && selected === b.id;
    var dim = b.id ? (isSel ? 1 : 0.55) : 0.72;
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
        top: Math.min(pts[0].y, pts[1].y, pts[2].y, pts[3].y),
        bottom: Math.max(pts[0].y, pts[1].y, pts[2].y, pts[3].y)
      });
    });

    list.sort(function (p, q) { return q.depth - p.depth; });

    list.forEach(function (fc) {
      var k = shade(fc.n) * dim;
      var g;
      if (fc.n[1] > 0.5) {
        g = ctx.createLinearGradient(0, fc.top, 0, fc.bottom);
        g.addColorStop(0, rgb(base, k * 1.12, 1));
        g.addColorStop(1, rgb(base, k * 0.80, 1));
      } else {
        g = ctx.createLinearGradient(0, fc.top, 0, fc.bottom);
        g.addColorStop(0, rgb(base, k * 1.18, 1));
        g.addColorStop(0.55, rgb(base, k, 1));
        g.addColorStop(1, rgb(base, k * 0.56, 1));
      }
      fillPoly(fc.pts, g, null);
      ctx.strokeStyle = "rgba(206,220,238," + (dim < 0.6 ? 0.09 : isSel ? 0.30 : 0.16) + ")";
      ctx.lineWidth = 1;
      ctx.stroke();
    });

    // plinthe au pied : l'objet touche le sol
    var tail = quad([
      [b.x - b.w / 2 - 3, 0, b.z + b.d / 2 + 0.4],
      [b.x + b.w / 2 + 3, 0, b.z + b.d / 2 + 0.4],
      [b.x + b.w / 2 + 3, 9, b.z + b.d / 2 + 0.4],
      [b.x - b.w / 2 - 3, 9, b.z + b.d / 2 + 0.4]
    ]);
    fillPoly(tail, "rgba(6,7,9," + (0.82 * dim) + ")", null);

    if (b.type === "it") drawRackFront(b, f, dim);
    if (b.type === "bat") drawBatteryFront(b, f, dim);
    if (b.type === "gen") drawGenFront(b, f, dim);
    if (b.type === "crac") drawCracFront(b, f, dim);
    if (b.type === "ups") drawUpsFront(b, f, dim);
  }

  function faceVisible(face) {
    var c = [
      (face.pts[0][0] + face.pts[2][0]) / 2,
      (face.pts[0][1] + face.pts[2][1]) / 2,
      (face.pts[0][2] + face.pts[2][2]) / 2
    ];
    return face.n[0] * (B.px - c[0]) + face.n[1] * (B.py - c[1]) + face.n[2] * (B.pz - c[2]) > 0;
  }

  function drawScreen(x0, x1, y, z, dim, wide) {
    var w = Math.min(wide || 28, (x1 - x0) * 0.52);
    var sx0 = x0 + 7, sx1 = sx0 + w;
    var q = quad([[sx0, y, z], [sx1, y, z], [sx1, y + 9, z], [sx0, y + 9, z]]);
    if (!q) return;
    fillPoly(q, "rgba(4,8,11," + (0.88 * dim) + ")",
      "rgba(130,198,224," + (0.36 * dim) + ")", 1);
    for (var i = 0; i < 4; i++) {
      var bx = sx0 + 2 + i * ((w - 4) / 4);
      var bh = 2.5 + ((i * 7) % 4);
      line3([bx, y + 7, z + 0.2], [bx, y + 7 - bh, z + 0.2],
        "rgba(110,210,230," + (0.48 * dim) + ")", 1);
    }
  }

  function drawRackFront(b, f, dim) {
    if (!faceVisible(f.front)) return;
    var z = b.z + b.d / 2;
    var x0 = b.x - b.w / 2, x1 = b.x + b.w / 2;

    var door = quad([[x0 + 5, 8, z + 0.6], [x1 - 5, 8, z + 0.6],
      [x1 - 5, b.h - 8, z + 0.6], [x0 + 5, b.h - 8, z + 0.6]]);
    fillPoly(door, "rgba(0,0,0," + (0.30 * dim) + ")",
      "rgba(200,215,235," + (0.12 * dim) + ")", 1);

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

    drawScreen(x0, x1, b.h - 32, z + 1.1, dim, 24);

    var h1 = project([x1 - 9, 70, z + 1.2]);
    var h2 = project([x1 - 9, 104, z + 1.2]);
    if (h1 && h2) {
      ctx.strokeStyle = "rgba(215,228,244," + (0.34 * dim) + ")";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(h1.x, h1.y); ctx.lineTo(h2.x, h2.y); ctx.stroke();
    }

    var l1 = project([x0 + 6, b.h - 12, z + 1]);
    var l2 = project([x1 - 6, b.h - 12, z + 1]);
    if (l1 && l2) {
      ctx.strokeStyle = "rgba(150,220,255," + (0.55 * dim) + ")";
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
      line3([x0 + 8, y - 2, z + 0.8], [x1 - 8, y - 2, z + 0.8],
        "rgba(200,170,110," + (0.16 * dim) + ")", 1);
    }
    drawScreen(x0, x1, b.h - 26, z + 1, dim, 22);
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
    drawScreen(x0 + 8, x1 - 40, b.h - 30, z + 1, dim, 24);
    line3([x0 + 10, 18, z + 1], [x1 - 10, 18, z + 1],
      "rgba(190,160,96," + (0.22 * dim) + ")", 2);
  }

  function drawCracFront(b, f, dim) {
    if (!faceVisible(f.front)) return;
    var z = b.z + b.d / 2;
    var x0 = b.x - b.w / 2, x1 = b.x + b.w / 2;
    for (var i = 0; i < 9; i++) {
      var y = 14 + i * ((b.h * 0.46) / 9);
      line3([x0 + 8, y, z + 0.7], [x1 - 8, y, z + 0.7],
        "rgba(0,0,0," + (0.44 * dim) + ")", 1.5);
    }
    // ventilateur
    var c = project([b.x, b.h * 0.76, z + 1]);
    if (c) {
      var r = Math.max(4, 980 / c.z);
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.scale(1, 0.55);
      ctx.strokeStyle = "rgba(169,200,220," + (0.28 * dim) + ")";
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
      for (var k = 0; k < 3; k++) {
        var ang = clock * 0.8 + (k * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(ang) * r * 0.82, Math.sin(ang) * r * 0.82);
        ctx.stroke();
      }
      ctx.restore();
    }
    drawScreen(x0, x1, b.h - 28, z + 1, dim, 20);
    leds(b, z, x0, x1, dim, 2);
  }

  function drawUpsFront(b, f, dim) {
    if (!faceVisible(f.front)) return;
    var z = b.z + b.d / 2;
    var x0 = b.x - b.w / 2, x1 = b.x + b.w / 2;
    for (var i = 0; i < 6; i++) {
      var y = 14 + i * 7;
      line3([x0 + 8, y, z + 0.7], [x1 - 8, y, z + 0.7],
        "rgba(0,0,0," + (0.40 * dim) + ")", 1);
    }
    drawScreen(x0, x1, b.h - 36, z + 1, dim, 26);
    leds(b, z, x0, x1, dim, 3);
  }

  function leds(b, z, x0, x1, dim, count) {
    for (var j = 0; j < count; j++) {
      var y = b.h * (0.12 + j * (0.70 / count));
      var x = x0 + 12 + (j % 2) * 9;
      var p = project([x, y, z + 1.4]);
      if (!p) continue;
      var blink = 0.52 + 0.48 * Math.sin(clock * 1.7 + j * 2.1 + b.x * 0.01);
      var col = (j === 1) ? "236,170,80" : "104,214,168";
      var r = Math.max(1.0, 210 / p.z);
      var g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 5);
      g.addColorStop(0, "rgba(" + col + "," + (0.82 * blink * dim) + ")");
      g.addColorStop(1, "rgba(" + col + ",0)");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(p.x, p.y, r * 5, 0, Math.PI * 2); ctx.fill();
    }
  }

  /* --- sélection --------------------------------------------------------- */

  function boxById(id) {
    for (var i = 0; i < BOXES.length; i++) if (BOXES[i].id === id) return BOXES[i];
    return null;
  }

  function drawSelectedOutline(b) {
    var pulse = reduceMotion.matches ? 0.62 : 0.55 + 0.45 * Math.sin(clock * 2.1);
    var z = b.z + b.d / 2 + 1.2;
    var x0 = b.x - b.w / 2, x1 = b.x + b.w / 2;
    var bl = project([x0, 2, z]), br = project([x1, 2, z]);
    var tr = project([x1, b.h, z]), tl = project([x0, b.h, z]);

    if (bl && br && tr && tl) {
      // voile de lumière sur la face avant
      var wash = quad([[x0, 0, z], [x1, 0, z], [x1, b.h, z], [x0, b.h, z]]);
      fillPoly(wash, "rgba(" + ACCENT + "," + (0.020 + 0.026 * pulse) + ")", null);

      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.beginPath();
      ctx.moveTo(bl.x, bl.y); ctx.lineTo(br.x, br.y);
      ctx.lineTo(tr.x, tr.y); ctx.lineTo(tl.x, tl.y);
      ctx.closePath();
      ctx.strokeStyle = "rgba(" + ACCENT + "," + (0.16 + 0.16 * pulse) + ")";
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.strokeStyle = "rgba(214,232,248," + (0.55 + 0.28 * pulse) + ")";
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();

      // équerres de visée
      var corners = [[bl, 1, -1], [br, -1, -1], [tr, -1, 1], [tl, 1, 1]];
      ctx.strokeStyle = "rgba(214,232,248," + (0.6 + 0.25 * pulse) + ")";
      ctx.lineWidth = 1.2;
      corners.forEach(function (c) {
        var p = c[0], sx = c[1], sy = c[2];
        ctx.beginPath();
        ctx.moveTo(p.x + sx * 10, p.y);
        ctx.lineTo(p.x, p.y);
        ctx.lineTo(p.x, p.y + sy * 10);
        ctx.stroke();
      });

      // balayage vertical
      var scanY = reduceMotion.matches ? b.h * 0.52 : 6 + ((clock * 34) % (b.h - 10));
      var s1 = project([x0, scanY, z + 0.5]), s2 = project([x1, scanY, z + 0.5]);
      if (s1 && s2) {
        var sg = ctx.createLinearGradient(s1.x, s1.y, s2.x, s2.y);
        sg.addColorStop(0, "rgba(" + ACCENT + ",0)");
        sg.addColorStop(0.5, "rgba(214,232,248,0.48)");
        sg.addColorStop(1, "rgba(" + ACCENT + ",0)");
        ctx.strokeStyle = sg;
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(s1.x, s1.y); ctx.lineTo(s2.x, s2.y); ctx.stroke();
      }
    }

    // halo au pied
    var c = project([b.x, 0.4, b.z]);
    if (c) {
      var r = Math.max(18, 2700 / c.z);
      var mid = "rgba(" + ACCENT + "," + (0.045 + 0.04 * pulse) + ")";
      ellipseGlow(c.x, c.y, r * 2.2, r * 0.62,
        "rgba(" + ACCENT + "," + (0.08 + 0.06 * pulse) + ")", mid, "rgba(" + ACCENT + ",0)");
    }
  }

  /* --- lumière volumétrique et poussière --------------------------------- */

  function drawShafts() {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    LIGHTS.forEach(function (l, idx) {
      var yTop = ROOM.wallH - 8;
      var topZ0 = l.z - l.d / 2, topZ1 = l.z + l.d / 2;
      var botZ0 = l.z - l.d * 1.08, botZ1 = l.z + l.d * 1.08;
      var planes = [
        [[l.x - l.w / 2, yTop, topZ0], [l.x - l.w / 2, yTop, topZ1],
         [l.x - l.w * 0.92, 0, botZ1], [l.x - l.w * 0.92, 0, botZ0]],
        [[l.x + l.w / 2, yTop, topZ0], [l.x + l.w / 2, yTop, topZ1],
         [l.x + l.w * 0.92, 0, botZ1], [l.x + l.w * 0.92, 0, botZ0]]
      ];
      var a = 0.040 + 0.010 * Math.sin(clock * 0.55 + idx * 1.7);
      planes.forEach(function (plane) {
        var pts = quad(plane);
        if (!pts) return;
        var top = Math.min(pts[0].y, pts[1].y), bottom = Math.max(pts[2].y, pts[3].y);
        var g = ctx.createLinearGradient(0, top, 0, bottom);
        g.addColorStop(0, "rgba(190,216,240," + (a * 1.7) + ")");
        g.addColorStop(0.65, "rgba(190,216,240," + a + ")");
        g.addColorStop(1, "rgba(190,216,240,0)");
        fillPoly(pts, g, null);
      });
    });
    ctx.restore();
  }

  function drawDust() {
    if (!active) return;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (var i = 0; i < MOTES.length; i++) {
      var m = MOTES[i];
      var l = LIGHTS[m.light];
      var y = 14 + ((m.y + Math.sin(clock * m.speed + m.phase) * 16) % 228 + 228) % 228;
      var p = project([l.x + m.ox, y, l.z + m.oz]);
      if (!p) continue;
      var a = 0.10 + 0.10 * (0.5 + 0.5 * Math.sin(clock * 0.9 + m.phase));
      var r = Math.max(0.55, (m.size * 190) / p.z);
      ctx.fillStyle = "rgba(210,228,248," + a.toFixed(3) + ")";
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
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
      ctx.setTransform(V.dpr * a, V.dpr * b2, V.dpr * c, V.dpr * d,
        V.dpr * o.x, V.dpr * o.y);
      ctx.font = "600 13px 'JBM', monospace";
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(190,210,228,0.62)";
      ctx.fillText(l.t, 0, 0);
      ctx.restore();

      line3([l.x - 18, 1, l.z], [l.x + 18, 1, l.z], "rgba(169,200,220,0.24)", 1);
    });
  }

  function drawVignette() {
    floorGradient();
    ctx.fillStyle = cache.vignette;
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
      // dérive lente + respiration, très discrètes, sous le parallaxe pointeur
      var driftYaw = Math.sin(clock * 0.16) * 0.011;
      var driftPitch = Math.cos(clock * 0.13) * 0.006;
      var breathe = Math.sin(clock * 0.21) * 0.004;
      view.yaw = ease(view.yaw, desired.yaw + pointer.x * 0.045 + driftYaw, k);
      view.pitch = ease(view.pitch, desired.pitch - pointer.y * 0.028 + driftPitch, k);
      view.dist = ease(view.dist, desired.dist * (1 + breathe), k);
      view.tx = ease(view.tx, desired.tx, k);
      view.ty = ease(view.ty, desired.ty, k);
      view.tz = ease(view.tz, desired.tz, k);
    } else {
      view = Object.assign({}, desired);
    }

    B = basis();
    drawBackWall();
    drawCeiling();
    drawFloor();
    drawSideWalls();
    drawCeilingStructure();
    drawCeilingLights();

    var all = BOXES.concat(PROPS);
    var order = all.slice().sort(function (p, q) {
      var pp = project([p.x, p.h / 2, p.z]);
      var qq = project([q.x, q.h / 2, q.z]);
      return (qq ? qq.z : 0) - (pp ? pp.z : 0);
    });
    order.forEach(drawReflection);
    order.forEach(drawContactShadow);
    order.forEach(drawBox);

    var sel = boxById(selected);
    if (sel) drawSelectedOutline(sel);

    drawShafts();
    drawDust();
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
  var hudName = document.getElementById("sceneHudName");
  var hudMeta = document.getElementById("sceneHudMeta");
  var HUD = {
    elec: ["BAIE A", "risque électrique"],
    fire: ["BATTERIES", "risque incendie"],
    lone: ["BAIE B", "travail isolé"]
  };

  function selectRisk(key) {
    var d = RISKS[key];
    if (!d) return;
    selected = d.box;
    desired = Object.assign({}, VIEWS[key] || VIEWS.base);
    if (reduceMotion.matches) view = Object.assign({}, desired);

    if (hudName && hudMeta && HUD[key]) {
      hudName.textContent = HUD[key][0];
      hudMeta.textContent = HUD[key][1];
    }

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

      if (reduceMotion.matches) {
        gasPct.textContent = g.pct + " %";
      } else {
        var start = performance.now();
        var step = function (t) {
          var k = Math.min(1, (t - start) / 900);
          gasPct.textContent = Math.round(g.pct * (1 - Math.pow(1 - k, 3))) + " %";
          if (k < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }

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

  // Sous 900 px le deck défile : la scène s'allume quand l'écran 03 est visible.
  var sceneSlide = slides[2];
  var sceneObserver = null;

  function syncMobileScene() {
    if (stacked.matches) {
      if (!sceneObserver && sceneSlide) {
        if ("IntersectionObserver" in window) {
          sceneObserver = new IntersectionObserver(function (entries) {
            if (!stacked.matches) return;
            entries.forEach(function (entry) {
              if (entry.isIntersecting) startScene();
              else stopScene();
            });
          }, { threshold: 0.3 });
          sceneObserver.observe(sceneSlide);
        } else {
          startScene();
        }
      }
    } else {
      if (sceneObserver) {
        sceneObserver.disconnect();
        sceneObserver = null;
      }
      if (current === 2) startScene();
      else stopScene();
    }
  }

  if (stacked.addEventListener) stacked.addEventListener("change", syncMobileScene);
  else if (stacked.addListener) stacked.addListener(syncMobileScene);
  syncMobileScene();

  slides.forEach(function (s, i) { s.setAttribute("data-active", String(i === 0)); });
  paintChrome(0);
  window.addEventListener("beforeunload", stopScene);
})();
