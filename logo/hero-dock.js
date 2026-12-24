// HeroDock (12-23, Ivy): the hero is an instrument, and it is also the first project. As the page scrolls, the whole hero
// (strings, sun, flowers, logo, slider) shrinks where it stands into the first card's picture, on the right; the card's
// painted frame rises underneath and meets it, and the words arrive on the left. Then it scrolls away with its card, still
// playable. Desktop only: phones, portrait windows and reduced motion keep the page exactly as it was (the card is hidden).
//   HeroDock.k            the hero's current scale (1 at the top); pointer maths divides by it
//   HeroDock.flat(fn)     run fn with the hero at full size (anything that measures it and writes px back)
//   HeroDock.inside(e)    is this pointer inside what can be seen of the hero?
//   HeroDock.awake()      docked and mostly on screen: the instrument plays there too
(() => {
  'use strict';
  const doc = document.documentElement, run = document.getElementById('dockRun'), dock = document.getElementById('dock');
  const plate = document.querySelector('.plate[data-k="song"]'); if (!run || !dock || !plate) return;
  const frame = plate.querySelector('.frame'), media = plate.querySelector('.media'), cap = plate.querySelector('.cap'), dahlia = dock.querySelector('.dahlia');
  const WIDE = matchMedia('(min-width:760px) and (min-aspect-ratio:5/4)'), CALM = matchMedia('(prefers-reduced-motion: reduce)');
  const LAND = .92;      // the picture is in place this far through; the frame slides the last bit under it
  const TAU = 70;        // ms: a light lag, so a wheel's steps read as one move
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  let on = false, G = null, p = 0, goal = 0, k = 1, raf = 0, last = 0, bare = false, inked = false, win = null;

  function strip() { dock.style.transform = dock.style.clipPath = ''; ['--dl', '--dr', '--dt', '--db', '--dhint', '--dedge', '--dk'].forEach(v => dock.style.removeProperty(v)); k = 1; win = null; }
  function flat(fn) {
    if (bare || !on || p <= 0) return fn();
    bare = true; strip(); try { return fn(); } finally { bare = false; paint(); }
  }
  function measure() {
    on = WIDE.matches && !CALM.matches; doc.classList.toggle('has-dock', on);
    strip();
    if (!on) { run.style.height = run.style.marginBottom = ''; cap.style.opacity = ''; dock.style.willChange = ''; p = 0; G = null; return; }
    const W = dock.offsetWidth, H = dock.offsetHeight;
    run.style.height = H + 'px'; run.style.marginBottom = '0px';
    const t = run.getBoundingClientRect(), f = frame.getBoundingClientRect(), m = media.getBoundingClientRect();
    const land = Math.max(24, Math.round((innerHeight - f.height) / 2)), S = Math.max(1, f.top - t.top - land);
    run.style.height = H + S + 'px'; run.style.marginBottom = -S + 'px';      // the hero sticks for S px of scroll; the cards stay where they were
    const box = { x: m.left - t.left, y: land + m.top - f.top, w: m.width, h: m.height };
    // the picture is a little squarer than the window: crop the empty left first, and never the dahlia
    const kz = Math.max(box.w / W, box.h / H), exX = W - box.w / kz, exY = H - box.h / kz;
    const free = W - (dahlia.offsetLeft + dahlia.offsetWidth) - W * .03, r = clamp(free, 0, exX);
    G = { W, H, S, box, top: t.top + scrollY, lf: exX > .5 ? (exX - r) / exX : .5,
      tf: exY > .5 ? 1 - clamp(H - (dahlia.offsetTop + dahlia.offsetHeight) - H * .03, 0, exY / 2) / exY : .5 };
    goal = where(); if (!raf) { p = goal; paint(); }
  }
  const where = () => G ? clamp((scrollY - G.top) / G.S) : 0;
  function paint() {
    if (!G || bare) return;
    if (p <= 0) { strip(); dock.style.willChange = ''; cap.style.opacity = 0; return; }
    const e = ease(clamp(p / LAND)), b = G.box, W = G.W, H = G.H;
    const x = b.x * e, y = b.y * e, w = lerp(W, b.w, e), h = lerp(H, b.h, e);
    k = Math.max(w / W, h / H);
    const exX = Math.max(0, W - w / k), exY = Math.max(0, H - h / k), l = exX * G.lf, r = exX - l, tp = exY * G.tf, bt = exY - tp;
    win = { l, r, t: tp, b: bt };
    dock.style.transform = `translate3d(${(x - l * k).toFixed(2)}px,${(y - tp * k).toFixed(2)}px,0) scale(${k.toFixed(5)})`;
    dock.style.clipPath = `inset(${tp.toFixed(2)}px ${r.toFixed(2)}px ${bt.toFixed(2)}px ${l.toFixed(2)}px)`;
    // the type and the slider step inward by what the crop takes, so nothing is cut off
    [['--dl', l], ['--dr', r], ['--dt', tp], ['--db', bt]].forEach(([n, v]) => dock.style.setProperty(n, v.toFixed(2) + 'px'));
    dock.style.willChange = p < 1 ? 'transform' : '';
    dock.style.setProperty('--dedge', smooth(.8, 1, p).toFixed(3)); dock.style.setProperty('--dk', k.toFixed(4));
    dock.style.setProperty('--dhint', (1 - smooth(.35, .75, p)).toFixed(3));
    cap.style.opacity = smooth(.74, 1, p).toFixed(3);
    if (!inked && p > .97) { inked = true; cap.classList.add('inked'); }
  }
  function tick(now) {
    raf = 0; const dt = Math.min(64, now - (last || now - 16)); last = now;
    p = Math.abs(goal - p) < .0008 ? goal : lerp(p, goal, 1 - Math.exp(-dt / TAU)); paint();
    if (p !== goal) raf = requestAnimationFrame(tick); else last = 0;
  }
  const kick = () => { if (!on) return; goal = where(); if (!raf && p !== goal) raf = requestAnimationFrame(tick); };
  function inside(e) {
    if (!on || !win) return true;
    const r = dock.getBoundingClientRect();
    return e.clientX >= r.left + win.l * k && e.clientX <= r.right - win.r * k && e.clientY >= r.top + win.t * k && e.clientY <= r.bottom - win.b * k;
  }
  function awake() {
    if (!on || p < .999) return false;
    const r = dock.getBoundingClientRect(), t = r.top + win.t * k, b = r.bottom - win.b * k;
    return Math.min(b, innerHeight) - Math.max(t, 0) > (b - t) * .6;
  }
  window.HeroDock = { flat, inside, awake, measure, get k() { return bare ? 1 : k; }, get p() { return p; }, get on() { return on; } };

  // whatever lays the hero out in px does it at full size
  const U = window.HeroUnder; if (U) ['layout', 'place'].forEach(n => { const f = U[n]; U[n] = (...a) => flat(() => f(...a)); });
  addEventListener('scroll', kick, { passive: true });
  let rz = 0, rq = 0;
  addEventListener('resize', () => { if (!rq) rq = requestAnimationFrame(() => { rq = 0; measure(); }); clearTimeout(rz); rz = setTimeout(measure, 280); });
  [WIDE, CALM].forEach(q => q.addEventListener('change', measure));
  if (document.fonts) document.fonts.ready.then(measure);
  addEventListener('load', measure); addEventListener('pageshow', e => { if (e.persisted) measure(); });
  measure();
})();
