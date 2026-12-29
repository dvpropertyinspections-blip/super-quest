/* Connects an app to the home server's storage. Loaded before the app's own code.
   The apps ask for what they need with window.homeServer.use('db'), 'assets', 'downloads' or 'user'. */
'use strict';
(() => {
const wait = ms => new Promise(r => setTimeout(r, ms));
const fail = (code, message) => Object.assign(new Error(message || code), {code});
async function api(method, url, body, tries = 4) {
  for (let i = 1; ; i++) {
    let r;
    try {
      r = await fetch(url, {method, cache: 'no-store', headers: method === 'GET' ? {} : {'X-Home-App': '1'}, body});
    } catch { r = null; }
    if (r && r.ok) return r.json();
    if (r && r.status < 500) { const e = await r.json().catch(() => ({})); if (e.code === 'signed_out') { (window.booksSignedOut || (() => location.replace('/login')))(); await new Promise(() => {}); } throw fail(e.code || 'unavailable', e.message); }
    if (i >= tries) throw fail('unavailable', 'The home server could not be reached');
    await wait(600 * i);
  }
}
const q = s => encodeURIComponent(s);
const freeze = o => { if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.freeze(o); Object.values(o).forEach(freeze); } return o; };
const SEG = /^[A-Za-z0-9_\-.~:@+]{1,200}$/;
function check(path, odd) {
  const p = String(path).split('/');
  if (p.length % 2 !== odd || p.some(s => !SEG.test(s) || s === '.' || s === '..')) throw new TypeError('Bad path: ' + path);
  return p.join('/');
}

/* ---- local copy of each collection, kept up to date by the server ---- */
const cols = new Map();
function getCol(name) {
  if (!cols.has(name)) cols.set(name, {name, docs: new Map(), gone: new Map(), pending: new Map(), ls: new Set(), loaded: false, loading: null, timer: 0});
  return cols.get(name);
}
function emit(c) {
  if (c.timer || !c.loaded) return;
  c.timer = setTimeout(() => { c.timer = 0; for (const l of [...c.ls]) deliver(c, l); });
}
function deliver(c, l) { if (c.ls.has(l)) try { l.fn(l.view(c)); } catch (e) { reportError(e); } }
function apply(c, id, data, seq) {
  const cur = c.docs.get(id);
  if (c.pending.get(id) || Math.max(cur ? cur.seq : 0, c.gone.get(id) || 0) >= seq) return false;
  if (data == null) { c.gone.set(id, seq); return c.docs.delete(id); }
  c.gone.delete(id); c.docs.set(id, {data: freeze(data), seq}); return true;
}
function load(c) {
  return c.loading = c.loading || (async () => {
    try {
      const r = await api('GET', '/_api/col?p=' + q(c.name));
      const seen = new Set();
      for (const d of r.docs) { seen.add(d.id); apply(c, d.id, d.data, d.seq); }
      for (const id of [...c.docs.keys()]) if (!seen.has(id)) apply(c, id, null, r.seq);
      c.loaded = true; emit(c);
    } finally { c.loading = null; }
  })();
}
async function loadUntilDone(c) { while (!c.loaded) try { await load(c); } catch (e) { if (e.code !== 'unavailable') throw e; await wait(3000); } }

let me = null, polling = false;
const start = () => me = me || (async () => { for (;;) try { return await api('GET', '/_api/me'); } catch { await wait(3000); } })();
async function poll() {
  if (polling) return; polling = true;
  let since = (await start()).seq;
  for (;;) {
    try {
      const r = await api('GET', '/_api/wait?since=' + since, undefined, 1);
      if (r.all) await Promise.all([...cols.values()].filter(c => c.loaded).map(load));
      else for (const d of r.docs) {
        const i = d.p.lastIndexOf('/'), c = cols.get(d.p.slice(0, i));
        if (c && apply(c, d.p.slice(i + 1), d.data, d.seq)) emit(c);
      }
      since = r.seq;
    } catch { await wait(3000); }
  }
}
function listen(name, view, fn, err) {
  const c = getCol(name), l = {view, fn}; c.ls.add(l);
  poll();
  if (c.loaded) setTimeout(() => deliver(c, l)); else loadUntilDone(c).catch(e => { c.ls.delete(l); err ? err(e) : reportError(e); });
  return () => { c.ls.delete(l); };
}

/* ---- writes: shown at once, sent in order, put back if the server refuses ---- */
const chains = new Map(); let unsaved = 0;
addEventListener('beforeunload', e => { if (unsaved) e.preventDefault(); });
function write(path, method, data) {
  const i = path.lastIndexOf('/'), id = path.slice(i + 1), c = getCol(path.slice(0, i));
  const body = data === undefined ? undefined : JSON.stringify(data);
  c.pending.set(id, (c.pending.get(id) || 0) + 1); unsaved++;
  const cur = c.docs.get(id);
  if (method === 'PUT') c.docs.set(id, {data: freeze(JSON.parse(body)), seq: cur ? cur.seq : 0});
  if (method === 'DELETE') c.docs.delete(id);
  emit(c);
  const job = (chains.get(path) || Promise.resolve()).catch(() => {}).then(() => api(method, '/_api/doc?p=' + q(path), body));
  chains.set(path, job);
  return job.then(r => { done(); if (!c.pending.get(id)) { const e = c.docs.get(id); if (e) e.seq = 0; c.gone.delete(id); apply(c, id, r.data, r.seq); } emit(c); },
    async e => { done(); if (!c.pending.get(id)) { const x = c.docs.get(id); if (x) x.seq = 0; c.gone.delete(id); if (c.loaded) load(c).catch(() => {}); } throw e; });
  function done() { const n = c.pending.get(id) - 1; n ? c.pending.set(id, n) : c.pending.delete(id); unsaved--; if (chains.get(path) === job) chains.delete(path); }
}

/* many records at once, [[path, data], ...]: shown at once, saved 200 at a time; tell(n) says how far it is */
async function many(list, tell) {
  const W = list.map(([p, d]) => { const path = check(p, 0), i = path.lastIndexOf('/'); return {path, c: getCol(path.slice(0, i)), id: path.slice(i + 1), text: JSON.stringify(d)}; }), all = new Set(W.map(w => w.c)); let i = 0;
  const put = (w, seq) => w.c.docs.set(w.id, {data: freeze(JSON.parse(w.text)), seq}), free = w => { const n = w.c.pending.get(w.id) - 1; n ? w.c.pending.set(w.id, n) : w.c.pending.delete(w.id); return !n; };
  unsaved++; for (const w of W) { w.c.pending.set(w.id, (w.c.pending.get(w.id) || 0) + 1); const cur = w.c.docs.get(w.id); put(w, cur ? cur.seq : 0); } all.forEach(emit);
  try {
    for (; i < W.length; i += 200) {
      const part = W.slice(i, i + 200); await Promise.all(part.map(w => Promise.resolve(chains.get(w.path)).catch(() => {})));
      const r = await api('POST', '/_api/docs', `[${part.map(w => `{"p":${JSON.stringify(w.path)},"data":${w.text}}`).join(',')}]`);
      part.forEach((w, k) => { if (free(w)) { w.c.gone.delete(w.id); const e = w.c.docs.get(w.id); if (e) e.seq = 0; apply(w.c, w.id, JSON.parse(w.text), r.first + k); } }); all.forEach(emit); if (tell) tell(Math.min(i + 200, W.length));
    }
  } catch (e) { for (const w of W.slice(i)) if (free(w)) { const x = w.c.docs.get(w.id); if (x) x.seq = 0; w.c.gone.delete(w.id); } for (const c of all) if (c.loaded) load(c).catch(() => {}); throw e; } finally { unsaved--; }
}

/* ---- the database functions the apps use ---- */
const metaOf = (c, id) => ({fromCache: false, hasPendingWrites: id == null ? c.pending.size > 0 : c.pending.has(id)});
const snapOf = (c, id) => { const e = c.docs.get(id); return Object.freeze({id, exists: !!e, data: () => e && e.data, metadata: metaOf(c, id)}); };
const OPS = {'==': (a, b) => a === b, '!=': (a, b) => a !== b, '<': (a, b) => a < b, '<=': (a, b) => a <= b, '>': (a, b) => a > b, '>=': (a, b) => a >= b,
  in: (a, b) => b.includes(a), 'not-in': (a, b) => !b.includes(a), 'array-contains': (a, b) => Array.isArray(a) && a.includes(b)};
function query(name, wh = [], ord = null, lim = 0) {
  const view = c => {
    let ids = [...c.docs.keys()].sort();
    const val = (id, f) => c.docs.get(id).data[f];
    for (const [f, op, v] of wh) ids = ids.filter(id => val(id, f) !== undefined && OPS[op](val(id, f), v));
    if (ord) { const s = ord[1] === 'desc' ? -1 : 1; ids.sort((x, y) => { const a = val(x, ord[0]), b = val(y, ord[0]); return a === undefined ? (b === undefined ? 0 : 1) : b === undefined ? -1 : a < b ? -s : a > b ? s : 0; }); }
    if (lim) ids = ids.slice(0, lim);
    const docs = ids.map(id => snapOf(c, id));
    return {docs, size: docs.length, empty: !docs.length, metadata: metaOf(c)};
  };
  return {
    where: (f, op, v) => { if (!OPS[op]) throw fail('invalid_argument', 'Unknown filter ' + op); return query(name, [...wh, [f, op, v]], ord, lim); },
    orderBy: (f, dir) => query(name, wh, [f, dir || 'asc'], lim),
    limit: n => query(name, wh, ord, n),
    get: async () => { const c = getCol(name); await load(c); return view(c); },
    onSnapshot: (fn, err) => listen(name, view, fn, err),
  };
}
const newId = () => [...crypto.getRandomValues(new Uint8Array(10))].map(b => b.toString(16).padStart(2, '0')).join('');
function docRef(p) {
  const path = check(p, 0), i = path.lastIndexOf('/'), name = path.slice(0, i), id = path.slice(i + 1);
  return {id, path,
    get: async () => { const c = getCol(name); await load(c); return snapOf(c, id); },
    set: async d => { await write(path, 'PUT', d); },
    update: async d => { await write(path, 'PATCH', d); },
    delete: async () => { await write(path, 'DELETE'); },
    acquire: o => api('POST', '/_api/lease?p=' + q(path), JSON.stringify({holder: o.holder, ttlMs: o.ttlMs})),
    onSnapshot: (fn, err) => listen(name, c => snapOf(c, id), fn, err),
    collection: s => colRef(path + '/' + s)};
}
function colRef(p) {
  const path = check(p, 1);
  return {...query(path), path, doc: id => docRef(path + '/' + (id || newId())), add: async d => { const r = docRef(path + '/' + newId()); await r.set(d); return r; }};
}
const TYPES = {pdf: 'application/pdf', csv: 'text/csv', json: 'application/json', html: 'text/html', txt: 'text/plain', zip: 'application/zip'};
const parts = {
  db: () => ({doc: docRef, collection: colRef, many}),
  assets: () => ({
    upload: blob => api('POST', '/_api/files', blob, 2),
    list: () => api('GET', '/_api/files'),
    delete: id => api('DELETE', '/_blob/' + q(id)).then(() => {})}),
  downloads: () => ({save: async ({filename, data}) => {
    const b = data instanceof Blob ? data : new Blob([data], {type: TYPES[filename.split('.').pop().toLowerCase()] || 'application/octet-stream'});
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = filename;
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }}),
  user: async () => { const {id} = await start(); return {id: async () => id, isOwner: async () => true, canEdit: async () => true, can: async () => true, profiles: async () => ({})}; },
};
const got = {};
window.homeServer = {use: async n => Object.hasOwn(parts, n) ? got[n] = got[n] || Object.freeze(await parts[n]()) : null};

})();
