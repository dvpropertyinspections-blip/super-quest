/* The mini-games. Each takes (el, ctx) and resolves to {n, right} counting first tries. */
(function () {
  const { A, Au, C, St } = RQ, { say, fx } = Au, { shuffle } = St;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const wait = ms => new Promise(r => setTimeout(r, ms)), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const any = a => a[Math.random() * a.length | 0], calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const praise = () => C.SAY["good" + (1 + Math.random() * 6 | 0)], retry = () => C.SAY["try" + (1 + Math.random() * 3 | 0)];
  const D = () => Math.round(RQ.S.diff);

  // ---------- sparks and coins ----------
  let pc, pctx, parts = [], raf = 0;
  function burst(x, y, n = 18, cols = ["#ffe04a", "#ff9d2e", "#fff", "#5ff0ff"], pow = 7) {
    if (calm()) return; if (!pc) { pc = document.createElement("canvas"); pc.id = "fx"; document.body.append(pc); pctx = pc.getContext("2d"); }
    if (pc.width !== innerWidth || pc.height !== innerHeight) { pc.width = innerWidth; pc.height = innerHeight; }
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = pow * (.3 + Math.random()); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, r: 3 + Math.random() * 6, c: any(cols), l: 1, s: Math.random() < .4 }); }
    if (!raf) raf = requestAnimationFrame(function f() { pctx.clearRect(0, 0, pc.width, pc.height); parts = parts.filter(p => p.l > 0); for (const p of parts) { p.x += p.vx; p.y += p.vy; p.vy += .3; p.vx *= .98; p.l -= .022; pctx.globalAlpha = Math.max(0, p.l); pctx.fillStyle = p.c; pctx.beginPath(); if (p.s) pctx.rect(p.x - p.r / 2, p.y - p.r / 2, p.r, p.r); else pctx.arc(p.x, p.y, p.r / 2, 0, 7); pctx.fill(); } pctx.globalAlpha = 1; raf = parts.length ? requestAnimationFrame(f) : 0; if (!raf) pctx.clearRect(0, 0, pc.width, pc.height); });
  }
  const burstAt = (el, ...a) => { const r = el.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2, ...a); };

  // ---------- choosing good wrong answers ----------
  const like = (a, b) => { let s = 0; if (a[0] === b[0]) s += 2; if (a.at(-1) === b.at(-1)) s += 1.5; for (const c of new Set(a)) if (b.includes(c)) s += .6; return s - Math.abs(a.length - b.length) * .5; };
  const TWINS = [["there", "their"]];
  function wrongWords(w, n, m, ok = () => true) {
    const pool = [...new Set([...m.words, ...C.WORLDS[m.wi].missions.filter(x => m.training || x.mi <= m.mi).flatMap(x => x.words)].map(o => o.w))].filter(x => x !== w && ok(C.WORDS[x]) && !TWINS.some(t => t.includes(x) && t.includes(w)));
    const s = shuffle(pool); if (D() >= 3) s.sort((a, b) => like(w, b) - like(w, a) + (Math.random() - .5) * (6 - D())); return s.slice(0, n);
  }
  function wrongSounds(g, n, m) {
    const ipa = C.SOUNDS[g][0], known = []; C.WORLDS.slice(0, m.wi + 1).forEach(W => W.missions.forEach(x => { if (x.wi < m.wi || x.mi <= m.mi) known.push(...x.g); }));
    const same = known.filter(x => (x.length > 1) === (g.length > 1)), src = same.length >= n + 1 ? same : known; const seen = new Set([ipa]);
    return shuffle(src).filter(x => { const i = C.SOUNDS[x][0]; if (seen.has(i)) return false; seen.add(i); return true; }).slice(0, n);
  }
  const nOpts = m => Math.min(4, m.wi === 0 && D() < 3 ? 2 + (D() > 1) : 3 + (D() >= 4));
  const sndLabel = g => ({ a_e: "a–e", i_e: "i–e", o_e: "o–e", u_e: "u–e", yoo: "u–e", dh: "th", uu: "oo" }[g] || g);

  // one question of a given kind
  function makeQ(kind, m, target) {
    const n = nOpts(m) - 1, word = w => ({ t: w, v: w, say: [w] });
    if (kind === "sound") { const g = target; return { skill: "snd", key: "g:" + g, ask: [C.SAY.findSound, 100, "#" + g, 200, "#" + g, 200, C.SOUNDS[g][1]], again: ["#" + g, 200, "#" + g, 200, C.SOUNDS[g][1]], show: St.strength("g:" + g) < 2 ? A.pic(C.SOUNDS[g][2]) : "", big: 1, right: g, opts: shuffle([g, ...wrongSounds(g, n, m)]).map(x => ({ t: sndLabel(x), v: x, say: ["#" + x] })) }; }
    if (kind === "hear") { const w = target.w; return { skill: "read", key: "w:" + w, ask: [C.SAY.findWord, w], again: [w], show: "", big: 1, right: w, opts: shuffle([w, ...wrongWords(w, n, m)]).map(word) }; }
    if (kind === "name") { const w = target.w; return { skill: "read", key: "w:" + w, ask: [C.SAY.nameIt], again: [C.SAY.nameIt, w], show: A.pic(target.pic), right: w, opts: shuffle([w, ...wrongWords(w, n, m, o => o.pic !== target.pic)]).map(word) }; }
    if (kind === "pic") { const w = target.w; const pool = shuffle(Object.values(C.WORDS).filter(o => o.pic && o.pic !== target.pic && o.wi <= m.wi)); const used = new Set([target.pic]), others = pool.filter(o => !used.has(o.pic) && used.add(o.pic)).slice(0, Math.max(2, n)); return { skill: "read", key: "w:" + w, ask: [C.SAY.findPic], again: [w], show: `<b class="word">${esc(w)}</b>`, pics: 1, right: w, opts: shuffle([target, ...others]).map(o => ({ h: A.pic(o.pic), t: o.w, v: o.w, say: [o.w] })) }; }
    if (kind === "gap") { const [s, ...o] = target.split("|"); return { skill: "sent", key: "w:" + o[0].toLowerCase(), ask: [C.SAY.gap], again: [s], show: `<p class="sent">${esc(s).replace("_", "<i class=blank></i>")}</p>`, right: o[0], full: s.replace("_", o[0]), opts: shuffle(o).map(word) }; }
    if (kind === "means") { const [w, d] = target; const all = C.WORLDS.flatMap((W, i) => i <= Math.max(2, m.wi) ? W.missions.flatMap(x => x.v) : []).filter(v => v[1] !== d && v[0] !== w); return { skill: "mean", key: "v:" + w, ask: [C.SAY.means, w], again: [w], show: `<b class="word">${esc(w)}</b>`, long: 1, right: d, opts: shuffle([d, ...shuffle(all).slice(0, 2).map(v => v[1])]).map(x => ({ t: x, v: x, say: [x], sp: 1 })) }; }
    if (kind === "skill") { const [q, ...o] = target; return { skill: "lang", key: null, ask: [q], again: [q], show: `<p class="sent">${esc(q)}</p>`, long: 1, right: o[0], opts: shuffle(o).map(x => ({ t: x, v: x, say: [x], sp: 1 })) }; }
    if (kind === "quiz") { const [q, ...o] = target; return { skill: "story", key: null, ask: [q], again: [q], show: `<p class="sent">${esc(q)}</p>`, long: 1, read: m.wi < 4, right: o[0], opts: shuffle(o).map(x => ({ t: x, v: x, say: [x], sp: 1 })) }; }
  }
  // show a question, wait for the right answer. Wrong picks give help, never a dead end.
  function askQ(box, q, hooks = {}) {
    return new Promise(done => {
      RQ.watch?.(q); // used by the play-test
      box.innerHTML = `<div class="q"><div class="q-show ${q.show ? "" : "none"}">${q.show || ""}</div><button class="say" aria-label="Hear it again">${A.icon("speak")}</button></div>
        <div class="opts ${q.pics ? "pics" : ""} ${q.long ? "long" : ""} ${q.big ? "big" : ""}">${q.opts.map((o, i) => `<div class="opt"><button class="ans" data-i="${i}" ${o.h ? `aria-label="picture ${i + 1}"` : ""}>${o.h || esc(o.t)}</button>${o.sp ? `<button class="osay" data-i="${i}" aria-label="Hear this answer">${A.icon("speak")}</button>` : ""}</div>`).join("")}</div>`;
      let tries = 0, over = false; const btns = $$(".ans", box);
      const readOut = async () => { if (!await say(...q.ask)) return; if (q.read) for (const [i, o] of q.opts.entries()) { if (over || !box.isConnected) return; btns[i].classList.add("lit"); const ok = await say(o.v); btns[i]?.classList.remove("lit"); if (!ok) return; } };
      readOut();
      $(".say", box).onclick = () => q.read ? readOut() : say(...q.again);
      $$(".osay", box).forEach(b => b.onclick = () => say(...q.opts[b.dataset.i].say));
      const key = e => { if (!box.isConnected) return removeEventListener("keydown", key); const i = +e.key - 1; if (i >= 0 && btns[i] && !btns[i].disabled) btns[i].click(); };
      addEventListener("keydown", key);
      btns.forEach(b => b.onclick = async () => {
        if (over) return; const o = q.opts[b.dataset.i];
        if (o.v === q.right) {
          over = true; removeEventListener("keydown", key); b.classList.add("right"); btns.forEach(x => x.disabled = true); fx.good(); burstAt(b); if (tries === 0) St.note(q.skill, q.key, true);
          if (q.full) $(".blank", box) && ($(".blank", box).outerHTML = `<mark>${esc(o.t)}</mark>`);
          await hooks.right?.(tries); await say(...(q.full ? [q.full] : tries ? [q.right.length > 24 ? 0 : q.skill === "snd" ? "#" + q.right : q.right] : Math.random() < .4 ? [praise()] : [q.skill === "snd" ? "#" + q.right : q.right]));
          done(tries === 0);
        } else {
          if (tries === 0) St.note(q.skill, q.key, false, o.v.length < 16 ? o.v : null); tries++; b.classList.add("no"); b.disabled = true; fx.miss(); hooks.wrong?.();
          const r = btns.find(x => q.opts[x.dataset.i].v === q.right);
          if (tries >= 2 || q.opts.length <= 2) { r.classList.add("hint"); say(C.SAY.its, q.right.length > 24 ? 0 : q.skill === "snd" ? "#" + q.right : q.right); } else say(retry(), ...(q.skill === "read" && q.pics ? [q.right] : q.again));
        }
      });
    });
  }

  // ---------- learn: meet the sounds and words ----------
  function wordCard(o) { // letters with sound dots under them
    return `<button class="wcard ${o.w.length > 8 ? "lw" : ""}" data-w="${esc(o.w)}">${o.pic ? A.pic(o.pic) : ""}<span class="parts">${o.parts.map((p, i) => `<i class="${o.snd && o.snd[i] === null ? "silent" : ""} ${p.length > 1 && !o.chunk ? "team" : ""} ${o.chunk ? "chunk" : ""}">${esc(p)}</i>`).join("")}</span></button>`;
  }
  async function soundOut(card, o) {
    const ps = $$(".parts i", card);
    if (o.snd) { for (let i = 0; i < ps.length; i++) { if (o.snd[i] === null) continue; ps[i].classList.add("on"); const end = o.snd[i].includes("_") || o.snd[i] === "yoo" ? ps.at(-1) : null; end?.classList.add("on"); const ok = await say("#" + o.snd[i]); ps[i].classList.remove("on"); end?.classList.remove("on"); if (!ok) return false; } }
    else if (o.chunk) for (const p of ps) { p.classList.add("on"); fx.step(); await wait(260); p.classList.remove("on"); }
    ps.forEach(p => p.classList.add("on")); const ok = await say(o.w); ps.forEach(p => p.classList.remove("on")); return ok;
  }
  async function learn(el, { m }) {
    for (const g of m.g) {
      const [, kw, pic] = C.SOUNDS[g];
      el.innerHTML = `<div class="learn"><button class="gcard" aria-label="sound card"><b>${esc(sndLabel(g))}</b><span>${A.pic(pic)}<em>${esc(kw)}</em></span></button><div class="row"><button class="btn go next">${A.icon("next")}</button></div></div>`;
      const c = $(".gcard", el), play = first => { c.classList.remove("pop"); void c.offsetWidth; c.classList.add("pop"); return say(...(first ? [C.SAY.learn] : []), "#" + g, 200, "#" + g, 200, kw); };
      play(g === m.g[0]); c.onclick = () => { fx.tap(); play(); }; await new Promise(r => $(".next", el).onclick = r); fx.whoosh();
    }
    if (m.tip) {
      const [h, rule, ex] = m.tip;
      el.innerHTML = `<div class="learn"><div class="power"><h2>${esc(h)}</h2><p>${esc(rule)}</p><p class="ex">${esc(ex)}</p></div><div class="row"><button class="say" aria-label="Hear it again">${A.icon("speak")}</button><button class="btn go next">${A.icon("next")}</button></div></div>`;
      const play = first => say(...(first ? [C.SAY.power] : []), rule, 250, ex); play(1); $(".say", el).onclick = () => play(); await new Promise(r => $(".next", el).onclick = r); fx.whoosh();
    }
    const ws = m.words.slice(0, 12), tr = m.hw.map(w => C.WORDS[w]).filter(Boolean);
    el.innerHTML = `<div class="learn"><div class="wgrid">${ws.map(wordCard).join("")}${tr.map(o => wordCard({ ...o, parts: [o.w], snd: null, pic: null }).replace("wcard", "wcard tricky")).join("")}</div><div class="row"><button class="say" aria-label="Hear it again">${A.icon("speak")}</button><button class="btn go next">${A.icon("next")}</button></div></div>`;
    const intro = () => say(m.words[0]?.chunk ? C.SAY.learnChunks : C.SAY.learnWords); intro(); $(".say", el).onclick = intro;
    $$(".wcard", el).forEach(b => b.onclick = () => { b.classList.add("done"); const o = C.WORDS[b.dataset.w]; b.classList.contains("tricky") ? say(b.dataset.w) : soundOut(b, o || m.words.find(x => x.w === b.dataset.w)); });
    await new Promise(r => $(".next", el).onclick = r); return { n: 0, right: 0 };
  }

  // ---------- battle ----------
  function targets(m, n, boss) {
    const out = [], ws = St.pick(m, n), kinds = m.wi === 0 && !boss ? ["hear", "name", "sound", "pic"] : m.wi < 7 ? ["hear", "name", "pic", "gap", "means", "sound"] : m.k?.length ? ["skill", "means", "hear", "gap", "skill", "means", "name", "skill"] : ["means", "gap", "hear", "name", "means"], ks = shuffle(m.k || []);
    const gaps = shuffle([...m.gap, ...(boss ? C.WORLDS[m.wi].bossGap : [])]), means = shuffle(m.v), gs = shuffle(m.g).sort((a, b) => St.strength("g:" + a) - St.strength("g:" + b)); let k = 0;
    for (const o of ws) {
      let q = null; for (let t = 0; t < 8 && !q; t++) { const kd = kinds[k++ % kinds.length]; if (kd === "sound" && gs.length) q = ["sound", gs.shift()]; else if (kd === "gap" && gaps.length) q = ["gap", gaps.shift()]; else if (kd === "skill" && ks.length) q = ["skill", ks.shift()]; else if (kd === "means" && means.length) q = ["means", means.shift()]; else if (kd === "hear") q = ["hear", o]; else if ((kd === "name" || kd === "pic") && o.pic) q = [kd, o]; }
      out.push(q || ["hear", o]);
    }
    return out;
  }
  async function battle(el, { m, boss, mon }) {
    const n = boss ? 14 : 8, qs = targets(m, n, boss); let hp = n, combo = 0, right = 0;
    el.innerHTML = `<div class="battle"><div class="arena">${A.scene(m.wi)}<div class="hp"><b>${esc(mon.name)}</b><span><i style="width:100%"></i></span></div><div class="fighter me">${A.hero(RQ.S.hero)}</div><div class="fighter foe ${boss ? "boss" : ""}">${A.monster(...mon.art)}</div><div class="combo"></div></div><div class="qbox"></div></div>`;
    const me = $(".me", el), foe = $(".foe", el), bar = $(".hp i", el), box = $(".qbox", el), play = (e, c, t = 600) => { e.classList.remove(c); void e.offsetWidth; e.classList.add(c); setTimeout(() => e.classList.remove(c), t); };
    await say(boss ? C.SAY.boss : C.SAY.battle);
    for (const [kind, t] of qs) {
      const ok = await askQ(box, makeQ(kind, m, t), {
        right: async tries => { combo = tries ? 0 : combo + 1; hp--; play(me, "attack"); fx.zap(); await wait(260); play(foe, "hurt"); fx.hit(); const r = foe.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2, combo >= 5 ? 40 : 20); const d = document.createElement("b"); d.className = "dmg"; d.textContent = combo >= 3 ? "x" + combo : "Pow!"; foe.append(d); setTimeout(() => d.remove(), 900); bar.style.width = hp / n * 100 + "%"; me.classList.toggle("aura", combo >= 5); $(".combo", el).textContent = combo >= 3 ? `Combo ${combo}` : ""; if (combo && combo % 3 === 0) RQ.earn(2, foe); },
        wrong: () => { combo = 0; me.classList.remove("aura"); $(".combo", el).textContent = ""; play(foe, "attack"); play(me, "block"); }
      });
      if (ok) right++;
    }
    box.innerHTML = ""; foe.classList.add("dead"); fx.boom(); burstAt(foe, 60); if (boss) { await wait(300); burstAt(foe, 70, undefined, 12); } await wait(900); return { n, right };
  }

  // ---------- sky ride: steer into the right word ----------
  const img = svg => new Promise(r => { const d = document.createElement("div"); d.innerHTML = svg; const n = d.firstChild; n.setAttribute("width", 270); n.setAttribute("height", 310); svg = new XMLSerializer().serializeToString(n); const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg); });
  async function run(el, { m }) {
    const useS = m.g.length >= 2 && m.wi < 6, words = St.pick(m, useS ? 5 : 8), list = [...(useS ? shuffle(m.g).slice(0, 3).map(g => ["sound", g]) : []), ...words.map(o => ["hear", o])];
    const sky = A.SKY[m.wi]; el.innerHTML = `<div class="ride">${A.scene(m.wi)}<canvas aria-label="Steer with the arrow keys or tap a lane"></canvas><button class="say" aria-label="Hear it again">${A.icon("speak")}</button><div class="count"></div></div>`;
    const cv = $("canvas", el), g = cv.getContext("2d"), hero = await img(A.hero({ ...RQ.S.hero, pet: "" }, { noshadow: 1 }));
    await document.fonts?.load?.('700 30px "Andika"').catch(() => {}); let W, H, dpr;
    const size = () => { dpr = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; }; size(); const ro = new ResizeObserver(size); ro.observe(cv);
    let lane = 1, y = null, i = 0, right = 0, tries = 0, gates = null, items = [], t0 = performance.now(), q, over = false, bump = 0, flash = 0, resolve; const top = () => Math.min(74, H * .14), laneY = l => top() + (H - top() - 14) * (l + .5) / 3, hx = () => Math.min(150, W * .19);
    const N = list.length, count = () => $(".count", el).textContent = `${Math.min(i + 1, N)} / ${N}`;
    const serve = () => { const [k, t] = list[i]; if (!q) q = makeQ(k, m, t); let o = q.opts; if (tries) o = [o.find(x => x.v === q.right), o.find(x => x.v !== q.right)]; o = shuffle(o).slice(0, 3); if (!o.some(x => x.v === q.right)) o[0] = q.opts.find(x => x.v === q.right); while (o.length < 3) o.splice(Math.random() * 4 | 0, 0, null); gates = { x: W + 90, o, hit: false }; RQ.watch?.(q, o); say(...(i === 0 && !tries ? [k === "sound" ? C.SAY.runSound : C.SAY.run] : []), ...q.again); count(); };
    const coins = () => { const l = Math.random() * 3 | 0, r = (l + 1 + (Math.random() * 2 | 0)) % 3; for (let k = 0; k < 4; k++) items.push({ k: "coin", l, x: W + 60 + k * 52 }); if (i > 1) items.push({ k: "rock", l: r, x: W + 150 }); };
    const go = l => { lane = Math.max(0, Math.min(2, l)); fx.step(); };
    const key = e => { if (!cv.isConnected) return removeEventListener("keydown", key); if (e.key === "ArrowUp" || e.key === "w") { e.preventDefault(); go(lane - 1); } if (e.key === "ArrowDown" || e.key === "s") { e.preventDefault(); go(lane + 1); } }; addEventListener("keydown", key);
    const point = e => { const r = cv.getBoundingClientRect(), l = Math.floor((e.clientY - r.top - top()) / (H - top() - 14) * 3); if (l !== lane) go(l); }; cv.onpointerdown = e => { point(e); try { cv.setPointerCapture(e.pointerId); } catch (x) {} }; cv.onpointermove = e => { if (e.buttons || e.pointerType === "touch") point(e); };
    $(".say", el).onclick = () => say(...q.again);
    const box = (x, yy, w, h, r) => { g.beginPath(); g.roundRect ? g.roundRect(x, yy, w, h, r) : g.rect(x, yy, w, h); };
    serve();
    const frame = now => {
      if (!cv.isConnected || over) { ro.disconnect(); return; } const dt = Math.min(.05, (now - t0) / 1000); t0 = now; const secs = 7.6 - RQ.S.diff * .75, v = (W + 90 - hx()) / secs * (gates ? 1 : 1.5); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      y = y == null ? laneY(1) : y + (laneY(lane) - y) * Math.min(1, dt * 11); bump = Math.max(0, bump - dt * 2.5); flash = Math.max(0, flash - dt * 2);
      for (let l = 0; l < 3; l++) { g.strokeStyle = l === lane ? "#ffffff88" : "#ffffff30"; g.lineWidth = 4; g.setLineDash([26, 22]); g.lineDashOffset = now / 1000 * v; g.beginPath(); g.moveTo(0, laneY(l) + 44); g.lineTo(W, laneY(l) + 44); g.stroke(); } g.setLineDash([]);
      for (const c of items) { c.x -= v * dt; const cy = laneY(c.l); if (c.k === "coin") { g.save(); g.translate(c.x, cy); g.scale(Math.abs(Math.cos(now / 260 + c.x / 90)) * .8 + .2, 1); g.fillStyle = "#d98d12"; g.beginPath(); g.arc(0, 1, 17, 0, 7); g.fill(); g.fillStyle = "#ffc93c"; g.beginPath(); g.arc(0, -1, 14, 0, 7); g.fill(); g.fillStyle = "#fff3c4"; g.fillRect(-3, -8, 6, 14); g.restore(); } else { g.fillStyle = "#241a38"; g.beginPath(); for (let a = 0; a < 16; a++) { const r = a % 2 ? 20 : 34, t = a / 16 * 6.283 + now / 900; g.lineTo(c.x + Math.cos(t) * r, cy + Math.sin(t) * r); } g.closePath(); g.fill(); g.fillStyle = "#e8394a"; g.beginPath(); g.arc(c.x, cy, 14, 0, 7); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(c.x - 4, cy - 4, 4, 0, 7); g.fill(); }
        if (!c.got && Math.abs(c.x - hx()) < 34 && Math.abs(cy - y) < 40) { c.got = true; if (c.k === "coin") { fx.coin(); RQ.earn(1); const r = cv.getBoundingClientRect(); burst(r.left + c.x, r.top + cy, 6); } else { bump = 1; fx.miss(); } } }
      items = items.filter(c => !c.got && c.x > -60);
      if (gates) {
        gates.x -= v * dt; const pw = Math.min(190, Math.max(120, W * .24)), ph = Math.min(76, (H - top()) / 3 - 14); let fs = Math.min(44, ph * .56);
        gates.o.forEach((o, l) => { if (!o || o.gone) return; const cy = laneY(l), x = gates.x - pw / 2; g.fillStyle = "#241a38"; box(x - 5, cy - ph / 2 - 5, pw + 10, ph + 14, 20); g.fill(); g.fillStyle = o.no ? "#c9bfae" : "#fff8e6"; box(x, cy - ph / 2, pw, ph, 15); g.fill(); g.fillStyle = "#241a38"; let f = fs; g.font = `700 ${f}px Andika, "Comic Sans MS", sans-serif`; const w = g.measureText(o.t).width; if (w > pw - 20) g.font = `700 ${f * (pw - 20) / w}px Andika, "Comic Sans MS", sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(o.t, gates.x, cy + 1); });
        if (!gates.hit && gates.x - pw / 2 < hx() + 40) { const o = gates.o[lane]; gates.hit = true; const r = cv.getBoundingClientRect();
          if (o && o.v === q.right) { if (!tries) { right++; St.note(q.skill, q.key, true); } o.gone = true; fx.good(); burst(r.left + hx() + 50, r.top + laneY(lane), 30); RQ.earn(2); flash = 1; gates = null; i++; tries = 0; q = null; coins(); if (i >= N) { say(praise()); setTimeout(() => { over = true; resolve({ n: N, right }); }, 2400); } else setTimeout(() => cv.isConnected && serve(), 2000); }
          else { if (o) { if (!tries) St.note(q.skill, q.key, false, o.v); o.no = true; bump = 1; tries++; fx.miss(); say(retry()); } gates.end = true; } }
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

  // ---------- blaster: falling words ----------
  async function blast(el, { m }) {
    const useS = m.g.length >= 2 && m.wi < 6, words = St.pick(m, useS ? 5 : 8), list = shuffle([...(useS ? shuffle(m.g).slice(0, 3).map(g => ["sound", g]) : []), ...words.map(o => ["hear", o])]);
    el.innerHTML = `<div class="blast">${A.scene(m.wi)}<div class="field"></div><svg class="beam" aria-hidden="true"><line/></svg><div class="gunner">${A.hero({ ...RQ.S.hero, pet: "" })}</div><button class="say" aria-label="Hear it again">${A.icon("speak")}</button><div class="count"></div></div>`;
    const f = $(".field", el), line = $(".beam line", el), hero = $(".gunner", el); let right = 0;
    await say(useS ? C.SAY.blastSound : C.SAY.blast);
    for (const [i, [k, t]] of list.entries()) {
      const q = makeQ(k, m, t); RQ.watch?.(q); $(".count", el).textContent = `${i + 1} / ${list.length}`; $(".say", el).onclick = () => say(...q.again); say(...q.again);
      const n = q.opts.length; f.innerHTML = q.opts.map((o, j) => `<button class="rock r${j % 3}" data-j="${j}"><span>${esc(o.t)}</span></button>`).join("");
      const rocks = $$(".rock", f).map((b, j) => ({ b, x: (j + .5) / n, y: -.1 - Math.random() * .35, v: .075 + RQ.S.diff * .012 + Math.random() * .02, w: Math.random() * 6 })); let live = true, last = performance.now();
      const step = now => { if (!live || !f.isConnected) return; const dt = Math.min(.05, (now - last) / 1000); last = now; for (const r of rocks) { if (!r.dead) { r.y += r.v * dt; if (r.y > .78) r.y = -.18; r.b.style.transform = `translate(-50%,-50%) translate(${(r.x * f.clientWidth + Math.sin(now / 900 + r.w) * 8).toFixed(1)}px,${(r.y * f.clientHeight).toFixed(1)}px)`; } } requestAnimationFrame(step); }; rocks.forEach(r => { if (calm()) { r.v = 0; r.y = .3; } }); requestAnimationFrame(step);
      let tries = 0;
      await new Promise(done => rocks.forEach(r => r.b.onclick = () => {
        if (r.dead || !live) return; const o = q.opts[r.b.dataset.j], a = hero.getBoundingClientRect(), z = r.b.getBoundingClientRect(), p = el.getBoundingClientRect();
        Object.entries({ x1: a.left + a.width / 2 - p.left, y1: a.top + a.height * .4 - p.top, x2: z.left + z.width / 2 - p.left, y2: z.top + z.height / 2 - p.top }).forEach(([k, v]) => line.setAttribute(k, v)); line.classList.remove("on"); void line.getBoundingClientRect(); line.classList.add("on"); fx.zap();
        if (o.v === q.right) { live = false; if (!tries) { right++; St.note(q.skill, q.key, true); } fx.hit(); burstAt(r.b, 34); RQ.earn(2, r.b); r.b.classList.add("boom"); say(q.skill === "snd" ? "#" + q.right : q.right).then(() => wait(250)).then(done); }
        else { if (!tries) St.note(q.skill, q.key, false, o.v); tries++; fx.miss(); r.dead = true; r.b.classList.add("fade"); if (tries >= 2) { rocks.find(x => q.opts[x.b.dataset.j].v === q.right).b.classList.add("hint"); } say(retry(), ...q.again); }
      }));
    }
    await say(praise()); return { n: list.length, right };
  }

  // ---------- word forge: build words from parts ----------
  async function forge(el, { m }) {
    const list = St.pick(m, 5, o => o.w.length > 1 && o.w.length < 11); let right = 0;
    for (const [i, o] of list.entries()) {
      const parts = o.parts.length > 1 ? o.parts : [...o.w], snd = o.parts.length > 1 ? o.snd : null, flashIt = !snd;
      const extra = snd && D() >= 3 ? shuffle(["m", "t", "a", "i", "s", "p", "o", "b", "e", "d"].filter(x => !parts.includes(x))).slice(0, D() - 2) : [];
      const tiles = shuffle([...parts, ...extra]);
      el.innerHTML = `<div class="forge">${A.scene(m.wi)}<div class="count">${i + 1} / ${list.length}</div><div class="anvil"><div class="fpic">${o.pic ? A.pic(o.pic) : ""}</div><div class="slots">${parts.map(p => `<span style="--n:${p.length}"></span>`).join("")}</div>${flashIt ? `<div class="peek">${esc(o.w)}</div>` : ""}</div><div class="rack">${tiles.map(t => `<button class="tile">${esc(t)}</button>`).join("")}</div><button class="say" aria-label="Hear it again">${A.icon("speak")}</button></div>`;
      const slots = $$(".slots span", el); let at = 0, miss = 0; const again = () => { if (flashIt) { const p = $(".peek", el); p.classList.remove("show"); void p.offsetWidth; p.classList.add("show"); } return say(o.w); };
      $(".say", el).onclick = again; say(...(i ? [] : [C.SAY.forge]), o.w); if (flashIt) $(".peek", el).classList.add("show");
      await new Promise(done => $$(".tile", el).forEach(b => b.onclick = async () => {
        if (b.disabled || at >= parts.length) return;
        if (b.textContent === parts[at]) { $(".peek", el)?.classList.remove("show"); b.disabled = true; b.classList.add("used"); const s = slots[at]; s.textContent = parts[at]; s.classList.add("in"); fx.step(); burstAt(s, 8); if (snd && snd[at]) say("#" + snd[at]); at++; $$(".tile.hint", el).forEach(x => x.classList.remove("hint"));
          if (at === parts.length) { await wait(500); St.note("spell", "w:" + o.w, miss === 0); if (!miss) right++; $(".slots", el).classList.add("glow"); fx.good(); burstAt($(".slots", el), 36); RQ.earn(3, $(".slots", el)); await say(o.w, 150, ...(miss ? [] : [praise()])); done(); } }
        else { miss++; b.classList.remove("shake"); void b.offsetWidth; b.classList.add("shake"); fx.miss(); if (snd && snd[at] && miss < 3) say("#" + snd[at]); else again(); if (miss >= 2) $$(".tile", el).find(x => !x.disabled && x.textContent === parts[at])?.classList.add("hint"); }
      }));
    }
    return { n: list.length, right };
  }

  // ---------- sentence builder ----------
  async function build(el, { m }) {
    const list = shuffle(m.s).slice(0, 3); let right = 0, n = list.length;
    for (const [i, s] of list.entries()) {
      const ws = s.split(" "); el.innerHTML = `<div class="build">${A.scene(m.wi)}<div class="count">${i + 1} / ${list.length}</div><div class="line">${ws.map(w => `<span style="min-width:${Math.max(2, w.length) * .62}em"></span>`).join("")}</div><div class="rack">${shuffle(ws.map((w, j) => [w, j])).map(([w]) => `<button class="tile w">${esc(w)}</button>`).join("")}</div><button class="say" aria-label="Hear it again">${A.icon("speak")}</button></div>`;
      let at = 0, miss = 0; const slots = $$(".line span", el); $(".say", el).onclick = () => say(s); say(...(i ? [] : [C.SAY.build]), s); slots[0].classList.add("now");
      await new Promise(done => $$(".tile", el).forEach(b => b.onclick = async () => {
        if (b.disabled || at >= ws.length) return;
        if (b.textContent === ws[at]) { b.disabled = true; b.classList.add("used"); slots[at].textContent = ws[at]; slots[at].classList.remove("now"); slots[at].classList.add("in"); at++; slots[at]?.classList.add("now"); fx.step(); $$(".tile.hint", el).forEach(x => x.classList.remove("hint")); if (at < ws.length) say(b.textContent.replace(/[^\w'-]/g, "")); else { St.note("sent", null, miss === 0); if (!miss) right++; fx.good(); burstAt($(".line", el), 40); RQ.earn(4, $(".line", el)); await say(s, ...(miss ? [] : [praise()])); done(); } }
        else { miss++; b.classList.remove("shake"); void b.offsetWidth; b.classList.add("shake"); fx.miss(); say(s); if (miss >= 2) $$(".tile", el).find(x => !x.disabled && x.textContent === ws[at])?.classList.add("hint"); }
      }));
    }
    for (const g of m.gap.slice(0, 1)) { el.innerHTML = `<div class="build">${A.scene(m.wi)}<div class="qbox solo"></div></div>`; n++; if (await askQ($(".qbox", el), makeQ("gap", m, g))) { right++; RQ.earn(3); } }
    return { n, right };
  }

  // ---------- memory match ----------
  async function match(el, { m }) {
    const k = D() < 3 ? 4 : 6, uniq = new Set(), pics = shuffle([...m.words, ...C.WORLDS[m.wi].missions.filter(x => x.mi <= m.mi).flatMap(x => x.words)]).filter(o => o.pic && !uniq.has(o.pic) && !uniq.has(o.w) && uniq.add(o.pic) && uniq.add(o.w)); let ws = pics.slice(0, k); if (ws.length < 4) ws = St.pick(m, 4);
    const cards = shuffle(ws.flatMap(o => [{ o, p: 1 }, { o, p: 0 }]));
    el.innerHTML = `<div class="match">${A.scene(m.wi)}<div class="mgrid n${cards.length}">${cards.map((c, i) => `<button class="mcard" data-i="${i}" aria-label="card ${i + 1}"><span class="bk">${A.icon("star")}</span><span class="ft">${c.p ? (c.o.pic ? A.pic(c.o.pic) : A.icon("speak")) : esc(c.o.w)}</span></button>`).join("")}</div><button class="say" aria-label="Hear it again">${A.icon("speak")}</button></div>`;
    $(".say", el).onclick = () => say(C.SAY.match); say(C.SAY.match); let open = [], left = ws.length, lock = false;
    await new Promise(done => $$(".mcard", el).forEach(b => b.onclick = async () => {
      if (lock || b.classList.contains("up")) return; const c = cards[b.dataset.i]; b.classList.add("up"); fx.tap(); open.push([b, c]); if (c.p && c.o.pic && open.length === 1) {} else say(c.o.w);
      if (open.length < 2) return; lock = true; const [[b1, c1], [b2, c2]] = open;
      if (c1.o === c2.o) { await wait(350); b1.classList.add("ok"); b2.classList.add("ok"); fx.good(); burstAt(b1, 14); burstAt(b2, 14); RQ.earn(2, b2); St.note("read", "w:" + c1.o.w, true); await say(c1.o.w); if (!--left) { await say(praise()); done(); } } else { await wait(1300); b1.classList.remove("up"); b2.classList.remove("up"); }
      open = []; lock = false;
    })); return { n: 0, right: 0 };
  }

  // ---------- writing: hear it, spell it ----------
  const flat = s => s.toLowerCase().replace(/[^a-z' ]/g, "").replace(/\s+/g, " ").trim();
  async function write(el, { m }) {
    const ws = St.pick(m, m.wi < 2 ? 3 : 2, o => o.w.length < 9 && (!!o.snd || m.wi > 5)).map(o => o.w), ss = shuffle(m.s).sort((a, b) => a.length - b.length).slice(0, m.wi < 2 ? 1 : 2), list = [...ws, ...ss]; let right = 0;
    for (const [i, s] of list.entries()) {
      const sentence = s.includes(" "), goal = flat(s), gw = goal.split(" "); let v = "", miss = 0;
      el.innerHTML = `<div class="write">${A.scene(m.wi)}<div class="count">${i + 1} / ${list.length}</div><div class="page"><div class="ghost"></div><div class="typed ${sentence ? "s" : ""}" aria-live="polite"></div></div><div class="keys">${["qwertyuiop", "asdfghjkl", "zxcvbnm"].map(r => `<div>${[...r].map(c => `<button data-c="${c}">${c}</button>`).join("")}${r[0] === "z" ? `${goal.includes("'") ? `<button data-c="'">'</button>` : ""}<button data-c="del" class="wide" aria-label="Delete">${A.icon("del")}</button>` : ""}</div>`).join("")}<div>${sentence ? `<button data-c=" " class="space">space</button>` : ""}<button data-c="ok" class="wide ok" aria-label="Check my writing">${A.icon("check")}</button></div></div><button class="say" aria-label="Hear it again">${A.icon("speak")}</button></div>`;
      const out = $(".typed", el), ghost = $(".ghost", el), draw = bad => { const w = v.split(" "); out.innerHTML = sentence ? w.map((x, j) => `<span class="${bad && x !== gw[j] ? "bad" : bad ? "fine" : ""}">${esc(x)}</span>`).join(" ") + `<i class="caret"></i>` : [...goal].map((c, j) => `<span class="box ${bad && v[j] !== c ? "bad" : bad ? "fine" : ""}">${esc(v[j] || "")}</span>`).join(""); };
      draw(); $(".say", el).onclick = () => say(s); say(...(i ? [] : [C.SAY.write]), s);
      await new Promise(done => {
        const check = async () => {
          if (!v.trim()) return say(s); v = flat(v);
          if (v === goal) { removeEventListener("keydown", kd); out.textContent = s; out.classList.add("glow"); St.note("spell", sentence ? null : "w:" + s, miss === 0); if (!miss) right++; fx.good(); burstAt(out, 36); RQ.earn(sentence ? 6 : 3, out); await say(s, ...(miss ? [] : [praise()])); return done(); }
          miss++; fx.miss(); draw(true); if (miss >= 2) ghost.textContent = s; say(retry(), s);
          setTimeout(() => { if (!sentence) { let k = 0; while (k < goal.length && v[k] === goal[k]) k++; if (v === goal) return; v = v.slice(0, k); } else { const w = v.split(" "); let k = 0; while (k < gw.length && w[k] === gw[k]) k++; v = w.slice(0, k).join(" ") + (k ? " " : ""); } draw(); }, 1700);
        };
        const press = c => { fx.tap(); if (c === "ok") return check(); if (c === "del") v = v.slice(0, -1); else if (v.length < goal.length + 12 && (sentence || v.length < goal.length)) v += c; draw(); if (!sentence && v.length === goal.length && c !== "del") check(); };
        const kd = e => { if (!out.isConnected) return removeEventListener("keydown", kd); if (e.metaKey || e.ctrlKey) return; if (/^[a-z' ]$/i.test(e.key)) { e.preventDefault(); if (e.key !== " " || sentence) press(e.key.toLowerCase()); } if (e.key === "Backspace") { e.preventDefault(); press("del"); } if (e.key === "Enter") { e.preventDefault(); press("ok"); } }; addEventListener("keydown", kd);
        $$(".keys button", el).forEach(b => b.onclick = () => press(b.dataset.c));
      });
    }
    return { n: list.length, right };
  }

  // ---------- voice: read it out loud ----------
  // A grown-up switches the microphone on once per device, so a child never meets a permission box mid-game.
  let micState = "?"; const MIC = "reading-quest-mic", micOk = v => { try { if (v !== undefined) localStorage.setItem(MIC, v ? 1 : 0); return localStorage.getItem(MIC) === "1"; } catch (e) { return !!v; } };
  const session = t => { try { if (navigator.audioSession) navigator.audioSession.type = t; } catch (e) {} };
  const lev = (a, b) => { const d = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { let p = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] !== b[j - 1])); p = t; } } return d[b.length]; };
  const heard = (want, got) => { want = flat(want); return got.some(g => { g = flat(g); if ((" " + g + " ").includes(" " + want + " ")) return true; if (want.includes(" ")) { const w = want.split(" "); return w.filter(x => (" " + g + " ").includes(" " + x + " ")).length / w.length >= .7; } return g.split(" ").some(x => lev(x, want) <= (want.length > 3 ? 1 : 0)) || (want.length <= 3 && g.split(" ").some(x => x[0] === want[0] && lev(x, want) <= 1)); }); };
  function listen(btn) { // resolves to a list of guesses, or an error word
    return new Promise(res => {
      const R = window.SpeechRecognition || window.webkitSpeechRecognition; if (!R) return res("none"); let r, done = false; const end = v => { if (done) return; done = true; session("playback"); if (v === "off") micOk(false); btn.classList.remove("on"); clearTimeout(to); res(v); }; const to = setTimeout(() => { try { r.stop(); } catch (e) {} setTimeout(() => end([]), 1200); }, 7000);
      session("play-and-record"); try { r = new R(); r.lang = "en-US"; r.maxAlternatives = 5; r.interimResults = false; r.onresult = e => { const a = []; for (const x of e.results) for (let i = 0; i < x.length; i++) a.push(x[i].transcript); end(a); }; r.onerror = e => end(/not-allowed|service-not-allowed|audio-capture/.test(e.error) ? "off" : []); r.onend = () => setTimeout(() => end([]), 300); r.start(); btn.classList.add("on"); } catch (e) { end("off"); }
    });
  }
  async function voice(el, { m }) {
    const ws = St.pick(m, 4).map(o => o.w), list = [...ws, shuffle(m.s).sort((a, b) => a.length - b.length)[0]]; if (!(window.SpeechRecognition || window.webkitSpeechRecognition) || RQ.S.set.voice === false || !micOk()) micState = "off"; else micState = "on";
    let power = 0;
    for (const [i, w] of list.entries()) {
      const echo = micState === "off", pic = C.WORDS[w]?.pic;
      el.innerHTML = `<div class="voice">${A.scene(m.wi)}<div class="count">${i + 1} / ${list.length}</div><div class="vhero">${A.hero(RQ.S.hero)}</div><div class="spell"><p class="${w.includes(" ") ? "sent" : "word"}">${esc(w)}</p><div class="orb" style="--p:${power}"></div></div><div class="row"><button class="say" aria-label="Hear it">${A.icon("speak")}</button><button class="mic" aria-label="${echo ? "I said it" : "Tap and read out loud"}">${A.icon(echo ? "check" : "mic")}</button></div></div>`;
      let tries = 0, helped = false; const mic = $(".mic", el); say(...(i ? [] : [echo ? C.SAY.voiceEcho : C.SAY.voice])); $(".say", el).onclick = () => { helped = true; say(w); };
      await new Promise(done => { const win = async () => { power++; fx.zap(); burstAt($(".orb", el), 40, ["#5ff0ff", "#fff", "#b48cff"]); $(".orb", el).style.setProperty("--p", power + 1); $(".vhero", el).classList.add("attack"); RQ.earn(3, mic); if (pic) $(".spell", el).insertAdjacentHTML("beforeend", `<div class="vpic">${A.pic(pic)}</div>`); await say(w, 100, praise()); done(); };
        mic.onclick = async () => { if (mic.classList.contains("on") || mic.disabled) return; if (micState === "off") { mic.disabled = true; return win(); } Au.stop(); const r = await listen(mic);
          if (r === "off" || r === "none") { micState = "off"; mic.innerHTML = A.icon("check"); mic.setAttribute("aria-label", "I said it"); return say(C.SAY.voiceEcho); }
          tries++; const v = RQ.S.voice; v.n++; if (heard(w, r)) { v.ok++; if (tries === 1 && !helped && !w.includes(" ")) St.note("say", "w:" + w, true); mic.disabled = true; return win(); }
          if (tries >= 3) { mic.disabled = true; return win(); } fx.miss(); say(retry(), w); }; });
    }
    RQ.S.vmic = micState; return { n: 0, right: 0 };
  }

  // ---------- story: read along, then questions ----------
  async function readBook(el, st, wi, listenOnly) {
    let i = 0, last = [];
    const wordsOf = t => t.split(/\s+/);
    const show = () => new Promise(go => {
      const t = st.pages[i], names = flat(t).split(" "), found = []; for (const w of names) for (const x of [w, w.replace(/s$/, ""), w.replace(/ing$|ed$/, "")]) { const p = C.WORDS[x]?.pic; if (p && !(wi > 7 && x === "can") && !found.includes(p) && !/red-circle|green-circle|black-circle|keycap/.test(p)) { found.push(p); break; } }
      if (found.length) last = found.slice(0, 3); else if (st.pic) last = [st.pic];
      el.innerHTML = `<div class="story">${A.scene(wi)}<div class="cast">${last.map(p => A.pic(p)).join("")}<div class="reader">${A.hero(RQ.S.hero)}</div></div><div class="book"><h2>${i === 0 ? esc(st.t) : ""}</h2><p class="${t.length > 230 ? "xs" : t.length > 120 ? "sm" : ""}">${wordsOf(t).map(w => `<span class="sw">${esc(w)}</span>`).join(" ")}</p><div class="row"><button class="btn soft prev" ${i ? "" : "disabled"} aria-label="Back">${A.icon("back")}</button><button class="say" aria-label="Read to me">${A.icon("speak")}</button><span class="pg">${i + 1} / ${st.pages.length}</span><button class="btn go next" aria-label="Next page">${A.icon("next")}</button></div></div></div>`;
      const sp = $$(".sw", el); let tm = [];
      const read = async first => {
        tm.forEach(clearTimeout); tm = []; if (first && i === 0) { if (!await say(C.SAY.story)) return; } const d = Au.length(t) * 1000, wt = sp.map(s => s.textContent.replace(/[^\w]/g, "").length + 1.6 + (/[.!?]/.test(s.textContent) ? 3.2 : /,/.test(s.textContent) ? 1.6 : 0)), sum = wt.reduce((a, b) => a + b); let at = 0;
        const p = say(t); sp.forEach((s, k) => { tm.push(setTimeout(() => { sp.forEach(x => x.classList.remove("on")); s.classList.add("on"); }, at / sum * d)); at += wt[k]; }); if (await p) { sp.forEach(x => x.classList.remove("on")); $(".next", el)?.classList.add("hint"); }
      };
      if (RQ.S.set.auto !== false || listenOnly) read(true); $(".say", el).onclick = () => read(); sp.forEach(s => s.onclick = () => { tm.forEach(clearTimeout); sp.forEach(x => x.classList.remove("on")); s.classList.add("on"); say(s.textContent.replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, "")).then(() => s.classList.remove("on")); });
      $(".next", el).onclick = () => { tm.forEach(clearTimeout); fx.whoosh(); go(1); }; $(".prev", el).onclick = () => { tm.forEach(clearTimeout); go(-1); };
    });
    while (i < st.pages.length) i = Math.max(0, i + await show());
    let right = 0; Au.stop();
    for (const [k, q] of st.q.entries()) { el.innerHTML = `<div class="story quiz">${A.scene(wi)}<div class="qbox solo"></div></div>`; if (k === 0) await say(C.SAY.quiz); const Q = makeQ("quiz", { wi: listenOnly ? 0 : wi }, q); if (await askQ($(".qbox", el), Q)) { right++; RQ.earn(4); } }
    St.today().st++; St.daily().story++; return { n: st.q.length, right };
  }
  const story = (el, { m }) => readBook(el, m.story, m.wi);
  RQ.G = { listen, micOk, learn, battle, run, blast, forge, build, match, write, voice, story, readBook, burst, burstAt, heard, makeQ, wordCard, soundOut, wrongWords };
  RQ.U = { $, $$, wait, esc, any };
})();
