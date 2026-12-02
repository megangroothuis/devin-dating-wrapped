/* Devin's Dating Wrapped 2026 — story engine + acts. */
(() => {
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const app = $('#app'), stage = $('#stage'), wipe = $('#wipe'), hint = $('#hint'), progress = $('#progress');
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const MEN = window.MEN, M = window.M;
const PAL_C1 = { heat: '#ff2d6f', lake: '#1fbf8f', afterdark: '#7a3cff', pink: '#ff2d6f', fire: '#e4002b' };

/* ---------- helpers ---------- */
const W = () => app.clientWidth;
const rnd = (a, b) => a + Math.random() * (b - a);
const words = (t, d0 = 0, step = .09) => t.split(' ').map((w, i) => `<span class="word" style="--d:${(d0 + i * step).toFixed(2)}s">${w}</span>`).join(' ');
const face = (m, o = {}) => `<div class="face ${o.cls || ''}" ${o.attr || ''}>${m.p ? `<img src="${m.p}" alt="${m.n}" draggable="false">` : `<div class="mono">${m.n[0]}</div>`}${o.cap === false ? '' : `<div class="cap">${m.n}${m.tag ? ' ' + m.tag : ''}${o.sub ? `<small>${o.sub}</small>` : ''}</div>`}</div>`;
const fmtDate = d => new Date(d + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

function countUp(c, el, to, o = {}) {
  const { dur = 1300, dec = 0, from = 0, suf = '', over = null, delay = 0 } = o;
  const legs = over != null ? [[from, over, dur * .7], [over, to, dur * .5]] : [[from, to, dur]];
  if (REDUCED) { el.textContent = to.toFixed(dec) + suf; return; }
  el.textContent = from.toFixed(dec) + suf;
  c.t(() => {
    let li = 0, t0 = performance.now();
    const step = now => {
      if (!c.alive) return;
      const [a, b, d] = legs[li];
      const p = Math.min(1, (now - t0) / d);
      el.textContent = (a + (b - a) * (li === 0 ? 1 - Math.pow(1 - p, 3) : ease(p))).toFixed(dec) + suf;
      if (p < 1) requestAnimationFrame(step);
      else if (++li < legs.length) { t0 = now; requestAnimationFrame(step); }
    };
    requestAnimationFrame(step);
  }, delay);
}

function burst(host, x, y, n = 18, colors = ['#c6f432', '#ff2d6f', '#ff9bd2', '#41b6e6', '#fff6ee']) {
  if (REDUCED) return;
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i');
    p.className = 'burst';
    p.style.left = x + 'px'; p.style.top = y + 'px';
    p.style.background = colors[i % colors.length];
    host.appendChild(p);
    const a = Math.random() * Math.PI * 2, r = rnd(60, 150);
    p.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: `translate(${Math.cos(a) * r - 5}px, ${Math.sin(a) * r - 5}px) scale(.2)`, opacity: 0 }], { duration: rnd(600, 1000), easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' }).onfinish = () => p.remove();
  }
}
function burstAt(el, host) {
  const a = el.getBoundingClientRect(), h = host.getBoundingClientRect();
  burst(host, a.left - h.left + a.width / 2, a.top - h.top + a.height / 2);
}
function shake(el) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }

/* quiz: opts = [{label, html?, right}] */
function quiz(el, c, host, opts, onRight, o = {}) {
  c.gate();
  const wrap = document.createElement('div');
  wrap.className = o.photo ? 'photo-opts' : 'opts';
  wrap.innerHTML = opts.map((op, i) => o.photo
    ? `<button class="face rise" style="--d:${.5 + i * .12}s" data-i="${i}" aria-label="${op.m.n}">${op.m.p ? `<img src="${op.m.p}" alt="">` : `<div class="mono">${op.m.n[0]}</div>`}<div class="cap">${op.m.n}</div></button>`
    : `<button class="opt rise" style="--d:${.5 + i * .12}s" data-i="${i}">${op.html || ''}<span>${op.label}</span></button>`).join('');
  host.appendChild(wrap);
  let solved = false;
  wrap.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || solved) return;
    const op = opts[+b.dataset.i];
    if (o.any || op.right) {
      solved = true;
      if (!o.any) b.classList.add('right');
      burstAt(b, el);
      onRight(b, op, wrap);
    } else {
      b.classList.add('wrong'); shake(b);
    }
  });
  return wrap;
}

/* ---------- engine ---------- */
const SL = [];
const S = (act, pal, fn, o = {}) => SL.push({ act, pal, fn, ...o });
let idx = -1, cur = null, ctx = null, busy = false;

function makeCtx() {
  const c = {
    alive: true, gated: false, timers: [], cleanups: [],
    t(fn, ms) { const id = setTimeout(() => c.alive && fn(), REDUCED ? Math.min(ms, 300) : ms); c.timers.push(id); return id; },
    gate() { c.gated = true; showHint(false); },
    done(ms = 300) { c.t(() => { c.gated = false; showHint(true); }, ms); },
    next() { go(idx + 1); },
    onKill(fn) { c.cleanups.push(fn); },
    kill() { c.alive = false; c.timers.forEach(clearTimeout); c.cleanups.forEach(f => f()); }
  };
  return c;
}
function setPal(p) { document.body.className = 'p-' + p; }
function showHint(on) { hint.classList.toggle('show', on); }
function buildProgress() {
  progress.innerHTML = Array.from({ length: 10 }, () => '<span><i></i></span>').join('');
}
function updateProgress() {
  const s = SL[idx];
  const inAct = SL.filter(x => x.act === s.act);
  const pos = inAct.indexOf(s);
  $$('span', progress).forEach((sp, i) => {
    const a = i + 1;
    sp.className = a < s.act ? 'done' : a === s.act ? 'on' : '';
    sp.firstChild.style.transform = `scaleX(${a < s.act ? 1 : a === s.act ? (pos + 1) / inAct.length : 0})`;
  });
}
function go(n, dir = 1) {
  if (busy || n < 0 || n >= SL.length) return;
  const s = SL[n];
  const prev = SL[idx];
  const actChange = !prev || prev.act !== s.act;
  busy = true;
  if (ctx) ctx.kill();
  const old = cur;
  const swap = () => {
    if (old) old.remove();
    idx = n;
    setPal(s.pal);
    const el = document.createElement('section');
    el.className = 'slide' + (s.top ? ' top' : '');
    stage.appendChild(el);
    cur = el; ctx = makeCtx();
    showHint(false);
    try { s.fn(el, ctx); } catch (err) { console.error(err); }
    if (!ctx.gated && !s.auto) ctx.t(() => { if (!ctx.gated) showHint(true); }, s.hint ?? 1800);
    updateProgress();
    busy = false;
  };
  if (actChange && old && dir > 0 && !REDUCED) {
    wipe.style.background = PAL_C1[s.pal] || '#ff2d6f';
    wipe.classList.remove('go'); void wipe.offsetWidth; wipe.classList.add('go');
    old.classList.add('leave');
    setTimeout(swap, 470);
  } else if (old) {
    old.classList.add(dir > 0 ? 'leave' : 'back-leave');
    setTimeout(swap, 230);
  } else swap();
}
function restart() { if (ctx) ctx.kill(); if (cur) cur.remove(); cur = null; idx = -1; busy = false; go(0); }

/* taps: left third = back, rest = next */
let down = null;
stage.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: Date.now() }; });
stage.addEventListener('pointerup', e => {
  if (!down) return;
  const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y) > 12;
  down = null;
  if (moved || e.target.closest('button, a, [data-ui]')) return;
  const r = app.getBoundingClientRect();
  if (e.clientX - r.left < r.width * .28) { if (idx > 0) go(idx - 1, -1); }
  else if (ctx && !ctx.gated) go(idx + 1);
  else if (ctx && ctx.gated) { const q = $('.opts, .photo-opts, [data-ui]', cur); if (q) shake(q); }
});
addEventListener('keydown', e => {
  if (e.key === 'ArrowRight' || e.key === ' ') { if (ctx && !ctx.gated) go(idx + 1); }
  if (e.key === 'ArrowLeft' && idx > 0) go(idx - 1, -1);
});
$('#mute').addEventListener('click', restart);

/* =================================================================
   ACT 1 — INTRO
   ================================================================= */
S(1, 'afterdark', el => {
  el.innerHTML = `<p class="h xl">${words("Devin, it's been a year.", .3, .14)}</p>`;
});

S(1, 'afterdark', (el, c) => {
  c.gate();
  const pics = MEN.filter(m => m.p);
  el.innerHTML = `<div class="center">
    <div class="stack" data-ui>${pics.map((m, i) => `<div class="face" data-i="${i}"><img src="${m.p}" alt="" draggable="false"></div>`).join('')}</div>
    <p class="h md rise" style="--d:1.6s;margin-top:calc(var(--u)*30)">Swipe right to begin.</p>
    <p class="small fade" style="--d:2.2s">(or just tap the cards)</p></div>`;
  const stack = $('.stack', el), cards = $$('.face', stack);
  const rest = cards.map((cd, i) => ({ r: rnd(-9, 9), x: rnd(-10, 10), y: rnd(-8, 8) }));
  cards.forEach((cd, i) => {
    const r = rest[i];
    cd.style.transform = `translate(${r.x}px,${r.y}px) rotate(${r.r}deg)`;
    if (!REDUCED) cd.animate([
      { transform: `translate(${rnd(-400, 400)}px, ${rnd(-700, 700)}px) rotate(${rnd(-90, 90)}deg)`, opacity: 0 },
      { transform: `translate(${r.x}px,${r.y}px) rotate(${r.r}deg)`, opacity: 1 }
    ], { duration: 900, delay: i * 90, easing: 'cubic-bezier(.2,.9,.25,1.1)', fill: 'backwards' });
  });
  const top = cards[cards.length - 1];
  let sx = null, sy = null, dx = 0, flung = false, pid = null;
  el.style.touchAction = 'none';
  el.style.userSelect = 'none';
  el.setAttribute('data-ui', '');
  const fling = () => {
    if (flung) return; flung = true;
    cards.forEach((cd, i) => {
      const a = Math.random() * Math.PI * 2;
      cd.animate([{ transform: cd.style.transform }, { transform: `translate(${Math.cos(a) * 900}px, ${Math.sin(a) * 1200}px) rotate(${rnd(-200, 200)}deg)`, opacity: .2 }],
        { duration: 800, delay: (cards.length - i) * 35, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' });
    });
    burst(el, W() / 2, el.clientHeight * .42, 26);
    c.t(() => c.next(), 1000);
  };
  const end = () => {
    if (sx == null) return;
    sx = null; pid = null;
    if (Math.abs(dx) > 40 || Math.abs(dx) < 8) fling();
    else { const r = rest[rest.length - 1]; top.style.transition = 'transform .3s'; top.style.transform = `translate(${r.x}px,${r.y}px) rotate(${r.r}deg)`; }
  };
  el.addEventListener('pointerdown', e => {
    if (flung || e.target.closest('#bar')) return;
    sx = e.clientX; sy = e.clientY; dx = 0; pid = e.pointerId;
    top.getAnimations().forEach(a => a.finish());
    top.style.transition = 'none';
    try { el.setPointerCapture(e.pointerId); } catch (_) {}
  });
  el.addEventListener('pointermove', e => {
    if (sx == null || flung || e.pointerId !== pid) return;
    dx = e.clientX - sx;
    top.style.transform = `translate(${dx}px, ${(e.clientY - sy) * .3}px) rotate(${dx / 12}deg)`;
    if (Math.abs(dx) > 110) end();
  });
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
  el.addEventListener('lostpointercapture', end);
}, { auto: true });

S(1, 'afterdark', el => {
  el.innerHTML = `
    <img src="img/chicago/chicago-skyline.svg" alt="" style="position:absolute;left:-8%;right:-8%;width:116%;bottom:0;z-index:-1;opacity:.9" class="unblur" >
    <p class="lead rise" style="margin:0">You put yourself out there.</p>
    <p class="lead rise" style="--d:.7s;margin-top:4px">A lot. Let's look back.</p>
    <p class="h xl mt" style="margin-bottom:28%">${words("Devin's Dating Wrapped", 1.6, .16)} <span class="word" style="--d:2.2s;color:var(--heart);text-shadow:var(--glow-heart)">2026</span></p>`;
}, { hint: 2800 });

/* =================================================================
   ACT 2 — THE VOLUME
   ================================================================= */
S(2, 'heat', el => { el.innerHTML = `<p class="h">${words('This year you went on a lot of dates.', .2, .1)}</p>`; });

S(2, 'heat', (el, c) => {
  el.innerHTML = `<p class="num" id="n">0</p><p class="unit rise" style="--d:.2s">dates.</p>
    <p class="lead rise" style="--d:1.6s">That's one every 12 days.</p>
    <div class="rise" style="--d:2.8s;display:flex;align-items:center;gap:12px;margin-top:calc(var(--u)*18)">
      <div style="width:56px;height:56px;flex:none">${face(M.brent, { cap: false, cls: '', attr: 'style="width:56px;height:56px;border-radius:50%"' })}</div>
      <p class="lead" style="margin:0">And Brent is still adding to the count.</p>
      <span class="chip pop" style="--d:3.6s;background:var(--lime);color:var(--midnight);font-weight:800">+1</span></div>`;
  countUp(c, $('#n', el), 31, { dur: 1400 });
});

S(2, 'heat', (el, c) => {
  el.innerHTML = `<p class="num" id="n">0</p><p class="unit rise" style="--d:.2s">men.</p>
    <div style="display:grid;grid-template-columns:repeat(6,1fr);gap:8px;margin-top:calc(var(--u)*26)">${MEN.map((m, i) =>
      `<div class="pop" style="--d:${(.4 + i * .06).toFixed(2)}s;aspect-ratio:1">${face(m, { cap: false, attr: 'style="width:100%;height:100%;border-radius:50%;box-shadow:none"' })}</div>`).join('')}</div>`;
  countUp(c, $('#n', el), 18, { dur: 1200 });
});

S(2, 'heat', el => { el.innerHTML = `<p class="h md">${words('But there was one name you kept coming back to.', .2, .09)}</p>`; });

S(2, 'pink', (el, c) => {
  el.innerHTML = `<p class="eyebrow rise">Let's see if you can guess</p><p class="h sm rise" style="--d:.15s">Which name made the roster the most?</p><div id="q"></div>`;
  quiz(el, c, $('#q', el), [{ label: 'Matt', right: true }, { label: 'Connor' }, { label: 'Michael' }], () => c.t(() => c.next(), 1100));
}, { auto: true });

S(2, 'heat', (el, c) => {
  const ms = [M.matt1, M.matt2, M.matt3];
  el.innerHTML = `<p class="h xl rise">Matt.</p><p class="unit rise" style="--d:.3s">Three of them.</p>
    <div style="position:relative;height:calc(var(--u)*230);margin-top:calc(var(--u)*18)">${ms.map((m, i) =>
      `<div class="drop" style="--d:${(.6 + i * .25).toFixed(2)}s;position:absolute;width:42%;aspect-ratio:3/4;left:${[0, 29, 58][i]}%;top:${[16, 0, 22][i]}px;transform:rotate(${[-8, 2, 9][i]}deg)">${face(m, { attr: 'style="width:100%;height:100%"', sub: m.from })}</div>`).join('')}</div>
    <p class="lead rise" style="--d:2s">At this point Matt isn't a name, it's a subscription.</p>`;
}, { hint: 2600 });

S(2, 'heat', el => { el.innerHTML = `<p class="h md">${words("Let's see what they looked like.", .2, .1)}</p>`; });

/* =================================================================
   ACT 3 — THE ROSTER
   ================================================================= */
S(3, 'lake', el => { el.innerHTML = `<p class="h md">${words("Before the full lineup, let's highlight some of the highs and lows.", .2, .07)}</p>`; });

S(3, 'lake', (el, c) => {
  el.innerHTML = `<p class="eyebrow rise">Quiz</p><p class="h sm rise" style="--d:.1s">Which man was your standout, in the worst way?</p><div id="q"></div><p class="lead" id="out" style="min-height:2.6em"></p>`;
  quiz(el, c, $('#q', el), [{ m: M.tanner, right: true }, { m: M.michael }, { m: M.bobby }], (b) => {
    const s = document.createElement('span');
    s.className = 'stamp red slam';
    s.style.cssText = 'position:absolute;top:35%;left:50%;translate:-50% 0;font-size:calc(var(--u)*30)';
    s.textContent = '2.2';
    b.appendChild(s);
    $('#out', el).innerHTML = `<span class="rise">Tanner it is.</span>`;
    c.done(700);
  }, { photo: true });
}, { auto: true });

S(3, 'pink', (el, c) => {
  el.innerHTML = `<div style="display:flex;gap:16px;align-items:flex-end">
      <div class="unblur" style="width:44%;aspect-ratio:3/4;flex:none">${face(M.tanner, { attr: 'style="width:100%;height:100%"' })}</div>
      <div><p class="h md rise" style="--d:.3s;font-size:calc(var(--u)*46)">Tanner.</p><p class="num md rise" style="--d:.6s;color:var(--star-red)" id="n">0</p><p class="small rise" style="--d:.8s;margin:0">out of 10</p></div></div>
    <p class="lead rise" style="--d:1.8s">He brought a backpack to a bar, on purpose, from his own home.</p>`;
  countUp(c, $('#n', el), 2.2, { dec: 1, dur: 900, delay: 600 });
}, { hint: 2600 });

S(3, 'pink', (el, c) => {
  el.innerHTML = `<p class="eyebrow rise">His opener was</p>
    <div class="bubble pop" style="--d:.4s;font-size:calc(var(--u)*24);font-weight:700">Are you a Disney adult?<b style="margin:6px 0 0">Tanner</b></div>
    <div style="display:flex;align-items:center;gap:18px;margin-top:calc(var(--u)*34)">
      <svg viewBox="0 0 100 100" width="96" height="96" class="pop" style="--d:1.2s;flex:none"><circle cx="50" cy="50" r="44" fill="none" stroke="currentColor" stroke-width="6"/><line x1="50" y1="50" x2="50" y2="22" stroke="currentColor" stroke-width="6" stroke-linecap="round"/><line id="hand" x1="50" y1="50" x2="50" y2="14" stroke="var(--star-red)" stroke-width="4" stroke-linecap="round" style="transform-origin:50px 50px"/></svg>
      <div><p class="lead rise" style="--d:1.4s;margin:0">It lasted one hour.</p><p class="h md rise" style="--d:2.4s">It felt like four.</p></div></div>`;
  if (!REDUCED) $('#hand', el).animate([{ transform: 'rotate(0)' }, { transform: 'rotate(1440deg)' }], { duration: 2600, delay: 1500, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
}, { hint: 3200 });

S(3, 'lake', el => {
  const rows = [
    [M.michael, '3.9', 'Told you to dress casual. For the Kerryman.'],
    [M.bobby, '4.8', 'Insists on Bob.'],
    [M.carter, '', `“you okay to split the cheque?” Sent before the date even started. Yes, he spelled check like that.`]
  ];
  el.innerHTML = `<p class="eyebrow rise">Honorable mentions</p><p class="h md rise" style="--d:.1s">The lows</p>
    <div style="display:grid;gap:12px;margin-top:calc(var(--u)*20)">${rows.map(([m, r, q], i) =>
      `<div class="rise" style="--d:${(.5 + i * .55).toFixed(2)}s;display:grid;grid-template-columns:64px 1fr;gap:12px;align-items:center;padding:10px;border-radius:var(--r-md);background:var(--track)">
        <div style="width:64px;height:80px">${face(m, { cap: false, attr: 'style="width:100%;height:100%;border-radius:12px;box-shadow:none"' })}</div>
        <div><b style="font:800 calc(var(--u)*20)/1 var(--font-display)">${m.n}</b>${r ? ` <span class="chip" style="background:var(--midnight);color:var(--cream);margin-left:6px">${r}</span>` : ''}<p class="small" style="margin-top:6px;opacity:1">${q}</p></div></div>`).join('')}</div>`;
}, { hint: 3000 });

S(3, 'pink', el => {
  const tall = [M.connor, M.brian, M.carl];
  el.className += ' top';
  el.innerHTML = `<p class="h md rise">And by highs, we mean heights.</p>
    <p class="lead rise" style="--d:.8s">We know you wanted the other kind of high. We'll get to that later.</p>
    <div style="position:absolute;left:0;right:0;bottom:0;height:52%;display:flex;align-items:flex-end;justify-content:center;gap:10px;padding:0 18px">${tall.map((m, i) =>
      `<div class="tallg" style="flex:1;height:100%;position:relative;transform:translateY(105%);animation:rise-up 1.1s var(--spring) ${1.8 + i * .3}s forwards">
        ${face(m, { attr: 'style="width:100%;height:100%;border-radius:18px 18px 0 0"', sub: m.note || m.from })}
        <span class="chip" style="position:absolute;top:10px;left:50%;translate:-50% 0;background:var(--lime);color:var(--midnight);font-weight:800;font-size:calc(var(--u)*15)">6'5"</span></div>`).join('')}</div>
    <style>@keyframes rise-up{to{transform:none}}</style>`;
}, { hint: 3400 });

S(3, 'lake', el => { el.innerHTML = `<p class="h md">${words("Now let's see everyone.", .2, .12)}</p>`; });

S(3, 'lake', (el, c) => {
  el.className += ' top';
  el.innerHTML = `<p class="eyebrow rise">Here's everyone.</p><p class="h sm rise" style="--d:.1s">Now let's see how they ranked.</p>
    <div class="seg rise" style="--d:.3s" data-ui><button data-s="date" class="on">Date</button><button data-s="height">Height</button><button data-s="rating">Rating</button><button data-s="dates"># Dates</button></div>
    <div class="grid18" data-ui></div>`;
  const grid = $('.grid18', el);
  const cols = 5, gap = 6;
  const gw = el.clientWidth - parseFloat(getComputedStyle(el).paddingLeft) * 2;
  const tw = (gw - gap * (cols - 1)) / cols, th = tw * 1.28;
  grid.style.height = (Math.ceil(MEN.length / cols) * (th + gap)) + 'px';
  const tiles = MEN.map((m, i) => {
    const t = document.createElement('div');
    t.className = 'tile';
    t.style.width = tw + 'px'; t.style.height = th + 'px';
    t.innerHTML = face(m, { attr: '' }) + `<span class="stat"></span>`;
    grid.appendChild(t);
    if (!REDUCED) t.animate([{ transform: `translate(${rnd(-300, 300)}px, ${rnd(300, 700)}px) rotate(${rnd(-40, 40)}deg)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 900, delay: 300 + i * 45, easing: 'cubic-bezier(.2,.9,.25,1.05)', fill: 'backwards' });
    return { t, m };
  });
  const sorts = {
    date: [(a, b) => a.d.localeCompare(b.d), m => fmtDate(m.d)],
    height: [(a, b) => b.h - a.h, m => m.hs],
    rating: [(a, b) => b.r - a.r, m => m.r.toFixed(1)],
    dates: [(a, b) => b.nd - a.nd || b.r - a.r, m => m.nd + (m.k === 'brent' ? '+' : '')]
  };
  const place = key => {
    const [cmp, lab] = sorts[key];
    const order = [...tiles].sort((x, y) => cmp(x.m, y.m));
    order.forEach(({ t, m }, i) => {
      t.style.left = (i % cols) * (tw + gap) + 'px';
      t.style.top = Math.floor(i / cols) * (th + gap) + 'px';
      t.style.zIndex = 20 - i;
      $('.stat', t).textContent = lab(m);
    });
  };
  place('date');
  $('.seg', el).addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    $$('.seg button', el).forEach(x => x.classList.toggle('on', x === b));
    tiles.forEach(({ t }) => t.animate([{ transform: 'scale(1)' }, { transform: 'scale(.86) rotate(-3deg)' }, { transform: 'scale(1)' }], { duration: 800, easing: 'ease-in-out' }));
    place(b.dataset.s);
  });
}, { hint: 3500 });

S(3, 'lake', el => { el.innerHTML = `<p class="h md">${words('Good lineup. But where did you take them?', .2, .1)}</p>`; });

/* =================================================================
   ACT 4 — WHERE
   ================================================================= */
S(4, 'heat', (el, c) => {
  el.innerHTML = `<p class="eyebrow rise">You tried</p><p class="num" id="n">0</p><p class="unit rise" style="--d:.2s">different first-date spots.</p>
    <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:calc(var(--u)*22)">${window.SPOTS.map((s, i) =>
      `<span class="chip pop" style="--d:${(.6 + i * .07).toFixed(2)}s;transform:rotate(${rnd(-4, 4).toFixed(1)}deg)${s === 'Kerryman' ? ';background:var(--midnight);color:var(--cream)' : ''}">${s}</span>`).join('')}</div>`;
  countUp(c, $('#n', el), 19, { dur: 1400 });
}, { hint: 2800 });

S(4, 'heat', (el, c) => {
  el.innerHTML = `<p class="num" id="n">0</p><p class="lead rise" style="--d:.2s;margin-top:8px">dates went well enough to make it to a second location.</p>
    <div style="display:grid;gap:6px;margin-top:calc(var(--u)*18)">${window.SECOND.map(([a, b], i) =>
      `<div class="rise" style="--d:${(.8 + i * .12).toFixed(2)}s;display:flex;align-items:center;gap:8px;font:600 calc(var(--u)*14)/1.2 var(--font-sans)"><span class="chip">${a}</span><svg width="22" height="12" viewBox="0 0 22 12"><path d="M1 6h18m-5-5 5 5-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span class="chip" style="background:var(--midnight);color:var(--cream)">${b}</span></div>`).join('')}</div>`;
  countUp(c, $('#n', el), 7, { dur: 900 });
}, { hint: 2600 });

S(4, 'afterdark', el => {
  el.innerHTML = `<p class="eyebrow rise">And</p><p class="num pop" style="--d:.2s">0</p><p class="unit rise" style="--d:.5s">made it to a third.</p><p class="lead rise" style="--d:1.4s">Nobody earned the after-after.</p>`;
});

S(4, 'afterdark', (el, c) => globeSlide(el, c), { auto: true });

S(4, 'lake', el => {
  const regulars = [M.mitch, M.michael, M.connor, M.carl, M.reid];
  el.innerHTML = `<p class="eyebrow rise">But you kept coming back to one.</p><p class="h xl rise" style="--d:.2s">Kerryman.</p>
    <p class="unit rise" style="--d:.5s">5 first dates.</p>
    <div style="display:flex;gap:8px;margin-top:calc(var(--u)*22)">${regulars.map((m, i) =>
      `<div class="drop" style="--d:${(.9 + i * .18).toFixed(2)}s;flex:1;aspect-ratio:3/4">${face(m, { cls: 'xs', attr: 'style="width:100%;height:100%;border-radius:12px"' })}</div>`).join('')}</div>
    <p class="lead rise" style="--d:2.3s">At this point Kerryman should name a barstool after you.</p>`;
}, { hint: 3200 });

S(4, 'pink', el => {
  const row = (m, place, score, lines, i) => `
    <div class="rise" style="--d:${(.4 + i * .9).toFixed(1)}s;display:grid;grid-template-columns:38% 1fr;gap:12px;align-items:center;padding:10px;border-radius:var(--r-md);background:var(--track);margin-top:${i ? 12 : 0}px">
      <div style="aspect-ratio:3/4;position:relative">${face(m, { attr: 'style="width:100%;height:100%;border-radius:12px"', sub: place })}
        <span class="chip" style="position:absolute;top:8px;left:8px;background:var(--lime);color:var(--midnight);font:800 calc(var(--u)*18)/1 var(--font-display)">${score}</span></div>
      <div>${lines}</div></div>`;
  el.innerHTML = `<p class="eyebrow rise">You even went international</p><p class="h md rise" style="--d:.1s;margin-bottom:calc(var(--u)*14)">The internationals</p>
    ${row(M.conor, 'Dublin, Ireland', '8.7', `<p class="small" style="margin:0;opacity:1">You landed in Dublin at 8am and stayed out with him until midnight. A doctor from Kildare, and the year's only first-date kiss.</p><p class="rise" style="--d:1.4s;margin:6px 0 0;font:800 calc(var(--u)*14)/1.25 var(--font-display);color:var(--midnight);background:var(--heart);padding:5px 8px;border-radius:8px;box-shadow:0 0 24px rgba(255,45,111,.5)">And wait, why did you ghost this man again??</p>`, 0)}
    ${row(M.moritz, 'Germany', '8.4', `<p class="small" style="margin:0;opacity:1">In your words:</p><p style="margin:4px 0 0;font:800 calc(var(--u)*16)/1.2 var(--font-display)">Poor cook.<br>Bad kisser.<br>Can't speak English.</p><p class="rise" style="--d:2.4s;margin:6px 0 0;font:800 calc(var(--u)*14)/1.25 var(--font-display);color:var(--midnight);background:var(--heart);padding:5px 8px;border-radius:8px;box-shadow:0 0 24px rgba(255,45,111,.5)">We're all left wondering how he still earned an 8.4.</p>`, 1)}`;
}, { hint: 3600 });

function globeSlide(el, c) {
  c.gate();
  const size = Math.min(W() - 40, 360);
  el.innerHTML = `<p class="h md rise center" style="position:absolute;top:calc(env(safe-area-inset-top) + 70px);left:24px;right:24px">But you kept coming back to one.</p>
    <div style="position:relative;width:${size}px;height:${size}px;margin:40px auto 0">
      <canvas width="${size * 2}" height="${size * 2}" style="width:${size}px;height:${size}px;position:absolute;inset:0;transition:opacity .8s;border-radius:50%"></canvas>
      <div id="cap" class="chip" style="position:absolute;left:50%;bottom:-8px;translate:-50% 0;opacity:0;transition:opacity .4s;background:var(--cream);color:var(--midnight);white-space:nowrap"></div>
      <div id="map" style="position:absolute;inset:-20px;opacity:0;transition:opacity .8s"></div>
    </div>`;
  const cv = $('canvas', el), g = cv.getContext('2d'), cap = $('#cap', el), mapEl = $('#map', el);
  const say = t => { cap.textContent = t; cap.style.opacity = t ? 1 : 0; };
  const showMap = () => {
    cv.style.opacity = 0; say('');
    mapEl.innerHTML = riverNorth();
    mapEl.style.opacity = 1;
    const pin = $('#pin', mapEl);
    if (!REDUCED) pin.animate([{ transform: 'translateY(-260px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1, offset: .7 }, { transform: 'translateY(-14px)' }, { transform: 'translateY(0)' }], { duration: 1000, delay: 500, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'backwards' });
    c.t(() => { burstAt(pin, el); burst(el, W() / 2, el.clientHeight / 2, 26); }, 1450);
    c.t(() => c.next(), 2800);
  };
  if (!window.d3 || !window.topojson || REDUCED) { showMap(); return; }
  const land = topojson.feature(LAND, LAND.objects.land);
  const R = size * .46;
  const proj = d3.geoOrthographic().translate([size, size]).scale(R * 2).clipAngle(90).precision(.5);
  const path = d3.geoPath(proj, g);
  const grat = d3.geoGraticule10();
  const DUB = [-6.26, 53.35], CHI = [-87.63, 41.89];
  const keys = [
    { t: 0, at: [100, 10], k: 1, say: '' },
    { t: 2.4, at: DUB, k: 1.25, say: 'Dublin. You even dated internationally.' },
    { t: 3.8, at: DUB, k: 1.25, say: 'Dublin. You even dated internationally.' },
    { t: 5.4, at: CHI, k: 1.35, say: 'North America' },
    { t: 6.2, at: CHI, k: 3, say: 'Chicago' },
    { t: 7.2, at: CHI, k: 14, say: 'River North' }
  ];
  const start = performance.now();
  let raf;
  const frame = now => {
    if (!c.alive) return;
    const t = (now - start) / 1000;
    let i = keys.findIndex(k => k.t > t) - 1;
    if (i < 0) i = t < keys[0].t ? 0 : keys.length - 2;
    const a = keys[i], b = keys[i + 1] || a;
    const p = b.t > a.t ? ease(Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t)))) : 1;
    const ll = d3.geoInterpolate(a.at, b.at)(p);
    const k = a.k + (b.k - a.k) * p;
    proj.rotate([-ll[0], -ll[1]]).scale(R * 2 * k);
    g.clearRect(0, 0, size * 2, size * 2);
    const glow = g.createRadialGradient(size * .8, size * .7, 0, size, size, R * 2.2);
    glow.addColorStop(0, '#7a3cff'); glow.addColorStop(.7, '#2a1450'); glow.addColorStop(1, '#0b0a0f');
    g.beginPath(); path({ type: 'Sphere' }); g.fillStyle = glow; g.fill();
    g.beginPath(); path(grat); g.strokeStyle = 'rgba(255,246,238,.12)'; g.lineWidth = 1.5; g.stroke();
    g.beginPath(); path(land); g.fillStyle = 'rgba(255,155,210,.92)'; g.fill();
    for (const [pt, col] of [[DUB, '#c6f432'], [CHI, '#ff2d6f']]) {
      const xy = proj(pt);
      const vis = d3.geoDistance(pt, [-proj.rotate()[0], -proj.rotate()[1]]) < 1.5;
      if (xy && vis) { g.beginPath(); g.arc(xy[0], xy[1], 9 + 4 * Math.sin(now / 160), 0, 7); g.fillStyle = col; g.shadowColor = col; g.shadowBlur = 24; g.fill(); g.shadowBlur = 0; }
    }
    const want = (t >= 2.2 && t < 4.4) ? keys[1].say : t >= 4.6 && t < 6 ? 'North America' : t >= 6 && t < 6.9 ? 'Chicago' : t >= 6.9 ? 'River North' : '';
    if (cap.textContent !== want) say(want);
    if (t < 7.3) raf = requestAnimationFrame(frame); else showMap();
  };
  raf = requestAnimationFrame(frame);
  c.onKill(() => cancelAnimationFrame(raf));
}
function riverNorth() {
  return `<svg viewBox="0 0 400 400" style="width:100%;height:100%;overflow:visible">
    <defs><filter id="sb"><feGaussianBlur stdDeviation="6"/></filter></defs>
    <rect x="10" y="10" width="380" height="380" rx="40" fill="rgba(255,246,238,.06)"/>
    <g stroke="rgba(255,246,238,.28)" stroke-width="3">
      ${[60, 110, 160, 210, 260, 310, 360].map(x => `<line x1="${x}" y1="20" x2="${x}" y2="300"/>`).join('')}
      ${[50, 95, 140, 185, 230, 270].map(y => `<line x1="20" y1="${y}" x2="380" y2="${y}"/>`).join('')}
    </g>
    <line x1="210" y1="20" x2="210" y2="300" stroke="rgba(255,246,238,.6)" stroke-width="5"/>
    <path d="M-10 330 C 90 300 170 340 250 318 S 360 300 410 320 L410 420 L-10 420 Z" fill="#41b6e6" opacity=".85" filter="url(#sb)"/>
    <text x="218" y="40" fill="#fff6ee" font-family="DM Sans" font-weight="700" font-size="13" opacity=".8">N Clark St</text>
    <text x="26" y="88" fill="#fff6ee" font-family="DM Sans" font-size="12" opacity=".6">W Erie St</text>
    <text x="26" y="178" fill="#fff6ee" font-family="DM Sans" font-size="12" opacity=".6">W Huron St</text>
    <text x="40" y="362" fill="#0b0a0f" font-family="DM Sans" font-weight="700" font-size="14">Chicago River</text>
    <text x="372" y="262" text-anchor="end" fill="#fff6ee" font-family="Bricolage Grotesque, Arial Black, sans-serif" font-weight="800" font-size="20" opacity=".9">RIVER NORTH</text>
    <g id="pin" transform-origin="210 120"><circle cx="210" cy="140" r="34" fill="#ff2d6f" opacity=".5" filter="url(#sb)"/>
      <path d="M210 150 C 190 120 182 108 182 92 a28 28 0 1 1 56 0 c0 16 -8 28 -28 58z" fill="#ff2d6f" stroke="#fff6ee" stroke-width="4"/>
      <circle cx="210" cy="92" r="10" fill="#fff6ee"/></g>
    <text x="210" y="190" text-anchor="middle" fill="#fff6ee" font-family="Bricolage Grotesque, Arial Black, sans-serif" font-weight="800" font-size="20">Kerryman</text>
  </svg>`;
}

/* =================================================================
   ACT 5 — WHEN
   ================================================================= */
S(5, 'heat', el => { el.innerHTML = `<p class="h md">${words('Some months were quiet. Others were not.', .2, .1)}</p>`; });

const MON = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
function barsHTML(vals, { show = false, hot = [], tie = [] } = {}) {
  return `<div class="bars">${vals.map((v, i) => `<div class="b${hot.includes(i) ? ' hot' : ''}${tie.includes(i) ? ' tie' : ''}"><em style="${show ? `bottom:calc(${v / 4 * 82}% + 24px);opacity:1` : ''}">${v}</em><i style="height:${show ? `calc(${v / 4 * 82}% + 4px)` : '4px'}"></i><span>${MON[i]}</span></div>`).join('')}</div>`;
}
S(5, 'heat', (el, c) => {
  el.innerHTML = `<p class="eyebrow rise">Quiz</p><p class="h sm rise" style="--d:.1s">Which month was your sluttiest?</p>${barsHTML(window.MONTHS)}<div id="q"></div><p class="lead" id="out" style="min-height:1.4em;margin-top:10px"></p>`;
  const opts = quiz(el, c, $('#q', el), [{ label: 'February' }, { label: 'July' }, { label: 'October' }], (b, op, wrap) => {
    if (op.label === 'October') b.classList.add('wrong'); else b.classList.add('right');
    wrap.style.display = 'none';
    const bars = $$('.bars .b', el);
    window.MONTHS.forEach((v, i) => {
      const bi = bars[i];
      bi.querySelector('i').style.height = `calc(${v / 4 * 82}% + 4px)`;
      const em = bi.querySelector('em'); em.style.bottom = `calc(${v / 4 * 82}% + 24px)`; em.style.opacity = 1;
    });
    c.t(() => { bars[1].classList.add('tie'); bars[6].classList.add('tie'); }, 900);
    $('#out', el).innerHTML = `<span class="rise" style="--d:1s">${op.label === 'October' ? 'Not even close.' : 'Correct, and also wrong.'} February and July tied at 4.</span>`;
    c.done(1600);
  }, { any: true });
  opts.style.gridTemplateColumns = 'repeat(3,1fr)';
  $$('.opt', opts).forEach(o => { o.style.justifyContent = 'center'; o.style.fontSize = 'calc(var(--u)*16)'; o.style.padding = '14px 6px'; });
}, { auto: true });

S(5, 'fire', (el, c) => {
  el.innerHTML = `${barsHTML(window.MONTHS, { show: true, hot: [6] })}
    <p class="h xl rise" style="--d:.4s;margin-top:calc(var(--u)*14)">July.</p>
    <p class="unit rise" style="--d:.7s">3 first dates in 8 days.</p>
    <div class="rise" style="--d:1.2s;display:flex;gap:6px;margin-top:calc(var(--u)*16)">${[['Tue 21', M.evan], ['Tue 28', M.carl], ['Wed 29', M.tanner]].map(([d, m], i) =>
      `<div class="pop" style="--d:${(1.4 + i * .3).toFixed(1)}s;flex:1;padding:10px;border-radius:14px;background:var(--midnight);color:var(--cream);text-align:center;box-shadow:0 0 30px rgba(228,0,43,.6)"><b style="font:800 calc(var(--u)*18)/1 var(--font-display)">${d}</b><div class="small" style="margin-top:4px">${m.n}</div></div>`).join('')}</div>
    <p class="lead rise" style="--d:2.4s">Two Tuesdays and a Wednesday.</p>`;
  if (!REDUCED) {
    const host = el;
    const spawn = () => {
      const f = document.createElement('i');
      const b = $$('.bars .b', el)[6].getBoundingClientRect(), h = el.getBoundingClientRect();
      f.className = 'burst';
      Object.assign(f.style, { left: (b.left - h.left + rnd(0, b.width)) + 'px', top: (b.bottom - h.top - rnd(10, b.height * .9)) + 'px', width: '14px', height: '14px', background: ['#ff8a1f', '#e4002b', '#ffd27a'][Math.floor(rnd(0, 3))], filter: 'blur(3px)' });
      host.appendChild(f);
      f.animate([{ transform: 'translateY(0) scale(1)', opacity: 1 }, { transform: `translate(${rnd(-14, 14)}px, -${rnd(50, 110)}px) scale(.2)`, opacity: 0 }], { duration: rnd(700, 1200), easing: 'ease-out' }).onfinish = () => f.remove();
    };
    const iv = setInterval(spawn, 70);
    c.onKill(() => clearInterval(iv));
  }
}, { hint: 3200 });

S(5, 'fire', el => { el.innerHTML = `<p class="h">${words("Hot girl summer wasn't a vibe.", .2, .1)}</p><p class="h mt" style="color:var(--midnight)">${words('It was a schedule.', 1, .14)}</p>`; });

S(5, 'heat', el => {
  const q = [[0, 'January', 'New year, who dis.'], [5, 'June', 'The Moritz era.'], [7, 'August', 'Still recovering from the backpack.'], [10, 'November', 'Zero first dates. Wonder why. (Brent.)']];
  el.innerHTML = `<p class="eyebrow rise">The quiet months</p><p class="h md rise" style="--d:.1s">Four months of zero.</p>
    <div style="display:grid;gap:10px;margin-top:calc(var(--u)*20)">${q.map(([i, m, t], k) =>
      `<div class="drop" style="--d:${(.5 + k * .35).toFixed(2)}s;display:grid;grid-template-columns:48px 1fr;gap:12px;align-items:center;padding:12px;border-radius:var(--r-md);background:var(--track)">
        <b style="font:800 calc(var(--u)*40)/1 var(--font-display);text-align:center">0</b>
        <div><b style="font:800 calc(var(--u)*18)/1 var(--font-display)">${m}</b><p class="small" style="margin-top:4px;opacity:1">${t}</p></div></div>`).join('')}</div>`;
}, { hint: 3000 });

S(5, 'pink', (el, c) => {
  const days = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
  const reel = Array.from({ length: 5 }, () => days).flat().concat(['MON', 'TUE']);
  el.innerHTML = `<p class="eyebrow rise">Bonus stat</p><p class="num md" id="n">0</p><p class="lead rise" style="--d:.2s;margin-top:6px">of your 18 first dates were on a Tuesday.</p>
    <div class="reel"><div id="r">${reel.map(d => `<div>${d}</div>`).join('')}</div></div>
    <p class="h md rise" style="--d:3.6s;margin-top:calc(var(--u)*22)">Tuesday is your Friday.</p>`;
  countUp(c, $('#n', el), 7, { dur: 900 });
  const r = $('#r', el), rowH = $('.reel', el).clientHeight;
  const target = (reel.length - 1) * rowH;
  if (REDUCED) r.style.transform = `translateY(-${target}px)`;
  else r.animate([{ transform: 'translateY(0)' }, { transform: `translateY(-${target}px)` }], { duration: 2600, delay: 700, easing: 'cubic-bezier(.15,.6,.2,1.04)', fill: 'forwards' });
  c.t(() => { const last = r.lastElementChild; last.style.color = 'var(--heart)'; burstAt($('.reel', el), el); }, 3300);
}, { hint: 4200 });

S(5, 'heat', el => { el.innerHTML = `<p class="h md">${words('So how were you finding these men?', .2, .1)}</p>`; });

/* =================================================================
   ACT 6 — HOW YOU MET
   ================================================================= */
S(6, 'afterdark', el => {
  el.innerHTML = `<p class="h xl">${words('To Hinge or not to Hinge.', .2, .14)}</p>
    <svg viewBox="0 0 300 300" class="unblur" style="--d:1s;width:72%;margin:calc(var(--u)*18) auto 0;display:block;overflow:visible">
      <defs><filter id="gl"><feGaussianBlur stdDeviation="14"/></filter></defs>
      <path d="M270 300 C 250 240 220 200 190 170 L 168 150" stroke="#fff6ee" stroke-opacity=".18" stroke-width="46" stroke-linecap="round" fill="none"/>
      <g style="transform-origin:150px 120px;animation:yorick 3.6s ease-in-out infinite alternate">
        <rect x="100" y="30" width="100" height="180" rx="20" fill="#ff2d6f" filter="url(#gl)" opacity=".7"/>
        <rect x="100" y="30" width="100" height="180" rx="20" fill="#0b0a0f" stroke="#fff6ee" stroke-width="5"/>
        <rect x="110" y="46" width="80" height="150" rx="10" fill="#7a3cff"/>
        <path d="M150 150 C 115 125 118 95 136 95 c 8 0 12 5 14 10 c 2 -5 6 -10 14 -10 c 18 0 21 30 -14 55z" fill="#ff2d6f" stroke="#fff6ee" stroke-width="3"/>
        <ellipse cx="168" cy="200" rx="26" ry="16" fill="#fff6ee" opacity=".22"/>
      </g>
    </svg>
    <style>@keyframes yorick{from{transform:rotate(-8deg)}to{transform:rotate(6deg) translateY(-6px)}}</style>`;
}, { hint: 2600 });

S(6, 'lake', (el, c) => {
  c.gate();
  el.innerHTML = `<p class="eyebrow rise">Quiz</p><p class="h sm rise" style="--d:.1s">What percent of your men came from Hinge?</p>
    <p class="small rise" style="--d:.3s">Drag around the circle to set your guess, then let go.</p>
    <div data-ui id="pw" class="pop" style="--d:.5s;position:relative;width:min(72vw,280px);aspect-ratio:1;margin:calc(var(--u)*22) auto 0;touch-action:none;cursor:grab">
      <div id="pie" style="position:absolute;inset:0;border-radius:50%;background:conic-gradient(var(--heart) 0%, var(--track) 0);box-shadow:0 0 50px rgba(255,45,111,.35)"></div>
      <div style="position:absolute;inset:18%;border-radius:50%;background:var(--lake);display:grid;place-items:center"><b id="pct" style="font:800 calc(var(--u)*56)/1 var(--font-display);letter-spacing:-.03em">0%</b></div>
    </div><p class="lead center" id="out" style="min-height:2.6em"></p>`;
  const pw = $('#pw', el), pie = $('#pie', el), pct = $('#pct', el);
  let val = 0, dragging = false, locked = false;
  const set = v => { val = v; pie.style.background = `conic-gradient(var(--heart) ${v}%, var(--track) 0)`; pct.textContent = Math.round(v) + '%'; };
  const fromEv = e => { const r = pw.getBoundingClientRect(); let a = Math.atan2(e.clientX - (r.left + r.width / 2), -(e.clientY - (r.top + r.height / 2))); if (a < 0) a += Math.PI * 2; return a / (Math.PI * 2) * 100; };
  pw.addEventListener('pointerdown', e => { if (locked) return; dragging = true; pw.setPointerCapture(e.pointerId); set(fromEv(e)); });
  pw.addEventListener('pointermove', e => { if (dragging) set(fromEv(e)); });
  pw.addEventListener('pointerup', () => {
    if (!dragging || locked) return; dragging = false; locked = true;
    const guess = Math.round(val), diff = Math.abs(guess - 83);
    pie.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(720deg)' }], { duration: REDUCED ? 1 : 1100, easing: 'cubic-bezier(.3,0,.2,1)' });
    const t0 = performance.now(), from = val;
    const step = now => { const p = Math.min(1, (now - t0) / 1100); set(from + (83 - from) * ease(p)); if (p < 1 && c.alive) requestAnimationFrame(step); };
    requestAnimationFrame(step);
    c.t(() => {
      if (diff <= 8) { burstAt(pw, el); $('#out', el).innerHTML = `You guessed ${guess}%. Scarily close.`; }
      else if (diff >= 25) { shake(pw); $('#out', el).innerHTML = `You guessed ${guess}%. Way off. Your phone knows you better than you do.`; }
      else $('#out', el).innerHTML = `You guessed ${guess}%. Not bad.`;
      c.done(400);
    }, 1150);
  });
}, { auto: true });

S(6, 'lake', (el, c) => {
  const notes = ['New like', 'You have a match', "It's your turn", 'New like', 'He sent a rose', 'New match', 'New like', "It's your turn", 'You have a match', 'New like', 'Someone likes your prompt', 'New like', 'New match', "It's your turn", 'New like'];
  el.innerHTML = `<div style="display:flex;gap:16px;align-items:center">
      <div style="flex:1"><p class="num md" id="n" style="font-size:calc(var(--u)*96)">0%</p><p class="unit rise" style="--d:.3s;font-size:calc(var(--u)*20)">15 of 18 came from Hinge.</p></div>
      <div id="ph" style="width:38%;aspect-ratio:9/18;border-radius:26px;background:var(--midnight);border:4px solid var(--cream);padding:22px 6px 6px;position:relative;overflow:hidden;flex:none">
        ${notes.map((t, i) => `<div class="drop" style="--d:${(.9 + i * .14).toFixed(2)}s;margin-top:${i ? -19 : 0}px;padding:6px 8px;border-radius:10px;background:rgba(255,246,238,.94);color:var(--midnight);font:600 9px/1.2 var(--font-sans);box-shadow:0 4px 10px rgba(0,0,0,.3);position:relative;z-index:${i}">${t}</div>`).join('')}
      </div></div>
    <p class="lead rise" style="--d:3.4s">Your phone did most of the work.</p>`;
  countUp(c, $('#n', el), 83, { dur: 1300, suf: '%' });
  if (!REDUCED) $('#ph', el).animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-3deg)' }, { transform: 'rotate(3deg)' }, { transform: 'rotate(0)' }], { duration: 160, iterations: 14, delay: 900 });
}, { hint: 3800 });

S(6, 'lake', (el, c) => {
  el.innerHTML = `<p class="eyebrow rise">Your friends set you up twice.</p>
    <div style="display:flex;gap:10px;margin-top:6px">${[M.mitch, M.moritz].map((m, i) => `<div class="pop" style="--d:${.3 + i * .25}s;flex:1;aspect-ratio:3/4">${face(m, { attr: 'style="width:100%;height:100%"' })}</div>`).join('')}</div>
    <p class="h md rise" style="--d:.9s;margin-top:calc(var(--u)*14)">Mitch &amp; Moritz.</p>
    <div style="display:grid;gap:10px;margin-top:calc(var(--u)*18)">
      ${[['Setups', 7.4, 'var(--midnight)', 'var(--cream)'], ['Hinge', 6.4, 'var(--track)', 'inherit']].map(([l, v, bg, fg], i) => `
      <div class="rise" style="--d:${1.4 + i * .2}s"><div style="display:flex;justify-content:space-between;font:700 calc(var(--u)*15)/1 var(--font-display);margin-bottom:5px"><span>${l} averaged</span><span>${v}</span></div>
      <div style="height:16px;border-radius:99px;background:var(--track)"><div class="grow" style="height:100%;width:${v * 10}%;border-radius:99px;background:${bg};transform-origin:left;animation:growx 1.2s var(--ease) ${1.6 + i * .2}s both"></div></div></div>`).join('')}
    </div><style>@keyframes growx{from{transform:scaleX(0)}}</style>`;
}, { hint: 3000 });

S(6, 'afterdark', (el, c) => {
  el.innerHTML = `<p class="eyebrow rise">And the one man you met in the wild</p><p class="small rise" style="--d:.2s;margin-top:-4px">(Mary Jo McGuire's)</p>
    <div style="display:flex;gap:16px;align-items:flex-end;margin-top:calc(var(--u)*14)">
      <div class="unblur" style="--d:.4s;width:46%;aspect-ratio:3/4;flex:none">${face(M.evan, { attr: 'style="width:100%;height:100%;box-shadow:var(--glow-heart)"' })}</div>
      <div><p class="num md" id="n" style="color:var(--heart);text-shadow:var(--glow-heart)">0</p><p class="small rise" style="--d:1s">your highest score of the year.</p></div></div>
    <p class="lead rise" style="--d:3s">…but he turned out to have commitment issues.</p>`;
  countUp(c, $('#n', el), 8.7, { dec: 1, dur: 1200, delay: 500 });
}, { hint: 3800 });

S(6, 'pink', el => {
  const paw = `<svg viewBox="0 0 40 40" width="34" height="34"><g fill="currentColor"><ellipse cx="20" cy="27" rx="9" ry="8"/><circle cx="9" cy="16" r="4.5"/><circle cx="16" cy="9" r="4.5"/><circle cx="24" cy="9" r="4.5"/><circle cx="31" cy="16" r="4.5"/></g></svg>`;
  el.innerHTML = `<p class="h">${words('So, maybe let Petco take it from here.', .2, .11)}</p>
    <div style="position:relative;height:120px;margin-top:calc(var(--u)*30)">${Array.from({ length: 7 }, (_, i) =>
      `<span class="pop" style="--d:${(1.2 + i * .22).toFixed(2)}s;position:absolute;left:${4 + i * 13}%;top:${i % 2 ? 50 : 10}px;transform:rotate(80deg)">${paw}</span>`).join('')}</div>`;
}, { hint: 3000 });

S(6, 'lake', el => { el.innerHTML = `<p class="h md">${words('Wherever you found them, you certainly had a type.', .2, .09)}</p><p class="h md mt" style="color:var(--cream)">${words('Several, actually.', 1.4, .14)}</p>`; });

/* =================================================================
   ACT 7 — YOUR TASTE
   ================================================================= */
S(7, 'afterdark', (el, c) => {
  const top3 = ['Midwest White Bread', 'Checks the S&P Between Drinks', 'Why Would I Deceive You'];
  const decoys = ['Only Child Energy', 'Golf Dude', 'Shy Until Drink Two', 'Talks About Work', 'Afraid of Cheese', 'Skinny Jeans', 'Rice Cooker Guy', 'Chronic Complainer', 'Lives in Ireland', 'Zyn at the Table'];
  const cols = ['#ff2d6f', '#c6f432', '#41b6e6'];
  const all = [...decoys.slice(0, 4), top3[0], ...decoys.slice(4, 7), top3[1], ...decoys.slice(7), top3[2]];
  el.innerHTML = `<p class="eyebrow rise">Let's talk about your taste in men.</p>
    <div id="cloud" style="position:relative;height:calc(var(--u)*250);margin-top:calc(var(--u)*6)"></div>
    <p class="h md" id="t" style="opacity:0;transition:opacity .5s">Your top genres</p>
    <div id="list" style="display:grid;gap:8px;margin-top:10px">${top3.map((g, i) => `<div class="row" style="opacity:0;display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:var(--r-md);background:var(--track)"><b style="font:800 calc(var(--u)*30)/1 var(--font-display);color:${cols[i]}">${i + 1}</b><span style="font:800 calc(var(--u)*18)/1.1 var(--font-display)">${g}</span></div>`).join('')}</div>`;
  const cloud = $('#cloud', el), cw = cloud.clientWidth, ch = cloud.clientHeight;
  const pills = all.map((g, i) => {
    const p = document.createElement('span');
    p.className = 'chip';
    p.textContent = g;
    const y = (i / all.length) * (ch - 30) + rnd(-4, 4);
    p.style.cssText = `position:absolute;left:0;top:${y}px;white-space:nowrap;font-weight:700;background:rgba(255,246,238,.12);`;
    cloud.appendChild(p);
    p.style.left = rnd(0, Math.max(0, cw - p.offsetWidth)) + 'px';
    if (!REDUCED) {
      p.animate([{ opacity: 0, filter: 'blur(14px)', transform: 'scale(.6)' }, { opacity: 1, filter: 'blur(0)', transform: 'scale(1)' }], { duration: 700, delay: i * 90, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'backwards' });
      const a = p.animate([{ transform: 'translate(0,0)', filter: 'blur(0)' }, { transform: `translate(${rnd(-30, 30)}px, ${rnd(-14, 14)}px)`, filter: `blur(${rnd(0, 3).toFixed(1)}px)` }], { duration: rnd(1600, 2600), delay: 700 + i * 90, direction: 'alternate', iterations: Infinity, easing: 'ease-in-out' });
      p._float = a;
    }
    return p;
  });
  const rows = $$('#list .row', el);
  const pluck = (i) => {
    const g = top3[i], p = pills[all.indexOf(g)], row = rows[i];
    if (p._float) p._float.cancel();
    const a = p.getBoundingClientRect(), b = row.getBoundingClientRect();
    p.style.background = cols[i]; p.style.color = 'var(--midnight)'; p.style.zIndex = 5;
    const anim = p.animate([{ transform: 'translate(0,0) scale(1)' }, { transform: 'translate(0,-10px) scale(1.25)', offset: .3 }, { transform: `translate(${b.left - a.left + 40}px, ${b.top - a.top + 8}px) scale(1)`, opacity: .9 }], { duration: REDUCED ? 1 : 750, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'forwards' });
    anim.onfinish = () => { anim.cancel(); p.style.display = 'none'; row.style.opacity = 1; if (!REDUCED) row.animate([{ transform: 'scale(.9)' }, { transform: 'scale(1)' }], { duration: 400, easing: 'cubic-bezier(.34,1.56,.64,1)' }); burstAt(row, el); };
  };
  c.t(() => {
    pills.forEach(p => { if (!top3.includes(p.textContent)) { if (p._float) p._float.cancel(); p.animate([{ opacity: 1, filter: 'blur(0)' }, { opacity: .15, filter: 'blur(8px)' }], { duration: 800, fill: 'forwards' }); } });
    $('#t', el).style.opacity = 1;
  }, 2600);
  top3.forEach((_, i) => c.t(() => pluck(i), 3200 + i * 900));
  c.onKill(() => pills.forEach(p => p._float && p._float.cancel()));
}, { hint: 6400 });

S(7, 'lake', (el, c) => {
  const U = window.US_MAP;
  el.innerHTML = `<p class="eyebrow rise">Genre 1</p><p class="h md rise" style="--d:.1s">Midwest White Bread</p>
    <svg viewBox="80 40 860 560" style="width:100%;margin-top:calc(var(--u)*8);overflow:visible" class="fade" >
      <path d="${U.rest}" fill="rgba(11,10,15,.14)" stroke="rgba(255,246,238,.5)" stroke-width="1"/>
      <path d="${U.mw}" fill="rgba(255,246,238,.55)" stroke="#fff6ee" stroke-width="1.5"/>
      ${U.pins.map((p, i) => `<g class="pinp" style="transform:translate(${p.x}px,${p.y}px)"><g style="animation:pindrop .7s var(--spring) ${(.9 + i * .28).toFixed(2)}s both"><circle r="16" fill="#ff2d6f" opacity=".35"/><path d="M0 0 C -9 -14 -13 -19 -13 -26 a13 13 0 1 1 26 0 c0 7 -4 12 -13 26z" fill="#ff2d6f" stroke="#fff6ee" stroke-width="3"/></g></g>`).join('')}
    </svg>
    <p class="lead rise" style="--d:3.6s;margin-top:4px">Half your men, <b>9 of 18</b>, were from the Midwest.</p>
    <style>@keyframes pindrop{from{opacity:0;transform:translateY(-140px)}}</style>`;
}, { hint: 4400 });

S(7, 'lake', el => {
  el.innerHTML = `<div style="display:flex;align-items:flex-end;gap:10px">
      <div style="width:64px;height:64px;flex:none" class="pop">${face(M.michael, { cap: false, attr: 'style="width:64px;height:64px;border-radius:50%"' })}</div>
      <div class="bubble pop" style="--d:.4s;font-size:calc(var(--u)*24);font-weight:700"><b>Michael, before the Kerryman</b>Dress casual.</div></div>
    <p class="h mt">${words('Mayonnaise is a spice and so is he.', 1.2, .1)}</p>`;
}, { hint: 2800 });

S(7, 'heat', (el, c) => {
  const jobs = ['FINANCE', 'CONSULTING', 'CPA', 'VC', 'CONSULTING/FINANCE', 'INSURANCE', 'FINANCE (VALUATION)', 'DATA SCIENCE @ BAIN', 'CYBER INSURANCE', 'CONSULTING'];
  const t = jobs.map(j => `<span>${j} <b>▲</b></span>`).join('');
  el.innerHTML = `<p class="eyebrow rise">Genre 2</p><p class="h md rise" style="--d:.1s">Checks the S&amp;P Between Drinks</p>
    <div class="ticker rise" style="--d:.4s"><div>${t}${t}</div></div>
    <p class="num md" id="n" style="margin-top:calc(var(--u)*22)">0</p>
    <p class="lead rise" style="--d:1.2s;margin-top:6px">of your 18 worked in finance, consulting or something with a spreadsheet.</p>
    <p class="h sm rise" style="--d:2.6s;margin-top:calc(var(--u)*18)">You weren't dating. You were diversifying your portfolio.</p>`;
  countUp(c, $('#n', el), 10, { dur: 1000, delay: 500 });
}, { hint: 3600 });

S(7, 'afterdark', (el, c) => {
  const L = window.LIARS.map(k => M[k]);
  el.innerHTML = `<p class="eyebrow rise">Genre 3</p><p class="h md rise" style="--d:.1s">Why Would I Deceive You</p>
    <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-top:calc(var(--u)*20)">${L.map((m, i) =>
      `<div class="rise" style="--d:${(.4 + i * .12).toFixed(2)}s;position:relative;aspect-ratio:3/4.4">${face(m, { cls: 'xs', attr: 'style="width:100%;height:100%;border-radius:10px"', sub: m.hs })}
        <span class="stamp red slam" style="--d:${(2.4 + i * .45).toFixed(2)}s;position:absolute;top:30%;left:50%;translate:-50% 0;font-size:calc(var(--u)*9);padding:4px 5px;border-width:2px;white-space:nowrap">THERANOS'D</span></div>`).join('')}</div>
    <div style="margin-top:10px;height:26px;border-radius:4px;background:repeating-linear-gradient(90deg,#c6f432 0 2px,transparent 2px 12px),#ffd27a;transform-origin:left;animation:growx 1.4s var(--ease) 1.1s both;box-shadow:0 6px 20px rgba(0,0,0,.4)"></div>
    <p class="lead rise" style="--d:4.8s"><b>5 men</b> listed heights that did not survive independent testing.</p>
    <style>@keyframes growx{from{transform:scaleX(0)}}</style>`;
}, { hint: 5600 });

S(7, 'afterdark', el => {
  const fig = (s, i) => `<svg viewBox="0 0 60 150" style="width:16%;height:${s}%;align-self:flex-end;animation:shrink 1s var(--ease) ${(1 + i * .35).toFixed(2)}s both;transform-origin:bottom;--s:${(1 - (i + 1) * .035).toFixed(3)}"><circle cx="30" cy="22" r="16" fill="#fff6ee" opacity=".9"/><rect x="20" y="36" width="20" height="16" rx="6" fill="#0b0a0f" stroke="#fff6ee" stroke-opacity=".3"/><path d="M8 60 Q30 46 52 60 L52 150 L8 150Z" fill="#0b0a0f" stroke="#fff6ee" stroke-opacity=".3"/></svg>`;
  el.innerHTML = `<div style="display:flex;justify-content:center;gap:4px;height:calc(var(--u)*190);align-items:flex-end">${[0, 1, 2, 3, 4].map(i => fig(100, i)).join('')}</div>
    <p class="h md center rise" style="--d:.5s;margin-top:12px;font-style:italic">“I'm six foot.”</p>
    <p class="lead rise" style="--d:2.8s">Elizabeth Holmes got 11 years while some of these men got a second date.</p>
    <p class="lead rise" style="--d:4s;font-weight:700">Looks like your justice system could use some reform.</p>
    <style>@keyframes shrink{to{transform:scaleY(var(--s))}}</style>`;
}, { hint: 4800 });

S(7, 'afterdark', el => { el.innerHTML = `<p class="h md">${words('You know your type. But how did they score?', .2, .1)}</p>`; });

/* =================================================================
   ACT 8 — RATINGS
   ================================================================= */
S(8, 'heat', el => { el.innerHTML = `<p class="h md">${words('You rated every one of them.', .2, .1)}</p><p class="h md mt">${words('Of course you did.', 1.2, .12)}</p>`; });

S(8, 'heat', (el, c) => {
  el.innerHTML = `<p class="eyebrow rise">Your average date scored</p><p class="num" id="n">0.0</p><p class="small rise" style="--d:.3s;margin-top:4px">out of 10</p>
    <div class="rise" style="--d:2.4s;display:flex;align-items:center;gap:10px;margin-top:calc(var(--u)*26)"><svg width="34" height="34" viewBox="0 0 24 24"><path d="M12 4l7 8h-4v8H9v-8H5z" fill="var(--midnight)"/></svg><p class="lead" style="margin:0">That's up from 6.48 last year. <b>Growth.</b></p></div>`;
  countUp(c, $('#n', el), 6.6, { dec: 1, over: 7.0, dur: 1600 });
}, { hint: 3200 });

S(8, 'pink', (el, c) => {
  c.gate();
  const rounds = [[M.carl, M.brent, 'higher'], [M.bobby, M.michael, 'lower']];
  let r = 0;
  const draw = () => {
    const [a, b, ans] = rounds[r];
    el.innerHTML = `<p class="eyebrow rise">Higher or lower? Round ${r + 1} of 2</p><p class="h sm rise" style="--d:.1s">Did ${b.n} score higher or lower than ${a.n}?</p>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:calc(var(--u)*18)">
        <div class="rise" style="--d:.3s;aspect-ratio:3/4;position:relative">${face(a, { attr: 'style="width:100%;height:100%"' })}<span class="chip" style="position:absolute;top:10px;left:10px;background:var(--lime);color:var(--midnight);font:800 calc(var(--u)*22)/1 var(--font-display)">${a.r}</span></div>
        <div class="bcard rise" style="--d:.45s;aspect-ratio:3/4;position:relative">${face(b, { attr: 'style="width:100%;height:100%"' })}<span class="chip bscore" style="position:absolute;top:10px;left:10px;background:var(--cream);color:var(--midnight);font:800 calc(var(--u)*22)/1 var(--font-display);min-width:2.4em;justify-content:center">?</span></div>
      </div>
      <div style="display:grid;grid-template-columns:1fr;gap:10px;margin-top:calc(var(--u)*16)" data-ui id="hl"><button class="opt rise" style="--d:.6s;justify-content:center" data-a="higher">▲ Higher</button><button class="opt rise" style="--d:.7s;justify-content:center" data-a="lower">▼ Lower</button></div>
      <p class="lead center" id="out" style="min-height:1.4em"></p>`;
    $('#hl', el).addEventListener('click', e => {
      const btn = e.target.closest('button'); if (!btn || btn.dataset.done) return;
      $$('#hl button', el).forEach(x => x.dataset.done = 1);
      const sc = $('.bscore', el);
      sc.animate([{ transform: 'rotateY(0)' }, { transform: 'rotateY(90deg)' }], { duration: 250, fill: 'forwards' }).onfinish = () => {
        sc.textContent = b.r; sc.style.background = 'var(--lime)';
        sc.animate([{ transform: 'rotateY(90deg) scale(1.3)' }, { transform: 'rotateY(0) scale(1)' }], { duration: 450, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'forwards' });
      };
      const ok = btn.dataset.a === ans;
      btn.classList.add(ok ? 'right' : 'wrong');
      c.t(() => { $('#out', el).textContent = ok ? `Yes! ${b.n}: ${b.r}.` : `Nope. ${b.n}: ${b.r}.`; if (ok) burstAt($('.bcard', el), el); else shake($('.bcard', el)); }, 700);
      c.t(() => { if (++r < rounds.length) draw(); else c.done(); }, 2200);
    });
  };
  draw();
}, { auto: true });

S(8, 'afterdark', (el, c) => {
  el.innerHTML = `<p class="eyebrow rise">Everyone, from 0 to 10</p><p class="h sm rise" style="--d:.1s">Most of them landed between 6 and 9.</p>
    <div id="nl" style="position:relative;height:calc(var(--u)*300);margin-top:calc(var(--u)*16);transform-origin:50% 100%;transition:transform 1.2s var(--spring)"></div>
    <p class="lead rise" style="--d:4.4s">Tanner landed alone at 2.2, and the whole line tilted under the weight of the embarrassment.</p>`;
  const nl = $('#nl', el), w = nl.clientWidth, H = nl.clientHeight, sz = Math.min(38, w / 11);
  nl.innerHTML = `<div style="position:absolute;left:0;right:0;bottom:22px;height:4px;border-radius:4px;background:currentColor;opacity:.8"></div>` +
    Array.from({ length: 11 }, (_, i) => `<span style="position:absolute;bottom:0;left:${i * (w - 8) / 10}px;font:700 11px/1 var(--font-sans);opacity:.7">${i}</span>`).join('');
  const stacks = {};
  [...MEN].sort((a, b) => a.r - b.r).forEach((m, i) => {
    const x = m.r / 10 * (w - sz);
    const bin = Math.round(x / (sz * .92));
    const lvl = stacks[bin] = (stacks[bin] ?? -1) + 1;
    const d = document.createElement('div');
    d.style.cssText = `position:absolute;left:${x}px;bottom:${30 + lvl * (sz + 3)}px;width:${sz}px;height:${sz}px`;
    d.innerHTML = face(m, { cap: false, attr: `style="width:100%;height:100%;border-radius:50%;box-shadow:${m.k === 'tanner' ? '0 0 0 3px var(--star-red),0 0 20px var(--star-red)' : '0 4px 10px rgba(0,0,0,.4)'}"` });
    nl.appendChild(d);
    if (!REDUCED) d.animate([{ transform: `translateY(-${H + 80}px)`, opacity: 0 }, { transform: 'translateY(0)', opacity: 1, offset: .7 }, { transform: 'translateY(-10px)' }, { transform: 'translateY(0)' }], { duration: 800, delay: 500 + i * 140, easing: 'ease-out', fill: 'backwards' });
  });
  c.t(() => { nl.style.transform = 'rotate(-2.5deg)'; }, 3600);
}, { hint: 5000 });

S(8, 'pink', el => { el.innerHTML = `<p class="h md">${words('Remember the other kind of high scores?', .2, .1)}</p><p class="h md mt">${words('Here it finally is.', 1.2, .14)}</p>`; });

S(8, 'afterdark', (el, c) => {
  el.innerHTML = `<p class="eyebrow rise">Quiz</p><p class="h sm rise" style="--d:.1s">Who was your highest rated?</p><div id="q"></div>
    <p class="h md" id="o1" style="min-height:1em;margin-top:calc(var(--u)*16)"></p><p class="lead" id="o2" style="min-height:1.4em;margin-top:6px"></p><p class="lead" id="o3" style="min-height:1.4em;margin-top:4px"></p>`;
  quiz(el, c, $('#q', el), [{ m: M.conor }, { m: M.evan }, { m: M.brent }], (b, op, wrap) => {
    const bs = $$('button', wrap);
    bs[0].classList.add('right'); bs[1].classList.add('right'); bs[2].classList.add('wrong');
    bs.slice(0, 2).forEach(x => { const s = document.createElement('span'); s.className = 'chip slam'; s.style.cssText = 'position:absolute;top:8px;left:8px;background:var(--lime);color:var(--midnight);font:800 18px/1 var(--font-display)'; s.textContent = '8.7'; x.appendChild(s); });
    $('#o1', el).innerHTML = `<span class="rise">It's a tie. 8.7 each.</span>`;
    c.t(() => { $('#o2', el).innerHTML = `<span class="rise">One lives in Ireland. The other ghosted you.</span>`; }, 1400);
    c.t(() => {
      bs[2].classList.remove('wrong');
      const s = document.createElement('span'); s.className = 'chip slam'; s.style.cssText = 'position:absolute;top:8px;left:8px;background:var(--heart);color:var(--midnight);font:800 18px/1 var(--font-display)'; s.textContent = '8.6'; bs[2].appendChild(s);
      bs[2].animate([{ transform: 'translateY(30px)' }, { transform: 'translateY(0)' }], { duration: 600, easing: 'cubic-bezier(.34,1.56,.64,1)' });
      $('#o3', el).innerHTML = `<span class="rise"><b>Brent, 8.6.</b> And the one who's still around, scoring more points with every date.</span>`;
      c.done(500);
    }, 3000);
  }, { photo: true, any: true });
}, { auto: true });

S(8, 'heat', el => {
  el.innerHTML = `<p class="eyebrow rise">Does height buy points?</p><p class="h xl rise" style="--d:.15s">Barely.</p>
    <div style="display:flex;gap:18px;align-items:flex-end;height:calc(var(--u)*250);margin-top:calc(var(--u)*20)">
      ${[['The 6\'5" guys', 7.0, 'var(--midnight)', 'var(--cream)'], ['Under 6\'', 5.8, 'var(--track)', 'inherit']].map(([l, v, bg, fg], i) => `
      <div style="flex:1;display:flex;flex-direction:column;justify-content:flex-end;height:100%">
        <b class="rise" style="--d:${1 + i * .2}s;font:800 calc(var(--u)*40)/1 var(--font-display);margin-bottom:6px">${v.toFixed(1)}</b>
        <div style="height:${v * 10}%;border-radius:16px 16px 4px 4px;background:${bg};color:${fg};transform-origin:bottom;animation:growy 1.2s var(--spring) ${.6 + i * .25}s both;padding:10px;font:700 calc(var(--u)*14)/1.2 var(--font-sans)">${l}</div></div>`).join('')}
    </div><style>@keyframes growy{from{transform:scaleY(0)}}</style>`;
}, { hint: 2600 });

S(8, 'heat', el => { el.innerHTML = `<p class="h md">${words('High scores, low scores.', .2, .1)}</p><p class="h md mt">${words('But every story ends somehow.', 1, .1)}</p>`; });

/* =================================================================
   ACT 9 — THE ENDINGS
   ================================================================= */
S(9, 'afterdark', (el, c) => {
  el.innerHTML = `<p class="h md rise">And how did they end?</p><p class="eyebrow rise mt" style="--d:.3s">Who ended more of them?</p><div id="q"></div>`;
  quiz(el, c, $('#q', el), [{ label: 'You', right: true }, { label: 'Them' }, { label: 'Dead even' }], () => c.t(() => c.next(), 1000));
}, { auto: true });

S(9, 'afterdark', (el, c) => {
  el.innerHTML = `<div style="display:flex;gap:20px;align-items:flex-end;height:calc(var(--u)*330)">
      <div style="flex:1;display:flex;flex-direction:column;justify-content:flex-end;height:100%;text-align:center"><b id="a" style="font:800 calc(var(--u)*54)/1 var(--font-display)">0</b><div style="height:90%;border-radius:18px 18px 4px 4px;background:var(--heart);box-shadow:var(--glow-heart);transform-origin:bottom;animation:growy 2.2s cubic-bezier(.3,.7,.3,1) .4s both;margin-top:6px"></div><span class="small">You</span></div>
      <div style="flex:1;display:flex;flex-direction:column;justify-content:flex-end;height:100%;text-align:center"><b id="b" style="font:800 calc(var(--u)*54)/1 var(--font-display)">0</b><div id="tb" style="height:20%;border-radius:18px 18px 4px 4px;background:var(--track);transform-origin:bottom;animation:growy .9s ease-out .4s both, wob .4s ease-in-out 1.4s 5 alternate;margin-top:6px"></div><span class="small">Them</span></div></div>
    <p class="lead rise" style="--d:2.6s">You ended 9 of them. The men managed to end two.</p>
    <style>@keyframes growy{from{transform:scaleY(0)}}</style>`;
  countUp(c, $('#a', el), 9, { dur: 2200, delay: 400 });
  countUp(c, $('#b', el), 2, { dur: 900, delay: 400 });
}, { hint: 3400 });

S(9, 'afterdark', el => {
  const g = `<svg viewBox="0 0 60 70"><path d="M30 4 C 14 4 6 16 6 32 L6 66 L14 58 L22 66 L30 58 L38 66 L46 58 L54 66 L54 32 C54 16 46 4 30 4Z" fill="#fff6ee" opacity=".85"/><circle cx="22" cy="30" r="4" fill="#0b0a0f"/><circle cx="38" cy="30" r="4" fill="#0b0a0f"/></svg>`;
  el.innerHTML = `<p class="eyebrow rise">And</p><p class="num pop" style="--d:.2s">6</p><p class="unit rise" style="--d:.5s">ended in a mutual ghost.</p>
    ${Array.from({ length: 6 }, (_, i) => `<div class="ghost-fig" style="--d:${(.8 + i * .35).toFixed(2)}s;left:${8 + i * 14}%;--x:${rnd(-40, 40).toFixed(0)}px">${g}</div>`).join('')}`;
}, { hint: 2800 });

S(9, 'afterdark', (el, c) => {
  el.innerHTML = `<p class="eyebrow rise">The two who ended it</p>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:calc(var(--u)*12)">
      <div id="m3" class="rise" style="--d:.3s;aspect-ratio:3/4">${face(M.matt3, { attr: 'style="width:100%;height:100%"', sub: 'Ghosted' })}</div>
      <div id="ev" style="aspect-ratio:3/4;position:relative;opacity:0">${face(M.evan, { attr: 'style="width:100%;height:100%"', sub: 'Also ghosted' })}</div></div>
    <div style="text-align:center;margin-top:calc(var(--u)*24)"><span class="stamp red slam" style="--d:3.4s;font-size:calc(var(--u)*20);line-height:1.15;max-width:90%">“he's ghosting me, that rat bastard.”</span></div>
    <p class="small center rise" style="--d:4s;margin-top:14px">Your words, not mine.</p>`;
  const m3 = $('#m3', el), ev = $('#ev', el);
  if (REDUCED) { ev.style.opacity = 1; m3.style.opacity = .2; return; }
  c.t(() => m3.animate([{ opacity: 1, filter: 'blur(0)', transform: 'none' }, { opacity: .15, filter: 'blur(14px)', transform: 'translateX(-30px) scale(.92)' }], { duration: 1200, fill: 'forwards' }), 1100);
  c.t(() => ev.animate([{ opacity: 0, transform: 'translateX(120%) rotate(8deg)' }, { opacity: 1, transform: 'none' }], { duration: 800, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'forwards' }), 2200);
}, { hint: 4800 });

S(9, 'afterdark', (el, c) => {
  c.gate();
  const q = [
    ['Only one of us can have no siblings and that\'s me, babe.', 'Brian'],
    ['So first point: he has to be autistic.', 'Tanner'],
    ['“Picky Pierce” in my phone. The man is afraid of cheese. Grow up???', 'Pierce'],
    ['Women have to do everything, it\'s exhausting.', 'Matt #1'],
    ['God that was humbling.', 'Tanner'],
    ['Has never eaten peanut butter, and believes seed oils are bad for you?????', 'Connor'],
  ];
  el.innerHTML = `<p class="eyebrow rise">You left some more notable zingers along the way.</p><div id="pile" style="position:relative;flex:1;margin-top:10px"></div>`;
  const pile = $('#pile', el);
  q.forEach(([t, who], i) => c.t(() => {
    const b = document.createElement('div');
    b.className = 'bubble pop';
    const left = i % 2 ? 'auto' : '0', right = i % 2 ? '0' : 'auto';
    b.style.cssText = `position:absolute;left:${left};right:${right};top:${8 + i * 13}%;transform:rotate(${rnd(-4, 4).toFixed(1)}deg)`;
    if (i % 2) { b.style.borderBottomLeftRadius = '18px'; b.style.borderBottomRightRadius = '6px'; b.style.background = 'var(--heart)'; }
    b.innerHTML = `<b>On ${who}'s card</b>${t}`;
    pile.appendChild(b);
  }, 500 + i * 1100));
  c.t(() => c.done(0), 500 + q.length * 1100 + 600);
}, { auto: true });

S(9, 'afterdark', (el, c) => {
  el.innerHTML = `<p class="eyebrow rise">Year over year</p>
    <div style="display:flex;align-items:flex-end;gap:16px;margin-top:6px">
      <div class="rise" style="--d:.3s"><p class="small" style="margin:0">2025</p><p class="num md" style="opacity:.45">7</p></div>
      <svg class="pop" style="--d:1s;margin-bottom:24px" width="44" height="24" viewBox="0 0 44 24"><path d="M2 12h36m-10-10 10 10-10 10" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>
      <div class="rise" style="--d:1.2s"><p class="small" style="margin:0">2026</p><p class="num md" style="color:var(--heart);text-shadow:var(--glow-heart)">9</p></div></div>
    <p class="lead rise" style="--d:2s">men you ended things with. You're getting better at it.</p>`;
}, { hint: 2800 });

S(9, 'afterdark', el => { el.innerHTML = `<p class="h">${words('You called the shots this year.', .2, .1)}</p>`; });
S(9, 'afterdark', el => { el.innerHTML = `<p class="h md">${words('But one of them is still standing.', .2, .12)}</p>`; });

/* =================================================================
   ACT 10 — FINALE
   ================================================================= */
S(10, 'afterdark', (el, c) => {
  el.className += ' top';
  const cols = 5, gap = 6;
  el.innerHTML = `<div id="g" style="position:relative;margin-top:6px"></div>
    <div id="txt" style="position:absolute;left:calc(var(--u)*26);right:calc(var(--u)*26);bottom:calc(env(safe-area-inset-bottom) + 70px)"></div>`;
  const g = $('#g', el), gw = g.clientWidth, tw = (gw - gap * (cols - 1)) / cols, th = tw * 1.28;
  g.style.height = Math.ceil(MEN.length / cols) * (th + gap) + 'px';
  let brentTile;
  MEN.forEach((m, i) => {
    const t = document.createElement('div');
    t.className = 'flipcard';
    t.style.cssText = `position:absolute;width:${tw}px;height:${th}px;left:${(i % cols) * (tw + gap)}px;top:${Math.floor(i / cols) * (th + gap)}px`;
    t.innerHTML = `<div class="in"><div class="fr">${face(m, { attr: 'style="width:100%;height:100%;border-radius:12px"' })}</div><div class="bk">♥</div></div>`;
    g.appendChild(t);
    if (m.k === 'brent') brentTile = t; else c.t(() => t.classList.add('flipped'), 900 + Math.random() * 900);
  });
  c.t(() => {
    const big = document.createElement('div');
    const r = brentTile.getBoundingClientRect(), h = el.getBoundingClientRect();
    big.style.cssText = `position:absolute;left:${r.left - h.left}px;top:${r.top - h.top}px;width:${r.width}px;height:${r.height}px;z-index:5;transition:all 1.1s cubic-bezier(.2,.8,.2,1)`;
    big.innerHTML = face(M.brent, { cap: false, attr: 'style="width:100%;height:100%;border-radius:20px;box-shadow:var(--glow-heart)"' });
    el.appendChild(big); brentTile.style.opacity = 0;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const bw = el.clientWidth * .74;
      Object.assign(big.style, { left: (el.clientWidth - bw) / 2 + 'px', top: '70px', width: bw + 'px', height: bw * 1.25 + 'px' });
      g.style.transition = 'opacity .8s'; g.style.opacity = .12;
    }));
    $('#txt', el).innerHTML = `<p class="h xl rise" style="--d:1s">Brent.</p><p class="unit rise" style="--d:1.3s">8.6. First date October 14.</p><p class="h md rise" style="--d:2s;color:var(--heart);text-shadow:var(--glow-heart);margin-top:8px">Still going.</p>`;
  }, 2200);
}, { hint: 5000 });

S(10, 'afterdark', (el, c) => {
  $('#bg').classList.add('swirl');
  c.onKill(() => $('#bg').classList.remove('swirl'));
  c.t(() => { $('#bg').classList.remove('swirl'); document.body.className = 'p-pink'; }, 2600);
  const row = MEN.map(m => face(m, { attr: '' })).join('');
  el.innerHTML = `<p class="eyebrow rise">Your 2026 dating aura</p>
    <p class="h xl unblur" style="--d:2.6s">Main Character,</p><p class="h md unblur" style="--d:3.2s;margin-top:6px">Supporting Cast of 18.</p>
    <div class="credits fade" style="--d:4s"><div>${row}${row}</div></div>
    <p class="lead rise" style="--d:4.6s">It was always your show.</p>`;
}, { hint: 5400 });

S(10, 'heat', el => {
  const st = [['31', 'dates'], ['18', 'men'], ['3', 'Matts'], ['5', 'Kerryman nights'], ['1', 'kiss'], ['9', 'dumped by you']];
  el.innerHTML = `<p class="eyebrow rise">Your year on one card</p><p class="h md rise" style="--d:.1s">Devin's Dating Wrapped 2026</p>
    <div class="summary">${st.map(([n, l], i) => `<div style="--d:${(.6 + i * .4).toFixed(1)}s"><b>${n}</b><span>${l}</span></div>`).join('')}</div>`;
}, { hint: 3400 });

S(10, 'lake', el => {
  const ic = {
    sun: '<circle cx="20" cy="20" r="8" fill="#ff8a1f"/><g stroke="#ff8a1f" stroke-width="3" stroke-linecap="round"><path d="M20 3v5M20 32v5M3 20h5M32 20h5M8 8l3.5 3.5M28.5 28.5L32 32M8 32l3.5-3.5M28.5 11.5L32 8"/></g>',
    cloud: '<path d="M11 30h18a7 7 0 0 0 0-14 9 9 0 0 0-17 3 6 6 0 0 0-1 11z" fill="#fff6ee"/>',
    bolt: '<path d="M11 28h17a6 6 0 0 0 0-12 8 8 0 0 0-15 2 5 5 0 0 0-2 10z" fill="#fff6ee" opacity=".8"/><path d="M21 22l-4 8h5l-3 7 8-10h-5l3-5z" fill="#c6f432"/>',
    rain: '<path d="M11 22h17a6 6 0 0 0 0-12 8 8 0 0 0-15 2 5 5 0 0 0-2 10z" fill="#fff6ee" opacity=".85"/><g stroke="#41b6e6" stroke-width="3" stroke-linecap="round"><path d="M14 28l-2 5M21 28l-2 5M28 28l-2 5"/></g>',
    wind: '<g stroke="#fff6ee" stroke-width="3" fill="none" stroke-linecap="round"><path d="M4 15h20a5 5 0 1 0-5-5M4 22h28a5 5 0 1 1-5 5M4 29h14"/></g>'
  };
  const rows = [['sun', 'Top venue', 'Kerryman, obviously. They\'ve started pouring your drink when you walk in.'], ['cloud', 'Most likely name', 'Matt. The supply is endless.'], ['bolt', 'Day of the week', 'Tuesday. Some things are sacred.'], ['sun', 'Breakup forecast', "We have one ray of sunshine we're all rooting for."], ['wind', 'Midwest outlook', 'Continued white bread across the region, with a slight chance of rye.']];
  el.innerHTML = `<p class="eyebrow rise">Your 2027 forecast</p><p class="h md rise" style="--d:.1s">Chicago, IL · 2027</p>
    <div class="fc">${rows.map(([i, t, s], k) => `<div class="row" style="--d:${(.6 + k * .55).toFixed(2)}s"><svg viewBox="0 0 40 40" width="40" height="40">${ic[i]}</svg><div><b>${t}</b><span>${s}</span></div></div>`).join('')}</div>`;
}, { hint: 4200 });

S(10, 'afterdark', el => {
  el.innerHTML = `<img src="img/chicago/chicago-star.svg" alt="" class="unblur" style="position:absolute;width:70%;right:-18%;top:8%;z-index:-1;opacity:.85">
    <p class="h xl">${words('See you in 2027.', .2, .14)}</p>
    <div class="rise" style="--d:1s;display:grid;gap:10px;margin-top:calc(var(--u)*30)">
      <button class="pill" id="share"><svg width="18" height="18" viewBox="0 0 24 24"><path d="M12 3v12M7 8l5-5 5 5M5 14v6h14v-6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>Share your Wrapped</button>
      <button class="pill ghost" id="again">Watch again</button></div>
    <p class="small" id="sh" style="min-height:1.4em"></p>`;
  $('#again', el).addEventListener('click', restart);
  $('#share', el).addEventListener('click', () => shareCard($('#sh', el)));
}, { hint: 99999 });

/* ---------- share card ---------- */
async function shareCard(msg) {
  try { await document.fonts.ready; } catch (e) {}
  const cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1920;
  const g = cv.getContext('2d');
  g.fillStyle = '#0b0a0f'; g.fillRect(0, 0, 1080, 1920);
  [['#7a3cff', 200, 300, 900], ['#ff2d6f', 950, 1000, 800], ['#e4002b', 300, 1700, 700], ['#ff8a1f', 900, 200, 500]].forEach(([c, x, y, r]) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, c); gr.addColorStop(1, 'rgba(11,10,15,0)');
    g.globalAlpha = .85; g.fillStyle = gr; g.fillRect(0, 0, 1080, 1920);
  });
  g.globalAlpha = 1; g.fillStyle = '#fff6ee';
  g.font = '600 44px "DM Sans", sans-serif'; g.fillText('Your 2026 in dating', 90, 200);
  g.font = '800 120px "Bricolage Grotesque", sans-serif';
  ["Devin's", 'Dating', 'Wrapped'].forEach((t, i) => g.fillText(t, 90, 350 + i * 112));
  g.fillStyle = '#ff2d6f'; g.fillText('2026', 90, 686);
  const st = [['31', 'dates'], ['18', 'men'], ['3', 'Matts'], ['5', 'Kerryman nights'], ['1', 'kiss'], ['9', 'dumped by you']];
  st.forEach(([n, l], i) => {
    const x = 90 + (i % 2) * 460, y = 900 + Math.floor(i / 2) * 260;
    g.fillStyle = '#fff6ee'; g.font = '800 150px "Bricolage Grotesque", sans-serif'; g.fillText(n, x, y + 120);
    g.font = '600 44px "DM Sans", sans-serif'; g.fillText(l, x, y + 180);
  });
  g.font = '800 64px "Bricolage Grotesque", sans-serif'; g.fillStyle = '#c6f432';
  g.fillText('Main Character,', 90, 1720); g.fillStyle = '#fff6ee'; g.font = '700 44px "DM Sans", sans-serif'; g.fillText('Supporting Cast of 18.', 90, 1790);
  const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
  const file = new File([blob], 'devins-dating-wrapped-2026.png', { type: 'image/png' });
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: "Devin's Dating Wrapped 2026" }); return; }
  } catch (e) { if (e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
  msg.textContent = 'Saved your summary card.';
}

/* ---------- boot ---------- */
buildProgress();
const pre = MEN.filter(m => m.p).map(m => { const i = new Image(); i.src = m.p; return i; });
go(0);
window.__wrapped = { go: n => { busy = false; go(n); }, count: () => SL.length, idx: () => idx };
})();
