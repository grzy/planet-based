// HeroDock (12-23, Ivy picked it from ten: "laid back + loose"). The hero IS the first project card, seen so close that its
// painted frame sits just outside the window. As the page scrolls the card tips back like a table; the paper cutouts lift off
// it, each over its own shadow, leaning up toward you like a pop-up book; the card slides over and stands up first, then the
// peony, the dahlia with its bee, and the sun drop back in. Scrolling up runs it in reverse. One transform on the rig carries
// the frame, the labels and the playable hero together, so nothing can come apart.
// Phones too since 12-25. 12-26 (Ivy: "it needs to be the same size as the other project cards"): the first screen there is tall and
// the cards are wide, so while the card is tipped back its foot comes up until its picture is the cards' own shape. The headline and
// the slider ride up with the foot, the logo shrinks into its corner, and the cutouts come down smaller, each still on its string.
// Tablets held upright, phones on their side and reduced motion keep the page as it was. (The other moves: protos/hero-card-r3.)
//   HeroDock.k            the hero's current scale (1 at the top); pointer maths divides by it
//   HeroDock.flat(fn)     run fn with the hero at full size (anything that measures it and writes px back)
//   HeroDock.inside(e)    is this pointer on the hero?
//   HeroDock.awake()      full card size and mostly on screen: the instrument plays there too
//   HeroDock.short        phones, landed: the picture is the wide one; .slide = how far a flower moves there for each px it would move in
//                         the tall hero, .text = the headline and slider's own scale (both 1 anywhere else)
(() => {
  'use strict';
  const doc = document.documentElement, $ = s => document.querySelector(s);
  const run = $('#dockRun'), dock = $('#dock'), rig = $('#dockRig'), card = $('#dockCard'), objs = $('#objs'), plate = $('.plate[data-k="song"]');
  if (!run || !dock || !rig || !card || !objs || !plate) return;
  const slot = plate.querySelector('.frame'), media = plate.querySelector('.media'), cap = plate.querySelector('.cap');
  const WIDE = matchMedia('(min-width:760px) and (min-aspect-ratio:5/4)'), CALM = matchMedia('(prefers-reduced-motion: reduce)');
  // phones (12-25, Ivy): the hero there runs past the first screen; the card starts as that first screen, its height taken once
  // (never from the browser's bars sliding away), the rest of the green tucked behind it
  const PHONE = matchMedia('(max-width:759px) and (max-aspect-ratio:4/5)'), hero = $('#hero');
  const art = { mark: $('.hero .mark'), text: ['.hero .thesis', '.hero .pbs', '.hs-hint'] }, SLIDE = .2, BEE_S = .8, WORDS = .88, NOTE = .65;   // 12-26 (Ivy): on the card the headline and "tap" are a little smaller again; the slider keeps its size
  // the painted frame is never resized on the way (that repaints it at every step): it stays tall, and its foot is a clip, with the
  // label strip and the card's shadow sliding up to meet it
  const frame = card.querySelector('.frame'), pic = card.querySelector('.media'), band = card.querySelector('.band'), cast = document.createElement('div'); cast.className = 'dock-cast'; card.prepend(cast);
  let ph = false, lastW = 0, posed = false, short = false;
  // 12-26 (Ivy, on her iPhone: "quite glitchy"): iPhone Safari sends scroll messages unevenly, and it redraws a layer whenever the
  // stack of layers changes. So on phones, once the hero has settled, everything stays in its moving form the whole time (at the top it is
  // the same picture, flat); the card glides after the finger on every frame (GLIDE: how far behind, in ms); and it lets go of the
  // window exactly where the page's own scrolling takes over, with no last stretch of ours to keep in step
  const GLIDE = 60;
  let ready = false, glide = 0, glideT = 0, movedAt = 0;
  const LIFT = 110;      // px: how softly the card picks up the page's own speed as it lets go (and gives it back on the way up)
  const TIP = 54, SPIN = 9, STAND = .84;   // how far the card tips back and turns (deg), and how far through it is standing again
  // the cutouts: when each one leaves, how it spins, its own resting angle, how high it floats (of the hero's height), when it drops;
  // at, size: phones, on the wide picture: its middle and its width, both of the picture's height
  const PARTS = [
    { sel: '.peony',  from: .05, spin: -24, own: 'rotate(-14deg)', high: .23, drop: .60, at: .29, size: .245 },
    { sel: '.dahlia', from: .11, spin: 18,  own: 'rotate(9deg)',   high: .26, drop: .68, at: .70, size: .47 },
    { sel: '.sun',    from: .17, spin: -26, own: '',               high: .29, drop: .76, at: .35, size: .40 }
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
    [...PARTS.map(p => p.el), bee].forEach(e => { if (e) e.style.transform = e.style.willChange = e.style.transformOrigin = ''; });
    PARTS.forEach(p => { p.o = ''; p.el.style.removeProperty('--own'); });
    wrap.style.transform = wrap.style.willChange = wrap.style.transformOrigin = wrap.style.opacity = ''; wrap.style.removeProperty('--own');
  }
  // ---------- phones: from the tall first screen to the wide picture ----------
  const middle = p => { const w = p.el.offsetWidth, h = p.el.offsetHeight; return { x: p.el.offsetLeft + w / 2 + p.tx, y: p.el.offsetTop + h / 2 + p.ty, w, h }; };
  // where a cutout comes down on the wide picture: straight up or down its own string, and smaller. d = the way there from its place in the hero
  function spot(p, c) { const m = parseFloat(p.el.style.marginTop) || 0; return { d: G.h1 * p.at + m * SLIDE - c.y, e: p.size * G.h1 / c.w }; }
  // a cutout moved by d still sways about its own middle: the pivot goes with it, and the move is written last
  const pivot = (x, y, d) => `${x.toFixed(2)}px ${(y + d).toFixed(2)}px`, by = d => ` translate(0px,${d.toFixed(2)}px)`;
  const reach = q => { const w = G.T.bar.w, r = G.T.bar.r; return (w * q - 2 * r) / (w - 2 * r); };   // how far the slider's sun travels on the shorter bar
  function shape(e) {                                                             // e: 0 the first screen, 1 the wide picture
    const h = lerp(G.H, G.h1, e), T = G.T, up = ((G.H - h) * G.k1).toFixed(2) + 'px';
    if (!posed) { posed = true; [band, cast, art.mark, ...T.els.map(t => t.el)].forEach(x => { if (x) x.style.willChange = 'transform'; }); }
    frame.style.clipPath = `inset(-1px -1px ${up} -1px)`; pic.style.clipPath = `inset(-2px -2px ${up} -2px)`; band.style.transform = cast.style.transform = `translate(0px,-${up})`;
    hero.style.clipPath = `inset(0 0 ${s > 0 ? (G.full - h).toFixed(2) : 0}px 0)`;
    const z = lerp(1, T.s, e), foot = h - lerp(G.H - T.y, T.x, e);                // the headline and the slider hold on to the foot
    const zw = lerp(1, T.s * WORDS, e);                                           // the headline sits as far above the slider as the slider's own size asks, and starts on the same edge
    T.els.forEach(t => { const zz = t.bar ? z : zw; t.el.style.transformOrigin = '0 0'; t.el.style.transform = `translate(${(T.x + (t.x - T.x) * zz - t.x).toFixed(2)}px,${(foot + (t.b - T.y) * z - t.h * zz - t.y).toFixed(2)}px) scale(${zz.toFixed(4)})`; });
    if (T.bar) { const q = lerp(1, WORDS, e); T.bar.el.style.setProperty('--bar', q.toFixed(4)); T.bar.el.style.setProperty('--run', reach(q).toFixed(4)); }   // the bar still ends with the words: only its length changes
    if (T.mark) { art.mark.style.transformOrigin = '0 0'; art.mark.style.transform = `translate(0px,${((T.x * 1.5 - T.mark.y) * e).toFixed(2)}px) scale(${lerp(1, T.mark.s, e).toFixed(4)})`; }
    return h;
  }
  function note(m, c, q) {                                                        // "tap" comes down with the sun: in the open green to its left, level with its face
    const n = objs.querySelector('.tapme'), b = n && n.firstElementChild; if (!b || !b.offsetWidth) return;
    const x = b.offsetLeft + b.offsetWidth / 2, y = b.offsetTop + b.offsetHeight / 2, e = lerp(1, NOTE, m);
    n.style.transformOrigin = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
    n.style.transform = `translate(${((c.x - c.w * q.e / 2 - 13 - b.offsetWidth * NOTE / 2 - x) * m).toFixed(2)}px,${((c.y + q.d - y) * m).toFixed(2)}px) scale(${e.toFixed(4)})`;
  }
  function flyTo(at, near, m) {                                                   // the roaming bee: its path is drawn for the tall hero, so it is squeezed to fit; at the peony it goes with the peony
    const c = middle(peony), q = spot(peony, c); return { d: lerp(at.y * (G.h1 / G.H - 1), q.d, near) * m, e: lerp(1, lerp(BEE_S, q.e, near), m) };
  }
  function unshape() {
    short = false; if (!posed) return; posed = false;
    [...PARTS.map(p => p.el), bee, wrap, art.mark, band, cast, ...(G && G.T ? G.T.els.map(t => t.el) : []), objs.querySelector('.tapme')].forEach(e => { if (e) e.style.transform = e.style.transformOrigin = e.style.willChange = ''; });
    if (G && G.T && G.T.bar) ['--bar', '--run'].forEach(v => G.T.bar.el.style.removeProperty(v));
    frame.style.clipPath = pic.style.clipPath = hero.style.clipPath = objs.style.overflow = objs.style.clipPath = '';
  }
  function strip() { rig.style.transform = ''; k = 1; settle(); unshape(); }
  function flat(fn) { if (bare || !on || s <= 0) return fn(); bare = true; strip(); try { return fn(); } finally { bare = false; paint(); } }
  function measure() {
    ph = PHONE.matches; on = (WIDE.matches || ph) && !CALM.matches; strip(); doc.classList.toggle('has-dock', on); doc.classList.toggle('dock-ph', on && ph);
    if (!on) { run.style.height = run.style.marginBottom = media.style.aspectRatio = cap.style.opacity = rig.style.willChange = dock.style.height = hero.style.clipPath = objs.style.clipPath = objs.style.overflow = ''; doc.classList.remove('dock-far'); s = 0; G = null; return; }
    dock.style.height = '';
    const W = dock.offsetWidth, full = dock.offsetHeight, H = ph ? Math.min(full, Math.round(full / (window.__heroPh || 1))) : full, seen = ph ? H : innerHeight;
    dock.style.height = full > H ? H + 'px' : '';
    PARTS.forEach(p => { const t = getComputedStyle(p.el).translate.split(' ').map(parseFloat); p.tx = t[0] || 0; p.ty = t[1] || 0; });   // phones nudge the sun and the peony with translate
    media.style.aspectRatio = ph ? '' : W + ' / ' + H;                            // the card's picture is the window, smaller; on phones it is the same shape as every other card's
    run.style.height = H + 'px'; run.style.marginBottom = '0px';
    const t = run.getBoundingClientRect(), f = slot.getBoundingClientRect(), m = media.getBoundingClientRect(), px = v => Math.round(v * devicePixelRatio) / devicePixelRatio;
    const k1 = m.width / W, bx = m.left - f.left, by = m.top - f.top, tall = ph ? cap.getBoundingClientRect().bottom - f.top : f.height;   // phones: the card and its words are centred together
    const land = Math.max(24, (seen - tall) / 2), S = Math.max(1, f.top - t.top - land), D = ph ? 0 : Math.min(LIFT, S * .15), S2 = S + D;
    run.style.height = H + S2 + 'px'; run.style.marginBottom = -S2 + 'px';        // the hero holds for S2 px of scroll; the cards stay where they were
    card.style.width = f.width + 'px'; card.style.height = f.height + 'px';
    card.style.transform = `translate(${-bx / k1}px,${-by / k1}px) scale(${1 / k1})`;   // the frame, round the full-size hero
    G = { S, S2, D, k1, W, H, top: t.top + scrollY, X: px(m.left - t.left), Y: px(land + by - D) + D };
    if (ph) {
      const h1 = m.height / k1, o = hero.getBoundingClientRect(), R = e => { const r = e.getBoundingClientRect(); return { el: e, x: r.left - o.left, y: r.top - o.top, b: r.bottom - o.top, h: r.height }; };
      card.style.height = f.height + (H - h1) * k1 + 'px'; cast.style.height = f.height + 'px';
      const els = art.text.map($).filter(Boolean).map(R), bar = hero.querySelector('.pbs .strip'), mk = art.mark && R(art.mark), y = bar ? R(bar).b : H - 20, x = mk ? mk.x : 20;
      G.h1 = h1; G.full = hero.offsetHeight; G.under = Math.max(0, objs.offsetHeight - h1); G.foot = (f.bottom - m.bottom) / k1;
      G.T = { els, x, y, s: els.length ? Math.min(1, .325 * h1 / (y - els[0].y)) : 1, mark: mk && { y: mk.y, s: Math.min(1, .225 * h1 / mk.h) } };
      const sl = els.find(t => t.el.matches('.pbs')); if (sl) { sl.bar = true; G.T.bar = { el: sl.el, w: sl.el.clientWidth, r: sl.el.querySelector('.psun').offsetWidth / 2 }; }
    }
    s = where(); paint();
  }
  const where = () => G ? clamp(scrollY - G.top, 0, G.S2) : 0;
  const base = u => { const e = pull(clamp(u)); return { x: G.X * e, y: G.Y * e, k: 1 + (G.k1 - 1) * e }; };

  function paint() {
    if (!G || bare) return;
    card.style.visibility = s > 0 ? 'visible' : ''; if (ph) card.style.opacity = s > 0 ? 1 : '';
    if (s <= 0 && !(ph && ready)) { strip(); cap.style.opacity = 0; doc.classList.remove('dock-far'); return; }
    const u = clamp(s / G.S), l = Math.max(0, s - (G.S2 - 2 * G.D)), lift = G.D ? l * l / (4 * G.D) : 0;
    if (ph) { tip(u, 0); short = u >= 1; }
    else if (u >= 1) { settle(); k = G.k1; rig.style.transform = `translate3d(${G.X}px,${(G.Y - lift).toFixed(3)}px,0) scale(${G.k1.toFixed(6)})`; }
    else tip(u, lift);
    cap.style.opacity = (ph ? smooth(G.S - 70, G.S, s) : smooth(G.S - G.D * .6, G.S2, s)).toFixed(3);
    doc.classList.toggle('dock-far', s > G.S * .45);                              // the hero's small line leaves: the card's title says it
    if (!inked && s >= G.S2 - 2) { inked = true; cap.classList.add('inked'); }
  }
  function tip(u, lift) {
    const ug = clamp(u / STAND), a = arc(ug, .95), g = base(ug), { W, H } = G, rx = TIP * a, rz = SPIN * a; k = g.k; short = false;
    const hh = ph ? shape(smooth(0, 1, ug)) : H, air = ph ? lerp(H, hh, .65) : H;   // the card's height just now; over a shorter card things float lower
    if (!loose) { loose = true; rig.style.transformStyle = objs.style.transformStyle = 'preserve-3d'; objs.style.overflow = 'visible'; objs.style.clipPath = 'none'; shade.style.display = 'block'; }
    const cx = g.x + W * g.k / 2, cy = g.y - lift + hh * g.k / 2 + hh * .05 * a, kk = g.k.toFixed(6);
    rig.style.transform = `translate3d(${cx.toFixed(2)}px,${cy.toFixed(2)}px,0) perspective(1500px) rotateX(${rx.toFixed(3)}deg) rotate(${(-rz).toFixed(3)}deg) scale3d(${kk},${kk},${kk}) translate(${-W / 2}px,${-hh / 2}px)`;
    if (ph) shade.style.clipPath = `inset(-200px -200px ${Math.max(0, G.full - hh - G.foot).toFixed(1)}px -200px)`;   // a shadow falls on the card, never past its foot
    // where a cutout is in the air: c its centre on the card, h its height
    const pose = (p, c, h, to) => {                                               // to: phones, where it comes down (d px up its string, e its size)
      const v = clamp((u - p.from) / (1 - p.from)), b = base(v);
      const up = smooth(0, .34, v) * (1 - smooth(p.drop, 1, v)), Z = up * air * p.high, m = to ? smooth(.08, 1, v) : 0, go = to ? to.d * m : 0, z = (1 + (b.k / g.k - 1) * .7) * (to ? lerp(1, to.e, m) : 1), r = arc(v, 1.1) * p.spin;
      const dx = ((b.x + c.x * b.k - g.x) / g.k - c.x) * .55, dy = ((b.y + (c.y + go) * b.k - g.y) / g.k - c.y - go) * .55;
      // it leans up toward you, but never so far that its foot (or its soft edge) would cut through the card
      const lean = Math.min(rx * .62, Math.asin(clamp(Z * .9 / (h * z / 2 + H * .1))) * 180 / Math.PI);
      // lean about the card's own tilt line, then spin flat: a cutout never stretches
      return { up, Z, z, dx, dy, go, m, T: `translate3d(${dx.toFixed(2)}px,${dy.toFixed(2)}px,${Z.toFixed(2)}px) rotate(${rz.toFixed(2)}deg) rotateX(${(-lean).toFixed(2)}deg) rotate(${(r - rz).toFixed(2)}deg) scale(${z.toFixed(4)})` };
    };
    const shadow = (i, c, w, h, q, o) => { shade.children[i].style.cssText = `left:${c.x - w / 2}px;top:${c.y - h / 2}px;width:${w}px;height:${h}px;opacity:${(q.up * o).toFixed(3)};transform:translate(${(q.dx + q.Z * .16).toFixed(2)}px,${(q.dy + q.go + q.Z * .34).toFixed(2)}px) scale(${(q.z * (1.1 + q.Z / H * .9)).toFixed(4)})`; };
    PARTS.forEach((p, i) => {
      const el = p.el, w = el.offsetWidth, h = el.offsetHeight, c = { x: el.offsetLeft + w / 2 + p.tx, y: el.offsetTop + h / 2 + p.ty }, q = pose(p, c, h, ph && spot(p, { ...c, w })), { up, T } = q;
      el.style.willChange = 'transform'; el.style.transform = T + ' ' + p.own + (ph ? by(q.go) : ''); if (ph) el.style.transformOrigin = pivot(w / 2, h / 2, q.go);
      if (ph && p.sel === '.sun') note(q.m, { ...c, w }, spot(p, { ...c, w }));
      const own = (ph ? 1 - Math.round(up * 4) * .175 : 1 - Math.round(up * 14) * .05).toFixed(2); if (p.o !== own) { p.o = own; el.style.setProperty('--own', own); }   // its edge shadow stays behind on the card
      shadow(i, c, w, h, q, .85);
      if (bee && p.sel === '.dahlia') {                                           // the bee rides its flower
        const bw = bee.offsetWidth / 2, bh = bee.offsetHeight / 2, qx = bee.offsetLeft + bw - c.x, qy = bee.offsetTop + bh - c.y;
        bee.style.willChange = 'transform'; bee.style.transformOrigin = ph ? pivot(bw - qx, bh - qy, q.go) : `${(bw - qx).toFixed(1)}px ${(bh - qy).toFixed(1)}px`;
        bee.style.transform = `${T} translate3d(${qx.toFixed(1)}px,${qy.toFixed(1)}px,${(up * 4).toFixed(2)}px) rotate(-12deg) translate(${(-qx).toFixed(1)}px,${(-qy).toFixed(1)}px)${ph ? by(q.go) : ''}`;
      }
    });
    if (fly && fly.classList.contains('flying')) roam(u, pose, shadow); else shade.lastChild.style.cssText = 'opacity:0';
  }
  function bird() {                                                               // where the roaming bee's flight has it, on the card; near: 1 sitting on the peony, 0 in open air
    const m = new DOMMatrixReadOnly(fly.style.transform), w = fly.offsetWidth, h = fly.offsetHeight, at = { x: m.e + w / 2, y: m.f + h / 2 }; let near = 0, pc = null, ph = 0;
    if (peony) {
      const e = peony.el, pw = e.offsetWidth; ph = e.offsetHeight; pc = { x: e.offsetLeft + pw / 2 + peony.tx, y: e.offsetTop + ph / 2 + peony.ty };
      near = 1 - smooth(.5, 1.9, Math.hypot(at.x - pc.x, at.y - pc.y) / (pw / 2));
    }
    return { at, w, h, near, pc, ph };
  }
  function roam(u, pose, shadow) {
    const { at, w, h, near, pc, ph: tall } = bird(); let p = BEE, c = at, hh = h;
    if (near) { c = { x: lerp(at.x, pc.x, near), y: lerp(at.y, pc.y, near) }; hh = lerp(h, tall, near); p = {}; ['from', 'spin', 'high', 'drop'].forEach(n => { p[n] = lerp(BEE[n], peony[n], near); }); }
    const q = pose(p, c, hh, ph && peony && flyTo(at, near, 1)), { W, H } = G, out = at.x < 0 || at.x > W || at.y < 0 || at.y > H;
    wrap.style.willChange = 'transform'; wrap.style.transformOrigin = `${c.x.toFixed(1)}px ${c.y.toFixed(1)}px`;
    wrap.style.transform = `${ph ? by(q.go) + ' ' : ''}${q.T} translateZ(${(q.up * 6).toFixed(2)}px) scale(${(1 + q.up * .45 * (1 - near)).toFixed(4)})`;   // small and far up the card: it comes a little nearer than the table's tilt would show
    wrap.style.opacity = ph && u >= 1 ? (1 - smooth(0, 26, -(at.y + q.go))).toFixed(3) : out ? (1 - smooth(.55, .9, u)).toFixed(3) : '';          // still off the card's edge as it lands: gone before the card clips it
    if (!ph) wrap.style.setProperty('--own', (1 - q.up * .7).toFixed(2));
    shadow(PARTS.length, at, w, h, q, .8 * (1 - near) * (out ? 0 : 1));
  }
  function follow1(now) {                                                         // phones: one frame of the glide
    const dt = Math.min(50, Math.max(1, now - glideT)), to = where(); glideT = now;
    s += (to - s) * (1 - Math.exp(-dt / GLIDE)); if (Math.abs(to - s) < .3) s = to;
    paint(); glide = s !== to || now - movedAt < 160 ? requestAnimationFrame(follow1) : 0;
  }
  const kick = () => {
    if (!on) return;
    if (ph) { movedAt = performance.now(); if (!glide && where() !== s) { glideT = movedAt - 16; glide = requestAnimationFrame(follow1); } return; }
    clearTimeout(idle); idle = setTimeout(() => { rig.style.willChange = ''; }, 260);   // at rest the layer hint goes, so the card is drawn sharp at its size
    if (where() === s || raf) return;
    raf = requestAnimationFrame(() => { raf = 0; s = where(); rig.style.willChange = 'transform'; paint(); });
  };
  const box = () => { const r = hero.getBoundingClientRect(); return short ? { left: r.left, right: r.right, top: r.top, bottom: r.top + G.h1 * k, height: G.h1 * k } : r; };   // phones, landed: only the picture, never the green tucked behind the page
  function inside(e) { if (!on || s <= 0) return true; const r = box(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; }
  function awake() { if (!on || !G || s < G.S - 1) return false; const r = box(); return Math.min(r.bottom, innerHeight) - Math.max(r.top, 0) > r.height * .6; }
  const bees = () => { if ((loose || short) && !bare && !raf && !glide) paint(); };                    // its flight took a step: keep the lift under it
  function follow(ms) { if (!short) return; const t0 = performance.now(), f = now => { bees(); if (now - t0 < ms) requestAnimationFrame(f); }; requestAnimationFrame(f); }   // a flower is being slid for you (a shared song)
  window.HeroDock = { flat, inside, awake, measure, bees, follow, get loose() { return loose; }, get short() { return short; }, get slide() { return short ? SLIDE : 1; }, get text() { return short ? G.T.s : 1; }, get bar() { return short && G.T.bar ? reach(WORDS) : 1; }, get k() { return bare ? 1 : k; }, get p() { return G ? s / G.S2 : 0; }, get on() { return on; }, get span() { return G ? G.S2 : 0; } };

  // whatever lays the hero out in px does it at full size
  const U = window.HeroUnder; if (U) ['layout', 'place'].forEach(n => { const f = U[n]; U[n] = (...a) => flat(() => f(...a)); });
  addEventListener('scroll', kick, { passive: true });
  let rz = 0, rq = 0;
  addEventListener('resize', () => { if (ph && on && innerWidth === lastW) return; lastW = innerWidth; if (!rq) rq = requestAnimationFrame(() => { rq = 0; measure(); }); clearTimeout(rz); rz = setTimeout(measure, 280); });
  [WIDE, PHONE, CALM].forEach(q => q.addEventListener('change', measure));
  // as soon as the entrance is over (people scroll before the logo has folded), phones keep everything in its moving form
  const arm = () => { if (ready) return; ready = true; doc.classList.add('dock-ready'); if (ph && on && !glide) paint(); };
  const soon = setInterval(() => { if (!window.__heroSettled) return; clearInterval(soon); setTimeout(arm, 250); }, 150);
  if (document.fonts) document.fonts.ready.then(measure);
  addEventListener('load', measure); addEventListener('pageshow', e => { if (e.persisted) measure(); });
  lastW = innerWidth; measure();
})();
