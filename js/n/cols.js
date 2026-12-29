/* Column arithmetic, one digit at a time. Each builder returns the starting layout and the digits to fill in, in order.
   cell = {r,c,t,k}; step = {r,c,d,hint,pre:[cells shown before],post:[cells shown after]} */
(function (root) {
  const digs = (n, len) => String(n).padStart(len, "0").split("").map(Number);
  const pts = (rows, col, dec) => dec ? rows.map(r => ({ r, c: col, dp: 1 })) : [];
  function place(cells, r, n, W, dec, k) { const s = String(n).padStart(dec + 1, "0"); [...s].forEach((d, i) => cells.push({ r, c: W - s.length + i, t: d, k })); }
  function add(a, b, dec = 0) {
    const sum = a + b, W = Math.max(String(sum).length, dec + 1) + 1, A = digs(a, W), B = digs(b, W), cells = [], steps = []; let c = 0; place(cells, 1, a, W, dec); place(cells, 2, b, W, dec); cells.push({ r: 2, c: 0, t: "+" });
    for (let i = W - 1; i >= 1; i--) { const t = A[i] + B[i] + c; if (i < W - Math.max(String(sum).length, dec + 1)) break; const n = t / 10 | 0; steps.push({ r: 3, c: i, d: t % 10, hint: [A[i], B[i], ...(c ? [c] : [])].join(" + "), post: n && i > 1 ? [{ r: 0, c: i - 1, t: n, k: "carry" }] : [] }); c = n; }
    return { W, rows: 4, cells, steps, rules: [2], dots: pts([1, 2, 3], W - dec - 1, dec), op: "+" };
  }
  function sub(a, b, dec = 0) {
    const W = Math.max(String(a).length, dec + 1) + 1, A = digs(a, W), B = digs(b, W), cells = [], steps = [], len = Math.max(String(a - b).length, dec + 1); place(cells, 1, a, W, dec); place(cells, 2, b, W, dec); cells.push({ r: 2, c: 0, t: "−" });
    for (let i = W - 1; i >= W - len; i--) { const pre = []; if (A[i] < B[i]) { let j = i - 1; while (A[j] === 0) j--; A[j]--; pre.push({ r: 0, c: j, t: A[j], k: "carry", x: 1 }); for (let k = j + 1; k < i; k++) { A[k] = 9; pre.push({ r: 0, c: k, t: 9, k: "carry", x: 1 }); } A[i] += 10; pre.push({ r: 0, c: i, t: A[i], k: "carry", x: 1 }); } steps.push({ r: 3, c: i, d: A[i] - B[i], hint: `${A[i]} − ${B[i]}`, pre, post: [] }); }
    return { W, rows: 4, cells, steps, rules: [2], dots: pts([1, 2, 3], W - dec - 1, dec), op: "−" };
  }
  function row(A, m, r, W, shift, steps, first, crow = 0) { let c = 0; for (let i = A.length - 1; i >= 0; i--) { const t = A[i] * m + c, col = W - 1 - shift - (A.length - 1 - i), n = t / 10 | 0; steps.push({ r, c: col, d: t % 10, hint: `${A[i]} × ${m}` + (c ? ` + ${c}` : ""), pre: [], clear: i === A.length - 1 && first ? 0 : undefined, post: n && i ? [{ r: crow, c: col - 1, t: n, k: "carry" }] : [] }); if (i === 0 && n) steps.push({ r, c: col - 1, d: n, hint: `${A[i]} × ${m}` + (c ? ` + ${c}` : "") + ` = ${t}`, pre: [], post: [] }); c = n; } }
  function mul(a, b, dec = 0) {
    const p = a * b, W = Math.max(String(p).length, dec + 1) + 1, cells = [], steps = [], A = String(a).split("").map(Number); place(cells, 1, a, W, 0); place(cells, 2, b, W, 0); cells.push({ r: 2, c: 0, t: "×" });
    if (b < 10) { row(A, b, 3, W, 0, steps, false); for (let k = String(p).length; k < dec + 1; k++) cells.push({ r: 3, c: W - 1 - k, t: 0 }); return { W, rows: 4, cells, steps, rules: [2], dots: dec ? [{ r: 1, c: W - dec - 1, dp: 1 }, { r: 3, c: W - dec - 1, dp: 1 }] : [], op: "×" }; }
    const o = b % 10, t = b / 10 | 0; if (o) row(A, o, 3, W, 0, steps, false); else cells.push({ r: 3, c: W - 1, t: 0 }); steps.push({ r: 4, c: W - 1, d: 0, hint: `× ${t}0 → 0`, pre: [], post: [], clear: 0 }); row(A, t, 4, W, 1, steps, false);
    const P = digs(a * o, W), Q = digs(a * t * 10, W); let c = 0; for (let i = W - 1; i >= W - String(p).length; i--) { const s = P[i] + Q[i] + c; steps.push({ r: 5, c: i, d: s % 10, hint: [P[i], Q[i], ...(c ? [c] : [])].join(" + "), pre: [], post: [] }); c = s / 10 | 0; }
    return { W, rows: 6, cells, steps, rules: [2, 4], dots: dec ? [{ r: 1, c: W - dec - 1, dp: 1 }, { r: 5, c: W - dec - 1, dp: 1 }] : [], op: "×" };
  }
  // long division; dec = decimal places in a
  function div(a, b, dec = 0) {
    const D = String(a).padStart(dec + 1, "0").split("").map(Number), W = D.length + 1, cells = [{ r: 1, c: 0, t: b, k: "by" }], steps = []; D.forEach((d, i) => cells.push({ r: 1, c: i + 1, t: d, k: "in" })); let rem = 0, started = false, r = 2, had = false;
    for (let i = 0; i < D.length; i++) { const cur = rem * 10 + D[i]; if (!started && cur < b && i < D.length - 1 - dec) { rem = cur; continue; } started = true; const q = cur / b | 0, pr = q * b, post = [], put = (n, rr, k, end = i) => { const s = String(n); [...s].forEach((d, j) => post.push({ r: rr, c: end + 1 - s.length + 1 + j, t: d, k })); }; rem = cur - pr; if (q) { put(pr, r, "take"); post.push({ rule: r }); if (i < D.length - 1) put(String(rem) + D[i + 1], r + 1, "", i + 1); else put(rem, r + 1, ""); r += 2; } else if (i < D.length - 1) { r = Math.max(2, r); if (r === 2) had = true; else post.push({ r: r - 1, c: i + 2, t: D[i + 1], k: "" }); } steps.push({ r: 0, c: i + 1, d: q, hint: `${cur} ÷ ${b}`, pre: [], post }); }
    if (rem) steps.push({ r: 0, c: W + 1, d: rem, hint: "R", pre: [{ r: 0, c: W + 1, k: "rem" }], post: [], rem: 1 });
    return { W: W + (rem ? 2 : 0), rows: r + 1 - (r > 2 ? 1 : 0), cells, steps, rules: [], dots: dec ? [{ r: 0, c: W - dec - 1, dp: 1 }, { r: 1, c: W - dec - 1, dp: 1 }] : [], op: "÷", wide: b > 9, left: rem };
  }
  // reads the answer back out of the steps; used by the tests
  function value(col) { const last = Math.max(...col.steps.filter(s => !s.rem).map(s => s.r)), row = col.op === "÷" ? 0 : last, m = {}; col.cells.filter(x => x.r === row && /^\d$/.test(x.t)).forEach(x => m[x.c] = x.t); col.steps.filter(s => s.r === row && !s.rem).forEach(s => m[s.c] = s.d); return Number(Object.keys(m).sort((a, b) => a - b).map(k => m[k]).join("")); }
  const Cols = { add, sub, mul, div, value };
  root.NQ = Object.assign(root.NQ || {}, { Cols }); if (typeof module !== "undefined") module.exports = Cols;
})(typeof window !== "undefined" ? window : globalThis);
