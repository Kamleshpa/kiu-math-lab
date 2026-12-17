/* Paper practice: multi-digit multiplication worked by hand, the way it's done on paper.
   The problem is printed on graph paper; the child writes carries, both partial-product rows and the sum
   with a finger (or stylus). Claude reads the handwriting (only transcribes it, never solves); the page
   itself works out which step went wrong, so the feedback is exact even when Claude can't do arithmetic.
   MQ.paperPad(host, opts), MQ.lmDiagnose(a, b, read, level), MQ.lmSolutionHTML(a, b), MQ.renderPaper() */
(function () {
  const MQ = window.MQ;
  const U = MQ.U;

  /* ---------------- the math ---------------- */
  const PLACES = ["ones", "tens", "hundreds", "thousands", "ten-thousands", "hundred-thousands"];
  const digitsOf = (s) => String(s == null ? "" : s).replace(/[^0-9]/g, "");
  // a × one digit, step by step from the ones place: what's multiplied, the carry in, what's written, the carry out
  const mulSteps = (a, d) => {
    const ad = String(a).split("").reverse().map(Number);
    const out = [];
    let carry = 0;
    ad.forEach((x, i) => {
      const prod = x * d, total = prod + carry;
      out.push({ i, x, d, prod, carryIn: carry, total, write: total % 10, carryOut: Math.floor(total / 10) });
      carry = Math.floor(total / 10);
    });
    if (carry) out.push({ i: ad.length, last: true, carryIn: carry, write: carry });
    return out;
  };
  const addCarries = (x, y) => {
    const A = String(x).split("").reverse().map(Number), B = String(y).split("").reverse().map(Number);
    const n = Math.max(A.length, B.length), res = [];
    let c = 0;
    for (let i = 0; i < n; i++) { const s = (A[i] || 0) + (B[i] || 0) + c; res.push({ i, a: A[i] || 0, b: B[i] || 0, carryIn: c, sum: s, write: s % 10 }); c = Math.floor(s / 10); }
    if (c) res.push({ i: n, last: true, carryIn: c, write: c });
    return res;
  };
  // first place (from the right) where two numbers differ
  const firstDiff = (got, want) => {
    const g = String(got).split("").reverse(), w = String(want).split("").reverse();
    for (let i = 0; i < Math.max(g.length, w.length); i++) if (g[i] !== w[i]) return i;
    return -1;
  };

  MQ.lmMake = (big = 3, small = 2) => {
    // avoid "too easy" problems: no 0 or 1 in the bottom number, and at least two carries overall
    for (let k = 0; k < 200; k++) {
      const a = U.ri(10 ** (big - 1) + 1, 10 ** big - 1);
      const b = U.ri(10 ** (small - 1) + 1, 10 ** small - 1);
      const bd = String(b).split("").map(Number);
      if (bd.some((d) => d < 2) || a % 10 === 0 || a % 100 === 0) continue;
      const carries = bd.reduce((n, d) => n + mulSteps(a, d).filter((s) => !s.last && s.carryOut).length, 0);
      if (carries < 3) continue;
      return { a, b };
    }
    return { a: 476, b: 38 };
  };

  /* Turn Claude's transcription into a verdict. level 1: say where to look; level 2: also show that step.
     read: { row1, row2, row2Shifted, final, legible } (strings of digits as written) */
  MQ.lmDiagnose = (a, b, read, level = 1) => {
    const o = b % 10, t = Math.floor(b / 10), p1 = a * o, p2 = a * t * 10, ans = a * b;
    const r1 = digitsOf(read.row1), r2 = digitsOf(read.row2), f = digitsOf(read.final);
    const out = { ok: f === String(ans), final: f, ans, p1, p2, steps: [], where: null, msg: "", detail: "", showWork: true };
    const place = (i) => PLACES[i] || "next";
    const p2ok = r2 === String(p2) || (r2 === String(a * t) && read.row2Shifted !== false);
    out.steps.push({ id: "row1", label: `Row 1: ${a} × ${o}`, ok: r1 === String(p1), seen: !!r1 });
    out.steps.push({ id: "row2", label: `Row 2: ${a} × ${t}0`, ok: p2ok, seen: !!r2 });
    const r2v = r2 ? (r2 === String(a * t) && read.row2Shifted !== false ? Number(r2) * 10 : Number(r2)) : 0;
    const addOK = !!f && !!r1 && !!r2 && Number(f) === Number(r1) + r2v;
    out.steps.push({ id: "add", label: "Add the two rows", ok: addOK, seen: !!f });

    if (!r1 && !r2) out.showWork = false;
    if (out.ok) {
      if (!out.showWork) { out.where = "nowork"; out.msg = "Right answer! Next time show both rows of your work, like on paper, so you can check each step."; }
      return out;
    }
    if (!f) { out.where = "nofinal"; out.msg = r1 && r2 ? "Almost done: add your two rows and write the answer under a line." : "Cubo can't find your answer yet. Write each step on the paper, then your answer at the bottom."; return out; }
    if (!out.showWork) { out.where = "nowork"; out.msg = `Not quite. Work it out on the paper: first ${a} × ${o}, then ${a} × ${t}0, then add the two rows.`; return out; }

    if (r1 !== String(p1)) {
      const i = firstDiff(r1, p1), s = mulSteps(a, o)[i];
      out.where = "row1";
      out.msg = `Check the <b>${place(i)} place</b> of your first row (${a} × ${o}).${s && !s.last && s.carryIn ? " Did you add the carry?" : ""}`;
      if (s) out.detail = s.last ? `The last carry, ${s.carryIn}, gets written at the front.` : `${s.x} × ${o} = ${s.prod}${s.carryIn ? `, plus the carry ${s.carryIn} makes ${s.total}` : ""}. Write ${s.write}${s.carryOut ? ` and carry ${s.carryOut}` : ""}.`;
    } else if (!p2ok) {
      if (r2 === String(a * t)) {
        out.where = "zero";
        out.msg = `In the second row you are multiplying by <b>${t} tens</b>, not ${t}. Start that row with a <b>0</b> in the ones place, then write ${a} × ${t}.`;
        out.detail = `${a} × ${t}0 = ${p2}. The 0 holds the ones place, so every digit moves one place left.`;
      } else {
        const want = r2.length && r2.endsWith("0") ? String(p2) : String(a * t);
        const i = firstDiff(r2, want), off = want === String(p2) ? 1 : 0, s = mulSteps(a, t)[i - off];
        out.where = "row2";
        out.msg = `Check the <b>${place(i)} place</b> of your second row (${a} × ${t}0).${!r2.endsWith("0") && read.row2Shifted === false ? " And remember the 0 in the ones place." : s && !s.last && s.carryIn ? " Did you add the carry?" : ""}`;
        if (s) out.detail = s.last ? `The last carry, ${s.carryIn}, gets written at the front.` : `${s.x} × ${t} = ${s.prod}${s.carryIn ? `, plus the carry ${s.carryIn} makes ${s.total}` : ""}. Write ${s.write}${s.carryOut ? ` and carry ${s.carryOut}` : ""}.`;
        if (s && s.i === 0 && !s.last) out.detail = `Start with the 0. Then ${s.x} × ${t} = ${s.prod}${s.carryOut ? `: write ${s.write} and carry ${s.carryOut}` : ""}.`;
      }
    } else {
      const want = Number(r1) + r2v, i = firstDiff(f, want), s = addCarries(Number(r1), r2v)[i];
      out.where = "add";
      out.msg = `Your two rows are right! The slip is in the adding. Check the <b>${place(i)} column</b>.${s && s.carryIn ? " Did you add the carry?" : ""}`;
      if (s) out.detail = s.last ? `The last carry, ${s.carryIn}, goes at the front.` : `${s.a} + ${s.b}${s.carryIn ? ` + ${s.carryIn} (carry)` : ""} = ${s.sum}. Write ${s.write}${s.sum > 9 ? ` and carry ${Math.floor(s.sum / 10)}` : ""}.`;
    }
    if (level < 2) out.detail = "";
    return out;
  };

  /* The worked solution, laid out in columns like on paper */
  MQ.lmSolutionHTML = (a, b) => {
    const o = b % 10, t = Math.floor(b / 10), p1 = a * o, p2 = a * t * 10, ans = a * b;
    const W = String(ans).length + 1; // digit columns
    const cells = (str, cls = "", lastCls) => {
      const s = String(str).padStart(W, " ").slice(-W);
      return s.split("").map((ch, i) => `<span class="${ch === " " ? "e" : i === W - 1 && lastCls ? lastCls : cls}">${ch === " " ? "" : ch}</span>`).join("");
    };
    const carryRow = (steps, shift) => {
      const arr = Array(W).fill("");
      steps.forEach((s) => { if (!s.last && s.carryOut && s.i < String(a).length - 1) { const col = W - 1 - (s.i + 1 + shift); if (col >= 0) arr[col] = String(s.carryOut); } });
      return arr.map((c) => `<span class="${c ? "cy" : "e"}">${c}</span>`).join("");
    };
    const addRow = () => {
      const arr = Array(W).fill("");
      addCarries(p1, p2).forEach((s, k, all) => { const nx = all[k + 1]; if (nx && nx.carryIn) { const col = W - 1 - (s.i + 1); if (col >= 0) arr[col] = String(nx.carryIn); } });
      return arr.map((c) => `<span class="${c ? "cy add" : "e"}">${c}</span>`).join("");
    };
    const row = (op, inner, cls = "") => `<div class="lm-r ${cls}"><span class="op">${op}</span>${inner}</div>`;
    return `<div class="lm-sol" style="--cols:${W + 1}" role="img" aria-label="${a} times ${b}: ${a} times ${o} is ${p1}, ${a} times ${t}0 is ${p2}, and ${p1} plus ${p2} is ${ans}.">
      ${row("", carryRow(mulSteps(a, t), 0), "c c2")}
      ${row("", carryRow(mulSteps(a, o), 0), "c c1")}
      ${row("", cells(a))}
      ${row("×", cells(b), "rule")}
      ${row("", addRow(), "c c3")}
      ${row("", cells(p1, "p1"))}
      ${row("+", cells(p2, "p2", "z"), "rule")}
      ${row("", cells(ans, "fa"))}
    </div>
    <ul class="lm-key small">
      <li><span class="cy">small</span> carries for × ${o}</li>
      <li><span class="cy c2k">small</span> carries for × ${t}0</li>
      <li><span class="z">0</span> holds the ones place in row 2</li>
      <li><span class="cy add">small</span> carries when adding</li>
    </ul>`;
  };

  /* ---------------- the paper ---------------- */
  const C = 56; // logical cell size
  const INK = [{ c: "#1d2433", n: "Pencil" }, { c: "#d03b3b", n: "Red" }];
  const ico = (p) => `<svg viewBox="0 0 24 24" class="ico" aria-hidden="true">${p}</svg>`;
  const PRINT = (s) => `600 ${s}px Lexend, "Segoe UI", system-ui, sans-serif`;
  const distSeg = (p, a, b) => {
    const dx = b.x - a.x, dy = b.y - a.y, L = dx * dx + dy * dy;
    let t = L ? ((p.x - a.x) * dx + (p.y - a.y) * dy) / L : 0;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
  };

  // layout: column 1 holds × and +, digit columns end at LAST. Rows: 0-1 carries, 2 top number, 3 bottom number.
  MQ.paperPad = function (host, opts) {
    const wide = host.clientWidth >= 620;
    const COLS = wide ? 14 : 9, ROWS = 11, LAST = 7, LW = COLS * C, LH = ROWS * C;
    const { a, b } = opts;
    host.innerHTML = `
      <div class="pp">
        <div class="pp-bar" role="toolbar" aria-label="Writing tools">
          ${INK.map((k, i) => `<button type="button" class="sk-btn" data-ink="${i}" aria-pressed="false"><span class="pp-dot" style="--c:${k.c}"></span><span>${k.n}</span></button>`).join("")}
          <button type="button" class="sk-btn" data-erase aria-pressed="false">${ico(`<path d="M8 20h12 M4 15l9-9 6 6-7 7H8z M9 10l6 6"/>`)}<span>Eraser</span></button>
          <span class="pp-sp"></span>
          <button type="button" class="sk-btn" data-undo disabled>${ico(`<path d="M9 7 4 12l5 5 M4 12h11a5 5 0 0 1 0 10h-2"/>`)}<span>Undo</span></button>
          <button type="button" class="sk-btn" data-clear disabled>${ico(`<path d="M5 7h14 M9 7V4h6v3 M7 7l1 13h8l1-13"/>`)}<span>Start over</span></button>
        </div>
        <div class="pp-stage"><canvas class="pp-canvas" aria-label="Paper. The problem ${a} times ${b} is printed at the top. Write your work with your finger."></canvas></div>
      </div>`;
    const cv = host.querySelector("canvas"), ctx = cv.getContext("2d");
    let strokes = [], hist = [], cur = null, ink = 0, erasing = false, erasedThisDrag = false, activeId = null, sawPen = false, locked = false;

    const paint = (g, scale, forExport) => {
      g.setTransform(scale, 0, 0, scale, 0, 0);
      g.fillStyle = "#fffdf7"; g.fillRect(0, 0, LW, LH);
      // graph paper
      g.strokeStyle = "rgba(47, 95, 170, 0.16)"; g.lineWidth = 1;
      g.beginPath();
      for (let x = C; x < LW; x += C) { g.moveTo(x, 0); g.lineTo(x, LH); }
      for (let y = C; y < LH; y += C) { g.moveTo(0, y); g.lineTo(LW, y); }
      g.stroke();
      if (wide) {
        g.strokeStyle = "rgba(47, 95, 170, 0.45)"; g.setLineDash([8, 8]); g.lineWidth = 2;
        g.beginPath(); g.moveTo(9 * C, 0); g.lineTo(9 * C, LH); g.stroke(); g.setLineDash([]);
        g.fillStyle = "rgba(47, 95, 170, 0.55)"; g.font = PRINT(18); g.textBaseline = "top";
        g.fillText("Scratch space", 9 * C + 12, 10);
      }
      // the printed problem
      g.fillStyle = "#3b4256"; g.font = PRINT(C * 0.6); g.textAlign = "center"; g.textBaseline = "middle";
      const put = (str, row) => String(str).split("").reverse().forEach((ch, i) => g.fillText(ch, (LAST - i + 0.5) * C, (row + 0.54) * C));
      put(a, 2); put(b, 3);
      g.fillText("×", 1.5 * C, 3.54 * C);
      g.strokeStyle = "#3b4256"; g.lineWidth = 3;
      g.beginPath(); g.moveTo(1 * C + 6, 4 * C); g.lineTo((LAST + 1) * C - 4, 4 * C); g.stroke();
      g.textAlign = "start";
      if (!forExport) {
        g.fillStyle = "rgba(47, 95, 170, 0.5)"; g.font = PRINT(15); g.textBaseline = "middle";
        g.fillText("carries", 6, 1 * C);
      }
      // handwriting
      const all = cur && cur.p ? strokes.concat([cur]) : strokes;
      all.forEach((s) => {
        g.strokeStyle = s.c; g.lineWidth = s.w; g.lineCap = "round"; g.lineJoin = "round";
        g.beginPath();
        const p = s.p;
        g.moveTo(p[0].x, p[0].y);
        if (p.length === 1) g.lineTo(p[0].x + 0.1, p[0].y);
        else if (p.length === 2) g.lineTo(p[1].x, p[1].y);
        else {
          for (let i = 1; i < p.length - 1; i++) g.quadraticCurveTo(p[i].x, p[i].y, (p[i].x + p[i + 1].x) / 2, (p[i].y + p[i + 1].y) / 2);
          g.lineTo(p[p.length - 1].x, p[p.length - 1].y);
        }
        g.stroke();
      });
    };
    const redraw = () => paint(ctx, cv.width / LW, false);
    const fit = () => {
      const r = cv.getBoundingClientRect();
      if (!r.width) return;
      const dpr = Math.min(3, window.devicePixelRatio || 1);
      const w = Math.round(r.width * dpr), h = Math.round(r.width * (LH / LW) * dpr);
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      redraw();
    };
    cv.style.aspectRatio = `${LW} / ${LH}`;
    const ro = window.ResizeObserver ? new ResizeObserver(fit) : null;
    if (ro) ro.observe(cv); else window.addEventListener("resize", fit);
    requestAnimationFrame(fit);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(redraw);

    const changed = () => {
      host.querySelector("[data-undo]").disabled = !hist.length || locked;
      host.querySelector("[data-clear]").disabled = !strokes.length || locked;
      if (opts.onChange) opts.onChange();
    };
    const snap = () => { hist.push(strokes.slice()); if (hist.length > 80) hist.shift(); };
    const pt = (e) => {
      const r = cv.getBoundingClientRect();
      return { x: Math.round(((e.clientX - r.left) / r.width) * LW * 10) / 10, y: Math.round(((e.clientY - r.top) / r.height) * LH * 10) / 10 };
    };
    const eraseAt = (p) => {
      const keep = strokes.filter((s) => !s.p.some((q, i) => (i ? distSeg(p, s.p[i - 1], q) : Math.hypot(p.x - q.x, p.y - q.y)) < 16));
      if (keep.length !== strokes.length) { if (!erasedThisDrag) { snap(); erasedThisDrag = true; } strokes = keep; redraw(); changed(); }
    };
    cv.addEventListener("pointerdown", (e) => {
      if (locked || (e.button && e.button !== 0)) return;
      if (e.pointerType === "pen") sawPen = true;
      if (e.pointerType === "touch" && sawPen) return; // palm resting while using a stylus
      if (activeId !== null) return; // one finger at a time
      e.preventDefault();
      activeId = e.pointerId;
      try { cv.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
      const p = pt(e);
      if (erasing) { erasedThisDrag = false; cur = { erase: true }; eraseAt(p); return; }
      cur = { c: INK[ink].c, w: ink === 1 ? 3.6 : 4.4, p: [p] };
      redraw();
    });
    cv.addEventListener("pointermove", (e) => {
      if (!cur || e.pointerId !== activeId) return;
      e.preventDefault();
      const co = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
      const evs = co.length ? co : [e];
      if (cur.erase) { evs.forEach((ev) => eraseAt(pt(ev))); return; }
      evs.forEach((ev) => { const p = pt(ev), l = cur.p[cur.p.length - 1]; if (Math.hypot(p.x - l.x, p.y - l.y) > 1) cur.p.push(p); });
      redraw();
    });
    const end = (e) => {
      if (e && e.pointerId !== activeId) return;
      activeId = null;
      if (!cur) return;
      if (!cur.erase) { snap(); strokes.push(cur); }
      cur = null;
      redraw(); changed();
    };
    cv.addEventListener("pointerup", end);
    cv.addEventListener("pointercancel", end);
    cv.addEventListener("lostpointercapture", end);
    cv.addEventListener("touchstart", (e) => { if (!locked) e.preventDefault(); }, { passive: false }); // no scrolling or zooming while writing

    const setInk = (i) => {
      ink = i; erasing = false;
      host.querySelectorAll("[data-ink]").forEach((x) => x.setAttribute("aria-pressed", String(+x.dataset.ink === i)));
      host.querySelector("[data-erase]").setAttribute("aria-pressed", "false");
      cv.dataset.tool = "pen";
    };
    host.querySelectorAll("[data-ink]").forEach((x) => x.addEventListener("click", () => setInk(+x.dataset.ink)));
    host.querySelector("[data-erase]").addEventListener("click", (e) => {
      erasing = true;
      host.querySelectorAll("[data-ink]").forEach((x) => x.setAttribute("aria-pressed", "false"));
      e.currentTarget.setAttribute("aria-pressed", "true");
      cv.dataset.tool = "erase";
    });
    host.querySelector("[data-undo]").addEventListener("click", () => { if (hist.length) { strokes = hist.pop(); redraw(); changed(); } });
    host.querySelector("[data-clear]").addEventListener("click", () => { if (strokes.length) { snap(); strokes = []; redraw(); changed(); } });
    setInk(0);

    const render = (scale) => { const c = document.createElement("canvas"); c.width = Math.round(LW * scale); c.height = Math.round(LH * scale); paint(c.getContext("2d"), scale, true); return c; };
    return {
      count: () => strokes.length,
      toBlob: () => new Promise((res) => render(1.4).toBlob((bl) => res(bl), "image/png")),
      toThumb: (w = 420) => { try { return render(w / LW).toDataURL("image/jpeg", 0.75); } catch (e) { return ""; } },
      lock: (on) => { locked = on; host.classList.toggle("locked", on); changed(); },
      destroy: () => { if (ro) ro.disconnect(); },
    };
  };

  /* ---------------- reading the handwriting (Claude) ---------------- */
  const readPrompt = (a, b) => `You are reading a picture of a 4th grader's long multiplication, worked by hand on graph paper on a tablet with a finger, so the digits are rough.
The problem ${a} × ${b} is PRINTED in a gray typeface near the top (top number ${a}, then "× ${b}", then a printed line). EVERYTHING ELSE is the student's handwriting. Each grid box usually holds one digit. Ignore the light blue grid lines. The area on the right after the dashed line, if any, is scratch space: ignore it.

Your only job is to TRANSCRIBE what the student wrote. Do NOT solve the problem, do NOT fix mistakes, and do NOT guess what the answer "should" be: copy the digits exactly as written, even when they are wrong. Read each row right to left, box by box, using the columns of the printed numbers to line things up. Small digits above the printed numbers or above a row are carries: don't put carries into the rows.

Under the printed line there are usually two rows of work (partial products), then a hand-drawn line, then the final answer. Crossed-out digits don't count.

Reply with ONLY this JSON, no other text:
{"row1": "digits of the first row under the printed line, or \\"\\"",
 "row2": "digits of the second row, including a 0 at the end if the student wrote one, or \\"\\"",
 "row2Shifted": true if the second row's last digit sits one box to the LEFT of row 1's last digit, or if they wrote a 0 in row 1's last column; false if both rows end in the same column,
 "final": "digits of the final answer (the bottom row under the second line). If there is only one row of work, put it here and leave row1 and row2 empty.",
 "carries": "yes" | "some" | "none",
 "legible": true or false,
 "unclear": "describe any digit you were unsure about, like 'the 3rd digit of row 2 could be 4 or 9', or \\"\\"",
 "neatness": "one short, kind sentence to the student about how lined up and readable the columns are"}`;

  const readWork = async (sample, a, b, blob) => {
    const opts = { modelTier: "default", images: [blob] };
    let v;
    if (typeof sample.json === "function") v = await sample.json(readPrompt(a, b), opts);
    else { const res = await sample(readPrompt(a, b), opts); const m = String(res.text || "").match(/\{[\s\S]*\}/); v = m ? JSON.parse(m[0]) : null; }
    if (typeof v === "string") { const m = v.match(/\{[\s\S]*\}/); v = m ? JSON.parse(m[0]) : null; }
    if (!v || typeof v !== "object") throw Object.assign(new Error("unreadable"), { code: "unreadable" });
    const clip = (s, n) => String(s == null ? "" : s).slice(0, n);
    return { row1: digitsOf(v.row1).slice(0, 8), row2: digitsOf(v.row2).slice(0, 8), row2Shifted: v.row2Shifted !== false, final: digitsOf(v.final).slice(0, 8), carries: ["yes", "some", "none"].includes(v.carries) ? v.carries : "some", legible: v.legible !== false, unclear: clip(v.unclear, 200), neatness: clip(v.neatness, 200) };
  };

  /* ---------------- the screen ---------------- */
  const THUMBS = "cubo-paper-v1";
  const saveThumb = (id, url) => {
    if (!url) return;
    try { const all = JSON.parse(localStorage.getItem(THUMBS) || "{}"); all[id] = url; const ids = Object.keys(all); while (ids.length > 12) delete all[ids.shift()]; localStorage.setItem(THUMBS, JSON.stringify(all)); } catch (e) { /* storage full */ }
  };
  MQ.paperThumbs = () => { try { return JSON.parse(localStorage.getItem(THUMBS) || "{}"); } catch (e) { return {}; } };
  MQ.paperStats = () => {
    const st = MQ.state();
    st.paper = Object.assign({ n: 0, right: 0, first: 0, run: 0, best: 0, recent: [] }, st.paper);
    return st.paper;
  };

  let cur = null; // the problem on the page
  MQ.paperDirty = () => !!(cur && !cur.done && cur.pad && cur.pad.count());

  MQ.renderPaper = (fresh) => {
    const ui = MQ.ui, icon = ui.icon, esc = ui.esc, $ = (s) => document.querySelector(s);
    if (fresh || !cur || cur.done) { const { a, b } = MQ.lmMake(3, 2); cur = { a, b, tries: 0, done: false, id: Date.now().toString(36), xp: 0 }; }
    if (cur.pad) cur.pad.destroy();
    const ps = MQ.paperStats(), { a, b } = cur, o = b % 10, t = Math.floor(b / 10);
    $("#view").innerHTML = `
      <div class="qtop" style="--h:var(--u4)">
        <button type="button" class="iconbtn" data-go="home" aria-label="Back to home">${icon("back")}</button>
        <div class="qtitle"><b>Paper practice</b><span class="muted small">3-digit × 2-digit · problem ${ps.n + 1}</span></div>
        <span></span>
        <span class="chip streak ${ps.run ? "on" : ""}" title="Right in a row">${icon("check")} <b>${ps.run}</b><span class="hide-sm"> in a row</span></span>
      </div>
      <article class="qcard lmcard" style="--h:var(--u4)">
        <div class="lm-head">
          <h2 class="lm-q">${U.num(a)} × ${b}</h2>
          <details class="lm-how"><summary>${icon("bulb")} How to work it on paper</summary>
            <ol class="small">
              <li><b>Row 1:</b> multiply ${a} by the ones digit, <b>${o}</b>. Start at the right. Write small carries up top.</li>
              <li><b>Row 2:</b> now multiply by the tens digit, <b>${t}</b> (it's really ${t}0). Put a <b>0</b> in the ones place first. Cross out the old carries and write new ones.</li>
              <li>Draw a line and <b>add</b> the two rows.</li>
              <li>One digit per box keeps the columns lined up.</li>
            </ol>
          </details>
        </div>
        <div class="lm-paper"></div>
        <div class="lm-typed" ${ui.aiOK() ? "hidden" : ""}>
          <label for="lmin"><b>Type the answer from your paper</b> <span class="muted small">(Cubo can't look at your paper on this page)</span></label>
          <div class="inrow"><input id="lmin" class="txt ans" inputmode="numeric" autocomplete="off" placeholder="your answer"></div>
        </div>
        <div class="qfb" aria-live="polite"></div>
        <div class="qactions">
          <button type="button" class="btn primary big" data-lmcheck disabled>Check my work</button>
          <button type="button" class="btn ghost" data-lmnew>${icon("redo")} New problem</button>
        </div>
      </article>
      <section class="panel lm-stats"><h2>${icon("trophy")} Your paper practice</h2>
        <p class="small">${ps.n ? `${ps.n} problem${ps.n === 1 ? "" : "s"} · ${ps.first} right on the first check · best run ${ps.best} in a row` : "No problems yet. Work this one like you would in your notebook."}</p>
      </section>`;
    const fb = $(".qfb"), btn = $("[data-lmcheck]"), typed = $("#lmin");
    const ready = () => { btn.disabled = cur.done ? false : !(cur.pad.count() >= 3 || (typed && !$(".lm-typed").hidden && typed.value.trim())); };
    cur.pad = MQ.paperPad($(".lm-paper"), { a, b, onChange: ready });
    if (typed) typed.addEventListener("input", ready);
    $("[data-lmnew]").addEventListener("click", () => MQ.renderPaper(true));
    const say = (cls, mood, html) => { fb.innerHTML = `<div class="fb ${cls}">${MQ.V.cubo(mood, 46)}<div>${html}</div></div>`; };

    const finish = (ok, given, how) => {
      const ps2 = MQ.paperStats();
      cur.done = true;
      const first = ok && cur.tries === 1;
      ps2.n++;
      if (ok) ps2.right++;
      if (first) { ps2.first++; ps2.run++; ps2.best = Math.max(ps2.best, ps2.run); } else ps2.run = 0;
      ps2.recent.unshift({ id: cur.id, a, b, ok, first, given, tries: cur.tries, how, t: Date.now() });
      ps2.recent = ps2.recent.slice(0, 20);
      const xp = ok ? (first ? 15 : 8) : 2;
      cur.xp = xp;
      MQ.addXP(xp);
      saveThumb(cur.id, cur.pad.toThumb());
      MQ.save();
      ui.renderTop();
      cur.pad.lock(true);
      btn.textContent = "Next problem";
      btn.disabled = false;
      $("[data-lmnew]").hidden = true;
      if (ok) { ui.sfx.good(); if (first && ps2.run && ps2.run % 5 === 0) { ui.confetti(); ui.sfx.win(); } }
      $(".lm-stats p").textContent = `${ps2.n} problem${ps2.n === 1 ? "" : "s"} · ${ps2.first} right on the first check · best run ${ps2.best} in a row`;
      $(".qtop .chip b").textContent = ps2.run;
    };
    const solution = (open) => `<details class="lm-solwrap" ${open ? "open" : ""}><summary>See the whole problem worked out</summary>${MQ.lmSolutionHTML(a, b)}</details>`;
    const readLine = (r) => `<p class="small muted lm-read">Cubo read your paper as: row 1 <b>${esc(r.row1 || "—")}</b> · row 2 <b>${esc(r.row2 || "—")}</b> · answer <b>${esc(r.final || "—")}</b>. <button type="button" class="linkbtn" data-misread>That's not what I wrote</button></p>`;

    const checkTyped = (val) => {
      const v = digitsOf(val);
      cur.tries++;
      if (v === String(a * b)) { finish(true, v, "typed"); say("good", "happy", `<p><b>Correct! ${U.num(a)} × ${b} = ${U.num(a * b)}.</b> <span class="xpgain">+${cur.xp} XP</span></p><p class="small">Compare your paper with the worked steps to be sure each row matches.</p>${solution(false)}`); return; }
      if (cur.tries < 2) { ui.sfx.bad(); say("hint", "think", `<p><b>Not quite.</b> Check each row on your paper: row 1 is ${a} × ${o}, row 2 is ${a} × ${t}0 (start it with a 0), then add.</p>`); return; }
      finish(false, v, "typed");
      say("sol", "think", `<p><b>The answer is ${U.num(a * b)}.</b> Find the first row where your paper is different from this one:</p>${solution(true)}`);
    };

    const misread = (r) => {
      const box = document.createElement("div");
      box.className = "lm-fix";
      box.innerHTML = `<label for="lmfix" class="small"><b>What answer did you write?</b></label><div class="inrow"><input id="lmfix" class="txt ans" inputmode="numeric" autocomplete="off"><button type="button" class="btn sm">Use this</button></div>`;
      fb.appendChild(box);
      const inp = box.querySelector("input");
      inp.focus();
      const use = () => {
        const v = digitsOf(inp.value);
        if (!v) return;
        if (v === String(a * b)) { finish(true, v, "corrected"); say("good", "happy", `<p><b>Then you got it! ${U.num(a)} × ${b} = ${U.num(a * b)}.</b> <span class="xpgain">+${cur.xp} XP</span></p><p class="small">Cubo had trouble reading your digits. Writing them a little bigger, one per box, helps.</p>${solution(false)}`); }
        else { box.remove(); say("hint", "think", `<p><b>${esc(v)} isn't the answer either.</b> Look for the slip, fix it on the paper, and check again.</p><p class="small">Row 1 should be ${a} × ${o}, row 2 is ${a} × ${t}0, then add.</p>`); btn.disabled = false; }
      };
      box.querySelector("button").addEventListener("click", use);
      inp.addEventListener("keydown", (e) => { if (e.key === "Enter") use(); });
    };

    const check = async () => {
      if (cur.done) return MQ.renderPaper(true);
      if (!$(".lm-typed").hidden && typed.value.trim()) return checkTyped(typed.value);
      btn.disabled = true;
      say("hint", "think", `<p><b>Cubo is reading your paper…</b></p>`);
      const sample = ui.aiOK() ? await ui.getSample() : null;
      let images = false;
      if (sample) { try { images = !!(sample.limits && (await sample.limits()).images); } catch (e) { images = false; } }
      if (!sample || !images) {
        $(".lm-typed").hidden = false;
        fb.innerHTML = "";
        typed.focus();
        ready();
        return;
      }
      let r;
      try { r = await readWork(sample, a, b, await cur.pad.toBlob()); }
      catch (e) {
        if (e && e.code === "not_granted") { $(".lm-typed").hidden = false; fb.innerHTML = `<p class="muted small">Cubo's checker is turned off for this page, so type your answer instead.</p>`; ready(); return; }
        say("hint", "think", `<p>Cubo couldn't read the paper just now. Try <b>Check my work</b> again in a moment.</p>`);
        btn.disabled = false;
        return;
      }
      cur.tries++;
      const d = MQ.lmDiagnose(a, b, r, cur.tries);
      const steps = `<ul class="lm-steps">${d.steps.map((s) => `<li class="${s.ok ? "ok" : s.seen ? "no" : "skip"}">${s.ok ? icon("check") : `<span class="x">${s.seen ? "✗" : "–"}</span>`}${esc(s.label)}</li>`).join("")}${r.carries !== "none" ? `<li class="ok">${icon("check")}Carries written</li>` : `<li class="skip"><span class="x">–</span>No carries written (they help!)</li>`}</ul>`;
      const neat = r.neatness ? `<p class="small">${esc(r.neatness)}</p>` : "";
      if (d.ok) {
        finish(true, d.final, "read");
        say("good", "happy", `<p><b>${cur.tries === 1 ? "Correct on the first check!" : "You fixed it!"} ${U.num(a)} × ${b} = ${U.num(a * b)}.</b> <span class="xpgain">+${cur.xp} XP</span></p>${d.where === "nowork" ? `<p class="nudge">${d.msg}</p>` : steps}${neat}${solution(false)}`);
        return;
      }
      ui.sfx.bad();
      if (!r.legible && !r.final) {
        cur.tries--;
        say("hint", "think", `<p><b>Cubo can't read your paper well.</b> Write the digits a little bigger, one per box, and check again.</p>${r.unclear ? `<p class="small muted">${esc(r.unclear)}</p>` : ""}`);
        btn.disabled = false;
        return;
      }
      if (cur.tries >= 3) {
        finish(false, d.final, "read");
        say("sol", "think", `<p><b>Let's look at it together.</b> ${d.msg}</p>${d.detail ? `<p class="small">${d.detail}</p>` : ""}<p>Here's the whole problem. Find the first place your paper is different:</p>${solution(true)}${readLine(r)}`);
        $("[data-misread]").remove();
        return;
      }
      say("hint", "think", `<p><b>Almost! Find the slip and fix it on your paper.</b></p><p>${d.msg}</p>${d.detail ? `<p class="small">${icon("bulb")} ${d.detail}</p>` : ""}${steps}${readLine(r)}<p class="small muted">Use the eraser, fix it, then press <b>Check my work</b> again. ${cur.tries === 1 ? "2 checks left." : "Last check!"}</p>`);
      $("[data-misread]").addEventListener("click", (e) => { e.target.disabled = true; misread(d); });
      btn.disabled = false;
    };
    btn.addEventListener("click", check);
    ready();
  };
})();
