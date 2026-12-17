/* App shell: screens, question player, lessons, results, parent view. */
(function () {
  const MQ = window.MQ, U = MQ.U, V = MQ.V;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const S = () => MQ.state();
  const coarse = window.matchMedia && matchMedia("(pointer: coarse)").matches;
  const reduced = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const icon = V.icon;

  let route = "home";
  let quiz = null, results = null, lessonCtx = null, confirmLeave = false;

  /* ---------------- sound ---------------- */
  let actx = null;
  const tone = (freqs, type = "triangle", dur = 0.12, gap = 0.08, vol = 0.16) => {
    if (!S().sound) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      actx = actx || new AC();
      freqs.forEach((f, i) => {
        const o = actx.createOscillator(), g = actx.createGain();
        const t = actx.currentTime + i * gap;
        o.type = type; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g).connect(actx.destination);
        o.start(t); o.stop(t + dur + 0.03);
      });
    } catch (e) { /* no audio */ }
  };
  const sfx = {
    good: () => tone([660, 880]),
    combo: () => tone([660, 830, 990, 1320], "triangle", 0.12, 0.06),
    bad: () => tone([240, 200], "sine", 0.16, 0.1, 0.12),
    win: () => tone([523, 659, 784, 1047, 1319], "triangle", 0.18, 0.09),
    tap: () => tone([520], "sine", 0.05, 0, 0.05),
  };

  /* ---------------- toast & confetti ---------------- */
  let toastT;
  const toast = (html) => {
    const t = $("#toast");
    t.innerHTML = html;
    t.classList.add("show");
    clearTimeout(toastT);
    toastT = setTimeout(() => t.classList.remove("show"), 2600);
  };
  const confetti = () => {
    if (reduced) return;
    const c = $("#confetti"), ctx = c.getContext("2d");
    const W = (c.width = innerWidth), H = (c.height = innerHeight);
    const css = getComputedStyle(document.documentElement);
    const cols = ["--u1", "--u2", "--u3", "--u4", "--u5", "--u6", "--u7"].map((v) => css.getPropertyValue(v).trim() || "#4a7");
    const P = Array.from({ length: 140 }, () => ({ x: W / 2 + (Math.random() - 0.5) * W * 0.4, y: H * 0.35, vx: (Math.random() - 0.5) * 14, vy: -Math.random() * 14 - 4, r: Math.random() * 6 + 4, a: Math.random() * 6, va: (Math.random() - 0.5) * 0.3, c: U.pick(cols) }));
    let fr = 0;
    c.style.display = "block";
    const step = () => {
      ctx.clearRect(0, 0, W, H);
      P.forEach((p) => {
        p.vy += 0.38; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.a += p.va;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = p.c; ctx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); ctx.restore();
      });
      if (++fr < 120) requestAnimationFrame(step);
      else { ctx.clearRect(0, 0, W, H); c.style.display = "none"; }
    };
    step();
  };

  /* ---------------- Ask Cubo (Claude sample capability) ---------------- */
  let samplePromise = null, aiOK = !!(window.claude && typeof window.claude.use === "function");
  const getSample = () => (samplePromise = samplePromise || window.claude.use("sample").catch(() => null));
  const aiFmt = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\n{2,}/g, "</p><p>").replace(/\n/g, "<br>");
  const aiButton = (label = "Explain it another way") => (aiOK ? `<button type="button" class="btn ghost sm ai-btn" data-ai>${icon("chat")} ${label}</button><div class="ai-out" data-ai-out hidden></div>` : "");
  const runAI = async (root, buildPrompt) => {
    const out = $("[data-ai-out]", root), btn = $("[data-ai]", root);
    if (!out) return;
    out.hidden = false;
    btn.disabled = true;
    out.innerHTML = `<div class="ai-head">${V.cubo("think", 34)}<span>Cubo is thinking…</span></div><p class="ai-text"></p>`;
    const sample = await getSample();
    if (!sample) {
      aiOK = false;
      out.innerHTML = `<p class="muted">Cubo's explainer isn't available here. Read the steps above, or ask a grown-up to work through one with you.</p>`;
      return;
    }
    const txt = $(".ai-text", out);
    try {
      const res = await sample(buildPrompt(), { modelTier: "default", onText: ({ text }) => { txt.innerHTML = aiFmt(text); } });
      txt.innerHTML = aiFmt(res.text);
      $(".ai-head span", out).textContent = "Cubo says:";
      $(".ai-head", out).innerHTML = `${V.cubo("happy", 34)}<span>Cubo says:</span>`;
      btn.disabled = false;
      btn.innerHTML = `${icon("chat")} Explain it yet another way`;
    } catch (e) {
      if (e && e.code === "not_granted") { aiOK = false; out.innerHTML = `<p class="muted">Cubo's explainer was turned off for this page. A grown-up can turn it back on from the page's permissions.</p>`; return; }
      out.innerHTML = `<p class="muted">Cubo couldn't answer just now. Try again in a minute.</p>`;
      btn.disabled = false;
    }
  };
  const TUTOR = `You are Cubo, a warm, upbeat math tutor (a friendly cube) for a 9-year-old in a 4th-grade highly capable program who is learning the Illustrative Mathematics Grade 5 curriculum. Use plain words and short sentences. Use the representations IM uses (tape diagrams, area diagrams, number lines, place value charts, unit cubes, layers), described in words. Keep it under 120 words. No LaTeX, no headings, no lists longer than 4 items. You may use **bold** once or twice. Write fractions like 3/4 and mixed numbers like 2 1/3.`;

  MQ.ui = { icon, esc, toast, confetti, sfx, getSample, aiOK: () => aiOK, renderTop: () => renderTop() };

  /* ---------------- header ---------------- */
  const renderTop = () => {
    const st = S(), rk = MQ.rank();
    const streak = MQ.currentStreak();
    const sync = MQ.cloud.status === "synced" ? `<span class="chip sync" title="Progress is saved to this Claude account">${icon("check")} Saved</span>` : "";
    $("#topstats").innerHTML = `
      <span class="chip xp" title="${esc(rk.name)}">${icon("star")} <b>${U.num(st.xp)}</b> XP</span>
      <span class="chip streak ${streak ? "on" : ""}" title="Days in a row">${icon("flame")} <b>${streak}</b><span class="hide-sm"> day${streak === 1 ? "" : "s"}</span></span>
      ${sync}
      <button type="button" class="iconbtn" data-sound aria-label="${st.sound ? "Turn sound off" : "Turn sound on"}">${icon(st.sound ? "sound" : "mute")}</button>
      <button type="button" class="iconbtn" data-go="parent" aria-label="Grown-ups">${icon("parent")}<span class="hide-sm">Grown-ups</span></button>`;
  };

  /* ---------------- router ---------------- */
  const go = (r) => {
    if (route === "explain" && r !== "explain" && xr && !xr.finished && xr.dirty && !confirmLeave) {
      confirmLeave = r;
      renderQuizLeave();
      return;
    }
    if (route === "quiz" && r !== "quiz" && r !== "results" && quiz && !quiz.finished && !confirmLeave) {
      confirmLeave = r;
      renderQuizLeave();
      return;
    }
    confirmLeave = false;
    route = r;
    render();
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
  };
  MQ.go = go;
  const render = () => {
    renderTop();
    const [name, a, b] = route.split("/");
    const v = $("#view");
    v.dataset.screen = name;
    if (name === "unit") return renderUnit(a);
    if (name === "lesson") return renderLesson(a, b);
    if (name === "quiz") return renderQuiz();
    if (name === "results") return renderResults();
    if (name === "explain") return renderExplain();
    if (name === "parent") return renderParent();
    if (name === "paper") return MQ.renderPaper();
    renderHome();
  };

  /* ---------------- shared bits ---------------- */
  const meter = (p, hue, label) => `<div class="meter" style="--h:${hue}" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(p * 100)}" aria-label="${esc(label || "progress")}"><span style="width:${Math.max(0, Math.min(100, p * 100))}%"></span></div>`;
  const stars = (n, cls = "") => `<span class="stars ${cls}" aria-label="${n} of 3 stars">${[0, 1, 2].map((i) => `<span class="st ${i < n ? "on" : ""}">${icon("star")}</span>`).join("")}</span>`;
  const statusPill = (m) => {
    const L = MQ.masteryLabel(m);
    const ic = { good: "check", warn: "target", crit: "bolt", none: "" }[L.c];
    return `<span class="pill ${L.c}">${ic ? icon(ic) : ""}${L.t}</span>`;
  };

  const suggestNext = () => {
    const st = S();
    const order = st.focus ? [MQ.unitById(st.focus), ...MQ.units.filter((u) => u.id !== st.focus)] : MQ.units;
    for (const u of order) {
      const l = u.lessons.find((x) => !st.lessons[x.key]);
      if (l) return { u, label: l.title, sub: `Lesson ${u.lessons.indexOf(l) + 1} · Unit ${u.n}`, act: `lesson/${u.id}/${l.id}`, kind: "Learn" };
      const L = [1, 2, 3, 4, 5].find((x) => !((MQ.test(u.id, x) || {}).stars >= 1));
      if (L) return { u, label: `${MQ.LEVELS[L - 1].name} test`, sub: `Level ${L} · Unit ${u.n}`, act: `test:${u.id}:${L}`, kind: "Test" };
    }
    const u = MQ.units[MQ.units.length - 1];
    return { u, label: "Grand Review Boss", sub: "Keep your skills sharp", act: `test:${u.id}:5`, kind: "Test" };
  };

  /* ---------------- HOME ---------------- */
  const renderHome = () => {
    const st = S(), rk = MQ.rank();
    const pct = rk.next ? (st.xp - rk.floor) / (rk.next - rk.floor) : 1;
    const nx = suggestNext();
    const dailyDone = st.dailyLast === MQ.dayKey();
    const greet = st.name ? `Hi, ${esc(st.name)}!` : "Hi there!";
    const badges = MQ.BADGES.map((b) => `<li class="badge ${st.badges[b.id] ? "on" : ""}" title="${esc(b.desc)}">${icon(b.icon)}<span>${b.name}</span></li>`).join("");
    $("#view").innerHTML = `
      <section class="hero">
        <div class="hero-mascot">${V.cubo(st.xp > 0 ? "happy" : "star", 92)}</div>
        <div class="hero-main">
          <p class="eyebrow">Grade 5 math · Illustrative Mathematics order</p>
          <h1>${greet}</h1>
          <p class="rank">You're a <b>${rk.name}</b>${rk.next ? ` · ${U.num(rk.next - st.xp)} XP to <b>${rk.nextName}</b>` : " · top rank!"}</p>
          ${meter(pct, "var(--accent)", "XP to next rank")}
          ${st.name ? "" : `<form class="namerow" data-nameform><label for="kidname">What should Cubo call you?</label><div class="inline"><input id="kidname" class="txt" maxlength="20" autocomplete="off" placeholder="Your name"><button class="btn sm">Save</button></div></form>`}
        </div>
      </section>

      <section class="today">
        <button type="button" class="tcard next" style="--h:${nx.u.hue}" data-act="${nx.act}">
          <span class="tlabel">${icon("play")} Up next · ${nx.kind}</span>
          <span class="ttitle">${esc(nx.label)}</span>
          <span class="tsub">${esc(nx.sub)} · ${esc(nx.u.short)}</span>
        </button>
        <button type="button" class="tcard daily" data-act="daily">
          <span class="tlabel">${icon("bolt")} Daily warm-up ${dailyDone ? `<span class="pill good">${icon("check")}Done today</span>` : ""}</span>
          <span class="ttitle">5 mixed questions</span>
          <span class="tsub">Mostly from skills that need practice. Done ${st.dailyCount} time${st.dailyCount === 1 ? "" : "s"}.</span>
        </button>
        <button type="button" class="tcard explain" data-act="explain:home">
          <span class="tlabel">${icon("chat")} Explain it ${st.explain && st.explain.n ? `<span class="pill good">${st.explain.n} done</span>` : `<span class="pill inclass">New</span>`}</span>
          <span class="ttitle">Show your thinking</span>
          <span class="tsub">3 problems. Type the answer, draw a model and explain it in words${st.focus ? ` · Unit ${MQ.unitById(st.focus).n}` : ""}.</span>
        </button>
        <button type="button" class="tcard paper" data-go="paper">
          <span class="tlabel">${icon("long")} Paper practice ${st.paper && st.paper.n ? `<span class="pill good">${st.paper.n} done</span>` : `<span class="pill inclass">New</span>`}</span>
          <span class="ttitle">3-digit × 2-digit</span>
          <span class="tsub">Work it with your finger, carries and all, like in your notebook. Cubo checks your paper.</span>
        </button>
      </section>

      <section>
        <div class="sec-head"><h2>Your units</h2>
          <label class="focus-sel" for="focusunit">In class we're on
            <select id="focusunit" data-focus><option value="">—</option>${MQ.units.map((u) => `<option value="${u.id}" ${st.focus === u.id ? "selected" : ""}>Unit ${u.n}</option>`).join("")}</select>
          </label>
        </div>
        <div class="units">
          ${MQ.units.map((u) => {
            const p = MQ.unitProgress(u);
            return `<button type="button" class="ucard ${st.focus === u.id ? "focus" : ""}" style="--h:${u.hue}" data-go="unit/${u.id}">
              <span class="uc-top"><span class="uc-icon">${icon(u.icon)}</span><span class="uc-n">Unit ${u.n}</span>${st.focus === u.id ? `<span class="pill inclass">In class now</span>` : ""}</span>
              <span class="uc-title">${esc(u.short)}</span>
              <span class="uc-blurb">${esc(u.blurb)}</span>
              ${meter(p, u.hue, `Unit ${u.n} progress`)}
              <span class="uc-stats"><span>${MQ.lessonsDone(u)}/${u.lessons.length} lessons</span><span>${icon("star")} ${MQ.unitStars(u.id)}/15</span></span>
            </button>`;
          }).join("")}
        </div>
      </section>

      <section>
        <div class="sec-head"><h2>Trophy shelf</h2><span class="muted">${Object.keys(st.badges).length} of ${MQ.BADGES.length} earned</span></div>
        <ul class="badges">${badges}</ul>
      </section>`;
  };

  /* ---------------- UNIT ---------------- */
  const renderUnit = (uid) => {
    const u = MQ.unitById(uid);
    if (!u) return go("home");
    const st = S();
    const lessons = u.lessons.map((l, i) => {
      const done = !!st.lessons[l.key];
      return `<li class="lrow ${done ? "done" : ""}"><span class="lnum">${done ? icon("check") : i + 1}</span>
        <span class="ltxt"><b>${esc(l.title)}</b><span class="muted">${l.slides.length} steps · ${l.slides.filter((s) => s.t === "check").length} quick checks</span></span>
        <button type="button" class="btn sm ${done ? "ghost" : ""}" data-go="lesson/${u.id}/${l.id}">${done ? "Review" : "Start"}</button></li>`;
    }).join("");
    const ladder = MQ.LEVELS.map((lv) => {
      const t = MQ.test(u.id, lv.L), open = MQ.levelUnlocked(u.id, lv.L);
      return `<li class="rung ${open ? "" : "locked"} ${t && t.stars ? "passed" : ""} ${lv.L === 5 ? "boss" : ""}">
        <span class="rnum">${lv.L}</span>
        <span class="rtxt"><b>${lv.name}</b><span class="muted">${lv.n} questions · ${lv.desc}</span>${t ? `<span class="muted small">Best ${Math.round(t.best * 100)}% · ${t.tries} tr${t.tries === 1 ? "y" : "ies"}</span>` : ""}</span>
        ${stars(t ? t.stars : 0)}
        ${open ? `<button type="button" class="btn sm ${t && t.stars === 3 ? "ghost" : ""}" data-act="test:${u.id}:${lv.L}">${t ? "Retry" : "Start"}</button>` : `<span class="lockmsg">${icon("lock")}<span>Pass level ${lv.L - 1}</span></span>`}
      </li>`;
    }).join("");
    const gymSkills = u.review ? u.skills : u.skills;
    const gym = gymSkills.map((s) => {
      const m = MQ.mastery(s.key), rec = st.skills[s.key];
      return `<li class="grow"><span class="gname">${esc(s.name)}<span class="muted small">${rec ? `${rec.c}/${rec.a} right first try` : "No practice yet"}</span></span><span class="pill stage s${MQ.stage(s.key)}" title="${esc(MQ.STAGES[MQ.stage(s.key)].tip)}">${MQ.STAGES[MQ.stage(s.key)].name}</span>${statusPill(m)}<button type="button" class="btn sm ghost" data-act="practice:${s.key}">Practice</button></li>`;
    }).join("");
    $("#view").innerHTML = `
      <section class="uband" style="--h:${u.hue}">
        <button type="button" class="back" data-go="home">${icon("back")} All units</button>
        <div class="uband-row">
          <span class="uband-icon">${icon(u.icon)}</span>
          <div><p class="eyebrow">Unit ${u.n}</p><h1>${esc(u.title)}</h1></div>
        </div>
        <p class="bigidea"><span class="bi-label">${icon("bulb")} Big idea</span> ${u.bigIdea}</p>
        ${u.review ? `<p class="muted">Tests in this unit mix questions from all 8 units.</p>` : ""}
      </section>
      <div class="ucols">
        <section class="panel"><h2>${icon("book")} Learn</h2><ol class="lessons">${lessons}</ol></section>
        <section class="panel"><h2>${icon("trophy")} Test ladder</h2><p class="muted small">Score 80% to unlock the next level. 90% earns 2 stars and 100% earns 3. Questions are new every time.</p><ol class="ladder">${ladder}</ol></section>
      </div>
      ${explainPanel(u)}
      ${u.id === "u4" ? `<section class="panel xpanel" style="--h:${u.hue}"><div class="sec-head"><h2>${icon("long")} Paper practice</h2><button type="button" class="btn sm primary" data-go="paper">Start</button></div><p class="muted small">3-digit × 2-digit multiplication worked by hand on the screen with the standard algorithm: carries, both rows and the sum. Cubo reads the paper and points to the exact step that slipped.</p></section>` : ""}
      <section class="panel"><h2>${icon("target")} Skill gym</h2><p class="muted small">6 questions on one skill. They get harder when you're right and easier when you're stuck. Every skill starts at <b>Draw it</b>. Strong explanations move it to <b>Sketch it</b>, then <b>See it</b>, where you just picture the model in your head.</p><ul class="gym">${gym}</ul></section>`;
  };

  /* ---------------- QUESTION PLAYER ----------------
     Every question: 1) type the answer  2) picture it (draw / sketch / see)  3) explain in words.
     The answer is checked on the page; the explanation by Claude (or a self-check where Claude isn't available).
     opts: { onResult(res) -> xp, onNext(), nextLabel, compact } ; res: { firstTry, solved, given, expl } */
  const SYMBOLS = ["×", "÷", "/", "(", ")", "+", "−"], COMPARE = [">", "<", "="];
  const mountQuestion = (el, q, opts) => {
    const skill = MQ.skills[q.skill], pic = MQ.pictureOf(q.skill);
    const stage = MQ.stage(q.skill), ST = MQ.STAGES[stage];
    const isNum = q.kind === "num";
    const keys = q.kind === "expr" ? SYMBOLS : q.kind === "word" && /^(&gt;|&lt;|=)$/.test(q.answer) ? COMPARE : [];
    let answerTries = 0, explTries = 0, firstGiven = "", done = false, best = -1, drawNudged = false, pad = null, padOpen = stage < 3;
    const placeholder = q.kind === "pt" ? "(x, y)" : q.kind === "expr" ? "an expression, like (2 + 3) × 4" : q.kind === "word" ? "type your answer" : "your answer";
    const explainLabel = stage === 3 ? "What picture do you see, and how does it give the answer?" : "Explain in words";
    const explainHelp = stage === 3 ? `One or two sentences. Name the picture in your head (like "${pic.see.split(/[,:;(]/)[0].trim()}") and say how it gives the answer.` : stage === 2 ? "Explain your steps, and what your numbers mean." : "Explain every step, like you're teaching a friend.";
    el.innerHTML = `
      <article class="qcard wcard stage${stage}" style="--h:${skill.unit.hue}">
        <div class="qmeta">${opts.compact ? "" : `<span class="tag">${esc(skill.name)}</span><span class="tag lvl">Level ${q.d}</span>`}<span class="pill stage s${stage}" title="${esc(ST.tip)}">${icon(stage === 3 ? "bulb" : "chat")} ${ST.name}</span></div>
        <div class="qprompt">${q.prompt}</div>
        ${q.visual ? `<div class="qvis">${q.visual}</div>` : ""}
        <section class="xstep">
          <h3><span class="xnum">1</span><label for="qin">Your answer</label></h3>
          <div class="inrow">${q.prefix ? `<span class="affix">${q.prefix}</span>` : ""}<input id="qin" class="txt ans" autocomplete="off" spellcheck="false" autocapitalize="off" placeholder="${placeholder}" aria-label="Your answer">${q.suffix ? `<span class="affix">${esc(q.suffix)}</span>` : ""}<span class="preview" aria-hidden="true"></span></div>
          ${keys.length ? `<div class="symbar" aria-label="Math symbols">${keys.map((k) => `<button type="button" class="sym" data-sym="${k}">${k}</button>`).join("")}</div>` : ""}
          ${isNum ? `<p class="muted small inhelp">Fractions: 3/4 · Mixed numbers: 2 1/3 · Decimals: 0.25</p>` : ""}
        </section>
        <section class="xstep">
          <h3><span class="xnum">2</span>${stage === 1 ? "Draw it" : stage === 2 ? "Sketch it" : "See it"} ${stage === 1 ? `<span class="pill warn">Drawing needed</span>` : `<span class="muted small">(${stage === 2 ? "drawing helps" : "picture it in your head"})</span>`}</h3>
          <p class="muted small">${icon("bulb")} ${stage === 3 ? `Close your eyes for a second and picture it. Strong mathematicians see <b>${esc(pic.see)}</b>.` : esc(pic.draw) + " Use <b>Label</b> to write on your drawing."}</p>
          ${stage === 3 ? `<button type="button" class="btn sm ghost" data-openpad>Open the drawing pad anyway</button>` : ""}
          <div class="xsketch" ${padOpen ? "" : "hidden"}></div>
        </section>
        <section class="xstep">
          <h3><span class="xnum">3</span><label for="qtext">${explainLabel}</label></h3>
          ${stage < 3 ? `<div class="starters" aria-label="Sentence starters">${STARTERS.map((s) => `<button type="button" class="starter" data-starter="${esc(s)}">${esc(s)}</button>`).join("")}</div>` : `<div class="starters"><button type="button" class="starter" data-starter="I picture …">I picture …</button><button type="button" class="starter" data-starter="It shows …">It shows …</button></div>`}
          <textarea id="qtext" class="txt xtext" rows="${stage === 3 ? 2 : 4}" maxlength="1500" placeholder="${esc(explainHelp)}"></textarea>
          <p class="muted small xcount">${esc(explainHelp)}</p>
        </section>
        <div class="qfb" aria-live="polite"></div>
        <div class="qactions"><button type="button" class="btn primary big" data-check>Check my work</button></div>
      </article>`;
    const card = $(".wcard", el), fb = $(".qfb", el), btn = $("[data-check]", el), inp = $("#qin", el), txt = $("#qtext", el), prev = $(".preview", el);
    const openPad = () => { padOpen = true; $(".xsketch", el).hidden = false; if (!pad) pad = MQ.sketch($(".xsketch", el)); const b = $("[data-openpad]", el); if (b) b.remove(); };
    if (padOpen) pad = MQ.sketch($(".xsketch", el));
    const ob = $("[data-openpad]", el); if (ob) ob.addEventListener("click", openPad);
    const words = () => (txt.value.trim().match(/\S+/g) || []).length;
    const minWords = stage === 3 ? 5 : 6;
    txt.addEventListener("input", () => { const n = words(); $(".xcount", el).textContent = n ? `${n} word${n === 1 ? "" : "s"}${n < minWords ? " · say a little more" : ""}` : explainHelp; });
    const showPreview = () => {
      if (!prev || !isNum) return;
      const s = inp.value.trim().replace(/\$/g, "");
      let m;
      if ((m = s.match(/^(\d+) (\d+)\/(\d+)$/))) prev.innerHTML = `= ${U.mixed(m[1], m[2], m[3])}`;
      else if ((m = s.match(/^(\d+)\/(\d+)$/))) prev.innerHTML = `= ${U.f(m[1], m[2])}`;
      else prev.innerHTML = "";
    };
    inp.addEventListener("input", showPreview);
    inp.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); txt.focus(); } });
    $$("[data-sym]", el).forEach((b) => b.addEventListener("mousedown", (e) => e.preventDefault()));
    $$("[data-sym]", el).forEach((b) => b.addEventListener("click", () => {
      if (inp.readOnly) return;
      const k = b.dataset.sym, a = inp.selectionStart != null ? inp.selectionStart : inp.value.length;
      const ins = /[()]/.test(k) ? k : ` ${k} `;
      inp.value = (inp.value.slice(0, a) + ins + inp.value.slice(inp.selectionEnd != null ? inp.selectionEnd : a)).replace(/\s{2,}/g, " ");
      inp.focus();
    }));
    $$("[data-starter]", el).forEach((b) => b.addEventListener("click", () => {
      if (txt.readOnly) return;
      const s = b.dataset.starter.replace(/…/g, "").replace(/\s+$/, "") + " ";
      const before = txt.value.replace(/\s+$/, "");
      txt.value = before + (before ? (/[.!?]$/.test(before) ? " " : ". ") : "") + s;
      txt.focus();
      txt.dispatchEvent(new Event("input"));
    }));
    if (!coarse) setTimeout(() => inp.focus({ preventScroll: true }), 30);

    const lockAnswer = () => { inp.readOnly = true; card.classList.add("ans-locked"); };
    const lockAll = (on) => { txt.readOnly = on; card.classList.toggle("locked", on); };
    const solutionHTML = () => `
      <div class="solution">
        <p class="sol-ans">Answer: <b>${MQ.answerHTML(q)}</b></p>
        <ol class="steps">${(q.steps || []).map((s) => `<li>${s}</li>`).join("")}</ol>
        <p class="muted small">${icon("bulb")} The picture to see: <b>${esc(pic.see)}</b>.</p>
        ${q.note ? `<p class="muted small">${q.note}</p>` : ""}
        ${aiButton()}
      </div>`;
    const wireAI = () => {
      const aiB = $("[data-ai]", fb);
      if (aiB) aiB.addEventListener("click", () => runAI(fb, () => `${TUTOR}\n\nThe student is working on: ${skill.name} (${skill.unit.title}).\nProblem: ${MQ.explainPlain(q)}\nCorrect answer: ${MQ.answerText(q)}\nStudent's first answer: ${firstGiven}\nStudent's explanation: ${txt.value.slice(0, 600)}\nWorked steps the student already saw: ${(q.steps || []).map(U.strip).join(" | ")}\nThe picture/model for this skill: ${pic.see}\n\nExplain the idea a DIFFERENT way than those steps: describe the picture in words so the student can see it in their head, use an everyday example, or the same problem with smaller numbers first. If the student's answer shows a specific misconception, gently name it. End with one tiny practice question for the student to try (do not give its answer).`));
    };
    const finish = (res, html, cls, mood) => {
      done = true;
      const xp = opts.onResult ? opts.onResult(res) : 0;
      lockAnswer(); lockAll(true);
      fb.innerHTML = `<div class="fb ${cls}">${V.cubo(mood, 44)}<div>${html.replace("{XP}", xp ? ` <span class="xpgain">+${xp} XP</span>` : "")}</div></div>`;
      wireAI();
      btn.textContent = opts.nextLabel || "Next";
      btn.classList.add("next");
      btn.hidden = false;
      el.classList.add("answered");
    };

    const gradeExplanation = async () => {
      explTries++;
      lockAll(true);
      btn.disabled = true;
      fb.innerHTML = `<div class="fb hint">${V.cubo("think", 44)}<div><p><b>Right answer! Cubo is reading your explanation…</b></p></div></div>`;
      const work = { answer: inp.value.trim(), text: txt.value.trim(), labels: pad ? pad.labels() : [], empty: !pad || pad.isEmpty(), attempt: explTries };
      work.blob = work.empty ? null : await pad.toBlob();
      let g = null, why = "";
      const sample = aiOK ? await getSample() : null;
      if (sample) {
        try { g = await MQ.gradeWork(sample, q, work, stage); }
        catch (e) {
          if (e && e.code === "not_granted") { aiOK = false; why = "Cubo's checker is turned off for this page."; }
          else why = e && e.code === "rate_limited" ? "Cubo is busy right now." : "Cubo couldn't read your work just now.";
        }
      } else why = "Cubo's checker only works inside the Claude app.";
      btn.disabled = false;
      if (g) return showGrade(g);
      // self-check: compare with the worked steps
      fb.innerHTML = `<div class="fb sol">${V.cubo("happy", 44)}<div>
        <p><b>Right answer!</b> <span class="muted small">${esc(why)} Check your own explanation:</span></p>
        <ol class="steps">${(q.steps || []).map((s) => `<li>${s}</li>`).join("")}</ol>
        <p class="muted small">Picture: <b>${esc(pic.see)}</b></p>
        <p><b>How much of this did your explanation show?</b></p>
        <div class="btnrow"><button type="button" class="btn sm" data-self="3">All of it</button><button type="button" class="btn sm" data-self="2">Most of it</button><button type="button" class="btn sm" data-self="1">Only a little</button></div>
      </div></div>`;
      btn.hidden = true;
      $$("[data-self]", fb).forEach((b) => b.addEventListener("click", () => {
        const sc = +b.dataset.self;
        finish({ firstTry: answerTries === 1 && sc >= 2, solved: true, given: firstGiven, expl: sc },
          `<p class="xm-row"><b>Right answer!</b> <span class="muted small">You checked</span>${meterX(sc)}{XP}</p>${sc < 2 ? `<p class="muted small">Next time, try to explain every step.</p>` : ""}`, sc >= 2 ? "good" : "sol", sc >= 2 ? "star" : "happy");
        sfx.good();
      }));
    };
    const showGrade = (g) => {
      best = Math.max(best, g.score);
      const enough = g.score >= 2;
      const last = explTries >= 3;
      if (enough || last) {
        const first = answerTries === 1 && explTries === 1 && enough;
        finish({ firstTry: first, solved: true, given: firstGiven, expl: best },
          `<p class="xans-line good">${icon("check")} ${first ? U.pick(["Nailed it!", "Right, and well explained!", "Great thinking!"]) : "Right answer!"}</p>
           <p class="xm-row"><span class="muted small">Explanation</span>${meterX(g.score)}{XP}</p>
           ${g.praise ? `<p class="xsay"><b>Cubo noticed:</b> ${esc(g.praise)}</p>` : ""}
           ${g.score < 3 && g.nextStep ? `<p class="xsay"><b>Next time:</b> ${esc(g.nextStep)}</p>` : ""}
           ${g.misconception ? `<p class="xsay warn"><b>Watch out:</b> ${esc(g.misconception)}</p>` : ""}
           ${g.score < 3 ? `<details><summary>See a full solution</summary>${solutionHTML()}</details>` : ""}`,
          enough ? "good" : "sol", g.score === 3 ? "star" : "happy");
        (g.score === 3 ? sfx.combo : sfx.good)();
        return;
      }
      // explanation not there yet: nudge and let him improve it
      fb.innerHTML = `<div class="fb hint">${V.cubo("think", 44)}<div>
        <p class="xans-line good">${icon("check")} Your answer is right!</p>
        <p class="xm-row"><span class="muted small">Explanation</span>${meterX(g.score)}</p>
        ${g.praise ? `<p class="xsay"><b>Cubo noticed:</b> ${esc(g.praise)}</p>` : ""}
        <p class="xsay"><b>To make it stronger:</b> ${esc(g.nextStep || "Add the step you skipped, and say what your numbers mean.")}</p>
        ${g.misconception ? `<p class="xsay warn"><b>Watch out:</b> ${esc(g.misconception)}</p>` : ""}
        <div class="btnrow"><button type="button" class="btn primary" data-improve>${icon("redo")} Improve my explanation</button><button type="button" class="btn ghost" data-skip>Show me a good one</button></div>
      </div></div>`;
      btn.hidden = true;
      sfx.tap();
      $("[data-improve]", fb).addEventListener("click", () => {
        lockAll(false); btn.hidden = false; btn.textContent = "Check my explanation";
        if (stage === 3 && !pad) openPad();
        fb.innerHTML = `<p class="nudge">${icon("bulb")} ${esc(g.nextStep || "Add the missing step.")}</p>`;
        txt.focus();
      });
      $("[data-skip]", fb).addEventListener("click", () => {
        finish({ firstTry: false, solved: true, given: firstGiven, expl: Math.max(0, best) },
          `<p class="xans-line good">${icon("check")} Right answer! {XP}</p><p>Here's one way to explain it:</p>${solutionHTML()}`, "sol", "happy");
      });
    };

    const submit = () => {
      if (done) { opts.onNext && opts.onNext(); return; }
      if (inp.readOnly) { // answer already right: this is an improved explanation
        if (words() < minWords) { fb.innerHTML = `<p class="nudge">Add a little more to your explanation first.</p>`; return; }
        return gradeExplanation();
      }
      const raw = inp.value.trim();
      if (!raw) { fb.innerHTML = `<p class="nudge">Type your answer in box 1 first.</p>`; inp.focus(); return; }
      if (isNum && !MQ.readNum(raw)) { fb.innerHTML = `<p class="nudge">I can't read that number. Try a form like <b>12</b>, <b>3/4</b>, <b>2 1/3</b> or <b>0.25</b>.</p>`; return; }
      if (q.kind === "pt" && !U.parsePoint(raw)) { fb.innerHTML = `<p class="nudge">Type two numbers, like <b>(3, 5)</b>.</p>`; return; }
      if (q.kind === "expr" && !U.evalExpr(raw)) { fb.innerHTML = `<p class="nudge">I can't read that expression. Use numbers with + − × ÷ and ( ), like <b>(4 + 2) × 3</b>.</p>`; return; }
      if (words() < minWords) { fb.innerHTML = `<p class="nudge">${stage === 3 ? "Tell Cubo the picture you see in box 3, in a sentence." : "Explain your thinking in box 3, in at least one full sentence."}</p>`; txt.focus(); return; }
      if (stage === 1 && (!pad || pad.isEmpty()) && !drawNudged) {
        drawNudged = true;
        fb.innerHTML = `<p class="nudge">Draw your picture in box 2 first. Or tap <b>Check my work</b> again to skip the drawing this time.</p>`;
        return;
      }
      answerTries++;
      if (answerTries === 1) firstGiven = raw;
      if (q.kind === "expr") { const e = U.evalExpr(raw); if (e && !e.ops) { answerTries--; fb.innerHTML = `<p class="nudge">Write it as an <b>expression</b> with an operation (like × or ÷), not just the final number.</p>`; return; } }
      if (MQ.check(q, raw)) { lockAnswer(); return gradeExplanation(); }
      if (answerTries === 1) {
        fb.innerHTML = `<div class="fb hint">${V.cubo("think", 44)}<div><p><b>Not quite. Try once more!</b></p><p>${icon("bulb")} ${q.hint || "Read the question again carefully."}</p><p class="muted small">Look at your picture again. Fix your answer, and your explanation too if it changes.</p></div></div>`;
        sfx.bad();
        inp.select();
        card.classList.add("shake"); setTimeout(() => card.classList.remove("shake"), 400);
        return;
      }
      finish({ firstTry: false, solved: false, given: firstGiven, expl: null },
        `<p><b>Let's look at it together.</b> This one goes into your fix-it list.</p>${solutionHTML()}`, "sol", "sad");
      sfx.bad();
    };
    btn.addEventListener("click", submit);
  };

  /* ---------------- QUIZ ---------------- */
  const startQuiz = (cfg) => {
    quiz = Object.assign({ i: 0, results: [], combo: 0, xp: 0, finished: false }, cfg);
    quiz.n = quiz.thunks.length;
    quiz.seen = new Set();
    nextQ();
    confirmLeave = false;
    route = "quiz";
    render();
    window.scrollTo({ top: 0 });
  };
  const nextQ = () => {
    let q;
    for (let t = 0; t < 6; t++) {
      q = quiz.thunks[quiz.i]();
      const sig = U.strip(q.prompt) + (q.visual || "").length;
      if (!quiz.seen.has(sig)) { quiz.seen.add(sig); break; }
    }
    quiz.q = q;
  };
  const renderQuizLeave = () => {
    const box = $(".leave");
    if (!box) return;
    box.hidden = false;
    $("[data-stay]", box).focus();
  };
  const renderQuiz = () => {
    if (!quiz) return go("home");
    const u = quiz.unit;
    const pct = quiz.i / quiz.n;
    $("#view").innerHTML = `
      <div class="qtop" style="--h:${u ? u.hue : "var(--accent)"}">
        <button type="button" class="iconbtn" data-go="${u ? `unit/${u.id}` : "home"}" aria-label="Leave">${icon("back")}</button>
        <div class="qtitle"><b>${esc(quiz.title)}</b><span class="muted small">Question ${quiz.i + 1} of ${quiz.n}</span></div>
        ${meter(pct, u ? u.hue : "var(--accent)", "quiz progress")}
        <span class="combo ${quiz.combo >= 3 ? "hot" : ""}" title="Right in a row">${icon("flame")}${quiz.combo}</span>
      </div>
      <div class="leave" hidden role="alertdialog" aria-label="Leave this round?">
        <p><b>Leave this round?</b> Answers so far still count toward your skills, but the round won't be scored.</p>
        <div class="btnrow"><button type="button" class="btn ghost" data-stay>Keep going</button><button type="button" class="btn danger" data-leave>Leave</button></div>
      </div>
      <div class="qhost"></div>`;
    $("[data-stay]").addEventListener("click", () => { confirmLeave = false; $(".leave").hidden = true; });
    $("[data-leave]").addEventListener("click", () => { const r = confirmLeave; quiz.finished = true; confirmLeave = false; go(typeof r === "string" ? r : "home"); });
    mountQuestion($(".qhost"), quiz.q, {
      nextLabel: quiz.i + 1 >= quiz.n ? "See results" : "Next question",
      comboBoost: () => quiz.combo > 0 && quiz.combo % 5 === 0,
      onResult: (res) => {
        const xp0 = MQ.record(quiz.q, res);
        let xp = xp0;
        if (res.firstTry) {
          quiz.combo++;
          if (quiz.combo % 5 === 0) { xp += 10; MQ.addXP(10); toast(`${icon("flame")} ${quiz.combo} in a row! +10 bonus XP`); }
          S().bestCombo = Math.max(S().bestCombo, quiz.combo);
        } else quiz.combo = 0;
        quiz.xp += xp;
        quiz.results.push({ q: quiz.q, ...res });
        if (quiz.thunks.adapt) quiz.thunks.adapt(res.firstTry);
        MQ.save();
        const c = $(".combo"); if (c) { c.innerHTML = `${icon("flame")}${quiz.combo}`; c.classList.toggle("hot", quiz.combo >= 3); }
        renderTop();
        return xp;
      },
      onNext: () => {
        quiz.i++;
        if (quiz.i >= quiz.n) return finishQuiz();
        nextQ();
        renderQuiz();
        window.scrollTo({ top: 0 });
      },
    });
  };

  const finishQuiz = () => {
    quiz.finished = true;
    const score = quiz.results.reduce((s, r) => s + (r.firstTry ? 1 : r.solved ? 0.5 : 0), 0);
    const pct = score / quiz.n;
    const firstRight = quiz.results.filter((r) => r.firstTry).length;
    const out = { mode: quiz.mode, title: quiz.title, unit: quiz.unit, L: quiz.L, pct, firstRight, n: quiz.n, xp: quiz.xp, misses: quiz.results.filter((r) => !r.firstTry), skillKey: quiz.skillKey };
    if (quiz.mode === "test") { const r = MQ.finishTest(quiz.unit.id, quiz.L, pct); Object.assign(out, r); out.xp += r.xp; }
    if (quiz.mode === "daily") out.xp += MQ.finishDaily();
    out.badges = MQ.checkBadges({ fixedAll: quiz.mode === "fix" && out.misses.length === 0 });
    MQ.save(true);
    results = out;
    route = "results";
    render();
    window.scrollTo({ top: 0 });
    if ((quiz.mode === "test" && out.stars >= 1) || (quiz.mode !== "test" && pct >= 0.8)) { sfx.win(); confetti(); }
  };

  const startTest = (uid, L) => {
    const u = MQ.unitById(uid);
    if (!MQ.levelUnlocked(uid, L)) return toast(`Pass level ${L - 1} first`);
    startQuiz({ mode: "test", unit: u, L, title: `Unit ${u.n} · Level ${L}: ${MQ.LEVELS[L - 1].name}`, thunks: MQ.buildTest(u, L) });
  };
  const startPractice = (key) => {
    const s = MQ.skills[key];
    startQuiz({ mode: "practice", unit: s.unit, skillKey: key, title: `Skill gym · ${s.name}`, thunks: MQ.buildPractice(key) });
  };
  const startDaily = () => startQuiz({ mode: "daily", unit: null, title: "Daily warm-up", thunks: MQ.buildDaily() });
  const startFix = (misses, unit) => startQuiz({ mode: "fix", unit, title: "Fix my mistakes", thunks: misses.map((m) => () => MQ.gen(m.q.skill, m.q.d)) });

  /* ---------------- RESULTS ---------------- */
  const renderResults = () => {
    const r = results;
    if (!r) return go("home");
    const pctTxt = Math.round(r.pct * 100);
    let headline, mood;
    if (r.mode === "test") {
      if (r.stars === 3) { headline = "Perfect score!"; mood = "star"; }
      else if (r.stars >= 1) { headline = r.L < 5 ? `Level passed! Level ${r.L + 1} is unlocked.` : "Boss beaten!"; mood = "star"; }
      else { headline = pctTxt >= 65 ? `So close! You need 80% to pass.` : `Good effort. Let's build it up.`; mood = "think"; }
    } else if (r.mode === "fix") { headline = r.misses.length ? "Better! A few still need work." : "Every mistake fixed!"; mood = r.misses.length ? "think" : "star"; }
    else { headline = r.pct >= 0.8 ? "Great round!" : "Nice work practicing!"; mood = r.pct >= 0.8 ? "star" : "happy"; }
    const u = r.unit;
    const advice = r.mode === "test" && !r.stars
      ? `<p class="advice">${icon("bulb")} Tip: try the <b>Skill gym</b> for the skills below, or review the lesson, then come back. The questions will be new.</p>` : "";
    const missList = r.misses.map((m) => `<li><div class="mq">${m.q.prompt}</div>${m.q.visual && m.q.visual.length < 9000 ? `<div class="mvis">${m.q.visual}</div>` : ""}<p class="small">You said <b>${esc(m.given || "—")}</b> · Answer <b>${MQ.answerHTML(m.q)}</b></p></li>`).join("");
    const weakSkills = [...new Set(r.misses.map((m) => m.q.skill))];
    $("#view").innerHTML = `
      <section class="results" style="--h:${u ? u.hue : "var(--accent)"}">
        <div class="res-mascot">${V.cubo(mood, 110)}</div>
        <p class="eyebrow">${esc(r.title)}</p>
        <h1>${headline}</h1>
        ${r.mode === "test" ? `<div class="res-stars">${stars(r.stars, "big pop")}</div>` : ""}
        <div class="res-nums">
          <div><span class="big-n">${pctTxt}%</span><span class="muted">score</span></div>
          <div><span class="big-n">${r.firstRight}/${r.n}</span><span class="muted">right first try</span></div>
          <div><span class="big-n">+${r.xp}</span><span class="muted">XP</span></div>
        </div>
        ${r.badges && r.badges.length ? `<div class="newbadges">${r.badges.map((b) => `<span class="badge on">${icon(b.icon)}<span>New badge: <b>${b.name}</b></span></span>`).join("")}</div>` : ""}
        ${advice}
        <div class="btnrow center">
          ${r.misses.length ? `<button type="button" class="btn primary" data-act="fix">${icon("redo")} Fix my mistakes (${r.misses.length})</button>` : ""}
          ${r.mode === "test" && r.stars >= 1 && r.L < 5 ? `<button type="button" class="btn ${r.misses.length ? "" : "primary"}" data-act="test:${u.id}:${r.L + 1}">Next level</button>` : ""}
          ${r.mode === "test" ? `<button type="button" class="btn ghost" data-act="test:${u.id}:${r.L}">Retry level ${r.L}</button>` : ""}
          ${r.mode === "practice" ? `<button type="button" class="btn ghost" data-act="practice:${r.skillKey}">10 more</button>` : ""}
          <button type="button" class="btn ghost" data-go="${u ? `unit/${u.id}` : "home"}">${u ? "Back to unit" : "Home"}</button>
        </div>
      </section>
      ${weakSkills.length ? `<section class="panel"><h2>${icon("target")} Practice these skills</h2><ul class="gym">${weakSkills.map((k) => `<li class="grow"><span class="gname">${esc(MQ.skills[k].name)}<span class="muted small">Unit ${MQ.skills[k].unit.n}</span></span>${statusPill(MQ.mastery(k))}<button type="button" class="btn sm ghost" data-act="practice:${k}">Practice</button></li>`).join("")}</ul></section>` : ""}
      ${r.misses.length ? `<section class="panel"><h2>Review your misses</h2><ol class="misses">${missList}</ol></section>` : ""}`;
  };

  /* ---------------- LESSON ---------------- */
  const renderLesson = (uid, lid) => {
    const u = MQ.unitById(uid), l = u && u.lessons.find((x) => x.id === lid);
    if (!l) return go("home");
    if (!lessonCtx || lessonCtx.l !== l) lessonCtx = { u, l, i: 0, ok: new Set(), done: false };
    const c = lessonCtx;
    if (c.done) return renderLessonDone();
    const s = l.slides[c.i];
    const isCheck = s.t === "check";
    const canNext = !isCheck || c.ok.has(c.i);
    const dots = l.slides.map((x, i) => `<span class="dot ${i === c.i ? "cur" : i < c.i ? "past" : ""} ${x.t}" aria-hidden="true"></span>`).join("");
    $("#view").innerHTML = `
      <div class="lesson" style="--h:${u.hue}">
        <div class="ltop">
          <button type="button" class="back" data-go="unit/${u.id}">${icon("back")} Unit ${u.n}</button>
          <div class="ltitle"><p class="eyebrow">Lesson ${u.lessons.indexOf(l) + 1}</p><h1>${esc(l.title)}</h1></div>
          <div class="dots" aria-label="Step ${c.i + 1} of ${l.slides.length}">${dots}</div>
        </div>
        <article class="slide ${s.t}">
          ${isCheck ? `<p class="slide-kind">${icon("target")} Quick check</p><div class="qhost"></div>` : `
            <p class="slide-kind">${s.t === "play" ? `${icon("play")} Try it` : `${icon("book")} Learn`}</p>
            <h2>${s.title}</h2>
            <div class="sbody">${s.body}</div>
            ${s.widget ? `<div class="widget"></div>` : ""}
            ${s.tip ? `<aside class="tip">${icon("bulb")}<div><b>Cubo's tip</b><p>${s.tip}</p></div></aside>` : ""}
            ${s.t === "learn" ? `<div class="ai-wrap">${aiButton("Explain this differently")}</div>` : ""}`}
        </article>
        <nav class="lnav">
          <button type="button" class="btn ghost" data-lprev ${c.i === 0 ? "disabled" : ""}>Back</button>
          <span class="muted small">${c.i + 1} / ${l.slides.length}</span>
          <button type="button" class="btn primary" data-lnext ${canNext ? "" : "disabled"}>${c.i === l.slides.length - 1 ? "Finish lesson" : "Next"}</button>
        </nav>
      </div>`;
    if (s.widget) s.widget($(".widget"));
    if (isCheck) {
      const q = MQ.gen(`${u.id}.${s.skill}`, s.d);
      mountQuestion($(".qhost"), q, {
        compact: false,
        nextLabel: c.i === l.slides.length - 1 ? "Finish lesson" : "Continue",
        onResult: (res) => { const xp = MQ.record(q, res); c.ok.add(c.i); MQ.save(); renderTop(); $("[data-lnext]").disabled = false; return xp; },
        onNext: () => advance(),
      });
    }
    const aiWrap = $(".ai-wrap");
    if (aiWrap && $("[data-ai]", aiWrap)) $("[data-ai]", aiWrap).addEventListener("click", () => runAI(aiWrap, () => `${TUTOR}\n\nThe student is reading a lesson called "${l.title}" in ${u.title}. This is the part they want explained differently:\nTitle: ${U.strip(s.title)}\nText: ${U.strip(s.body)}\n${s.tip ? "Tip: " + U.strip(s.tip) : ""}\n\nExplain the same idea in a fresh way, with a different everyday example and small numbers. End with one quick question to check understanding (do not give its answer).`));
    $("[data-lprev]").addEventListener("click", () => { if (c.i > 0) { c.i--; renderLesson(uid, lid); window.scrollTo({ top: 0 }); } });
    $("[data-lnext]").addEventListener("click", advance);
  };
  const advance = () => {
    const c = lessonCtx;
    if (c.i < c.l.slides.length - 1) { c.i++; renderLesson(c.u.id, c.l.id); window.scrollTo({ top: 0 }); return; }
    c.done = true;
    c.xp = MQ.completeLesson(c.l);
    c.badges = MQ.checkBadges();
    MQ.save(true);
    sfx.win(); confetti();
    renderLessonDone();
  };
  const renderLessonDone = () => {
    const c = lessonCtx, u = c.u;
    const idx = u.lessons.indexOf(c.l), nextL = u.lessons[idx + 1];
    const skillIds = [...new Set(c.l.slides.filter((s) => s.t === "check").map((s) => `${u.id}.${s.skill}`))];
    renderTop();
    $("#view").innerHTML = `
      <section class="results" style="--h:${u.hue}">
        <div class="res-mascot">${V.cubo("star", 110)}</div>
        <p class="eyebrow">Unit ${u.n} · Lesson ${idx + 1}</p>
        <h1>Lesson complete!</h1>
        <p class="lead">${esc(c.l.title)}${c.xp ? ` · <span class="xpgain">+${c.xp} XP</span>` : ""}</p>
        ${c.badges && c.badges.length ? `<div class="newbadges">${c.badges.map((b) => `<span class="badge on">${icon(b.icon)}<span>New badge: <b>${b.name}</b></span></span>`).join("")}</div>` : ""}
        <div class="btnrow center">
          ${nextL ? `<button type="button" class="btn primary" data-go="lesson/${u.id}/${nextL.id}">Next lesson: ${esc(nextL.title)}</button>` : `<button type="button" class="btn primary" data-act="test:${u.id}:1">Start the Level 1 test</button>`}
          <button type="button" class="btn ghost" data-go="unit/${u.id}">Back to unit</button>
        </div>
      </section>
      <section class="panel"><h2>${icon("target")} Lock it in with practice</h2><ul class="gym">${skillIds.map((k) => `<li class="grow"><span class="gname">${esc(MQ.skills[k].name)}</span>${statusPill(MQ.mastery(k))}<button type="button" class="btn sm ghost" data-act="practice:${k}">Practice</button></li>`).join("")}</ul></section>`;
    lessonCtx = null;
  };

  /* ---------------- EXPLAIN IT (typed answer + drawing + words, checked by Claude) ---------------- */
  let xr = null; // the explain round in progress
  const SKETCH_KEY = "cubo-sketches-v1";
  const saveSketch = (id, dataUrl) => {
    if (!dataUrl) return;
    try {
      const all = JSON.parse(localStorage.getItem(SKETCH_KEY) || "{}");
      all[id] = dataUrl;
      const ids = Object.keys(all);
      while (ids.length > 25) delete all[ids.shift()];
      localStorage.setItem(SKETCH_KEY, JSON.stringify(all));
    } catch (e) { /* storage full or unavailable: the drawing just isn't kept */ }
  };
  const loadSketches = () => { try { return JSON.parse(localStorage.getItem(SKETCH_KEY) || "{}"); } catch (e) { return {}; } };
  const SCORE_WORDS = ["Just getting started", "Good start", "Almost there", "Crystal clear!"];
  const meterX = (score) => `<span class="xmeter" role="img" aria-label="Explanation ${score} out of 3: ${SCORE_WORDS[score]}">${[1, 2, 3].map((i) => `<span class="${i <= score ? "on" : ""}"></span>`).join("")}<b>${SCORE_WORDS[score]}</b></span>`;
  const xpFor = (ok, score) => (ok ? 10 : 0) + score * 8;
  const MAX_TRIES = 3;
  const STARTERS = ["First I…", "Then I…", "I know … because …", "My drawing shows …", "This means …", "To check, I …"];

  const startExplain = (uids, title, unit, one) => {
    const items = one ? [MQ.explainGen(uids[0], one)] : MQ.explainBuild(uids, 3);
    if (!items.length) return toast("No explain problems here yet");
    xr = { title, unit, items, i: 0, done: [], xp: 0, finished: false, dirty: false, round: Date.now().toString(36) };
    confirmLeave = false;
    route = "explain";
    render();
    window.scrollTo({ top: 0 });
  };

  const renderExplain = () => {
    if (!xr) return go("home");
    if (xr.finished) return renderExplainDone();
    const u = xr.unit, q = xr.items[xr.i], qu = MQ.unitById(q.unit);
    const back = u ? `unit/${u.id}` : "home";
    const item = { q, tries: 0, best: -1, ok: null, grade: null, id: `${xr.round}-${xr.i}`, xpGot: 0 };
    xr.cur = item;
    xr.dirty = false;
    $("#view").innerHTML = `
      <div class="qtop" style="--h:${qu.hue}">
        <button type="button" class="iconbtn" data-go="${back}" aria-label="Leave">${icon("back")}</button>
        <div class="qtitle"><b>${esc(xr.title)}</b><span class="muted small">Problem ${xr.i + 1} of ${xr.items.length}</span></div>
        ${meter(xr.i / xr.items.length, qu.hue, "round progress")}
        <span class="chip xp">${icon("star")} <b>+${xr.xp}</b></span>
      </div>
      <div class="leave" hidden role="alertdialog" aria-label="Leave this problem?">
        <p><b>Leave this problem?</b> Your drawing and explanation for it will be lost.</p>
        <div class="btnrow"><button type="button" class="btn ghost" data-stay>Keep going</button><button type="button" class="btn danger" data-leave>Leave</button></div>
      </div>
      <article class="qcard xcard" style="--h:${qu.hue}">
        <div class="qmeta"><span class="tag">${icon("chat")} Explain it · Unit ${qu.n}</span><span class="tag lvl">${esc(q.title)}</span></div>
        <div class="qprompt">${q.prompt}</div>
        <section class="xstep">
          <h3><span class="xnum">1</span><label for="xans">Your answer</label></h3>
          <input id="xans" class="txt xans" maxlength="120" autocomplete="off" spellcheck="false" placeholder="Type your answer${q.pt ? ", like (3, 5)" : ", with units if there are any"}">
        </section>
        <section class="xstep">
          <h3><span class="xnum">2</span>Show your thinking${q.mustDraw ? ` <span class="pill warn">Drawing needed</span>` : ` <span class="muted small">(drawing helps!)</span>`}</h3>
          <p class="muted small">${icon("bulb")} ${esc(q.draw)} Use <b>Label</b> to write numbers and names on your drawing.</p>
          <div class="xsketch"></div>
        </section>
        <section class="xstep">
          <h3><span class="xnum">3</span><label for="xtext">Explain in words</label></h3>
          <div class="starters" aria-label="Sentence starters">${STARTERS.map((s) => `<button type="button" class="starter" data-starter="${esc(s)}">${esc(s)}</button>`).join("")}</div>
          <textarea id="xtext" class="txt xtext" rows="5" maxlength="1500" placeholder="Tell Cubo every step, like you're teaching a friend. What did you do first? Why? How do you know your answer is right?"></textarea>
          <p class="muted small xcount">0 words</p>
        </section>
        <div class="qfb" aria-live="polite"></div>
        <div class="qactions"><button type="button" class="btn primary big" data-xsubmit>Check my work</button></div>
      </article>`;
    const card = $(".xcard"), fb = $(".qfb", card), btn = $("[data-xsubmit]", card);
    const ans = $("#xans"), txt = $("#xtext"), count = $(".xcount");
    const pad = MQ.sketch($(".xsketch", card), { onChange: () => { xr.dirty = true; } });
    item.pad = pad;
    const words = () => (txt.value.trim().match(/\S+/g) || []).length;
    const upd = () => { const n = words(); count.textContent = `${n} word${n === 1 ? "" : "s"}${n && n < 12 ? " · try to say a little more" : ""}`; xr.dirty = true; };
    txt.addEventListener("input", upd);
    ans.addEventListener("input", () => { xr.dirty = true; });
    $$("[data-starter]", card).forEach((b) => b.addEventListener("click", () => {
      if (txt.readOnly) return;
      const s = b.dataset.starter.replace(/…/g, "").replace(/\s+$/, "") + " ";
      const pos = txt.selectionStart != null ? txt.selectionStart : txt.value.length;
      const before = txt.value.slice(0, pos), after = txt.value.slice(pos);
      const pre = before && !/[\s]$/.test(before) ? (/[.!?]$/.test(before) ? " " : ". ") : "";
      txt.value = before + pre + s + after;
      txt.focus();
      const at = (before + pre + s).length;
      txt.setSelectionRange(at, at);
      upd();
    }));
    $("[data-stay]").addEventListener("click", () => { confirmLeave = false; $(".leave").hidden = true; });
    $("[data-leave]").addEventListener("click", () => { const r = confirmLeave; xr.dirty = false; confirmLeave = false; go(typeof r === "string" ? r : back); });

    let drawNudged = false;
    const lock = (on) => {
      ans.readOnly = txt.readOnly = on;
      card.classList.toggle("locked", on);
    };
    const submit = async () => {
      const given = ans.value.trim(), text = txt.value.trim();
      if (!given) { fb.innerHTML = `<p class="nudge">Type your answer in box 1 first.</p>`; ans.focus(); return; }
      if (words() < 5) { fb.innerHTML = `<p class="nudge">Explain your thinking in box 3, in at least one full sentence. The sentence starters can help you begin.</p>`; txt.focus(); return; }
      if (q.mustDraw && pad.isEmpty() && !drawNudged) {
        drawNudged = true;
        fb.innerHTML = `<p class="nudge">This problem asks for a drawing. Draw your model in box 2, or tap <b>Check my work</b> again to send it without one.</p>`;
        return;
      }
      item.tries++;
      lock(true);
      btn.disabled = true;
      fb.innerHTML = `<div class="fb hint">${V.cubo("think", 44)}<div><p><b>Cubo is reading your work…</b></p><p class="muted small">Looking at your answer, your drawing and your words.</p></div></div>`;
      const work = {
        answer: given, text, labels: pad.labels(), empty: pad.isEmpty(), attempt: item.tries,
        answerOk: MQ.explainCheckAnswer(q, given), blob: pad.isEmpty() ? null : await pad.toBlob(),
      };
      item.work = work;
      let grade = null, why = "";
      const sample = aiOK ? await getSample() : null;
      if (sample) {
        try { grade = await MQ.explainGrade(sample, q, work); }
        catch (e) {
          if (e && e.code === "not_granted") { aiOK = false; why = "Cubo's checker is turned off for this page, so you'll check this one yourself."; }
          else why = e && e.code === "rate_limited" ? "Cubo is busy right now, so you'll check this one yourself." : "Cubo couldn't read your work just now, so you'll check this one yourself.";
        }
      } else why = "Cubo's checker only works inside the Claude app, so you'll check this one yourself.";
      btn.disabled = false;
      if (grade) showGrade(grade); else showSelfCheck(why);
    };

    const award = (grade) => {
      const first = item.best < 0;
      const before = item.best < 0 ? 0 : xpFor(item.okEver, item.best);
      item.okEver = item.okEver || grade.ok;
      item.best = Math.max(item.best, grade.score);
      const xp = Math.max(0, xpFor(item.okEver, item.best) - before);
      item.xpGot += xp; xr.xp += xp;
      item.grade = grade;
      const thumb = item.pad.isEmpty() ? "" : item.pad.toThumb();
      if (thumb) saveSketch(item.id, thumb);
      MQ.recordExplain({ id: item.id, tid: q.tid, unit: q.unit, prompt: MQ.explainPlain(q), answer: q.answer, given: item.work.answer, text: item.work.text, labels: item.work.labels, ok: grade.ok, score: grade.score, by: grade.by, praise: grade.praise, next: grade.nextStep, attempts: item.tries }, first, xp);
      const badges = MQ.checkBadges();
      MQ.save();
      renderTop();
      const chip = $(".qtop .chip.xp"); if (chip) chip.innerHTML = `${icon("star")} <b>+${xr.xp}</b>`;
      badges.forEach((b) => toast(`${icon(b.icon)} New badge: <b>${esc(b.name)}</b>`));
      return xp;
    };
    const modelHTML = (open) => `
      <details class="xmodel" ${open ? "open" : ""}><summary>${icon("book")} See a model explanation</summary>
        <p class="sol-ans">Answer: <b>${esc(q.answer)}</b></p>
        <p>${esc(q.model)}</p>
        <p class="muted small"><b>A complete explanation shows:</b></p>
        <ul class="xideas">${q.ideas.map((x, i) => { const met = item.grade && item.grade.ideas ? item.grade.ideas[i] : null; return `<li class="${met === true ? "met" : met === false ? "miss" : ""}">${met === true ? icon("check") : `<span class="dotc"></span>`}<span>${esc(x)}</span></li>`; }).join("")}</ul>
      </details>`;
    const nextLabel = () => (xr.i + 1 >= xr.items.length ? "See my results" : "Next problem");
    const showGrade = (g) => {
      const xp = award(g);
      const final = g.score === 3 || item.tries >= MAX_TRIES;
      const metN = g.ideas.filter(Boolean).length;
      const mood = g.score === 3 && g.ok ? "star" : g.score >= 2 ? "happy" : "think";
      const answerLine = g.ok
        ? `<p class="xans-line good">${icon("check")} Your answer is right!</p>`
        : `<p class="xans-line bad">${icon("target")} Your answer isn't right yet.${final ? "" : " Look at it again when you improve your work."}</p>`;
      fb.innerHTML = `
        <div class="fb xfb ${g.score === 3 ? "good" : "hint"}">${V.cubo(mood, 48)}<div>
          ${answerLine}
          <p class="xm-row"><span class="muted small">Explanation</span>${meterX(g.score)}${xp ? ` <span class="xpgain">+${xp} XP</span>` : ""}</p>
          ${g.praise ? `<p class="xsay"><b>Cubo noticed:</b> ${esc(g.praise)}</p>` : ""}
          ${g.score < 3 && g.nextStep ? `<p class="xsay"><b>${final ? "Next time, think about:" : "To make it even better:"}</b> ${esc(g.nextStep)}</p>` : ""}
          ${g.misconception ? `<p class="xsay warn"><b>Watch out:</b> ${esc(g.misconception)}</p>` : ""}
          <p class="muted small">You showed ${metN} of ${q.ideas.length} key ideas.${!g.seesImage && !item.work.empty ? " (Cubo read your labels but couldn't see the drawing itself.)" : ""}</p>
          ${final ? modelHTML(g.score < 3) : ""}
          <div class="btnrow">
            ${final ? "" : `<button type="button" class="btn primary" data-xrevise>${icon("redo")} Improve my work (try ${item.tries + 1} of ${MAX_TRIES})</button>`}
            ${final ? "" : `<button type="button" class="btn ghost" data-xshow>Show me a model and move on</button>`}
          </div>
        </div></div>`;
      if (g.score === 3 && g.ok) { sfx.win(); } else if (g.score >= 2) sfx.good(); else sfx.tap();
      if (final) finishItem(); else { btn.textContent = "Check my work"; btn.hidden = true; }
      const rv = $("[data-xrevise]", fb);
      if (rv) rv.addEventListener("click", () => {
        lock(false); btn.hidden = false; drawNudged = true;
        fb.innerHTML = `<p class="nudge">${icon("bulb")} ${esc(g.nextStep || "Add the step you skipped, and label your drawing.")} Change your drawing or words, then tap <b>Check my work</b>.</p>`;
        txt.focus();
      });
      const sh = $("[data-xshow]", fb);
      if (sh) sh.addEventListener("click", () => {
        sh.parentElement.remove();
        fb.querySelector(".xfb > div").insertAdjacentHTML("beforeend", modelHTML(true));
        finishItem();
      });
    };
    const showSelfCheck = (why) => {
      const ok = item.work.answerOk;
      fb.innerHTML = `
        <div class="fb sol">${V.cubo("think", 44)}<div>
          <p class="muted small">${esc(why)}</p>
          ${ok === true ? `<p class="xans-line good">${icon("check")} Your answer is right!</p>` : ok === false ? `<p class="xans-line bad">${icon("target")} Your answer isn't right. The answer is <b>${esc(q.answer)}</b>.</p>` : `<p>The answer is <b>${esc(q.answer)}</b>. Does yours match?</p>`}
          <p><b>Check your explanation.</b> Tick each idea your drawing or words show:</p>
          <ul class="xideas self">${q.ideas.map((x, i) => `<li><label><input type="checkbox" data-idea="${i}"> <span>${esc(x)}</span></label></li>`).join("")}</ul>
          ${ok == null ? `<label class="check"><input type="checkbox" data-selfok> My answer matches</label>` : ""}
          <div class="btnrow"><button type="button" class="btn primary" data-selfdone>Done checking</button></div>
          <p class="muted small">Tip: read your explanation out loud to a grown-up. They'll also see it in the Grown-ups report.</p>
        </div></div>`;
      btn.hidden = true;
      $("[data-selfdone]", fb).addEventListener("click", () => {
        const ticks = $$("[data-idea]", fb).map((c) => c.checked);
        const n = ticks.filter(Boolean).length;
        const selfOk = ok != null ? ok : !!($("[data-selfok]", fb) || {}).checked;
        const score = Math.round((3 * n) / q.ideas.length);
        const g = { ok: selfOk, score: selfOk ? score : Math.min(2, score), ideas: ticks, by: "self", praise: "", nextStep: "", misconception: "" };
        const xp = award(g);
        fb.innerHTML = `<div class="fb ${g.score === 3 ? "good" : "sol"}">${V.cubo(g.score >= 2 ? "happy" : "think", 44)}<div>
          <p class="xm-row"><span class="muted small">You checked</span>${meterX(g.score)}${xp ? ` <span class="xpgain">+${xp} XP</span>` : ""}</p>
          ${modelHTML(true)}</div></div>`;
        btn.hidden = false;
        finishItem();
      });
    };
    const finishItem = () => {
      lock(true);
      xr.dirty = false;
      xr.done[xr.i] = { q, ok: item.grade ? item.grade.ok : false, score: Math.max(0, item.best), tries: item.tries, xp: item.xpGot, by: item.grade ? item.grade.by : "self" };
      btn.hidden = false;
      btn.textContent = nextLabel();
      btn.classList.add("next");
      btn.onclick = null;
      btn.dataset.next = "1";
    };
    btn.addEventListener("click", () => {
      if (btn.dataset.next) {
        pad.destroy();
        xr.i++;
        if (xr.i >= xr.items.length) { xr.finished = true; MQ.save(true); }
        render();
        window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
        return;
      }
      submit();
    });
    if (!coarse) setTimeout(() => ans.focus({ preventScroll: true }), 30);
  };

  const renderExplainDone = () => {
    const r = xr, u = r.unit;
    const avg = r.done.length ? r.done.reduce((s, d) => s + d.score, 0) / r.done.length : 0;
    const good = avg >= 2.5;
    if (good) { sfx.win(); confetti(); }
    const uids = u ? [u.id] : [...new Set(r.items.map((q) => q.unit))];
    $("#view").innerHTML = `
      <section class="results" style="--h:${u ? u.hue : "var(--accent)"}">
        <div class="res-mascot">${V.cubo(good ? "star" : "happy", 110)}</div>
        <p class="eyebrow">${esc(r.title)}</p>
        <h1>${good ? "Super clear thinking!" : avg >= 1.5 ? "Your explanations are getting stronger!" : "Explaining takes practice. You're building it!"}</h1>
        <div class="res-nums">
          <div><span class="big-n">${r.done.filter((d) => d.ok).length}/${r.done.length}</span><span class="muted">answers right</span></div>
          <div><span class="big-n">${avg.toFixed(1)}</span><span class="muted">explanation score (of 3)</span></div>
          <div><span class="big-n">+${r.xp}</span><span class="muted">XP</span></div>
        </div>
        <p class="advice">${icon("bulb")} A great explanation says <b>what you did</b>, <b>why you did it</b>, and <b>what your numbers mean</b>, with a labeled drawing.</p>
        <div class="btnrow center">
          <button type="button" class="btn primary" data-act="explain:${uids.join(",")}">${icon("redo")} 3 more problems</button>
          <button type="button" class="btn ghost" data-go="${u ? `unit/${u.id}` : "home"}">${u ? "Back to unit" : "Home"}</button>
        </div>
      </section>
      <section class="panel"><h2>Your explanations</h2><ol class="misses">${r.done.map((d) => `<li><div class="mq">${d.q.prompt}</div><p class="small">${d.ok ? `${icon("check")} Answer right` : "Answer not right yet"} · ${meterX(d.score)} · ${d.tries} tr${d.tries === 1 ? "y" : "ies"}${d.by === "self" ? " · self-checked" : ""}</p></li>`).join("")}</ol></section>`;
  };

  const explainPanel = (u) => {
    const best = (S().explain || {}).best || {};
    const rows = (MQ.explainBank[u.id] || []).map((t) => {
      const b = best[`${u.id}.${t.id}`];
      return `<li class="grow"><span class="gname">${esc(t.title)}<span class="muted small">${b == null ? "Not tried yet" : `Best explanation: ${b} of 3`}</span></span>${b == null ? `<span class="pill none">New</span>` : meterX(b)}<button type="button" class="btn sm ghost" data-act="explain:${u.id}:${t.id}">Try it</button></li>`;
    }).join("");
    return `<section class="panel xpanel" style="--h:${u.hue}"><div class="sec-head"><h2>${icon("chat")} Explain your thinking</h2><button type="button" class="btn sm primary" data-act="explain:${u.id}">Start 3 problems</button></div>
      <p class="muted small">Type your answer, draw a model, and explain each step in words. ${aiOK ? "Cubo reads your work and tells you how to make your explanation stronger." : "You'll check your work with Cubo's checklist."}</p>
      <ul class="gym">${rows}</ul></section>`;
  };

  /* ---------------- PARENT ---------------- */
  let resetArm = false;
  const renderParent = () => {
    const st = S();
    const totalLessons = MQ.units.reduce((s, u) => s + u.lessons.length, 0);
    const doneLessons = Object.keys(st.lessons).length;
    const totalStars = MQ.units.reduce((s, u) => s + MQ.unitStars(u.id), 0);
    const acc = st.total ? Math.round((st.correct / st.total) * 100) : null;
    let siteKey = false;
    try { siteKey = !!localStorage.getItem("cubo-site-key"); } catch (e) { /* storage unavailable */ }
    // last 14 days activity
    const days = [];
    for (let i = 13; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); const k = MQ.dayKey(d); days.push({ k, d, ...(st.log[k] || { q: 0, c: 0 }) }); }
    const activeDays = days.filter((d) => d.q > 0).length;
    const maxQ = Math.max(10, ...days.map((d) => d.q));
    const W = 560, H = 150, bw = W / 14;
    const bars = days.map((d, i) => {
      const h = d.q ? Math.max(4, (d.q / maxQ) * (H - 28)) : 0;
      const x = i * bw + 6, y = H - 22 - h;
      const lab = d.d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
      return `<g class="bar" tabindex="0" data-tip="${esc(lab)}: ${d.q} question${d.q === 1 ? "" : "s"}${d.q ? `, ${Math.round((d.c / d.q) * 100)}% right first try` : ""}">
        <rect x="${i * bw}" y="0" width="${bw}" height="${H - 22}" class="hit"/>
        ${h ? `<path d="M${x} ${H - 22} V${y + 4} q0 -4 4 -4 H${x + bw - 16} q4 0 4 4 V${H - 22} Z" class="barfill"/>` : `<rect x="${x}" y="${H - 24}" width="${bw - 12}" height="2" class="barzero"/>`}
        ${i % 2 === 1 || i === 13 ? V.text(i * bw + bw / 2, H - 8, d.d.toLocaleDateString("en-US", { month: "numeric", day: "numeric" }), "lbl sm") : ""}
      </g>`;
    }).join("");
    const chart = `<svg viewBox="0 0 ${W} ${H}" class="actchart" role="img" aria-label="Questions answered per day, last 14 days"><line x1="0" y1="${H - 22}" x2="${W}" y2="${H - 22}" class="axis"/>${bars}</svg>`;
    const weak = Object.keys(st.skills).filter((k) => MQ.skills[k]).map((k) => ({ k, m: MQ.mastery(k) })).filter((x) => x.m != null && x.m < 0.85).sort((a, b) => a.m - b.m).slice(0, 8);
    const unitRows = MQ.units.map((u) => `<tr><th scope="row"><span class="sw" style="--h:${u.hue}"></span>Unit ${u.n} · ${esc(u.short)}</th><td class="num">${MQ.lessonsDone(u)}/${u.lessons.length}</td>${[1, 2, 3, 4, 5].map((L) => { const t = MQ.test(u.id, L); return `<td class="num lvcell">${t ? `${"★".repeat(t.stars)}${"☆".repeat(3 - t.stars)}<span class="muted small">${Math.round(t.best * 100)}%</span>` : `<span class="muted">—</span>`}</td>`; }).join("")}<td>${meter(MQ.unitProgress(u), u.hue, `Unit ${u.n}`)}</td></tr>`).join("");
    const ex = st.explain || { n: 0, recent: [] };
    const sketches = loadSketches();
    const exAvg = ex.recent.length ? ex.recent.reduce((a, r) => a + r.score, 0) / ex.recent.length : null;
    const exRows = ex.recent.slice(0, 12).map((r) => {
      const uu = MQ.unitById(r.unit), img = sketches[r.id];
      return `<li class="xrep">
        <div class="xrep-head"><span class="muted small">${new Date(r.t).toLocaleDateString("en-US", { month: "short", day: "numeric" })} · ${uu ? `Unit ${uu.n}` : ""} · ${r.tries} tr${r.tries === 1 ? "y" : "ies"}${r.by === "self" ? " · <b>self-checked, please review</b>" : " · checked by Cubo"}</span>${meterX(r.score)}</div>
        <p class="small"><b>Problem:</b> ${esc(r.q)}</p>
        <p class="small"><b>Answer given:</b> ${esc(r.given)} ${r.ok ? `<span class="pill good">${icon("check")}right</span>` : `<span class="pill crit">not right</span>`} <span class="muted">· Correct: ${esc(r.answer)}</span></p>
        <div class="xrep-body">${img && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(img) ? `<img src="${img}" alt="Drawing for this problem" class="xrep-img" loading="lazy">` : ""}
          <div><p class="small"><b>Explanation:</b> ${esc(r.text)}</p>${r.labels && r.labels.length ? `<p class="small muted">Labels on the drawing: ${esc(r.labels.join(", "))}</p>` : ""}
          ${r.praise ? `<p class="small"><b>Cubo noticed:</b> ${esc(r.praise)}</p>` : ""}${r.next && r.score < 3 ? `<p class="small"><b>Next step:</b> ${esc(r.next)}</p>` : ""}</div></div>
      </li>`;
    }).join("");
    const mistakes = st.mistakes.slice(0, 15).map((m) => { const s = MQ.skills[m.skill]; return `<tr><td class="nowrap">${new Date(m.t).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</td><td>${s ? `U${s.unit.n} · ${esc(s.name)}` : ""}</td><td>${esc(m.q)}</td><td>${esc(m.given)}</td><td><b>${esc(m.answer)}</b></td></tr>`; }).join("");
    $("#view").innerHTML = `
      <section class="parent">
        <button type="button" class="back" data-go="home">${icon("back")} Back to the app</button>
        <p class="eyebrow">For grown-ups</p>
        <h1>Progress report${st.name ? ` for ${esc(st.name)}` : ""}</h1>
        <div class="tiles">
          <div class="tile"><span class="tv">${U.num(st.total)}</span><span class="tl">questions answered</span></div>
          <div class="tile"><span class="tv">${acc == null ? "—" : acc + "%"}</span><span class="tl">right on the first try</span></div>
          <div class="tile"><span class="tv">${doneLessons}/${totalLessons}</span><span class="tl">lessons finished</span></div>
          <div class="tile"><span class="tv">${totalStars}/${MQ.units.length * 15}</span><span class="tl">test stars earned</span></div>
          <div class="tile"><span class="tv">${MQ.currentStreak()}</span><span class="tl">day streak · ${activeDays} of last 14 days active</span></div>
        </div>
      </section>
      <section class="panel"><h2>Activity, last 14 days</h2><p class="muted small">Questions answered each day. Hover or tap a bar for details.</p>
        <div class="chartwrap">${chart}<div class="ctip" hidden></div></div>
        <details><summary>Show as a table</summary><div class="tbl-wrap"><table class="tbl small"><thead><tr><th>Day</th><th class="num">Questions</th><th class="num">Right first try</th></tr></thead><tbody>${days.map((d) => `<tr><td>${d.d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}</td><td class="num">${d.q}</td><td class="num">${d.c}</td></tr>`).join("")}</tbody></table></div></details>
      </section>
      <section class="panel"><h2>Skills that need attention</h2>
        ${weak.length ? `<ul class="gym">${weak.map(({ k, m }) => `<li class="grow"><span class="gname">${esc(MQ.skills[k].name)}<span class="muted small">Unit ${MQ.skills[k].unit.n} · last ${Math.min(10, st.skills[k].r.length)} tries: ${Math.round(m * 100)}% right first try</span></span>${statusPill(m)}<button type="button" class="btn sm ghost" data-act="practice:${k}">Practice</button></li>`).join("")}</ul>`
          : `<p class="empty">${st.total < 10 ? "Not enough answers yet. Skills show up here after 3 or more tries." : "Nothing flagged. Every practiced skill is at 85% or better on recent tries."}</p>`}
      </section>
      <section class="panel"><h2>Units</h2><div class="tbl-wrap"><table class="tbl units-t"><thead><tr><th>Unit</th><th class="num">Lessons</th>${MQ.LEVELS.map((l) => `<th class="num">L${l.L}</th>`).join("")}<th>Progress</th></tr></thead><tbody>${unitRows}</tbody></table></div></section>
      <section class="panel"><h2>Written explanations</h2>
        <p class="muted small">${ex.n ? `${ex.n} explained problem${ex.n === 1 ? "" : "s"}${exAvg != null ? ` · average explanation score ${exAvg.toFixed(1)} of 3 (last ${ex.recent.length})` : ""}. Drawings are kept on the device where they were made.` : "Nothing yet. Explain-it problems are on the home screen and on each unit page."}</p>
        ${exRows ? `<ol class="xreps">${exRows}</ol>` : ""}
        <details><summary>How explanations are scored</summary><ul class="small"><li><b>0</b> no real explanation, or only repeats the answer</li><li><b>1</b> some reasoning, but key steps missing or wrong</li><li><b>2</b> correct reasoning with a gap (a skipped step, a vague "I just knew", an unlabeled drawing)</li><li><b>3</b> clear and complete; numbers tied to what they mean; drawing labeled when asked</li></ul><p class="small muted">Cubo's checker is an AI and can misjudge. Reading his explanations with him, and asking "how do you know?", is the best practice of all.</p></details>
      </section>
      ${paperReport()}
      <section class="panel"><h2>Recent mistakes</h2>${mistakes ? `<div class="tbl-wrap"><table class="tbl small"><thead><tr><th>When</th><th>Skill</th><th>Question</th><th>Answered</th><th>Correct</th></tr></thead><tbody>${mistakes}</tbody></table></div>` : `<p class="empty">No mistakes recorded yet.</p>`}</section>
      <section class="panel guide"><h2>How this app works</h2>
        <ul>
          <li><b>Units follow the Illustrative Mathematics Grade 5 order.</b> Use "In class we're on" on the home screen so "Up next" follows the class.</li>
          <li><b>Lessons</b> explain each idea with pictures and interactive models, with quick checks along the way.</li>
          <li><b>Test ladder:</b> 5 levels per unit (Warm-up → Boss). 80% unlocks the next level. Every attempt generates new questions, so retrying gives fresh practice.</li>
          <li><b>No multiple choice.</b> Every question has three parts: type the answer (a number, an expression, a word or a point), picture it, and explain in words. The page checks the answer. Cubo (Claude) scores the explanation 0–3 and gives one tip. An explanation that scores 2 or more counts as solved; below that, your child revises it, up to 3 tries.</li>
          <li><b>The picture fades as skill grows.</b> Each skill starts at <b>Draw it</b> (labeled drawing expected). After 3 explanations averaging 2+, it moves to <b>Sketch it</b> (drawing optional). After 5 strong ones in a row, it moves to <b>See it</b>: no drawing, just one or two sentences describing the model he pictures (a tape diagram, layers of cubes, an area model…). If scores slip, the skill drops back. The goal is to see the model in his head as he reads the question.</li>
          <li><b>When an answer is wrong:</b> first a hint (the explanation isn't graded yet), then the full worked solution and the picture to use. Missed questions can be redone right away with "Fix my mistakes".</li>
          <li><b>Daily warm-up:</b> 5 mixed questions weighted toward weaker skills. That's spaced review, which helps memory most.</li>
          <li><b>Explain it:</b> longer "deep" problems (${Object.values(MQ.explainBank).reduce((n, l) => n + l.length, 0)} kinds), each with a typed answer, a drawing pad and a written explanation. Cubo (Claude) scores the explanation 0–3 and suggests one thing to improve; your child can revise up to 3 times. Outside the Claude app, your child checks the work against a checklist instead.</li>
          <li><b>A good routine:</b> warm-up (5 min) + one lesson or one test level (15 min), 4–5 days a week.</li>
          <li><b>Progress</b> is saved in this browser${MQ.cloud.status === "synced" ? " and to this Claude account, so it follows you across devices" : ""}.</li>
        </ul>
      </section>
      <section class="panel"><h2>Settings</h2>
        <div class="settings">
          <label for="set-name">Child's name<input id="set-name" class="txt" maxlength="20" value="${esc(st.name)}" autocomplete="off"></label>
          <label class="check"><input type="checkbox" id="set-sound" ${st.sound ? "checked" : ""}> Sound effects</label>
          ${siteKey ? `<div class="reset"><p class="muted small">This device remembers the website password.</p><button type="button" class="btn ghost" data-forget>Forget the password on this device</button></div>` : ""}
          <div class="reset">${resetArm ? `<p><b>Erase all progress?</b> Lessons, stars, XP and badges will be gone. This can't be undone.</p><div class="btnrow"><button type="button" class="btn ghost" data-reset-no>Cancel</button><button type="button" class="btn danger" data-reset-yes>Erase everything</button></div>` : `<button type="button" class="btn ghost" data-reset>Reset progress…</button>`}</div>
        </div>
      </section>`;
    // chart tooltip
    const tip = $(".ctip"), wrap = $(".chartwrap");
    $$(".bar", wrap).forEach((b) => {
      const show = () => { const r = b.getBoundingClientRect(), w = wrap.getBoundingClientRect(); tip.textContent = b.dataset.tip; tip.hidden = false; tip.style.left = `${Math.min(w.width - 180, Math.max(0, r.left - w.left + r.width / 2 - 90))}px`; };
      b.addEventListener("mouseenter", show); b.addEventListener("focus", show); b.addEventListener("click", show);
      b.addEventListener("mouseleave", () => (tip.hidden = true)); b.addEventListener("blur", () => (tip.hidden = true));
    });
    $("#set-name").addEventListener("change", (e) => { S().name = e.target.value.trim().slice(0, 20); MQ.save(); toast("Name saved"); });
    $("#set-sound").addEventListener("change", (e) => { S().sound = e.target.checked; MQ.save(); renderTop(); });
    const fg = $("[data-forget]");
    if (fg) fg.addEventListener("click", () => { try { localStorage.removeItem("cubo-site-key"); } catch (e) { /* ignore */ } toast("This device will ask for the password next time."); renderParent(); });
    const rs = $("[data-reset]"); if (rs) rs.addEventListener("click", () => { resetArm = true; renderParent(); });
    const rn = $("[data-reset-no]"); if (rn) rn.addEventListener("click", () => { resetArm = false; renderParent(); });
    const ry = $("[data-reset-yes]"); if (ry) ry.addEventListener("click", () => { resetArm = false; MQ.resetAll(); toast("Progress erased"); renderParent(); });
  };

  const paperReport = () => {
    const p = S().paper;
    if (!p || !p.n) return `<section class="panel"><h2>Paper practice (3-digit × 2-digit)</h2><p class="empty">Nothing yet. It's on the home screen: your child works the problem by hand on the screen and Cubo reads the paper.</p></section>`;
    const th = MQ.paperThumbs();
    const rows = p.recent.slice(0, 10).map((r) => {
      const img = th[r.id];
      return `<li class="xrep"><div class="xrep-head"><b>${U.num(r.a)} × ${r.b}</b><span class="pill ${r.first ? "good" : r.ok ? "warn" : "crit"}">${r.first ? "Right first check" : r.ok ? `Fixed after ${r.tries} checks` : "Needed the worked answer"}</span><span class="muted small">${new Date(r.t).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span></div>
        ${img && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(img) ? `<div class="xrep-body"><img src="${img}" alt="Handwritten work for ${r.a} times ${r.b}" class="xrep-img lm-thumb" loading="lazy"></div>` : ""}</li>`;
    }).join("");
    return `<section class="panel"><h2>Paper practice (3-digit × 2-digit)</h2>
      <p class="muted small">${p.n} problem${p.n === 1 ? "" : "s"} · ${p.first} right on the first check (${Math.round((p.first / p.n) * 100)}%) · ${p.right} right in the end · best run ${p.best} in a row. Cubo (Claude) only reads the handwriting; the page itself checks each row and finds the first slip. Handwriting can be misread, so your child can correct what Cubo read. Pictures of the work stay on the device where they were made.</p>
      <ol class="xreps">${rows}</ol></section>`;
  };

  /* ---------------- global events ---------------- */
  document.addEventListener("click", (e) => {
    const g = e.target.closest("[data-go]");
    if (g) { e.preventDefault(); go(g.dataset.go); return; }
    const a = e.target.closest("[data-act]");
    if (a) {
      const [k, x, y] = a.dataset.act.split(":");
      if (k === "test") startTest(x, +y);
      else if (k === "practice") startPractice(x);
      else if (k === "daily") startDaily();
      else if (k === "fix" && results) startFix(results.misses, results.unit);
      else if (k === "explain") {
        if (x === "home") {
          const st = S();
          const uids = st.focus ? [st.focus] : MQ.touchedUnits().map((uu) => uu.id);
          const one = uids.length === 1 ? MQ.unitById(uids[0]) : null;
          startExplain(uids, one ? `Explain it · Unit ${one.n}` : "Explain it · Mixed", one);
        } else {
          const uids = x.split(","), one = uids.length === 1 ? MQ.unitById(uids[0]) : null;
          startExplain(uids, one ? `Explain it · Unit ${one.n}` : "Explain it · Mixed", one, y);
        }
      }
      else if (a.dataset.act.startsWith("lesson/")) go(a.dataset.act);
      return;
    }
    if (e.target.closest("[data-sound]")) { S().sound = !S().sound; MQ.save(); renderTop(); }
  });
  document.addEventListener("submit", (e) => {
    if (e.target.matches("[data-nameform]")) {
      e.preventDefault();
      const v = $("#kidname").value.trim().slice(0, 20);
      if (v) { S().name = v; MQ.save(); render(); toast(`Nice to meet you, ${esc(v)}!`); }
    }
  });
  document.addEventListener("change", (e) => {
    if (e.target.matches("[data-focus]")) { S().focus = e.target.value || null; MQ.save(); renderHome(); }
  });
  MQ.onState((why) => {
    if (why === "reload") { if (route !== "quiz" && route !== "explain") render(); else renderTop(); }
    if (why === "cloud") renderTop();
  });

  /* ---------------- boot ---------------- */
  const start = (data) => {
    $("#brand").innerHTML = `${V.cubo("happy", 40)}<span>Cubo's Math Lab</span>`;
    const r = data && data.route;
    route = r && !/^(quiz|results|explain)/.test(r) ? r : "home";
    render();
    MQ.initCloud();
  };
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => ({ route: /^(quiz|results|explain)/.test(route) ? "home" : route }));
  if (hot && hot.ready) hot.ready(start);
  else start((hot && hot.data) || {});
})();
