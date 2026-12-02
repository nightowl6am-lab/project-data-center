/* =============================================================================
   Salle 03:12 — logique de la présentation
   Aucune dépendance, aucune requête réseau, aucune donnée sortante.
   ============================================================================= */

(function () {
  "use strict";

  /* ------------------------------------------------------------ 1. navigation */

  const slides = Array.from(document.querySelectorAll(".slide"));
  const railButtons = Array.from(document.querySelectorAll(".rail button"));
  const bar = document.getElementById("bar");
  const count = document.getElementById("count");
  let current = 0;

  function pad(n) { return String(n).padStart(2, "0"); }

  function go(index, opts) {
    current = Math.max(0, Math.min(slides.length - 1, index));
    slides.forEach((s, i) => s.setAttribute("data-active", String(i === current)));
    railButtons.forEach((b, i) => b.setAttribute("aria-current", String(i === current)));
    count.textContent = pad(current + 1) + " / " + pad(slides.length);
    bar.style.width = ((current + 1) / slides.length) * 100 + "%";

    if (stacked.matches && slides[current]) {
      slides[current].scrollIntoView({
        behavior: (opts && opts.instant) ? "auto" : "smooth",
        block: "start"
      });
    }
  }

  railButtons.forEach((b, i) => b.addEventListener("click", () => go(i)));
  document.getElementById("prev").addEventListener("click", () => go(current - 1));
  document.getElementById("next").addEventListener("click", () => go(current + 1));

  window.addEventListener("keydown", (e) => {
    if (e.target.matches("input, textarea, select")) return;
    if (e.key === "ArrowRight" || e.key === "PageDown" || e.key === " ") {
      e.preventDefault(); go(current + 1);
    } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
      e.preventDefault(); go(current - 1);
    } else if (e.key === "Home") {
      e.preventDefault(); go(0);
    } else if (e.key === "End") {
      e.preventDefault(); go(slides.length - 1);
    }
  });

  // sur petit écran les sections sont empilées : on suit le défilement.
  // Le guetteur n'existe QUE dans ce mode — sinon il écrasait la navigation
  // au chargement et la présentation s'ouvrait sur la dernière section.
  const stacked = window.matchMedia("(max-width: 900px)");
  let io = null;

  function syncStacked() {
    if (stacked.matches) {
      if (!io) {
        io = new IntersectionObserver((entries) => {
          if (!stacked.matches) return;
          let best = null;
          entries.forEach((en) => {
            if (en.isIntersecting && (!best || en.intersectionRatio > best.intersectionRatio)) {
              best = en;
            }
          });
          if (best) {
            const i = slides.indexOf(best.target);
            if (i > -1 && i !== current) {
              current = i;
              railButtons.forEach((b, k) => b.setAttribute("aria-current", String(k === i)));
              count.textContent = pad(current + 1) + " / " + pad(slides.length);
              bar.style.width = ((current + 1) / slides.length) * 100 + "%";
            }
          }
        }, { threshold: [0.55] });
        slides.forEach((s) => io.observe(s));
      }
    } else if (io) {
      io.disconnect();
      io = null;
      go(current, { instant: true });
    }
  }

  if (stacked.addEventListener) stacked.addEventListener("change", syncStacked);
  syncStacked();

  go(0, { instant: true });

  /* --------------------------------------------------------- 2. scène 3D */

  const stage = document.getElementById("stage");
  const scene = document.getElementById("scene");

  // Construction d'un pavé à partir de son centre, en centimètres virtuels.
  function makeBox(w, h, d, x, y, z, cls) {
    const box = document.createElement("div");
    box.className = "box" + (cls ? " " + cls : "");
    box.style.width = "0px";
    box.style.height = "0px";
    box.style.transform = `translate3d(${x}px, ${y}px, ${z}px)`;

    const faces = [
      { cls: "front",  fw: w, fh: h, tf: `translateZ(${d / 2}px)` },
      { cls: "back",   fw: w, fh: h, tf: `translateZ(${-d / 2}px) rotateY(180deg)` },
      { cls: "right",  fw: d, fh: h, tf: `rotateY(90deg) translateZ(${w / 2}px)` },
      { cls: "left",   fw: d, fh: h, tf: `rotateY(-90deg) translateZ(${w / 2}px)` },
      { cls: "top",    fw: w, fh: d, tf: `rotateX(90deg) translateZ(${h / 2}px)` }
    ];

    faces.forEach((f) => {
      const el = document.createElement("div");
      el.className = "face " + f.cls;
      el.style.width = f.fw + "px";
      el.style.height = f.fh + "px";
      el.style.marginLeft = (-f.fw / 2) + "px";
      el.style.marginTop = (-f.fh / 2) + "px";
      el.style.transform = f.tf;
      box.appendChild(el);
    });

    stage.appendChild(box);
    return box;
  }

  // Repère invisible : sert à projeter une position 3D en coordonnées écran.
  const anchors = [];
  function anchor(name, x, y, z) {
    const a = document.createElement("div");
    a.style.position = "absolute";
    a.style.width = "1px";
    a.style.height = "1px";
    a.style.transform = `translate3d(${x}px, ${y}px, ${z}px)`;
    stage.appendChild(a);
    anchors.push({ name: name, el: a });
  }

  // Sol
  const floor = document.createElement("div");
  floor.className = "floor";
  floor.style.width = "460px";
  floor.style.height = "330px";
  floor.style.marginLeft = "-230px";
  floor.style.marginTop = "-165px";
  floor.style.transform = "rotateX(90deg) translateZ(-120px)";
  stage.appendChild(floor);

  // Trois baies : deux informatiques, une batteries, plus le groupe de secours
  makeBox(56, 150, 62, -115, 0, 0, "box--it");
  makeBox(56, 150, 62, -30, 0, 0, "box--it");
  makeBox(56, 120, 62, 60, 15, 0, "box--bat");
  makeBox(34, 96, 34, 140, 27, -10, "box--gen");

  anchor("elec", -30, 40, 62);
  anchor("fire", 60, -20, 62);
  anchor("lone", -115, -40, 62);

  // étiquettes posées au sol, devant chaque équipement
  const LABELS = [
    { text: "BAIE A", x: -115, y: 95, z: 40 },
    { text: "BAIE B", x: -30, y: 95, z: 40 },
    { text: "BATTERIES", x: 60, y: 88, z: 40 },
    { text: "GROUPE", x: 140, y: 95, z: 0 }
  ];
  LABELS.forEach((l) => anchor("label:" + l.text, l.x, l.y, l.z));

  /* ------------------------------------------------- 3. pastilles de risque */

  const overlay = document.createElement("div");
  overlay.style.position = "absolute";
  overlay.style.inset = "0";
  overlay.style.pointerEvents = "none";
  scene.appendChild(overlay);

  const pinEls = {};
  let pinNo = 0;

  function project(el) {
    const r = el.getBoundingClientRect();
    const sr = scene.getBoundingClientRect();
    return {
      x: r.left - sr.left + r.width / 2,
      y: r.top - sr.top + r.height / 2
    };
  }

  anchors.forEach((a) => {
    const p = project(a.el);

    if (a.name.indexOf("label:") === 0) {
      const lab = document.createElement("span");
      lab.className = "floor-label";
      lab.textContent = a.name.slice(6);
      lab.style.position = "absolute";
      lab.style.left = p.x + "px";
      lab.style.top = p.y + "px";
      lab.style.transform = "translate(-50%, -50%)";
      overlay.appendChild(lab);
      return;
    }

    pinNo += 1;
    const b = document.createElement("button");
    b.className = "pin";
    b.type = "button";
    b.textContent = String(pinNo);
    b.dataset.risk = a.name;
    b.setAttribute("aria-label", "Risque " + pinNo);
    b.style.position = "absolute";
    b.style.left = (p.x - 12) + "px";
    b.style.top = (p.y - 12) + "px";
    b.style.pointerEvents = "auto";
    overlay.appendChild(b);
    pinEls[a.name] = b;
    b.addEventListener("click", () => selectRisk(a.name));
  });

  /* ------------------------------------------------- 4. contenu des risques */

  const RISKS = {
    elec: {
      title: "Électrique — le risque permanent",
      text: "Armoires basse tension, haute tension à l'arrivée, onduleurs, batteries, groupe de secours. Ce risque n'est pas occasionnel comme sur un chantier : le bâtiment est conçu pour faire passer beaucoup de courant dans des locaux où l'on entre. Effets : électrisation, électrocution, brûlures par arc, chute consécutive.",
      ref: "Décret n° 75-503 du 28 juillet 1975 · Arrêté du 6 février 1992 (NT 87-41 à 87-50, NT 88-90)"
    },
    fire: {
      title: "Incendie — le piège du gaz",
      text: "Sources : batteries qui s'emballent, câbles surchargés, armoires, carburant du groupe. Le moyen d'extinction doit être compatible avec une présence humaine : le CO2 asphyxie, il est interdit dans un local habituellement occupé.",
      ref: "Loi n° 2009-11 du 2 mars 2009 (art. 11 à 14, moyens de lutte)"
    },
    lone: {
      title: "Travail isolé — un risque d'organisation",
      text: "Un seul technicien, personne pour donner l'alerte. Électrisé, asphyxié ou blessé par une chute : personne ne le sait avant la relève du matin. Ce n'est pas un risque de machine, donc il se corrige par l'organisation : binôme, ronde, plan de travail isolé, dispositif d'alerte.",
      ref: "Manutention des baies : arrêté du 14 février 2007"
    }
  };

  const detail = document.getElementById("riskDetail");
  const riskButtons = Array.from(document.querySelectorAll(".risk-item"));

  function selectRisk(key) {
    const d = RISKS[key];
    if (!d) return;
    detail.replaceChildren();
    const h = document.createElement("h3");
    h.textContent = d.title;
    const p = document.createElement("p");
    p.textContent = d.text;
    const r = document.createElement("span");
    r.className = "ref";
    r.textContent = d.ref;
    detail.append(h, p, r);

    riskButtons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.risk === key)));
    Object.keys(pinEls).forEach((k) => {
      pinEls[k].setAttribute("aria-pressed", String(k === key));
    });
  }

  riskButtons.forEach((b) => b.addEventListener("click", () => selectRisk(b.dataset.risk)));
  selectRisk("elec");

  window.addEventListener("resize", () => {
    // pastilles et étiquettes sont projetées une fois : on les replace au redimensionnement
    document.querySelectorAll(".pin").forEach((pin) => {
      const a = anchors.find((x) => x.name === pin.dataset.risk);
      if (!a) return;
      const p = project(a.el);
      pin.style.left = (p.x - 12) + "px";
      pin.style.top = (p.y - 12) + "px";
    });
  });

  /* --------------------------------------------------- 5. consignation */

  const ORDER = ["couper", "condamner", "etiqueter", "vat", "intervenir"];
  const NAMES = {
    couper: "Disjoncteur coupé",
    condamner: "Cadenas posé",
    etiqueter: "Étiquette posée",
    vat: "Absence de tension vérifiée",
    intervenir: "Intervention"
  };

  const stepButtons = Array.from(document.querySelectorAll("#steps .step"));
  const logEl = document.getElementById("log");
  const stepCount = document.getElementById("stepCount");
  const stateTxt = document.getElementById("stateTxt");
  const rackvis = document.getElementById("rackvis");
  const vtag = document.getElementById("vtag");
  const barsEl = document.getElementById("bars");

  let done = [];
  let locked = false;

  // barres décoratives du rack
  for (let i = 0; i < 11; i++) {
    const b = document.createElement("i");
    b.style.height = (18 + Math.round(Math.sin(i * 1.7) * 10 + 22)) + "px";
    barsEl.appendChild(b);
  }

  function log(msg, kind) {
    const li = document.createElement("li");
    if (kind) li.className = kind;
    li.textContent = msg;
    logEl.appendChild(li);
    logEl.scrollTop = logEl.scrollHeight;
  }

  function refresh() {
    stepCount.textContent = done.length + " / 5";
    stepButtons.forEach((b) => {
      const s = b.dataset.step;
      b.dataset.done = String(done.indexOf(s) > -1);
      b.disabled = done.indexOf(s) > -1;
    });
  }

  function wrongMessage(step) {
    const has = (s) => done.indexOf(s) > -1;
    if (step === "intervenir") {
      return "Intervenir avant d'avoir vérifié l'absence de tension — c'est exactement le scénario de 03:12.";
    }
    if (step === "vat" && !has("condamner")) {
      return "Vérifier la tension sans avoir condamné : quelqu'un peut refermer le disjoncteur pendant ta vérification.";
    }
    if (step === "etiqueter" && !has("condamner")) {
      return "L'étiquette prévient. Le cadenas empêche. Sans cadenas, elle ne protège personne.";
    }
    if (step === "condamner" && !has("couper")) {
      return "Condamner un disjoncteur encore fermé ne protège rien : le courant passe toujours.";
    }
    if (step === "couper" && has("couper")) {
      return "Déjà fait.";
    }
    return "Pas maintenant : une étape doit venir avant celle-ci.";
  }

  function attempt(step) {
    if (locked || done.indexOf(step) > -1) return;

    if (step !== ORDER[done.length]) {
      log(wrongMessage(step), "bad");
      const btn = stepButtons.find((b) => b.dataset.step === step);
      if (btn) {
        btn.dataset.wrong = "true";
        setTimeout(() => { btn.dataset.wrong = "false"; }, 900);
      }
      // un geste mal placé sur "intervenir" tue : on garde l'état mais on le dit
      return;
    }

    done.push(step);
    log(NAMES[step], "good");

    if (step === "couper") {
      rackvis.dataset.state = "dead";
      stateTxt.textContent = "coupé, non vérifié";
      vtag.textContent = "0 V à la source · non vérifié";
      log("Attention : coupé n'est pas hors tension. Les onduleurs et condensateurs tiennent.", "bad");
    }
    if (step === "condamner") {
      stateTxt.textContent = "condamné";
      vtag.textContent = "cadenas posé · disjoncteur bloqué";
    }
    if (step === "etiqueter") {
      stateTxt.textContent = "étiqueté";
      vtag.textContent = "étiquetté · ne pas manœuvrer";
    }
    if (step === "vat") {
      rackvis.dataset.state = "safe";
      stateTxt.textContent = "hors tension";
      vtag.textContent = "0 V vérifié · intervention autorisée";
      log("Absence de tension mesurée. À partir d'ici, la baie est sûre.", "good");
    }
    if (step === "intervenir") {
      locked = true;
      log("Procédure complète. C'est ce qui manquait à 03:12.", "good");
    }

    refresh();
  }

  stepButtons.forEach((b) => b.addEventListener("click", () => attempt(b.dataset.step)));

  document.getElementById("reset").addEventListener("click", () => {
    done = [];
    locked = false;
    logEl.replaceChildren();
    const hint = document.createElement("li");
    hint.className = "hint";
    hint.textContent = "En attente du premier geste.";
    logEl.appendChild(hint);
    rackvis.dataset.state = "hot";
    stateTxt.textContent = "sous tension";
    vtag.textContent = "230 V · sous tension";
    stepButtons.forEach((b) => { b.dataset.wrong = "false"; });
    refresh();
  });

  refresh();

  /* --------------------------------------------------------- 6. le gaz */

  // Le texte est découpé en « tête » (mise en avant) + « suite », pour être
  // inséré uniquement comme texte : aucun HTML n'est construit à partir d'une chaîne.
  const GAS = {
    co2: {
      pct: 34,
      lead: "34 % de CO2",
      rest: " dans la salle. Au-delà de 10 %, la respiration devient impossible en quelques minutes. Le technicien qui entre pendant ou juste après le déclenchement ne ressort pas. C'est pourquoi le CO2 est interdit dans un local habituellement occupé.",
      fill: "var(--danger)"
    },
    fm200: {
      pct: 7,
      lead: "7 % de FM-200.",
      rest: " Concentration d'extinction compatible avec une présence humaine : le technicien peut sortir. NOAEL 9 %. C'est le gaz des salles occupées — FM-200, Novec 1230, ou un inerte comme l'IG-541.",
      fill: "var(--safe)"
    }
  };

  const room = document.getElementById("room");
  const gasFill = document.getElementById("gasFill");
  const gasPct = document.getElementById("gasPct");
  const gasVerdict = document.getElementById("gasVerdict");
  const gasButtons = Array.from(document.querySelectorAll(".choice button"));

  gasButtons.forEach((b) => {
    b.addEventListener("click", () => {
      const key = b.dataset.gas;
      const g = GAS[key];
      room.dataset.gas = key;
      gasButtons.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      gasFill.style.width = g.pct + "%";
      gasFill.style.background = g.fill;
      gasPct.textContent = g.pct + " %";

      const strong = document.createElement("strong");
      strong.textContent = g.lead;
      gasVerdict.replaceChildren(strong, document.createTextNode(g.rest));
    });
  });

  /* ---------------------------------------------------- 7. travail isolé */

  const WINDOW_MIN = 200;            // de 03:12 à 06:32
  const DELAYS = {
    "1-0": 168,  // 2 h 48 — découverte à la relève de 06:00
    "1-1": 2,
    "2-0": 8,
    "2-1": 1
  };

  const VERDICTS = {
    "1-0": "2 h 48 sans secours. La relève de 06:00 découvre le corps. C'est le scénario du début — et c'est le réglage par défaut d'une astreinte d'une personne sans dispositif.",
    "1-1": "2 minutes. Le PTI détecte l'immobilité et alerte. Seul, mais pas sans secours.",
    "2-0": "8 minutes. Le collègue s'inquiète et monte. Un binôme fait passer le délai de 2 h 48 à 8 minutes.",
    "2-1": "1 minute. Binôme + PTI : c'est la configuration à demander."
  };

  let people = 1;
  let pti = 0;

  const evAccident = document.getElementById("evAccident");
  const evDiscover = document.getElementById("evDiscover");
  const gapBar = document.getElementById("gapBar");
  const isoVerdict = document.getElementById("isoVerdict");
  const timeline = document.getElementById("timeline");

  // graduations : 03:12 → 06:32
  const MARKS = [
    { at: 0, label: "03:12" },
    { at: 48, label: "04:00" },
    { at: 108, label: "05:00" },
    { at: 168, label: "06:00" },
    { at: 198, label: "06:30" }
  ];

  MARKS.forEach((m) => {
    const pct = Math.min(100, (m.at / WINDOW_MIN) * 100);
    const tick = document.createElement("div");
    tick.className = "tick";
    tick.style.left = pct + "%";
    const lab = document.createElement("div");
    lab.className = "tmark";
    lab.style.left = pct + "%";
    lab.textContent = m.label;
    timeline.append(tick, lab);
  });

  // étiquette du délai, posée sur la barre pointillée
  const gapLabel = document.createElement("div");
  gapLabel.className = "tmark";
  gapLabel.style.top = "calc(50% - 1.6rem)";
  gapLabel.style.background = "var(--void)";
  gapLabel.style.padding = "0 0.35rem";
  gapLabel.style.color = "var(--hazard)";
  timeline.appendChild(gapLabel);

  function humanDelay(mins) {
    if (mins < 60) return mins + (mins > 1 ? " minutes" : " minute");
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return h + " h" + (m ? " " + String(m).padStart(2, "0") : "");
  }

  function renderIso() {
    const key = people + "-" + pti;
    const mins = DELAYS[key];
    const pct = Math.min(100, (mins / WINDOW_MIN) * 100);

    evAccident.style.left = "0%";
    evDiscover.style.left = pct + "%";
    gapBar.style.left = "0%";
    gapBar.style.width = pct + "%";

    // l'étiquette se place à mi-chemin, jamais collée au bord
    gapLabel.style.left = Math.max(17, Math.min(83, pct / 2)) + "%";
    gapLabel.textContent = humanDelay(mins);

    isoVerdict.textContent = VERDICTS[key];
  }

  document.querySelectorAll("[data-people]").forEach((b) => {
    b.addEventListener("click", () => {
      people = Number(b.dataset.people);
      document.querySelectorAll("[data-people]").forEach((x) =>
        x.setAttribute("aria-pressed", String(x === b)));
      renderIso();
    });
  });

  document.querySelectorAll("[data-pti]").forEach((b) => {
    b.addEventListener("click", () => {
      pti = Number(b.dataset.pti);
      document.querySelectorAll("[data-pti]").forEach((x) =>
        x.setAttribute("aria-pressed", String(x === b)));
      renderIso();
    });
  });

  renderIso();
})();
