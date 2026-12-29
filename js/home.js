/* Super Quest: the home screen with a door for each part, and the shared grown-ups' report. Loads last. */
(function () {
  const { A: NA, U: { $, $$, esc, wait }, G } = NQ, RA = RQ.A, app = $("#app"), H = () => HUB.H, fx = NQ.Au.fx;
  // one wardrobe for every part
  HUB.games().forEach(p => { const A = window[p.g].A; A.hero = NA.hero; A.SHOP = NA.SHOP; A.HEROES = NA.HEROES; });
  const games = () => HUB.games().map(p => ({ ...p, q: window[p.g] })), live = p => p.k === "v" ? !!window.VT && !!HUB.videos : !!window[p.g];

  // ---------- voice on the home screen ----------
  const clips = {}; let cur = null, tok = 0;
  const clip = n => clips[n] || (clips[n] = fetch("audio/hub/" + n + ".mp3").then(r => r.arrayBuffer()).then(HUB.decode).catch(e => { delete clips[n]; }));
  function hush() { tok++; try { cur?.stop(); } catch (e) {} cur = null; }
  async function say(...ns) { hush(); const my = tok; if (!HUB.AC()) return; for (const n of ns) { const b = await clip(n); if (my !== tok) return; $$(".door").forEach(d => d.classList.toggle("lit", d.dataset.k === n)); if (b) await new Promise(res => { const s = cur = HUB.ctx.createBufferSource(); s.buffer = b; s.connect(HUB.ctx.destination); s.onended = res; setTimeout(res, b.duration * 1000 + 500); s.start(); }); if (my !== tok) return; await wait(120); } $$(".door").forEach(d => d.classList.remove("lit")); }

  // ---------- changing part ----------
  HUB.use = k => { HUB.mode = k; const css = k === "r" || k === "w" ? k : "n"; $$("link[data-part]").forEach(l => l.media = l.dataset.part === css ? "all" : "not all"); };
  const draw = (cls, html) => { hush(); HUB.stopVideo(); games().forEach(p => { p.q.Au.music(null); p.q.screen("", ""); }); HUB.use("home"); app.className = cls; app.innerHTML = html; };
  HUB.stopVideo = () => { if (HUB.vt) { HUB.vt = false; VT.unmount(); } };

  const PIC = { r: () => RA.scene(0) + `<span class="m">${RA.monster(0, 0)}</span><i class="tok">${RA.icon("book")}</i>`, n: () => NA.scene(1) + `<span class="m">${NA.monster(0, 0)}</span><i class="tok">${NA.icon("grid")}</i>`, w: () => window.WQ ? WQ.A.scene(6) + `<span class="m">${WQ.A.monster(6, 6)}</span><i class="tok">${NA.pic("globe-showing-americas")}</i>` : `<span class="m">${NA.pic("globe-showing-americas")}</span>`, v: () => `<span class="m">${NA.pic("popcorn")}</span>` };
  const doneToday = p => (p.q.St.today().mis || 0) > 0;
  function home(first) {
    const core = games().filter(p => p.k === "r" || p.k === "n"), both = core.every(doneToday), day = NQ.St.day(), gift = both && H().bonus !== day, l = NQ.St.level(H().xp);
    draw("home", `${NA.scene(7)}<div class="hud"><span class="pill lv" aria-label="level ${l.l}"><b>${l.l}</b><i><u style="width:${l.at / l.need * 100}%"></u></i></span><span class="pill coins" aria-label="coins">${NA.icon("coin")}<b>${H().coins}</b></span><span class="pill fire" aria-label="adventure days in a row">${NA.icon("fire")}<b>${H().streak.n}</b></span><button class="grownb">${NA.icon("par")}<span>Grown-ups</span></button></div>
      <div class="top"><div class="logo"><h1><span>Super</span><span>Quest</span></h1></div><div class="me">${NA.hero(H().started ? H().hero : { base: "kai", cape: "cape-red" })}</div><button class="gift ${gift ? "ready" : H().bonus === day ? "got" : ""}" aria-label="Bonus treasure for doing reading and maths today">${NA.chest(H().bonus === day)}<span>${core.map(p => `<i class="${doneToday(p) ? "on" : ""}">${NA.icon(p.k === "r" ? "book" : "grid")}</i>`).join("")}</span></button><button class="say" aria-label="Hear the choices">${NA.icon("speak")}</button></div>
      <div class="doors">${HUB.PARTS.map(p => `<button class="door d-${p.k} ${live(p) ? "" : "soon"}" data-k="${p.k}" aria-label="${p.name}${live(p) ? "" : ", coming soon"}"><span class="art">${PIC[p.k]()}</span><b>${p.name}</b>${live(p) ? `<span class="load" hidden><i></i></span>` : `<em>${NA.icon("lock")}</em>`}</button>`).join("")}</div>`);
    const openParts = HUB.PARTS.filter(live).map(p => p.k);
    $(".say").onclick = () => { fx.tap(); say(H().started ? "next" : "welcome", ...openParts); };
    $(".grownb").onclick = () => { fx.tap(); hush(); NQ.parentGate(); };
    $(".gift").onclick = e => { const b = e.currentTarget; if (!b.classList.contains("ready")) { fx.tap(); b.classList.remove("shake"); void b.offsetWidth; b.classList.add("shake"); return; } b.classList.remove("ready"); H().bonus = day; H().coins += 50; HUB.save(true); b.firstElementChild.outerHTML = NA.chest(true); fx.open(); G.burstAt(b, 70, ["#ffc93c", "#fff3c4"], 11); $(".coins b").textContent = H().coins; };
    $$(".door").forEach(b => b.onclick = () => { fx.tap(); const p = HUB.PARTS.find(x => x.k === b.dataset.k); if (!live(p)) { b.classList.remove("shake"); void b.offsetWidth; b.classList.add("shake"); return say("soon"); } p.k === "v" ? theatre() : enter(p, b); });
    if (!first && HUB.ctx) say(gift ? "both" : "next");
  }
  HUB.home = home;

  async function enter(p, b) {
    hush(); $$(".door").forEach(x => x.disabled = true); b.classList.add("lit"); const q = window[p.g], bar = $(".load", b); bar.hidden = false; const got = {};
    HUB.games().forEach(o => { if (o.k !== p.k) window[o.g].Au.free(); }); q.Au.unlock(); // one part's voice in memory at a time, for phones
    const ix = await q.Au.loadIndex().catch(() => null), all = ix?._bytes || 3e6, tick = (k, n) => { got[k] = n; const i = $("i", bar); if (i) i.style.width = Math.min(96, Object.values(got).reduce((a, x) => a + x, 0) / all * 100) + "%"; };
    await Promise.race([Promise.all([...p.packs.map(k => q.Au.pack(k, n => tick(k, n))), Promise.race([HUB.saved, wait(9000)])]), wait(45000)]);
    if (!b.isConnected) return; HUB.use(p.k); q.start();
  }

  // ---------- videos ----------
  function theatre() {
    draw("theatre", `<div class="vbox"></div>`); HUB.mode = "v"; games().forEach(p => p.q.Au.free()); HUB.vt = true; const back = () => home();
    VT.mount($(".vbox"), { base: "video/", list: HUB.videos, watched: H().vids, onBack: back, onFinish: (id, score) => {
      const day = NQ.St.day(), n = !(id in H().vids), v = (Array.isArray(HUB.videos) ? HUB.videos : HUB.videos.videos || []).find(x => x.id === id), d = H().vdays[day] || (H().vdays[day] = { min: 0, q: 0, c: 0, mis: 0 }), min = Math.max(1, Math.round((v?.length || v?.seconds || 90) / 60));
      H().vids[id] = Math.max(H().vids[id] || 0, score || 0); d.min += min; d.mis++; H().coins += n ? 20 : 5; H().xp += n ? 25 : 5; H().vlog = [...H().vlog, { d: day, t: Date.now(), id, name: v?.title || "Video", acc: score == null ? null : Math.round(score * 100), min }].slice(-40); NQ.St.touchStreak(); HUB.save(true); fx.win(); G.burst(innerWidth / 2, innerHeight / 3, 60);
    } });
  }

  // ---------- the shared report ----------
  const pct = (a, b) => b ? Math.round(a / b * 100) : null;
  function report() {
    HUB.stopVideo(); const parts = [...games().map(p => ({ ...p, days: p.q.S_?.days || p.q.S.days, log: (p.q.S_ || p.q.S).log })), ...(live(HUB.PARTS[3]) ? [{ ...HUB.PARTS[3], days: H().vdays, log: H().vlog }] : [])];
    const days = [...Array(14)].map((_, i) => { const x = new Date(); x.setDate(x.getDate() - 13 + i); const k = NQ.St.day(x), by = parts.map(p => ({ min: 0, q: 0, c: 0, mis: 0, ...p.days[k] })); return { x, by, min: by.reduce((a, d) => a + d.min, 0), q: by.reduce((a, d) => a + d.q, 0), c: by.reduce((a, d) => a + d.c, 0) }; }), wk = days.slice(7), sum = k => wk.reduce((a, d) => a + d[k], 0), set = H().set, max = Math.max(set.goal * 1.25, ...days.map(d => d.min), 10), on = wk.filter(d => d.min >= .5 || d.q).length, acc = pct(sum("c"), sum("q"));
    const line = { r: () => { const s = RQ.S, w = RQ.C.WORLDS[+/^w(\d+)/.exec(s.log.filter(l => /^w\d/.test(l.id)).at(-1)?.id || "")?.[1] - 1] || RQ.C.WORLDS[Math.min(s.open, RQ.C.WORLDS.length - 1)], kn = Object.keys(s.items).filter(k => k[0] === "w" && s.items[k][2] >= 3).length, met = Object.keys(s.items).filter(k => k[0] === "w").length; return [s.placed ? `Working in ${w.name}` : "Not started yet", `${met} words practised, ${kn} known well`]; }, n: () => { const s = NQ.S_, w = NQ.C.WORLDS[Math.min(s.open, 7)], t = Object.keys(s.sk).length, st = Object.keys(NQ.S.K).filter(NQ.St.strong).length; return [s.placed ? `Working at Grade ${w.g}, in ${w.name}` : "Not started yet", `${t} skill${t === 1 ? "" : "s"} tried, ${st} strong`]; }, w: () => { const s = WQ.S_, w = WQ.C.WORLDS[Math.min(s.open, WQ.C.WORLDS.length - 1)], ids = Object.keys(s.found).filter(k => WQ.C.FACTS[k]); return [s.placed ? `Exploring ${w.name}` : "Not started yet", `${ids.length} fact${ids.length === 1 ? "" : "s"} found, ${ids.filter(k => WQ.St.strength(k) >= 2).length} remembered well`]; }, v: () => [`${Object.keys(H().vids).length} videos watched`, ""] };
    const log = parts.flatMap(p => p.log.map(l => ({ ...l, p }))).sort((a, b) => b.t - a.t).slice(0, 10), ok = parts.filter(p => p.q).every(p => p.q.St.status === "account");
    draw("report hubrep", `<header><div class="hud"><button class="round bk" aria-label="Back">${NA.icon("back")}</button><h2>Progress report</h2></div><h1>${!H().started ? "Nothing played yet" : `He played on ${on} of the last 7 days`}</h1><p>${ok ? "Progress is saved on your own server, so it follows you to every device." : "Progress is saved on this device only right now. Check that this device can reach your server, then open the app again."}</p>
      <dl><div><dt>Minutes this week</dt><dd>${Math.round(sum("min"))}</dd></div><div><dt>Right first time this week</dt><dd>${acc === null ? "–" : acc + "%"}</dd></div><div><dt>Days in a row</dt><dd>${H().streak.n}</dd></div><div><dt>Hero level</dt><dd>${NQ.St.level(H().xp).l}</dd></div></dl></header>
      <main><section class="wide subj">${parts.filter(p => p.q).map(p => { const [a, b] = line[p.k](), tip = p.q.advice?.()[0]; return `<div style="--c:${p.color}"><h3>${p.name}</h3><p><b>${esc(a)}</b><br>${esc(b)}</p>${tip ? `<p class="small">${esc(tip)}</p>` : ""}<button class="btn soft" data-rep="${p.k}">Full ${p.name.toLowerCase()} report</button></div>`; }).join("")}</section>
      <section><h3>Minutes played, last 14 days</h3><p class="key2">${parts.map(p => `<span><i style="background:${p.color}"></i>${p.name}</span>`).join("")}</p><div class="chart" role="img" aria-label="Minutes played each day by subject"><div class="goal" style="bottom:${set.goal / max * 100}%"><span>Goal ${set.goal} min</span></div>${days.map(d => `<div class="col" tabindex="0" data-tip="${d.x.toLocaleDateString("en-CA", { weekday: "short", month: "short", day: "numeric" })}: ${parts.map((p, i) => `${p.name} ${Math.round(d.by[i].min)} min`).join(", ")}, ${d.q ? pct(d.c, d.q) + "% right first time" : "no answers"}"><span class="stk" style="height:${d.min / max * 100}%">${parts.map((p, i) => d.by[i].min ? `<i style="flex:${d.by[i].min};background:${p.color}"></i>` : "").join("")}</span><b>${d.x.getDate()}</b></div>`).join("")}</div><p class="tip" aria-live="polite">Tap a day for details.</p></section>
      <section><h3>Settings for the whole app</h3><div class="set"><label>Daily goal <select id="hub-goal">${[5, 10, 15, 20, 30, 45].map(v => `<option value="${v}" ${v === set.goal ? "selected" : ""}>${v} minutes</option>`).join("")}</select></label><label>Suggest a break after <select id="hub-brk">${[0, 15, 20, 30, 45, 60].map(v => `<option value="${v}" ${v === set.brk ? "selected" : ""}>${v ? v + " minutes" : "never"}</option>`).join("")}</select></label>${[["music", "Music"], ["sfx", "Sound effects"]].map(([k, l]) => `<label>${l} <input type="checkbox" id="hub-${k}" ${set[k] ? "checked" : ""}></label>`).join("")}</div><p class="small">Starting world, level check and other subject settings are in each full report.</p></section>
      <section class="wide"><h3>Recent play</h3>${log.length ? `<table><thead><tr><th>When</th><th>Subject</th><th>What</th><th>Right first time</th></tr></thead><tbody>${log.map(l => `<tr><td>${new Date(l.t).toLocaleString("en-CA", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</td><td>${l.p.name}</td><td>${esc(l.name)}</td><td>${l.acc === null ? "–" : l.acc + "%"}</td></tr>`).join("")}</tbody></table>` : `<p class="small">Missions will be listed here.</p>`}</section>
      <section class="wide"><h3>Put the app on your devices</h3><ul class="advice"><li>iPhone and iPad: open this page in Safari, tap Share, then Add to Home Screen. Sign in once more inside the new icon.</li><li>Mac: open this page in Safari, then choose File, Add to Dock.</li><li>No sound on iPhone or iPad? Turn off silent mode and turn up the volume.</li></ul></section></main>`);
    app.scrollTop = 0; $(".bk").onclick = () => home(true); const tip = $(".tip"); $$(".col").forEach(c => ["mouseenter", "focus", "click"].forEach(e => c.addEventListener(e, () => tip.textContent = c.dataset.tip)));
    ["goal", "brk"].forEach(k => $("#hub-" + k).onchange = e => { set[k] = +e.target.value; HUB.save(true); if (k === "goal") report(); }); ["music", "sfx"].forEach(k => $("#hub-" + k).onchange = e => { set[k] = e.target.checked; HUB.save(true); });
    $$("[data-rep]").forEach(b => b.onclick = () => { HUB.use(b.dataset.rep); HUB.game(b.dataset.rep).report(); app.scrollTop = 0; });
  }
  HUB.report = report;

  // ---------- start ----------
  // any touch wakes the sound, which iPhones need
  ["pointerdown", "pointerup", "click", "keydown"].forEach(t => addEventListener(t, () => { const c = HUB.AC(); if (c && c.state !== "running" && !document.hidden) c.resume().catch(() => {}); }, true));
  async function boot(d) {
    HUB.load(d); const get = u => fetch(u).then(r => r.ok ? r.json() : null).catch(() => null);
    const [pics, vids] = await Promise.all([get("pics.json"), window.VT ? get("video/videos.json") : null]); HUB.videos = vids; games().forEach(p => p.q.A.setPics(pics || {})); home(true);
    HUB.saved.then(() => { if (app.className === "home" && !$(".door:disabled")) home(true); });
  }
  const hot = window.homeServer?.hot; hot?.snapshot?.(() => ({ h: JSON.parse(JSON.stringify(H())), ...Object.fromEntries(games().map(p => [p.k, JSON.parse(JSON.stringify(p.q.S_ || p.q.S))])) })); hot?.ready ? hot.ready(boot) : boot(hot?.data);
})();
