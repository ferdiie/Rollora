// The photos at the top of the page. They swipe like the app, and the ones you keep stay.
{
  const stack = document.getElementById('stack');
  const cards = [...stack.querySelectorAll('.card')];
  const finished = stack.querySelector('.finished');
  const kept = document.getElementById('kept');
  const count = document.getElementById('count');
  const undo = document.getElementById('undo');
  const buttons = { keep: document.getElementById('to-keep'), trash: document.getElementById('to-trash') };
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const choices = [];

  for (const card of cards) {
    card.insertAdjacentHTML('beforeend', '<span class="stamp keep">Keep</span><span class="stamp trash">Trash</span>');
  }

  const photos = (number) => `${number} ${number === 1 ? 'photo' : 'photos'}`;
  const total = (choice) => choices.filter((made) => made === choice).length;

  function render() {
    const at = choices.length;
    cards.forEach((card, index) => {
      card.style.transform = '';
      card.style.setProperty('--keep', 0);
      card.style.setProperty('--trash', 0);
      card.dataset.place = index < at ? `gone-${choices[index]}` : String(Math.min(index - at, 3));
      card.setAttribute('aria-hidden', String(index !== at));
    });
    kept.replaceChildren(
      ...cards.flatMap((card, index) => {
        if (choices[index] !== 'keep') return [];
        const item = document.createElement('li');
        item.append(card.querySelector('img').cloneNode());
        return item;
      })
    );
    document.getElementById('trashed').textContent = total('trash');
    const done = at === cards.length;
    finished.hidden = !done;
    undo.disabled = at === 0;
    buttons.keep.disabled = buttons.trash.disabled = done;
  }

  function choose(choice) {
    const card = cards[choices.length];
    if (!card) return;
    choices.push(choice);
    stack.classList.add('touched');
    render();
    const [keeping, trashing] = [total('keep'), total('trash')];
    count.textContent = `${keeping} kept, ${trashing} in the trash`;
    if (choices.length < cards.length) return;
    document.getElementById('result').textContent =
      trashing === 0
        ? 'You kept everything. That works too.'
        : `You kept ${photos(keeping)}. ${trashing === 1 ? '1 waits' : `${trashing} wait`} in the trash, and nothing is deleted until you empty it.`;
    finished.querySelector('h2').focus({ preventScroll: true });
  }

  buttons.keep.addEventListener('click', () => choose('keep'));
  buttons.trash.addEventListener('click', () => choose('trash'));
  undo.addEventListener('click', () => {
    choices.pop();
    render();
    count.textContent = choices.length ? `${total('keep')} kept, ${total('trash')} in the trash` : 'Go on, swipe them.';
    if (undo.disabled) stack.focus({ preventScroll: true });
  });
  document.getElementById('again').addEventListener('click', () => {
    choices.length = 0;
    render();
    count.textContent = 'Go on, swipe them.';
    stack.focus({ preventScroll: true });
  });
  stack.addEventListener('keydown', (event) => {
    if (event.target !== stack) return;
    if (event.key === 'ArrowRight') choose('keep');
    else if (event.key === 'ArrowLeft') choose('trash');
    else return;
    event.preventDefault();
  });

  let drag = null;
  stack.addEventListener('pointerdown', (event) => {
    const card = cards[choices.length];
    if (drag || event.button !== 0 || !card || !card.contains(event.target)) return;
    drag = { card, id: event.pointerId, from: event.clientX, x: 0, at: event.timeStamp };
    stack.setPointerCapture(event.pointerId);
    stack.classList.add('touched');
  });
  stack.addEventListener('pointermove', (event) => {
    if (event.pointerId !== drag?.id) return;
    drag.x = event.clientX - drag.from;
    const share = drag.x / (stack.clientWidth * 0.3);
    drag.card.classList.add('dragging');
    drag.card.style.transform = `translateX(${drag.x}px) rotate(${calm.matches ? 0 : drag.x / 28}deg)`;
    drag.card.style.setProperty('--keep', Math.max(0, Math.min(1, share)));
    drag.card.style.setProperty('--trash', Math.max(0, Math.min(1, -share)));
  });
  function letGo(event) {
    if (event.pointerId !== drag?.id) return;
    const { card, x, at } = drag;
    drag = null;
    card.classList.remove('dragging');
    const speed = Math.abs(x) / Math.max(1, event.timeStamp - at);
    // A cancelled drag is the page scrolling, which decides nothing.
    const decided = event.type === 'pointerup' && (Math.abs(x) > stack.clientWidth * 0.3 || (Math.abs(x) > 40 && speed > 0.6));
    if (decided) choose(x > 0 ? 'keep' : 'trash');
    else render();
  }
  stack.addEventListener('pointerup', letGo);
  stack.addEventListener('pointercancel', letGo);

  render();
}
