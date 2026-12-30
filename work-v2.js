// Projects page: like the photos on About, each project slides out from under the title, small and a little tilted,
// then settles into place. Its blue box shows on the way and fades once it lands
{
  siteMenu.enter(500);
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const START = 260, GAP = 170, MOVE = 1100; // when the first one leaves, the time between them, and how long each takes, in milliseconds
    const TILT = [-2.5, 2, -1.5];
    const title = document.querySelector('main > h1'), noted = title.querySelector('.noted'), note = document.querySelector('.note');
    const items = [...document.querySelectorAll('.work > li')];
    title.animate([{ opacity: 0, translate: '0 12px' }, { opacity: 1, translate: '0 0' }], { duration: 700, delay: 60, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)', fill: 'backwards' });
    // Then the title gets highlighted, and the comment pops out next to it. Under the title, it comes sooner, so there's no empty gap
    const wait = getComputedStyle(note).position === 'absolute' ? 1150 : 420;
    noted.animate([{ backgroundSize: '0% 100%' }, { backgroundSize: '100% 100%' }], { duration: 420, delay: wait, easing: 'ease-out', fill: 'backwards' });
    note.animate([{ opacity: 0, scale: 0.5 }, { opacity: 1, scale: 1.03, offset: 0.65 }, { opacity: 1, scale: 1 }], { duration: 460, delay: wait + 260, easing: 'ease-out', fill: 'backwards' });
    const from = items[0].offsetTop;
    items.forEach((li, i) => {
      const delay = START + i * GAP;
      const up = (li.offsetTop - from) * 0.55 + 46;
      li.style.zIndex = items.length - i; // the first one is on top, so the others come out from behind it
      li.animate([{ translate: `0 ${-up}px`, scale: 0.8, rotate: `${TILT[i % TILT.length]}deg` }, { translate: '0 0', scale: 1, rotate: '0deg' }], { duration: MOVE, delay, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)', fill: 'backwards' });
      li.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, delay, easing: 'ease-out', fill: 'backwards' });
      const link = li.firstElementChild;
      const box = { duration: MOVE + 250, delay, easing: 'ease-in-out', fill: 'backwards' };
      link.animate([{ borderColor: '#4fa6db', background: '#fff' }, { borderColor: '#4fa6db', background: '#fff', offset: 0.6 }, { background: '#fff' }], box);
      link.querySelectorAll(':scope > i').forEach((dot) => dot.animate([{ opacity: 1 }, { opacity: 1, offset: 0.6 }, {}], box));
    });
  }
}
