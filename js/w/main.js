/* World Quest: screens, map, missions and rewards. */
(function () {
  const { A, Au, C, St, G, U } = WQ, { $, $$, wait, esc, any } = U, { say, fx } = Au;
  const app = $("#app"), W = C.WORLDS, wname = i => "w" + (i + 1); let S = () => WQ.S_, screenId = 0, lastTouch = Date.now();
  const screen = (cls, html) => { screenId++; Au.stop(); app.className = cls; app.innerHTML = html; $$(".goto", app).forEach(b => b.onclick = () => { fx.tap(); go(b.dataset.go); }); return app; };
  const alive = id => id === screenId;
  const back = to => `<button class="round goto" data-go="${to}" aria-label="Back">${A.icon("back")}</button>`;
  const purse = () => `<span class="pill coins" aria-label="coins">${A.icon("coin")}<b>${S().coins}</b></span>`;
  const lvl = () => { const l = St.level(); return `<span class="pill lv" aria-label="level ${l.l}"><b>${l.l}</b><i><u style="width:${l.at / l.need * 100}%"></u></i></span>`; };
  let runCoins = 0;
  WQ.earn = (n, el) => { S().coins += n; runCoins += n; const c = $(".coins b"); if (c) { c.textContent = S().coins; c.parentElement.classList.remove("bump"); void c.offsetWidth; c.parentElement.classList.add("bump"); } if (el) G.burstAt(el, 5, ["#ffc93c", "#fff3c4"]); };
  const go = to => ({ title: () => HUB.home(), map: () => map(), shop, book, parent: () => HUB.report(), training, daily: dailyScreen })[to]();
  WQ.go = go; WQ.start = start; WQ.screen = screen; WQ.back = back;

  // ---------- title ----------
  function title() {
    Au.music(null);
    screen("title", `${A.scene(0)}<div class="logo"><h1><span>World</span><span>Quest</span></h1></div><div class="cast2"><div>${A.monster(0, 6)}</div><div class="big">${A.hero(S().started ? S().hero : { base: "kai", cape: "cape-jet" })}</div><div>${A.monster(6, 6)}</div></div>
      <div class="tbar"><button class="btn go huge" id="play">${A.icon("next")}<span>Play</span></button><div class="load" hidden><i></i></div></div><button class="grown goto" data-go="parent">${A.icon("par")}<span>Grown-ups</span></button>`);
    $("#play").onclick = async e => {
      Au.unlock(); fx.tap(); e.currentTarget.hidden = true; const bar = $(".load"); bar.hidden = false; const id = screenId; let a = 0, b = 0; const p = () => { const i = $(".load i"); if (i) i.style.width = Math.min(96, (a + b) / WQ.audioBytes * 100) + "%"; };
      await Promise.race([Promise.all([Au.pack("core", n => { a = n; p(); }), Au.pack(wname(Math.min(S().open, 7)), n => { b = n; p(); }), Promise.race([WQ.saved, wait(9000)])]), wait(45000)]); if (!alive(id)) return;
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

  // ---------- the story, shown once ----------
  async function checkIntro() {
    S().placed = true; S().started = true; St.save(true); screen("intro", `${A.scene(7)}<div class="banner"><h2>The Fog King</h2><p>Find the facts. Clear the fog!</p></div><div class="face"><div>${A.hero(S().hero)}</div><div>${A.monster(7, 6)}</div></div><button class="btn go huge next">${A.icon("next")}<span>Go</span></button>`); say(C.SAY.story); $(".next").onclick = () => { fx.whoosh(); introWorld(S().open); };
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
      <nav class="dock"><button class="goto" data-go="book">${A.icon("book")}<span>Facts</span></button><button class="goto" data-go="training">${A.icon("eye2")}<span>Real or fib</span></button><button class="goto daily ${done && !d.got ? "ping" : ""}" data-go="daily">${A.icon("star")}<span>Daily</span></button><button class="goto" data-go="shop">${A.icon("bag")}<span>Shop</span></button></nav>`);
    Au.music(w); if (!locked) Au.pack(wname(w)); const mu = $(".music"); mu.classList.toggle("offf", !S().set.music); mu.onclick = () => { S().set.music = !S().set.music; mu.classList.toggle("offf", !S().set.music); Au.refresh(); St.save(); };
    $(".pv").onclick = () => { fx.whoosh(); map(w - 1); }; $(".nx").onclick = () => { fx.whoosh(); map(w + 1); };
    $$(".node").forEach(b => b.onclick = () => { const i = +b.dataset.i; fx.tap(); if (!St.mOpen(w, i)) { b.classList.remove("shake"); void b.offsetWidth; b.classList.add("shake"); return say(locked ? C.SAY.locked : C.SAY.lockedM); } mission(w, i); });
    if (locked) say(C.SAY.locked); else if (!quiet && !Object.keys(S().m).length) say(C.SAY.map);
  }

  // ---------- playing a mission ----------
  async function mission(w, i, custom) {
    const boss = i === 6, M = custom || (boss ? { id: wname(w) + "boss", wi: w, mi: 5, t: W[w].boss, boss: 1, k: [], plan: ["boss"] } : W[w].missions[i]);
    const plan = [...M.plan], t0 = Date.now(); let n = 0, right = 0; runCoins = 0; const mi = boss ? 6 : custom ? Math.random() * 6 | 0 : i, mon = { art: [w, mi], name: boss ? W[w].boss : A.MNAMES[w][mi] };
    const loading = Promise.all([...new Set(custom ? M.k.map(id => wname(C.FACTS[id].wi)) : [wname(w)])].slice(0, 2).map(p => Au.pack(p))); if (!custom) S().last = w;
    screen("intro", `${A.scene(w)}<div class="banner"><h2>${esc(M.t)}</h2>${boss || custom ? "" : `<p class="steps">${M.facts.map(f => `<i>${S().found[f.id] ? A.pic(f.pic) : "?"}</i>`).join("")}</p>`}</div><div class="face"><div>${A.hero(S().hero)}</div><div>${A.monster(w, mi)}</div></div><div class="row"><button class="round goto" data-go="map" aria-label="Back">${A.icon("back")}</button><button class="btn go huge next">${A.icon("next")}<span>Go</span></button></div>`);
    Au.music(w); if (custom) say(C.SAY.training); await new Promise(r => $(".next").onclick = r); fx.whoosh();
    const el = screen("play", `<div class="hud"><button class="round quit" aria-label="Leave level">${A.icon("x")}</button><h2 class="wh">${esc(M.t)}</h2>${purse()}</div><div class="stage"></div>`), id = screenId, stage = $(".stage", el);
    $(".quit").onclick = () => leave(() => { St.save(); map(w); }); stage.innerHTML = `<div class="spin"></div>`; await loading; if (!alive(id)) return;
    for (const [k, kind] of plan.entries()) {
      stage.innerHTML = "";
      const r = await G[kind](stage, { m: M, boss, mon }); if (!alive(id)) return; n += r.n; right += r.right; St.save();
    }
    finish(w, i, M, { n, right, mon, boss, custom, min: Math.max(1, Math.round((Date.now() - t0) / 60000)) });
  }
  function leave(yes) { Au.stop(); const d = document.createElement("div"); d.className = "modal"; d.innerHTML = `<div><p>Leave this level?</p><div class="row"><button class="btn soft y">${A.icon("x")}<span>Leave</span></button><button class="btn go n">${A.icon("next")}<span>Keep playing</span></button></div></div>`; app.append(d); $(".y", d).onclick = yes; $(".n", d).onclick = () => d.remove(); }

  async function finish(w, i, M, r) {
    const acc = r.n ? r.right / r.n : 1, stars = acc >= .9 ? 3 : acc >= .7 ? 2 : 1, before = St.level().l; let opened = false, card = false;
    St.touchStreak(); St.today().mis++; const d = St.daily(); d.mis++; d.right += r.right;
    if (r.boss) { if (!S().boss[wname(w)]) opened = true; S().boss[wname(w)] = Math.max(S().boss[wname(w)] || 0, stars); if (w >= S().open && w < 7) S().open = w + 1; }
    else if (!r.custom) { const m = S().m[M.id] || (S().m[M.id] = { stars: 0, plays: 0, first: acc }); m.plays++; m.stars = Math.max(m.stars, stars); }
    if (r.custom) d.race++; const mk = r.mon.art.join("-"); if (r.boss && !S().mon.includes(mk)) { S().mon.push(mk); card = true; }
    const bonus = r.boss ? 60 : 10 + stars * 5; S().xp += 30 + r.right * 3 + (r.boss ? 60 : 0); S().log.push({ d: St.day(), t: Date.now(), id: M.id, name: M.t, acc: r.n ? Math.round(acc * 100) : null, min: r.min }); S().log = S().log.slice(-80); St.save(true);
    Au.music(null); fx.win(); const el = screen("result", `${A.scene(w)}<div class="rays"></div><h2>${r.boss ? "Boss defeated!" : r.custom ? "Great detective!" : "Level complete!"}</h2><div class="bigstars">${[1, 2, 3].map(k => `<i class="${k <= stars ? "on" : ""}" style="animation-delay:${k * .25}s">${A.icon("star")}</i>`).join("")}</div><button class="treasure" aria-label="Open the treasure chest">${A.chest(false)}</button><div class="loot"></div><div class="row"></div>`), id = screenId;
    for (let k = 1; k <= stars; k++) setTimeout(() => { if (alive(id)) { fx.coin(); G.burstAt($$(".bigstars i")[k - 1], 14); } }, k * 260);
    await say(opened ? (w === 7 ? C.SAY.finalWin : C.SAY.bossWin) : r.custom ? "" : stars === 1 ? C.SAY.again : C.SAY.win, C.SAY.chest); if (!alive(id)) return;
  }
  // chest and buttons are wired as soon as the result screen exists
  document.addEventListener("click", e => {
    const t = e.target.closest?.(".result .treasure"); if (HUB.mode !== "w" || !t || t.dataset.open) return; t.dataset.open = 1; Au.stop(); const last = S().log.at(-1), boss = /boss$/.test(last.id), w = S().last, bonus = boss ? 60 : 20 + Math.random() * 20 | 0;
    t.innerHTML = A.chest(true); fx.open(); G.burstAt(t, 60, ["#ffc93c", "#fff3c4", "#ff9d2e"], 10); WQ.earn(bonus); const lv = St.level();
    let gift = null; const free = A.SHOP.filter(s => !S().own.includes(s.id) && s.p <= 260); if (free.length && (boss || Math.random() < .12)) { gift = any(free); S().own.push(gift.id); S().hero[gift.k] = gift.id; }
    St.save(true); const M = W.flatMap(x => x.missions).find(x => x.id === last.id);
    $(".loot").innerHTML = `<span class="pill">${A.icon("coin")}<b>+${runCoins}</b></span><span class="pill lv"><b>${lv.l}</b><i><u style="width:${lv.at / lv.need * 100}%"></u></i></span>${boss ? `<span class="card">${A.monster(w, 6)}<b>${esc(W[w].boss)}</b></span>` : (M?.facts || []).map(f => `<span class="card fc">${A.pic(f.pic)}<b>${esc(f.t)}</b></span>`).join("")}${gift ? `<span class="card gift">${gift.pic ? A.pic(gift.pic) : A.hero({ base: S().hero.base, [gift.k]: gift.id })}<b>${gift.n}</b></span>` : ""}`;
    const row = $(".result .row"), up = boss && w < 7; row.innerHTML = `<button class="btn soft re">${A.icon("arm")}<span>Again</span></button><button class="btn go nx">${A.icon("next")}<span>${up ? "New world" : "Next"}</span></button>`;
    $(".nx", row).onclick = () => { fx.whoosh(); if (needBreak()) return breakScreen(); up ? introWorld(w + 1) : map(w); }; $(".re", row).onclick = () => { const m = last.id; if (m === "train") return training(); const i = boss ? 6 : +m.slice(3) - 1; mission(w, i); };
  });

  // ---------- real or fib: facts he has found, the shaky ones first ----------
  function training() {
    const list = St.review(), first = W[0].missions[0].facts.map(f => f.id), worlds = [], k = [];
    for (const id of [...list, ...(list.length < 6 ? first : [])]) { const w = C.FACTS[id].wi; if (k.includes(id) || (!worlds.includes(w) && worlds.length > 1)) continue; if (!worlds.includes(w)) worlds.push(w); k.push(id); if (k.length === 8) break; }
    mission(worlds[0], 0, { id: "train", custom: 1, wi: worlds[0], mi: 5, t: "Real or Fib?", k, plan: ["fib"] });
  }

  // ---------- fact book: every fact found, to hear again ----------
  function book(w = Math.min(S().last, 7)) {
    const all = Object.keys(C.FACTS).length, n = Object.keys(S().found).filter(k => C.FACTS[k]).length;
    screen("factbook", `<div class="hud">${back("map")}<h2>Fact book</h2><span class="pill">${A.icon("book")}<b>${n} / ${all}</b></span></div><div class="tabs">${W.map((x, i) => `<button data-w="${i}" class="${i === w ? "on" : ""}" style="--c:${A.SKY[i].mid}" aria-label="${esc(x.name)}">${A.monster(i, 6)}</button>`).join("")}</div><div class="pages">${W[w].missions.map(m => `<section><h3>${esc(m.t)}</h3><div>${m.facts.map(f => { const has = S().found[f.id], kn = St.strength(f.id) >= 2; return `<button data-f="${f.id}" class="${has ? "" : "no"} ${kn ? "kn" : ""}" ${has ? "" : "disabled"} aria-label="${has ? esc(f.t) : "Not found yet"}"><span>${has ? A.pic(f.pic) : "?"}</span><b>${has ? esc(f.t) : "?"}</b>${kn ? `<em>${A.icon("star")}</em>` : ""}</button>`; }).join("")}</div></section>`).join("")}</div>`);
    Au.music(null); Au.pack(wname(w)); say(C.SAY.book); $$(".tabs button").forEach(b => b.onclick = () => { fx.tap(); book(+b.dataset.w); });
    $$("[data-f]").forEach(b => b.onclick = () => { const f = C.FACTS[b.dataset.f], d = document.createElement("div"); d.className = "modal"; d.innerHTML = `<div class="big"><span class="fpic">${A.pic(f.pic)}</span><p class="bt">${esc(f.t)}</p><p class="bs">${esc(f.lines.join(" "))}</p><div class="row"><button class="say" aria-label="Hear it again">${A.icon("speak")}</button><button class="btn go n" aria-label="Close">${A.icon("check")}</button></div></div>`; app.append(d); fx.open(); const r = () => say(...f.lines); r(); $(".say", d).onclick = r; $(".n", d).onclick = () => { Au.stop(); d.remove(); }; });
  }

  // ---------- shop ----------
  function shop() {
    const have = s => S().own.includes(s.id), on = s => S().hero[s.k] === s.id;
    screen("shop", `<div class="hud">${back("map")}<h2>Shop</h2>${purse()}</div><div class="shopwrap"><div class="try">${A.hero(S().hero)}<button class="btn soft chg">${A.icon("par")}<span>Hero</span></button></div><div class="goods">${A.SHOP.map(s => `<button data-id="${s.id}" class="${have(s) ? "own" : ""} ${on(s) ? "on" : ""}" aria-label="${esc(s.n)}${have(s) ? "" : ", " + s.p + " coins"}"><span class="th ${s.k}">${s.pic ? A.pic(s.pic) : A.hero({ base: S().hero.base, [s.k]: s.id }, { noshadow: 1 })}</span><b>${esc(s.n)}</b><em>${have(s) ? A.icon(on(s) ? "check" : "next") : A.icon("coin") + s.p}</em></button>`).join("")}</div></div>`);
    say(C.SAY.shop); $(".chg").onclick = () => pickHero(false);
    $$(".goods button").forEach(b => b.onclick = () => { const s = A.SHOP.find(x => x.id === b.dataset.id), top = $(".goods").scrollTop; if (!have(s)) { if (S().coins < s.p) { fx.miss(); b.classList.remove("shake"); void b.offsetWidth; b.classList.add("shake"); return say(C.SAY.poor); } S().coins -= s.p; S().own.push(s.id); S().hero[s.k] = s.id; fx.open(); G.burstAt(b, 40); St.save(true); shop(); $(".goods").scrollTop = top; return say(C.SAY.bought); } S().hero[s.k] = on(s) ? "" : s.id; fx.tap(); St.save(); shop(); Au.stop(); $(".goods").scrollTop = top; });
  }

  // ---------- daily quest ----------
  const dailyDone = d => d.mis >= 1 && d.right >= 10 && d.race >= 1;
  function dailyScreen() {
    const d = St.daily(), done = dailyDone(d), row = (ic, a, b) => `<li class="${a >= b ? "ok" : ""}">${A.icon(ic)}<span class="meter"><i style="width:${Math.min(1, a / b) * 100}%"></i></span><b>${Math.min(a, b)} / ${b}</b></li>`, now = new Date(), week = [...Array(7)].map((_, i) => { const x = new Date(now); x.setDate(x.getDate() - 6 + i); return x; });
    screen("dayq", `${A.scene(6)}<div class="hud">${back("map")}<h2>Daily quest</h2>${purse()}</div><div class="panel"><ul><!-- a level, right answers, a real-or-fib round -->${row("flag", d.mis, 1)}${row("star", d.right, 10)}${row("eye2", d.race, 1)}</ul><button class="treasure2" ${done && !d.got ? "" : "disabled"} aria-label="Daily treasure">${A.chest(d.got)}</button><div class="week">${week.map(x => `<span class="${S().days[St.day(x)]?.q ? "on" : ""}">${A.icon("fire")}<b>${"SMTWTFS"[x.getDay()]}</b></span>`).join("")}</div></div>`);
    if (done && !d.got) say(C.SAY.daily); $(".treasure2").onclick = e => { d.got = true; fx.open(); G.burstAt(e.currentTarget, 70, ["#ffc93c", "#fff3c4"], 11); WQ.earn(80); St.save(true); e.currentTarget.innerHTML = A.chest(true); e.currentTarget.disabled = true; };
  }

  // ---------- time played and breaks ----------
  ["pointerdown", "pointerup", "click", "keydown"].forEach(t => addEventListener(t, () => { lastTouch = Date.now(); Au.unlock(); }, true));
  setInterval(() => { if (HUB.mode !== "w" || document.hidden || Date.now() - lastTouch > 60000 || !/play|check/.test(app.className)) return; St.today().min = Math.round((St.today().min + 1 / 6) * 100) / 100; HUB.played += 1 / 6; }, 10000);
  const needBreak = () => S().set.brk && HUB.played >= S().set.brk && !HUB.broke;
  function breakScreen() { HUB.broke = true; screen("intro", `${A.scene(4)}<div class="banner"><h2>Time for a break!</h2></div><div class="face"><div>${A.hero(S().hero)}</div></div><div class="row"><button class="btn soft goto" data-go="map">Keep playing</button><button class="btn go goto" data-go="title">See you tomorrow</button></div>`); say(C.SAY.breakTime); }

  // ---------- start ----------
  WQ.audioBytes = 3.5e6; let tallWas = innerHeight > innerWidth;
  addEventListener("resize", () => { const t = innerHeight > innerWidth; if (t !== tallWas && app.className === "map" && HUB.mode === "w") map(); tallWas = t; });
  addEventListener("pagehide", () => { if (HUB.mode === "w") St.save(true); });
  WQ.boot = d => { St.readLocal(); if (d?.v === 1 && d.rev >= S().rev) St.adopt(d); WQ.saved = St.connect().catch(e => { console.warn(e); return false; }); };
})();
