/* Progress, saving, and the rules that adapt lessons to the player. */
(function () {
  const KEY = "super-quest-reading-v1";
  const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const ago = (s, t = day()) => Math.round((new Date(t + "T12:00") - new Date(s + "T12:00")) / 864e5);
  const fresh = () => ({ v: 1, rev: 0, synced: 0, updated: 0, started: false, placed: false, hero: { base: "kai", hat: "", wpn: "", cape: "", pet: "" }, own: [], coins: 0, xp: 0, open: 0, last: 0, m: {}, boss: {}, items: {}, diff: 2, days: {}, log: [], conf: [], skr: {}, sk: {}, mon: [], tales: {}, daily: {}, streak: { n: 0, last: "" }, voice: { n: 0, ok: 0 }, set: { goal: 10, music: true, sfx: true, voice: true, auto: true, brk: 30 } });
  let S = RQ.S = HUB.bind("r", fresh()), saver = null, doc = null, busy = false, again = false, status = "device";
  const good = o => o && typeof o === "object" && o.v === 1 && o.items && o.set;
  const fill = o => { const f = fresh(); for (const k in f) if (o[k] === undefined) o[k] = f[k]; o.set = Object.assign(f.set, o.set); o.hero = Object.assign(f.hero, o.hero); return o; };
  const seen = o => Object.values(o.items).reduce((a, i) => a + i[0], 0);
  function adopt(o) { S = RQ.S = HUB.bind("r", fill(JSON.parse(JSON.stringify(o)))); }
  function readLocal() { try { const o = JSON.parse(localStorage.getItem(KEY)); if (good(o)) adopt(o); } catch (e) {} }
  // Two devices were both used: keep the longer history and add anything only the other one has.
  function merge(a, b) {
    const [x, y] = seen(a) >= seen(b) ? [a, b] : [b, a], o = fill(JSON.parse(JSON.stringify(x)));
    for (const k in y.m) if (!o.m[k]) o.m[k] = y.m[k]; else o.m[k].stars = Math.max(o.m[k].stars, y.m[k].stars);
    for (const k in y.boss) o.boss[k] = Math.max(o.boss[k] || 0, y.boss[k]); for (const k in y.items) if (!o.items[k] || o.items[k][0] < y.items[k][0]) o.items[k] = y.items[k];
    for (const k in y.days) if (!o.days[k] || o.days[k].min < y.days[k].min) o.days[k] = y.days[k]; for (const k in y.tales) o.tales[k] = 1;
    o.own = [...new Set([...o.own, ...y.own])]; o.mon = [...new Set([...o.mon, ...y.mon])]; o.open = Math.max(o.open, y.open); o.xp = Math.max(o.xp, y.xp); o.coins = Math.max(o.coins, y.coins); o.placed = o.placed || y.placed; o.started = o.started || y.started; o.rev = Math.max(a.rev, b.rev); return o;
  }
  function save(now) { HUB.save(now);
    S.rev++; S.updated = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
    clearTimeout(saver); saver = setTimeout(push, now ? 50 : 4000);
  }
  async function push() {
    if (!doc) return; if (busy) { again = true; return; } busy = true; const rev = S.rev;
    try { const o = JSON.parse(JSON.stringify(S)); o.synced = rev; await doc.set(o); S.synced = rev; status = "account"; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} } catch (e) { status = "retry"; console.warn("save", e); clearTimeout(saver); saver = setTimeout(push, 20000); }
    busy = false; if (again) { again = false; push(); }
  }
  // Connect to the private save in the viewer's own account. The game still runs if this never answers.
  async function connect() {
    if (!window.homeServer?.use) return false;
    const [db, user] = await Promise.all([homeServer.use("db"), homeServer.use("user")]); if (!db || !user) return false;
    const id = await user.id(); if (!id) return false; const d = db.doc("data/users/" + id + "/reading");
    let snap = null; for (let i = 0; i < 4; i++) { snap = await d.get(); if (snap.exists || !snap.metadata?.fromCache) break; snap = null; await new Promise(r => setTimeout(r, 2500)); }
    if (!snap) return false;
    const r = snap.exists ? snap.data() : null;
    if (good(r)) { if (!S.started || S.rev === S.synced || !S.rev) { if (!S.started || r.rev >= S.rev) adopt(r); } else if (r.rev !== S.synced) adopt(merge(S, r)); }
    doc = d; status = "account"; if (S.started && (!r || r.rev !== S.rev)) { S.rev++; push(); }
    return true;
  }

  // ----- learning record -----
  const today = () => S.days[day()] || (S.days[day()] = { min: 0, q: 0, c: 0, mis: 0, st: 0 });
  // key examples: "w:ship" a word, "g:sh" a sound. ok = right on the first try.
  function note(skill, key, ok, got) {
    const t = today(); t.q++; if (ok) t.c++;
    if (key) { const i = S.items[key] || (S.items[key] = [0, 0, 0, ""]); i[0]++; if (ok) { i[1]++; i[2] = Math.min(5, i[2] + (i[3] === day() && i[2] >= 3 ? 0 : 1)); } else { i[2] = Math.max(0, i[2] - 2); if (got) { S.conf.push([key, got]); S.conf = S.conf.slice(-60); } } i[3] = day(); }
    const s = S.sk[skill] || (S.sk[skill] = [0, 0]); s[0]++; if (ok) s[1]++; S.skr[skill] = ((S.skr[skill] || "") + (ok ? 1 : 0)).slice(-30);
    S.diff = Math.min(5, Math.max(1, S.diff + (ok ? .1 : -.3)));
  }
  const strength = k => S.items[k]?.[2] || 0, GAP = [0, 1, 2, 4, 8, 16];
  const due = k => { const i = S.items[k]; return i && ago(i[3]) >= GAP[i[2]]; };
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };
  // words for one game: mostly from this mission, plus older words that are due for another look
  function pick(m, n, filter = () => true) {
    const mine = shuffle(m.words.filter(filter)).sort((a, b) => strength("w:" + a.w) - strength("w:" + b.w) + (Math.random() - .5) * 2);
    const ids = new Set(m.words.map(o => o.w)), old = m.training ? [] : shuffle(Object.keys(S.items).filter(k => k[0] === "w" && due(k)).map(k => RQ.C.WORDS[k.slice(2)]).filter(o => o && !ids.has(o.w) && o.wi <= m.wi && filter(o))).sort((a, b) => strength("w:" + a.w) - strength("w:" + b.w));
    const nOld = Math.min(old.length, Math.round(n * .3)), out = mine.slice(0, n - nOld).concat(old.slice(0, nOld)); let i = 0; while (out.length < n && mine.length) out.push(mine[i++ % mine.length]);
    return shuffle(out).slice(0, n);
  }
  const weak = () => Object.keys(S.items).filter(k => k[0] === "w" && RQ.C.WORDS[k.slice(2)]).sort((a, b) => (due(b) - due(a)) || strength(a) - strength(b)).map(k => k.slice(2));

  // ----- unlocking -----
  const allOpen = w => w < S.open;
  // Grades 2 to 6 can be picked at any time: the first world of each grade is always open.
  const wOpen = w => w <= S.open || RQ.C.GRADES.some((g, i) => i && g[1] === w) || !!S.boss["w" + w];
  const mOpen = (w, i) => wOpen(w) && (i === 0 || allOpen(w) || S.boss["w" + (w + 1)] || (i < 5 ? passed(w, i - 1) : bossOpen(w)));
  const passed = (w, i) => { const r = S.m[`w${w + 1}m${i + 1}`]; return !!r && (r.stars >= 2 || r.plays >= 2); };
  // Playing easily? Two perfect missions in a world open its boss early.
  const bossOpen = w => [0, 1, 2, 3, 4].every(i => passed(w, i)) || [0, 1, 2, 3, 4].filter(i => (S.m[`w${w + 1}m${i + 1}`]?.first || 0) >= .95).length >= 2;
  const nextMission = w => { for (let i = 0; i < 5; i++) if (!passed(w, i)) return bossOpen(w) && !S.boss["w" + (w + 1)] ? 5 : i; return 5; };
  const level = (xp = S.xp) => { let l = 1, need = 100; while (xp >= need) { xp -= need; l++; need = Math.round(need * 1.18); } return { l, at: xp, need }; };
  function touchStreak() { const t = day(); if (S.streak.last === t) return; const gap = S.streak.last ? ago(S.streak.last) : 99; S.streak.n = gap <= 2 ? S.streak.n + 1 : 1; S.streak.last = t; } // one missed day is forgiven
  const daily = () => { if (S.daily.d !== day()) S.daily = { d: day(), mis: 0, right: 0, story: 0, got: false }; return S.daily; };
  RQ.St = { day, ago, readLocal, connect, save, note, strength, due, shuffle, pick, weak, wOpen, mOpen, bossOpen, passed, nextMission, level, touchStreak, daily, today, fresh, adopt, merge, get status() { return status; }, reset() { const r = S.rev; S = RQ.S = HUB.bind("r", fresh()); S.rev = r; save(true); } };
})();
