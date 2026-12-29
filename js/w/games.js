/* The video game: a side-scrolling world drawn on a canvas, the boss battles, and the "Real or Fib" game.
   Each game takes (el, ctx) and resolves to {n, right}, counting first tries. */
(function () {
  const { A, Au, C, St } = WQ, { say, fx } = Au, { shuffle } = St;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const wait = ms => new Promise(r => setTimeout(r, ms)), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const any = a => a[Math.random() * a.length | 0], calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const praise = () => C.SAY["good" + (1 + Math.random() * 7 | 0)];

  // ---------- sparks and coins ----------
  let pc, pctx, parts = [], raf = 0;
  function burst(x, y, n = 18, cols = ["#ffe04a", "#ff9d2e", "#fff", "#5ff0ff"], pow = 7) {
    if (calm()) return; if (!pc) { pc = document.createElement("canvas"); pc.id = "fx"; document.body.append(pc); pctx = pc.getContext("2d"); }
    if (pc.width !== innerWidth || pc.height !== innerHeight) { pc.width = innerWidth; pc.height = innerHeight; }
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = pow * (.3 + Math.random()); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, r: 3 + Math.random() * 6, c: any(cols), l: 1, s: Math.random() < .4 }); }
    if (!raf) raf = requestAnimationFrame(function f() { pctx.clearRect(0, 0, pc.width, pc.height); parts = parts.filter(p => p.l > 0); for (const p of parts) { p.x += p.vx; p.y += p.vy; p.vy += .3; p.vx *= .98; p.l -= .022; pctx.globalAlpha = Math.max(0, p.l); pctx.fillStyle = p.c; pctx.beginPath(); if (p.s) pctx.rect(p.x - p.r / 2, p.y - p.r / 2, p.r, p.r); else pctx.arc(p.x, p.y, p.r / 2, 0, 7); pctx.fill(); } pctx.globalAlpha = 1; raf = parts.length ? requestAnimationFrame(f) : 0; if (!raf) pctx.clearRect(0, 0, pc.width, pc.height); });
  }
  const burstAt = (el, ...a) => { const r = el.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2, ...a); };

  // ---------- pictures for the canvas ----------
  const toImg = (svg, w, h) => new Promise(r => { const d = document.createElement("div"); d.innerHTML = svg; const n = d.firstElementChild; n.setAttribute("xmlns", "http://www.w3.org/2000/svg"); n.setAttribute("width", w); n.setAttribute("height", h); const i = new Image(); i.onload = () => { const c = document.createElement("canvas"); c.width = Math.max(1, w); c.height = Math.max(1, h); try { c.getContext("2d").drawImage(i, 0, 0, c.width, c.height); r(c); } catch (e) { r(i); } }; i.onerror = () => r(null); i.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(n)); });
  // the hero in one moment of a run: legs and arm swing by an angle
  function pose(hero, leg, arm) {
    const d = document.createElement("div"); d.innerHTML = A.hero({ ...hero, pet: "" }, { noshadow: 1 }); const L = $$(".h-legs path", d), rot = (e, a, x, y) => e?.setAttribute("transform", `rotate(${a} ${x} ${y})`);
    rot(L[0], leg, 89, 202); rot(L[2], leg, 89, 202); rot(L[1], -leg, 118, 202); rot(L[3], -leg, 118, 202); rot($(".h-arm", d), arm, 134, 150); return d.innerHTML;
  }
  const T = 64, DECOR = [["bone", "cactus", "spiral-shell", "rock"], ["sunflower", "sheaf-of-rice", "evergreen-tree", "rose"], ["mushroom", "seedling", "potted-plant", "deciduous-tree"], ["anchor", "palm-tree", "coral", "spiral-shell"], ["evergreen-tree", "rock", "balloon", "seedling"], ["amphora", "palm-tree", "cactus", "camel"], ["satellite", "ringed-planet", "star", "crystal-ball"], ["maple-leaf", "tulip", "deciduous-tree", "classical-building"]];

  // ---------- building a level from pieces that are always possible to finish ----------
  function buildLevel(m) {
    let seed = 7919 * (m.wi * 6 + m.mi + 1), x = 0; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = a => a[rnd() * a.length | 0];
    const L = { solids: [], plats: [], movers: [], coins: [], foes: [], orbs: [], gates: [], springs: [], boxes: [], decor: [], flags: [], pillars: [], mode: m.mode || "run" }, run = L.mode === "run", hard = m.wi / 7;
    const ground = (w, h = 0, plain) => { L.solids.push({ x: x * T, y: -h * T, w: w * T, h: 2000 }); if (!plain) for (let i = 1; i < w - 1; i += 2 + rnd() * 3) if (rnd() < .55) L.decor.push({ x: (x + i) * T, y: -h * T, k: rnd() * 4 | 0, s: .8 + rnd() * .7 }); x += w; };
    const coins = (cx, cy, n, arc) => { for (let i = 0; i < n; i++) L.coins.push({ x: (cx + i) * T + 32, y: cy * -T - 30 - (arc ? Math.sin((i + .5) / n * Math.PI) * 60 : 0) }); };
    const foe = (fx1, a, b, k, h = 0) => L.foes.push({ x: fx1 * T, y: k === "bat" ? -h * T - 150 : -h * T, base: k === "bat" ? -h * T - 130 : -h * T, a: a * T, b: b * T, k, d: -1, t: rnd() * 6, w: 58, h: 52 });
    const CH = run ? {
      walk() { ground(8); foe(x - 3, x - 7, x - 1, pick(["puff", "hop"])); coins(x - 7, .3, 4); },
      gap() { ground(4); coins(x - .5, 2, 3, 1); x += 2; ground(4); if (rnd() < .4 + hard * .4) foe(x - 2, x - 3.6, x - .8, "puff"); },
      stairs() { ground(3); ground(3, 1); coins(x - 3, 1.3, 3); ground(3, 2); L.boxes.push({ x: (x - 2) * T, y: -2 * T - 230, n: 3 }); ground(3, 1); ground(2); },
      high() { ground(11); L.plats.push({ x: (x - 9) * T, y: -2 * T, w: 3 * T }, { x: (x - 5) * T, y: -3.4 * T, w: 3 * T }); coins(x - 9, 2.3, 3); coins(x - 5, 3.7, 3); foe(x - 4, x - 9, x - 1, "puff"); },
      boxes() { ground(8); for (const i of [6, 5, 4]) L.boxes.push({ x: (x - i) * T, y: -230, n: i === 5 ? 5 : 2 }); foe(x - 2, x - 7, x - 1, "hop"); },
      spring() { ground(8); L.springs.push({ x: (x - 6) * T, y: 0, t: 0 }); L.plats.push({ x: (x - 5) * T, y: -4.6 * T, w: 4 * T }); coins(x - 5, 4.9, 4); },
      mover() { ground(3); L.movers.push({ x: (x + .4) * T, y: -10, x0: (x + .4) * T, r: 1.2 * T, w: 2.4 * T, t: 0, vx: 0 }); coins(x + .6, 1.6, 3, 1); x += 4.4; ground(3); },
      bats() { ground(9); foe(x - 4, x - 8, x - 1, "bat"); coins(x - 7, .3, 5); },
      hops() { ground(3); x += 1.6; ground(2.4, 1); coins(x - 2, 1.3, 2); x += 1.6; ground(2.4, 1.6); coins(x - 2, 1.9, 2); x += 1.6; ground(3); }
    } : {
      weave() { ground(12); L.pillars.push({ x: (x - 9) * T, w: 90, top: 0, bot: 210 + rnd() * 70 }, { x: (x - 4) * T, w: 90, top: 1, bot: 330 }); coins(x - 9.4, 5, 2); coins(x - 5, 1, 3); },
      bats() { ground(10); foe(x - 5, x - 9, x - 1, "bat"); foe(x - 2, x - 8, x - 1, "bat", 2.4); coins(x - 8, 3, 6, 1); },
      rings() { ground(10); for (let i = 0; i < 8; i++) L.coins.push({ x: (x - 9 + i) * T, y: -200 - Math.sin(i / 7 * 6.28) * 120 }); },
      gapp() { ground(9); L.pillars.push({ x: (x - 5) * T, w: 100, top: 0, bot: 250 }); coins(x - 5.2, 4.8, 3); foe(x - 2, x - 3.5, x - .5, "bat", 1.4); }
    };
    const EASY = run ? ["walk", "boxes", "gap", "walk", "high", "spring", "bats"] : ["rings", "weave", "bats", "gapp"], ALL = run ? [...EASY, "stairs", "gap", "mover", "hops"] : EASY, set = m.wi === 0 && m.mi < 2 ? EASY.slice(0, run ? 6 : 4) : ALL; let last = "";
    const chunk = () => { let k; do k = pick(set); while (k === last); last = k; CH[k](); }, chunks = () => { chunk(); if (rnd() < .55) chunk(); };
    const orb = i => { ground(5, 0, 1); L.orbs.push({ x: (x - 2.5) * T, f: m.facts[i], got: false }); L.flags.push({ x: (x - 3.6) * T }); };
    const gate = i => { ground(12, 0, 1); L.gates.push({ x0: (x - 11) * T, cx: (x - 6) * T, wall: (x - 2) * T, f: m.facts[i], state: 0 }); L.flags.push({ x: (x - 11.4) * T }); };
    ground(6); chunk(); orb(0); chunks(); orb(1); chunks(); gate(0); chunks(); orb(2); chunks(); gate(1); chunk(); orb(3); chunks(); gate(2); chunks(); gate(3); ground(8, 0, 1); L.end = (x - 4) * T; L.w = x * T; L.solids = L.solids.reduce((a, o) => { const p = a.at(-1); if (p && p.y === o.y && Math.abs(p.x + p.w - o.x) < 1) p.w += o.w; else a.push(o); return a; }, []); return L;
  }

  // ---------- the game engine, shared by levels and bosses ----------
  async function engine(el, m, L, boss) {
    const wi = m.wi, sky = A.SKY[wi], touch = matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 0, swim = L.mode === "swim", fly = L.mode === "fly", free = swim || fly;
    el.innerHTML = `<div class="quest"><canvas aria-label="Run and jump game. Use the arrow keys and the space bar."></canvas><div class="qhud"><span class="hearts" aria-label="hearts"></span><span class="orbs">${boss ? "" : m.facts.map(() => "<i></i>").join("")}</span></div>${boss ? `<div class="hp"><b>${esc(C.WORLDS[wi].boss)}</b><span><i style="width:100%"></i></span></div>` : ""}<div class="ask" hidden><button class="say" aria-label="Hear it again">${A.icon("speak")}</button><p></p></div><div class="tip" hidden></div><div class="pads ${touch ? "" : "off"}"><div class="pad-lr" aria-label="Run left or right"><i>${A.icon("left")}</i><i>${A.icon("right")}</i></div><div class="pad-j" aria-label="Jump">${A.icon("jump")}</div></div></div>`;
    const Q = $(".quest", el), cv = $("canvas", Q), g = cv.getContext("2d"), ask = $(".ask", Q);
    let W = 0, H = 0, s = 1, dpr = 1, by = 0, im = {}, tile, ver = 0, pats = {};
    const heroNow = () => WQ.S_.hero;
    async function art() {
      const my = ++ver, k = s * dpr, hh = Math.round(136 * k), hw = Math.round(136 * k * 270 / 310), o = {}, jobs = [];
      const put = (n, svg, w, h) => jobs.push(toImg(svg, Math.round(w), Math.round(h)).then(c => o[n] = c));
      put("stand", pose(heroNow(), 0, 0), hw, hh); [[-30, 14], [-10, 4], [30, -14], [10, -4]].forEach(([a, b], i) => put("run" + i, pose(heroNow(), a, b), hw, hh)); put("jump", pose(heroNow(), 38, -30), hw, hh);
      if (heroNow().pet) put("pet", A.pic(A.SHOP.find(x => x.id === heroNow().pet)?.pic), 46 * k, 46 * k);
      [0, 1, 2].forEach(i => put(["puff", "bat", "hop"][i], A.monster(wi, i).replace(/<ellipse[^>]*0003"\/>/, ""), 104 * k, 104 * k)); if (boss) put("boss", A.monster(wi, 6).replace(/<ellipse[^>]*0003"\/>/, ""), 330 * k, 330 * k);
      DECOR[wi].forEach((n, i) => put("d" + i, A.pic(n), 96 * k, 96 * k)); put("coin", A.pic("coin") || A.icon("coin"), 40 * k, 40 * k); put("chest0", A.chest(false), 150 * k, 135 * k); put("chest1", A.chest(true), 150 * k, 135 * k); put("flag", `<svg viewBox="0 0 60 90"><path d="M12 88V6" stroke="#241a38" stroke-width="7" stroke-linecap="round"/><path d="M14 8H54L42 23L54 38H14Z" fill="${sky.ac}" stroke="#241a38" stroke-width="4" stroke-linejoin="round"/></svg>`, 56 * k, 84 * k);
      const l = A.layers(wi), bh = Math.round((by + 50) * dpr), bw = Math.round(bh * 1200 / 700); for (const n of ["back", "far", "mid"]) put(n, A.svgOf(l[n]), Math.min(bw, 2400), Math.min(bh, 1400));
      for (const f of new Set([...L.orbs.map(x => x.f), ...L.gates.map(x => x.f)])) { if (!boss) put("p:" + f.pic, A.pic(f.pic), 92 * k, 92 * k); f.opts.forEach(x => put("p:" + x.pic, A.pic(x.pic), 92 * k, 92 * k)); } for (const p of ["check-mark-button", "cross-mark"]) put("p:" + p, A.pic(p), 92 * k, 92 * k);
      await Promise.all(jobs); if (my !== ver) return;
      const t = document.createElement("canvas"); t.width = t.height = Math.round(T * k); const c = t.getContext("2d"); c.scale(k, k); c.fillStyle = sky.gr; c.fillRect(0, 0, T, T); c.fillStyle = "#0000001c"; [[8, 34, 14, 9], [38, 46, 18, 10], [30, 26, 9, 6]].forEach(r => { c.beginPath(); c.roundRect ? c.roundRect(...r, 4) : c.rect(...r); c.fill(); }); c.fillStyle = "#0002"; c.beginPath(); c.moveTo(0, 0); c.lineTo(T, 0); c.lineTo(T, 20); for (let i = 4; i > 0; i--) c.quadraticCurveTo(i * 16 - 8, 34, i * 16 - 16, 20); c.fill(); c.fillStyle = sky.top; c.beginPath(); c.moveTo(0, 0); c.lineTo(T, 0); c.lineTo(T, 14); for (let i = 4; i > 0; i--) c.quadraticCurveTo(i * 16 - 8, 29, i * 16 - 16, 14); c.fill(); c.fillStyle = "#fff6"; c.fillRect(0, 0, T, 5); tile = t; im = o; pats = {};
    }
    let artT = 0; const size = () => { const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h || (w === W && h === H)) return; W = w; H = h; dpr = Math.min(2, devicePixelRatio || 1); const tall = H > W; s = Math.min(H / 620, W / (tall ? 540 : 700)); by = H * (tall ? .63 : touch ? .72 : .78); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); clearTimeout(artT); if (im.stand) artT = setTimeout(art, 120); };
    size(); const ro = new ResizeObserver(size); ro.observe(cv); await art(); await document.fonts?.load?.('700 30px "Andika"').catch(() => {}); if (!Q.isConnected) return null;

    // ----- controls -----
    const key = { l: false, r: false, j: false }; let jumpBuf = 0, frozen = false, over = false, tNow = 0;
    const press = (k, v) => { if (k === "j" && v && !key.j) jumpBuf = .14; key[k] = v; };
    const MAP = { ArrowLeft: "l", a: "l", A: "l", ArrowRight: "r", d: "r", D: "r", ArrowUp: "j", " ": "j", w: "j", W: "j" };
    const kd = e => { const k = MAP[e.key]; if (!k || !Q.isConnected || e.metaKey || e.ctrlKey) return; if (frozen) { if (e.key === " " && $(".fcard .nx")) return; } e.preventDefault(); press(k, true); }, ku = e => { const k = MAP[e.key]; if (k) press(k, false); }, blur = () => { key.l = key.r = key.j = false; };
    addEventListener("keydown", kd); addEventListener("keyup", ku); addEventListener("blur", blur);
    const lr = $(".pad-lr", Q), jb = $(".pad-j", Q), side = e => { const r = lr.getBoundingClientRect(), right = e.clientX > r.left + r.width / 2; key.l = !right; key.r = right; lr.className = "pad-lr " + (right ? "R" : "L"); };
    const cap = (n, e) => { try { n.setPointerCapture(e.pointerId); } catch (x) {} };
    lr.onpointerdown = e => { e.preventDefault(); cap(lr, e); side(e); }; lr.onpointermove = e => { if (key.l || key.r) side(e); }; lr.onpointerup = lr.onpointercancel = lr.onlostpointercapture = () => { key.l = key.r = false; lr.className = "pad-lr"; };
    jb.onpointerdown = e => { e.preventDefault(); cap(jb, e); press("j", true); jb.classList.add("on"); }; jb.onpointerup = jb.onpointercancel = jb.onlostpointercapture = () => { press("j", false); jb.classList.remove("on"); };
    Q.addEventListener("touchstart", () => $(".pads", Q).classList.remove("off"), { passive: true }); Q.addEventListener("contextmenu", e => e.preventDefault());

    // ----- the player -----
    const P = { x: 2.2 * T, y: 0, vx: 0, vy: 0, w: 42, h: 84, dir: 1, on: true, air: 0, hurt: 0, run: 0, hearts: 5, safe: 2.2 * T, sq: 0 }; let cam = 0, camY = 0, clear = 0, clearTo = 0, dust = [], pops = [], zap = null, shake = 0;
    const hearts = () => $(".hearts", Q).innerHTML = [1, 2, 3, 4, 5].map(i => `<svg viewBox="0 0 24 24" class="${i <= P.hearts ? "on" : ""}"><path d="M12 21C5 15 2 12 2 8a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 4-3 7-10 13Z"/></svg>`).join(""); hearts();
    const scr = (x, y) => { const r = cv.getBoundingClientRect(); return [r.left + (x - cam) * s, r.top + by + (y - camY) * s]; }, boom = (x, y, n, c) => burst(...scr(x, y), n, c);
    const puff = (x, y, n = 6, c = "#fff") => { for (let i = 0; i < n; i++) dust.push({ x, y, vx: (Math.random() - .5) * 220, vy: -Math.random() * 160, r: 6 + Math.random() * 10, l: 1, c }); };
    const pop = (x, y, t) => pops.push({ x, y, t, l: 1 });
    function ouch(dx) { if (P.hurt > 0 || frozen) return; P.hearts--; P.hurt = 1.6; P.vx = dx * 420; P.vy = -420; fx.ouch(); shake = .25; hearts(); if (P.hearts <= 0) setTimeout(() => back(true), 350); }
    function back(all) { if (all) { P.hearts = 5; hearts(); say(C.SAY.heart); } P.x = P.safe; P.y = groundAt(P.safe) - 4; P.vx = P.vy = 0; P.hurt = 1.2; puff(P.x, P.y - 40, 12, "#fff"); }
    const groundAt = x => { const q = L.solids.find(o => x >= o.x && x < o.x + o.w); return q ? q.y : 0; };

    // ----- answer blocks -----
    let blocks = [], onBump = null;
    const setBlocks = (opts, cx) => { const gap = Math.min(178, (W / s - 20) / opts.length), w = gap - 22; if (boss) cx = Math.max(cx, opts.length * gap / 2 + 8); blocks = opts.map((o, i) => ({ ...o, x: cx + (i - (opts.length - 1) / 2) * gap - w / 2, y: -186 - 128, w, h: 128, t0: o.t, bump: 0, in: 0, delay: i * .12 })); };
    const showAsk = (text, again) => { ask.hidden = false; $("p", ask).textContent = text; $(".say", ask).onclick = again; }, hideAsk = () => { ask.hidden = true; };
    const readOut = async (q, first) => { if (!await say(...(first || []), q.say)) return; for (const b of [...blocks]) { if (b.no || !blocks.includes(b)) continue; b.lit = 1; const ok = await say(b.voice || b.t); b.lit = 0; if (!ok) return; } };
    // asks one question with blocks, and resolves true when it was right first time
    function question(q, cx, first) {
      return new Promise(done => {
        let tries = 0; setBlocks(q.opts, cx); WQ.watch?.(q); showAsk(q.text, () => readOut(q)); readOut(q, first);
        onBump = b => {
          if (b.no || b.in < 1) return; b.bump = 1;
          if (b.ok) { onBump = null; b.win = 1; fx.good(); boom(b.x + b.w / 2, b.y + 60, 34); St.touchStreak(); if (!tries) St.note({ fact: q.f.id, skill: q.f.topic }, true); blocks.forEach(o => { if (o !== b) o.no = 1; }); WQ.earn(tries ? 1 : 3); pop(b.x + b.w / 2, b.y - 10, tries ? "+1" : "+3"); setTimeout(() => { blocks = []; hideAsk(); }, 1500); say(...(q.after || [b.voice || b.t]), ...(!tries && Math.random() < .5 ? [praise()] : [])); done([!tries, b]); }
          else { if (!tries) St.note({ fact: q.f.id, skill: q.f.topic }, false); tries++; b.no = 1; fx.miss(); shake = .15; puff(b.x + b.w / 2, b.y + b.h, 10, "#cfc4de"); const left = blocks.filter(o => !o.no); if (left.length === 1) { left[0].hint = 1; say(...(q.fix || q.f.lines), C.SAY.its); } else say(C.SAY.try2, ...q.f.lines); }
        };
      });
    }
    const mcq = f => ({ f, text: f.q, say: f.q, opts: shuffle(f.opts).map(o => ({ t: o.t, pic: o.pic, ok: o.v === 0 })) });
    const tf = (f, real) => ({ f, text: real ? f.lines[0] : f.fib, say: real ? f.lines[0] : f.fib, opts: [{ t: "Real", voice: C.SAY.real, pic: "check-mark-button", ok: real }, { t: "Fib", voice: C.SAY.fib, pic: "cross-mark", ok: !real }], after: real ? [C.SAY.real] : [C.SAY.fib, ...f.lines], fix: f.lines });

    // ----- a fact card -----
    async function fact(f, first) {
      frozen = true; blur(); fx.orb(); const d = document.createElement("div"); d.className = "fcard"; d.innerHTML = `<div><span class="fpic">${A.pic(f.pic)}</span><div class="ftx"><h2>${esc(f.t)}</h2><p>${f.lines.map(l => `<span>${esc(l)}</span>`).join(" ")}</p></div><div class="row"><button class="say" aria-label="Hear it again">${A.icon("speak")}</button><button class="btn go nx" aria-label="Next" disabled>${A.icon("next")}</button></div></div>`; Q.append(d);
      const sp = $$("p span", d), nx = $(".nx", d); let run = 0;
      const read = async pre => { const my = ++run; if (pre && !await say(...pre)) return; for (const [i, l] of f.lines.entries()) { if (my !== run || !d.isConnected) return; sp.forEach((e, j) => e.classList.toggle("on", j === i)); const ok = await say(l); if (!ok) { if (my === run) sp.forEach(e => e.classList.remove("on")); return; } } sp.forEach(e => e.classList.remove("on")); nx.disabled = false; nx.classList.add("hint"); };
      setTimeout(() => nx.disabled = false, 2600); read(first ? [C.SAY.fact] : null); $(".say", d).onclick = () => read(); if (!WQ.S_.found[f.id]) { WQ.S_.found[f.id] = St.day(); WQ.earn(2); }
      await new Promise(r => { nx.onclick = r; const en = e => { if (!d.isConnected) return removeEventListener("keydown", en); if (/^(Enter| |ArrowRight)$/.test(e.key) && !nx.disabled && !e.repeat) { e.preventDefault(); e.stopPropagation(); removeEventListener("keydown", en); r(); } }; addEventListener("keydown", en); });
      run++; Au.stop(); fx.whoosh(); d.remove(); blur(); jumpBuf = 0; frozen = false;
    }

    // ----- moving and bumping into things -----
    const hit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
    const G0 = swim ? 620 : fly ? 1250 : 2450, limitL = () => boss ? cam + 24 : 24;
    function step(dt) {
      tNow += dt; P.hurt = Math.max(0, P.hurt - dt); shake = Math.max(0, shake - dt); clear += (clearTo - clear) * Math.min(1, dt * 1.6); P.sq *= 1 - Math.min(1, dt * 9);
      for (const o of L.movers) { o.t += dt; const nx = o.x0 + (Math.sin(o.t * .9) + 1) / 2 * o.r; o.vx = (nx - o.x) / dt; o.x = nx; } for (const o of L.springs) o.t = Math.max(0, o.t - dt * 4); for (const b of blocks) { b.delay -= dt; if (b.delay < 0) b.in = Math.min(1, b.in + dt * 4); b.bump = Math.max(0, b.bump - dt * 5); } for (const b of L.boxes) b.b = Math.max(0, (b.b || 0) - dt * 6);
      for (const p of dust) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt; p.l -= dt * 2; } dust = dust.filter(p => p.l > 0); for (const p of pops) { p.y -= 70 * dt; p.l -= dt * 1.1; } pops = pops.filter(p => p.l > 0); if (zap) { zap.l -= dt * 2.4; if (zap.l <= 0) zap = null; }
      if (frozen) return;
      const want = (key.r ? 1 : 0) - (key.l ? 1 : 0), top = swim ? 250 : 320, acc = P.on ? 2600 : free ? 1300 : 1900; if (P.hurt < 1.35) { if (want) { P.vx += want * acc * dt; P.vx = Math.max(-top, Math.min(top, P.vx)); P.dir = want; } else P.vx -= Math.sign(P.vx) * Math.min(Math.abs(P.vx), (P.on ? 2600 : 900) * dt); }
      jumpBuf -= dt; P.air = P.on ? 0 : P.air + dt;
      if (free) { if (key.j || jumpBuf > 0) { P.vy -= (swim ? 1900 : 3000) * dt; if (Math.random() < dt * 26) dust.push({ x: P.x - P.dir * 24, y: P.y - (fly ? 34 : 80), vx: -P.vx * .2, vy: fly ? 260 : -60, r: 5 + Math.random() * 7, l: .8, c: fly ? any(["#ffe04a", "#ff9d2e", "#fff"]) : "#dff6ff" }); } P.vy = Math.max(-360, Math.min(swim ? 260 : 420, P.vy)); if (P.y - P.h < -500 && P.vy < 0) P.vy = 40; }
      else if (jumpBuf > 0 && P.air < .12) { P.vy = -930; P.on = false; P.air = 1; jumpBuf = 0; P.sq = -.18; fx.jump(); puff(P.x, P.y, 4); }
      else if (!key.j && P.vy < -380 && !P.sprung) P.vy += 3200 * dt;
      P.vy += G0 * dt; if (P.vy > 1000) P.vy = 1000; if (P.vy > 0) P.sprung = false;
      // sideways
      P.x += P.vx * dt; const box = () => ({ x: P.x - P.w / 2, y: P.y - P.h, w: P.w, h: P.h });
      if (P.x < limitL() + P.w / 2) { P.x = limitL() + P.w / 2; P.vx = 0; } const wall = L.gates.find(q => q.state < 2), maxX = boss ? L.stop : L.w - 20; if (P.x > maxX) { P.x = maxX; P.vx = 0; } if (wall && P.x > wall.wall - 26) { P.x = wall.wall - 26; P.vx = Math.min(0, P.vx); }
      const pil = L.pillars.map(o => o.top ? { x: o.x, y: -900, w: o.w, h: 900 - o.bot } : { x: o.x, y: -o.bot, w: o.w, h: o.bot });
      for (const o of [...L.solids, ...pil]) { const b = box(); b.h -= 10; if (hit(b, o)) { P.x = P.vx > 0 || (P.vx === 0 && P.x < o.x + o.w / 2) ? o.x - P.w / 2 - .01 : o.x + o.w + P.w / 2 + .01; P.vx = 0; } }
      // up and down
      const py = P.y; P.y += P.vy * dt; const was = P.on; P.on = false; const land = y => { if (!was && P.vy > 420) { P.sq = .16; puff(P.x, y, 4); } P.y = y; P.vy = 0; P.on = true; };
      for (const o of [...L.solids, ...pil]) if (hit(box(), o)) { if (P.vy >= 0 && py <= o.y + 14) land(o.y); else if (P.vy < 0) { P.y = o.y + o.h + P.h + .01; P.vy = 20; } }
      if (P.vy >= 0) for (const o of [...L.plats, ...L.movers]) if (P.x + 16 > o.x && P.x - 16 < o.x + o.w && py <= o.y + 6 && P.y >= o.y) { land(o.y); if (o.x0 !== undefined) P.x += o.vx * dt; }
      for (const o of L.boxes) { const q = { x: o.x, y: o.y, w: T, h: T }; if (!hit(box(), q)) continue; if (P.vy < 0 && py - P.h >= o.y + T - 16) { P.y = o.y + T + P.h; P.vy = 60; o.b = 1; if (o.n > 0) { o.n--; fx.coin(); WQ.earn(1); pop(o.x + 32, o.y - 10, "+1"); boom(o.x + 32, o.y, 6); } else fx.bump(); } else if (P.vy >= 0 && py <= o.y + 14) land(o.y); else { P.x = P.x < o.x + 32 ? o.x - P.w / 2 : o.x + T + P.w / 2; P.vx = 0; } }
      for (const o of blocks) { if (o.no || o.in < 1 || o.win) continue; const b = box(); if (!hit(b, o)) continue; if (free) { P.vy = Math.abs(P.vy) * .4 + 60; P.y = Math.max(P.y, o.y + o.h + P.h); onBump?.(o); } else if (P.vy < 0) { P.y = o.y + o.h + P.h + .01; P.vy = 60; fx.bump(); onBump?.(o); } }
      for (const o of L.springs) if (P.vy > 0 && Math.abs(P.x - o.x - 32) < 44 && P.y > o.y - 26) { P.vy = -1330; P.sprung = true; P.on = false; P.air = 1; o.t = 1; P.sq = -.25; fx.spring(); }
      if (P.on && !frozen) { P.run += Math.abs(P.vx) * dt; }
      if (P.y > 520) { fx.ouch(); P.hearts--; hearts(); back(P.hearts <= 0); }
      for (const c of L.coins) if (!c.got && Math.abs(c.x - P.x) < 42 && Math.abs(c.y - (P.y - 44)) < 58) { c.got = 1; fx.coin(); WQ.earn(1); boom(c.x, c.y, 5); }
      L.coins = L.coins.filter(c => !c.got);
      // fog monsters
      for (const f of L.foes) {
        if (f.dead) { f.dead += dt; f.y += 500 * f.dead * dt; continue; } if (f.x < cam - 300 || f.x > cam + W / s + 300) continue; f.t += dt; const v = f.k === "bat" ? 70 : f.k === "hop" ? 60 : 55; f.x += f.d * v * dt; if (f.x < f.a) f.d = 1; if (f.x > f.b) f.d = -1; if (f.k === "bat") f.y = f.base + Math.sin(f.t * 2.2) * 46; if (f.k === "hop") f.y = f.base - Math.abs(Math.sin(f.t * 2.6)) * 70;
        if (Math.abs(f.x - P.x) < 44 && P.y > f.y - f.h && P.y - P.h < f.y - 6) { if (P.vy > 40 && P.y < f.y - 8) { f.dead = .01; P.vy = key.j ? -820 : -560; P.on = false; fx.stomp(); puff(f.x, f.y - 26, 12, A.FOG[wi][0]); WQ.earn(1); pop(f.x, f.y - 60, "+1"); } else ouch(P.x < f.x ? -1 : 1); }
      }
      L.foes = L.foes.filter(f => !(f.dead > 1));
      tick?.(dt);
      const vw = W / s; let to = P.x - vw * .4 + P.dir * 30, a = L.gates.find(q => q.state === 1); if (a) to = a.cx - vw / 2; if (boss) to = L.camX; else to = Math.max(0, Math.min(L.w - vw, to)); cam += (to - cam) * Math.min(1, dt * (a ? 5 : 7)); const ty = Math.min(0, P.y - P.h + (by / s) - 150); camY += (ty - camY) * Math.min(1, dt * 5);
    }

    // ----- drawing -----
    const img = (n, x, y, w, h) => { const i = im[n]; if (i) g.drawImage(i, x, y, w, h); };
    const rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); };
    const label = (t, x, y, w, max = 27) => { let fs = max; const set = z => g.font = `700 ${z}px Andika, "Comic Sans MS", sans-serif`, ws = t.split(" "); set(fs); let rows = [t]; if (g.measureText(t).width > w && ws.length > 1) { let best = null; for (let i = 1; i < ws.length; i++) { const a = ws.slice(0, i).join(" "), b = ws.slice(i).join(" "), z = Math.max(g.measureText(a).width, g.measureText(b).width); if (!best || z < best[0]) best = [z, a, b]; } rows = best.slice(1); fs = 21; set(fs); } const mw = Math.max(...rows.map(r => g.measureText(r).width)); if (mw > w) { fs *= w / mw; set(fs); } rows.forEach((r, i) => g.fillText(r, x, y + (i - (rows.length - 1) / 2) * fs * 1.02)); };
    function layer(n, k, y) { const i = im[n]; if (!i) return; const h = by + 50, w = h * 1200 / 700, off = cam * s * k; for (let q = Math.floor(off / w); q * w - off < W; q++) { const x = q * w - off; if (q & 1) { g.save(); g.translate(x + w, y); g.scale(-1, 1); g.drawImage(i, 0, 0, w + 1, h); g.restore(); } else g.drawImage(i, x, y, w + 1, h); } }
    // the sun, moon and Earth are drawn once, never repeated
    function still(n, y) { const i = im[n]; if (!i) return; const h0 = by + 50, w = Math.max(h0 * 1200 / 700, W), h = w * 700 / 1200, go = L.w ? Math.min(1, Math.max(0, cam / L.w)) : 0; g.drawImage(i, -(w - W) * (.25 + go * .5), h0 - h + y, w, h); }
    function draw() {
      g.setTransform(dpr, 0, 0, dpr, 0, 0); const sg = pats.sky || (pats.sky = (() => { const q = g.createLinearGradient(0, 0, 0, by); q.addColorStop(0, sky.a); q.addColorStop(.9, sky.b); return q; })()); g.fillStyle = sg; g.fillRect(0, 0, W, H);
      const up = -camY * s; still("back", up * .1); wi === 6 ? still("far", up * .2) : layer("far", .22, up * .3); layer("mid", .45, up * .6);
      if (swim) { const q = pats.sea || (pats.sea = (() => { const z = g.createLinearGradient(0, 0, 0, H); z.addColorStop(0, "#38b6e8aa"); z.addColorStop(1, "#0c4f94dd"); return z; })()); g.fillStyle = q; g.fillRect(0, 0, W, H); g.fillStyle = "#ffffff16"; for (let i = 0; i < 4; i++) { const x = W * (.1 + i * .27) + Math.sin(tNow * .5 + i) * 20; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 60, 0); g.lineTo(x - 60, H); g.lineTo(x - 180, H); g.fill(); } g.strokeStyle = "#ffffff66"; g.lineWidth = 2; for (let i = 0; i < 14; i++) { const x = (i * 97 - cam * s * .6 % W + W * 9) % W, y = H - (tNow * (30 + i % 5 * 12) + i * 83) % H; g.beginPath(); g.arc(x, y, 3 + i % 4 * 2, 0, 7); g.stroke(); } }
      // the fog over the land gets thinner with every fact
      const fa = (1 - clear) * .62; if (fa > .02) { const q = pats.fog || (pats.fog = (() => { const z = g.createLinearGradient(0, by * .15, 0, by + 40); z.addColorStop(0, "#cbbfe800"); z.addColorStop(.6, "#cbbfe8cc"); z.addColorStop(1, "#dcd4f0"); return z; })()); g.globalAlpha = fa; g.fillStyle = q; g.fillRect(0, 0, W, H); g.fillStyle = "#e6dff5"; for (let i = 0; i < 7; i++) { const w = W * .34, x = ((i * W * .23 + tNow * (10 + i * 3) - cam * s * .3) % (W + w) + W + w) % (W + w) - w / 2; g.beginPath(); g.ellipse(x, by - 20 - (i % 3) * 46 * s, w * .5, 44 * s, 0, 0, 7); g.fill(); } g.globalAlpha = 1; }
      const sx = shake > 0 ? Math.sin(tNow * 90) * 7 * shake * 4 : 0; g.setTransform(dpr * s, 0, 0, dpr * s, (-cam * s + sx) * dpr, (by - camY * s) * dpr); g.textAlign = "center"; g.textBaseline = "middle"; const x0 = cam - 120, x1 = cam + W / s + 120, vis = (x, w = 0) => x + w > x0 && x < x1;
      for (const d of L.decor) if (vis(d.x - 60, 120)) { const z = 84 * d.s; img("d" + d.k, d.x - z / 2, d.y - z + 5, z, z); }
      const depth = (H - by) / s + camY + 40; for (const o of L.solids) if (vis(o.x, o.w)) { g.fillStyle = sky.gr; g.fillRect(o.x, o.y + 4, o.w, Math.max(0, depth - o.y)); if (tile) { const n = Math.ceil(o.w / T), a = Math.max(0, Math.floor((x0 - o.x) / T)); g.save(); g.beginPath(); g.rect(o.x, o.y - 2, o.w, 80); g.clip(); for (let i = a; i < n && o.x + i * T < x1; i++) g.drawImage(tile, o.x + i * T, o.y, T + .6, T); g.restore(); } g.fillStyle = "#0002"; g.fillRect(o.x, o.y + T, 7, Math.max(0, depth - o.y - T)); g.fillRect(o.x + o.w - 7, o.y + T, 7, Math.max(0, depth - o.y - T)); }
      for (const o of L.pillars) if (vis(o.x, o.w)) { const y = o.top ? -900 : -o.bot, h = o.top ? 900 - o.bot : o.bot; g.fillStyle = "#241a38"; rr(o.x - 4, y - 4, o.w + 8, h + 8, 24); g.fill(); g.fillStyle = sky.gr; rr(o.x, y, o.w, h, 20); g.fill(); g.fillStyle = sky.top; rr(o.x, o.top ? y + h - 24 : y, o.w, 24, 12); g.fill(); g.fillStyle = "#0002"; g.fillRect(o.x + 6, y + 26, 16, Math.max(0, h - 52)); }
      for (const o of [...L.plats, ...L.movers]) if (vis(o.x, o.w)) { g.fillStyle = "#241a38"; rr(o.x - 4, o.y - 4, o.w + 8, 34, 14); g.fill(); g.fillStyle = o.x0 !== undefined ? sky.ac : sky.gr; rr(o.x, o.y, o.w, 26, 11); g.fill(); g.fillStyle = o.x0 !== undefined ? "#fff8" : sky.top; rr(o.x, o.y, o.w, 11, 6); g.fill(); }
      for (const o of L.springs) if (vis(o.x, T)) { const h = 26 + o.t * 26; g.strokeStyle = "#241a38"; g.lineWidth = 6; g.beginPath(); for (let i = 0; i < 5; i++) g.lineTo(o.x + (i % 2 ? 48 : 16), o.y - i * h / 5); g.stroke(); g.fillStyle = "#241a38"; rr(o.x - 2, o.y - h - 10, 68, 18, 9); g.fill(); g.fillStyle = "#ff5d3b"; rr(o.x + 2, o.y - h - 7, 60, 11, 6); g.fill(); }
      for (const o of L.boxes) if (vis(o.x, T)) { const y = o.y - (o.b || 0) * 14; g.fillStyle = "#241a38"; rr(o.x + 1, y, 62, 62, 14); g.fill(); g.fillStyle = o.n ? "#ffc93c" : "#b7a98c"; rr(o.x + 6, y + 5, 52, 52, 10); g.fill(); g.fillStyle = o.n ? "#d98d12" : "#94876c"; g.fillRect(o.x + 6, y + 48, 52, 7); g.fillStyle = "#241a38"; g.font = '34px "Lilita One", sans-serif'; g.fillText(o.n ? "?" : "·", o.x + 32, y + 30); }
      for (const o of L.flags) if (vis(o.x, 60)) { g.globalAlpha = o.x <= P.safe + 2 ? 1 : .55; img("flag", o.x, -80, 54, 81); g.globalAlpha = 1; }
      if (L.end && vis(L.end - 90, 180)) { g.fillStyle = "#ffe98a55"; g.beginPath(); g.moveTo(L.end, -40); g.lineTo(L.end - 90, -420); g.lineTo(L.end + 90, -420); g.fill(); img(L.done ? "chest1" : "chest0", L.end - 74, -128, 148, 133); }
      for (const o of L.orbs) if (!o.got && vis(o.x - 80, 160)) { const y = -92 + Math.sin(tNow * 3) * 8; g.globalAlpha = .35; g.fillStyle = "#fff6b8"; g.fillRect(o.x - 34, -700, 68, 700); g.globalAlpha = .5; g.beginPath(); g.arc(o.x, y, 66 + Math.sin(tNow * 4) * 5, 0, 7); g.fill(); g.globalAlpha = 1; g.fillStyle = "#241a38"; g.beginPath(); g.arc(o.x, y, 52, 0, 7); g.fill(); g.fillStyle = "#fffbe6"; g.beginPath(); g.arc(o.x, y, 47, 0, 7); g.fill(); img("p:" + o.f.pic, o.x - 33, y - 33, 66, 66); g.fillStyle = "#fff9"; g.beginPath(); g.ellipse(o.x - 20, y - 26, 13, 7, -.6, 0, 7); g.fill(); }
      for (const q of L.gates) if (q.state < 3 && vis(q.wall - 60, 260)) { const a = q.state === 2 ? Math.max(0, 1 - (tNow - q.t) * 1.4) : 1; if (!a) { q.state = 3; continue; } g.globalAlpha = a; for (let k = 0; k < 2; k++) { g.fillStyle = k ? "#e9e2f6" : "#a697c4"; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(q.wall + 56 + Math.sin(tNow * 1.3 + i * 1.7) * 14 + (k ? 6 : 0), -i * 74 - 10, 62 - k * 9, 0, 7); g.fill(); } } g.fillStyle = "#4a3a66"; for (const d of [-20, 20]) { g.beginPath(); g.ellipse(q.wall + 56 + d, -170, 8, 12, 0, 0, 7); g.fill(); } g.strokeStyle = "#4a3a66"; g.lineWidth = 6; g.beginPath(); g.arc(q.wall + 56, -122, 14, 3.5, 5.9); g.stroke(); g.globalAlpha = 1; }
      for (const c of L.coins) if (vis(c.x - 20, 40)) { const k = Math.abs(Math.cos(tNow * 3 + c.x / 90)) * .75 + .25; g.fillStyle = "#b8740a"; g.beginPath(); g.ellipse(c.x, c.y + 2, 17 * k, 17, 0, 0, 7); g.fill(); g.fillStyle = "#ffc93c"; g.beginPath(); g.ellipse(c.x, c.y, 15 * k, 15, 0, 0, 7); g.fill(); g.fillStyle = "#fff3c4"; g.fillRect(c.x - 3 * k, c.y - 8, 6 * k, 15); }
      for (const f of L.foes) if (vis(f.x - 60, 120)) { const sq = f.dead ? .35 : 1 + Math.sin(f.t * 7) * .05; g.save(); g.translate(f.x, f.y); g.scale(f.d > 0 ? -1 : 1, sq); if (f.k !== "bat" && !f.dead) { g.fillStyle = "#0003"; g.beginPath(); g.ellipse(0, (f.base - f.y) / sq, 32, 6, 0, 0, 7); g.fill(); } img(f.k, -52, f.k === "bat" ? -92 : -99, 104, 104); g.restore(); }
      drawBoss?.();
      // hero
      if (!(P.hurt > 0 && Math.floor(tNow * 14) % 2)) { const fr = !P.on ? "jump" : Math.abs(P.vx) > 30 ? "run" + (Math.floor(P.run / 34) % 4) : "stand", hh = 136, hw = hh * 270 / 310; g.fillStyle = "#0003"; if (P.on) { g.beginPath(); g.ellipse(P.x, P.y, 28, 6, 0, 0, 7); g.fill(); } g.save(); g.translate(P.x, P.y); if (free && !P.on) g.rotate(P.vx / 320 * (swim ? .5 : .22)); g.scale(P.dir * (1 + P.sq), 1 - P.sq); img(fr, -hw * .53, -hh * .938, hw, hh); g.restore(); if (im.pet) img("pet", P.x - P.dir * 62 - 23, P.y - 92 + Math.sin(tNow * 3) * 8, 46, 46); }
      for (const b of blocks) { if (b.in <= 0) continue; const k = b.in < 1 ? b.in * (1.4 - .4 * b.in) : 1, y = b.y - b.bump * 16 + Math.sin(tNow * 2 + b.x) * 3 * (b.win ? 0 : 1); g.save(); g.translate(b.x + b.w / 2, y + b.h / 2); g.scale(k, k); if (b.no) g.globalAlpha = .28; const hot = b.hint || b.lit; if (hot) { const z = 1 + Math.sin(tNow * 9) * .03; g.scale(z, z); } g.fillStyle = "#241a38"; rr(-b.w / 2 - 6, -b.h / 2 - 5, b.w + 12, b.h + 16, 24); g.fill(); g.fillStyle = b.win ? "#44a85b" : b.hint ? "#d98d12" : "#d9c89a"; rr(-b.w / 2, -b.h / 2, b.w, b.h + 5, 19); g.fill(); g.fillStyle = b.win ? "#8cf0a0" : b.hint ? "#ffc93c" : b.lit ? "#cfeaff" : "#fff8e6"; rr(-b.w / 2, -b.h / 2, b.w, b.h - 5, 19); g.fill(); img("p:" + b.pic, -36, -b.h / 2 + 5, 72, 72); g.fillStyle = "#241a38"; label(b.t, 0, b.h / 2 - 30, b.w - 14); g.restore(); }
      if (zap) { g.globalAlpha = Math.max(0, zap.l); g.strokeStyle = "#fff6b8"; g.lineWidth = 20 * zap.l; g.lineCap = "round"; g.beginPath(); g.moveTo(zap.a, zap.b); for (let i = 1; i < 6; i++) g.lineTo(zap.a + (zap.c - zap.a) * i / 6, zap.b + (zap.d - zap.b) * i / 6 + (Math.random() - .5) * 50); g.lineTo(zap.c, zap.d); g.stroke(); g.globalAlpha = 1; }
      for (const p of dust) { g.globalAlpha = Math.max(0, p.l) * .8; g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r * (1.4 - p.l * .4), 0, 7); g.fill(); } g.globalAlpha = 1;
      g.font = '30px "Lilita One", sans-serif'; g.lineWidth = 7; g.strokeStyle = "#241a38"; g.lineJoin = "round"; for (const p of pops) { g.globalAlpha = Math.min(1, p.l * 2); g.strokeText(p.t, p.x, p.y); g.fillStyle = "#ffe04a"; g.fillText(p.t, p.x, p.y); } g.globalAlpha = 1;
    }
    let tick = null, drawBoss = null, t0 = 0, acc = 0; const D = 1 / 120;
    const loop = now => { if (!cv.isConnected || over) { ro.disconnect(); removeEventListener("keydown", kd); removeEventListener("keyup", ku); removeEventListener("blur", blur); return; } const dt = t0 ? Math.min(.1, (now - t0) / 1000) : 0; t0 = now; if (!$(".modal")) { acc += dt; while (acc >= D) { step(D); acc -= D; } } draw(); requestAnimationFrame(loop); };
    const tip = (t, ms = 5200) => { const e = $(".tip", Q); e.textContent = t; e.hidden = false; setTimeout(() => e.hidden = true, ms); };
    const E = { P, L, key, press, question, mcq, tf, fact, hearts, puff, pop, boom, tip, showAsk, hideAsk, touch, Q, img, g, ouch, get t() { return tNow; }, get vw() { return W / s; }, get blocks() { return blocks; }, get frozen() { return frozen; }, set frozen(v) { frozen = v; }, set clear(v) { clearTo = v; }, set zap(v) { zap = v; }, set shake(v) { shake = v; }, set tick(f) { tick = f; }, set drawBoss(f) { drawBoss = f; }, set cam(v) { cam = v; }, get cam() { return cam; }, end() { over = true; }, go() { requestAnimationFrame(loop); } }; WQ.dbg = E; return E;
  }

  // ---------- a level: find four facts, answer four questions, reach the chest ----------
  async function quest(el, { m }) {
    const L = buildLevel(m), E = await engine(el, m, L); if (!E) return { n: 0, right: 0 }; const { P, Q } = E; let n = 0, right = 0, found = 0, done = 0; const dots = $$(".orbs i", Q);
    const how = E.touch ? C.SAY.ctlTouch : C.SAY.ctlKeys, first = !Object.keys(WQ.S_.m).length;
    say(...(first ? [how, C.SAY.story] : []), ...(L.mode === "swim" ? [C.SAY.swim] : L.mode === "fly" ? [C.SAY.fly] : [])); if (!E.touch) E.tip(L.mode === "run" ? "← → run    Space: jump" : "← → move    Hold Space: up");
    return new Promise(res => {
      E.tick = () => {
        for (const f of L.flags) if (P.x > f.x && f.x > P.safe) { P.safe = f.x + 4; E.puff(f.x + 20, -60, 5, "#ffe04a"); }
        const o = L.orbs.find(o => !o.got && P.x > o.x - 46); if (o) { o.got = true; found++; P.vx = 0; E.boom(o.x, -92, 40, ["#ffe04a", "#fff", "#fff3c4"]); E.fact(o.f, found === 1).then(() => { dots[found - 1]?.classList.add("on"); E.clear = (found + done) / 8; fx.clear(); }); return; }
        const q = L.gates.find(q => q.state === 0 && P.x > q.x0 + 60); if (q) { q.state = 1; E.question(E.mcq(q.f), q.cx, done === 0 ? [C.SAY.gate] : null).then(([ok]) => { n++; if (ok) right++; done++; q.state = 2; q.t = E.t; E.clear = (found + done) / 8; fx.clear(); E.puff(q.wall + 40, -160, 24, "#e9e2f6"); }); }
        if (!L.done && P.x > L.end - 60) { L.done = true; E.frozen = true; fx.open(); E.boom(L.end, -80, 70, ["#ffc93c", "#fff3c4", "#ff9d2e"]); WQ.earn(5); setTimeout(() => { E.end(); res({ n, right }); }, 1300); }
      };
      E.go();
    });
  }

  // ---------- a boss: bump right answers, and jump over fog balls in between ----------
  async function boss(el, { m }) {
    const facts = C.WORLDS[m.wi].missions.flatMap(x => x.facts), order = St.review(facts.map(f => f.id)).slice(0, 14), pick = shuffle(order).slice(0, 8).map(id => C.FACTS[id]), n = pick.length;
    const L = { solids: [{ x: -2000, y: 0, w: 6000, h: 2000 }], plats: [], movers: [], coins: [], foes: [], orbs: [], gates: [], springs: [], boxes: [], decor: [], flags: [], pillars: [], mode: "run", w: 4000, camX: 0, stop: 600 };
    L.orbs = pick.map(f => ({ f, got: true, x: -9999 })); const E = await engine(el, m, L, true); if (!E) return { n: 0, right: 0 }; const { P, Q } = E; L.orbs = []; let right = 0, hp = n, balls = [], bx = 0, by = 0, hurt = 0, dead = 0, hop = 0;
    const lay = () => { L.stop = Math.max(420, E.vw - 60); bx = E.vw - Math.min(170, E.vw * .2); }; lay(); P.x = 90;
    E.tick = dt => { lay(); hurt = Math.max(0, hurt - dt); hop = Math.max(0, hop - dt); if (dead) dead += dt; for (const b of balls) { b.x -= b.v * dt; b.r += dt * 6; if (!b.hit && Math.abs(b.x - P.x) < 42 && P.y > -52) { b.hit = 1; E.ouch(-1); } } const had = balls.length; balls = balls.filter(b => b.x > -80); if (had && !balls.length) calmed?.(); };
    E.drawBoss = () => { const g = E.g, y = -20 - Math.abs(Math.sin(E.t * 1.8)) * 22 - hop * 60; g.fillStyle = "#0003"; g.beginPath(); g.ellipse(bx, 0, 90, 11, 0, 0, 7); g.fill(); g.save(); g.translate(bx, y); if (hurt) g.translate(Math.sin(E.t * 80) * 10, 0); if (dead) { g.rotate(dead * 1.4); g.globalAlpha = Math.max(0, 1 - dead); g.scale(1 + dead * .5, 1 + dead * .5); } const big = Math.min(330, E.vw * .5); E.img("boss", -big / 2, -big * .95, big, big); g.restore(); for (const b of balls) { g.save(); g.translate(b.x, -34 + Math.sin(b.r) * 5); g.rotate(-b.r); g.fillStyle = "#6d5c90"; g.beginPath(); g.arc(0, 0, 33, 0, 7); g.fill(); g.fillStyle = "#c9bce2"; g.beginPath(); g.arc(-4, -4, 25, 0, 7); g.fill(); g.fillStyle = "#4a3a66"; g.beginPath(); g.arc(-12, -4, 5, 0, 7); g.arc(6, -4, 5, 0, 7); g.fill(); g.restore(); } };
    let calmed = null; const attack = k => new Promise(r => { calmed = () => { calmed = null; r(); }; hop = .5; fx.whoosh(); const v = 300 + m.wi * 12; for (let i = 0; i < k; i++) balls.push({ x: bx - 40 + i * (330 + Math.random() * 90), v, r: 0 }); });
    E.balls = () => balls; E.go(); await say(C.SAY.boss); if (!Q.isConnected) return { n, right };
    for (const [i, f] of pick.entries()) {
      const isTf = i % 2 === 1, q = isTf ? E.tf(f, Math.random() < .5) : E.mcq(f); const [ok, b] = await E.question(q, Math.min(E.vw * .42, E.vw / 2), isTf ? [C.SAY.tf] : i === 0 ? [C.SAY.gate2] : null); if (!Q.isConnected) return { n, right };
      if (ok) right++; hp--; hurt = .5; E.zap = { a: b.x + b.w / 2, b: b.y + 60, c: bx, d: -170, l: 1 }; E.shake = .2; fx.zap(); setTimeout(() => fx.hit(), 120); E.boom(bx, -170, 36); $(".hp i", Q).style.width = hp / n * 100 + "%"; E.clear = (i + 1) / n; await wait(1700); if (!Q.isConnected) return { n, right };
      if (hp && i % 2 === 0) { if (i === 0) await say(C.SAY.dodge); if (!Q.isConnected) return { n, right }; await attack(1 + (i > 2 ? 1 : 0) + (m.wi > 3 && i > 4 ? 1 : 0)); }
    }
    dead = .01; fx.boom(); E.boom(bx, -160, 90, undefined, 12); await wait(500); E.boom(bx, -160, 70); await wait(1100); E.end(); return { n, right };
  }

  // ---------- Real or Fib: quick detective practice with facts he has found ----------
  async function fib(el, { m }) {
    const list = m.k.map(id => C.FACTS[id]), n = list.length; let right = 0;
    el.innerHTML = `<div class="fibs">${A.scene(m.wi)}<div class="case"></div><div class="row fb"><button class="btn yes"><span class="pc">${A.pic("check-mark-button")}</span>Real</button><button class="btn nope"><span class="pc">${A.pic("cross-mark")}</span>Fib</button></div></div>`; const box = $(".case", el), yes = $(".yes", el), nope = $(".nope", el); let intro = true;
    for (const [i, f] of list.entries()) {
      const real = Math.random() < .5, line = real ? f.lines[0] : f.fib; box.innerHTML = `<div class="ccard pop"><span class="cnt">${i + 1} / ${n}</span><span class="fpic">${A.pic(f.pic)}</span><p>${esc(line)}</p><button class="say" aria-label="Hear it again">${A.icon("speak")}</button></div>`; yes.disabled = nope.disabled = false; WQ.watch?.({ f, real, type: "fib" });
      const read = () => say(...(intro ? [C.SAY.training] : []), line); read(); intro = false; $(".say", box).onclick = () => say(line);
      const pickd = await new Promise(r => { yes.onclick = () => r(true); nope.onclick = () => r(false); const k = e => { if (!box.isConnected) return removeEventListener("keydown", k); if (e.key === "ArrowLeft") { removeEventListener("keydown", k); r(true); } if (e.key === "ArrowRight") { removeEventListener("keydown", k); r(false); } }; addEventListener("keydown", k); }); if (!box.isConnected) return { n, right };
      yes.disabled = nope.disabled = true; const ok = pickd === real, c = $(".ccard", box); St.note({ fact: f.id, skill: f.topic }, ok); c.classList.add(ok ? "good" : "oops"); if (!real) $("p", c).innerHTML = `<s>${esc(f.fib)}</s>${f.lines.map(esc).join(" ")}`;
      if (ok) { right++; fx.good(); burstAt(c, 24); WQ.earn(2); } else fx.miss(); $(".cnt", c).textContent = real ? "Real!" : "Fib!"; await say(real ? C.SAY.real : C.SAY.fib, ...(ok && real ? [] : f.lines)); if (!box.isConnected) return { n, right }; await wait(250);
    }
    await say(C.SAY.trainEnd); return { n, right };
  }

  WQ.G = { quest, boss, fib, burst, burstAt, buildLevel };
  WQ.U = { $, $$, wait, esc, any };
})();
