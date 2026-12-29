/* Super Quest on the home server: every player has their own progress, also on a shared tablet; starting over with a way back; the PIN.
   Loads before the game. window.QUEST_ME says who is playing. Every reset has a number (window.QUEST_EPOCH). Both come from the server. */
(() => {
  const SAVES = ['super-quest-hub-v1', 'super-quest-reading-v1', 'super-quest-maths-v1', 'super-quest-world-v1'], MARK = 'super-quest-epoch', WHO = 'super-quest-who', box = window.localStorage; let me = window.QUEST_ME;
  try { me = me || JSON.parse(box.getItem('super-quest-me')); } catch (e) { } if (!me || !me.id) me = { id: 'owner', name: '', kind: 'boy', base: 'kai', home: true }; window.QUEST_ME = me;
  // another player was here last: put that progress away under their own name first, then take out this player's
  try {
    const was = box.getItem(WHO) || 'owner', all = [...SAVES, MARK];
    if (was !== me.id) { for (const k of all) { const v = box.getItem(k); if (v === null) box.removeItem(k + '@' + was); else box.setItem(k + '@' + was, v); } for (const k of all) { const v = box.getItem(k + '@' + me.id); if (v === null) box.removeItem(k); else box.setItem(k, v); box.removeItem(k + '@' + me.id); } }
    box.setItem(WHO, me.id);
  } catch (e) { }
  // started over somewhere else: this device's own copy belongs to the old progress. Without a connection nothing is thrown away.
  let epoch = window.QUEST_EPOCH;
  try { if (epoch === undefined) epoch = box.getItem(MARK) || '0'; else if ((box.getItem(MARK) || '0') !== epoch) SAVES.forEach(k => box.removeItem(k)); box.setItem(MARK, epoch); } catch (e) { }
  const plain = window.fetch.bind(window); let going = false;
  const again = () => { if (going) return; going = true; try { Storage.prototype.setItem = () => { }; } catch (e) { } addEventListener('beforeunload', e => e.stopImmediatePropagation(), true); location.reload(); };
  addEventListener('storage', e => { if (e.key === WHO && e.newValue && e.newValue !== me.id) again(); }); // another tab changed the player
  window.fetch = async (u, o = {}) => {
    if (!/^\/_api\/(doc|col)\b/.test(String(u))) return plain(u, o);
    if (going) return new Promise(() => { });
    const r = await plain(u, { ...o, headers: { ...o.headers, 'X-Quest-Epoch': epoch || '0' } });
    if (r.status === 409 || r.status === 403) { const j = await r.clone().json().catch(() => ({})); if (j.code === 'reset' || j.code === 'other_player') { again(); return new Promise(() => { }); } }
    return r;
  };

  const out = () => window.questSignedOut ? window.questSignedOut() : location.replace('/login');
  const ask = async (path, body) => { const r = await plain(path, body ? { method: 'POST', headers: { 'X-Home-App': '1', 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : { cache: 'no-store' }), j = await r.json().catch(() => ({})); if (r.status === 401) out(); if (!r.ok) throw new Error(j.message || 'The server could not be reached. Please try again.'); return j; };
  const el = (t, c, ...k) => { const e = document.createElement(t); if (c) e.className = c; e.append(...k.filter(x => x != null)); return e; }, btn = (t, c, f) => { const b = el('button', c, t); b.type = 'button'; b.onclick = f; return b; };
  const when = t => new Date(t).toLocaleString('en-CA', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' }), mine = () => (me.name || 'The player') + "'s PIN";

  // saves that still wait for their few seconds go out now
  const G = () => HUB.games().map(p => window[p.g]), st = g => g.S_ || g.S, open = () => HUB.H.rev !== HUB.H.synced || G().some(g => st(g).started && st(g).rev !== st(g).synced), flush = () => { HUB.save(true); G().forEach(g => { if (st(g).started && st(g).rev !== st(g).synced) g.St.save(true); }); };
  document.addEventListener('visibilitychange', () => { try { if (document.hidden && !going && open()) flush(); } catch (e) { } });
  // everything that was just played goes to the server first; if that is not possible it stays on this device, under this player
  async function leave() {
    if (going) return; const w = el('div', 'fam-back', el('p', 'fam-wait', 'One moment…')); document.body.append(w);
    try {
      flush();
      if (window.questBye) { // everything that is not on the server yet and signing out, in one trip
        going = true; const docs = {}, late = SAVES.map(k => [k, JSON.parse(box.getItem(k))]).filter(([, o]) => o && o.started && o.rev !== o.synced); for (const [k, o] of late) { o.synced = o.rev; docs[k.split('-')[2]] = o; }
        if (await window.questBye({ epoch: epoch || '0', docs })) for (const [k, o] of late) box.setItem(k, JSON.stringify(o));
      } else for (let i = 0; i < 80 && open(); i++) await new Promise(r => setTimeout(r, 50));
    } catch (e) { }
    if (!window.questBye) await plain('/_api/logout', { method: 'POST', headers: { 'X-Home-App': '1' } }).catch(() => { }); going = true; try { Storage.prototype.setItem = () => { }; } catch (e) { } addEventListener('beforeunload', e => e.stopImmediatePropagation(), true); out();
  }

  // a small window that asks for the PIN before anything happens
  function sure(title, lines, label, act, more, whose) {
    const back = document.activeElement, no = btn('Cancel', 'btn soft', close), yes = btn(label, 'btn fam-red'), say = el('p', 'fam-say'); yes.type = 'submit'; say.setAttribute('role', 'alert');
    const pinBox = (id, t) => { const p = el('input'), l = el('label', '', t); p.type = 'password'; p.inputMode = 'numeric'; p.maxLength = 6; p.autocomplete = 'off'; p.id = l.htmlFor = id; return [l, p]; }, a = pinBox('fam-pin', mine()), b = more ? pinBox('fam-new', more) : [], pin = a[1];
    const f = el('form', 'fam-box', el('h3', '', title), ...lines.map(t => el('p', '', t)), ...a, ...b, say, el('div', 'fam-row', no, yes)), w = el('div', 'fam-back', f); f.setAttribute('role', 'dialog'); f.setAttribute('aria-modal', 'true'); f.setAttribute('aria-label', title);
    function close() { w.remove(); back?.focus?.(); } w.onclick = e => { if (e.target === w) close(); }; w.onkeydown = e => { if (e.key === 'Escape') close(); };
    f.onsubmit = async e => { e.preventDefault(); if (yes.disabled) return; if (!pin.value) { say.textContent = 'Please type the PIN.'; return pin.focus(); } yes.disabled = true; say.textContent = 'One moment…'; try { if (await act(pin.value, b[1]?.value) === 'stay') { close(); return; } say.textContent = 'Done.'; again(); } catch (x) { yes.disabled = false; pin.value = ''; say.textContent = x.message; pin.focus(); } };
    document.body.append(w); pin.focus();
  }
  const over = () => sure('Reset all progress?', [`This starts the whole game again for ${me.name || 'this player'}: coins, stars, levels, the hero, everything bought, and the reports for Reading, Maths, World and Videos. It happens on every device. Other players are not affected.`, 'A copy is kept for 60 days, so you can bring it back here.'], 'Reset everything', pin => ask('/_api/quest/reset', { pin }));
  const undo = c => sure('Bring back this progress?', [`The progress from ${when(c.at)} with ${c.coins} coins comes back on every device.`, 'What was played since then is kept as a copy too.'], 'Bring it back', pin => ask('/_api/quest/restore', { pin, n: c.n }));
  const newPin = () => sure('Change the PIN', ['4 to 6 numbers. Other devices ask for the new PIN once.'], 'Save the PIN', (old, pin) => ask('/_api/quest/pin', { old, pin }).then(() => { window.questToast?.('The new PIN is saved.'); return 'stay'; }), 'New PIN');
  const copy = async (b, t) => { try { await navigator.clipboard.writeText(t); b.textContent = 'Copied'; } catch (e) { b.parentNode.after(el('p', 'small fam-text', t)); } };
  // the phone's own way of sending something (messages, WhatsApp, e-mail), or copying it
  const post = f => { const c = btn('Copy the invitation', 'btn soft', () => copy(c, f.text)); return el('div', 'fam-row', navigator.share ? btn('Send it', 'btn fam-go', () => navigator.share({ title: 'Super Quest', text: f.text }).catch(() => { })) : null, c); };
  // only the owner of the server: every invitation is a separate Super Quest for somebody else's family
  function sendTo() {
    const i = el('input', 'fam-in'), out = el('div'), say = el('p', 'small'), go = el('button', 'btn fam-go', 'Make an invitation'); go.type = 'submit'; Object.assign(i, { type: 'text', maxLength: 40, placeholder: 'For example: Sam', autocomplete: 'off' }); i.setAttribute('aria-label', 'Who is it for?'); say.setAttribute('role', 'status');
    const f = el('form', 'fam-send', el('label', '', 'Who is it for?', i), go); f.onsubmit = async e => { e.preventDefault(); if (go.disabled) return; go.disabled = true; say.textContent = ''; try { const r = await ask('/_api/quest/send', { label: i.value }); i.value = ''; out.replaceChildren(el('p', '', `Ready for ${r.label}. This code is only for them:`), el('p', 'fam-code', r.code), post(r)); } catch (x) { say.textContent = x.message; } go.disabled = false; };
    return el('div', '', el('h3', 'fam-h', 'Send Super Quest to someone'), el('p', 'small', 'They get their own Super Quest with their own children. They cannot see your family, and your children cannot see theirs.'), f, say, out);
  }
  // the first player of a family can help a brother or sister
  const kin = p => el('div', 'fam-copy', el('span', '', p.name), el('div', 'fam-row', btn('New PIN', 'btn soft', () => sure(`A new PIN for ${p.name}`, [`${p.name} types it once on every device. The progress stays.`], 'Save the PIN', (old, pin) => ask('/_api/quest/kin', { do: 'pin', id: p.id, old, pin }).then(() => { window.questToast?.('The new PIN is saved.'); return 'stay'; }), `New PIN for ${p.name}`)),
    btn('Remove', 'btn soft', () => sure(`Remove ${p.name}?`, [`${p.name} can no longer play here. Whoever sent you Super Quest can bring ${p.name} back for 60 days.`], 'Remove', old => ask('/_api/quest/kin', { do: 'remove', id: p.id, old })))));

  function section() {
    const list = el('div', 'fam-copies'), kind = el('select'), team = el('input'), guests = el('div'), note = el('p', 'small'); kind.append(new Option('Girl', 'girl'), new Option('Boy', 'boy')); kind.value = me.kind; team.type = 'checkbox'; team.checked = true; note.setAttribute('role', 'status');
    const keep = b => ask('/_api/quest/me', b).then(q => { Object.assign(me, q.me); note.textContent = 'Saved.'; }, x => { note.textContent = x.message; }); kind.onchange = () => keep({ kind: kind.value }); team.onchange = () => keep({ team: team.checked });
    const s = el('section', 'wide fam', el('h3', '', me.name ? `Player: ${me.name}` : 'Player'), el('div', 'set', el('label', '', 'Girl or boy ', kind), el('label', '', 'Show on the Hero Team page ', team)), note, el('div', 'fam-row', btn('Change the PIN', 'btn soft', newPin), btn('Switch player', 'btn soft', leave)), guests,
      el('h3', 'fam-h', 'Start over'), el('p', 'small', `Reset the whole game for ${me.name || 'this player'}, in every subject. For another child, add a new player instead.`), btn('Reset all progress', 'btn fam-red', over), list);
    ask('/_api/quest').then(q => {
      team.checked = q.me.team; if (q.copies.length) list.append(el('p', 'small', 'Earlier progress, kept for 60 days:'), ...q.copies.map(c => el('div', 'fam-copy', el('span', '', `${when(c.at)}, ${c.coins} coins`), btn('Bring back', 'btn soft', () => undo(c)))));
      if (q.owner) guests.append(sendTo());
      guests.append(el('h3', 'fam-h', 'Your family'), el('p', 'small', 'This code opens your own Super Quest on another device, and lets a brother or sister join. Keep it in your family.'), el('p', 'fam-code own', q.family.code), ...(q.kin || []).map(kin));
      if (q.owner) guests.append(el('div', 'fam-row', window.QUEST_HOSTED ? el('p', 'small', 'Everybody you sent it to: at home, on https://192.168.1.145:8452/players') : btn('All players and invitations', 'btn soft', () => { location.href = '/players'; })));
    }).catch(() => { });
    return s;
  }
  // in the bar at the top of the Grown-ups page: starting over, and the way back after a reset
  function bar(h) {
    const box = el('div', 'fam-bar', btn('Start over', 'btn fam-red', over)); h.append(box);
    ask('/_api/quest').then(q => { if (q.copies.length) box.prepend(btn('Undo reset', 'btn soft', () => undo(q.copies[0]))); }).catch(() => { });
  }
  window.questAsk = ask; window.questLeave = leave;
  // the report is drawn again after some settings: put both back each time
  new MutationObserver(() => { const m = document.querySelector('.hubrep main'), h = document.querySelector('.hubrep header .hud'); if (h && !h.querySelector('.fam-bar')) bar(h); if (m && !m.querySelector('.fam')) m.append(section()); }).observe(document.documentElement, { childList: true, subtree: true });
  document.head.append(el('style', '', `.fam .btn{min-height:46px}.fam .set{margin-bottom:12px}.fam-code{font:400 34px/1.1 "Lilita One",sans-serif;letter-spacing:.04em;margin:6px 0 12px;user-select:all;-webkit-user-select:all}.fam-text{white-space:pre-line}.fam-send{display:flex;flex-wrap:wrap;gap:12px;align-items:end;margin:10px 0}.fam-send label{display:grid;gap:4px;font-weight:700;flex:1 1 200px;max-width:320px}.fam-in{font:inherit;font-size:20px;padding:9px 12px;border:3px solid #241a38;border-radius:14px;background:#fff;color:#241a38;width:100%}.btn.fam-go{background:#2f6fd6;color:#fff;box-shadow:inset 0 -5px 0 #1d4c9a}.fam-wait{font:400 30px/1.2 "Lilita One",sans-serif;color:#fff}.fam-h{margin-top:28px}.fam-row{display:flex;flex-wrap:wrap;gap:12px}.btn.fam-red{background:#c5281c;color:#fff;box-shadow:inset 0 -5px 0 #8d160d}.fam-bar{margin-left:auto;display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px}.fam-bar .btn{min-height:44px;font-size:18px;padding:4px 16px 8px}.fam-bar .btn.soft{color:#241a38}@media(max-width:480px){.fam-bar .btn{font-size:16px;padding:4px 12px 8px}}.fam-copies:not(:empty){margin-top:18px}.fam-copy{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;border-top:1px solid #0002;padding:10px 0;max-width:560px}
.fam-back{position:fixed;inset:0;z-index:999;background:#0a0720cc;display:grid;place-items:center;padding:16px;overflow:auto}.fam-box{background:#fff8e6;color:#241a38;border:5px solid #120b20;border-radius:26px;padding:22px;width:min(460px,100%);font:18px/1.45 Andika,"Trebuchet MS",sans-serif}.fam-box h3{margin:0 0 8px;font:400 27px/1.15 "Lilita One","Trebuchet MS",sans-serif}.fam-box p{margin:0 0 12px}.fam-box label{display:block;font-weight:700;margin-bottom:4px}
.fam-box input{width:100%;font:inherit;font-size:24px;letter-spacing:.3em;padding:10px 14px;border:3px solid #241a38;border-radius:14px;background:#fff;color:#241a38}.fam-box input:focus-visible{outline:4px solid #2f7de1;outline-offset:2px}.fam-say{min-height:1.45em;margin:8px 0!important;color:#8d160d;font-weight:700}.fam-box .fam-row{justify-content:flex-end}`));
})();
