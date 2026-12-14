/* Sketch pad: a plain canvas for showing your thinking. Pen, straight line, box, text label, eraser, undo, clear.
   Shapes are kept as data (not pixels) so the pad redraws crisply at any size and undo is simple.
   MQ.sketch(host, {onChange}) -> { isEmpty(), labels(), toBlob(), toThumb(), load(shapes), shapes(), clear() } */
(function () {
  const MQ = window.MQ;
  const LW = 900, LH = 540; // logical drawing size; the canvas scales to fit its box
  const COLORS = [
    { c: "#1b2640", n: "Black" },
    { c: "#2f54eb", n: "Blue" },
    { c: "#d03b3b", n: "Red" },
    { c: "#0c8a0c", n: "Green" },
    { c: "#e07b00", n: "Orange" },
  ];
  const TOOLS = [
    { id: "pen", n: "Pen", svg: `<path d="M4 20l4-1 11-11-3-3L5 16z M14 6l3 3"/>` },
    { id: "line", n: "Line", svg: `<path d="M5 19 19 5"/><circle cx="5" cy="19" r="1.6"/><circle cx="19" cy="5" r="1.6"/>` },
    { id: "rect", n: "Box", svg: `<rect x="4" y="6" width="16" height="12" rx="1"/>` },
    { id: "text", n: "Label", svg: `<path d="M5 6h14M12 6v13M9 19h6"/>` },
    { id: "erase", n: "Eraser", svg: `<path d="M8 20h12 M4 15l9-9 6 6-7 7H8z M9 10l6 6"/>` },
  ];
  const ico = (p) => `<svg viewBox="0 0 24 24" class="ico" aria-hidden="true">${p}</svg>`;
  const FONT = (s) => `600 ${s}px Lexend, "Segoe UI", system-ui, sans-serif`;

  const distSeg = (p, a, b) => {
    const dx = b.x - a.x, dy = b.y - a.y, L = dx * dx + dy * dy;
    let t = L ? ((p.x - a.x) * dx + (p.y - a.y) * dy) / L : 0;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
  };

  MQ.sketch = function (host, opts = {}) {
    host.innerHTML = `
      <div class="sk">
        <div class="sk-bar" role="toolbar" aria-label="Drawing tools">
          <div class="sk-group">${TOOLS.map((t) => `<button type="button" class="sk-btn" data-tool="${t.id}" aria-pressed="false" title="${t.n}">${ico(t.svg)}<span>${t.n}</span></button>`).join("")}</div>
          <div class="sk-group sk-colors">${COLORS.map((c, i) => `<button type="button" class="sk-col" data-col="${i}" aria-pressed="false" aria-label="${c.n}" title="${c.n}" style="--c:${c.c}"></button>`).join("")}</div>
          <div class="sk-group">
            <button type="button" class="sk-btn" data-size title="Pen size">${ico(`<circle cx="12" cy="12" r="3"/>`)}<span>Thin</span></button>
            <button type="button" class="sk-btn" data-grid aria-pressed="true" title="Graph paper">${ico(`<path d="M4 4h16v16H4z M4 10h16M4 15h16M10 4v16M15 4v16" opacity=".7"/>`)}<span>Grid</span></button>
            <button type="button" class="sk-btn" data-undo title="Undo" disabled>${ico(`<path d="M9 7 4 12l5 5 M4 12h11a5 5 0 0 1 0 10h-2"/>`)}<span>Undo</span></button>
            <button type="button" class="sk-btn" data-clear title="Clear the page" disabled>${ico(`<path d="M5 7h14 M9 7V4h6v3 M7 7l1 13h8l1-13"/>`)}<span>Clear</span></button>
          </div>
        </div>
        <div class="sk-stage">
          <canvas class="sk-canvas" aria-label="Drawing space. Use the tools above to draw and label your thinking."></canvas>
          <p class="sk-empty" aria-hidden="true">Draw here: a diagram, a model, or your work.</p>
        </div>
      </div>`;
    const $ = (s) => host.querySelector(s);
    const cv = $(".sk-canvas"), ctx = cv.getContext("2d"), stage = $(".sk-stage");
    let shapes = [], hist = [], tool = "pen", col = 0, thick = false, grid = true, cur = null, editor = null;

    const snapshot = () => { hist.push(shapes.slice()); if (hist.length > 60) hist.shift(); };
    const changed = () => {
      $("[data-undo]").disabled = !hist.length;
      $("[data-clear]").disabled = !shapes.length;
      $(".sk-empty").hidden = shapes.length > 0 || !!cur || !!editor;
      if (opts.onChange) opts.onChange();
    };

    /* ---------- drawing ---------- */
    const drawShape = (g, s) => {
      g.strokeStyle = g.fillStyle = s.c;
      g.lineWidth = s.w; g.lineCap = "round"; g.lineJoin = "round";
      if (s.t === "pen") {
        g.beginPath();
        g.moveTo(s.p[0].x, s.p[0].y);
        if (s.p.length === 1) g.lineTo(s.p[0].x + 0.1, s.p[0].y);
        for (let i = 1; i < s.p.length; i++) g.lineTo(s.p[i].x, s.p[i].y);
        g.stroke();
      } else if (s.t === "line") {
        g.beginPath(); g.moveTo(s.a.x, s.a.y); g.lineTo(s.b.x, s.b.y); g.stroke();
      } else if (s.t === "rect") {
        g.strokeRect(Math.min(s.a.x, s.b.x), Math.min(s.a.y, s.b.y), Math.abs(s.b.x - s.a.x), Math.abs(s.b.y - s.a.y));
      } else if (s.t === "text") {
        g.font = FONT(s.s); g.textBaseline = "middle";
        g.fillText(s.text, s.x, s.y);
      }
    };
    const paint = (g, scale, withGrid) => {
      g.setTransform(scale, 0, 0, scale, 0, 0);
      g.fillStyle = "#ffffff";
      g.fillRect(0, 0, LW, LH);
      if (withGrid) {
        g.strokeStyle = "rgba(47, 95, 170, 0.13)"; g.lineWidth = 1;
        g.beginPath();
        for (let x = 30; x < LW; x += 30) { g.moveTo(x, 0); g.lineTo(x, LH); }
        for (let y = 30; y < LH; y += 30) { g.moveTo(0, y); g.lineTo(LW, y); }
        g.stroke();
      }
      shapes.forEach((s) => drawShape(g, s));
      if (cur) drawShape(g, cur);
    };
    const redraw = () => paint(ctx, cv.width / LW, grid);
    const fit = () => {
      const r = cv.getBoundingClientRect();
      if (!r.width) return;
      const dpr = Math.min(3, window.devicePixelRatio || 1);
      const w = Math.round(r.width * dpr), h = Math.round((r.width * LH / LW) * dpr);
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      redraw();
    };
    const ro = window.ResizeObserver ? new ResizeObserver(fit) : null;
    if (ro) ro.observe(cv); else window.addEventListener("resize", fit);
    requestAnimationFrame(fit);

    /* ---------- pointer ---------- */
    const pt = (e) => {
      const r = cv.getBoundingClientRect();
      return { x: Math.round(((e.clientX - r.left) / r.width) * LW * 10) / 10, y: Math.round(((e.clientY - r.top) / r.height) * LH * 10) / 10 };
    };
    const width = () => (tool === "pen" ? (thick ? 8 : 4) : thick ? 6 : 3.5);
    const hits = (s, p) => {
      const R = 14;
      if (s.t === "pen") return s.p.some((q, i) => (i ? distSeg(p, s.p[i - 1], q) : Math.hypot(p.x - q.x, p.y - q.y)) < R);
      if (s.t === "line") return distSeg(p, s.a, s.b) < R;
      if (s.t === "rect") {
        const c = [s.a, { x: s.b.x, y: s.a.y }, s.b, { x: s.a.x, y: s.b.y }];
        return c.some((q, i) => distSeg(p, q, c[(i + 1) % 4]) < R);
      }
      if (s.t === "text") {
        ctx.font = FONT(s.s);
        const w = ctx.measureText(s.text).width; // font size is in logical units
        return p.x > s.x - 6 && p.x < s.x + w + 6 && Math.abs(p.y - s.y) < s.s * 0.7;
      }
      return false;
    };
    let erasing = false;
    const eraseAt = (p) => {
      const keep = shapes.filter((s) => !hits(s, p));
      if (keep.length !== shapes.length) {
        if (!erasing) { snapshot(); erasing = true; }
        shapes = keep; redraw(); changed();
      }
    };
    cv.addEventListener("pointerdown", (e) => {
      if (e.button && e.button !== 0) return;
      e.preventDefault();
      if (editor) commitText();
      if (tool === "text") return; // labels open on click (below): iPads only show the keyboard for a click
      const p = pt(e);
      try { cv.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
      if (tool === "erase") { erasing = false; eraseAt(p); cur = { t: "erasing" }; return; }
      const c = COLORS[col].c;
      cur = tool === "pen" ? { t: "pen", c, w: width(), p: [p] } : { t: tool, c, w: width(), a: p, b: p };
      $(".sk-empty").hidden = true;
      redraw();
    });
    cv.addEventListener("pointermove", (e) => {
      if (!cur) return;
      e.preventDefault();
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      if (cur.t === "erasing") { evs.forEach((ev) => eraseAt(pt(ev))); return; }
      if (cur.t === "pen") evs.forEach((ev) => { const p = pt(ev), l = cur.p[cur.p.length - 1]; if (Math.hypot(p.x - l.x, p.y - l.y) > 1.2) cur.p.push(p); });
      else {
        let b = pt(e);
        // hold shift for perfectly flat or upright lines
        if (cur.t === "line" && e.shiftKey) { if (Math.abs(b.x - cur.a.x) > Math.abs(b.y - cur.a.y)) b.y = cur.a.y; else b.x = cur.a.x; }
        cur.b = b;
      }
      redraw();
    });
    const end = () => {
      if (!cur) return;
      if (cur.t !== "erasing") {
        const tiny = cur.t !== "pen" && Math.hypot(cur.b.x - cur.a.x, cur.b.y - cur.a.y) < 4;
        if (!tiny) { snapshot(); shapes.push(cur); }
      }
      cur = null; erasing = false;
      redraw(); changed();
    };
    cv.addEventListener("click", (e) => { if (tool === "text" && !editor) openText(pt(e)); });
    cv.addEventListener("mousedown", (e) => e.preventDefault()); // a tap on the paper never moves focus (keeps a new label focused)
    cv.addEventListener("pointerup", end);
    cv.addEventListener("pointercancel", end);
    cv.addEventListener("lostpointercapture", end);

    /* ---------- text labels ---------- */
    const openText = (p) => {
      const r = cv.getBoundingClientRect(), k = r.width / LW;
      const size = thick ? 34 : 26;
      editor = document.createElement("input");
      editor.className = "sk-label";
      editor.maxLength = 40;
      editor.placeholder = "Type a label, press Enter";
      editor.setAttribute("aria-label", "Label text");
      editor.style.left = `${Math.min(p.x * k, r.width - 190)}px`;
      editor.style.top = `${Math.max(0, p.y * k - (size * k) / 2 - 6)}px`;
      editor.style.color = COLORS[col].c;
      editor.style.font = FONT(Math.max(14, size * k));
      editor._p = p; editor._s = size;
      stage.appendChild(editor);
      $(".sk-empty").hidden = true;
      editor.focus({ preventScroll: true }); // now, so fast typing can't land in another box
      editor.addEventListener("keydown", (e) => {
        if (e.key === "Enter") { e.preventDefault(); commitText(); }
        if (e.key === "Escape") { e.preventDefault(); editor.value = ""; commitText(); }
      });
      editor.addEventListener("blur", () => setTimeout(commitText, 0));
    };
    const commitText = () => {
      if (!editor) return;
      const ed = editor; editor = null;
      const v = ed.value.trim();
      ed.remove();
      if (v) { snapshot(); shapes.push({ t: "text", c: COLORS[col].c, w: 1, s: ed._s, x: ed._p.x, y: ed._p.y, text: v }); }
      redraw(); changed();
    };

    /* ---------- toolbar ---------- */
    const setTool = (t) => {
      commitText();
      tool = t;
      host.querySelectorAll("[data-tool]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.tool === t)));
      cv.dataset.tool = t;
    };
    const setCol = (i) => {
      col = i;
      host.querySelectorAll("[data-col]").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.col === i)));
      if (tool === "erase") setTool("pen");
    };
    host.querySelectorAll("[data-tool]").forEach((b) => b.addEventListener("click", () => setTool(b.dataset.tool)));
    host.querySelectorAll("[data-col]").forEach((b) => b.addEventListener("click", () => setCol(+b.dataset.col)));
    $("[data-size]").addEventListener("click", (e) => {
      thick = !thick;
      e.currentTarget.innerHTML = `${ico(`<circle cx="12" cy="12" r="${thick ? 6 : 3}"/>`)}<span>${thick ? "Thick" : "Thin"}</span>`;
    });
    $("[data-grid]").addEventListener("click", (e) => { grid = !grid; e.currentTarget.setAttribute("aria-pressed", String(grid)); redraw(); });
    $("[data-undo]").addEventListener("click", () => { commitText(); if (hist.length) { shapes = hist.pop(); redraw(); changed(); } });
    $("[data-clear]").addEventListener("click", () => { commitText(); if (shapes.length) { snapshot(); shapes = []; redraw(); changed(); } });
    setTool("pen"); setCol(0);

    /* ---------- export ---------- */
    const render = (w) => {
      const c = document.createElement("canvas");
      c.width = w; c.height = Math.round((w * LH) / LW);
      paint(c.getContext("2d"), w / LW, grid);
      return c;
    };
    return {
      isEmpty: () => shapes.length === 0,
      count: () => shapes.length,
      labels: () => shapes.filter((s) => s.t === "text").map((s) => s.text),
      toBlob: () => new Promise((res) => render(LW).toBlob((b) => res(b), "image/png")),
      toThumb: (w = 360) => { try { return render(w).toDataURL("image/jpeg", 0.72); } catch (e) { return ""; } },
      shapes: () => JSON.parse(JSON.stringify(shapes)),
      load: (arr) => { shapes = Array.isArray(arr) ? JSON.parse(JSON.stringify(arr)) : []; hist = []; redraw(); changed(); },
      clear: () => { shapes = []; hist = []; redraw(); changed(); },
      destroy: () => { if (ro) ro.disconnect(); },
    };
  };
})();
