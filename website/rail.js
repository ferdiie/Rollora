// The pictures of the app move from right to left without end. They wait while someone points at,
// touches or tabs to them, and people can still slide them by hand.
{
  const rail = document.getElementById('rail');
  const list = rail.querySelector('ul');
  const SPEED = 42; // pixels a second
  const REST = 1600; // how long to wait after a touch, in milliseconds

  // Two copies fill the space on both sides, so the end runs straight into the start.
  const originals = [...list.children];
  for (let copy = 0; copy < 2; copy += 1) {
    for (const item of originals) {
      const twin = item.cloneNode(true);
      twin.setAttribute('aria-hidden', 'true');
      list.append(twin);
    }
  }
  const loop = () => list.children[originals.length].offsetLeft - originals[0].offsetLeft;

  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let pointed = false;
  let touching = false;
  let wakeAt = 0;
  let visible = false;
  let moving = false;
  let last = 0;
  let at = loop();
  rail.scrollLeft = at;

  function place() {
    const length = loop();
    if (at < length * 0.5) at += length;
    else if (at >= length * 1.5) at -= length;
    const whole = Math.floor(at);
    rail.scrollLeft = whole;
    // Browsers scroll by whole pixels. This adds the rest, so slow movement stays smooth.
    list.style.transform = `translateX(${whole - at}px)`;
  }

  function frame(now) {
    const seconds = Math.min(0.05, (now - last) / 1000);
    last = now;
    const waiting = pointed || touching || now < wakeAt || rail.matches(':focus-visible');
    if (!waiting && !calm.matches) {
      // Someone may have slid the pictures since the last move.
      if (!moving) at = rail.scrollLeft;
      moving = true;
      at += SPEED * seconds;
      place();
    } else moving = false;
    if (visible) requestAnimationFrame(frame);
  }

  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && !visible) {
      last = performance.now();
      requestAnimationFrame(frame);
    }
    visible = entry.isIntersecting;
  }).observe(rail);

  rail.addEventListener('pointerenter', (event) => (pointed = event.pointerType === 'mouse'));
  rail.addEventListener('pointerleave', () => (pointed = false));
  rail.addEventListener('touchstart', () => (touching = true), { passive: true });
  for (const name of ['touchend', 'touchcancel']) {
    rail.addEventListener(name, () => {
      touching = false;
      wakeAt = performance.now() + REST;
    });
  }
  // A flick keeps sliding after the finger leaves.
  rail.addEventListener('scroll', () => {
    if (!moving) wakeAt = Math.max(wakeAt, performance.now() + 400);
  }, { passive: true });
}
