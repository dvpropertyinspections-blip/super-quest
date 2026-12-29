/* Super Quest with more than one player: the name on the home screen, the Hero Team with cheers and a chest for the whole team, and "she" in the reports of a girl.
   Children can only send one of four ready-made cheers. There is no chat. Loads last. */
(function () {
  const me = window.QUEST_ME, { A, St, Au } = NQ, fx = Au.fx, app = document.getElementById("app"), ask = window.questAsk;
  const CHEER = [["clapping-hands", "Well done!"], ["fire", "On fire!"], ["rocket", "Go, go, go!"], ["red-heart", "Super friend!"]];
  const el = (t, c, ...k) => { const e = document.createElement(t); if (c) e.className = c; e.append(...k.filter(x => x != null)); return e; }, art = (c, svg) => { const e = el("span", c); e.innerHTML = svg; return e; }, btn = (c, f, ...k) => { const b = el("button", c, ...k); b.type = "button"; b.onclick = f; return b; };
  let last = 0, box = null, tt = 0;

  const toast = window.questToast = (t, pic) => { document.querySelector(".pl-toast")?.remove(); const e = el("div", "pl-toast", pic ? art("", A.pic(pic)) : null, el("b", "", t)); e.setAttribute("role", "status"); document.body.append(e); clearTimeout(tt); tt = setTimeout(() => e.remove(), 4200); };
  const earn = n => { if (!n) return; HUB.H.coins += n; HUB.save(true); const c = app.querySelector(".hud .coins b"); if (c) c.textContent = HUB.H.coins; };

  // ---------- the home screen ----------
  function home() {
    const m = app.querySelector(".me"), g = app.querySelector(".hud .grownb"); if (!m || !g || m.querySelector(".pl-name")) return;
    if (me.name) { const n = btn("pl-name", swap, el("b", "", me.name)); n.setAttribute("aria-label", me.name + ". Switch player"); m.append(n); }
    const t = btn("pl-team", () => { fx.tap(); team(); }, art("", A.pic("trophy"))); t.setAttribute("aria-label", "Hero Team"); g.before(t);
    if (Date.now() - last > 60000) { last = Date.now(); setTimeout(news, 900); }
  }
  // cheers from friends, each worth a few coins
  async function news() {
    try {
      const t = await ask("/_api/quest/team"); if (app.className !== "home") { last = 0; return; } app.querySelector(".pl-team")?.classList.toggle("ready", t.chest === "ready"); if (!t.cheers.length) return;
      const r = await ask("/_api/quest/seen", { n: t.cheers.at(-1).n }), c = t.cheers.at(-1), names = [...new Set(t.cheers.map(x => x.name))]; if (!r.coins) return; earn(r.coins); fx.win();
      toast(names.length === 1 ? `${c.name}: ${CHEER[c.kind]?.[1] || "Hooray!"} +${r.coins} coins` : `${names.length} friends cheered for you! +${r.coins} coins`, CHEER[c.kind]?.[0]);
    } catch (e) { }
  }
  // the voices of the three subjects are fetched quietly while the home screen is open, so a door opens at once. Not on a phone's own data.
  async function ahead() {
    const c = navigator.connection; if (!window.QUEST_HOSTED || !navigator.serviceWorker?.controller || c?.saveData || c?.type === "cellular" || /2g|3g/.test(c?.effectiveType || "")) return;
    try { const have = (await (await caches.open("quest-sounds")).keys()).map(r => r.url); for (const f of ["r/core", "n/core", "w/core", ...(c ? ["r/words", "n/nums"] : [])]) { if (have.some(u => u.includes(`/audio/${f}.mp3`))) continue; while (document.hidden || app.className !== "home") await new Promise(r => setTimeout(r, 3000)); await (await fetch(`audio/${f}.mp3`, { priority: "low" })).arrayBuffer(); } } catch (e) { }
  }
  setTimeout(ahead, 5000);
  function shut() { box?.remove(); box = null; }
  function sheet(cls, title, ...body) {
    shut(); const back = btn("pl-x", () => { fx.tap(); shut(); }, "\u2715"); back.setAttribute("aria-label", "Close"); box = el("div", "pl-back", el("div", "pl-sheet " + cls, el("header", "", el("h2", "", title), back), ...body)); const d = box.firstChild; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); d.setAttribute("aria-label", title);
    box.onclick = e => { if (e.target === box) shut(); }; box.onkeydown = e => { if (e.key === "Escape") shut(); }; document.body.append(box); back.focus(); return d;
  }
  const swap = () => { fx.tap(); sheet("small", "Switch player?", art("pl-big", A.hero(HUB.H.hero)), el("p", "", `${me.name}'s game is saved.`), el("div", "pl-row", btn("btn soft", shut, "Stay here"), btn("btn go", () => { shut(); window.questLeave(); }, "Switch"))); };

  // ---------- the Hero Team ----------
  async function team() {
    const body = el("div", "pl-body", el("p", "", "One moment…")); sheet("", "Hero Team", body); let t;
    try { t = await ask("/_api/quest/team"); } catch (e) { body.replaceChildren(el("p", "", "The team page needs the internet. Try again later.")); return; }
    if (!body.isConnected) return; const more = Math.max(0, t.goal - t.done), chest = art("pl-chest", A.chest(t.chest === "open")), line = el("p", "", t.chest === "open" ? "You opened this week's team chest. A new one comes on Monday!" : t.chest === "ready" ? "The team did it! Open the chest." : `${more} more mission${more === 1 ? "" : "s"} this week to open the team chest.`), fill = el("u"); fill.style.width = Math.min(100, t.done / t.goal * 100) + "%";
    const open = t.chest !== "ready" ? null : btn("btn go", async () => { open.disabled = true; try { const r = await ask("/_api/quest/chest", {}); if (r.coins) { earn(r.coins); fx.open(); toast(`Team treasure! +${r.coins} coins`, "trophy"); app.querySelector(".pl-team")?.classList.remove("ready"); } team(); } catch (e) { open.disabled = false; } }, "Open");
    const card = (p, i) => {
      const cheers = p.me ? null : el("div", "pl-cheers", ...(p.cheered ? [el("em", "", "Cheer sent!")] : CHEER.map(([c, l], k) => { const b = btn("", async () => { fx.star?.(); b.parentNode.replaceChildren(el("em", "", "Cheer sent!")); try { await ask("/_api/quest/cheer", { to: p.id, kind: k }); } catch (e) { toast("That did not work. Try again later."); } }, art("", A.pic(c))); b.setAttribute("aria-label", `${l} for ${p.name}`); return b; })));
      return el("li", p.me ? "me" : "", el("i", "pl-n", String(i + 1)), art("pl-hero", A.hero(p.hero, { noshadow: 1, nopet: 1 })), el("div", "", el("b", "", p.me ? p.name + " (you)" : p.name), el("span", "", `Level ${St.level(p.xp).l}`), p.streak > 1 ? art("pl-fire", A.icon("fire") + `<s>${+p.streak}</s>`) : null), el("strong", "", String(p.week), el("small", "", p.week === 1 ? "mission" : "missions")), cheers);
    };
    body.replaceChildren(...[el("section", "pl-goal " + t.chest, chest, el("div", "", line, el("span", "pl-bar", fill), el("small", "", `${t.done} of ${t.goal} missions, all heroes together`)), open), el("ul", "pl-list", ...t.players.map(card)), t.players.length < 2 ? el("p", "pl-hint", "More heroes, more fun! A brother or sister can join with your family's code: tap Grown-ups to see it.") : null].filter(Boolean));
  }

  // ---------- the reports speak about this player ----------
  const SHE = { he: "she", him: "her", his: "her", himself: "herself" }, same = (a, b) => a[0] === a[0].toUpperCase() ? b[0].toUpperCase() + b.slice(1) : b;
  // words in a list, such as words to practise, stay as they are
  const she = t => t.replace(/\b(he|him|his|himself)\b/gi, (w, _, i) => /(^|[:,]\s*)$/.test(t.slice(0, i)) && /^\s*([,.]|$)/.test(t.slice(i + w.length)) ? w : same(w, SHE[w.toLowerCase()]));
  function words() {
    // the page about devices: one button for every kind of device
    const d = [...app.querySelectorAll(".hubrep section h3")].find(x => x.textContent === "Put the app on your devices"); if (d && !d.parentNode.querySelector(".pl-install")) { const a = el("a", "btn soft pl-install", "Install the app"); a.href = (window.QUEST_HOSTED ? "" : "https://dvpropertyinspections-blip.github.io/super-quest/") + "start.html#install"; const r = el("div", "row left", a), li = [...d.parentNode.querySelectorAll("li")]; li.filter(x => !/^No sound/.test(x.textContent)).forEach(x => x.remove()); d.after(el("p", "small", "For Windows, Android, iPhone, iPad and Mac. It gets its own icon and works without the browser around it."), r); }
    const h = app.querySelector("header h1"); if (h && me.name && /^He\b/.test(h.textContent)) h.textContent = h.textContent.replace(/^He\b/, me.name); if (!me.home) for (const n of app.querySelectorAll("header > p")) if (/your (own )?server/.test(n.textContent)) n.textContent = n.textContent.replace("on your own server", "online").replace("save it to your server", "save it online").replace("reach your server", "reach the internet"); if (me.kind !== "girl") return;
    const w = document.createTreeWalker(app, NodeFilter.SHOW_TEXT); while (w.nextNode()) { const n = w.currentNode; if (/\b(he|him|his|himself)\b/i.test(n.data) && !n.parentElement.closest(".chips,table,.worlds,.fam")) { const t = she(n.data); if (t !== n.data) n.data = t; } }
  }
  new MutationObserver(() => { if (app.className === "home") home(); else if (app.classList.contains("report")) words(); }).observe(app, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
  if (app.className === "home") home();
})();
