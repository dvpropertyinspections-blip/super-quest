/* Super Quest's first page: the family's code, who is playing, the secret PIN, and joining. The same file at home and on GitHub: at home the
   server lists the owner's family and answers with a cookie; the copy on GitHub starts with a code, then remembers that family, and gets a key. */
'use strict';
(() => {
  const B = document.body, SERVER = B.dataset.server || '', WEB = !!SERVER, main = document.querySelector('main.door'), KEY = 'super-quest-key', KNOWN = 'super-quest-known', FAMILY = 'super-quest-family', INVITE = 'super-quest-invite', ART = WEB ? 'heroes/' : '/heroes/', GAME = WEB ? './' : '/';
  const HEROES = { girl: [['zuri', 'Zuri'], ['nova', 'Nova'], ['luna', 'Luna'], ['maya', 'Maya']], boy: [['kai', 'Kai'], ['ren', 'Ren'], ['leo', 'Leo'], ['omar', 'Omar']] };
  const mem = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); return true; } catch (e) { return false; } } };
  const el = (t, c, ...k) => { const e = document.createElement(t); if (c) e.className = c; e.append(...k.filter(x => x != null)); return e; }, btn = (c, f, ...k) => { const b = el('button', c, ...k); b.type = 'button'; b.onclick = f; return b; };
  const pic = (b, c = 'face') => { const i = el('img', c); i.src = ART + (/^[a-z]+$/.test(b || '') ? b : 'kai') + '.svg'; i.alt = ''; i.onerror = () => { i.onerror = null; i.src = ART + 'kai.svg'; }; return i; };
  let who = [], invite = (/[#&]code=([A-Za-z0-9-]{4,20})/.exec(location.hash) || [])[1] || '', talk = false, keys = null, J = {};
  try { who = WEB ? (mem.get(KNOWN) || []).filter(p => p && typeof p.name === 'string') : JSON.parse(B.dataset.who || '[]'); } catch (e) { }
  // the code of an invitation is kept, so it is still there when the game is opened from its new icon
  if (WEB && invite) mem.set(INVITE, invite); else if (WEB && !mem.get(FAMILY)) invite = mem.get(INVITE) || '';
  const mine = () => (WEB && mem.get(FAMILY)) || '', same = (a, b) => a.name.toLowerCase() === b.name.toLowerCase() && (a.code || '') === (b.code || '');
  // the players of a family are remembered on this device, so it opens like their own app
  const learn = (list, code) => { const L = list.map(p => ({ name: p.name, base: p.base, n: p.n, code })); who = [...who.filter(p => p.code !== code), ...L]; if (WEB) { mem.set(KNOWN, who.slice(-16)); mem.set(FAMILY, code); } };

  // the question can be read out loud, for children who cannot read yet
  const speak = t => { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'en-CA'; u.rate = .9; speechSynthesis.speak(u); } catch (e) { } }, can = 'speechSynthesis' in window;
  const say = el('p'); say.id = 'say'; say.setAttribute('role', 'status'); const tell = (t, no) => { say.textContent = t; say.className = no ? 'no' : ''; };
  function page(cls, title, spoken, back, step, ...body) {
    keys = null; const ear = can ? btn('ear', () => { talk = true; speak(spoken || title); }, '\u{1F50A}') : null; if (ear) ear.setAttribute('aria-label', 'Read it to me'); const b = back ? btn('back', back, '\u2190') : el('span', 'back0'); if (back) b.setAttribute('aria-label', 'Back');
    main.className = 'door ' + cls; main.replaceChildren(el('div', 'bar', b, step ? el('span', 'steps', ...Array.from({ length: 6 }, (_, i) => el('i', i < step ? 'on' : ''))) : el('span'), ear || el('span')), ...(cls.includes('who') ? [logo()] : []), el('h2', '', title), ...body.filter(Boolean)); if (talk) speak(spoken || title); scrollTo(0, 0);
  }
  const logo = () => el('h1', '', 'Super', el('b', '', 'Quest'));
  async function send(path, body) {
    let r, j = {}; try { r = await fetch(SERVER + '/_api/quest/' + path, { method: 'POST', ...(WEB ? { mode: 'cors', credentials: 'omit' } : {}), headers: WEB ? { 'Content-Type': 'text/plain' } : { 'Content-Type': 'application/json', 'X-Home-App': '1' }, body: JSON.stringify(body) }); j = await r.json(); } catch (e) { }
    if (!r || !r.ok) throw new Error(j.message || 'The game cannot be reached. Please check the internet and try again.'); return j;
  }
  function enter(j, hello) {
    const me = j.me; if (WEB) { const p = { name: me.name, base: me.base, n: me.n, code: me.code }; mem.set(KNOWN, [p, ...(mem.get(KNOWN) || []).filter(x => !same(x, p))].slice(0, 16)); mem.set(FAMILY, me.code); } mem.set('super-quest-me', me);
    if (WEB && !mem.set(KEY, j.token)) return tell('This browser does not let the game remember anything. Please turn off private browsing.', true);
    if (WEB) try { sessionStorage.setItem('super-quest-start', JSON.stringify({ at: Date.now(), pack: j.start })); } catch (e) { } // the game then needs no trip of its own
   
    tell(hello); if (talk) speak(hello); setTimeout(() => location.replace(GAME), hello.includes('coins') ? 2300 : 350);
  }

  // ---------- who is playing? ----------
  function start() {
    J = {}; if (!who.length) return code('open'); const known = who.map(p => btn('tile', () => pin(p), pic(p.base), el('b', '', p.name))), plus = btn('tile plus', () => { if (!mine()) return code('new'); J.code = mine(); name(); }, el('span', 'face', '+'), el('b', '', 'New player'));
    let on = false; try { on = WEB && !!localStorage.getItem(KEY); } catch (e) { }
    page('who', 'Who is playing?', 'Who is playing? Tap your picture.', null, 0, el('div', 'tiles' + (known.length > 3 ? ' many' : ''), ...known, plus),
      get(), on ? btn('small', () => location.replace(GAME), 'Go on with the game') : null, btn('small', () => code('open'), 'I have another code'), WEB ? null : (() => { const a = el('a', 'small', 'Grown-ups: players and invitations'); a.href = '/players'; return a; })());
  }
  const ask = (label, attrs, next, go, hint) => { const i = el('input'), g = el('button', 'go', go); g.type = 'submit'; Object.assign(i, { type: 'text', autocomplete: 'off', required: true, ...attrs }); i.setAttribute('aria-label', label); i.spellcheck = false; tell(''); const f = el('form', 'one', i, hint ? el('p', 'hint', hint) : null, say, g); let busy = false; f.onsubmit = async e => { e.preventDefault(); if (busy) return; busy = true; g.disabled = true; try { await next(i.value.trim()); } catch (x) { tell(x.message, true); if (talk) speak(x.message); i.focus(); } busy = false; g.disabled = false; }; setTimeout(() => i.focus(), 60); return f; };

  // ---------- the PIN pad ----------
  function pad(n, done) {
    const box = el('div', 'dots'), P = {}; let s = '', busy = false; box.setAttribute('aria-hidden', 'true');
    const draw = () => box.replaceChildren(...Array.from({ length: Math.max(n || 4, s.length) }, (_, i) => el('i', i < s.length ? 'on' : ''))), lock = x => { busy = x; all.forEach(b => b.disabled = x); };
    const finish = async () => { if (busy) return; if (s.length < 4) return tell('The PIN has 4 to 6 numbers', true); lock(true); try { await done(s); } catch (x) { tell(x.message, true); if (talk) speak(x.message); box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake'); s = ''; draw(); } lock(false); };
    const press = k => { if (busy) return; if (k === 'go') return finish(); if (k === 'del') s = s.slice(0, -1); else if (s.length < (n || 6)) s += k; if (say.className) tell(''); draw(); if (n && s.length === n) finish(); };
    const key = (k, t, c) => { const b = btn(c || '', () => press(k), t); b.dataset.k = k; return b; }, del = key('del', '\u232B', 'del'); del.setAttribute('aria-label', 'Delete'); const all = [...'123456789'].map(k => key(k, k)); all.push(del, key('0', '0'), ...(n ? [] : [key('go', 'Go', 'ok')])); const g = el('div', 'pad', ...all); g.setAttribute('role', 'group'); g.setAttribute('aria-label', 'Numbers'); draw(); keys = press; return [say, box, g];
  }
  addEventListener('keydown', e => { if (!keys || e.ctrlKey || e.metaKey || e.altKey) return; if (/^[0-9]$/.test(e.key)) keys(e.key); else if (e.key === 'Backspace') { e.preventDefault(); keys('del'); } else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') keys('go'); });
  function pin(p, oops) {
    if (WEB && !p.code && !mine()) return code('open'); const n = p.n; tell('');
    page('step pinpad', `Hi, ${p.name}!`, `Hi, ${p.name}! Type your secret PIN.`, start, 0, pic(p.base, 'me'), ...pad(n >= 4 ? n : 0, async s => {
      let j; try { j = await send('in', { ...(p.code || mine() ? { code: p.code || mine() } : {}), name: p.name, pin: s }); } catch (x) { if (!WEB || !n) throw x; who = who.map(k => same(k, p) ? { ...k, n: 0 } : k); mem.set(KNOWN, who); return pin({ ...p, n: 0 }, x.message); } // the PIN may be longer now: ask for Go
      enter(j, `Welcome back, ${p.name}!`);
    })); tell(oops || 'Type your secret PIN', !!oops);
  }

  // ---------- a new player ----------
  // 'open': show the family of this code, or start it; 'new': straight on to a new player
  const code = way => {
    const f = ask('Your code', { maxLength: 40, autocapitalize: 'characters', placeholder: 'TIGER-ROCKET-1234', value: J.code || invite || mine() }, async v => { const j = await send('code', { code: v }); J.code = j.code; if (way === 'open' && j.players.length) { learn(j.players, j.code); return start(); } if (WEB) mem.set(FAMILY, j.code); J.back = way; name(); }, 'Next', 'Type the code from your invitation.');
    if (who.length) page('step', 'Type your code', 'Type your code. It is in your invitation.', start, 1, f); else page('who code', 'Welcome, hero!', 'Welcome, hero! Type your code. It is in your invitation.', null, 0, f, get());
  };
  const name = () => { page('step', 'What is your name?', 'What is your name? Your first name is enough.', () => J.back ? code(J.back) : start(), 2, ask('Your name', { maxLength: 14, autocapitalize: 'words', value: J.name || '' }, async v => { await send('code', { code: J.code, name: v }); J.name = v; kind(); }, 'Next', 'Just your first name.')); };
  const kind = () => page('step', `Hi, ${J.name}! Girl or boy?`, `Hi, ${J.name}! Are you a girl or a boy?`, name, 3, el('div', 'tiles two', ...[['girl', 'Girl', 'nova'], ['boy', 'Boy', 'ren']].map(([k, t, b]) => { const x = btn('tile big ' + k, () => { J.kind = k; hero(); }, pic(b), el('b', '', t)); x.dataset.kind = k; return x; })));
  const hero = () => page('step', 'Pick your hero!', '', kind, 4, el('div', 'tiles many', ...[...HEROES[J.kind], ...HEROES[J.kind === 'girl' ? 'boy' : 'girl']].map(([k, t]) => { const x = btn('tile', () => { J.base = k; pin1(); }, pic(k), el('b', '', t)); x.dataset.hero = k; return x; })));
  const pin1 = msg => { tell(''); page('step pinpad', 'Choose a secret PIN', 'Choose a secret PIN. Four numbers that you can remember.', hero, 5, pic(J.base, 'me'), ...pad(4, async s => { if (new Set(s).size === 1 || '0123456789'.includes(s) || '9876543210'.includes(s)) throw new Error('That is too easy to guess. Choose another one.'); J.pin = s; pin2(); })); tell(msg || '4 numbers that you can remember', !!msg); };
  const pin2 = () => {
    tell(''); page('step pinpad', 'Type it one more time', '', () => pin1(), 6, pic(J.base, 'me'), ...pad(4, async s => {
      if (s !== J.pin) return pin1('Those were not the same. Try again!');
      const j = await send('join', { code: J.code, name: J.name, kind: J.kind, base: J.base, pin: J.pin }); keys = null; page('step hooray', `Welcome, ${J.name}!`, '', null, 0, pic(J.base, 'me'), say, el('div', 'coins', ...Array.from({ length: 14 }, (_, i) => { const c = el('i'); c.style.left = (4 + i * 7) + '%'; c.style.animationDelay = (i * 7 % 10) / 10 + 's'; return c; }))); enter(j, 'You get 100 coins to start!');
    })); tell('So you remember it');
  };
  // ---------- installing it like an app ----------
  const UA = navigator.userAgent, IOS = /iPhone|iPad|iPod/.test(UA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), APP = matchMedia('(display-mode: standalone), (display-mode: window-controls-overlay)').matches || navigator.standalone === true;
  const HERE = IOS ? 'apple' : /Android/.test(UA) ? 'android' : /Macintosh/.test(UA) ? 'mac' : 'windows', EDGE = /Edg\//.test(UA), CHROME = /Chrome\//.test(UA) && !EDGE, INSIDE = /; wv\)|FBAN|FBAV|Instagram|Line\//.test(UA) || (IOS && !/Safari\//.test(UA)); let ready = null, fresh = null;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ready = e; fresh?.(); });
  addEventListener('appinstalled', () => { ready = null; page('step', 'Installed!', '', null, 0, pic('kai', 'me'), el('p', '', HERE === 'android' ? 'Close this page and open Super Quest from its new icon.' : 'From now on, open Super Quest from its own icon.'), btn('small', () => begin(), 'Play here in the browser instead')); });
  const begin = () => { try { if (WEB && localStorage.getItem(KEY)) return location.replace(GAME); } catch (e) { } start(); };
  async function now() { const e = ready; if (!e) return false; ready = null; e.prompt(); const r = await e.userChoice.catch(() => ({})); return r.outcome === 'accepted'; }
  const DRAW = { down: 'M12 3v12M7 11l5 5 5-5M5 21h14', share: 'M12 15V3M8 7l4-4 4 4M7 11H5v10h14V11h-2' }, icon = k => { const n = 'http://www.w3.org/2000/svg', g = document.createElementNS(n, 'svg'), p = document.createElementNS(n, 'path'); g.setAttribute('viewBox', '0 0 24 24'); g.setAttribute('aria-hidden', 'true'); g.setAttribute('class', 'ic'); p.setAttribute('d', DRAW[k]); g.append(p); return g; };
  // on the first page: one tap where the browser can do it, otherwise the steps for this device
  function get() {
    if (APP) return null; if (!WEB) { const a = el('a', 'get', icon('down'), 'Install the app'); a.href = B.dataset.app + 'start.html#install'; return a; }
    return btn('get', async () => { if (ready && await now()) return; install(); }, icon('down'), 'Install the app');
  }
  const b = t => el('b', '', t), li = (...k) => el('li', '', ...k);
  const STEPS = {
    apple: () => [INSIDE && HERE === 'apple' ? li('Open this page in ', b('Safari'), '.') : null, li('Tap Share ', icon('share'), '. On newer iPhones, tap ', b('\u2022\u2022\u2022'), ' first.'), li('Tap ', b('Add to Home Screen'), '. You may have to scroll down.'), li('Leave ', b('Open as Web App'), ' on, if you see it, and tap ', b('Add'), '.'), li('Open the game from its new icon.'), HERE === 'apple' && (invite || mine()) ? li('If it asks for your code, type:', el('br'), el('b', 'mycode', (invite || mine()).toUpperCase())) : null],
    android: () => [INSIDE && HERE === 'android' ? li('Open this page in ', b('Chrome'), '. Look for that in the menu at the top.') : null, li('In Chrome, tap ', b('\u22EE'), ' at the top right.'), li('Tap ', b('Add to Home screen'), ', then ', b('Install'), '.'), li('Open the game from its new icon.')],
    windows: () => HERE === 'windows' && CHROME ? CHROMIUM() : [HERE === 'windows' && !EDGE ? li('Open this page in ', b('Microsoft Edge'), ', which is on every Windows computer.') : null, li(...(HERE === 'windows' && EDGE ? [] : ['In Edge, ']), HERE === 'windows' && EDGE ? 'Click ' : 'click ', b('\u2022\u2022\u2022'), ' at the top right.'), li('Choose ', b('More tools'), ', then ', b('Apps'), ', then ', b('Install this site as an app'), '.'), li('Click ', b('Install'), '. The game gets its own window and a place in the Start menu.')],
    mac: () => HERE === 'mac' && (CHROME || EDGE) ? CHROMIUM() : [li('Open this page in ', b('Safari'), '.'), li('At the top of the screen, choose ', b('File'), ', then ', b('Add to Dock'), '.'), li('Click ', b('Add'), '. The game is now in your Dock.')]
  }, CHROMIUM = () => [li('Click ', b(EDGE ? '\u2022\u2022\u2022' : '\u22EE'), ' at the top right.'), EDGE ? li('Choose ', b('More tools'), ', then ', b('Apps'), ', then ', b('Install this site as an app'), '.') : li('Choose ', b('Cast, save, and share'), ', then ', b('Install page as app'), '.'), li('Click ', b('Install'), '. The game gets its own window and icon.')];
  function install(k = HERE) {
    tell(''); const tabs = el('div', 'tabs', ...[['apple', 'iPhone, iPad'], ['android', 'Android'], ['windows', 'Windows'], ['mac', 'Mac']].map(([x, t]) => { const y = btn('', () => install(x), t); y.dataset.os = x; y.setAttribute('aria-pressed', x === k); return y; })), one = el('div');
    fresh = () => { if (one.isConnected && ready && k === HERE) one.replaceChildren(btn('go', async () => { if (!await now()) fresh = null; one.replaceChildren(); }, 'Install now')); };
    const away = k === HERE ? null : el('p', 'hint', 'On that device, open this page first:', el('br'), el('b', 'addr', (location.origin + location.pathname.replace(/start\.html$/, '')).replace(/^https?:\/\//, '')));
    page('install', 'Install Super Quest', '', begin, 0, tabs, away, one, el('div', 'card', el('ol', '', ...STEPS[k]().filter(Boolean)), k === 'android' ? el('p', '', 'Another browser? Look in its menu for Install or Add to Home screen.') : null), btn('small', begin, 'Play here in the browser instead')); fresh();
  }
  window.questDoor = { start: () => invite && !(who.length && invite.toUpperCase() === mine()) ? code('open') : start(), install, invite, apple: IOS, app: APP };
  if (!WEB) start();
})();
