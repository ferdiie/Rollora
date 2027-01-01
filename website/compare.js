// Slide the small photos, and the one in the middle fills the frame. Like Compare in the app.
{
  const row = document.getElementById('row');
  const shot = document.getElementById('shot');
  const buttons = [...row.querySelectorAll('button')];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let current = -1;

  function show(index) {
    if (index === current) return;
    current = index;
    buttons.forEach((button, at) => button.setAttribute('aria-pressed', String(at === index)));
    const small = buttons[index].querySelector('img');
    shot.src = small.src;
    shot.className = small.className;
    shot.alt = buttons[index].dataset.alt;
  }
  const middle = (button) => button.offsetLeft + button.offsetWidth / 2 - row.clientWidth / 2;
  const slideTo = (index, behavior = calm.matches ? 'auto' : 'smooth') =>
    row.scrollTo({ left: middle(buttons[index]), behavior });

  row.addEventListener('scroll', () => {
    const distances = buttons.map((button) => Math.abs(middle(button) - row.scrollLeft));
    show(distances.indexOf(Math.min(...distances)));
  });
  buttons.forEach((button, index) => {
    button.setAttribute('aria-label', button.dataset.alt);
    button.addEventListener('click', () => slideTo(index));
  });
  row.addEventListener('keydown', (event) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    slideTo(Math.max(0, Math.min(buttons.length - 1, current + step)));
  });
  addEventListener('resize', () => slideTo(current, 'auto'));

  const start = Math.floor(buttons.length / 2);
  slideTo(start, 'auto');
  show(start);
}
