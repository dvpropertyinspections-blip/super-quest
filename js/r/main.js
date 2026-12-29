/* Reading Quest: screens, map, missions and rewards. */
(function () {
  const { A, Au, C, St, G, U } = RQ, { $, $$, wait, esc, any } = U, { say, fx } = Au;
  const app = $("#app"), W = C.WORLDS, wname = i => "w" + (i + 1); let S = () => RQ.S, LAST = W.length - 1, screenId = 0, lastTouch = Date.now();
  const screen = (cls, html) => { screenId++; Au.stop(); app.className = cls; app.innerHTML = html; $$(".goto", app).forEach(b => b.onclick = () => { fx.tap(); go(b.dataset.go); }); return app; };
  const alive = id => id === screenId;
  const back = to => `<button class="round goto" data-go="${to}" aria-label="Back">${A.icon("back")}</button>`;
  const purse = () => `<span class="pill coins" aria-label="coins">${A.icon("coin")}<b>${S().coins}</b></span>`;
  const lvl = () => { const l = St.level(); return `<span class="pill lv" aria-label="level ${l.l}"><b>${l.l}</b><i><u style="width:${l.at / l.need * 100}%"></u></i></span>`; };
  let runCoins = 0;
  RQ.earn = (n, el) => { S().coins += n; runCoins += n; const c = $(".coins b"); if (c) { c.textContent = S().coins; c.parentElement.classList.remove("bump"); void c.offsetWidth; c.parentElement.classList.add("bump"); } if (el) G.burstAt(el, 5, ["#ffc93c", "#fff3c4"]); };
  const go = to => ({ title: () => HUB.home(), map: () => map(), shop, library, monsters, parent: () => HUB.report(), training, grades, daily: dailyScreen })[to]();
  RQ.go = go; RQ.start = start; RQ.screen = screen; RQ.back = back;

  // ---------- title ----------
  function title() {
    Au.music(null);
    screen("title", `${A.scene(0)}<div class="logo"><h1><span>Reading</span><span>Quest</span></h1></div><div class="cast2"><div>${A.monster(0, 0)}</div><div class="big">${A.hero(S().started ? S().hero : { base: "kai", cape: "cape-red" })}</div><div>${A.monster(0, 5)}</div></div>
      <div class="tbar"><button class="btn go huge" id="play">${A.icon("next")}<span>Play</span></button><div class="load" hidden><i></i></div></div><button class="grown goto" data-go="parent">${A.icon("par")}<span>Grown-ups</span></button>`);
    $("#play").onclick = async e => {
      Au.unlock(); fx.tap(); e.currentTarget.hidden = true; const bar = $(".load"); bar.hidden = false; const id = screenId; let a = 0, b = 0; const p = () => { const i = $(".load i"); if (i) i.style.width = Math.min(96, (a + b) / RQ.audioBytes * 100) + "%"; };
      await Promise.race([Promise.all([Au.pack("core", n => { a = n; p(); }), Au.pack("words", n => { b = n; p(); }), Promise.race([RQ.saved, wait(9000)])]), wait(45000)]); if (!alive(id)) return;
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
    const el = screen("check", `${A.scene(1)}<div class="hud"><button class="btn soft skip">Skip</button><span class="prog"><i></i></span></div><div class="qbox solo"></div>`), id = screenId; let skip = false;
    const finish = async w => { if (S().placed) return; S().placed = true; S().open = w; S().last = w; S().diff = 2; St.save(true); const e = screen("check", `${A.scene(w)}<div class="ready">${A.hero(S().hero)}</div>`); G.burst(innerWidth / 2, innerHeight / 2, 80); fx.win(); await say(C.SAY.checkDone); introWorld(w); };
    $(".skip").onclick = () => { skip = true; finish(0); }; await say(C.SAY.checkIntro); if (!alive(id)) return;
    let world = 0;
    for (let w = 0; w < 7; w++) {
      let ok = 0; const qs = C.CHECK.filter(q => q.w === w);
      for (const [i, q] of qs.entries()) {
        $(".prog i", el).style.width = (w * 4 + i) / 28 * 100 + "%";
        const right = await new Promise(done => { const k = q.kind === "sound", ks = k ? [C.SAY.findSound, "#" + q.a, 200, "#" + q.a, 200, C.SOUNDS[q.a][1]] : [C.SAY.findWord, q.a]; $(".qbox", el).innerHTML = `<div class="q"><button class="say" aria-label="Hear it again">${A.icon("speak")}</button></div><div class="opts big">${St.shuffle([q.a, ...q.x]).map(x => `<div class="opt"><button class="ans" data-v="${x}">${x}</button></div>`).join("")}</div>`; say(...ks); $(".say", el).onclick = () => say(...ks.slice(1)); $$(".ans", el).forEach(b => b.onclick = () => { fx.tap(); G.burstAt(b, 10); b.classList.add("sel"); $$(".ans", el).forEach(x => x.disabled = true); const r = b.dataset.v === q.a; if (k || C.WORDS[q.a]) { const key = (k ? "g:" : "w:") + q.a; S().items[key] = r ? [1, 1, 1, St.day()] : [1, 0, 0, St.day()]; } setTimeout(() => done(r), 420); }); });
        if (!alive(id) || skip) return; if (right) ok++; if (i === 2 && ok === 0) break;
      }
      if (ok >= 4 || (ok === 3 && w < 2)) world = w + 1; else break; // needs a clear pass to move up
    }
    finish(Math.min(world, 6));
  }
  async function introWorld(w) { const id = screenId; screen("intro", `${A.scene(w)}<div class="banner"><h2>${esc(W[w].name)}</h2><p>${esc(W[w].focus)}</p></div><div class="face"><div>${A.hero(S().hero)}</div><div>${A.monster(w, 5)}</div></div><button class="btn go huge next">${A.icon("next")}<span>Go</span></button>`); Au.music(w); $(".next").onclick = () => { fx.whoosh(); map(w); }; Au.pack(wname(w)); say(W[w].intro); }

  // ---------- map ----------
  const SPOTS = [[12, 76], [27, 52], [42, 74], [57, 48], [72, 70], [87, 40]], TALL = [[24, 81], [70, 72], [30, 61], [72, 50], [30, 40], [66, 29]];
  function map(w = S().last, quiet) {
    w = Math.min(w, LAST); S().last = w; const locked = !St.wOpen(w), next = locked ? -1 : St.nextMission(w), tall = innerHeight > innerWidth, P = tall ? TALL : innerHeight < 480 ? SPOTS.map(([x, y]) => [x, y * .86]) : SPOTS, d = St.daily(), done = dailyDone(d);
    let path = `M${P[0]}`; for (let i = 1; i < 6; i++) { const [a, b] = [P[i - 1], P[i]]; path += tall ? ` C${a[0]} ${(a[1] + b[1]) / 2} ${b[0]} ${(a[1] + b[1]) / 2} ${b}` : ` C${(a[0] + b[0]) / 2} ${a[1]} ${(a[0] + b[0]) / 2} ${b[1]} ${b}`; }
    screen("map", `${A.scene(w)}<svg class="path" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${path}" class="p1"/><path d="${path}" class="p2"/></svg>
      <div class="hud"><button class="round goto" data-go="title" aria-label="Home">${A.icon("back")}</button>${lvl()}${purse()}<span class="pill fire" aria-label="adventure days in a row">${A.icon("fire")}<b>${S().streak.n}</b></span><button class="round music" aria-label="Music on or off">${A.icon("note")}</button></div>
      <div class="wname"><button class="round pv" ${w ? "" : "disabled"} aria-label="Previous world">${A.icon("back")}</button><button class="wsel goto" data-go="grades" aria-label="${esc(W[w].name)}. Change grade"><h2>${esc(W[w].name)}</h2><p>${esc(W[w].focus)}</p><em>${gradeOf(w)[0]}${A.icon("next")}</em></button><button class="round nx" ${w < LAST ? "" : "disabled"} aria-label="Next world">${A.icon("next")}</button></div>
      ${P.map((p, i) => { const open = St.mOpen(w, i), r = i < 5 ? S().m[wname(w) + "m" + (i + 1)] : null, st = i < 5 ? r?.stars || 0 : S().boss[wname(w)] || 0; return `<button class="node ${open ? "open" : "shut"} ${i === next && open ? "next" : ""} ${i === 5 ? "boss" : ""}" style="left:${p[0]}%;top:${p[1]}%" data-i="${i}" aria-label="${i < 5 ? esc(W[w].missions[i].t) : "Boss: " + esc(W[w].boss)}${open ? "" : ", locked"}">${i === 5 ? A.monster(w, 5) : open ? (st ? A.icon("star") : i + 1) : A.icon("lock")}${open ? `<span class="stars">${[1, 2, 3].map(k => `<i class="${st >= k ? "on" : ""}">${A.icon("star")}</i>`).join("")}</span>` : ""}${i === next && open ? `<span class="walker">${A.hero(S().hero)}</span>` : ""}</button>`; }).join("")}
      ${locked ? `<div class="gate">${A.icon("lock")}</div>` : ""}
      <nav class="dock"><button class="goto" data-go="training">${A.icon("arm")}<span>Train</span></button><button class="goto" data-go="library">${A.icon("book")}<span>Stories</span></button><button class="goto daily ${done && !d.got ? "ping" : ""}" data-go="daily">${A.icon("star")}<span>Daily</span></button><button class="goto" data-go="shop">${A.icon("bag")}<span>Shop</span></button><button class="goto" data-go="monsters">${A.icon("mon")}<span>Monsters</span></button></nav>`);
    Au.music(w); if (!locked) Au.pack(wname(w)); const mu = $(".music"); mu.classList.toggle("offf", !S().set.music); mu.onclick = () => { S().set.music = !S().set.music; mu.classList.toggle("offf", !S().set.music); Au.refresh(); St.save(); };
    $(".pv").onclick = () => { fx.whoosh(); map(w - 1); }; $(".nx").onclick = () => { fx.whoosh(); map(w + 1); };
    $$(".node").forEach(b => b.onclick = () => { const i = +b.dataset.i; fx.tap(); if (!St.mOpen(w, i)) { b.classList.remove("shake"); void b.offsetWidth; b.classList.add("shake"); return say(locked ? C.SAY.locked : C.SAY.lockedM); } mission(w, i); });
    if (locked) say(C.SAY.locked); else if (!quiet && !Object.keys(S().m).length) say(C.SAY.map);
  }

  // ---------- grade picker ----------
  const gradeOf = w => C.GRADES.find(g => w >= g[1] && w <= g[2]);
  function grades() {
    const here = gradeOf(Math.min(S().last, LAST)), stars = g => W.slice(g[1], g[2] + 1).reduce((a, x) => a + x.missions.reduce((b, m) => b + (S().m[m.id]?.stars || 0), 0), 0);
    screen("grades", `${A.scene(Math.min(S().last, LAST))}<div class="hud">${back("map")}<h2>Pick a grade</h2></div><div class="glist">${C.GRADES.map((g, i) => `<button data-i="${i}" class="${g === here ? "here" : ""}" style="--c:${A.SKY[g[1]].mid}">${A.monster(g[1], 5)}<span><b>${esc(g[0])}</b><small>${esc(g[3])}</small></span><em>${A.icon("star")}${stars(g)} / ${(g[2] - g[1] + 1) * 15}</em></button>`).join("")}</div>`);
    say(C.SAY.grades); $$(".glist button").forEach(b => b.onclick = () => { const g = C.GRADES[b.dataset.i]; fx.whoosh(); let w = g[1]; if (+b.dataset.i === 0) w = Math.min(S().open, 7); else while (w < g[2] && S().boss[wname(w)]) w++; const isNew = !W.slice(g[1], g[2] + 1).some(x => x.missions.some(m => S().m[m.id])); S().last = w; St.save(); isNew ? introWorld(w) : map(w, true); });
  }

  // ---------- playing a mission ----------
  const KIND = { learn: "book", run: "next", blast: "star", battle: "mon", forge: "arm", build: "note", match: "star", write: "note", voice: "mic", story: "book" };
  async function mission(w, i, custom) {
    const boss = i === 5, M = custom || (boss ? { id: wname(w) + "boss", wi: w, mi: 4, t: W[w].boss, words: W[w].missions.flatMap(m => m.words), g: W[w].missions.flatMap(m => m.g), hw: [], v: W[w].missions.flatMap(m => m.v), gap: W[w].missions.flatMap(m => m.gap), s: W[w].missions.flatMap(m => m.s), plan: ["battle"] } : W[w].missions[i]);
    const plan = [...M.plan], t0 = Date.now(); let n = 0, right = 0; runCoins = 0; const mi = boss ? 5 : custom ? Math.random() * 5 | 0 : i, mon = { art: [w, mi], name: boss ? W[w].boss : A.MNAMES[w][mi] };
    const loading = Au.pack(wname(w)); if (!custom?.training) S().last = w;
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
    if (r.boss) { if (!S().boss[wname(w)]) opened = true; S().boss[wname(w)] = Math.max(S().boss[wname(w)] || 0, stars); if (w === S().open && w < LAST) S().open = w + 1; }
    else if (!r.custom) { const m = S().m[M.id] || (S().m[M.id] = { stars: 0, plays: 0, first: acc }); m.plays++; m.stars = Math.max(m.stars, stars); }
    const mk = r.mon.art.join("-"); if (!S().mon.includes(mk)) { S().mon.push(mk); card = true; }
    const bonus = r.boss ? 60 : 10 + stars * 5; S().xp += 30 + r.right * 3 + (r.boss ? 60 : 0); S().log.push({ d: St.day(), t: Date.now(), id: M.id, name: M.t, acc: r.n ? Math.round(acc * 100) : null, min: r.min }); S().log = S().log.slice(-80); St.save(true);
    Au.music(null); fx.win(); const el = screen("result", `${A.scene(w)}<div class="rays"></div><h2>${r.boss ? "Boss defeated!" : r.custom ? "Power up!" : "Mission complete!"}</h2><div class="bigstars">${[1, 2, 3].map(k => `<i class="${k <= stars ? "on" : ""}" style="animation-delay:${k * .25}s">${A.icon("star")}</i>`).join("")}</div><button class="treasure" aria-label="Open the treasure chest">${A.chest(false)}</button><div class="loot"></div><div class="row"></div>`), id = screenId;
    for (let k = 1; k <= stars; k++) setTimeout(() => { if (alive(id)) { fx.coin(); G.burstAt($$(".bigstars i")[k - 1], 14); } }, k * 260);
    await say(opened ? (w === LAST ? C.SAY.finalWin : C.SAY.bossWin) : stars === 1 ? C.SAY.again : C.SAY.win, C.SAY.chest); if (!alive(id)) return;
  }
  // chest and buttons are wired as soon as the result screen exists
  document.addEventListener("click", e => {
    const t = e.target.closest?.(".result .treasure"); if (HUB.mode !== "r" || !t || t.dataset.open) return; t.dataset.open = 1; Au.stop(); const last = S().log.at(-1), boss = /boss$/.test(last.id), w = S().last, bonus = boss ? 60 : 20 + Math.random() * 20 | 0;
    t.innerHTML = A.chest(true); fx.open(); G.burstAt(t, 60, ["#ffc93c", "#fff3c4", "#ff9d2e"], 10); RQ.earn(bonus); const lv = St.level();
    let gift = null; const free = A.SHOP.filter(s => !S().own.includes(s.id) && s.p <= 260); if (free.length && (boss || Math.random() < .12)) { gift = any(free); S().own.push(gift.id); S().hero[gift.k] = gift.id; }
    const mk = S().mon.at(-1), [mw, mi] = mk.split("-").map(Number); St.save(true);
    $(".loot").innerHTML = `<span class="pill">${A.icon("coin")}<b>+${runCoins}</b></span><span class="pill lv"><b>${lv.l}</b><i><u style="width:${lv.at / lv.need * 100}%"></u></i></span><span class="card">${A.monster(mw, mi)}<b>${esc(mi === 5 ? W[mw].boss : A.MNAMES[mw][mi])}</b></span>${gift ? `<span class="card gift">${gift.pic ? A.pic(gift.pic) : A.hero({ base: S().hero.base, [gift.k]: gift.id })}<b>${gift.n}</b></span>` : ""}`;
    const row = $(".result .row"), up = boss && w < LAST; row.innerHTML = `<button class="btn soft re">${A.icon("arm")}<span>Again</span></button><button class="btn go nx">${A.icon("next")}<span>${up ? "New world" : "Next"}</span></button>`;
    $(".nx", row).onclick = () => { fx.whoosh(); if (needBreak()) return breakScreen(); up ? introWorld(w + 1) : map(w); }; $(".re", row).onclick = () => { const m = last.id; if (m === "train") return training(); const i = boss ? 5 : +m.split("m").pop() - 1; mission(w, i); };
  });

  // ---------- training: the words he finds tricky, chosen for him ----------
  function training() {
    let ws = St.weak().filter(k => St.strength("w:" + k) < 4).slice(0, 10).map(k => C.WORDS[k]).filter(o => o && !o.hw); const top = ws.length ? Math.max(...ws.map(o => o.wi)) : S().last, wi = St.wOpen(top) ? top : Math.min(S().open, LAST), base = W[wi].missions[0];
    if (ws.length < 6) ws = [...new Set([...ws, ...St.shuffle(base.words)])].slice(0, 8); const gs = Object.keys(S().items).filter(k => k[0] === "g" && C.SOUNDS[k.slice(2)] && St.strength(k) < 3).map(k => k.slice(2)).slice(0, 5), all = W[wi].missions.filter((m, i) => i === 0 || St.passed(wi, i - 1) || wi < S().open);
    mission(wi, 0, { id: "train", training: true, wi, mi: 4, t: "Training Arena", words: ws, g: gs, hw: [], v: [], gap: [], s: all.flatMap(m => m.s), plan: St.shuffle([any(["run", "blast"]), "forge", "battle"]) });
  }

  // ---------- shop ----------
  function shop() {
    const have = s => S().own.includes(s.id), on = s => S().hero[s.k] === s.id;
    screen("shop", `<div class="hud">${back("map")}<h2>Shop</h2>${purse()}</div><div class="shopwrap"><div class="try">${A.hero(S().hero)}<button class="btn soft chg">${A.icon("par")}<span>Hero</span></button></div><div class="goods">${A.SHOP.map(s => `<button data-id="${s.id}" class="${have(s) ? "own" : ""} ${on(s) ? "on" : ""}" aria-label="${esc(s.n)}${have(s) ? "" : ", " + s.p + " coins"}"><span class="th ${s.k}">${s.pic ? A.pic(s.pic) : A.hero({ base: S().hero.base, [s.k]: s.id }, { noshadow: 1 })}</span><b>${esc(s.n)}</b><em>${have(s) ? A.icon(on(s) ? "check" : "next") : A.icon("coin") + s.p}</em></button>`).join("")}</div></div>`);
    say(C.SAY.shop); $(".chg").onclick = () => pickHero(false);
    $$(".goods button").forEach(b => b.onclick = () => { const s = A.SHOP.find(x => x.id === b.dataset.id), top = $(".goods").scrollTop; if (!have(s)) { if (S().coins < s.p) { fx.miss(); b.classList.remove("shake"); void b.offsetWidth; b.classList.add("shake"); return say(C.SAY.poor); } S().coins -= s.p; S().own.push(s.id); S().hero[s.k] = s.id; fx.open(); G.burstAt(b, 40); St.save(true); shop(); $(".goods").scrollTop = top; return say(C.SAY.bought); } S().hero[s.k] = on(s) ? "" : s.id; fx.tap(); St.save(); shop(); Au.stop(); $(".goods").scrollTop = top; });
  }

  // ---------- stories ----------
  function library() {
    const list = W.flatMap((w, wi) => w.missions.filter(m => m.story).map(m => ({ st: m.story, wi, open: wi < S().open || !!S().m[m.id] })));
    screen("library", `${A.scene(4)}<div class="hud">${back("map")}<h2>Story scrolls</h2></div><div class="shelf"><h3>Listen to a tale</h3><div class="scrolls">${C.TALES.map((t, i) => `<button data-t="${i}">${A.pic(t.pic)}<b>${esc(t.t)}</b>${S().tales[t.id] ? `<i>${A.icon("star")}</i>` : ""}</button>`).join("")}</div><h3>Read along</h3><div class="scrolls">${list.map((s, i) => `<button data-s="${i}" class="${s.open ? "" : "shut"}">${s.open ? A.monster(s.wi, i % 5) : A.icon("lock")}<b>${esc(s.st.t)}</b></button>`).join("")}</div></div>`);
    say(C.SAY.library); Au.music(null);
    const open = async (st, wi, listen, id) => { const el = screen("play", `<div class="hud">${back("library")}<span class="prog"></span>${purse()}</div><div class="stage"><div class="spin"></div></div>`), my = screenId; await Au.pack(listen ? "tales" : wname(wi)); if (!alive(my)) return; const r = await G.readBook($(".stage", el), st, wi, listen); if (!alive(my)) return; if (listen) S().tales[id] = 1; S().log.push({ d: St.day(), t: Date.now(), id: "story", name: st.t, acc: Math.round(r.right / r.n * 100), min: 3 }); St.touchStreak(); St.save(true); fx.win(); await say(C.SAY.good3); if (alive(my)) library(); };
    $$("[data-t]").forEach(b => b.onclick = () => { fx.tap(); const t = C.TALES[b.dataset.t]; open(t, [3, 1, 6][b.dataset.t], true, t.id); });
    $$("[data-s]").forEach(b => b.onclick = () => { const s = list[b.dataset.s]; if (!s.open) { b.classList.remove("shake"); void b.offsetWidth; b.classList.add("shake"); return say(C.SAY.lockedM); } fx.tap(); open(s.st, s.wi); });
  }

  function monsters() { screen("dex", `<div class="hud">${back("map")}<h2>Monsters ${S().mon.length} / ${W.length * 6}</h2></div><div class="dexgrid">${W.map((w, wi) => [0, 1, 2, 3, 4, 5].map(i => { const has = S().mon.includes(wi + "-" + i); return `<div class="${has ? "" : "no"} ${i === 5 ? "boss" : ""}" style="--c:${A.SKY[wi].mid}">${A.monster(wi, i)}<b>${has ? esc(i === 5 ? w.boss : A.MNAMES[wi][i]) : "?"}</b></div>`; }).join("")).join("")}</div>`); say(C.SAY.monsters); }

  // ---------- daily quest ----------
  const dailyDone = d => d.mis >= 1 && d.right >= 15 && d.story >= 1;
  function dailyScreen() {
    const d = St.daily(), done = dailyDone(d), row = (ic, a, b) => `<li class="${a >= b ? "ok" : ""}">${A.icon(ic)}<span class="meter"><i style="width:${Math.min(1, a / b) * 100}%"></i></span><b>${Math.min(a, b)} / ${b}</b></li>`, now = new Date(), week = [...Array(7)].map((_, i) => { const x = new Date(now); x.setDate(x.getDate() - 6 + i); return x; });
    screen("dayq", `${A.scene(6)}<div class="hud">${back("map")}<h2>Daily quest</h2>${purse()}</div><div class="panel"><ul><!-- mission, answers, story -->${row("mon", d.mis, 1)}${row("star", d.right, 15)}${row("book", d.story, 1)}</ul><button class="treasure2" ${done && !d.got ? "" : "disabled"} aria-label="Daily treasure">${A.chest(d.got)}</button><div class="week">${week.map(x => `<span class="${S().days[St.day(x)]?.q ? "on" : ""}">${A.icon("fire")}<b>${"SMTWTFS"[x.getDay()]}</b></span>`).join("")}</div></div>`);
    if (done && !d.got) say(C.SAY.daily); $(".treasure2").onclick = e => { d.got = true; fx.open(); G.burstAt(e.currentTarget, 70, ["#ffc93c", "#fff3c4"], 11); RQ.earn(80); St.save(true); e.currentTarget.innerHTML = A.chest(true); e.currentTarget.disabled = true; };
  }

  // ---------- time played and breaks ----------
  ["pointerdown", "pointerup", "click", "keydown"].forEach(t => addEventListener(t, () => { lastTouch = Date.now(); Au.unlock(); }, true));
  setInterval(() => { if (HUB.mode !== "r" || document.hidden || Date.now() - lastTouch > 60000 || !/play|check/.test(app.className)) return; St.today().min = Math.round((St.today().min + 1 / 6) * 100) / 100; HUB.played += 1 / 6; }, 10000);
  const needBreak = () => S().set.brk && HUB.played >= S().set.brk && !HUB.broke;
  function breakScreen() { HUB.broke = true; screen("intro", `${A.scene(4)}<div class="banner"><h2>Time for a break!</h2></div><div class="face"><div>${A.hero(S().hero)}</div></div><div class="row"><button class="btn soft goto" data-go="map">Keep playing</button><button class="btn go goto" data-go="title">See you tomorrow</button></div>`); say(C.SAY.breakTime); }

  // ---------- start ----------
  RQ.audioBytes = 3e6; let tallWas = innerHeight > innerWidth;
  addEventListener("resize", () => { const t = innerHeight > innerWidth; if (t !== tallWas && app.className === "map" && HUB.mode === "r") map(); tallWas = t; });
  addEventListener("pagehide", () => { if (HUB.mode === "r") St.save(true); });
  RQ.boot = d => { St.readLocal(); if (d?.v === 1 && d.rev >= S().rev) St.adopt(d); RQ.saved = St.connect().catch(e => { console.warn(e); return false; }); };
})();
