/* Super Quest's first page: who is playing, the secret PIN, and joining with the invite code. The same file at home and on GitHub:
   at home the server lists the players and answers with a cookie; the copy on GitHub knows only who played on this device, and gets a key. */
'use strict';
(() => {
  const B = document.body, SERVER = B.dataset.server || '', WEB = !!SERVER, main = document.querySelector('main.door'), KEY = 'super-quest-key', KNOWN = 'super-quest-known', ART = WEB ? 'heroes/' : '/heroes/', GAME = WEB ? './' : '/';
  const HEROES = { girl: [['zuri', 'Zuri'], ['nova', 'Nova'], ['luna', 'Luna'], ['maya', 'Maya']], boy: [['kai', 'Kai'], ['ren', 'Ren'], ['leo', 'Leo'], ['omar', 'Omar']] };
  const mem = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); return true; } catch (e) { return false; } } };
  const el = (t, c, ...k) => { const e = document.createElement(t); if (c) e.className = c; e.append(...k.filter(x => x != null)); return e; }, btn = (c, f, ...k) => { const b = el('button', c, ...k); b.type = 'button'; b.onclick = f; return b; };
  const pic = (b, c = 'face') => { const i = el('img', c); i.src = ART + (/^[a-z]+$/.test(b || '') ? b : 'kai') + '.svg'; i.alt = ''; i.onerror = () => { i.onerror = null; i.src = ART + 'kai.svg'; }; return i; };
  let who = [], invite = (/[#&]code=([A-Za-z0-9-]{4,20})/.exec(location.hash) || [])[1] || '', talk = false, keys = null, J = {};
  try { who = WEB ? (mem.get(KNOWN) || []).filter(p => p && typeof p.name === 'string') : JSON.parse(B.dataset.who || '[]'); } catch (e) { }

  // the question can be read out loud, for children who cannot read yet
  const speak = t => { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'en-CA'; u.rate = .9; speechSynthesis.speak(u); } catch (e) { } }, can = 'speechSynthesis' in window;
  const say = el('p'); say.id = 'say'; say.setAttribute('role', 'status'); const tell = (t, no) => { say.textContent = t; say.className = no ? 'no' : ''; };
  function page(cls, title, spoken, back, step, ...body) {
    keys = null; const ear = can ? btn('ear', () => { talk = true; speak(spoken || title); }, '\u{1F50A}') : null; if (ear) ear.setAttribute('aria-label', 'Read it to me'); const b = back ? btn('back', back, '\u2190') : el('span', 'back0'); if (back) b.setAttribute('aria-label', 'Back');
    main.className = 'door ' + cls; main.replaceChildren(el('div', 'bar', b, step ? el('span', 'steps', ...Array.from({ length: 6 }, (_, i) => el('i', i < step ? 'on' : ''))) : el('span'), ear || el('span')), ...(cls.includes('who') ? [logo()] : []), el('h2', '', title), ...body.filter(Boolean)); if (talk) speak(spoken || title); scrollTo(0, 0);
  }
  const logo = () => el('h1', '', 'Super', el('b', '', 'Quest'));
  async function send(path, body) {
    let r, j = {}; try { r = await fetch(SERVER + '/_api/quest/' + path, { method: 'POST', ...(WEB ? { mode: 'cors', credentials: 'omit' } : {}), headers: { 'Content-Type': 'application/json', ...(WEB ? {} : { 'X-Home-App': '1' }) }, body: JSON.stringify(body) }); j = await r.json(); } catch (e) { }
    if (!r || !r.ok) throw new Error(j.message || 'The game cannot be reached. Please check the internet and try again.'); return j;
  }
  function enter(j, hello) {
    const me = j.me; mem.set(KNOWN, [{ name: me.name, base: me.base, n: me.n }, ...(mem.get(KNOWN) || []).filter(p => p.name !== me.name)].slice(0, 8)); mem.set('super-quest-me', me);
    if (WEB && !mem.set(KEY, j.token)) return tell('This browser does not let the game remember anything. Please turn off private browsing.', true);
    tell(hello); if (talk) speak(hello); setTimeout(() => location.replace(GAME), hello.includes('coins') ? 2600 : 500);
  }

  // ---------- who is playing? ----------
  function start() {
    J = {}; const known = who.map(p => btn('tile', () => pin(p), pic(p.base), el('b', '', p.name))), plus = btn('tile plus', () => code(), el('span', 'face', '+'), el('b', '', 'New player'));
    let on = false; try { on = WEB && !!localStorage.getItem(KEY); } catch (e) { }
    page('who', who.length ? 'Who is playing?' : 'Welcome, hero!', who.length ? 'Who is playing? Tap your picture.' : 'Welcome, hero! Tap New player, or tap I have a name.', null, 0, el('div', 'tiles' + (known.length > 3 ? ' many' : ''), ...known, plus),
      WEB || !who.length ? btn('small', () => named(), who.length ? 'My name is not here' : 'I already have a name') : null, on ? btn('small', () => location.replace(GAME), 'Go on with the game') : null, WEB ? null : (() => { const a = el('a', 'small', 'Grown-ups: players and invite code'); a.href = '/players'; return a; })());
  }
  const ask = (label, attrs, next, go, hint) => { const i = el('input'), g = el('button', 'go', go); g.type = 'submit'; Object.assign(i, { type: 'text', autocomplete: 'off', required: true, ...attrs }); i.setAttribute('aria-label', label); i.spellcheck = false; tell(''); const f = el('form', 'one', i, hint ? el('p', 'hint', hint) : null, say, g); let busy = false; f.onsubmit = async e => { e.preventDefault(); if (busy) return; busy = true; g.disabled = true; try { await next(i.value.trim()); } catch (x) { tell(x.message, true); if (talk) speak(x.message); i.focus(); } busy = false; g.disabled = false; }; setTimeout(() => i.focus(), 60); return f; };
  function named() { page('step', 'What is your name?', '', start, 0, ask('Your name', { maxLength: 14, autocapitalize: 'words' }, async v => pin({ name: v }), 'Next')); }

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
    const n = p.n >= 4 ? p.n : ((mem.get(KNOWN) || []).find(k => k.name.toLowerCase() === p.name.toLowerCase()) || {}).n; tell('');
    page('step pinpad', `Hi, ${p.name}!`, `Hi, ${p.name}! Type your secret PIN.`, start, 0, pic(p.base, 'me'), ...pad(WEB && !p.base ? 0 : n, async s => {
      let j; try { j = await send('in', { name: p.name, pin: s }); } catch (x) { if (!WEB || !n) throw x; mem.set(KNOWN, (mem.get(KNOWN) || []).map(k => k.name === p.name ? { ...k, n: 0 } : k)); who = mem.get(KNOWN) || who; return pin({ ...p, n: 0 }, x.message); } // the PIN may be longer now: ask for Go
      enter(j, `Welcome back, ${p.name}!`);
    })); tell(oops || 'Type your secret PIN', !!oops);
  }

  // ---------- a new player ----------
  const code = () => { page('step', 'Type the invite code', 'Type the invite code. A grown-up has it.', start, 1, ask('Invite code', { maxLength: 20, autocapitalize: 'characters', placeholder: 'ROCKET-1234', value: J.code || invite }, async v => { await send('code', { code: v }); J.code = v; name(); }, 'Next', 'A grown-up has it.')); };
  const name = () => { page('step', 'What is your name?', 'What is your name? Your first name is enough.', code, 2, ask('Your name', { maxLength: 14, autocapitalize: 'words', value: J.name || '' }, async v => { await send('code', { code: J.code, name: v }); J.name = v; kind(); }, 'Next', 'Just your first name.')); };
  const kind = () => page('step', `Hi, ${J.name}! Girl or boy?`, `Hi, ${J.name}! Are you a girl or a boy?`, name, 3, el('div', 'tiles two', ...[['girl', 'Girl', 'nova'], ['boy', 'Boy', 'ren']].map(([k, t, b]) => { const x = btn('tile big ' + k, () => { J.kind = k; hero(); }, pic(b), el('b', '', t)); x.dataset.kind = k; return x; })));
  const hero = () => page('step', 'Pick your hero!', '', kind, 4, el('div', 'tiles many', ...[...HEROES[J.kind], ...HEROES[J.kind === 'girl' ? 'boy' : 'girl']].map(([k, t]) => { const x = btn('tile', () => { J.base = k; pin1(); }, pic(k), el('b', '', t)); x.dataset.hero = k; return x; })));
  const pin1 = msg => { tell(''); page('step pinpad', 'Choose a secret PIN', 'Choose a secret PIN. Four numbers that you can remember.', hero, 5, pic(J.base, 'me'), ...pad(4, async s => { if (new Set(s).size === 1 || '0123456789'.includes(s) || '9876543210'.includes(s)) throw new Error('That is too easy to guess. Choose another one.'); J.pin = s; pin2(); })); tell(msg || '4 numbers that you can remember', !!msg); };
  const pin2 = () => {
    tell(''); page('step pinpad', 'Type it one more time', '', () => pin1(), 6, pic(J.base, 'me'), ...pad(4, async s => {
      if (s !== J.pin) return pin1('Those were not the same. Try again!');
      const j = await send('join', J); keys = null; page('step hooray', `Welcome, ${J.name}!`, '', null, 0, pic(J.base, 'me'), say, el('div', 'coins', ...Array.from({ length: 14 }, (_, i) => { const c = el('i'); c.style.left = (4 + i * 7) + '%'; c.style.animationDelay = (i * 7 % 10) / 10 + 's'; return c; }))); enter(j, 'You get 100 coins to start!');
    })); tell('So you remember it');
  };
  window.questDoor = { start: () => invite ? code() : start(), invite }; if (!WEB) start();
})();
