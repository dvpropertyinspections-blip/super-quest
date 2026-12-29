/* Starts the copy of Super Quest that GitHub hosts. GitHub only has the game itself: the progress goes straight
   between this device and the family's own server. */
'use strict';
(() => {
  const SERVER = 'https://dvfacility.tail6db2a3.ts.net:8443/quest', FILES = ["server.js", "js/family.js", "js/hub.js", "js/r/content.js", "js/r/art.js", "js/r/audio.js", "js/r/state.js", "js/r/games.js", "js/r/main.js", "js/r/parent.js", "js/n/draw.js", "js/n/cols.js", "js/n/skills.js", "js/n/content.js", "js/n/art.js", "js/heroes.js", "js/n/audio.js", "js/n/state.js", "js/n/games.js", "js/n/main.js", "js/n/parent.js", "js/w/content.js", "js/w/art.js", "js/w/audio.js", "js/w/state.js", "js/w/games.js", "js/w/main.js", "js/w/parent.js", "js/videos.js", "js/home.js", "js/players.js"], KEY = 'super-quest-key', plain = window.fetch.bind(window); let key = null, started = false;
  try { key = localStorage.getItem(KEY); } catch (e) { }
  if (!key) return location.replace('start.html');
  window.QUEST_HOSTED = true;
  window.fetch = (u, o = {}) => typeof u !== 'string' || !u.startsWith('/_api/') ? plain(u, o) : plain(SERVER + u, { ...o, mode: 'cors', credentials: 'omit', cache: 'no-store', headers: { ...o.headers, 'X-Home-App': '1', Authorization: 'Bearer ' + key } });
  window.questSignedOut = window.booksSignedOut = () => { try { localStorage.removeItem(KEY); } catch (e) { } location.replace('start.html'); };
  if ('serviceWorker' in navigator) { const had = !!navigator.serviceWorker.controller; navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !started) location.reload(); }); navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => { }); }
  (async () => {
    let epoch; try { const c = new AbortController(), t = setTimeout(() => c.abort(), 6000), r = await window.fetch('/_api/quest', { signal: c.signal }); clearTimeout(t); if (r.status === 401) return window.questSignedOut(); if (r.ok) { const j = await r.json(); epoch = j.epoch; const me = window.QUEST_ME = { id: j.me.id, name: j.me.name, kind: j.me.kind, base: j.me.base, home: j.me.home };
      // the first page of this device then opens with this family, also after signing out
      try { const put = (k, v) => localStorage.setItem(k, JSON.stringify(v)), p = { name: me.name, base: me.base, n: j.pin, code: j.family.code }; put('super-quest-me', me); put('super-quest-family', p.code); put('super-quest-known', [p, ...(JSON.parse(localStorage.getItem('super-quest-known')) || []).filter(x => x && x.code && !(x.name === p.name && x.code === p.code))].slice(0, 16)); } catch (e) { } } } catch (e) { }
    // without a connection the game goes on with what this device remembers, and saves later
    window.QUEST_EPOCH = epoch; // family.js knows what to do without one
    started = true; for (const f of FILES) { const s = document.createElement('script'); s.src = f; s.async = false; document.body.append(s); }
  })();
})();
