const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (calm) document.documentElement.classList.add('flat');

// Section entrances: stagger siblings that arrive together.
$$('.rise').forEach(el => el.style.setProperty('--d', Math.min(5, [...el.parentNode.children].filter(c => c.classList.contains('rise')).indexOf(el))));
$$('.cos').forEach(c => [...c.children].forEach((s, i) => s.style.setProperty('--i', i)));
const count = el => {
  const n = +el.dataset.n, out = v => { el.textContent = v.toLocaleString('en-US') + (el.dataset.s || ''); };
  if (calm) return;
  const t0 = performance.now(), step = t => { const p = Math.min(1, (t - t0) / 1300); out(Math.round(n * (1 - (1 - p) ** 4))); if (p < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
};
const seen = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  seen.unobserve(e.target); e.target.classList.add('in');
  if (e.target.dataset.n) count(e.target);
  $$('[data-n]', e.target).forEach(count);
}), { rootMargin: '0px 0px -8% 0px' });
$$('.rise').forEach(el => seen.observe(el));

// Browsers skip lazy images that are clipped or in a closed tab, so start each section's photos two screens early.
const near = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; near.unobserve(e.target); $$('img[loading=lazy]', e.target).forEach(i => { i.loading = 'eager'; }); }), { rootMargin: '200% 0px' });
$$('main > section').forEach(s => near.observe(s));

// Videos load and play only on screen.
const play = v => { if (v.dataset.src) { v.src = v.dataset.src; delete v.dataset.src; } v.play().catch(() => { /* autoplay refused: the poster stays */ }); };
if (calm) $$('video').forEach(v => { v.removeAttribute('autoplay'); v.pause(); });
else { const vid = new IntersectionObserver(es => es.forEach(({ target: v, isIntersecting }) => isIntersecting ? play(v) : v.pause())); $$('video').forEach(v => vid.observe(v)); }

// Trips tabs.
const tabs = $$('[role=tab]');
const pick = (t, focus) => { tabs.forEach(x => { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; document.getElementById(x.getAttribute('aria-controls')).classList.toggle('on', on); }); if (focus) t.focus(); };
tabs.forEach((t, i) => {
  t.addEventListener('click', () => pick(t));
  t.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); pick(tabs[(i + d + tabs.length) % tabs.length], true); } });
});
$$('[data-go]').forEach(a => a.addEventListener('click', () => pick(document.getElementById('t-' + a.dataset.go))));

// The flowing lines from the club's recruiting posters. They bend toward the pointer.
$$('.waves').forEach(c => {
  const g = c.getContext('2d'), host = c.parentNode;
  let w, h, live = false, mx = -999, my = 0, pull = 0, want = 0;
  const size = () => { const d = Math.min(2, devicePixelRatio); w = c.clientWidth; h = c.clientHeight; c.width = w * d; c.height = h * d; g.setTransform(d, 0, 0, d, 0, 0); draw(4000); };
  function draw(t) {
    g.clearRect(0, 0, w, h); g.lineWidth = 1; t /= 5200; pull += (want - pull) * .06;
    for (let i = 0; i < 30; i++) {
      const k = i / 29; g.strokeStyle = `rgba(15,91,255,${.04 + .16 * Math.sin(k * Math.PI)})`; g.beginPath();
      for (let x = -10; x <= w + 12; x += 12) {
        const u = x / w;
        let y = h * (.5 - .34 * (u - .5)) + Math.sin(u * 5 + t * 2 + k * 2.2) * h * .13 + Math.sin(u * 9 - t * 1.4 + k * 4) * h * .05 + (k - .5) * h * (.16 + .34 * Math.sin(u * 3.4 + t));
        const dx = x - mx; y += (my - y) * .35 * pull * Math.exp(-dx * dx / 42000);
        x < 0 ? g.moveTo(x, y) : g.lineTo(x, y);
      }
      g.stroke();
    }
  }
  const loop = t => { if (!live) return; draw(t); requestAnimationFrame(loop); };
  new ResizeObserver(size).observe(c);
  if (calm) return;
  host.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; want = 1; });
  host.addEventListener('pointerleave', () => { want = 0; });
  new IntersectionObserver(([e]) => { const was = live; live = e.isIntersecting; if (live && !was) requestAnimationFrame(loop); }).observe(c);
});

// ---------- The desk: draggable things, and agents that look after them ----------
const wait = ms => new Promise(r => setTimeout(r, ms)), rand = (a, b) => a + Math.random() * (b - a), any = a => a[Math.random() * a.length | 0];
const put = (o, x, y, r = 0) => { o.x = x; o.y = y; o.r = r; o.el.style.setProperty('--x', x + 'px'); o.el.style.setProperty('--y', y + 'px'); o.el.style.setProperty('--r', r + 'deg'); };
const ease = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
const tween = (ms, fn) => new Promise(done => { const t0 = performance.now(), f = t => { const k = Math.max(0, Math.min(1, (t - t0) / ms)); if (fn(ease(k)) === false || k >= 1) done(); else requestAnimationFrame(f); }; requestAnimationFrame(f); });
const mouse = { x: innerWidth / 2, y: innerHeight / 2 };

const CREW = [['claude', '0 0 18 10'], ['grok', '0 0 24 24'], ['duck', '0 0 12 12']];
const face = a => `<svg viewBox="${a.box}" aria-hidden="true"><use href="#${a.kind}"/></svg>`;
const frame = () => new Promise(requestAnimationFrame), never = new Promise(() => {});

function board(el, count) {
  const b = { el, live: false, queue: [], agents: [], objs: $$('.obj', el).map(e => ({ el: e, x: 0, y: 0, r: 0, name: e.dataset.name || `the letter ${e.textContent}`, letter: e.dataset.kind === 'letter' })), log() {}, idle: [] };
  const at = o => { const r = o.el.getBoundingClientRect(), p = el.getBoundingClientRect(); return { x: r.left - p.left + r.width / 2, y: r.top - p.top + r.height / 2, gx: o.letter ? 0 : r.width * .4, grip: o.letter ? Math.min(r.height * .34, 70) : r.height * .42 }; };
  const off = o => Math.hypot(o.x, o.y) > 1 || Math.abs(o.r) > .5;
  let ring; const arm = () => { b.bell = new Promise(r => { ring = r; }); }; arm();
  b.at = at;
  b.push = job => { b.queue.push(job); const r = ring; arm(); r(); };
  // The nearest free agent runs after an object, even while a visitor is still holding it, and takes it home.
  b.home = o => {
    if (o.todo) return; o.todo = true;
    const p = at(o), who = b.agents.filter(a => !a.busy && !a.gone).sort((m, n) => Math.hypot(m.x - p.x, m.y - p.y) - Math.hypot(n.x - p.x, n.y - p.y))[0];
    b.push({ who, run: async a => {
      let did = false;
      while ((off(o) || o.held) && !a.gone) {
        if (o.held) { const q = at(o); a.set(a.x + (q.x + q.gx - a.x) * .2, a.y + (q.y + q.grip - a.y) * .2); await frame(); continue; }
        did = true; await a.carry(o, 0, 0, 0, 260);
      }
      o.todo = false; if (a.gone && off(o)) return b.home(o); if (did) b.log(a, `put ${o.name} back`);
    } });
  };

  // Visitors can grab anything with a mouse. On touch, a tap knocks a letter loose so scrolling still works.
  b.objs.forEach(o => {
    let s = null, moved = false;
    o.el.draggable = false;
    o.el.addEventListener('dragstart', e => e.preventDefault());
    o.el.addEventListener('pointerdown', e => { if (e.button || calm || e.target.closest('button,textarea')) return; moved = false; if (e.pointerType === 'touch') { if (o.letter) { put(o, rand(-60, 60), rand(-50, 50), rand(-40, 40)); b.home(o); } return; } s = { x: e.clientX - o.x, y: e.clientY - o.y, px: e.clientX, py: e.clientY }; o.held = true; });
    addEventListener('pointermove', e => { if (!s) return; if (!moved && Math.hypot(e.clientX - s.px, e.clientY - s.py) < 5) return; if (!moved) { moved = true; b.home(o); } o.el.classList.add('held'); put(o, e.clientX - s.x, e.clientY - s.y, o.r); });
    const drop = () => { if (!s) return; s = null; o.held = false; o.el.classList.remove('held'); if (moved) { b.log(null, `You moved ${o.name}`); b.home(o); } };
    addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
    o.el.addEventListener('click', e => { if (moved) { e.preventDefault(); moved = false; } });
  });
  if (calm) return b;

  let hired = 0;
  const leave = a => { a.tok++; a.to(a.x < el.clientWidth / 2 ? -80 : el.clientWidth + 80, a.y, 420).then(() => a.e.remove()); };
  b.hire = () => {
    const [kind, box] = CREW[hired++ % CREW.length], e = document.createElement('div');
    const a = { kind, box, e, x: 0, y: 0, tok: 0, set(x, y) { a.x = x; a.y = y; e.style.transform = `translate(${x}px,${y}px)`; },
      to(x, y, ms) { const t = a.tok, sx = a.x, sy = a.y, d = Math.hypot(x - sx, y - sy), bend = rand(-.1, .1) * d; if (d < 8) return Promise.resolve(); return tween(ms || Math.min(380, 110 + d * .4), k => { if (a.tok !== t) return false; const c = Math.sin(k * Math.PI) * bend; a.set(sx + (x - sx) * k + c * .6, sy + (y - sy) * k + c); }); },
      async press() { e.classList.add('press'); await wait(130); e.classList.remove('press'); },
      // Pick an object up and set it down at an offset from its home spot.
      async carry(o, x, y, r, ms = 420) {
        const t = a.tok, p = at(o); await a.to(p.x + p.gx, p.y + p.grip); if (o.held || a.tok !== t) return;
        e.classList.add('press'); o.el.classList.add('held'); const ax = a.x, ay = a.y, sx = o.x, sy = o.y, sr = o.r;
        await tween(ms, k => { if (o.held || a.tok !== t) return false; put(o, sx + (x - sx) * k, sy + (y - sy) * k, sr + (r - sr) * k); a.set(ax + o.x - sx, ay + o.y - sy); });
        e.classList.remove('press'); if (o.held) return; o.el.classList.remove('held');
        if (a.tok !== t && off(o)) { const hx = o.x, hy = o.y, hr = o.r; tween(180, k => o.held ? false : put(o, hx * (1 - k), hy * (1 - k), hr * (1 - k))); }
      } };
    e.className = 'agent ' + kind; e.setAttribute('aria-hidden', 'true'); e.innerHTML = `<svg class="tip" viewBox="0 0 24 24"><use href="#ptr"/></svg>${face(a)}`; el.append(e);
    a.set(hired % 2 ? -60 : el.clientWidth + 60, rand(.2, .8) * el.clientHeight);
    b.agents.push(a); if (b.open) work(a); return a;
  };
  b.staff = n => { while (b.agents.length > n) { const a = b.agents.pop(); a.gone = true; if (!b.open) leave(a); } while (b.agents.length < n) b.hire(); if (b.open) { const r = ring; arm(); r(); } };
  // Idle moves run on a lease. When a job comes in the lease is void, so the old move just stops.
  const lease = a => { const t = a.tok, ok = f => (...v) => a.tok === t ? f(...v) : never; return { who: a, to: ok(a.to), press: ok(a.press), carry: ok(a.carry) }; };
  const work = async a => {
    while (!a.gone) {
      if (!b.live || document.hidden) { await wait(200); continue; }
      const bell = b.bell, i = b.queue.findIndex(j => !j.who || j.who === a || j.who.gone);
      if (i >= 0) { const [job] = b.queue.splice(i, 1); a.busy = true; a.tok++; await job.run(a); a.busy = false; continue; }
      await Promise.race([any(b.idle)(lease(a)).then(() => wait(rand(500, 1500))), bell]);
    }
    leave(a);
  };
  b.run = () => { b.open = true; b.agents.forEach(work); };
  // Opening move: one agent per object, all at once, then most of them leave.
  b.open_with = async (objs, ms, gap) => { b.staff(objs.length); await Promise.all(objs.map(async (o, i) => { const a = b.agents[i], p = at(o); a.set(p.x + p.gx, p.y + p.grip); await wait(i * gap); await a.carry(o, 0, 0, 0, ms); })); b.staff(count); b.run(); };
  new IntersectionObserver(([e]) => { b.seen = e.isIntersecting; b.live = b.seen && !b.away; }, { threshold: .05 }).observe(el);
  // Things every agent does when there is nothing to fix.
  const loose = () => b.objs.filter(o => !o.letter && !o.held && !o.todo && o.el.offsetWidth);
  b.idle.push(async a => { const o = any(loose()); if (!o) return; await a.carry(o, rand(-9, 9), rand(-8, 8), rand(-3, 3), 260); await a.carry(o, 0, 0, 0, 260); b.log(a.who, `straightened ${o.name}`); });
  b.idle.push(async a => { const side = Math.random() < .5; await a.to((side ? rand(.04, .2) : rand(.8, .95)) * el.clientWidth, rand(.16, .86) * el.clientHeight, 700); });
  return b;
}

const desk = board(document.getElementById('desk'), 3), logBox = document.querySelector('.log');
desk.log = (a, what) => { const p = document.createElement('p'); if (a) p.innerHTML = face(a); p.append(what[0].toUpperCase() + what.slice(1)); logBox.append(p); while (logBox.children.length > 5) logBox.firstChild.remove(); };
let crew = 3, calmT; // how many agents the visitor asked for
const mess = () => { if (!calm) { desk.staff(Math.max(crew, 8)); clearTimeout(calmT); calmT = setTimeout(() => desk.staff(crew), 2600); } const W = innerWidth, H = innerHeight; desk.objs.forEach((o, i) => { if (!o.el.offsetWidth || o.el.matches('.term')) return; const x = rand(-.22, .22) * W, y = rand(-.2, .2) * H, r = rand(-38, 38), sx = o.x, sy = o.y, sr = o.r; tween(520, k => put(o, sx + (x - sx) * k, sy + (y - sy) * k, sr + (r - sr) * k)).then(() => setTimeout(() => desk.home(o), 350 + i * 25)); }); desk.log(null, 'You made a mess'); };
const tidy = () => { desk.objs.forEach(o => { const sx = o.x, sy = o.y, sr = o.r; tween(600, k => put(o, sx * (1 - k), sy * (1 - k), sr * (1 - k))); }); desk.log(null, 'You tidied everything up'); };
const duck = () => { const n = $$('.waddle').length; if (n > 11) return desk.log(desk.agents[0], 'says that is enough ducks'); const d = document.createElement('div'); d.className = 'waddle bot'; d.innerHTML = '<svg viewBox="0 0 12 12"><use href="#duck"/></svg>'; d.style.width = rand(44, 84) + 'px'; document.getElementById('desk').append(d); desk.log(desk.agents[0], n ? `brought duck number ${n + 1}` : 'found a duck'); const go = async () => { const left = Math.random() < .5, W = innerWidth; await tween(rand(7000, 12000), k => { const u = left ? k : 1 - k; d.style.transform = `translate(${-90 + u * (W + 180)}px,${-Math.abs(Math.sin(k * 60)) * 7}px) rotate(${Math.sin(k * 60) * 5}deg) scaleX(${left ? 1 : -1})`; }); await wait(rand(500, 2500)); go(); }; go(); };
$$('[data-cmd]').forEach(x => x.addEventListener('click', () => ({ mess, tidy, duck })[x.dataset.cmd]()));

// The sticky note stays on this page. An agent comes over to stamp it.
const note = document.querySelector('.sticky'), idea = document.getElementById('idea'); let stampT;
idea.addEventListener('input', () => { note.classList.remove('ok'); clearTimeout(stampT); if (idea.value.trim().length > 2) stampT = setTimeout(() => { if (calm) return note.classList.add('ok'); desk.push({ run: async a => { const p = desk.at({ el: note }); await a.to(p.x + 40, p.y + 30); a.press(); note.classList.add('ok'); desk.log(a, 'loves your idea'); } }); }, 900); });

if (!calm) {
  desk.idle.push(async a => { const f = any(desk.objs.filter(o => o.el.classList.contains('folder') && !o.held)); const p = desk.at(f); await a.to(p.x + 34, p.y + 20); await a.press(); f.el.classList.add('open'); desk.log(a.who, `looked in ${f.name}`); await wait(900); f.el.classList.remove('open'); });
  let nudged = 0;
  desk.idle.push(async a => { if (performance.now() - nudged < 9000) return; nudged = performance.now(); const r = document.querySelector('.mid .btn.blue').getBoundingClientRect(), p = desk.el.getBoundingClientRect(); await a.to(r.left - p.left + 30, r.bottom - p.top + 4); desk.log(a.who, 'thinks you should join'); await wait(500); });
  // Arrival: the agents carry the letters into their outlines.
  const letters = desk.objs.filter(o => o.letter), W = innerWidth, H = innerHeight;
  if (scrollY < 40) { letters.forEach((o, i) => put(o, rand(-.16, .16) * W, (i % 2 ? 1 : -1) * rand(.16, .28) * H, rand(-50, 50))); desk.open_with(letters, 380, 35).then(() => desk.log(desk.agents[0], 'finished the headline')); } else desk.run();

  // The quotes fly in as soon as the board shows, one agent per card.
  const quotes = board(document.getElementById('quotes'), 3);
  quotes.objs.forEach((o, i) => put(o, (i % 2 ? 1 : -1) * innerWidth * (innerWidth > 820 ? .6 : 1.1), rand(-80, 80), rand(-24, 24)));
  new IntersectionObserver((es, io) => { if (es[0].isIntersecting) { io.disconnect(); quotes.open_with(quotes.objs, 420, 45); } }, { rootMargin: '0px 0px -18% 0px' }).observe(quotes.el);

  // Typed line.
  const typed = document.querySelector('.typed b'), builds = ['AI teaching assistants', 'code for a robot dog', 'a 24-hour hackathon', 'tools for real companies'];
  (async () => { for (let i = 0; ; i++) { const w = builds[i % builds.length]; for (let n = 1; n <= w.length; n++) { typed.textContent = w.slice(0, n); await wait(42); } await wait(2100); for (let n = w.length; n; n--) { typed.textContent = w.slice(0, n); await wait(18); } } })();

  // Someone on the desk asks how many agents you run, then that many show up.
  const ask = document.querySelector('.ask'), q = ask.querySelector('legend'), question = q.textContent, reply = { 1: 'One agent. Good place to start.', 3: 'Three agents. That works.', 8: 'Eight agents. Busy desk.', 20: 'Twenty?! Okay, here they come.' }, coder = document.querySelector('.coder'), small = matchMedia('(max-width:820px)');
  const seat = () => { if (small.matches) { coder.prepend(ask); document.querySelector('.stage .mid').after(coder); } else document.querySelector('.seat').prepend(ask); }; small.addEventListener('change', seat); seat();
  let askT; $$('button', ask).forEach(x => x.addEventListener('click', () => { $$('button', ask).forEach(y => y.setAttribute('aria-pressed', y === x)); const n = +x.dataset.n, box = ask.parentNode; q.textContent = reply[n]; box.classList.remove('type'); void box.offsetWidth; box.classList.add('type'); crew = n; clearTimeout(calmT); desk.staff(n); desk.log(null, `You asked for ${n} agent${n > 1 ? 's' : ''}`); clearTimeout(askT); askT = setTimeout(() => { q.textContent = question; }, 4200); }));
}

// QuackHacks: one duck for each of the 161 hackers. Scrolling runs the clock down while they file in.
const hack = document.querySelector('.hack'), flock = document.querySelector('.flock'), HACKERS = 161, clockEl = document.querySelector('[data-clock]'), tallies = $$('[data-run]');
const ducks = Array.from({ length: HACKERS }, () => { const d = document.createElement('i'); d.style.setProperty('--w', rand(0, .35).toFixed(2) + 's'); flock.append(d); return d; });
const order = ducks.map((d, i) => [Math.random(), i]).sort((m, n) => m[0] - n[0]).map(m => m[1]);
const seatDucks = () => { const rows = innerWidth > 820 ? 5 : 7, per = Math.ceil(HACKERS / rows); ducks.forEach((d, i) => { const r = i / per | 0, c = i % per, n = Math.min(per, HACKERS - r * per); d.style.left = `${((c + (r % 2 ? .75 : .25)) / n * 104 - 3 + rand(-.5, .5)).toFixed(2)}%`; d.style.bottom = `calc(var(--step) * ${rows - 1 - r} - var(--dk) * .1 + ${rand(-3, 3).toFixed(1)}px)`; d.style.zIndex = r; d.classList.toggle('back', Math.random() < .4); }); };
seatDucks(); matchMedia('(max-width:820px)').addEventListener('change', seatDucks);
let hackN = -1, cheered = false;
const hop = (d, ms = 0) => setTimeout(() => { d.classList.remove('hop'); void d.offsetWidth; d.classList.add('hop'); }, ms);
const runHack = w => {
  const t = Math.max(0, Math.min(1, (w + .25) / .85)), n = Math.round(t * HACKERS); hack.style.setProperty('--run', Math.max(-.5, Math.min(1.5, w)).toFixed(4));
  if (n === hackN) return; hackN = n;
  order.forEach((d, i) => ducks[d].classList.toggle('in', i < n));
  const left = Math.round((1 - t) * 1440); clockEl.textContent = `${String(left / 60 | 0).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`;
  tallies.forEach(e => { e.textContent = Math.round(e.dataset.run * t); });
  if (t === 1 && !cheered) { cheered = true; ducks.forEach(d => hop(d, parseFloat(d.style.left) * 6)); } else if (t < .9) cheered = false;
};
if (calm) ducks.forEach(d => d.classList.add('in')); else { hack.querySelector('dt').textContent = 'left on the clock'; flock.addEventListener('pointerover', e => { if (e.target !== flock) hop(e.target); }); }

// Scrolling clears the desk, then fills the statement with blue letter by letter. Later it runs the hackathon clock.
const hero = document.querySelector('.hero'), stage = document.getElementById('desk'), pin = document.querySelector('.pin'), read = document.querySelector('.read'), nav = document.querySelector('.nav');
const lines = $$('.ln', read).map(l => l.textContent), split = t => t.split(' ').map(w => `<span class="wd">${[...w].map(c => `<i>${c}</i>`).join('')}</span>`).join(' ');
read.innerHTML = `<span class="sr">${lines.join(' ')}</span><span aria-hidden="true">${lines.map(t => `<span class="ln">${split(t)}</span>`).join(' ')}</span>`;
const chars = $$('i', read).map(el => ({ el, k: -1 })), span = (v, a, b) => Math.max(0, Math.min(1, (v - a) / (b - a)));
const marks = [['start', 'Start here'], ['meetings', 'Meetings'], ['trips', 'Company trips'], ['quackhacks', 'QuackHacks'], ['projects', 'Projects'], ['tech-team', 'Tech Team'], ['quotes', 'What members say'], ['partner', 'Work with us'], ['faq', 'Questions'], ['join', 'Come join us']].map(([id, t]) => [document.getElementById(id), t]), where = document.querySelector('.where');
let M; const measure = () => { const wide = innerWidth > 820, top = hack.getBoundingClientRect().top + scrollY; M = { wide, from: wide ? 0 : stage.offsetHeight, run: Math.max(1, hero.offsetHeight - (wide ? 0 : stage.offsetHeight) - innerHeight), hack: top, hackRun: Math.max(1, hack.offsetHeight - innerHeight) }; };
const EDGE = 12; // letters that are part-way to blue at any moment
const render = y => {
  const v = (y - M.from) / M.run, w = (y - M.hack) / M.hackRun;
  if (!calm && M.wide) {
    stage.style.setProperty('--p', ease(span(v, .01, .2)).toFixed(4)); pin.style.setProperty('--t', ease(span(v, .05, .25)).toFixed(4)); hero.classList.toggle('reading', v > .02);
    desk.away = v > .03; desk.live = desk.seen && !desk.away;
  }
  if (!calm) runHack(w);
  const head = calm ? Infinity : span(v, M.wide ? .22 : -.12, .88) * (chars.length + EDGE);
  chars.forEach((c, i) => { const k = Math.max(0, Math.min(1, (head - i) / EDGE)); if (k !== c.k) { c.k = k; c.el.style.setProperty('--k', (k * 100).toFixed(1) + '%'); } });
  nav.classList.toggle('past', y > innerHeight * .5);
  let t = 'Welcome in'; marks.forEach(([e, n]) => { if (e.getBoundingClientRect().top < innerHeight * .4) t = n; }); if (where.textContent !== t) where.textContent = t;
};
// The eased value trails the real scroll position a little, so wheel steps never show.
let cur = scrollY, last = 0, going = 0;
const glide = now => { const d = scrollY - cur, dt = Math.min(50, now - last); last = now; cur = calm || Math.abs(d) < .4 ? scrollY : cur + d * (1 - Math.exp(-dt / 85)); render(cur); going = cur === scrollY ? 0 : requestAnimationFrame(glide); };
const onScroll = () => { if (!going) { last = performance.now(); going = requestAnimationFrame(glide); } };
addEventListener('scroll', onScroll, { passive: true }); new ResizeObserver(() => { measure(); onScroll(); }).observe(document.body); addEventListener('resize', () => { measure(); onScroll(); }); measure(); render(cur);

// Characters watch the pointer, hop and talk.
const bots = $$('.bot');
addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; bots.forEach(b => { const r = b.getBoundingClientRect(); if (r.bottom < -50 || r.top > innerHeight + 50) return; const dx = mouse.x - r.left - r.width / 2, dy = mouse.y - r.top - r.height / 2, d = Math.hypot(dx, dy) || 1, m = Math.min(1, d / 160); b.style.setProperty('--ex', (dx / d * .9 * m).toFixed(2)); b.style.setProperty('--ey', (dy / d * .9 * m).toFixed(2)); }); }, { passive: true });
bots.forEach(b => { const hi = () => { b.classList.remove('hop'); void b.offsetWidth; b.classList.add('hop', 'talk'); clearTimeout(b.t); b.t = setTimeout(() => b.classList.remove('talk'), 1900); }; b.addEventListener('click', hi); b.addEventListener('pointerenter', hi); });

const clock = document.querySelector('.clock time'), tell = () => { clock.textContent = new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Los_Angeles' }); }; tell(); setInterval(tell, 15000);

// Headings ripple under the pointer.
$$('h2,.mark b').forEach(h => { const t = h.textContent; if (h.tagName === 'H2') h.setAttribute('aria-label', t); h.classList.add('hopper'); h.innerHTML = t.split(' ').map(w => `<span aria-hidden="true" style="pointer-events:none">${[...w].map(c => `<span style="pointer-events:auto">${c}</span>`).join('')}</span>`).join(' '); $$('span span', h).forEach(c => { c.style.setProperty('--tw', rand(-9, 9) + 'deg'); c.addEventListener('pointerenter', () => c.classList.add('up')); c.addEventListener('animationend', () => c.classList.remove('up')); }); });

// Photos and logos can be pulled around; they spring back when let go.
$$('.shots > *, .cos li > *, .meet figure, .team figure, .dogwin, .people .co').forEach(e => {
  let s = null, moved = false; e.classList.add('toy'); e.draggable = false; $$('img', e).forEach(i => { i.draggable = false; });
  e.addEventListener('dragstart', v => v.preventDefault());
  e.addEventListener('pointerdown', v => { if (v.button || v.pointerType === 'touch') return; s = [v.clientX, v.clientY]; moved = false; e.getAnimations().forEach(a => a.id === 'spring' && a.cancel()); });
  addEventListener('pointermove', v => { if (!s) return; const x = v.clientX - s[0], y = v.clientY - s[1]; if (!moved && Math.hypot(x, y) < 5) return; moved = true; e.classList.add('held'); e.style.translate = `${x}px ${y}px`; e.style.rotate = `${Math.max(-14, Math.min(14, x / 14))}deg`; });
  addEventListener('pointerup', v => { if (!s) return; const x = v.clientX - s[0], y = v.clientY - s[1], rot = e.style.rotate || '0deg'; s = null; e.classList.remove('held'); e.style.translate = e.style.rotate = ''; if (moved && !calm) e.animate([{ translate: `${x}px ${y}px`, rotate: rot }, { translate: `${-x * .16}px ${-y * .16}px`, rotate: '0deg', offset: .5 }, { translate: `${x * .05}px ${y * .05}px`, offset: .75 }, { translate: '0 0', rotate: '0deg' }], { duration: 650, easing: 'ease-out' }).id = 'spring'; });
  e.addEventListener('click', v => { if (moved) { v.preventDefault(); moved = false; } });
});

// Click a number to count it again.
$$('.nums div').forEach(d => { d.style.cursor = 'pointer'; d.addEventListener('click', () => $$('[data-n]', d).forEach(count)); });
