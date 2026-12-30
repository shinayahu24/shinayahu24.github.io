// Each piece of the page rises in one after another, and the rest follow as you scroll to them
{
  siteMenu.enter(500);
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches && !location.hash) {
    const pieces = [...document.querySelectorAll('main > :not(.list, .reach), .list > li, .reach > li')];
    pieces.forEach((el) => { el.style.opacity = 0; });
    const watch = new IntersectionObserver((seen) => {
      seen.filter((e) => e.isIntersecting).forEach(({ target: el }, i) => {
        watch.unobserve(el);
        el.style.opacity = '';
        el.animate([{ opacity: 0, translate: '0 14px' }, { opacity: 1, translate: '0 0' }], { duration: 640, delay: 40 + i * 95, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)', fill: 'backwards' });
      });
    }, { threshold: 0, rootMargin: '0px 0px -4% 0px' });
    pieces.forEach((el) => watch.observe(el));
  }
}
