/* Super Quest: what all the parts share. The hero, coins, level, streak and settings, and how they are saved. Loads first. */
(function () {
  const KEY = "super-quest-hub-v1", SHARED = ["coins", "xp", "own", "hero", "streak", "set", "started"];
  const HUB = window.HUB = { mode: "", played: 0, broke: false, ctx: null, raw: {} };
  // The parts, in door order. g = the part's global name, packs = the voice packs needed before it starts.
  HUB.PARTS = [{ k: "r", name: "Reading", g: "RQ", packs: ["core", "words"], color: "#2a78d6" }, { k: "n", name: "Maths", g: "NQ", packs: ["core", "nums"], color: "#eb6834" }, { k: "w", name: "World", g: "WQ", packs: ["core"], color: "#1baf7a" }, { k: "v", name: "Videos", g: "VT", color: "#4a3aa7" }];
  HUB.game = k => window[HUB.PARTS.find(p => p.k === k).g];
  HUB.games = () => HUB.PARTS.filter(p => p.k !== "v" && window[p.g]);

  const fresh = () => ({ v: 1, rev: 0, synced: 0, updated: 0, started: false, hero: { base: "kai", hat: "", wpn: "", cape: "", pet: "" }, own: [], coins: 0, xp: 0, streak: { n: 0, last: "" }, bonus: "", vids: {}, vdays: {}, vlog: [], set: { goal: 20, music: true, sfx: true, voice: true, timer: true, brk: 30 } });
  const good = o => o && typeof o === "object" && o.v === 1 && o.set && o.hero, copy = o => JSON.parse(JSON.stringify(o));
  const fill = o => { const f = fresh(); for (const k in f) if (o[k] === undefined) o[k] = f[k]; o.set = Object.assign(f.set, o.set); o.hero = Object.assign(f.hero, o.hero); return o; };
  let H = HUB.H = fresh(), doc = null, saver = null, busy = false, again = false, seen = "";
  const adopt = o => { H = HUB.H = fill(copy(o)); seen = sig(); }, sig = () => { const { rev, synced, updated, ...x } = H; return JSON.stringify(x); };
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(H)); } catch (e) {} };

  // Each part keeps its own lesson record. Its coins, hero and so on are read from and written to the shared record.
  HUB.bind = (k, o) => {
    const r = HUB.raw[k] = { shared: !!o.hub, updated: o.updated }; SHARED.forEach(x => r[x] = o[x] === undefined ? undefined : copy(o[x]));
    SHARED.forEach(x => Object.defineProperty(o, x, { enumerable: true, configurable: true, get: () => H[x], set: v => { H[x] = v; } })); o.hub = 1; return o;
  };
  // First visit after playing the separate games: add their coins and levels together and keep everything bought.
  function derive() {
    const rs = Object.values(HUB.raw).filter(r => r.started); if (!rs.length) return false; const any = rs.some(r => r.shared), add = x => any ? Math.max(...rs.map(r => r[x] || 0)) : rs.reduce((a, r) => a + (r[x] || 0), 0);
    const top = [...rs].sort((a, b) => b.xp - a.xp)[0], st = [...rs].sort((a, b) => (b.streak?.last || "").localeCompare(a.streak?.last || "") || b.streak.n - a.streak.n)[0], h = fresh();
    Object.assign(h, { started: true, coins: add("coins"), xp: add("xp"), hero: top.hero, own: [...new Set(rs.flatMap(r => r.own || []))], streak: st.streak, set: { ...h.set, ...top.set, goal: 20 } }); adopt(h); return true;
  }
  function merge(a, b) {
    const [x, y] = a.updated >= b.updated ? [a, b] : [b, a], o = fill(copy(x)); o.own = [...new Set([...o.own, ...y.own])]; o.coins = Math.max(x.coins, y.coins); o.xp = Math.max(x.xp, y.xp); if ((y.streak.last || "") > (o.streak.last || "")) o.streak = copy(y.streak);
    if ((y.bonus || "") > o.bonus) o.bonus = y.bonus; for (const k in y.vids) o.vids[k] = Math.max(o.vids[k] || 0, y.vids[k]); for (const k in y.vdays) if (!o.vdays[k] || o.vdays[k].min < y.vdays[k].min) o.vdays[k] = copy(y.vdays[k]); if (y.vlog.length > o.vlog.length) o.vlog = copy(y.vlog); o.started = x.started || y.started; o.rev = Math.max(a.rev, b.rev); return o;
  }
  HUB.save = now => { const s = sig(); if (s === seen) { if (now && H.rev !== H.synced) { clearTimeout(saver); saver = setTimeout(push, 20); } return; } seen = s; H.rev++; H.updated = Date.now(); keep(); clearTimeout(saver); saver = setTimeout(push, now ? 50 : 4000); };
  async function push() {
    if (!doc) return; if (busy) { again = true; return; } busy = true; const rev = H.rev;
    try { const o = copy(H); o.synced = rev; await doc.set(o); H.synced = rev; keep(); } catch (e) { console.warn("save", e); clearTimeout(saver); saver = setTimeout(push, 20000); }
    busy = false; if (again) { again = false; push(); }
  }
  async function connect() {
    if (!window.homeServer?.use) return false; const [db, user] = await Promise.all([homeServer.use("db"), homeServer.use("user")]); if (!db || !user) return false; const id = await user.id(); if (!id) return false;
    const d = db.doc("data/users/" + id + "/hub"); let snap = null; for (let i = 0; i < 4; i++) { snap = await d.get(); if (snap.exists || !snap.metadata?.fromCache) break; snap = null; await new Promise(r => setTimeout(r, 2500)); } if (!snap) return false;
    const r = snap.exists ? snap.data() : null;
    if (good(r)) { if (!H.started || H.rev === H.synced) { if (!H.started || r.rev >= H.rev) adopt(r); } else if (r.rev !== H.synced) adopt(merge(H, r)); } else if (!H.started) derive();
    doc = d; if (H.started && (!r || r.rev !== H.rev)) { H.rev++; push(); } keep(); return true;
  }
  HUB.load = d => {
    let l = null; try { l = JSON.parse(localStorage.getItem(KEY)); } catch (e) {} if (good(l)) adopt(l); if (good(d?.h) && d.h.rev >= H.rev) adopt(d.h);
    HUB.games().forEach(p => window[p.g].boot(d?.[p.k]));
    // the shared record is read last, because a first visit builds it from the parts' own saves
    HUB.saved = Promise.all(HUB.games().map(p => window[p.g].saved)).then(ok => connect().then(x => x && ok.every(Boolean))).catch(e => { console.warn(e); return false; }); return HUB.saved;
  };
  // one sound output for the whole app, at the device's own rate. Clips are decoded at 24 kHz, which keeps memory low on phones.
  HUB.AC = () => { if (!HUB.ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; try { HUB.ctx = new AC({ latencyHint: "playback" }); } catch (e) { HUB.ctx = new AC(); } } return HUB.ctx; };
  HUB.decode = data => new Promise((ok, no) => { const O = window.OfflineAudioContext || window.webkitOfflineAudioContext; let c; try { c = new O(1, 1, 24000); } catch (e) { c = HUB.AC(); } c.decodeAudioData(data, ok, no); });
  Object.assign(HUB, { merge, derive, adopt, fresh });
})();
