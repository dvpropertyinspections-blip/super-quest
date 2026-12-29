/* The first screen of the copy on GitHub: put it on the home screen, then type the family PIN. */
'use strict';
(() => {
  const SERVER = 'https://dvfacility.tail6db2a3.ts.net:8443/quest', KEY = 'super-quest-key', $ = s => document.querySelector(s), say = $('#say'), box = $('.dots'), keys = [...document.querySelectorAll('.pad button')]; let s = '', busy = false, prompt = null;
  try { if (localStorage.getItem(KEY)) return location.replace('./'); } catch (e) { }
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => { });
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), app = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const show = pin => { $('.pinpad').hidden = !pin; $('.install').hidden = pin; };
  // on Apple the app on the home screen has its own memory, so it goes there first and the PIN is typed inside it
  if (ios && !app) show(false); $('#later').onclick = () => show(true);
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; $('#add').hidden = false; }); $('#add').onclick = async () => { if (prompt) { prompt.prompt(); await prompt.userChoice; prompt = null; $('#add').hidden = true; } };
  const draw = () => box.replaceChildren(...Array.from({ length: Math.max(4, s.length) }, (_, i) => { const d = document.createElement('i'); if (i < s.length) d.className = 'on'; return d; })), tell = (t, no) => { say.textContent = t; say.className = no ? 'no' : ''; };
  async function send() {
    if (s.length < 4) return tell('The PIN has 4 to 6 numbers', true);
    busy = true; keys.forEach(k => k.disabled = true); tell('One moment…'); let r, j = {};
    try { r = await fetch(SERVER + '/_api/login', { method: 'POST', mode: 'cors', credentials: 'omit', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pin: s }) }); j = await r.json(); } catch (e) { }
    if (r && r.ok && j.token) { try { localStorage.setItem(KEY, j.token); } catch (e) { return tell('This browser does not let the game remember anything. Please turn off private browsing.', true); } tell('Welcome back, hero!'); return location.replace('./'); }
    tell(j.message || 'The game cannot reach your server. Please check the internet and try again.', true); box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake'); s = ''; draw(); busy = false; keys.forEach(k => k.disabled = false);
  }
  function press(k) { if (busy) return; if (k === 'go') return send(); if (k === 'del') s = s.slice(0, -1); else if (s.length < 6) s += k; if (say.className) tell('Type your secret PIN'); draw(); }
  keys.forEach(k => k.addEventListener('click', () => press(k.dataset.k))); draw();
  addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey || $('.pinpad').hidden) return; if (/^[0-9]$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') { e.preventDefault(); press('del'); } else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') press('go'); });
})();
