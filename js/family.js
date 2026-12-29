/* Super Quest on the home server: starting over with a way back, the family PIN, and one progress for all devices.
   Loads before the game. Every reset has a number (window.QUEST_EPOCH, from the server). */
(() => {
  const SAVES = ['super-quest-hub-v1', 'super-quest-reading-v1', 'super-quest-maths-v1', 'super-quest-world-v1'], MARK = 'super-quest-epoch', epoch = window.QUEST_EPOCH;
  // started over somewhere else: this device's own copy belongs to the old progress
  try { if (epoch !== undefined && (localStorage.getItem(MARK) || '0') !== epoch) SAVES.forEach(k => localStorage.removeItem(k)); if (epoch !== undefined) localStorage.setItem(MARK, epoch); } catch (e) { }
  const plain = window.fetch.bind(window); let going = false;
  const again = () => { if (going) return; going = true; addEventListener('beforeunload', e => e.stopImmediatePropagation(), true); location.reload(); };
  window.fetch = async (u, o = {}) => {
    if (!String(u).startsWith('/_api/doc')) return plain(u, o);
    if (going) return new Promise(() => { });
    const r = await plain(u, { ...o, headers: { ...o.headers, 'X-Quest-Epoch': epoch || '0' } });
    if (r.status === 409) { const j = await r.clone().json().catch(() => ({})); if (j.code === 'reset') { again(); return new Promise(() => { }); } }
    return r;
  };

  const out = () => window.questSignedOut ? window.questSignedOut() : location.replace('/login');
  const ask = async (path, body) => { const r = await plain(path, body ? { method: 'POST', headers: { 'X-Home-App': '1', 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : { cache: 'no-store' }), j = await r.json().catch(() => ({})); if (r.status === 401) out(); if (!r.ok) throw new Error(j.message || 'The server could not be reached. Please try again.'); return j; };
  const el = (t, c, ...k) => { const e = document.createElement(t); if (c) e.className = c; e.append(...k); return e; }, btn = (t, c, f) => { const b = el('button', c, t); b.type = 'button'; b.onclick = f; return b; };
  const when = t => new Date(t).toLocaleString('en-CA', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' });

  // a small window that asks for the PIN before anything happens
  function sure(title, lines, label, act) {
    const back = document.activeElement, no = btn('Cancel', 'btn soft', close), yes = btn(label, 'btn fam-red'), pin = el('input'), say = el('p', 'fam-say'); yes.type = 'submit';
    pin.type = 'password'; pin.inputMode = 'numeric'; pin.maxLength = 6; pin.autocomplete = 'off'; pin.id = 'fam-pin'; say.setAttribute('role', 'alert'); const l = el('label', '', 'Family PIN'); l.htmlFor = 'fam-pin';
    const f = el('form', 'fam-box', el('h3', '', title), ...lines.map(t => el('p', '', t)), l, pin, say, el('div', 'fam-row', no, yes)), w = el('div', 'fam-back', f); f.setAttribute('role', 'dialog'); f.setAttribute('aria-modal', 'true'); f.setAttribute('aria-label', title);
    function close() { w.remove(); back?.focus?.(); } w.onclick = e => { if (e.target === w) close(); }; w.onkeydown = e => { if (e.key === 'Escape') close(); };
    f.onsubmit = async e => { e.preventDefault(); if (yes.disabled) return; if (!pin.value) { say.textContent = 'Please type the family PIN.'; return pin.focus(); } yes.disabled = true; say.textContent = 'One moment…'; try { await act(pin.value); say.textContent = 'Done.'; again(); } catch (x) { yes.disabled = false; pin.value = ''; say.textContent = x.message; pin.focus(); } };
    document.body.append(w); pin.focus();
  }
  const over = () => sure('Reset all progress?', ['This starts the whole game again: coins, stars, levels, the hero, everything bought, and the reports for Reading, Maths, World and Videos. It happens on every device.', 'A copy is kept on your server for 60 days, so you can bring it back here.'], 'Reset everything', pin => ask('/_api/quest/reset', { pin }));
  const undo = c => sure('Bring back this progress?', [`The progress from ${when(c.at)} with ${c.coins} coins comes back on every device.`, 'What was played since then is kept as a copy too.'], 'Bring it back', pin => ask('/_api/quest/restore', { pin, n: c.n }));

  function section() {
    const list = el('div', 'fam-copies'), s = el('section', 'wide fam', el('h3', '', 'Start over'), el('p', 'small', 'Reset the whole game in every subject, for example for another child. You will be asked for the family PIN first.'), btn('Reset all progress', 'btn fam-red', over), list,
      el('h3', 'fam-h', 'Family PIN'), el('div', 'fam-row', ...(window.QUEST_HOSTED ? [] : [btn('Change the PIN', 'btn soft', () => { location.href = '/login?change'; })]), btn('Sign out on this device', 'btn soft', async () => { await plain('/_api/logout', { method: 'POST', headers: { 'X-Home-App': '1' } }).catch(() => { }); out(); })), ...(window.QUEST_HOSTED ? [el('p', 'small', 'You can change the PIN at home, on the server: https://192.168.1.145:8452/login?change')] : []));
    ask('/_api/quest').then(q => { if (q.copies.length) list.append(el('p', 'small', 'Earlier progress, kept for 60 days:'), ...q.copies.map(c => el('div', 'fam-copy', el('span', '', `${when(c.at)}, ${c.coins} coins`), btn('Bring back', 'btn soft', () => undo(c))))); }).catch(() => { });
    return s;
  }
  // in the bar at the top of the Grown-ups page: starting over, and the way back after a reset
  function bar(h) {
    const box = el('div', 'fam-bar', btn('Start over', 'btn fam-red', over)); h.append(box);
    ask('/_api/quest').then(q => { if (q.copies.length) box.prepend(btn('Undo reset', 'btn soft', () => undo(q.copies[0]))); }).catch(() => { });
  }
  // the report is drawn again after some settings: put both back each time
  new MutationObserver(() => { const m = document.querySelector('.hubrep main'), h = document.querySelector('.hubrep header .hud'); if (h && !h.querySelector('.fam-bar')) bar(h); if (m && !m.querySelector('.fam')) m.append(section()); }).observe(document.documentElement, { childList: true, subtree: true });
  document.head.append(el('style', '', `.fam .btn{min-height:46px}.fam-h{margin-top:28px}.fam-row{display:flex;flex-wrap:wrap;gap:12px}.btn.fam-red{background:#c5281c;color:#fff;box-shadow:inset 0 -5px 0 #8d160d}.fam-bar{margin-left:auto;display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px}.fam-bar .btn{min-height:44px;font-size:18px;padding:4px 16px 8px}.fam-bar .btn.soft{color:#241a38}@media(max-width:480px){.fam-bar .btn{font-size:16px;padding:4px 12px 8px}}.fam-copies:not(:empty){margin-top:18px}.fam-copy{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;border-top:1px solid #0002;padding:10px 0;max-width:560px}
.fam-back{position:fixed;inset:0;z-index:999;background:#0a0720cc;display:grid;place-items:center;padding:16px;overflow:auto}.fam-box{background:#fff8e6;color:#241a38;border:5px solid #120b20;border-radius:26px;padding:22px;width:min(460px,100%);font:18px/1.45 Andika,"Trebuchet MS",sans-serif}.fam-box h3{margin:0 0 8px;font:400 27px/1.15 "Lilita One","Trebuchet MS",sans-serif}.fam-box p{margin:0 0 12px}.fam-box label{display:block;font-weight:700;margin-bottom:4px}
.fam-box input{width:100%;font:inherit;font-size:24px;letter-spacing:.3em;padding:10px 14px;border:3px solid #241a38;border-radius:14px;background:#fff;color:#241a38}.fam-box input:focus-visible{outline:4px solid #2f7de1;outline-offset:2px}.fam-say{min-height:1.45em;margin:8px 0!important;color:#8d160d;font-weight:700}.fam-box .fam-row{justify-content:flex-end}`));
})();
