// About: a small text box in the middle, with photos circling it on a tilted oval,
// like the ring around a planet: bigger as they come close, smaller as they go far. It leans a little with your mouse. Scroll (or pull its corner) and the box grows and more words stack in.
// Point at a photo and it steps forward, and the lines in the box roll over to a note about it.
// Keep scrolling: the box slides up, and the photos gather into a pile at the bottom.
// Click, swipe, or use the dots to flip through them.
{
  // Feel free to play with these
  const LAP = 92;      // seconds for one full trip around
  const TILT = 0.27;   // how much the oval leans: 0 is flat
  const FAR = 0.86;    // size of a photo at the far side
  const CLOSE = 1.1;   // size of a photo at the near side
  const BOB = 4;       // how far each photo floats up and down, in pixels
  const WIGGLE = 1.3;  // how far each photo leans side to side, in degrees
  const GROW = 1.1;    // size of the photo you point at
  const OPEN = 1.3;    // how much scrolling opens the box, in screen heights
  const HOLD = 0.18;   // a little more scrolling to finish reading
  const GATHER = 0.85; // how much scrolling gathers the photos
  const TOP = 1.07;    // in the pile, how much bigger the top photo is
  const SWAY = 1.5;    // and how far it leans side to side, in degrees
  const WIDE = 548;    // how wide the box gets, in pixels

  const area = document.querySelector('.orbit'), sky = area.querySelector('.sky'), box = area.querySelector('.tb'), text = box.querySelector('.tb-text');
  const cap = box.querySelector('.cap'), line = box.querySelector('.tb-line'), grip = box.querySelector('.tb-grip'), mouse = box.querySelector('.tb-mouse'), label = box.querySelector('.tb-size');
  const poke = area.querySelector('.poke');
  const words = [...area.querySelectorAll('.word')];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const buttons = [...area.querySelectorAll('.ring button')];
  // Their shapes come from the page
  const photos = buttons.map((el, i) => { const css = getComputedStyle(el); return { el, w: +css.getPropertyValue('--w'), h: +css.getPropertyValue('--h'), size: 1, out: -1, start: Infinity, wave: i * 2.1 }; });
  const cut = (n) => Math.max(0, Math.min(1, n)), mix = (a, b, t) => a + (b - a) * t;

  // Every word of the longer part, on its own, so they can arrive one at a time
  const stack = [];
  box.querySelectorAll('.more-words p').forEach((p) => {
    [...p.childNodes].forEach((n) => {
      if (n.nodeType !== 3) { stack.push(n); return; }
      n.replaceWith(...n.textContent.split(/(\s+)/).filter(Boolean).map((w) => {
        if (!w.trim()) return w;
        const s = document.createElement('span');
        s.textContent = w;
        stack.push(s);
        return s;
      }));
    });
  });

  /* Sizes */
  let scale = 1, small = false, shut = [0, 0], wide = [0, 0];
  const measure = () => {
    const W = sky.clientWidth, H = sky.clientHeight;
    small = W <= 760;
    const unit = small ? Math.min(0.8, W / 480) : Math.max(0.68, Math.min(1.12, W / 1160, (H - 30) / 640));
    area.style.setProperty('--unit', unit);
    scale = unit;
    poke.style.setProperty('--x', `${(small ? 66 * 1.32 : 76 * 1.16) * unit}px`);
    poke.style.setProperty('--y', `${(small ? 132 : 94) + 66 * unit * (small ? 1.32 : 1.16)}px`);
    // The small box fits its lines, the big one fits everything
    const big = small ? W - 32 : WIDE * Math.max(1, Math.min(1.2, unit));
    text.style.width = `${big}px`;
    const pad = parseFloat(getComputedStyle(text).paddingLeft), left = text.getBoundingClientRect().left;
    const reach = [text.querySelector('h1'), ...text.querySelectorAll('.roles > li')].map((el) => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect().right - left; });
    const roles = text.querySelector('.roles');
    // The captions take the place of the roles, so the longest one has to fit as well
    const test = document.createElement('div');
    test.className = 'notes';
    test.style.visibility = 'hidden';
    test.innerHTML = `<div class="now say">${photos.flatMap((p) => p.note).map((t) => `<div><div>${t}</div></div>`).join('')}</div>`;
    roles.append(test);
    test.querySelectorAll('span:not([lang])').forEach((el) => { const r = document.createRange(); r.selectNodeContents(el); reach.push(r.getBoundingClientRect().right - left); });
    test.remove();
    shut = [Math.min(big, Math.ceil(Math.max(...reach) + pad + box.offsetWidth - box.clientWidth + 3)), Math.ceil(roles.offsetTop + roles.offsetHeight + pad)];
    wide = [big, text.offsetHeight];
  };

  /* The oval. t goes around once from 0 to 1. Gives a place, and how near it is: -1 is far, 1 is close */
  const lean = { x: 0, y: 0, tx: 0, ty: 0 }; // where the mouse is, softened
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { lean.tx = (e.clientX / innerWidth - 0.5) * 2; lean.ty = (e.clientY / innerHeight - 0.5) * 2; } });
  const oval = (t, b, q) => {
    const a = t * Math.PI * 2, near = Math.sin(a), W = sky.clientWidth;
    const rx = small ? b.w / 2 + 92 * scale : Math.min(b.w / 2 + mix(285, 165, q) * scale, W / 2 - 84 * scale);
    const ry = b.h / 2 + mix(126, 112, q) * scale + lean.y * 10;
    const tilt = -(small ? mix(0.3, 0.12, q) : mix(TILT, 0.15, q)) + lean.x * 0.05;
    const x = Math.cos(a) * rx, y = near * ry;
    return [x * Math.cos(tilt) - y * Math.sin(tilt), x * Math.sin(tilt) + y * Math.cos(tilt), near];
  };

  let turn = 0.05, speed = 1 / LAP, goal = null, clock = 0, last = 0; // how far around they are, and where to turn to (on a phone)
  let front = null; // the photo pointed at
  let grown = 0, pull = null;                 // how big the box is, from 0 to 1, and the corner being pulled
  const track = () => area.offsetHeight - sky.offsetHeight;
  const screens = () => (scrollY - area.offsetTop) / sky.offsetHeight;
  const target = () => (calm || track() < 20 ? 1 : cut(screens() / OPEN));
  const gathered = () => (calm || track() < 20 ? 0 : cut((screens() - OPEN - HOLD) / GATHER));
  // Once, a moment after the page opens, the corner gets a tiny pull to show that the box can grow
  const tug = () => (scrollY < 4 && clock > 2.3 && clock < 3.7 ? 0.17 * Math.sin(((clock - 2.3) / 1.4) * Math.PI) : 0);
  const ease = (t) => t * t * (3 - 2 * t), soft = (t) => 1 - (1 - t) ** 4;

  /* The pile. pile[0] is the photo on top */
  let gather = 0, fresh = true, decked = false, side = 1;
  const pile = [...photos];
  const zh = (t) => t.replace(/[\u4e00-\u9fff]+/g, '<span lang="zh-Hans">$&</span>'); // so Chinese is drawn correctly
  const under = area.querySelector('.pile-note'), dots = [...under.querySelectorAll('button')], story = under.querySelector('span');
  // How the photos lie under the top one: right, down, and turned
  const LIE = [[0, 0, 0], [10, 5, 4], [-11, 6, -5], [7, -5, 2.5], [-6, -4, -3], [3, 7, 6]];
  const big = () => (small ? 1.32 : 1.16), noteRoom = () => (small ? 132 : 94);
  const pileRoom = () => noteRoom() + 222 * scale * big(); // from the bottom of the screen to the top of the pile
  photos.forEach((p, i) => { p.lie = [...LIE[i]]; p.flip = 1; p.sway = 0; });
  // A new order every time. The photo on top is never the same twice in a row
  let order = pile, at = 0, want = 0, busy = 0; // which photo of the order is showing, and which one was asked for
  const mixUp = () => {
    const top = pile[0];
    do for (let i = pile.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [pile[i], pile[k]] = [pile[k], pile[i]]; } while (pile[0] === top);
    pile.forEach((p, i) => { p.lie = [...LIE[i]]; p.flip = 1; });
    order = [...pile];
    at = want = 0;
    tell();
  };
  const tell = () => {
    const p = pile[0];
    story.innerHTML = zh(p.el.dataset.short);
    dots.forEach((d, i) => { if (i === order.indexOf(p)) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
    photos.forEach((x) => { x.el.classList.toggle('below', decked && x !== p); if (decked && x !== p) x.el.tabIndex = -1; else x.el.removeAttribute('tabindex'); });
  };
  // Forward: the top photo slides out to the side and tucks in at the back. Back: the last one slides out and lands on top
  const flip = (step, way) => {
    const p = step > 0 ? pile.shift() : pile.pop(), had = document.activeElement;
    if (step > 0) pile.push(p); else pile.unshift(p);
    p.flip = 0;
    p.back = step < 0;
    p.way = side = way || (step > 0 ? -side : side);
    at = (at + step + pile.length) % pile.length;
    busy = 0.24;
    if (!calm) story.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, easing: 'ease-out' });
    tell();
    if (photos.some((x) => x.el === had)) pile[0].el.focus({ preventScroll: true });
  };
  const turnTo = (step, way) => { if (busy > 0) return; flip(step, way); want = at; under.classList.add('used'); };

  let shown = -1;
  const drawBox = () => {
    const now = grown + gather * 10;
    if (shown === now) return;
    // It gets wide first, then tall, so the words always have room
    const q = ease(grown), w = mix(shut[0], wide[0], ease(cut(grown / 0.32))), h = mix(shut[1], wide[1], q);
    box.style.width = `${w}px`;
    box.style.height = `${h}px`;
    // If the words get taller than the screen, the box slides up so the newest ones stay in view
    const H = sky.clientHeight, up = -Math.max(0, h / 2 + 20 - H / 2);
    box.style.marginTop = `${mix(up, Math.min(up, H / 2 - pileRoom() - 34 - h / 2), ease(cut(gather / 0.8)))}px`;
    const moving = grown > 0.004 && grown < 0.996;
    box.classList.toggle('pulling', moving);
    box.classList.toggle('full', grown >= 0.996);
    grip.setAttribute('aria-expanded', grown > 0.5);
    label.textContent = `${Math.round(w)} × ${Math.round(h)}`;
    stack.forEach((s, i) => { const o = cut((grown - 0.26 - (i / stack.length) * 0.64) / 0.06); s.style.opacity = o; s.style.translate = o < 1 ? `0 ${(1 - o) * 7}px` : ''; });
    // Words that haven't arrived yet can't be tabbed to
    const hidden = box.querySelector('.more-words');
    hidden.inert = grown < 0.6;
    shown = now;
  };
  const draw = (dt) => {
    drawBox();
    const q = ease(grown), b = { w: box.offsetWidth, h: box.offsetHeight }, fit = mix(1, 0.92, q) * scale;
    photos.forEach((p, i) => {
      const [x, y, near] = oval(turn + i / photos.length, b, q), deep = mix(FAR, CLOSE, (near + 1) / 2);
      const on = p === front;
      const best = decked && p === pile[0]; // the one on top of the pile
      p.size += ((on ? GROW : best ? TOP : 1) - p.size) * (calm ? 1 : 1 - Math.exp(-dt * 10));
      // At the start, the photos spread out from behind the words
      const open = calm ? 1 : soft(cut((clock - p.start) / 1.5));
      const rank = pile.indexOf(p);
      // The one at the bottom of the pile lands first, the top one last
      const g = ease(cut((gather - (pile.length - 1 - rank) * 0.085) / 0.57)), loose = 1 - g;
      const lift = calm ? 0 : Math.sin(clock * 0.9 + p.wave) * BOB * loose;
      const wiggle = calm ? 0 : Math.sin(clock * 0.55 + p.wave * 1.7) * WIGGLE * (on ? 0.3 : 1) * loose;
      let px = x * open, py = (y + near * Math.max(0, p.h - 190) * 0.5 * fit) * open, turned = 0, s = (fit / scale) * deep;
      if (g > 0) {
        const settle = 1 - Math.exp(-dt * 7), unit = scale * big();
        LIE[rank].forEach((v, n) => { p.lie[n] += (v - p.lie[n]) * settle; });
        let lx = p.lie[0] * scale, ly = sky.clientHeight / 2 - noteRoom() - 111 * unit + p.lie[1] * scale, lr = p.lie[2];
        p.sway += ((best ? 1 : 0) - p.sway) * (1 - Math.exp(-dt * 4)); // eases in and out, so it never jumps
        lr += Math.sin(clock * 1.25) * SWAY * p.sway; ly += Math.sin(clock * 1.7) * 2 * p.sway;
        if (p.flip < 1) { p.flip = Math.min(1, p.flip + dt / 0.58); const out = Math.sin(ease(p.flip) * Math.PI); lx += p.way * out * (p.w * 0.6 + 96) * unit; lr += p.way * out * 7; }
        const swing = Math.sin(g * Math.PI) * (i % 2 ? 1 : -1);
        px = mix(px, lx, g) + swing * 26 * scale; py = mix(py, ly, g); turned = lr * g + swing * 11; s = mix(s, big(), g);
      }
      p.el.style.transform = `translate(-50%, -50%) translate3d(${px.toFixed(2)}px, ${(py + lift).toFixed(2)}px, 0) rotate(${(wiggle + turned).toFixed(2)}deg) scale(${(s * p.size * (0.6 + 0.4 * open)).toFixed(4)})`;
      if (p.out !== open) { p.el.style.opacity = open < 1 ? Math.min(1, open * 1.3) : ''; p.out = open; }
      // In the pile, a photo that is sliding out changes from front to back (or back to front) when it is halfway
      p.el.style.zIndex = g > 0.25 ? (p.flip < 1 && p.back ? (p.flip < 0.5 ? 1 : 30) : p.flip < 0.5 ? 30 : 20 - rank) : on ? 9 : Math.round(4 + near * 3);
    });
  };
  let asked = false;
  const tick = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    clock += dt;
    const to = Math.max(target(), tug());
    grown += (to - grown) * (1 - Math.exp(-dt * (pull ? 22 : 9)));
    if (Math.abs(to - grown) < 0.0008) grown = to;
    const ends = gathered();
    gather += (ends - gather) * (1 - Math.exp(-dt * 8));
    if (Math.abs(ends - gather) < 0.0008) gather = ends;
    // Back in the circle, they get a new order for next time
    if (gather > 0.5) fresh = false;
    if (gather === 0 && !fresh) { fresh = true; mixUp(); }
    if (decked !== gather > 0.9) { decked = !decked; area.classList.toggle('decked', decked); under.inert = !decked; if (!decked) { order = [...pile]; at = want = 0; } tell(); }
    busy = Math.max(0, busy - dt);
    if (decked && !busy && want !== at) flip(Math.sign(want - at)); // a dot flips through until it gets there
    if (gather > 0.12 && front) pick(null);
    const f = 1 - Math.exp(-dt * 3);
    lean.x += (lean.tx - lean.x) * f; lean.y += (lean.ty - lean.y) * f;
    if (goal !== null) turn += (goal - turn) * (1 - Math.exp(-dt * 5));
    else { speed += ((front ? 0 : 1 / LAP) - speed) * (1 - Math.exp(-dt * 4)); turn += speed * dt; } // it waits while you look at a photo
    // The arrow waits at the corner and asks people to scroll, until they do
    if (!asked && clock > 1.9 && scrollY < 4) { asked = true; box.classList.add('hint'); }
    if (scrollY > 12) { asked = true; box.classList.remove('hint'); }
    draw(dt);
    requestAnimationFrame(tick);
  };

  /* The corner: click it to open or close the box, or pull it */
  const go = (q, how) => scrollTo({ top: area.offsetTop + q * OPEN * sky.offsetHeight, behavior: how }); // 0 is closed, 1 is open
  grip.addEventListener('click', () => { if (!moved) go(grown > 0.5 ? 0 : 1.03, 'smooth'); });
  grip.addEventListener('pointerdown', (e) => {
    if (e.button || calm) return;
    moved = false;
    pull = { y: e.clientY, x: e.clientX, from: grown };
    grip.setPointerCapture(e.pointerId);
    e.stopPropagation();
  });
  grip.addEventListener('pointermove', (e) => {
    if (!pull) return;
    const d = (e.clientY - pull.y) + (e.clientX - pull.x);
    if (Math.abs(d) > 5) moved = true;
    if (moved) go(cut(pull.from + (d * 2) / (wide[1] - shut[1] + wide[0] - shut[0])), 'instant');
  });
  ['pointerup', 'pointercancel'].forEach((n) => grip.addEventListener(n, () => { pull = null; }));

  /* The note about a photo. The lines in the box roll up one after another, like small dials */
  const list = text.querySelector('.roles'), roles = [...list.children].map((li) => li.innerHTML);
  let rows = roles, layer = null, run = 0, late = 0;
  const roll = (next) => {
    clearTimeout(late);
    if (next === rows) return;
    const id = ++run, before = rows;
    rows = next;
    layer?.remove();
    layer = document.createElement('div');
    layer.className = 'notes';
    layer.setAttribute('aria-hidden', 'true');
    list.append(layer);
    box.classList.add('noted');
    const o = { duration: 440, easing: 'cubic-bezier(0.45, 0, 0.2, 1)' };
    // The old lines and the new ones each keep their own spacing: roles like a list, captions like a sentence
    const put = (lines, kind) => {
      const part = document.createElement('div');
      part.className = lines === roles ? kind : `${kind} say`;
      part.innerHTML = lines.map((t) => `<div><div>${t}</div></div>`).join('');
      part.querySelectorAll('button').forEach((b) => { const s = document.createElement('span'); s.className = 'word'; s.textContent = b.textContent; b.replaceWith(s); });
      layer.append(part);
      return [...part.children].map((row) => row.firstChild);
    };
    const olds = calm ? [] : put(before, 'old'), news = put(next, 'now');
    const moves = calm ? [] : [
      ...olds.map((el, n) => el.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-105%)', opacity: 0 }], { ...o, duration: 240, delay: n * 30, fill: 'both' })),
      ...news.map((el, n) => el.animate([{ transform: 'translateY(105%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { ...o, duration: 400, delay: 110 + n * 50, fill: 'backwards' })),
    ];
    Promise.all(moves.map((m) => m.finished)).then(() => {
      if (id !== run) return;
      layer.querySelectorAll('.old').forEach((x) => x.remove());
      if (next === roles) { layer.remove(); layer = null; box.classList.remove('noted'); }
    }).catch(() => {});
  };
  photos.forEach((p) => { p.note = p.el.dataset.note.split('|').map((t) => `<span>${zh(t)}</span>`); });

  /* Choosing a photo */
  const pick = (p, bring, quiet) => {
    if (p && gather > 0.12) return; // in the pile, clicking goes to the next photo instead
    if (p === front && !bring) return;
    front = p;
    area.classList.toggle('looking', !!p);
    photos.forEach((q) => q.el.classList.toggle('on', q === p));
    words.forEach((w) => w.classList.toggle('on', !!p && w.dataset.photo === p.el.dataset.name));
    clearTimeout(late);
    if (p && !quiet) { roll(p.note); cap.textContent = p.el.dataset.note.replaceAll('|', ' '); }
    else late = setTimeout(() => { roll(roles); cap.textContent = ''; }, p ? 0 : 160); // the pause means going from photo to photo doesn't flash the roles
    // On a phone the photo may be off the side of the screen, so the oval turns until it's at the bottom
    goal = null;
    if (p && bring && small) { const to = 0.25 - photos.indexOf(p) / photos.length; goal = to + Math.round(turn - to); if (calm) turn = goal; }
    if (calm) draw(0);
  };
  let moved = false; // so letting go of the corner doesn't count as a click
  addEventListener('pointerdown', () => { moved = false; }, true);
  // The underlined word in the roles brings its photo forward, but the roles stay put
  const listen = (el, p, bring, quiet) => {
    el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && !pull) pick(p, bring, quiet); });
    el.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') pick(null); });
    el.addEventListener('focus', () => { if (el.matches(':focus-visible')) pick(p, true, quiet); });
    el.addEventListener('blur', () => { if (front === p) pick(null); });
    el.addEventListener('click', (e) => { if (moved || matchMedia('(hover: hover)').matches) return; e.stopPropagation(); if (front === p) pick(null); else pick(p, bring, quiet); });
  };
  photos.forEach((p) => listen(p.el, p, false));
  // Clicking the pile goes to the next photo. The arrow keys and swiping sideways go either way
  let swipe = null, swiped = 0;
  photos.forEach((p) => {
    p.el.addEventListener('click', (e) => { if (!decked) return; e.stopPropagation(); if (e.timeStamp - swiped > 350) turnTo(1); });
    p.el.addEventListener('pointerdown', (e) => { swipe = decked ? e.clientX : null; });
    p.el.addEventListener('pointermove', (e) => { if (swipe === null || !e.buttons || Math.abs(e.clientX - swipe) < 28) return; const way = Math.sign(e.clientX - swipe); turnTo(-way, way); swipe = null; swiped = e.timeStamp; });
  });
  addEventListener('keydown', (e) => { if (decked && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) turnTo(e.key === 'ArrowRight' ? 1 : -1); });
  dots.forEach((d, i) => d.addEventListener('click', () => { want = i; under.classList.add('used'); }));
  words.forEach((w) => listen(w, photos.find((p) => p.el.dataset.name === w.dataset.photo), true, !!w.closest('.roles')));
  addEventListener('click', () => { if (!moved && matchMedia('(hover: none)').matches) pick(null); });

  // Nothing shows until the fonts are here and the box has its real size, so the page never flashes and starts over
  const fonts = Promise.all(['550 40px "Funnel Display"', '400 14px "JetBrains Mono"', '400 17px "Hanken Grotesk"'].map((f) => document.fonts.load(f)));
  Promise.race([fonts, new Promise((r) => setTimeout(r, 1500))]).catch(() => {}).then(() => {
    area.classList.add('ready');
    measure();
    grown = target();
    gather = gathered();
    mixUp();
    let size = '';
    const again = () => { const now = `${sky.clientWidth} ${sky.clientHeight}`; if (now === size) return; size = now; measure(); shown = -1; draw(0); };
    addEventListener('resize', again);
    siteMenu.enter(700);
    if (calm) return draw(0);
    draw(0); // the photos start out tucked away
    [text.querySelector('h1'), ...text.querySelectorAll('.roles li')].forEach((el, i) => el.animate([{ opacity: 0, translate: '0 12px' }, { opacity: 1, translate: '0 0' }], { duration: 700, delay: 60 + i * 120, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)', fill: 'backwards' }));
    [line, grip].forEach((el) => el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, delay: 1500, fill: 'backwards' }));
    requestAnimationFrame((t) => { last = t; tick(t); });
    // Each photo floats out once it has loaded, one after another
    let next = 0.15;
    photos.forEach((p) => {
      const go = () => { p.start = Math.max(clock, next); next = p.start + 0.08; };
      p.el.querySelector('img').decode().then(go, go);
    });
  });
}
