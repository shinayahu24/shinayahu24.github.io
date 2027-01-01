// Project pages: the tab in the corner closes the project. Esc does too
{
  const file = document.querySelector('.file');
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) file.animate([{ opacity: 0, translate: '0 -8px' }, { opacity: 1, translate: '0 0' }], { duration: 500, delay: 200, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)', fill: 'backwards' });
  addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || document.querySelector('.ld-menu.in.down')) return; // the first Esc closes the menu, if it's open
    file.classList.add('close');
    file.click();
  }, true);
}
