/* The mini-games. Each takes (el, ctx) and resolves to {n, right} counting first tries. */
(function () {
  const { A, Au, C, St, S, D: Dr } = NQ, { say, fx } = Au, { shuffle } = St;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const wait = ms => new Promise(r => setTimeout(r, ms)), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const any = a => a[Math.random() * a.length | 0], calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const praise = () => C.SAY["good" + (1 + Math.random() * 7 | 0)], retry = () => C.SAY["try" + (1 + Math.random() * 3 | 0)];
  const lvOf = id => St.skill(id).lv, make = (id, fast) => S.make(id, Math.floor(lvOf(id) + .35), fast);
  // short text to HTML, so 3/8 is drawn as a real fraction
  const rich = t => esc(t).replace(/(\d+|\?)\/(\d+)/g, (m, a, b) => Dr.fr(a, b));

  // ---------- sparks and coins ----------
  let pc, pctx, parts = [], raf = 0;
  function burst(x, y, n = 18, cols = ["#ffe04a", "#ff9d2e", "#fff", "#5ff0ff"], pow = 7) {
    if (calm()) return; if (!pc) { pc = document.createElement("canvas"); pc.id = "fx"; document.body.append(pc); pctx = pc.getContext("2d"); }
    if (pc.width !== innerWidth || pc.height !== innerHeight) { pc.width = innerWidth; pc.height = innerHeight; }
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = pow * (.3 + Math.random()); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, r: 3 + Math.random() * 6, c: any(cols), l: 1, s: Math.random() < .4 }); }
    if (!raf) raf = requestAnimationFrame(function f() { pctx.clearRect(0, 0, pc.width, pc.height); parts = parts.filter(p => p.l > 0); for (const p of parts) { p.x += p.vx; p.y += p.vy; p.vy += .3; p.vx *= .98; p.l -= .022; pctx.globalAlpha = Math.max(0, p.l); pctx.fillStyle = p.c; pctx.beginPath(); if (p.s) pctx.rect(p.x - p.r / 2, p.y - p.r / 2, p.r, p.r); else pctx.arc(p.x, p.y, p.r / 2, 0, 7); pctx.fill(); } pctx.globalAlpha = 1; raf = parts.length ? requestAnimationFrame(f) : 0; if (!raf) pctx.clearRect(0, 0, pc.width, pc.height); });
  }
  const burstAt = (el, ...a) => { const r = el.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2, ...a); };


  // ---------- asking one question, whatever its type ----------
  // Wrong tries give help with a picture, and the second one shows the answer. There is never a dead end.
  const PADK = q => { const x = [q.neg ? "−" : "", q.dec ? "." : ""].filter(Boolean); return `<div class="pad n${x.length}">${["1", "2", "3", "4", "5", ...(x[0] ? [x[0]] : []), "del", "6", "7", "8", "9", "0", ...(x[1] ? [x[1]] : x[0] ? ["_"] : []), "ok"].map(k => k === "_" ? "<span></span>" : `<button data-c="${k}" class="${k === "ok" ? "ok" : ""}" ${k === "del" ? `aria-label="Delete"` : k === "ok" ? `aria-label="Check"` : ""}>${k === "del" ? A.icon("del") : k === "ok" ? A.icon("check") : k}</button>`).join("")}</div>`; };
  const OKB = `<button class="btn go okb" aria-label="Check">${A.icon("check")}</button>`;
  function askQ(box, q, hooks = {}) {
    return new Promise(done => {
      NQ.watch?.(q); // used by the play-test
      const hasShow = !!q.show && !(q.type === "col");
      box.innerHTML = `<div class="q"><button class="say" aria-label="Hear it again">${A.icon("speak")}</button><div class="q-show main ${hasShow ? "" : "none"}">${q.show || ""}</div><div class="q-show helpbox" hidden></div></div><div class="work w-${q.type}"></div>`;
      const W = $(".work", box), H = $(".helpbox", box); let tries = 0, over = false, keyf = null;
      const help = () => { if (!q.help) return; let h = q.help[0]; if (Array.isArray(h)) h = h[0] === "lines" ? (() => { const [x, y] = q.right.split(",").map(Number); return Dr.grid(q.lo, q.hi, { lines: [[0, 0, x, 0], [x, 0, x, y]] }); })() : ""; const bare = x => x.replace(/<\/?div[^>]*>|\?/g, ""); if (h && hasShow && bare(h) === bare(q.show)) h = ""; H.innerHTML = h; H.hidden = !h; $(".main", box).classList.toggle("shrunk", !!h); fit(box); };
      const helpSay = () => q.help ? q.help[1] : [];
      const repeat = () => q.again || q.ask;
      const key = e => { if (!box.isConnected || over) return removeEventListener("keydown", key); if (!e.metaKey && !e.ctrlKey) keyf?.(e); }; addEventListener("keydown", key);
      const win = async el => { if (over) return; over = true; removeEventListener("keydown", key); fx.good(); burstAt(el || W); if (tries === 0 && !hooks.guided) St.note(q, true); W.classList.add("solved"); await hooks.right?.(tries); await say(...(q.ans?.length ? q.ans : []), ...(tries === 0 && Math.random() < .45 ? [praise()] : [])); done(tries === 0); };
      // returns the number of tries so far
      const lose = (soft) => { if (tries === 0 && !soft && !hooks.guided) St.note(q, false); tries++; fx.miss(); hooks.wrong?.(); help(); if (tries === 1) say(retry(), ...helpSay()); else say(q.type === "pick" ? C.SAY.itsTap : C.SAY.its, ...(q.ans || [])); return tries; };
      const readOut = async () => { if (!await say(...(q.ask || []))) return; if (q.opts?.some(o => o.sp)) for (const [i, o] of q.opts.entries()) { const b = $$(".ans", W)[i]; if (over || !b) return; b.classList.add("lit"); const ok = await say(...o.say); b.classList.remove("lit"); if (!ok) return; } };
      if (hooks.guided) { help(); say(C.SAY.guided, ...q.ask); } else readOut();
      $(".say", box).onclick = () => q.opts?.some(o => o.sp) ? readOut() : say(...repeat(), ...(tries ? helpSay() : []));
      fit(box); UI[q.type](W, q, { win, lose, box, get over() { return over; }, set key(f) { keyf = f; }, get tries() { return tries; } });
    });
  }
  // long sums shrink until they fit the card
  function fit(box) { $$(".q-show:not([hidden]) .eq, .q-show:not([hidden]) .pv, .tcard .eq, .tcard .pv", box).forEach(e => { e.style.fontSize = ""; e.style.zoom = ""; const p = e.closest(".q-show, .tcard"), cs = getComputedStyle(p), room = Math.min(p.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), p.parentElement.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 8), z = parseFloat(getComputedStyle(e).zoom) || 1, w = e.scrollWidth * (e.classList.contains("pv") ? z : 1); if (w > room + 1 && room > 40) { if (e.classList.contains("pv")) e.style.zoom = z * room / w * .97; else e.style.fontSize = parseFloat(getComputedStyle(e).fontSize) * room / w * .97 + "px"; } }); }
  const UI = {
    pick(W, q, c) {
      W.innerHTML = `<div class="opts ${q.pics ? "pics" : ""} ${q.long ? "long" : ""} o${q.opts.length}">${q.opts.map((o, i) => `<button class="ans ${String(o.t).length > 8 ? "sm" : ""}" data-i="${i}" ${o.h && !/class="mx"/.test(o.h) ? `aria-label="picture ${i + 1}"` : ""}>${o.h || esc(o.t)}</button>`).join("")}</div>`; const bs = $$(".ans", W);
      bs.forEach(b => b.onclick = () => { if (c.over || b.disabled) return; const o = q.opts[b.dataset.i]; if (o.v === q.right) { b.classList.add("right"); bs.forEach(x => x.disabled = true); return c.win(b); } b.classList.add("no"); b.disabled = true; if (c.lose() >= 2 || q.opts.length === 2) bs.find(x => q.opts[x.dataset.i].v === q.right).classList.add("hint"); });
      c.key = e => { const b = bs[+e.key - 1]; if (b) b.click(); };
    },
    pad(W, q, c) {
      const g = $(".main .gap", c.box), own = !g || q.unit || q.pre; W.innerHTML = `${own ? `<div class="field">${q.pre ? `<em>${q.pre}</em>` : ""}<b></b>${q.unit ? `<em>${q.unit}</em>` : ""}</div>` : ""}${PADK(q)}`; const out = own ? $(".field b", W) : g; let v = ""; out.classList.add("live"); if (own && g) g.classList.add("live2");
      const draw = () => { out.textContent = v.replace("-", "−") || (own ? "" : "?"); out.classList.toggle("empty", !v); if (!own) fit(c.box); }; draw();
      const check = () => { if (!v || v === "-" || v === ".") return say(...(q.again || q.ask)); if (+v === +q.right) { out.classList.add("good"); return c.win(out); } out.classList.add("bad"); const n = c.lose(); setTimeout(() => { if (c.over) return; v = ""; out.classList.remove("bad"); draw(); if (n >= 2) { out.textContent = String(q.right).replace("-", "−"); out.classList.add("ghosted"); } }, 700); };
      const press = k => { if (c.over || out.classList.contains("bad")) return; out.classList.remove("ghosted"); fx.tap(); if (k === "ok") return check(); if (k === "del") v = v.slice(0, -1); else if (k === "−") v = v[0] === "-" ? v.slice(1) : "-" + v; else if (k === ".") { if (!v.includes(".")) v = (v || "0") + "."; } else if (v.replace(/\D/g, "").length < 8) v += k; draw(); };
      $$(".pad button", W).forEach(b => b.onclick = () => press(b.dataset.c)); c.key = e => { const k = { Enter: "ok", Backspace: "del", "-": q.neg && "−", ",": "." }[e.key] || e.key; if (/^(\d|ok|del|−|\.)$/.test(k)) { e.preventDefault(); if (k === "." && !q.dec) return; press(k); } };
    },
    col(W, q, c) {
      const K = q.col, cell = {}, wrong = { n: 0 }; const mk = x => `<span class="cc ${x.k || ""}" style="grid-row:${x.r + 1};grid-column:${x.c + 1}">${x.t ?? ""}</span>`;
      W.innerHTML = `<div class="colw"><div class="colg ${K.op === "÷" ? "dv" : ""} ${K.wide ? "wd" : ""}" style="--c:${K.W};--r:${K.rows}">${K.cells.map(mk).join("")}${K.steps.map((s, i) => `<span class="cc slot ${s.rem ? "rem" : ""}" data-s="${i}" style="grid-row:${s.r + 1};grid-column:${s.c + 1}"></span>`).join("")}${K.rules.map(r => `<i class="rule" style="grid-row:${r + 1}"></i>`).join("")}${K.dots.map(d => `<i class="dp" style="grid-row:${d.r + 1};grid-column:${d.c + 1}"></i>`).join("")}</div><div class="hintc" aria-live="polite"></div></div><div class="pad n0 dig">${["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"].map(k => `<button data-c="${k}">${k}</button>`).join("")}</div>`;
      const g = $(".colg", W), hint = $(".hintc", W); let i = 0, here = 0, bad = 0; const slot = j => $(`[data-s="${j}"]`, g);
      const paint = (list, cls = "") => list.forEach(x => { if (x.rule !== undefined) return g.insertAdjacentHTML("beforeend", `<i class="rule" style="grid-row:${x.rule + 1}"></i>`); if (x.x) $$(".cc", g).find(e => e.style.gridRow.startsWith(x.r + 2 + "") && e.style.gridColumn.startsWith(x.c + 1 + "") && !e.classList.contains("slot"))?.classList.add("cut"); if (x.k === "carry") $$(".carry", g).filter(e => e.style.gridColumn.startsWith(x.c + 1 + "")).forEach(e => e.remove()); g.insertAdjacentHTML("beforeend", mk(x)); });
      const show = () => { const s = K.steps[i]; if (!s) return; if (s.clear === 0) $$(".carry", g).forEach(e => e.remove()); if (s.rem) g.insertAdjacentHTML("beforeend", ""); paint(s.pre || []); slot(i).classList.add("now"); here = 0; hint.innerHTML = lvOf(q.skill) < 2 || c.tries ? `<b>${s.hint === "R" ? "R ?" : s.hint}</b>` : ""; };
      const press = k => { if (c.over || !K.steps[i]) return; const s = K.steps[i], e = slot(i); if (+k === s.d) { e.textContent = k; e.classList.remove("now", "tip"); e.classList.add("in"); fx.step(); burstAt(e, 6); paint(s.post); i++; if (i === K.steps.length) { hint.innerHTML = ""; return c.win(g); } show(); }
        else { here++; bad++; e.classList.remove("shake"); void e.offsetWidth; e.classList.add("shake"); hint.innerHTML = `<b>${s.hint === "R" ? "How many are left?" : s.hint}</b>`; if (bad === 1 && K.steps.length > 4) { fx.miss(); say(retry()); } else if (bad === (K.steps.length > 4 ? 2 : 1)) { c.lose(); } else fx.miss(); if (here >= 2) { e.textContent = s.d; e.classList.add("tip"); } } };
      show(); $$(".pad button", W).forEach(b => b.onclick = () => press(b.dataset.c)); c.key = e => /^\d$/.test(e.key) && press(e.key);
    },
    shade(W, q, c) { W.innerHTML = `<div class="shade">${[...Array(q.d)].map(() => `<button aria-label="part"></button>`).join("")}</div>${OKB}`; const p = $$(".shade button", W); p.forEach(b => b.onclick = () => { if (c.over) return; fx.tap(); b.classList.toggle("on"); }); $(".okb", W).onclick = () => { const n = p.filter(b => b.classList.contains("on")).length; if (n === +q.right) return c.win($(".shade", W)); c.lose(); }; c.key = e => e.key === "Enter" && (e.preventDefault(), $(".okb", W).click()); },
    line(W, q, c) {
      let v = null; const lab = (x, i) => q.zero ? x % 3 === 0 : i % 5 === 0, draw = () => { $(".tl", W).innerHTML = Dr.line(q.a, q.b, q.step, { at: v === null ? [] : [v], lab }); }; W.innerHTML = `<div class="tl" role="slider" tabindex="0" aria-label="number line"></div>${OKB}`; draw(); const snap = x => +(Math.max(q.a, Math.min(q.b, Math.round((x - q.a) / q.step) * q.step + q.a))).toFixed(4);
      const T = $(".tl", W), at = e => { const r = $("svg", T).getBoundingClientRect(), u = (e.clientX - r.left) / r.width * 440; v = snap(q.a + (u - 24) / 392 * (q.b - q.a)); draw(); }; T.onpointerdown = e => { if (!c.over) { fx.tap(); at(e); } }; T.onpointermove = e => { if (!c.over && e.buttons) at(e); }; NQ.setLine = x => { v = x; draw(); };
      $(".okb", W).onclick = () => { if (v === null) return say(...q.ask); if (Math.abs(v - q.right) < 1e-6) return c.win(T); c.lose(); }; c.key = e => { if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); v = snap((v ?? q.a) + (e.key === "ArrowLeft" ? -q.step : q.step)); draw(); } if (e.key === "Enter") { e.preventDefault(); $(".okb", W).click(); } };
    },
    dot(W, q, c) {
      let v = null; const draw = () => { $(".tg", W).innerHTML = Dr.grid(q.lo, q.hi, { tap: 1, mirror: q.mirror, pts: [...(q.pts || []).map(p => [...p, Dr.C[1]]), ...(v ? [[...v.split(",").map(Number), Dr.C[0]]] : c.tries >= 2 ? [[...q.right.split(",").map(Number), "#ffc93c88"]] : [])] }); $$(".tapd", W).forEach(t => t.onclick = () => { if (c.over) return; fx.tap(); v = t.dataset.v; draw(); }); }; W.innerHTML = `<div class="tg"></div>${OKB}`; draw();
      $(".okb", W).onclick = () => { if (!v) return say(...q.ask); if (v === q.right) return c.win($(".tg", W)); v = null; c.lose(); draw(); }; c.key = e => { if (/^Arrow/.test(e.key)) { e.preventDefault(); let [x, y] = (v || "0,0").split(",").map(Number); x += { ArrowLeft: -1, ArrowRight: 1 }[e.key] || 0; y += { ArrowUp: 1, ArrowDown: -1 }[e.key] || 0; const k = n => Math.max(q.lo, Math.min(q.hi, n)); v = k(x) + "," + k(y); draw(); } if (e.key === "Enter") { e.preventDefault(); $(".okb", W).click(); } };
    },
    clock(W, q, c) {
      let h = 12, m = 0; const st = q.m % 5 ? 1 : 5; W.innerHTML = `<div class="ck"><div class="cb"><button data-h="1" class="rd" aria-label="Hour hand forward">+</button><button data-h="-1" class="rd" aria-label="Hour hand back">−</button></div><div class="face1"></div><div class="cb"><button data-m="1" class="bl" aria-label="Minute hand forward">+</button><button data-m="-1" class="bl" aria-label="Minute hand back">−</button></div></div>${OKB}`; const draw = () => $(".face1", W).innerHTML = Dr.clock(h, m); draw();
      $$("[data-h],[data-m]", W).forEach(b => b.onclick = () => { if (c.over) return; fx.step(); if (b.dataset.h) h = (h + +b.dataset.h + 11) % 12 + 1; else m = (m + +b.dataset.m * st + 60) % 60; draw(); }); $(".okb", W).onclick = () => h === q.h && m === q.m ? c.win($(".face1", W)) : c.lose(); c.key = e => e.key === "Enter" && (e.preventDefault(), $(".okb", W).click());
    },
    pay(W, q, c) { let got = []; W.innerHTML = `<div class="till" aria-label="money you are paying"></div><div class="cashb">${q.coins.map(v => `<button data-v="${v}" aria-label="${Dr.price(v)}">${Dr.piece(v)}</button>`).join("")}</div>${OKB}`; const T = $(".till", W), sum = () => got.reduce((a, b) => a + b, 0), draw = () => { T.innerHTML = `<b>${Dr.price(sum())}</b>` + got.map((v, i) => `<button data-i="${i}" aria-label="take back ${Dr.price(v)}">${Dr.piece(v)}</button>`).join(""); $$("button", T).forEach(b => b.onclick = () => { if (!c.over) { got.splice(+b.dataset.i, 1); fx.tap(); draw(); } }); }; draw(); $$(".cashb button", W).forEach(b => b.onclick = () => { if (c.over || got.length > 13) return; got.push(+b.dataset.v); got.sort((a, b) => b - a); fx.coin(); draw(); }); $(".okb", W).onclick = () => sum() === q.cents ? c.win(T) : c.lose(); c.key = e => e.key === "Enter" && (e.preventDefault(), $(".okb", W).click()); },
    order(W, q, c) { const want = q.right.split(","); let i = 0; W.innerHTML = `<div class="line2">${want.map(() => `<span></span>`).join("")}</div><div class="opts">${q.items.map(v => `<button class="ans" data-v="${v}">${Dr.fmt(v)}</button>`).join("")}</div>`; const sp = $$(".line2 span", W); $$(".ans", W).forEach(b => b.onclick = () => { if (c.over || b.disabled) return; if (b.dataset.v === want[i]) { b.disabled = true; b.classList.add("used"); sp[i].textContent = b.textContent; sp[i].classList.add("in"); fx.step(); i++; $$(".hint", W).forEach(x => x.classList.remove("hint")); if (i === want.length) c.win($(".line2", W)); } else { b.classList.remove("shake"); void b.offsetWidth; b.classList.add("shake"); if (c.lose() >= 2) $$(".ans", W).find(x => x.dataset.v === want[i]).classList.add("hint"); } }); }
  };

  // ---------- learn: short animated lesson, then one try with help ----------
  async function learn(el, { m }) {
    for (const [k, id] of m.k.entries()) {
      const T = S.K[id].teach;
      for (const [i, [pic, words]] of T.entries()) {
        el.innerHTML = `<div class="learn"><div class="tcard pop">${pic()}</div><div class="row"><button class="say" aria-label="Hear it again">${A.icon("speak")}</button><button class="btn go next" aria-label="Next">${A.icon("next")}</button></div></div>`;
        fit(el); const n = $(".next", el), play = async first => { if (await say(...(first ? [C.SAY.learn] : []), words)) n.classList.add("hint"); }; play(k === 0 && i === 0); $(".say", el).onclick = () => play(); await new Promise(r => n.onclick = r); fx.whoosh();
      }
      el.innerHTML = `<div class="learn"><div class="qbox solo"></div></div>`; const q = S.make(id, 1); await askQ($(".qbox", el), q, { guided: 1 });
    }
    return { n: 0, right: 0 };
  }

  // ---------- questions for a battle or a climb: spread over the mission's skills, with one or two older ones mixed in ----------
  const HEAVY = /^(add4|add5|mul4|mul5|div4|div5|ddi6)$/;
  function plan(m, n) { const out = [], ks = shuffle(m.k); for (let i = 0; i < n; i++) out.push(ks[i % ks.length]); if (!m.custom && n >= 5) { const old = St.review().filter(id => !m.k.includes(id) && C.HOME[id] <= m.wi).slice(0, 6); if (old.length > 2) out[n - 2] = any(old); } return out; }
  const count = (m, n) => m.k.some(id => HEAVY.test(id)) && !m.boss ? Math.ceil(n * .65) : n;

  async function battle(el, { m, boss, mon }) {
    const n = boss ? 12 : count(m, 8), qs = boss ? shuffle(m.k).slice(0, 12) : plan(m, n); while (qs.length < n) qs.push(any(m.k)); let hp = n, combo = 0, right = 0;
    el.innerHTML = `<div class="battle"><div class="arena">${A.scene(m.wi)}<div class="hp"><b>${esc(mon.name)}</b><span><i style="width:100%"></i></span></div><div class="fighter me">${A.hero(NQ.S_.hero)}</div><div class="fighter foe ${boss ? "boss" : ""}">${A.monster(...mon.art)}</div><div class="combo"></div></div><div class="qbox"></div></div>`;
    const me = $(".me", el), foe = $(".foe", el), bar = $(".hp i", el), box = $(".qbox", el), play = (e, c, t = 600) => { e.classList.remove(c); void e.offsetWidth; e.classList.add(c); setTimeout(() => e.classList.remove(c), t); };
    await say(boss ? C.SAY.boss : C.SAY.battle);
    for (const id of qs) {
      if (!el.isConnected || !box.isConnected) return { n, right };
      const ok = await askQ(box, make(id), {
        right: async tries => { combo = tries ? 0 : combo + 1; hp--; play(me, "attack"); fx.zap(); await wait(260); play(foe, "hurt"); fx.hit(); const r = foe.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2, combo >= 5 ? 40 : 20); const d = document.createElement("b"); d.className = "dmg"; d.textContent = combo >= 3 ? "x" + combo : "Pow!"; foe.append(d); setTimeout(() => d.remove(), 900); bar.style.width = hp / n * 100 + "%"; me.classList.toggle("aura", combo >= 5); $(".combo", el).textContent = combo >= 3 ? `Combo ${combo}` : ""; NQ.earn(combo && combo % 3 === 0 ? 3 : 1, foe); },
        wrong: () => { combo = 0; me.classList.remove("aura"); $(".combo", el).textContent = ""; play(foe, "attack"); play(me, "block"); }
      });
      if (ok) right++;
    }
    box.innerHTML = ""; foe.classList.add("dead"); fx.boom(); burstAt(foe, 60); if (boss) { await wait(300); burstAt(foe, 70, undefined, 12); } await wait(900); return { n, right };
  }

  // ---------- climb: each answer is a step up to the treasure ----------
  async function climb(el, { m }) {
    const n = count(m, 6), qs = plan(m, n); let right = 0; el.innerHTML = `<div class="climb">${A.scene(m.wi)}<div class="steps2" style="--n:${n}">${[...Array(n)].map((_, i) => `<i style="--i:${i + 1}"></i>`).join("")}<span class="climber" style="--i:0">${A.hero({ ...NQ.S_.hero, pet: "" }, { noshadow: 1 })}</span><span class="goal">${A.chest(false)}</span></div><div class="qbox"></div></div>`;
    await say(C.SAY.climb); const box = $(".qbox", el), h = $(".climber", el);
    for (const [i, id] of qs.entries()) { const ok = await askQ(box, make(id), { right: async () => { h.style.setProperty("--i", i + 1); h.classList.add("hop"); $$(".steps2 > i", el)[i].classList.add("on"); fx.step(); NQ.earn(1, h); await wait(420); h.classList.remove("hop"); } }); if (ok) right++; }
    box.innerHTML = ""; $(".goal", el).innerHTML = A.chest(true); fx.open(); burstAt($(".goal", el), 50, ["#ffc93c", "#fff3c4"], 9); NQ.earn(5, $(".goal", el)); await wait(1100); return { n, right };
  }

  // ---------- sky ride: steer into the right answer ----------
  const img = svg => new Promise(r => { const d = document.createElement("div"); d.innerHTML = svg; const n = d.firstChild; n.setAttribute("width", 270); n.setAttribute("height", 310); svg = new XMLSerializer().serializeToString(n); const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg); });
  const help = q => say(C.SAY.itsTap, ...q.ans);
  async function run(el, { m }) {
    const list = Array(7).fill(m.f);
    const sky = A.SKY[m.wi]; el.innerHTML = `<div class="ride">${A.scene(m.wi)}<canvas aria-label="Steer with the arrow keys or tap a lane"></canvas><button class="say" aria-label="Hear it again">${A.icon("speak")}</button><div class="count"></div><div class="ban"></div></div>`;
    const cv = $("canvas", el), g = cv.getContext("2d"), hero = await img(A.hero({ ...NQ.S_.hero, pet: "" }, { noshadow: 1 }));
    await document.fonts?.load?.('700 30px "Andika"').catch(() => {}); let W, H, dpr;
    const size = () => { dpr = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; }; size(); const ro = new ResizeObserver(size); ro.observe(cv);
    let lane = 1, y = null, i = 0, right = 0, tries = 0, gates = null, items = [], t0 = performance.now(), q, over = false, bump = 0, flash = 0, resolve; const top = () => Math.min(92, H * .2), laneY = l => top() + (H - top() - 14) * (l + .5) / 3, hx = () => Math.min(150, W * .19);
    const N = list.length, count = () => $(".count", el).textContent = `${Math.min(i + 1, N)} / ${N}`;
    const serve = () => { if (!q) { q = S.choose(make(m.f, true), 3); q.again = q.ask; } $(".ban", el).innerHTML = `${rich(q.t)}${/[=?]/.test(q.t) ? "" : " = ?"}`; $(".ban", el).hidden = false; let o = q.opts; if (tries) o = [o.find(x => x.v === q.right), o.find(x => x.v !== q.right)]; o = shuffle(o).slice(0, 3); if (!o.some(x => x.v === q.right)) o[0] = q.opts.find(x => x.v === q.right); while (o.length < 3) o.splice(Math.random() * 4 | 0, 0, null); gates = { x: W + 90, o, hit: false }; NQ.watch?.(q, o); say(...(i === 0 && !tries ? [C.SAY.run] : []), ...q.again); count(); };
    const coins = () => { const l = Math.random() * 3 | 0, r = (l + 1 + (Math.random() * 2 | 0)) % 3; for (let k = 0; k < 4; k++) items.push({ k: "coin", l, x: W + 60 + k * 52 }); if (i > 1) items.push({ k: "rock", l: r, x: W + 150 }); };
    const go = l => { lane = Math.max(0, Math.min(2, l)); fx.step(); };
    const key = e => { if (!cv.isConnected) return removeEventListener("keydown", key); if (e.key === "ArrowUp" || e.key === "w") { e.preventDefault(); go(lane - 1); } if (e.key === "ArrowDown" || e.key === "s") { e.preventDefault(); go(lane + 1); } }; addEventListener("keydown", key);
    const point = e => { const r = cv.getBoundingClientRect(), l = Math.floor((e.clientY - r.top - top()) / (H - top() - 14) * 3); if (l !== lane) go(l); }; cv.onpointerdown = e => { point(e); try { cv.setPointerCapture(e.pointerId); } catch (x) {} }; cv.onpointermove = e => { if (e.buttons || e.pointerType === "touch") point(e); };
    $(".say", el).onclick = () => say(...q.again);
    const box = (x, yy, w, h, r) => { g.beginPath(); g.roundRect ? g.roundRect(x, yy, w, h, r) : g.rect(x, yy, w, h); };
    serve();
    const frame = now => {
      if (!cv.isConnected || over) { ro.disconnect(); return; } const dt = Math.min(.05, (now - t0) / 1000); t0 = now; const secs = 10 - lvOf(m.f) * .7, v = (W + 90 - hx()) / secs * (gates ? 1 : 1.5); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      y = y == null ? laneY(1) : y + (laneY(lane) - y) * Math.min(1, dt * 11); bump = Math.max(0, bump - dt * 2.5); flash = Math.max(0, flash - dt * 2);
      for (let l = 0; l < 3; l++) { g.strokeStyle = l === lane ? "#ffffff88" : "#ffffff30"; g.lineWidth = 4; g.setLineDash([26, 22]); g.lineDashOffset = now / 1000 * v; g.beginPath(); g.moveTo(0, laneY(l) + 44); g.lineTo(W, laneY(l) + 44); g.stroke(); } g.setLineDash([]);
      for (const c of items) { c.x -= v * dt; const cy = laneY(c.l); if (c.k === "coin") { g.save(); g.translate(c.x, cy); g.scale(Math.abs(Math.cos(now / 260 + c.x / 90)) * .8 + .2, 1); g.fillStyle = "#d98d12"; g.beginPath(); g.arc(0, 1, 17, 0, 7); g.fill(); g.fillStyle = "#ffc93c"; g.beginPath(); g.arc(0, -1, 14, 0, 7); g.fill(); g.fillStyle = "#fff3c4"; g.fillRect(-3, -8, 6, 14); g.restore(); } else { g.fillStyle = "#241a38"; g.beginPath(); for (let a = 0; a < 16; a++) { const r = a % 2 ? 20 : 34, t = a / 16 * 6.283 + now / 900; g.lineTo(c.x + Math.cos(t) * r, cy + Math.sin(t) * r); } g.closePath(); g.fill(); g.fillStyle = "#e8394a"; g.beginPath(); g.arc(c.x, cy, 14, 0, 7); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(c.x - 4, cy - 4, 4, 0, 7); g.fill(); }
        if (!c.got && Math.abs(c.x - hx()) < 34 && Math.abs(cy - y) < 40) { c.got = true; if (c.k === "coin") { fx.coin(); NQ.earn(1); const r = cv.getBoundingClientRect(); burst(r.left + c.x, r.top + cy, 6); } else { bump = 1; fx.miss(); } } }
      items = items.filter(c => !c.got && c.x > -60);
      if (gates) {
        gates.x -= v * dt; const pw = Math.min(190, Math.max(120, W * .24)), ph = Math.min(76, (H - top()) / 3 - 14); let fs = Math.min(44, ph * .56);
        gates.o.forEach((o, l) => { if (!o || o.gone) return; const cy = laneY(l), x = gates.x - pw / 2; g.fillStyle = "#241a38"; box(x - 5, cy - ph / 2 - 5, pw + 10, ph + 14, 20); g.fill(); g.fillStyle = o.no ? "#c9bfae" : "#fff8e6"; box(x, cy - ph / 2, pw, ph, 15); g.fill(); g.fillStyle = "#241a38"; let f = fs; g.font = `700 ${f}px Andika, "Comic Sans MS", sans-serif`; const w = g.measureText(o.t).width; if (w > pw - 20) g.font = `700 ${f * (pw - 20) / w}px Andika, "Comic Sans MS", sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(o.t, gates.x, cy + 1); });
        if (!gates.hit && gates.x - pw / 2 < hx() + 40) { const o = gates.o[lane]; gates.hit = true; const r = cv.getBoundingClientRect();
          if (o && o.v === q.right) { if (!tries) { right++; St.note(q, true); } o.gone = true; fx.good(); burst(r.left + hx() + 50, r.top + laneY(lane), 30); $(".ban", el).innerHTML = `${rich(q.t)}${/[=?]/.test(q.t) ? " → " : " = "}${o.h || esc(o.t)}`; say(...q.ans); NQ.earn(2); flash = 1; gates = null; i++; tries = 0; q = null; coins(); if (i >= N) { setTimeout(() => { over = true; resolve({ n: N, right }); }, 2400); } else setTimeout(() => cv.isConnected && serve(), 2000); }
          else { if (o) { if (!tries) St.note(q, false); o.no = true; bump = 1; tries++; fx.miss(); if (tries > 1) { help(q); } else say(retry()); } gates.end = true; } }
        if (gates?.end && gates.x < -pw) { gates = null; serve(); }
      }
      // hero on a board
      const bob = Math.sin(now / 240) * 5, hh = Math.min(120, (H - top()) / 3 + 26), hw = hh * 270 / 310; g.save(); g.translate(hx() + (bump ? Math.sin(bump * 30) * 8 : 0), y + bob); g.rotate(Math.max(-.3, Math.min(.3, (laneY(lane) - y) / 260)));
      for (let k = 0; k < 3; k++) { g.fillStyle = ["#ffe04a", "#ff9d2e", "#ffffff"][k]; g.globalAlpha = .7 - k * .2; g.beginPath(); g.ellipse(-46 - k * 16 - Math.random() * 8, hh * .36, 12 - k * 3, 6 - k, 0, 0, 7); g.fill(); } g.globalAlpha = 1;
      if (hero) g.drawImage(hero, -hw * .52, -hh * .56, hw, hh); g.fillStyle = "#241a38"; box(-50, hh * .31, 104, 17, 9); g.fill(); g.fillStyle = sky.ac; box(-46, hh * .31 + 3, 96, 8, 4); g.fill(); g.restore();
      requestAnimationFrame(frame);
    };
    return new Promise(r => { resolve = r; requestAnimationFrame(frame); });
  }

  // ---------- blaster: falling answers ----------
  async function blast(el, { m }) {
    const list = Array(7).fill(m.f);
    el.innerHTML = `<div class="blast">${A.scene(m.wi)}<div class="field"></div><svg class="beam" aria-hidden="true"><line/></svg><div class="gunner">${A.hero({ ...NQ.S_.hero, pet: "" })}</div><button class="say" aria-label="Hear it again">${A.icon("speak")}</button><div class="count"></div><div class="ban"></div></div>`;
    const f = $(".field", el), line = $(".beam line", el), hero = $(".gunner", el); let right = 0;
    await say(C.SAY.blast);
    for (const i of list.keys()) {
      if (!f.isConnected) break; const q = S.choose(make(m.f, true), lvOf(m.f) < 2 ? 3 : 4); q.again = q.ask; const ban = $(".ban", el); ban.innerHTML = `${rich(q.t)}${/[=?]/.test(q.t) ? "" : " = ?"}`; NQ.watch?.(q); $(".count", el).textContent = `${i + 1} / ${list.length}`; $(".say", el).onclick = () => say(...q.again); say(...q.again);
      const n = q.opts.length; f.innerHTML = q.opts.map((o, j) => `<button class="rock r${j % 3}" data-j="${j}"><span>${o.h || esc(o.t)}</span></button>`).join("");
      const rocks = $$(".rock", f).map((b, j) => ({ b, x: (j + .5) / n, y: -.1 - Math.random() * .35, v: .075 + lvOf(m.f) * .012 + Math.random() * .02, w: Math.random() * 6 })); let live = true, last = performance.now();
      const step = now => { if (!live || !f.isConnected) return; const dt = Math.min(.05, (now - last) / 1000); last = now; for (const r of rocks) { if (!r.dead) { r.y += r.v * dt; if (r.y > .78) r.y = -.18; r.b.style.transform = `translate(-50%,-50%) translate(${(r.x * f.clientWidth + Math.sin(now / 900 + r.w) * 8).toFixed(1)}px,${(r.y * f.clientHeight).toFixed(1)}px)`; } } requestAnimationFrame(step); }; rocks.forEach(r => { if (calm()) { r.v = 0; r.y = .3; } }); requestAnimationFrame(step);
      let tries = 0;
      await new Promise(done => rocks.forEach(r => r.b.onclick = () => {
        if (r.dead || !live) return; const o = q.opts[r.b.dataset.j], a = hero.getBoundingClientRect(), z = r.b.getBoundingClientRect(), p = el.getBoundingClientRect();
        Object.entries({ x1: a.left + a.width / 2 - p.left, y1: a.top + a.height * .4 - p.top, x2: z.left + z.width / 2 - p.left, y2: z.top + z.height / 2 - p.top }).forEach(([k, v]) => line.setAttribute(k, v)); line.classList.remove("on"); void line.getBoundingClientRect(); line.classList.add("on"); fx.zap();
        if (o.v === q.right) { live = false; if (!tries) { right++; St.note(q, true); } fx.hit(); burstAt(r.b, 34); NQ.earn(2, r.b); r.b.classList.add("boom"); ban.innerHTML = `${rich(q.t)}${/[=?]/.test(q.t) ? " → " : " = "}${o.h || esc(o.t)}`; say(...q.ans).then(() => wait(250)).then(done); }
        else { if (!tries) St.note(q, false); tries++; fx.miss(); r.dead = true; r.b.classList.add("fade"); if (tries >= 2) { rocks.find(x => q.opts[x.b.dataset.j].v === q.right).b.classList.add("hint"); } say(retry(), ...(q.help?.[1] || q.again)); }
      }));
    }
    await say(praise()); return { n: list.length, right };
  }

  // ---------- memory match ----------
  async function match(el, { m }) {
    const k = lvOf(m.f) < 2.5 ? 4 : 6, ps = [], ts = new Set(), rs = new Set(); for (let i = 0; i < 200 && ps.length < k; i++) { const q = S.choose(make(m.f, true)); const r = q.opts.find(o => o.v === q.right); if (q.t.length > 9 || ts.has(q.t) || rs.has(r.v) || ts.has(r.t) || rs.has(q.t)) continue; ts.add(q.t); rs.add(r.v); ps.push({ q, a: rich(q.t), b: r.h || esc(r.t) }); }
    const cards = shuffle(ps.flatMap(o => [{ o, h: o.a, p: 0 }, { o, h: o.b, p: 1 }]));
    el.innerHTML = `<div class="match">${A.scene(m.wi)}<div class="mgrid n${cards.length}">${cards.map((c, i) => `<button class="mcard" data-i="${i}" data-k="${ps.indexOf(c.o)}" aria-label="card ${i + 1}"><span class="bk">${A.icon("star")}</span><span class="ft">${c.h}</span></button>`).join("")}</div><button class="say" aria-label="Hear it again">${A.icon("speak")}</button></div>`;
    $(".say", el).onclick = () => say(C.SAY.match); say(C.SAY.match); let open = [], left = ps.length, lock = false;
    await new Promise(done => $$(".mcard", el).forEach(b => b.onclick = async () => {
      if (lock || b.classList.contains("up")) return; const c = cards[b.dataset.i]; b.classList.add("up"); fx.tap(); open.push([b, c]); if (open.length < 2) return; lock = true; const [[b1, c1], [b2, c2]] = open;
      if (c1.o === c2.o) { await wait(300); b1.classList.add("ok"); b2.classList.add("ok"); fx.good(); burstAt(b1, 14); burstAt(b2, 14); NQ.earn(2, b2); St.note(c1.o.q, true); await say(...c1.o.q.ans); if (!--left) { await say(praise()); done(); } } else { await wait(1300); b1.classList.remove("up"); b2.classList.remove("up"); }
      open = []; lock = false;
    })); return { n: 0, right: 0 };
  }

  // ---------- times-table race ----------
  async function race(el, table, wi) {
    const timed = NQ.S_.set.timer !== false, T = 60, need = 20; let n = 0, right = 0, t = T, stop = false; const list = table ? [...Array(12)].map((_, i) => [table, i + 1]).flatMap(p => [p, [p[1], p[0]]]) : [...Array(12)].flatMap((_, a) => [...Array(a + 1)].map((_, b) => [a + 1, b + 1])).filter(([a, b]) => a > 1 && b > 1), best = NQ.S_.race["t" + table] || 0;
    el.innerHTML = `<div class="race">${A.scene(wi)}<div class="track"><span class="ship">${A.hero({ ...NQ.S_.hero, pet: "" }, { noshadow: 1 })}</span>${best ? `<span class="flag" style="left:${Math.min(94, best / (need * 1.5) * 100)}%">${A.icon("star")}</span>` : ""}</div><div class="timer"><i></i></div><div class="count">0</div><div class="rq"><div class="q-show main"></div></div><div class="work"></div></div>`;
    const ship = $(".ship", el), main = $(".main", el), W = $(".work", el); await say(timed ? C.SAY.race : C.SAY.raceCalm); W.innerHTML = PADK({}); let v = "", q, first = true, busy = false; const t0 = Date.now(); let lastT = t0;
    const next = () => { const [a, b] = St.chooseFact(list), inv = NQ.S_.race["t" + table] >= 12 && Math.random() < .3; q = inv ? { t: `${a * b} ÷ ${a}`, r: b, fact: S.fact(a, b) } : { t: `${a} × ${b}`, r: a * b, fact: S.fact(a, b) }; first = true; v = ""; draw(); NQ.watch?.({ type: "race", right: String(q.r) }); };
    const draw = () => main.innerHTML = `<div class="eq">${q.t} = <i class="gap live ${v ? "" : "empty"}">${v || "?"}</i></div>`;
    return new Promise(done => {
      const end = async () => { if (stop) return; stop = true; removeEventListener("keydown", kd); clearInterval(iv); if (!el.isConnected || !main.isConnected) return; done({ n, right, best: right > best }); };
      const iv = setInterval(() => { if (!main.isConnected) return end(); const now = Date.now(); if (document.hidden) { lastT = now; return; } if (timed) { t -= Math.min(1, (now - lastT) / 1000); $(".timer i", el).style.width = Math.max(0, t / T * 100) + "%"; if (t <= 0) end(); } lastT = now; }, 200); if (!timed) $(".timer", el).hidden = true;
      const press = async k => { if (stop || busy) return; if (k === "del") { v = v.slice(0, -1); return draw(); } if (k !== "ok") { v += k; fx.tap(); draw(); } if (!v || (k !== "ok" && v.length < String(q.r).length)) return; busy = true; const g = $(".gap", main);
        if (+v === q.r) { g.classList.add("good"); fx.good(); if (first) { right++; St.note({ fact: q.fact, skill: null }, true); } n++; NQ.earn(1); ship.style.left = Math.min(88, right / (need * 1.5) * 100) + "%"; $(".count", el).textContent = right; burstAt(g, 10); await wait(260); busy = false; if (!timed && n >= need) return end(); next(); }
        else { g.classList.add("bad"); fx.miss(); if (first) St.note({ fact: q.fact, skill: null }, false); first = false; await wait(350); v = ""; draw(); $(".gap", main).textContent = q.r; $(".gap", main).classList.add("ghosted"); await wait(900); draw(); busy = false; } };
      const kd = e => { if (!main.isConnected) return end(); const k = { Enter: "ok", Backspace: "del" }[e.key] || e.key; if (/^(\d|ok|del)$/.test(k)) { e.preventDefault(); press(k); } }; addEventListener("keydown", kd); $$(".pad button", W).forEach(b => b.onclick = () => press(b.dataset.c)); next();
    });
  }

  // ---------- brain gym ----------
  // number pyramid: blocks are the sum of the two below
  function pyramid(lv) { const h = lv < 3 ? 3 : 4, base = [...Array(h)].map(() => S.R(1, 3 + lv * 2)), rows = [base]; while (rows[0].length > 1) rows.unshift(rows[0].slice(1).map((v, i) => v + rows[0][i])); const all = rows.flatMap((r, i) => r.map((_, j) => i + "," + j)); let hide = [], tryN = 0; const solvable = hid => { const known = rows.map((r, i) => r.map((v, j) => hid.includes(i + "," + j) ? null : v)); let ch = true; while (ch) { ch = false; for (let i = 0; i < h - 1; i++) for (let j = 0; j < known[i].length; j++) { const a = known[i][j], b = known[i + 1][j], c = known[i + 1][j + 1], k = [a, b, c].filter(x => x === null).length; if (k === 1) { ch = true; if (a === null) known[i][j] = b + c; else if (b === null) known[i + 1][j] = a - c; else known[i + 1][j + 1] = a - b; } } } return known.flat().every(x => x !== null); }; const want = all.length - h; while (hide.length < want && tryN++ < 200) { const k = any(lv < 2 ? all.filter(x => +x[0] < h - 1) : all); if (!hide.includes(k) && solvable([...hide, k])) hide.push(k); } return { rows, hide }; }
  // 4 by 4 sudoku with one solution
  function sudoku(lv) { const p = shuffle([1, 2, 3, 4]), b = [[0, 1, 2, 3], [2, 3, 0, 1], [1, 0, 3, 2], [3, 2, 1, 0]], g = [...shuffle([b[0], b[1]]), ...shuffle([b[2], b[3]])].map(r => r.map(x => p[x])), ok = (q, r, c, v) => { for (let i = 0; i < 4; i++) if (q[r][i] === v || q[i][c] === v) return false; const R = r & 2, K = c & 2; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) if (q[R + i][K + j] === v) return false; return true; }, count = q => { for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) if (!q[r][c]) { let n = 0; for (let v = 1; v < 5; v++) if (ok(q, r, c, v)) { q[r][c] = v; n += count(q); q[r][c] = 0; if (n > 1) return n; } return n; } return 1; }; const q = g.map(r => [...r]); let left = Math.min(11, 5 + lv); for (const k of shuffle([...Array(16).keys()])) { if (!left) break; const r = k >> 2, c = k & 3, v = q[r][c]; q[r][c] = 0; if (count(q.map(x => [...x])) !== 1) q[r][c] = v; else left--; } return { g, q }; }
  // make the target: built backwards so there is always a way
  function target(lv) { const n = lv < 3 ? 3 : 4; for (;;) { const nums = [...Array(n)].map(() => S.R(1, lv < 2 ? 9 : 12)); let pool = [...nums]; const how = []; while (pool.length > 1) { pool = shuffle(pool); const [a, b] = [Math.max(pool[0], pool[1]), Math.min(pool[0], pool[1])], o = any(lv < 2 ? ["+", "+", "−", "×"] : ["+", "−", "×", ...(a % b === 0 && b > 1 ? ["÷", "÷"] : [])]), v = o === "+" ? a + b : o === "−" ? a - b : o === "×" ? a * b : a / b; how.push([a, o, b, v]); pool = [v, ...pool.slice(2)]; } if (pool[0] > 1 && pool[0] < 101 && how.every(h => h[3] > 0) && !nums.includes(pool[0]) && how.some(h => /[×÷]/.test(h[1]))) return { nums, t: pool[0], how }; } }
  const calc = (a, o, b) => o === "+" ? a + b : o === "−" ? a - b : o === "×" ? a * b : b ? a / b : NaN;
  async function puzzle(el, kind, lv, wi) {
    const shell = h => el.innerHTML = `<div class="puz">${A.scene(wi)}<button class="say" aria-label="Hear it again">${A.icon("speak")}</button>${h}</div>`, lines = kind === "target" ? [C.SAY.target, C.SAY.target2] : [C.SAY[kind]]; const intro = () => { $(".say", el).onclick = () => say(...lines); say(...lines); };
    if (kind === "target") {
      const P = target(lv); let steps = 0; shell(`<div class="tgt"></div><div class="tnums"></div><div class="tops">${["+", "−", "×", "÷"].map(o => `<button data-o="${o}">${o}</button>`).join("")}</div><div class="row"><button class="btn soft undo" aria-label="Start over">${A.icon("back")}<span>Again</span></button><button class="btn soft clue" aria-label="Clue">${A.icon("star")}<span>Clue</span></button></div>`); intro(); $(".tgt", el).textContent = P.t;
      return new Promise(done => { let ns, a, op; const draw = () => { const N = $(".tnums", el); N.innerHTML = ns.map((v, i) => `<button data-i="${i}" class="${a === i ? "on" : ""}">${Dr.fmt(v)}</button>`).join(""); $$(".tops button", el).forEach(b => b.classList.toggle("on", b.dataset.o === op)); $$("button", N).forEach(b => b.onclick = () => { const i = +b.dataset.i; fx.tap(); if (a === null || !op) { a = a === i ? null : i; return draw(); } if (i === a) { a = null; op = null; return draw(); } const v = calc(ns[a], op, ns[i]); if (!(v >= 0) || v % 1) { fx.miss(); b.classList.add("shake"); op = null; return setTimeout(draw, 350); } steps++; ns = ns.filter((_, j) => j !== i && j !== a); ns.push(v); a = ns.length - 1; op = null; fx.step(); draw(); if (ns.length === 1) { if (v === P.t) { fx.good(); burstAt($(".tgt", el), 50); setTimeout(() => done(true), 700); } else { fx.miss(); setTimeout(reset, 900); } } }); }; const reset = () => { ns = [...P.nums]; a = null; op = null; draw(); }; reset(); $$(".tops button", el).forEach(b => b.onclick = () => { if (a === null) return; fx.tap(); op = b.dataset.o; draw(); }); $(".undo", el).onclick = reset; let c = 0; $(".clue", el).onclick = e => { const h = P.how[Math.min(c++, P.how.length - 1)]; e.currentTarget.innerHTML = `<span>${h[0]} ${h[1]} ${h[2]}</span>`; }; NQ.watch?.({ type: "target", P }); });
    }
    const pyr = kind === "pyramid" ? pyramid(lv) : null, sud = kind === "sudoku" ? sudoku(lv) : null, cells = pyr ? pyr.hide : [...Array(16).keys()].filter(k => !sud.q[k >> 2][k & 3]).map(k => (k >> 2) + "," + (k & 3)), right = k => { const [r, c] = k.split(",").map(Number); return pyr ? pyr.rows[r][c] : sud.g[r][c]; }, val = {}; let sel = cells[0];
    const grid = pyr ? `<div class="pyr">${pyr.rows.map((r, i) => `<div>${r.map((v, j) => cells.includes(i + "," + j) ? `<button data-k="${i},${j}" aria-label="empty block"></button>` : `<b>${v}</b>`).join("")}</div>`).join("")}</div>` : `<div class="sud">${sud.q.flatMap((r, i) => r.map((v, j) => v ? `<b>${v}</b>` : `<button data-k="${i},${j}" aria-label="empty box"></button>`)).join("")}</div>`;
    shell(grid + (pyr ? PADK({}) : `<div class="pad four">${[1, 2, 3, 4].map(v => `<button data-c="${v}">${v}</button>`).join("")}</div>`)); intro(); const B = k => $(`[data-k="${k}"]`, el), pick = k => { sel = k; $$("[data-k]", el).forEach(b => b.classList.toggle("on", b.dataset.k === k)); }; pick(sel);
    return new Promise(done => { const ok = k => { const b = B(k); b.classList.remove("on", "bad"); b.classList.add("good"); b.disabled = true; fx.step(); burstAt(b, 10); const left = cells.find(x => !B(x).disabled); if (!left) { fx.good(); burstAt($(".pyr,.sud", el), 50); return setTimeout(() => done(true), 700); } pick(left); }, no = k => { const b = B(k); b.classList.add("bad"); fx.miss(); val[k] = ""; setTimeout(() => { b.textContent = ""; b.classList.remove("bad"); }, 500); };
      $$("[data-k]", el).forEach(b => b.onclick = () => { if (!b.disabled) { fx.tap(); pick(b.dataset.k); } }); const press = c => { const b = B(sel); if (!b || b.disabled || b.classList.contains("bad")) return; if (!pyr) { b.textContent = c; return +c === right(sel) ? ok(sel) : no(sel); } let v = val[sel] || ""; if (c === "del") v = v.slice(0, -1); else if (c !== "ok") v = (v + c).slice(0, 3); val[sel] = v; b.textContent = v; fx.tap(); if (c === "ok" && v) +v === right(sel) ? ok(sel) : no(sel); };
      $$(".pad button", el).forEach(b => b.onclick = () => press(b.dataset.c)); const kd = e => { if (!$(".puz", el)) return removeEventListener("keydown", kd); const k = { Enter: "ok", Backspace: "del" }[e.key] || e.key; if (pyr ? /^(\d|ok|del)$/.test(k) : /^[1-4]$/.test(k)) { e.preventDefault(); press(k); } }; addEventListener("keydown", kd); NQ.watch?.({ type: "puz", right, cells }); });
  }
  NQ.G = { learn, battle, run, blast, match, climb, race, puzzle, askQ, burst, burstAt, make, pyramid, sudoku, target };
  NQ.U = { $, $$, wait, esc, any, rich };
})();
