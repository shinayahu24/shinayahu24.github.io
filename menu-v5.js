// The menu: four dots in the corner. Hover (or tap) and the pages slide out from behind them.
// The dots make a quarter turn, then move one notch for each page you point at, like a dial.
const menu = document.querySelector('.ld-menu');
const siteMenu = (() => {
  const LONG = 500;   // how long it takes to open, in milliseconds
  const NOTCH = 18;   // how far the dots turn for each page, in degrees
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dots = menu.querySelector('button'), icon = dots.querySelector('svg'), bar = menu.querySelector('.ld-bar'), links = [...menu.querySelectorAll('a')];
  const lerp = (a, b, t) => a + (b - a) * t, cut = (t) => Math.max(0, Math.min(1, t));
  const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
  // One small dot marks the page you're on, and glides to each page you point at
  const dot = bar.appendChild(Object.assign(document.createElement('i'), { className: 'ld-glide' }));
  const here = links.find((a) => a.hasAttribute('aria-current'));
  const glide = (a, jump) => {
    if (!a) return;
    if (jump || !dot.classList.contains('on')) dot.style.transition = 'none';
    dot.style.transform = `translate(${a.offsetLeft + a.offsetWidth / 2}px, ${a.offsetTop + a.offsetHeight - 7}px)`;
    dot.offsetWidth;
    dot.style.transition = '';
    dot.classList.add('on');
  };
  let k = 0, goal = 0, ticking = false, clock = 0, shut = 0;

  // Everything is drawn from one number, 0 (closed) to 1 (open), so it can turn around halfway without a jump
  const draw = () => {
    menu.classList.toggle('busy', k > 0);
    if (k === 0) { bar.style.cssText = ''; icon.style.transform = ''; links.forEach((a) => { a.firstChild.style.cssText = ''; }); return; }
    const down = getComputedStyle(bar).flexDirection === 'column', q = ease(k);
    const start = 4400 / (down ? bar.offsetHeight : bar.offsetWidth), e = lerp(start, 100, q);
    const mask = k < 1 ? `linear-gradient(${down ? 'to bottom' : 'to left'}, transparent ${start * 0.8}%, #000 ${start}%, #000 ${e}%, transparent ${e + 22}%)` : '';
    bar.style.maskImage = mask; bar.style.webkitMaskImage = mask;
    links.forEach((a) => {
      const f = cut(k / 0.3);
      a.firstChild.style.opacity = f * f * (3 - 2 * f);
      a.firstChild.style.transform = k < 1 ? (down ? `translateY(${(1 - q) * -16}px)` : `translateX(${(1 - q) * 26}px)`) : '';
    });
    icon.style.transform = `rotate(${q * -90}deg)`;
  };
  const tick = (now) => {
    const dt = Math.min(40, now - clock) / LONG;
    clock = now;
    k = goal ? Math.min(1, k + dt) : Math.max(0, k - dt * 1.35);
    draw();
    if (k !== goal) requestAnimationFrame(tick); else ticking = false;
  };
  const open = (on) => {
    clearTimeout(shut);
    if (!on || !menu.classList.contains('in')) glide(here, on);
    menu.classList.toggle('in', on);
    dots.setAttribute('aria-expanded', on);
    if (!on) dots.style.setProperty('--notch', '0deg');
    goal = on ? 1 : 0;
    if (calm) { k = goal; draw(); } else if (!ticking && k !== goal) { ticking = true; clock = performance.now(); requestAnimationFrame(tick); }
  };
  menu.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') open(true); });
  menu.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') shut = setTimeout(() => open(false), 320); });
  menu.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) open(true); });
  menu.addEventListener('focusout', (e) => { if (e.relatedTarget && !menu.contains(e.relatedTarget)) open(false); });
  dots.addEventListener('click', (e) => { if (e.detail === 0 || matchMedia('(hover: none)').matches) open(!menu.classList.contains('in')); });
  document.addEventListener('click', (e) => { if (!menu.contains(e.target)) open(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') open(false); });
  addEventListener('resize', () => { if (k) draw(); glide(here, true); });
  // Pointing at a page moves the dial, and tells the front page so it can change the story
  const point = (a, i) => {
    glide(a);
    dots.style.setProperty('--notch', `${(i - (links.length - 1) / 2) * NOTCH}deg`);
    document.dispatchEvent(new CustomEvent('page-hover', { detail: a.textContent.trim().toLowerCase() }));
  };
  links.forEach((a, i) => {
    a.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') point(a, i); });
    a.addEventListener('focus', () => { if (a.matches(':focus-visible')) point(a, i); });
  });
  // The four dots pop in one after another, but only the first time. From page to page, they are simply there
  const enter = (delay = 0, again = false) => {
    menu.classList.remove('hush');
    let seen = false;
    try { seen = !!sessionStorage.getItem('menu-seen'); sessionStorage.setItem('menu-seen', '1'); } catch { /* storage is off */ }
    if (!calm && (again || !seen)) icon.querySelectorAll('path').forEach((d, i) => d.animate([{ opacity: 0, scale: 0.2 }, { opacity: 1, scale: 1 }], { duration: 380, delay: delay + i * 90, easing: 'cubic-bezier(0.3, 1.5, 0.5, 1)', fill: 'backwards' }));
  };
  const hide = () => { open(false); menu.classList.add('hush'); };
  return { open, enter, hide, links };
})();
addEventListener('pageshow', (e) => { if (e.persisted) siteMenu.open(false); });
