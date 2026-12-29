/* The first screen of the copy on GitHub. door.js does the rest: installing, the code, who is playing. */
'use strict';
(() => {
  const KEY = 'super-quest-key', door = window.questDoor, wish = location.hash === '#install';
  // an invitation opens its own first page, also when somebody of another family is signed in here already
  try { const mine = JSON.parse(localStorage.getItem('super-quest-family') || '""') || ''; if (!wish && localStorage.getItem(KEY) && (!door.invite || door.invite.toUpperCase() === mine)) return location.replace('./'); } catch (e) { }
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => { });
  // without a manifest an iPhone keeps this very address for the icon, with the code in it; if it does not, the code is typed once
  if (door.apple && !door.app && /[#&]code=/.test(location.hash)) document.querySelector('link[rel=manifest]')?.remove();
  // on an iPhone the app on the home screen has its own memory, so it goes there first and the PIN is typed inside it
  if (!door.app && (wish || door.apple)) door.install(); else door.start();
})();
