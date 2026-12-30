// Resume page: after a click, the arrow turns into a check for a moment and "downloaded!" fades in
{
  const get = document.querySelector('.get');
  const said = document.querySelector('.said');
  let timer;
  get.addEventListener('click', () => {
    clearTimeout(timer);
    get.classList.add('done');
    said.textContent = 'Resume downloaded';
    timer = setTimeout(() => { get.classList.remove('done'); said.textContent = ''; }, 2000);
  });
}
