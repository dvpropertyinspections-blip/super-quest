/* Video Theatre: pick a video, watch it, then a spoken quiz.
   VT.mount(el, { base, list, watched, onFinish(id, score), onBack() })   VT.unmount() */
(function () {
  let root = null, o = null, grade = null, ctx = null, src = null, run = 0, bufs = {}, cc = false, blobUrl = null;
  const SUBJ = { science: ["Science", "#17806c", "#4fcbb0"], social: ["Social studies", "#b3392e", "#ff7d6e"], maths: ["Maths", "#1c5fae", "#3f9cf0"], reading: ["Reading", "#4b2fb0", "#7a5be6"] };
  const ic = (d, x = "") => `<svg viewBox="0 0 24 24" aria-hidden="true" ${x}>${d}</svg>`;
  const I = { back: ic('<path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>'), play: ic('<path d="M7 4.5v15l13-7.500z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>'), pause: ic('<path d="M8 5v14M16 5v14" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>'), again: ic('<path d="M6 8a8 8 0 1 1-1.500 7M6 3v5h5" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/>'), say: ic('<path d="M4 9.500v5h3.500L13 19V5L7.500 9.500z" fill="currentColor" stroke="currentColor" stroke-width="1.500" stroke-linejoin="round"/><path d="M16.500 8.500a5 5 0 0 1 0 7M19 6a8.500 8.500 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2.500" stroke-linecap="round"/>'),
    star: ic('<path d="M12 2.500l2.900 6 6.600.900-4.800 4.600 1.200 6.500L12 17.400l-5.900 3.100 1.200-6.500L2.500 9.400l6.600-.900z" fill="currentColor" stroke="#241a38" stroke-width="1.500" stroke-linejoin="round"/>'), quiz: ic('<path d="M8.500 9a3.500 3.500 0 1 1 5 3.200c-1 .500-1.500 1.200-1.500 2.300" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round"/><circle cx="12" cy="19" r="2.200" fill="currentColor"/>') };
  const $ = s => root.querySelector(s), on = (s, f) => root.querySelectorAll(s).forEach(b => b.addEventListener("click", () => f(b))), sleep = ms => new Promise(r => setTimeout(r, ms));
  const best = id => o.watched && o.watched[id] != null ? +o.watched[id] : null;

  // ----- voice clips for the quiz -----
  function unlock() { if (!ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) ctx = new AC({ latencyHint: "playback" }); } if (ctx && ctx.state !== "running") ctx.resume().catch(() => {}); }
  function load(f) { return bufs[f] ||= (async () => { const r = await fetch(o.base + f); if (!r.ok) throw new Error(f + " " + r.status); const d = await r.arrayBuffer(), dec = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 24000); return new Promise((ok, no) => dec.decodeAudioData(d, ok, no)); })().catch(e => { delete bufs[f]; console.warn(e); return null; }); }
  function hush() { run++; if (src) { try { src.stop(); } catch (e) {} src = null; } }
  async function clip(f, at, my) { const b = await load(f); if (!b || !ctx || !at || my !== run) return; await new Promise(res => { const s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); s.onended = res; setTimeout(res, at[1] * 1000 + 600); src = s; s.start(0, at[0], at[1]); }); }
  const common = (t, my) => clip("theatre.mp3", o.list.clips[t], my);

  // ----- the shelf -----
  function shelf(say) {
    leave(); const vs = o.list.videos, gs = [...new Set(vs.map(v => v.grade))];
    if (!gs.includes(grade)) grade = gs.find(g => vs.some(v => v.grade === g && best(v.id) == null)) || gs[0];
    root.innerHTML = `<div class="vth-shelf"><header><button class="vth-r" id="vt-back" aria-label="Back">${I.back}</button><h2>Video Theatre</h2><nav>${gs.map(g => `<button class="vth-g${g === grade ? " on" : ""}" data-g="${g}" aria-pressed="${g === grade}"><small>Grade</small>${g}</button>`).join("")}</nav></header>
      <div class="vth-list">${vs.filter(v => v.grade === grade).map(v => { const b = best(v.id), s = SUBJ[v.subject]; return `<button class="vth-card" data-id="${v.id}" style="--c:${s[1]};--l:${s[2]}"><span class="vth-pic"><img src="${o.base + v.poster}" alt="" loading="lazy"><i>${I.play}</i>${b != null ? `<em aria-label="Watched">${[.3, .6, 1].map(q => `<b class="${b >= q ? "on" : ""}">${I.star}</b>`).join("")}</em>` : ""}</span><strong>${v.title}</strong><small>${s[0]}</small></button>`; }).join("")}</div></div>`;
    on("#vt-back", () => { const f = o.onBack; hush(); f && f(); }); on(".vth-g", b => { unlock(); grade = +b.dataset.g; shelf(); }); on(".vth-card", b => { unlock(); watch(vs.find(v => v.id === b.dataset.id)); });
    if (say && ctx) common("Pick a video!", run);
  }

  // ----- the player -----
  function leave() { hush(); const v = root && $("video"); if (v) { v.pause(); v.removeAttribute("src"); v.load(); } if (blobUrl) { URL.revokeObjectURL(blobUrl); blobUrl = null; } }
  function watch(v) {
    leave(); const my = run;
    root.innerHTML = `<div class="vth-play"><header><button class="vth-r" id="vt-back" aria-label="Back to the videos">${I.back}</button><h2>${v.title}</h2><button class="vth-r vth-cc" id="vt-cc" aria-label="Show the words" aria-pressed="${cc}">CC</button><button class="vth-r vth-q" id="vt-quiz" aria-label="Go to the quiz">${I.quiz}</button></header>
      <div class="vth-screen"><video playsinline webkit-playsinline preload="auto" poster="${o.base + v.poster}"></video><button class="vth-big" id="vt-big" aria-label="Play">${I.play}</button><div class="vth-wait"><i></i></div></div>
      <p class="vth-cap" ${cc ? "" : "hidden"}></p>
      <footer><button class="vth-r" id="vt-pp" aria-label="Play or pause">${I.pause}</button><button class="vth-r" id="vt-re" aria-label="Go back ten seconds">${I.again}</button><input id="vt-seek" type="range" min="0" max="1000" value="0" aria-label="Move through the video"></footer></div>`;
    const vid = $("video"), big = $("#vt-big"), wait = $(".vth-wait"), bar = $("#vt-seek"), cap = $(".vth-cap"); let cues = [], drag = false, moved = false, slow = null, ended = false;
    const ui = () => { const p = vid.paused; big.classList.toggle("hide", !p); $("#vt-pp").innerHTML = p ? I.play : I.pause; };
    const play = () => { const q = vid.play(); if (q) q.catch(() => { if (my === run) { wait.classList.remove("on"); ui(); } }); };
    // Play straight from the file. If the host cannot stream it, download it whole and play that.
    const whole = async () => { if (moved || my !== run) return; moved = true; wait.classList.add("on");
      try { const r = await fetch(o.base + v.file); if (!r.ok) throw new Error(r.status); const rd = r.body.getReader(), ps = []; let n = 0; for (;;) { const { done, value } = await rd.read(); if (my !== run) return rd.cancel(); if (done) break; ps.push(value); n += value.length; wait.firstChild.style.width = Math.min(100, n / v.bytes * 100) + "%"; }
        blobUrl = URL.createObjectURL(new Blob(ps, { type: "video/mp4" })); vid.src = blobUrl; wait.classList.remove("on"); play(); } catch (e) { console.warn(e); if (my === run) { wait.classList.remove("on"); moved = false; ui(); } } };
    vid.addEventListener("error", () => { if (vid.getAttribute("src") && !blobUrl) whole(); }); slow = setTimeout(() => { if (my === run && vid.readyState < 1) whole(); }, 7000);
    ["play", "pause"].forEach(e => vid.addEventListener(e, ui));
    vid.addEventListener("timeupdate", () => { if (!drag && vid.duration) { bar.value = vid.currentTime / vid.duration * 1000; bar.style.setProperty("--p", bar.value / 10 + "%"); } const c = cues.find(c => vid.currentTime >= c[0] && vid.currentTime < c[1]); cap.textContent = c ? c[2] : ""; });
    vid.addEventListener("ended", () => { if (!ended && my === run) { ended = true; quiz(v); } });
    vid.src = o.base + v.file; play(); ui();
    const toggle = () => { if (!vid.paused) return vid.pause(); if (vid.error && !blobUrl) { moved = false; return whole(); } play(); };
    on("#vt-big", toggle); on("#vt-pp", toggle); vid.addEventListener("click", toggle); on("#vt-re", () => { vid.currentTime = Math.max(0, vid.currentTime - 10); }); on("#vt-back", () => { clearTimeout(slow); shelf(); }); on("#vt-quiz", () => { unlock(); clearTimeout(slow); quiz(v); });
    bar.addEventListener("input", () => { drag = true; bar.style.setProperty("--p", bar.value / 10 + "%"); if (vid.duration) vid.currentTime = bar.value / 1000 * vid.duration; }); bar.addEventListener("change", () => { drag = false; });
    on("#vt-cc", b => { cc = !cc; b.setAttribute("aria-pressed", cc); cap.hidden = !cc; });
    fetch(o.base + v.captions).then(r => r.text()).then(t => { const s = x => x.split(":").reduce((a, b) => a * 60 + +b, 0); cues = t.split(/\n\n+/).map(b => b.split("\n")).filter(b => /-->/.test(b[0])).map(b => { const [a, z] = b[0].split(" --> "); return [s(a), s(z), b.slice(1).join(" ")]; }); }).catch(() => {});
    load("theatre.mp3"); load(v.voice);
  }

  // ----- the quiz -----
  async function quiz(v) {
    leave(); unlock(); let right = 0; const n = v.quiz.length;
    for (let i = 0; i < n; i++) { const r = await ask(v, i, n); if (r == null) return; right += r; }
    done(v, right / n);
  }
  function ask(v, i, n) {
    return new Promise(finish => {
      hush(); let my = run, first = true, locked = false; const q = v.quiz[i], s = SUBJ[v.subject];
      root.innerHTML = `<div class="vth-quiz" style="--c:${s[1]};--l:${s[2]}"><header><button class="vth-r" id="vt-back" aria-label="Back to the videos">${I.back}</button><div class="vth-dots">${v.quiz.map((_, j) => `<i class="${j < i ? "done" : j === i ? "now" : ""}"></i>`).join("")}</div></header>
        <div class="vth-ask"><button class="vth-r vth-say" id="vt-say" aria-label="Hear it again">${I.say}</button><h2>${q.q.join(" ")}</h2></div>
        <div class="vth-ans">${q.a.map((a, j) => `<button data-j="${j}" aria-label="${a.t || a.pic.replace(/-/g, " ")}">${a.pic ? `<img src="${o.base}quiz/${a.pic}.svg" alt="">` : `<span class="${a.t.length < 7 ? "big" : ""}">${a.t}</span>`}</button>`).join("")}</div></div>`;
      const btn = j => $(`.vth-ans [data-j="${j}"]`);
      const read = async intro => { hush(); const me = my = run; if (intro) await common("Quiz time! Tap the right answer.", me); for (const l of q.q) { if (me !== run) return; await clip(v.voice, v.clips[l], me); }
        for (const [j, a] of q.a.entries()) if (a.say) { if (me !== run) return; await sleep(150); const b = btn(j); if (me !== run || !b) return; b.classList.add("lit"); await clip(v.voice, v.clips[a.say], me); b.classList.remove("lit"); } };
      on("#vt-back", () => { finish(null); shelf(); }); on("#vt-say", () => { unlock(); if (!locked) read(); });
      on(".vth-ans button", async b => { if (locked || b.disabled) return; unlock(); hush(); const me = run; root.querySelectorAll(".lit").forEach(x => x.classList.remove("lit"));
        if (+b.dataset.j === q.ok) { locked = true; b.classList.add("yes"); root.querySelectorAll(".vth-ans button").forEach(x => x !== b && (x.disabled = true)); await Promise.all([common(["Yes! You got it!", "Great job!", "Awesome!"][i % 3], me), sleep(1100)]); if (me === run) finish(first ? 1 : 0); }
        else { first = false; b.classList.add("no"); b.disabled = true; await common(["Not that one. Try again!", "Almost! Try another one."][i % 2], me); } });
      read(i === 0);
    });
  }
  function done(v, score) {
    hush(); const my = run, s = SUBJ[v.subject], nx = o.list.videos.filter(x => x.grade === v.grade && x.id !== v.id && best(x.id) == null)[0];
    o.watched = Object.assign({}, o.watched, { [v.id]: Math.max(score, best(v.id) || 0) });
    root.innerHTML = `<div class="vth-done" style="--c:${s[1]};--l:${s[2]}"><h2>You did it!</h2><div class="vth-stars">${[.3, .6, 1].map((q, j) => `<b class="${score >= q ? "on" : ""}" style="--d:${j * .25}s">${I.star}</b>`).join("")}</div><div class="vth-row"><button class="vth-r vth-lg" id="vt-again" aria-label="Watch it again">${I.again}</button>${nx ? `<button class="vth-next" id="vt-next" aria-label="Next video: ${nx.title}"><img src="${o.base + nx.poster}" alt=""><i>${I.play}</i></button>` : ""}<button class="vth-r vth-lg" id="vt-list" aria-label="All videos">${I.back}</button></div></div>`;
    common("You finished the quiz! Super work!", my);
    on("#vt-again", () => { unlock(); watch(v); }); on("#vt-next", () => { unlock(); watch(nx); }); on("#vt-list", () => shelf(true));
    try { o.onFinish && o.onFinish(v.id, score); } catch (e) { console.error(e); }
  }
  window.VT = {
    mount(el, opts) { VT.unmount(); o = Object.assign({ base: "video/", watched: {} }, opts); root = document.createElement("div"); root.className = "vth"; el.appendChild(root); shelf(); },
    unmount() { if (!root) return; leave(); root.remove(); root = null; bufs = {}; if (ctx) { ctx.close().catch(() => {}); ctx = null; } }
  };
})();
