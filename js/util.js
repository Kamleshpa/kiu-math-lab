/* Shared math + formatting helpers. Everything hangs off window.MQ. */
(function () {
  const MQ = (window.MQ = window.MQ || {});
  const U = (MQ.U = {});

  U.ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  U.pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  U.shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  U.gcd = (a, b) => {
    a = Math.abs(a); b = Math.abs(b);
    while (b) [a, b] = [b, a % b];
    return a || 1;
  };
  U.lcm = (a, b) => (a / U.gcd(a, b)) * b;
  U.fix = (x) => Math.round(x * 1e6) / 1e6;

  /* ---------- rationals ---------- */
  U.R = (n, d = 1) => {
    if (d < 0) { n = -n; d = -d; }
    const g = U.gcd(n, d);
    return { n: n / g, d: d / g };
  };
  U.add = (a, b) => U.R(a.n * b.d + b.n * a.d, a.d * b.d);
  U.sub = (a, b) => U.R(a.n * b.d - b.n * a.d, a.d * b.d);
  U.mul = (a, b) => U.R(a.n * b.n, a.d * b.d);
  U.div = (a, b) => U.R(a.n * b.d, a.d * b.n);
  U.eq = (a, b) => a.n * b.d === b.n * a.d;
  U.val = (r) => r.n / r.d;
  U.toRat = (x) => {
    if (x && typeof x === "object" && "n" in x) return U.R(x.n, x.d);
    const s = String(U.fix(x));
    if (!s.includes(".")) return U.R(parseInt(s, 10), 1);
    const [i, f] = s.split(".");
    return U.R(parseInt(i + f, 10), Math.pow(10, f.length));
  };
  U.isTerminating = (r) => {
    let d = U.R(r.n, r.d).d;
    while (d % 2 === 0) d /= 2;
    while (d % 5 === 0) d /= 5;
    return d === 1;
  };

  /* ---------- formatting ---------- */
  U.num = (x) => {
    const v = U.fix(x);
    return v.toLocaleString("en-US", { maximumFractionDigits: 6 });
  };
  U.f = (n, d) =>
    `<span class="frac" aria-label="${n} over ${d}"><span class="fn">${n}</span><span class="fd">${d}</span></span>`;
  U.mixed = (w, n, d) => `<span class="mixed">${w}${U.f(n, d)}</span>`;
  // Render a rational: whole, proper fraction, or mixed number (default) / improper.
  U.fmt = (r, opt = {}) => {
    r = U.toRat(r);
    if (r.d === 1) return U.num(r.n);
    if (opt.dec && U.isTerminating(r)) return U.num(r.n / r.d);
    if (r.n > r.d && opt.mixed !== false) {
      const w = Math.floor(r.n / r.d);
      return U.mixed(w, r.n - w * r.d, r.d);
    }
    return U.f(r.n, r.d);
  };
  U.fmtImp = (r) => U.fmt(r, { mixed: false });
  U.txt = (r, opt = {}) => {
    r = U.toRat(r);
    if (r.d === 1) return String(r.n);
    if (opt.dec && U.isTerminating(r)) return String(U.fix(r.n / r.d));
    if (r.n > r.d) {
      const w = Math.floor(r.n / r.d);
      return `${w} ${r.n - w * r.d}/${r.d}`;
    }
    return `${r.n}/${r.d}`;
  };
  U.strip = (html) =>
    String(html || "")
      .replace(/<span class="fn">(.*?)<\/span><span class="fd">(.*?)<\/span>/g, " $1/$2")
      .replace(/<[^>]+>/g, " ")
      .replace(/&times;/g, "×").replace(/&divide;/g, "÷").replace(/&nbsp;/g, " ")
      .replace(/\s+/g, " ")
      .trim();

  /* ---------- parsing kid answers ---------- */
  U.parse = (raw) => {
    let s = String(raw || "").trim().replace(/,/g, "").replace(/\s+/g, " ");
    if (!s) return null;
    let m;
    if ((m = s.match(/^(\d+) (\d+) ?\/ ?(\d+)$/))) {
      const d = +m[3];
      if (!d) return null;
      return U.R(+m[1] * d + +m[2], d);
    }
    if ((m = s.match(/^(\d+) ?\/ ?(\d+)$/))) {
      if (!+m[2]) return null;
      return U.R(+m[1], +m[2]);
    }
    if ((m = s.match(/^(\d*)\.(\d+)$/))) return U.R(parseInt((m[1] || "0") + m[2], 10), Math.pow(10, m[2].length));
    if ((m = s.match(/^(\d+)\.?$/))) return U.R(+m[1], 1);
    return null;
  };
  U.parsePoint = (raw) => {
    const m = String(raw || "").trim().match(/^\(?\s*(\d+(?:\.\d+)?)\s*[, ]\s*(\d+(?:\.\d+)?)\s*\)?$/);
    return m ? [+m[1], +m[2]] : null;
  };

  /* ---------- typed (non-number) answers ---------- */
  // Normalize a typed word answer: lower case, symbols spelled the same way, no filler like "it is" or "the".
  U.norm = (s) => U.strip(String(s || ""))
    .replace(/&gt;/g, ">").replace(/&lt;/g, "<").replace(/&amp;/g, "&")
    .toLowerCase()
    .replace(/[“”"'`’.!?]/g, "")
    .replace(/\s+/g, " ")
    .replace(/^(i think |answer:? |the answer is |its |it's |it is |they are |the |an |a )+/, "")
    .trim();
  // {kind:"word"}: answer is what we show; accept lists strings, RegExps or tests (fn(norm) -> bool)
  U.word = (answer, ...accept) => ({ kind: "word", answer, accept: accept.length ? accept : [U.norm(answer)] });
  const has = (s, words) => words.some((w) => new RegExp(`(^|[^a-z])${w.replace(/[<>=]/g, "\\$&")}([^a-z]|$)`).test(s));
  // spelling doesn't count: "isoceles", "paralellogram" and "rhombis" are fine (1 slip in 5+ letters, 2 in 8+)
  U.dist = (a, b) => {
    const m = a.length, n = b.length, d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
    for (let j = 1; j <= n; j++) d[0][j] = j;
    for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[m][n];
  };
  U.sayWord = (s, w) => has(s, [w]) || (w.length >= 5 && s.split(/[^a-z]+/).some((t) => t.length >= 4 && U.dist(t.replace(/(es|s)$/, ""), w) <= (w.length >= 8 ? 2 : 1) || U.dist(t, w) <= (w.length >= 8 ? 2 : 1)));
  const GT = ["greater", "more", "bigger", "larger", "higher", ">"], LT = ["less", "smaller", "fewer", "lower", "<"], EQ = ["equal", "same", "="];
  // greater than / less than / equal to (plus a noun to show, e.g. "less than 360")
  U.cmpWord = (which, than = "") => {
    const show = { gt: "greater than", lt: "less than", eq: "equal to" }[which] + (than ? ` ${than}` : "");
    const test = (s) => {
      const g = has(s, GT) || /^>/.test(s), l = has(s, LT) || /^</.test(s), e = has(s, EQ) || /^=/.test(s);
      return which === "gt" ? g && !l && !e : which === "lt" ? l && !g && !e : e && !g && !l;
    };
    return U.word(show, test);
  };
  U.yesNo = (yes) => U.word(yes ? "Yes" : "No", (s) => (yes ? /^(yes|yep|true|always|it is|correct|right)\b/ : /^(no|nope|false|never|not)\b/).test(s));
  U.trueFalse = (t) => U.word(t ? "True" : "False", (s) => (t ? /^(true|t|yes)\b/ : /^(false|f|no|not true)\b/).test(s));
  // "between 3 and 4": both whole numbers must appear, in order
  U.between = (w) => U.word(`${w} and ${w + 1}`, (s) => new RegExp(`(^|\\D)${w}\\D+${w + 1}(\\D|$)`).test(s));
  // every listed word must appear (any order)
  U.allWords = (answer, words) => U.word(answer, (s) => words.every((w) => U.sayWord(s, w)));
  U.wordOk = (q, raw) => {
    const s = U.norm(raw);
    if (!s) return false;
    return q.accept.some((a) => (typeof a === "function" ? a(s) : a instanceof RegExp ? a.test(s) : U.norm(a) === s));
  };

  // Evaluate a typed arithmetic expression exactly: 12 + 3 × 4, (5+3)*4, 3/4 x 8, 20 ÷ 1/4. Returns {v, ops} or null.
  U.evalExpr = (raw) => {
    const s = U.strip(String(raw || "")).replace(/&minus;|−|–/g, "-").replace(/[×xX*·]/g, "*").replace(/÷/g, ":").replace(/\[|\{/g, "(").replace(/\]|\}/g, ")").replace(/,(?=\d{3})/g, "");
    const toks = s.match(/\d+\.\d+|\.\d+|\d+|[-+*:/()]|\S/g);
    if (!toks) return null;
    let i = 0, ops = 0;
    const peek = () => toks[i];
    const atom = () => {
      const t = toks[i++];
      if (t === "(") { const v = sum(); if (toks[i++] !== ")") throw 0; return v; }
      if (t && /^\d*\.?\d+$/.test(t)) return U.parse(t);
      throw 0;
    };
    // a/b binds tightest so "20 ÷ 1/4" means 20 ÷ (1/4), the way kids write fractions
    const frac = () => { let v = atom(); while (peek() === "/") { i++; ops++; const d = atom(); if (!d.n) throw 0; v = U.div(v, d); } return v; };
    const prod = () => { let v = frac(); while (peek() === "*" || peek() === ":") { const o = toks[i++]; ops++; const b = frac(); if (o === ":" && !b.n) throw 0; v = o === "*" ? U.mul(v, b) : U.div(v, b); } return v; };
    const sum = () => { let v = prod(); while (peek() === "+" || peek() === "-") { const o = toks[i++]; ops++; const b = prod(); v = o === "+" ? U.add(v, b) : U.sub(v, b); } return v; };
    try { const v = sum(); if (i !== toks.length) return null; return { v, ops }; } catch (e) { return null; }
  };
  // {kind:"expr"}: the kid writes an expression; it must use an operation and have the right value
  // uses: numbers that must appear (default: every number other than 1 in the model expression)
  U.exprNums = (s) => (U.strip(String(s)).replace(/,(?=\d{3})/g, "").match(/\d*\.?\d+/g) || []).map(Number);
  U.expr = (answer, value, uses) => ({ kind: "expr", answer, value: U.toRat(value), uses: uses || U.exprNums(answer).filter((n) => n !== 1) });

  /* ---------- question helpers ---------- */
  // Multiple choice: correct html + distractors -> {kind, choices, answer}
  U.mc = (correct, distractors, keepOrder) => {
    const seen = new Set([U.strip(correct)]);
    const ds = [];
    for (const d of distractors) {
      const k = U.strip(d);
      if (!seen.has(k)) { seen.add(k); ds.push(d); }
    }
    const all = keepOrder ? [correct, ...ds] : U.shuffle([correct, ...ds]);
    return { kind: "mc", choices: all, answer: all.indexOf(correct) };
  };
  U.ordered = (choices, answer) => ({ kind: "mc", choices, answer });
  U.names = ["Maya", "Leo", "Priya", "Sam", "Aiden", "Zara", "Noah", "Elena", "Kai", "Ruby", "Omar", "Lily", "Arjun", "Mia", "Jonah", "Ava"];
  U.name = () => U.pick(U.names);
  U.times = "&times;";
  U.divs = "&divide;";
  U.op = (a, sym, b) => `${a} ${sym} ${b}`;
})();
