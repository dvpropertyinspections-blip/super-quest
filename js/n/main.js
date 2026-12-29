/* Number Quest: screens, map, missions and rewards. */
(function () {
  const { A, Au, C, St, G, U, S: Sk } = NQ, { $, $$, wait, esc, any } = U, { say, fx } = Au;
  const app = $("#app"), W = C.WORLDS, wname = i => "w" + (i + 1); let S = () => NQ.S_, screenId = 0, lastTouch = Date.now();
  const screen = (cls, html) => { screenId++; Au.stop(); app.className = cls; app.innerHTML = html; $$(".goto", app).forEach(b => b.onclick = () => { fx.tap(); go(b.dataset.go); }); return app; };
  const alive = id => id === screenId;
  const back = to => `<button class="round goto" data-go="${to}" aria-label="Back">${A.icon("back")}</button>`;
  const purse = () => `<span class="pill coins" aria-label="coins">${A.icon("coin")}<b>${S().coins}</b></span>`;
  const lvl = () => { const l = St.level(); return `<span class="pill lv" aria-label="level ${l.l}"><b>${l.l}</b><i><u style="width:${l.at / l.need * 100}%"></u></i></span>`; };
  let runCoins = 0;
  NQ.earn = (n, el) => { S().coins += n; runCoins += n; const c = $(".coins b"); if (c) { c.textContent = S().coins; c.parentElement.classList.remove("bump"); void c.offsetWidth; c.parentElement.classList.add("bump"); } if (el) G.burstAt(el, 5, ["#ffc93c", "#fff3c4"]); };
  const go = to => ({ title: () => HUB.home(), map: () => map(), shop, tables, brain, monsters, parent: () => HUB.report(), training, daily: dailyScreen })[to]();
  NQ.go = go; NQ.start = start; NQ.screen = screen; NQ.back = back;

  // ---------- title ----------
  function title() {
    Au.music(null);
    screen("title", `${A.scene(0)}<div class="logo"><h1><span>Number</span><span>Quest</span></h1></div><div class="cast2"><div>${A.monster(0, 0)}</div><div class="big">${A.hero(S().started ? S().hero : { base: "kai", cape: "cape-jet" })}</div><div>${A.monster(1, 4)}</div></div>
      <div class="tbar"><button class="btn go huge" id="play">${A.icon("next")}<span>Play</span></button><div class="load" hidden><i></i></div></div><button class="grown goto" data-go="parent">${A.icon("par")}<span>Grown-ups</span></button>`);
    $("#play").onclick = async e => {
      Au.unlock(); fx.tap(); e.currentTarget.hidden = true; const bar = $(".load"); bar.hidden = false; const id = screenId; let a = 0, b = 0; const p = () => { const i = $(".load i"); if (i) i.style.width = Math.min(96, (a + b) / NQ.audioBytes * 100) + "%"; };
      await Promise.race([Promise.all([Au.pack("core", n => { a = n; p(); }), Au.pack("nums", n => { b = n; p(); }), Promise.race([NQ.saved, wait(9000)])]), wait(45000)]); if (!alive(id)) return;
      start();
    };
  }
  function start() { if (!S().started) return pickHero(true); if (!S().placed) return checkIntro(); say(C.SAY.back); map(S().last, true); }

  // ---------- hero ----------
  function pickHero(first) {
    screen("pick", `${A.scene(0)}<h2>${first ? "Pick your hero!" : "Change hero"}</h2><div class="heroes">${Object.entries(A.HEROES).map(([k, h]) => `<button data-h="${k}">${A.hero(first ? { base: k } : { ...S().hero, base: k, pet: "" })}<b>${h.name}</b></button>`).join("")}</div>`);
    say(...(first ? [C.SAY.welcome] : []), C.SAY.pick);
    $$(".heroes button").forEach(b => b.onclick = async () => { $$(".heroes button").forEach(x => x.disabled = true); b.classList.add("sel"); fx.open(); G.burstAt(b, 40); S().hero.base = b.dataset.h; S().started = true; St.save(true); await wait(900); first ? checkIntro() : shop(); });
  }

  // ---------- the quick check that finds his level ----------
  async function checkIntro() {
    const el = screen("check", `${A.scene(1)}<div class="hud"><button class="btn soft skip">Skip</button><span class="prog"><i></i></span></div><div class="qbox solo"></div>`), id0 = screenId; let skip = false;
    const finish = async w => { if (S().placed) return; S().placed = true; S().open = w; S().last = w; St.save(true); const e = screen("check", `${A.scene(w)}<div class="ready">${A.hero(S().hero)}</div>`); G.burst(innerWidth / 2, innerHeight / 2, 80); fx.win(); await say(C.SAY.checkDone); introWorld(w); };
    $(".skip").onclick = () => { skip = true; finish(0); }; await say(C.SAY.checkIntro); if (!alive(id0)) return;
    let world = 0; const box = $(".qbox", el); box.classList.add("chk");
    for (const [w, ids] of C.CHECK.entries()) {
      let ok = 0, miss = 0;
      for (const [i, id] of ids.entries()) {
        $(".prog i", el).style.width = (w * 4 + i) / 28 * 100 + "%"; const q = Sk.choose(Sk.make(id, w === 0 ? 2 : 2.4, true));
        const right = await new Promise(done => { NQ.watch?.(q); const say1 = () => say(...q.ask); box.innerHTML = `<div class="q"><button class="say" aria-label="Hear it again">${A.icon("speak")}</button><div class="q-show main ${q.show ? "" : "none"}">${q.show || ""}</div></div><div class="opts ${q.pics ? "pics" : ""} o${q.opts.length}">${q.opts.map((o, j) => `<button class="ans" data-i="${j}">${o.h || esc(o.t)}</button>`).join("")}</div><button class="btn soft dunno" aria-label="I do not know">?</button>`; say1(); $(".say", box).onclick = say1; const pickd = (r, b) => { fx.tap(); if (b) { G.burstAt(b, 10); b.classList.add("sel"); } $$("button", box).forEach(x => x.disabled = true); St.note(q, r); setTimeout(() => done(r), 380); }; $$(".ans", box).forEach(b => b.onclick = () => pickd(q.opts[b.dataset.i].v === q.right, b)); $(".dunno", box).onclick = () => pickd(false); });
        if (!alive(id0) || skip) return; right ? ok++ : miss++; if (miss === 2) break;
      }
      if (ok >= 3) world = w + 1; else break; // needs a clear pass to move up
    }
    finish(Math.min(world, 6));
  }
  async function introWorld(w) { const id = screenId; screen("intro", `${A.scene(w)}<div class="banner"><h2>${esc(W[w].name)}</h2><p>${esc(W[w].focus)}</p></div><div class="face"><div>${A.hero(S().hero)}</div><div>${A.monster(w, 6)}</div></div><button class="btn go huge next">${A.icon("next")}<span>Go</span></button>`); Au.music(w); $(".next").onclick = () => { fx.whoosh(); map(w); }; Au.pack(wname(w)); say(W[w].intro); }

  // ---------- map ----------
  const SPOTS = [[9, 78], [22, 52], [36, 76], [50, 50], [64, 74], [77, 46], [90, 74]], TALL = [[24, 82], [70, 76], [30, 67], [72, 58], [30, 49], [70, 41], [36, 30]];
  function map(w = S().last, quiet) {
    w = Math.min(w, 7); S().last = w; const locked = w > S().open, next = locked ? -1 : St.nextMission(w), tall = innerHeight > innerWidth, P = tall ? TALL : innerHeight < 480 ? SPOTS.map(([x, y]) => [x, y * .84]) : SPOTS, d = St.daily(), done = dailyDone(d);
    let path = `M${P[0]}`; for (let i = 1; i < 7; i++) { const [a, b] = [P[i - 1], P[i]]; path += tall ? ` C${a[0]} ${(a[1] + b[1]) / 2} ${b[0]} ${(a[1] + b[1]) / 2} ${b}` : ` C${(a[0] + b[0]) / 2} ${a[1]} ${(a[0] + b[0]) / 2} ${b[1]} ${b}`; }
    screen("map", `${A.scene(w)}<svg class="path" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${path}" class="p1"/><path d="${path}" class="p2"/></svg>
      <div class="hud"><button class="round goto" data-go="title" aria-label="Home">${A.icon("back")}</button>${lvl()}${purse()}<span class="pill fire" aria-label="adventure days in a row">${A.icon("fire")}<b>${S().streak.n}</b></span><button class="round music" aria-label="Music on or off">${A.icon("note")}</button></div>
      <div class="wname"><button class="round pv" ${w ? "" : "disabled"} aria-label="Previous world">${A.icon("back")}</button><div><h2>${esc(W[w].name)}</h2><p>${esc(W[w].focus)}</p></div><button class="round nx" ${w < 7 ? "" : "disabled"} aria-label="Next world">${A.icon("next")}</button></div>
      ${P.map((p, i) => { const open = St.mOpen(w, i), r = i < 6 ? S().m[wname(w) + "m" + (i + 1)] : null, st = i < 6 ? r?.stars || 0 : S().boss[wname(w)] || 0; return `<button class="node ${open ? "open" : "shut"} ${i === next && open ? "next" : ""} ${i === 6 ? "boss" : ""}" style="left:${p[0]}%;top:${p[1]}%" data-i="${i}" aria-label="${i < 6 ? esc(W[w].missions[i].t) : "Boss: " + esc(W[w].boss)}${open ? "" : ", locked"}">${i === 6 ? A.monster(w, 6) : open ? (st ? A.icon("star") : i + 1) : A.icon("lock")}${open ? `<span class="stars">${[1, 2, 3].map(k => `<i class="${st >= k ? "on" : ""}">${A.icon("star")}</i>`).join("")}</span>` : ""}${i === next && open ? `<span class="walker">${A.hero(S().hero)}</span>` : ""}</button>`; }).join("")}
      ${locked ? `<div class="gate">${A.icon("lock")}</div>` : ""}
      <nav class="dock"><button class="goto" data-go="training">${A.icon("arm")}<span>Train</span></button><button class="goto" data-go="tables">${A.icon("grid")}<span>Tables</span></button><button class="goto" data-go="brain">${A.icon("brain")}<span>Puzzles</span></button><button class="goto daily ${done && !d.got ? "ping" : ""}" data-go="daily">${A.icon("star")}<span>Daily</span></button><button class="goto" data-go="shop">${A.icon("bag")}<span>Shop</span></button><button class="goto" data-go="monsters">${A.icon("mon")}<span>Robots</span></button></nav>`);
    Au.music(w); if (!locked) Au.pack(wname(w)); const mu = $(".music"); mu.classList.toggle("offf", !S().set.music); mu.onclick = () => { S().set.music = !S().set.music; mu.classList.toggle("offf", !S().set.music); Au.refresh(); St.save(); };
    $(".pv").onclick = () => { fx.whoosh(); map(w - 1); }; $(".nx").onclick = () => { fx.whoosh(); map(w + 1); };
    $$(".node").forEach(b => b.onclick = () => { const i = +b.dataset.i; fx.tap(); if (!St.mOpen(w, i)) { b.classList.remove("shake"); void b.offsetWidth; b.classList.add("shake"); return say(locked ? C.SAY.locked : C.SAY.lockedM); } mission(w, i); });
    if (locked) say(C.SAY.locked); else if (!quiet && !Object.keys(S().m).length) say(C.SAY.map);
  }

  // ---------- playing a mission ----------
  const KIND = { learn: "book", run: "next", blast: "star", battle: "mon", match: "grid", climb: "up" };
  async function mission(w, i, custom) {
    const boss = i === 6, M = custom || (boss ? { id: wname(w) + "boss", wi: w, mi: 5, t: W[w].boss, boss: 1, k: W[w].missions.flatMap(m => m.k), plan: ["battle"] } : W[w].missions[i]);
    const plan = [...M.plan], t0 = Date.now(); let n = 0, right = 0; runCoins = 0; const mi = boss ? 6 : custom ? Math.random() * 6 | 0 : i, mon = { art: [w, mi], name: boss ? W[w].boss : A.MNAMES[w][mi] };
    const loading = Promise.all([...new Set(M.k.map(id => wname(C.HOME[id])))].slice(0, 1).map(p => Au.pack(p))); if (!custom) S().last = w;
    screen("intro", `${A.scene(w)}<div class="banner"><h2>${esc(M.t)}</h2><p class="steps">${plan.map(k => `<i>${A.icon(KIND[k])}</i>`).join("")}</p></div><div class="face"><div>${A.hero(S().hero)}</div><div>${A.monster(w, mi)}</div></div><div class="row"><button class="round goto" data-go="map" aria-label="Back">${A.icon("back")}</button><button class="btn go huge next">${A.icon("next")}<span>Go</span></button></div>`);
    Au.music(w); if (custom) say(C.SAY.training); await new Promise(r => $(".next").onclick = r); fx.whoosh();
    const el = screen("play", `<div class="hud"><button class="round quit" aria-label="Leave mission">${A.icon("x")}</button><span class="prog">${plan.map(() => "<i></i>").join("")}</span>${purse()}</div><div class="stage"></div>`), id = screenId, stage = $(".stage", el);
    $(".quit").onclick = () => leave(() => { St.save(); map(w); }); stage.innerHTML = `<div class="spin"></div>`; await loading; if (!alive(id)) return;
    for (const [k, kind] of plan.entries()) {
      $$(".prog i", el).forEach((x, j) => x.className = j < k ? "done" : j === k ? "now" : ""); stage.innerHTML = "";
      const r = await G[kind](stage, { m: M, boss, mon }); if (!alive(id)) return; n += r.n; right += r.right; St.save();
    }
    finish(w, i, M, { n, right, mon, boss, custom, min: Math.max(1, Math.round((Date.now() - t0) / 60000)) });
  }
  function leave(yes) { Au.stop(); const d = document.createElement("div"); d.className = "modal"; d.innerHTML = `<div><p>Leave this mission?</p><div class="row"><button class="btn soft y">${A.icon("x")}<span>Leave</span></button><button class="btn go n">${A.icon("next")}<span>Keep playing</span></button></div></div>`; app.append(d); $(".y", d).onclick = yes; $(".n", d).onclick = () => d.remove(); }

  async function finish(w, i, M, r) {
    const acc = r.n ? r.right / r.n : 1, stars = acc >= .9 ? 3 : acc >= .7 ? 2 : 1, before = St.level().l; let opened = false, card = false;
    St.touchStreak(); St.today().mis++; const d = St.daily(); d.mis++; d.right += r.right;
    if (r.boss) { if (!S().boss[wname(w)]) opened = true; S().boss[wname(w)] = Math.max(S().boss[wname(w)] || 0, stars); if (w >= S().open && w < 7) S().open = w + 1; }
    else if (!r.custom) { const m = S().m[M.id] || (S().m[M.id] = { stars: 0, plays: 0, first: acc }); m.plays++; m.stars = Math.max(m.stars, stars); }
    const mk = r.mon.art.join("-"); if (!S().mon.includes(mk)) { S().mon.push(mk); card = true; }
    const bonus = r.boss ? 60 : 10 + stars * 5; S().xp += 30 + r.right * 3 + (r.boss ? 60 : 0); S().log.push({ d: St.day(), t: Date.now(), id: M.id, name: M.t, acc: r.n ? Math.round(acc * 100) : null, min: r.min }); S().log = S().log.slice(-80); St.save(true);
    Au.music(null); fx.win(); const el = screen("result", `${A.scene(w)}<div class="rays"></div><h2>${r.boss ? "Boss defeated!" : r.custom ? "Power up!" : "Mission complete!"}</h2><div class="bigstars">${[1, 2, 3].map(k => `<i class="${k <= stars ? "on" : ""}" style="animation-delay:${k * .25}s">${A.icon("star")}</i>`).join("")}</div><button class="treasure" aria-label="Open the treasure chest">${A.chest(false)}</button><div class="loot"></div><div class="row"></div>`), id = screenId;
    for (let k = 1; k <= stars; k++) setTimeout(() => { if (alive(id)) { fx.coin(); G.burstAt($$(".bigstars i")[k - 1], 14); } }, k * 260);
    await say(opened ? (w === 7 ? C.SAY.finalWin : C.SAY.bossWin) : stars === 1 ? C.SAY.again : C.SAY.win, C.SAY.chest); if (!alive(id)) return;
  }
  // chest and buttons are wired as soon as the result screen exists
  document.addEventListener("click", e => {
    const t = e.target.closest?.(".result .treasure"); if (HUB.mode !== "n" || !t || t.dataset.open) return; t.dataset.open = 1; Au.stop(); const last = S().log.at(-1), boss = /boss$/.test(last.id), w = S().last, bonus = boss ? 60 : 20 + Math.random() * 20 | 0;
    t.innerHTML = A.chest(true); fx.open(); G.burstAt(t, 60, ["#ffc93c", "#fff3c4", "#ff9d2e"], 10); NQ.earn(bonus); const lv = St.level();
    let gift = null; const free = A.SHOP.filter(s => !S().own.includes(s.id) && s.p <= 260); if (free.length && (boss || Math.random() < .12)) { gift = any(free); S().own.push(gift.id); S().hero[gift.k] = gift.id; }
    const mk = S().mon.at(-1), [mw, mi] = mk.split("-").map(Number); St.save(true);
    $(".loot").innerHTML = `<span class="pill">${A.icon("coin")}<b>+${runCoins}</b></span><span class="pill lv"><b>${lv.l}</b><i><u style="width:${lv.at / lv.need * 100}%"></u></i></span><span class="card">${A.monster(mw, mi)}<b>${esc(mi === 6 ? W[mw].boss : A.MNAMES[mw][mi])}</b></span>${gift ? `<span class="card gift">${gift.pic ? A.pic(gift.pic) : A.hero({ base: S().hero.base, [gift.k]: gift.id })}<b>${gift.n}</b></span>` : ""}`;
    const row = $(".result .row"), up = boss && w < 7; row.innerHTML = `<button class="btn soft re">${A.icon("arm")}<span>Again</span></button><button class="btn go nx">${A.icon("next")}<span>${up ? "New world" : "Next"}</span></button>`;
    $(".nx", row).onclick = () => { fx.whoosh(); if (needBreak()) return breakScreen(); up ? introWorld(w + 1) : map(w); }; $(".re", row).onclick = () => { const m = last.id; if (m === "train") return training(); const i = boss ? 6 : +m.slice(3) - 1; mission(w, i); };
  });

  // ---------- training: the skills he finds tricky, chosen for him ----------
  function training() {
    const list = St.review(), w = Math.min(S().open, 7), base = W[w].missions[0].k, k = [...new Set([...list, ...base])].slice(0, 3), fast = k.find(id => W.some(x => x.missions.some(m => m.f === id))) || (w < 1 ? "x2" : "x7");
    mission(Math.max(...k.map(id => C.HOME[id])), 0, { id: "train", custom: 1, wi: Math.max(...k.map(id => C.HOME[id])), mi: 5, t: "Training Arena", k, f: fast, plan: ["climb", any(["run", "blast"]), "battle"] });
  }

  // ---------- times tables tower ----------
  const GOLD = t => { let n = 0; for (let i = 1; i < 13; i++) n += Math.min(3, St.strength(Sk.fact(t, i))); return n / 36; };
  function tables() {
    Au.music(null); screen("tables", `${A.scene(3)}<div class="hud">${back("map")}<h2>Times tables</h2>${purse()}</div><div class="tabwrap"><div class="tbtns">${[...Array(12)].map((_, i) => { const t = i + 1, g = GOLD(t); return `<button data-t="${t}" class="${g > .99 ? "gold" : ""}" style="--g:${g * 100}%" aria-label="${t} times table, ${Math.round(g * 100)} percent"><b>×${t}</b><i></i>${S().race["t" + t] ? `<em>${A.icon("bolt")}${S().race["t" + t]}</em>` : ""}</button>`; }).join("")}<button data-t="0" class="mix"><b>Mix</b>${S().race.t0 ? `<em>${A.icon("bolt")}${S().race.t0}</em>` : ""}</button></div>
      <div class="heat" role="img" aria-label="Times table facts learned so far">${[...Array(13)].map((_, r) => [...Array(13)].map((_, c) => !r && !c ? `<b>×</b>` : !r || !c ? `<b>${r || c}</b>` : `<i class="s${St.strength(Sk.fact(r, c))} ${S().items[Sk.fact(r, c)] ? "" : "nw"}">${St.strength(Sk.fact(r, c)) >= 3 ? r * c : ""}</i>`).join("")).join("")}</div></div>`);
    say(C.SAY.tables); $$("[data-t]").forEach(b => b.onclick = () => { fx.tap(); +b.dataset.t ? tableLearn(+b.dataset.t) : tableRace(0); });
  }
  function tableLearn(t) {
    screen("tables", `${A.scene(3)}<div class="hud">${back("tables")}<h2>× ${t}</h2>${purse()}</div><div class="tlist">${[...Array(12)].map((_, i) => `<button data-n="${i + 1}" class="s${St.strength(Sk.fact(t, i + 1))}">${t} × ${i + 1} = <b>${t * (i + 1)}</b></button>`).join("")}</div><div class="row pb"><button class="btn go huge next">${A.icon("bolt")}<span>Race</span></button></div>`); say(C.SAY.tableLearn);
    $$("[data-n]").forEach(b => b.onclick = () => { const n = +b.dataset.n; $$("[data-n]").forEach(x => x.classList.toggle("lit", x === b)); say(...Sk.times(t, n), "n:equals", ...Sk.num(t * n)); }); $(".next").onclick = () => { fx.whoosh(); tableRace(t); };
  }
  async function tableRace(t) {
    const w = 3, was = t ? GOLD(t) : 0; runCoins = 0; const el = screen("play", `<div class="hud"><button class="round quit" aria-label="Leave">${A.icon("x")}</button><h2 class="wh">${t ? "× " + t : "Mix"}</h2>${purse()}</div><div class="stage"></div>`), id = screenId; $(".quit").onclick = () => { St.save(); tables(); }; Au.music(w);
    const r = await G.race($(".stage", el), t, w); if (!alive(id)) return; St.touchStreak(); const d = St.daily(); d.race++; d.right += r.right; const best = r.right > (S().race["t" + t] || 0); if (best) S().race["t" + t] = r.right; S().xp += 10 + r.right * 2; S().log.push({ d: St.day(), t: Date.now(), id: "race", name: t ? `Times table race × ${t}` : "Times table race, mixed", acc: r.n ? Math.round(r.right / r.n * 100) : null, min: 1 }); S().log = S().log.slice(-80); St.save(true);
    Au.music(null); fx.win(); const gold = t && GOLD(t) > .99 && was <= .99, e2 = screen("result rc", `${A.scene(w)}<div class="rays"></div><h2>${gold ? "Gold table!" : best ? "New record!" : "Great race!"}</h2><div class="score">${A.icon("bolt")}<b>${r.right}</b></div><div class="loot"><span class="pill">${A.icon("coin")}<b>+${runCoins}</b></span></div><div class="row"><button class="btn soft re">${A.icon("arm")}<span>Again</span></button><button class="btn go nx">${A.icon("next")}<span>Next</span></button></div>`); G.burst(innerWidth / 2, innerHeight / 3, 60);
    $(".re").onclick = () => tableRace(t); $(".nx").onclick = () => needBreak() ? breakScreen() : tables(); say(gold ? C.SAY.tableGold : best ? C.SAY.best : C.SAY.raceEnd, ...Sk.num(r.right));
  }

  // ---------- brain gym ----------
  const PZ = [["pyramid", "Pyramid", `<div class="mini pyr"><div><b>8</b></div><div><b>3</b><button tabindex="-1">?</button></div></div>`], ["sudoku", "Sudoku", `<div class="mini sud"><b>1</b><b>2</b><b>3</b><button tabindex="-1">?</button></div>`], ["target", "Target", `<div class="mini tgt">24</div>`]];
  function brain() {
    Au.music(null); screen("brain", `${A.scene(7)}<div class="hud">${back("map")}<h2>Brain gym</h2>${purse()}</div><div class="pzs">${PZ.map(([k, n, h]) => `<div class="pz" role="button" tabindex="0" data-k="${k}">${h}<b>${n}</b><span class="stars2">${[1, 2, 3, 4, 5].map(i => `<i class="${(S().brain[k] || 0) >= i * 3 ? "on" : ""}">${A.icon("star")}</i>`).join("")}</span></div>`).join("")}</div>`); say(C.SAY.brain);
    $$(".pz").forEach(b => { b.onclick = () => { fx.whoosh(); play(b.dataset.k); }; b.onkeydown = e => e.key === "Enter" && b.onclick(); });
  }
  async function play(k) {
    const done0 = S().brain[k] || 0, el = screen("play", `<div class="hud"><button class="round quit" aria-label="Leave">${A.icon("x")}</button><h2 class="wh">${PZ.find(p => p[0] === k)[1]}</h2>${purse()}</div><div class="stage"></div>`), id = screenId; $(".quit").onclick = () => brain(); await G.puzzle($(".stage", el), k, Math.min(5, 1 + (done0 / 3 | 0)), 7); if (!alive(id)) return;
    S().brain[k] = done0 + 1; S().xp += 25; St.today().br++; St.touchStreak(); S().log.push({ d: St.day(), t: Date.now(), id: "brain", name: PZ.find(p => p[0] === k)[1] + " puzzle", acc: null, min: 2 }); NQ.earn(12); St.save(true); fx.win(); G.burst(innerWidth / 2, innerHeight / 2, 70); $(".stage", el).insertAdjacentHTML("beforeend", `<div class="pover"><button class="btn soft bk">${A.icon("back")}</button><button class="btn go huge nx">${A.icon("next")}<span>Next</span></button></div>`); $(".bk", el).onclick = brain; $(".nx", el).onclick = () => play(k); say(C.SAY.puzzleWin);
  }

  // ---------- shop ----------
  function shop() {
    const have = s => S().own.includes(s.id), on = s => S().hero[s.k] === s.id;
    screen("shop", `<div class="hud">${back("map")}<h2>Shop</h2>${purse()}</div><div class="shopwrap"><div class="try">${A.hero(S().hero)}<button class="btn soft chg">${A.icon("par")}<span>Hero</span></button></div><div class="goods">${A.SHOP.map(s => `<button data-id="${s.id}" class="${have(s) ? "own" : ""} ${on(s) ? "on" : ""}" aria-label="${esc(s.n)}${have(s) ? "" : ", " + s.p + " coins"}"><span class="th ${s.k}">${s.pic ? A.pic(s.pic) : A.hero({ base: S().hero.base, [s.k]: s.id }, { noshadow: 1 })}</span><b>${esc(s.n)}</b><em>${have(s) ? A.icon(on(s) ? "check" : "next") : A.icon("coin") + s.p}</em></button>`).join("")}</div></div>`);
    say(C.SAY.shop); $(".chg").onclick = () => pickHero(false);
    $$(".goods button").forEach(b => b.onclick = () => { const s = A.SHOP.find(x => x.id === b.dataset.id), top = $(".goods").scrollTop; if (!have(s)) { if (S().coins < s.p) { fx.miss(); b.classList.remove("shake"); void b.offsetWidth; b.classList.add("shake"); return say(C.SAY.poor); } S().coins -= s.p; S().own.push(s.id); S().hero[s.k] = s.id; fx.open(); G.burstAt(b, 40); St.save(true); shop(); $(".goods").scrollTop = top; return say(C.SAY.bought); } S().hero[s.k] = on(s) ? "" : s.id; fx.tap(); St.save(); shop(); Au.stop(); $(".goods").scrollTop = top; });
  }

  function monsters() { screen("dex", `<div class="hud">${back("map")}<h2>Robots ${S().mon.length} / 56</h2></div><div class="dexgrid">${W.map((w, wi) => [0, 1, 2, 3, 4, 5, 6].map(i => { const has = S().mon.includes(wi + "-" + i); return `<div class="${has ? "" : "no"} ${i === 6 ? "boss" : ""}" style="--c:${A.SKY[wi].mid}">${A.monster(wi, i)}<b>${has ? esc(i === 6 ? w.boss : A.MNAMES[wi][i]) : "?"}</b></div>`; }).join("")).join("")}</div>`); say(C.SAY.monsters); }

  // ---------- daily quest ----------
  const dailyDone = d => d.mis >= 1 && d.right >= 20 && d.race >= 1;
  function dailyScreen() {
    const d = St.daily(), done = dailyDone(d), row = (ic, a, b) => `<li class="${a >= b ? "ok" : ""}">${A.icon(ic)}<span class="meter"><i style="width:${Math.min(1, a / b) * 100}%"></i></span><b>${Math.min(a, b)} / ${b}</b></li>`, now = new Date(), week = [...Array(7)].map((_, i) => { const x = new Date(now); x.setDate(x.getDate() - 6 + i); return x; });
    screen("dayq", `${A.scene(6)}<div class="hud">${back("map")}<h2>Daily quest</h2>${purse()}</div><div class="panel"><ul><!-- mission, answers, times-table race -->${row("mon", d.mis, 1)}${row("star", d.right, 20)}${row("bolt", d.race, 1)}</ul><button class="treasure2" ${done && !d.got ? "" : "disabled"} aria-label="Daily treasure">${A.chest(d.got)}</button><div class="week">${week.map(x => `<span class="${S().days[St.day(x)]?.q ? "on" : ""}">${A.icon("fire")}<b>${"SMTWTFS"[x.getDay()]}</b></span>`).join("")}</div></div>`);
    if (done && !d.got) say(C.SAY.daily); $(".treasure2").onclick = e => { d.got = true; fx.open(); G.burstAt(e.currentTarget, 70, ["#ffc93c", "#fff3c4"], 11); NQ.earn(80); St.save(true); e.currentTarget.innerHTML = A.chest(true); e.currentTarget.disabled = true; };
  }

  // ---------- time played and breaks ----------
  ["pointerdown", "pointerup", "click", "keydown"].forEach(t => addEventListener(t, () => { lastTouch = Date.now(); Au.unlock(); }, true));
  setInterval(() => { if (HUB.mode !== "n" || document.hidden || Date.now() - lastTouch > 60000 || !/play|check/.test(app.className)) return; St.today().min = Math.round((St.today().min + 1 / 6) * 100) / 100; HUB.played += 1 / 6; }, 10000);
  const needBreak = () => S().set.brk && HUB.played >= S().set.brk && !HUB.broke;
  function breakScreen() { HUB.broke = true; screen("intro", `${A.scene(4)}<div class="banner"><h2>Time for a break!</h2></div><div class="face"><div>${A.hero(S().hero)}</div></div><div class="row"><button class="btn soft goto" data-go="map">Keep playing</button><button class="btn go goto" data-go="title">See you tomorrow</button></div>`); say(C.SAY.breakTime); }

  // ---------- start ----------
  NQ.audioBytes = 3e6; let tallWas = innerHeight > innerWidth;
  addEventListener("resize", () => { const t = innerHeight > innerWidth; if (t !== tallWas && app.className === "map" && HUB.mode === "n") map(); tallWas = t; });
  addEventListener("pagehide", () => { if (HUB.mode === "n") St.save(true); });
  NQ.boot = d => { St.readLocal(); if (d?.v === 1 && d.rev >= S().rev) St.adopt(d); NQ.saved = St.connect().catch(e => { console.warn(e); return false; }); };
})();
