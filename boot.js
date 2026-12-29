/* Starts the copy of Super Quest that GitHub hosts. GitHub only has the game itself: the progress goes straight between this device and
   the family's own server. That server can be on the other side of the world, so nobody waits for it: the game opens with what this
   device remembers, and one single question in the background brings everything that changed. */
'use strict';
(() => {
  const SERVER = 'https://dvfacility.tail6db2a3.ts.net:8443/quest', FILES = ["server.js", "js/family.js", "js/hub.js", "js/r/content.js", "js/r/art.js", "js/r/audio.js", "js/r/state.js", "js/r/games.js", "js/r/main.js", "js/r/parent.js", "js/n/draw.js", "js/n/cols.js", "js/n/skills.js", "js/n/content.js", "js/n/art.js", "js/heroes.js", "js/n/audio.js", "js/n/state.js", "js/n/games.js", "js/n/main.js", "js/n/parent.js", "js/w/content.js", "js/w/art.js", "js/w/audio.js", "js/w/state.js", "js/w/games.js", "js/w/main.js", "js/w/parent.js", "js/videos.js", "js/home.js", "js/players.js"], KEY = 'super-quest-key', START = 'super-quest-start', NEXT = 'super-quest-next', plain = window.fetch.bind(window), box = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }, del(k) { try { localStorage.removeItem(k); } catch (e) { } } }, read = t => { try { return JSON.parse(t); } catch (e) { return null; } };
  const key = box.get(KEY); if (!key) return location.replace('start.html'); let started = false, pack = null, until = 0;
  window.QUEST_HOSTED = true;
  const real = (u, o) => plain(SERVER + u, { ...o, mode: 'cors', credentials: 'omit', cache: 'no-store', headers: { ...o.headers, 'X-Home-App': '1', Authorization: 'Bearer ' + key } }), answer = x => new Response(JSON.stringify(x), { headers: { 'Content-Type': 'application/json' } });
  // the first questions of the game are answered from the one that is already on its way
  window.fetch = async (u, o = {}) => {
    if (typeof u !== 'string' || !u.startsWith('/_api/')) return plain(u, o);
    if (pack && (!o.method || o.method === 'GET') && (u === '/_api/me' || u.startsWith('/_api/col?'))) { const j = await pack; if (j && Date.now() < until) return answer(u === '/_api/me' ? j.me : j.col); }
    return real(u, o);
  };
  window.questSignedOut = window.booksSignedOut = () => { box.del(KEY); location.replace('start.html'); };
  window.questBye = async x => { const c = new AbortController(), t = setTimeout(() => c.abort(), 6000); try { return (await plain(SERVER + '/_api/quest/bye', { method: 'POST', mode: 'cors', credentials: 'omit', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ key, ...x }), signal: c.signal })).ok; } catch (e) { return false; } finally { clearTimeout(t); } };
  if ('serviceWorker' in navigator) { const had = !!navigator.serviceWorker.controller; navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !started) location.reload(); }); navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => { }); }
  // ask the browser not to throw the sign-in and the progress away when it cleans up
  try { navigator.storage.persist().catch(() => { }); } catch (e) { }

  async function ask() {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 20000);
    try { const r = await plain(SERVER + '/_api/quest/start', { method: 'POST', mode: 'cors', credentials: 'omit', cache: 'no-store', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ key }), signal: c.signal }); if (r.status === 401) { window.questSignedOut(); return await new Promise(() => { }); } if (!r.ok) return null; const j = await r.json(); until = Date.now() + 20000; return j; } catch (e) { return null; } finally { clearTimeout(t); }
  }
  // the first page of this device then opens with this family, also after signing out
  const learn = q => { const me = { id: q.me.id, name: q.me.name, kind: q.me.kind, base: q.me.base, home: q.me.home }, p = { name: me.name, base: me.base, n: q.pin, code: q.family.code }; box.set('super-quest-me', JSON.stringify(me)); box.set('super-quest-family', JSON.stringify(p.code)); box.set('super-quest-known', JSON.stringify([p, ...(read(box.get('super-quest-known')) || []).filter(x => x && x.code && !(x.name === p.name && x.code === p.code))].slice(0, 16))); return me; };
  const go = (me, epoch) => { window.QUEST_ME = me; window.QUEST_EPOCH = epoch; started = true; for (const f of FILES) { const s = document.createElement('script'); s.src = f; s.async = false; document.body.append(s); } };

  (async () => {
    // straight from the first page: signing in brought everything along
    let first = null; try { first = read(sessionStorage.getItem(START)); sessionStorage.removeItem(START); } catch (e) { }
    if (first && first.pack && Date.now() - first.at < 60000) { pack = Promise.resolve(first.pack); until = Date.now() + 20000; return go(learn(first.pack.quest), first.pack.quest.epoch); }
    // played here before: open at once, and look in the background whether something changed somewhere else
    const me = read(box.get('super-quest-me')), at = me && me.id && (box.get('super-quest-who') || 'owner') !== me.id ? '@' + me.id : '';
    if (me && me.id && box.get('super-quest-hub-v1' + at)) {
      const next = box.get(NEXT) || undefined, mark = next || box.get('super-quest-epoch' + at) || '0'; box.del(NEXT); pack = ask(); go(me, next);
      const j = await pack; if (!j) return; learn(j.quest); if (j.quest.epoch === mark) return;
      box.set(NEXT, j.quest.epoch); try { Storage.prototype.setItem = () => { }; } catch (e) { } addEventListener('beforeunload', e => e.stopImmediatePropagation(), true); return location.reload(); // started over on another device
    }
    // new on this device: the game waits for the progress, so nobody starts again from nothing
    const say = document.createElement('p'); say.className = 'boot-say'; say.setAttribute('role', 'status'); setTimeout(() => { if (!started) document.getElementById('app').append(say); }, 600); say.textContent = 'Getting your game…';
    for (let j; ;) { pack = null; j = await ask(); if (j) { pack = Promise.resolve(j); return go(learn(j.quest), j.quest.epoch); } say.textContent = 'The game needs the internet the first time. Trying again…'; await new Promise(r => setTimeout(r, 2500)); }
  })();
})();
