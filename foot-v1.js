// The footer: the quiet copy button next to the email
{
  const foot = document.querySelector('.foot'), copy = foot.querySelector('.hey-copy'), address = foot.querySelector('.hey-id'), said = foot.querySelector('.said');
  const copyText = async (text) => {
    try { await navigator.clipboard.writeText(text); return true; } catch {
      // Older browsers, and pages shown inside another page, may block the first way
      const box = document.createElement('textarea');
      box.value = text;
      box.style.cssText = 'position: fixed; opacity: 0;';
      document.body.append(box);
      box.select();
      const worked = document.execCommand('copy');
      box.remove();
      copy.focus({ preventScroll: true });
      return worked;
    }
  };
  let back;
  copy.addEventListener('click', async () => {
    if (!await copyText(address.textContent)) return;
    clearTimeout(back);
    copy.classList.add('done'); address.classList.add('sel'); said.textContent = 'Email copied';
    back = setTimeout(() => { copy.classList.remove('done'); address.classList.remove('sel'); said.textContent = ''; }, 1900);
  });
}
