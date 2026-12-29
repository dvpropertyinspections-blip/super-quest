/* The first screen of the copy on GitHub: put it on the home screen, then door.js asks who is playing. */
'use strict';
(() => {
  const KEY = 'super-quest-key', $ = s => document.querySelector(s), door = window.questDoor; let prompt = null;
  // an invitation opens the page for a new player, also when somebody is signed in here already
  try { if (localStorage.getItem(KEY) && !door.invite) return location.replace('./'); } catch (e) { }
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => { });
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), app = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const show = play => { $('main.door').hidden = !play; $('.install').hidden = play; if (play) door.start(); };
  if (door.invite) { $('#code').textContent = door.invite; $('.code').hidden = false; }
  // on Apple the app on the home screen has its own memory, so it goes there first and the PIN is typed inside it
  show(!ios || app); $('#later').onclick = () => show(true);
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; $('#add').hidden = false; }); $('#add').onclick = async () => { if (prompt) { prompt.prompt(); await prompt.userChoice; prompt = null; $('#add').hidden = true; } };
})();
