/* Sound: recorded voice clips, effects and music. */
(function () {
  let used = [], ctx = null, index = null, master, musicGain, cur = null, token = 0, musicTimer = null;
  const bufs = {}, loading = {}, where = {};
  const set = () => WQ.S_?.set || {};
  async function loadIndex() {
    if (index) return index;
    try { index = await (await fetch("audio/w/index.json")).json(); } catch (e) { return {}; } // no clips: the device voice reads instead
    for (const p in index) if (p[0] !== "_") for (const k in index[p]) if (!where[k]) where[k] = p;
    return index;
  }
  function unlock() {
    if (!ctx) {
      try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) {}
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      ctx = HUB.AC();
      master = ctx.createGain(); master.gain.value = .86; master.connect(ctx.destination); musicGain = ctx.createGain(); musicGain.gain.value = 0; musicGain.connect(ctx.destination);
    }
    if (ctx.state !== "running") ctx.resume().catch(() => {});
  }
  async function pack(p, progress) {
    await loadIndex(); if (!index || bufs[p] || !index[p] || !ctx) return;
    if (!loading[p]) loading[p] = (async () => {
      const r = await fetch("audio/w/" + p + ".mp3"); if (!r.ok) throw new Error("audio " + r.status);
      let data; if (progress && r.body) { const rd = r.body.getReader(), parts = []; let n = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; progress(n); } data = await new Blob(parts).arrayBuffer(); } else data = await r.arrayBuffer();
      const b = await new Promise((ok, no) => new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 24000).decodeAudioData(data, ok, no));
      used = [...used.filter(k => k !== p), ...(/^w\d$/.test(p) ? [p] : [])]; while (used.length > 2) { const k = used.shift(); delete bufs[k]; delete loading[k]; } // keep memory low on phones
      bufs[p] = b;
    })().catch(e => { delete loading[p]; console.warn(e); });
    return loading[p];
  }
  const norm = k => where[k] ? k : null;
  function find(k) {
    const n = norm(k); if (!n) return null;
    for (const p of Object.keys(bufs)) if (index[p][n]) return { b: bufs[p], at: index[p][n][0], d: index[p][n][1] };
    return null;
  }
  function stop() { token++; if (cur) { try { cur.stop(); } catch (e) {} cur = null; } try { speechSynthesis.cancel(); } catch (e) {} duck(false); }
  function duck(on) { if (musicGain && ctx) musicGain.gain.setTargetAtTime(set().music === false || !musicTimer ? 0 : on ? 0 : .035, ctx.currentTime, on ? .04 : .25); }
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  function one(k, my) {
    return new Promise(async res => {
      if (!k || my !== token) return res();
      if (typeof k === "number") { await sleep(k); return res(); }
      const n = norm(k); if (n && ctx && !find(k)) await pack(where[n]);
      if (my !== token) return res();
      const c = ctx && find(k);
      if (c) {
        const s = ctx.createBufferSource(); s.buffer = c.b; s.connect(master); let done = false; const end = () => { if (!done) { done = true; res(); } };
        s.onended = end; setTimeout(end, c.d * 1000 + 700); cur = s; s.start(0, Math.max(0, c.at), c.d);
      } else if (window.speechSynthesis) {
        const u = new SpeechSynthesisUtterance(k); u.lang = "en-US"; u.rate = .85; u.onend = u.onerror = () => res(); setTimeout(res, 1200 + k.length * 110); speechSynthesis.speak(u);
      } else res();
    });
  }
  // say("Find the word", "ship") plays clips one after another. A new say() stops the old one.
  async function say(...ks) { stop(); const my = token; duck(true); const list = ks.flat(3).filter(x => x !== undefined && x !== ""); for (const [i, k] of list.entries()) { if (my !== token) return false; await one(k, my); if (my === token) await sleep(60); } if (my === token) { duck(false); return true; } return false; }
  const length = k => { const n = norm(k); return n ? index[where[n]][n][1] : k.length * .07; };

  function tone(f, t, d, type = "square", v = .08, to) {
    if (!ctx || set().sfx === false) return; const o = ctx.createOscillator(), g = ctx.createGain(), at = ctx.currentTime + t;
    o.type = type; o.frequency.setValueAtTime(f, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + d);
    g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(.0008, at + d); o.connect(g); g.connect(master); o.start(at); o.stop(at + d + .02);
  }
  function noise(d, v = .12, f = 900) {
    if (!ctx || set().sfx === false) return; const n = ctx.sampleRate * d, b = ctx.createBuffer(1, n, ctx.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); fl.type = "lowpass"; fl.frequency.value = f; g.gain.value = v; s.buffer = b; s.connect(fl); fl.connect(g); g.connect(master); s.start();
  }
  const fx = {
    tap: () => tone(520, 0, .06, "triangle", .06), good: () => [660, 880, 1320].forEach((f, i) => tone(f, i * .06, .12, "triangle", .1)), hit: () => { noise(.22, .25, 1400); tone(220, 0, .2, "sawtooth", .07, 60); },
    jump: () => tone(300, 0, .16, "triangle", .07, 620), stomp: () => { tone(260, 0, .12, "square", .06, 90); noise(.12, .12, 900); }, bump: () => tone(180, 0, .1, "square", .07, 260), spring: () => tone(260, 0, .28, "triangle", .1, 1040), orb: () => [523, 784, 1046, 1568].forEach((f, i) => tone(f, i * .07, .3, "sine", .1)), ouch: () => tone(420, 0, .25, "sawtooth", .06, 140), clear: () => noise(.6, .12, 3000),
    miss: () => tone(300, 0, .18, "triangle", .08, 210), coin: () => { tone(990, 0, .06, "square", .035); tone(1480, .06, .16, "square", .035); }, zap: () => tone(1200, 0, .16, "sawtooth", .05, 240),
    whoosh: () => noise(.25, .1, 2200), step: () => tone(400, 0, .05, "sine", .06, 520), open: () => [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, i * .08, .22, "triangle", .1)),
    win: () => [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => tone(f, i * .11, .22, "square", .045)), boom: () => { noise(.7, .35, 700); tone(120, 0, .6, "sawtooth", .1, 30); }
  };
  const TUNES = [[0, 7, 12, 7, 4, 7, 14, 12], [0, 4, 7, 9, 12, 9, 7, 4], [0, 5, 7, 0, 10, 7, 5, 3], [0, 12, 3, 12, 7, 12, 10, 7], [0, 7, 11, 14, 11, 7, 4, 2], [0, 2, 7, 9, 7, 2, 12, 9], [0, 0, 7, 0, 3, 0, 5, 6], [0, 6, 12, 6, 3, 9, 7, 1]];
  function music(wi) {
    clearInterval(musicTimer); musicTimer = null; if (!ctx || wi == null) { duck(false); return; }
    const root = [262, 220, 294, 196, 233, 247, 330, 175][wi], T = TUNES[wi], step = wi === 3 || wi === 7 ? .26 : .34, prog = [0, 5, -3, 7]; let i = 0, at = ctx.currentTime + .1;
    const tick = () => { if (ctx.state !== "running") { at = ctx.currentTime + .1; return; } while (at < ctx.currentTime + .6) { const b = prog[(i >> 3) % 4], play = (s, ty, v, d) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = ty; o.frequency.value = root * 2 ** (s / 12); g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(.001, at + d); o.connect(g); g.connect(musicGain); o.start(at); o.stop(at + d); }; if (i % 16 < 14) play(T[i % 8] + b, "triangle", 1, .32); if (i % 4 === 0) play(b - 12, "sine", 1.1, .8); i++; at += step; } };
    musicTimer = setInterval(tick, 200); tick(); duck(false);
  }
  document.addEventListener("visibilitychange", () => { if (!ctx) return; if (document.hidden) { stop(); ctx.suspend(); } else ctx.resume(); });
  WQ.Au = { free() { stop(); music(null); for (const k in bufs) delete bufs[k]; for (const k in loading) delete loading[k]; }, unlock, pack, say, stop, fx, music, length, loadIndex, refresh: () => duck(false), has: k => !!norm(k) };
})();
