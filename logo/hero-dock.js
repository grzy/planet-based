// HeroDock (12-23, Ivy picked it from ten: "laid back + loose"). The hero IS the first project card, seen so close that its
// painted frame sits just outside the window. As the page scrolls the card tips back like a table; the paper cutouts lift off
// it, each over its own shadow, leaning up toward you like a pop-up book; the card slides over and stands up first, then the
// peony, the dahlia with its bee, and the sun drop back in. Scrolling up runs it in reverse. One transform on the rig carries
// the frame, the labels and the playable hero together, so nothing can come apart.
// Phones too since 12-25 (Ivy): the first screen is the card, tall, and the big flower laps over its edge. Tablets held upright,
// phones on their side and reduced motion keep the page as it was. (The other moves: protos/hero-card-r3.)
//   HeroDock.k            the hero's current scale (1 at the top); pointer maths divides by it
//   HeroDock.flat(fn)     run fn with the hero at full size (anything that measures it and writes px back)
//   HeroDock.inside(e)    is this pointer on the hero?
//   HeroDock.awake()      full card size and mostly on screen: the instrument plays there too
(() => {
  'use strict';
  const doc = document.documentElement, $ = s => document.querySelector(s);
  const run = $('#dockRun'), dock = $('#dock'), rig = $('#dockRig'), card = $('#dockCard'), objs = $('#objs'), plate = $('.plate[data-k="song"]');
  if (!run || !dock || !rig || !card || !objs || !plate) return;
  const slot = plate.querySelector('.frame'), media = plate.querySelector('.media'), cap = plate.querySelector('.cap');
  const WIDE = matchMedia('(min-width:760px) and (min-aspect-ratio:5/4)'), CALM = matchMedia('(prefers-reduced-motion: reduce)');
  // phones (12-25, Ivy): the same move on a tall card. The hero there runs past the first screen; the card is that first screen,
  // its height taken once (never from the browser's bars sliding away), the rest of the green tucked behind it
  const PHONE = matchMedia('(max-width:759px) and (max-aspect-ratio:4/5)'), hero = $('#hero');
  let ph = false, lastW = 0;
  const LIFT = 110;      // px: how softly the card picks up the page's own speed as it lets go (and gives it back on the way up)
  const TIP = 54, SPIN = 9, STAND = .84;   // how far the card tips back and turns (deg), and how far through it is standing again
  // the cutouts: when each one leaves, how it spins, its own resting angle, how high it floats (of the hero's height), when it drops
  const PARTS = [
    { sel: '.peony',  from: .05, spin: -24, own: 'rotate(-14deg)', high: .23, drop: .60 },
    { sel: '.dahlia', from: .11, spin: 18,  own: 'rotate(9deg)',   high: .26, drop: .68 },
    { sel: '.sun',    from: .17, spin: -26, own: '',               high: .29, drop: .76 }
  ].map(p => ({ ...p, el: objs.querySelector(p.sel) })).filter(p => p.el);
  const bee = objs.querySelector('.bee-rest');
  // the roaming bee (12-25, Ivy): in the air when you scroll, it lifts off the card too, highest and lightest of all; close to
  // the peony it rides the peony's own lift. Its flight keeps writing its own transform, so the lift is on a wrapper round it
  const fly = objs.querySelector('.bee-fly'), BEE = { from: .02, spin: 16, high: .36, drop: .72 }, peony = PARTS.find(p => p.sel === '.peony'), wrap = document.createElement('div');
  if (fly) { wrap.className = 'bee-lift'; wrap.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0'; fly.before(wrap); wrap.append(fly); }
  const shade = document.createElement('div'); shade.className = 'dock-shade'; shade.setAttribute('aria-hidden', 'true'); shade.innerHTML = PARTS.map(() => '<i></i>').join('') + '<i></i>'; rig.insertBefore(shade, objs);

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const pull = u => u + u * u - u * u * u;                                        // answers the first pixel of scroll, comes to rest with no speed left
  const arc = (u, p) => Math.pow(Math.sin(Math.PI * clamp(u)), p);                // nothing at both ends, full in the middle
  let on = false, G = null, s = 0, k = 1, raf = 0, bare = false, inked = false, loose = false, idle = 0;

  function settle() {                                                             // everything back on the card, flat
    if (!loose) return; loose = false;
    rig.style.transformStyle = objs.style.transformStyle = objs.style.overflow = shade.style.display = '';
    lap();
    [...PARTS.map(p => p.el), bee].forEach(e => { if (e) e.style.transform = e.style.willChange = e.style.transformOrigin = ''; });
    PARTS.forEach(p => { p.o = ''; p.el.style.removeProperty('--own'); });
    wrap.style.transform = wrap.style.willChange = wrap.style.transformOrigin = wrap.style.opacity = ''; wrap.style.removeProperty('--own');
  }
  // phones: landed, the big flower laps over the card's edge, like paper; at the top (and while measuring) nothing is touched
  function lap() { if (!ph) return; const down = s > 0 && !bare && G; objs.style.overflow = down ? 'visible' : ''; objs.style.clipPath = down ? `inset(0 -48px ${G.under}px 0)` : ''; }
  function strip() { rig.style.transform = ''; k = 1; settle(); }
  function flat(fn) { if (bare || !on || s <= 0) return fn(); bare = true; strip(); try { return fn(); } finally { bare = false; paint(); } }
  function measure() {
    ph = PHONE.matches; on = (WIDE.matches || ph) && !CALM.matches; doc.classList.toggle('has-dock', on); strip();
    if (!on) { run.style.height = run.style.marginBottom = media.style.aspectRatio = cap.style.opacity = rig.style.willChange = dock.style.height = hero.style.clipPath = objs.style.clipPath = objs.style.overflow = ''; doc.classList.remove('dock-far'); s = 0; G = null; return; }
    dock.style.height = '';
    const W = dock.offsetWidth, full = dock.offsetHeight, H = ph ? Math.min(full, Math.round(full / (window.__heroPh || 1))) : full, cut = full - H, seen = ph ? H : innerHeight;
    dock.style.height = cut ? H + 'px' : '';
    PARTS.forEach(p => { const t = getComputedStyle(p.el).translate.split(' ').map(parseFloat); p.tx = t[0] || 0; p.ty = t[1] || 0; });   // phones nudge the sun and the peony with translate
    media.style.aspectRatio = W + ' / ' + H;                                      // the card's picture is the window, smaller
    run.style.height = H + 'px'; run.style.marginBottom = '0px';
    const t = run.getBoundingClientRect(), f = slot.getBoundingClientRect(), m = media.getBoundingClientRect(), px = v => Math.round(v * devicePixelRatio) / devicePixelRatio;
    const k1 = m.width / W, bx = m.left - f.left, by = m.top - f.top;
    const land = Math.max(24, (seen - f.height) / 2), S = Math.max(1, f.top - t.top - land), D = Math.min(LIFT, S * .15), S2 = S + D;
    run.style.height = H + S2 + 'px'; run.style.marginBottom = -S2 + 'px';        // the hero holds for S2 px of scroll; the cards stay where they were
    card.style.width = f.width + 'px'; card.style.height = f.height + 'px';
    card.style.transform = `translate(${-bx / k1}px,${-by / k1}px) scale(${1 / k1})`;   // the frame, round the full-size hero
    G = { S, S2, D, k1, W, H, cut, under: Math.max(0, objs.offsetHeight - H), top: t.top + scrollY, X: px(m.left - t.left), Y: px(land + by - D) + D };
    s = where(); paint();
  }
  const where = () => G ? clamp(scrollY - G.top, 0, G.S2) : 0;
  const base = u => { const e = pull(clamp(u)); return { x: G.X * e, y: G.Y * e, k: 1 + (G.k1 - 1) * e }; };

  function paint() {
    if (!G || bare) return;
    card.style.visibility = s > 0 ? 'visible' : ''; if (ph) hero.style.clipPath = s > 0 && G.cut ? `inset(0 0 ${G.cut}px 0)` : '';
    if (s <= 0) { strip(); lap(); cap.style.opacity = 0; doc.classList.remove('dock-far'); return; }
    const u = clamp(s / G.S), l = Math.max(0, s - (G.S2 - 2 * G.D)), lift = l * l / (4 * G.D);
    if (u >= 1) { settle(); lap(); k = G.k1; rig.style.transform = `translate3d(${G.X}px,${(G.Y - lift).toFixed(3)}px,0) scale(${G.k1.toFixed(6)})`; }
    else tip(u, lift);
    cap.style.opacity = smooth(G.S - G.D * .6, G.S2, s).toFixed(3);
    doc.classList.toggle('dock-far', s > G.S * .45);                              // the hero's small line leaves: the card's title says it
    if (!inked && s >= G.S2 - 2) { inked = true; cap.classList.add('inked'); }
  }
  function tip(u, lift) {
    const ug = clamp(u / STAND), a = arc(ug, .95), g = base(ug), { W, H } = G, rx = TIP * a, rz = SPIN * a; k = g.k;
    if (!loose) { loose = true; rig.style.transformStyle = objs.style.transformStyle = 'preserve-3d'; objs.style.overflow = 'visible'; objs.style.clipPath = 'none'; shade.style.display = 'block'; }
    const cx = g.x + W * g.k / 2, cy = g.y - lift + H * g.k / 2 + H * .05 * a, kk = g.k.toFixed(6);
    rig.style.transform = `translate3d(${cx.toFixed(2)}px,${cy.toFixed(2)}px,0) perspective(1500px) rotateX(${rx.toFixed(3)}deg) rotate(${(-rz).toFixed(3)}deg) scale3d(${kk},${kk},${kk}) translate(${-W / 2}px,${-H / 2}px)`;
    // where a cutout is in the air: c its centre on the card, h its height
    const pose = (p, c, h) => {
      const v = clamp((u - p.from) / (1 - p.from)), b = base(v);
      const up = smooth(0, .34, v) * (1 - smooth(p.drop, 1, v)), Z = up * H * p.high, z = 1 + (b.k / g.k - 1) * .7, r = arc(v, 1.1) * p.spin;
      const dx = ((b.x + c.x * b.k - g.x) / g.k - c.x) * .55, dy = ((b.y + c.y * b.k - g.y) / g.k - c.y) * .55;
      // it leans up toward you, but never so far that its foot (or its soft edge) would cut through the card
      const lean = Math.min(rx * .62, Math.asin(clamp(Z * .9 / (h * z / 2 + H * .1))) * 180 / Math.PI);
      // lean about the card's own tilt line, then spin flat: a cutout never stretches
      return { up, Z, z, dx, dy, T: `translate3d(${dx.toFixed(2)}px,${dy.toFixed(2)}px,${Z.toFixed(2)}px) rotate(${rz.toFixed(2)}deg) rotateX(${(-lean).toFixed(2)}deg) rotate(${(r - rz).toFixed(2)}deg) scale(${z.toFixed(4)})` };
    };
    const shadow = (i, c, w, h, q, o) => { shade.children[i].style.cssText = `left:${c.x - w / 2}px;top:${c.y - h / 2}px;width:${w}px;height:${h}px;opacity:${(q.up * o).toFixed(3)};transform:translate(${(q.dx + q.Z * .16).toFixed(2)}px,${(q.dy + q.Z * .34).toFixed(2)}px) scale(${(q.z * (1.1 + q.Z / H * .9)).toFixed(4)})`; };
    PARTS.forEach((p, i) => {
      const el = p.el, w = el.offsetWidth, h = el.offsetHeight, c = { x: el.offsetLeft + w / 2 + p.tx, y: el.offsetTop + h / 2 + p.ty }, q = pose(p, c, h), { up, T } = q;
      el.style.willChange = 'transform'; el.style.transform = T + ' ' + p.own;
      const own = (1 - Math.round(up * 14) * .05).toFixed(2); if (p.o !== own) { p.o = own; el.style.setProperty('--own', own); }   // its edge shadow stays behind on the card
      shadow(i, c, w, h, q, .85);
      if (bee && p.sel === '.dahlia') {                                           // the bee rides its flower
        const bw = bee.offsetWidth / 2, bh = bee.offsetHeight / 2, qx = bee.offsetLeft + bw - c.x, qy = bee.offsetTop + bh - c.y;
        bee.style.willChange = 'transform'; bee.style.transformOrigin = `${(bw - qx).toFixed(1)}px ${(bh - qy).toFixed(1)}px`;
        bee.style.transform = `${T} translate3d(${qx.toFixed(1)}px,${qy.toFixed(1)}px,${(up * 4).toFixed(2)}px) rotate(-12deg) translate(${(-qx).toFixed(1)}px,${(-qy).toFixed(1)}px)`;
      }
    });
    if (fly && fly.classList.contains('flying')) roam(u, pose, shadow); else shade.lastChild.style.cssText = 'opacity:0';
  }
  function roam(u, pose, shadow) {
    const m = new DOMMatrixReadOnly(fly.style.transform), w = fly.offsetWidth, h = fly.offsetHeight, at = { x: m.e + w / 2, y: m.f + h / 2 };   // where its flight has it, on the card
    let p = BEE, c = at, hh = h, near = 0;
    if (peony) {
      const e = peony.el, pw = e.offsetWidth, ph = e.offsetHeight, pc = { x: e.offsetLeft + pw / 2 + peony.tx, y: e.offsetTop + ph / 2 + peony.ty };
      near = 1 - smooth(.5, 1.9, Math.hypot(at.x - pc.x, at.y - pc.y) / (pw / 2));   // 1 sitting on the flower, 0 in open air
      if (near) { c = { x: lerp(at.x, pc.x, near), y: lerp(at.y, pc.y, near) }; hh = lerp(h, ph, near); p = {}; ['from', 'spin', 'high', 'drop'].forEach(n => { p[n] = lerp(BEE[n], peony[n], near); }); }
    }
    const q = pose(p, c, hh), { W, H } = G, out = at.x < 0 || at.x > W || at.y < 0 || at.y > H;
    wrap.style.willChange = 'transform'; wrap.style.transformOrigin = `${c.x.toFixed(1)}px ${c.y.toFixed(1)}px`;
    wrap.style.transform = `${q.T} translateZ(${(q.up * 6).toFixed(2)}px) scale(${(1 + q.up * .45 * (1 - near)).toFixed(4)})`;   // small and far up the card: it comes a little nearer than the table's tilt would show
    wrap.style.opacity = out ? (1 - smooth(.55, .9, u)).toFixed(3) : '';          // still off the card's edge as it lands: gone before the card clips it
    wrap.style.setProperty('--own', (1 - q.up * .7).toFixed(2));
    shadow(PARTS.length, at, w, h, q, .8 * (1 - near) * (out ? 0 : 1));
  }
  const kick = () => {
    if (!on) return; clearTimeout(idle); idle = setTimeout(() => { rig.style.willChange = ''; }, 260);   // at rest the layer hint goes, so the card is drawn sharp at its size
    if (where() === s || raf) return;
    raf = requestAnimationFrame(() => { raf = 0; s = where(); rig.style.willChange = 'transform'; paint(); });
  };
  const box = () => $('#hero').getBoundingClientRect();
  function inside(e) { if (!on || s <= 0) return true; const r = box(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; }
  function awake() { if (!on || !G || s < G.S - 1) return false; const r = box(); return Math.min(r.bottom, innerHeight) - Math.max(r.top, 0) > r.height * .6; }
  const bees = () => { if (loose && !bare && !raf) paint(); };                    // its flight took a step: keep the lift under it
  window.HeroDock = { flat, inside, awake, measure, bees, get loose() { return loose; }, get k() { return bare ? 1 : k; }, get p() { return G ? s / G.S2 : 0; }, get on() { return on; }, get span() { return G ? G.S2 : 0; } };

  // whatever lays the hero out in px does it at full size
  const U = window.HeroUnder; if (U) ['layout', 'place'].forEach(n => { const f = U[n]; U[n] = (...a) => flat(() => f(...a)); });
  addEventListener('scroll', kick, { passive: true });
  let rz = 0, rq = 0;
  addEventListener('resize', () => { if (ph && on && innerWidth === lastW) return; lastW = innerWidth; if (!rq) rq = requestAnimationFrame(() => { rq = 0; measure(); }); clearTimeout(rz); rz = setTimeout(measure, 280); });
  [WIDE, PHONE, CALM].forEach(q => q.addEventListener('change', measure));
  if (document.fonts) document.fonts.ready.then(measure);
  addEventListener('load', measure); addEventListener('pageshow', e => { if (e.persisted) measure(); });
  lastW = innerWidth; measure();
})();
