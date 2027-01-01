// Install explains the warning first, and downloads only after "Download anyway".
// Devices that can't install it get what works for them instead.
{
  const dialog = document.getElementById('install');
  const device = document.documentElement.dataset.device;
  const title = document.getElementById('install-title');
  const about = document.getElementById('about');
  const download = document.getElementById('download');
  const howDownload = document.getElementById('how-download');
  const howInstall = document.getElementById('how-install');
  const cancel = dialog.querySelector('[data-for="android"] .cancel');
  const first = { title: title.textContent, about: about.textContent };

  function show(name) {
    for (const part of dialog.querySelectorAll('[data-for]')) part.hidden = part.dataset.for !== name;
    const heading = dialog.querySelector(`[data-for="${name}"] h2`);
    dialog.setAttribute('aria-labelledby', (heading.id ||= `title-${name}`));
    title.textContent = first.title;
    about.textContent = first.about;
    download.textContent = 'Download anyway';
    cancel.textContent = 'Cancel';
    howDownload.open = howInstall.open = false;
    dialog.showModal();
    dialog.scrollTop = 0;
    heading.focus({ preventScroll: true });
  }

  for (const link of document.querySelectorAll('.install')) {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      show(device);
    });
  }
  document.getElementById('show-steps').addEventListener('click', () => {
    show('android');
    howInstall.open = true;
  });
  // The link itself downloads the file. People need the next steps now, so those open.
  download.addEventListener('click', () => {
    title.textContent = 'Downloading';
    about.textContent = 'When it finishes, follow these steps.';
    download.textContent = 'Download again';
    cancel.textContent = 'Done';
    howDownload.open = false;
    howInstall.open = true;
  });
  for (const button of dialog.querySelectorAll('.cancel')) button.addEventListener('click', () => dialog.close());
  // Only the dimmed page around the pop-up counts as the dialog itself.
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientY < box.top || event.clientY > box.bottom || event.clientX < box.left || event.clientX > box.right) dialog.close();
  });

  document.getElementById('copy').addEventListener('click', async () => {
    const link = document.querySelector('link[rel="canonical"]').href;
    const copied = document.getElementById('copied');
    try {
      await navigator.clipboard.writeText(link);
      copied.textContent = 'Copied. Paste it in Chrome.';
    } catch {
      copied.textContent = `Type this in Chrome: ${link}`;
    }
  });

  // On phones, Install stays in reach between the two big Install buttons.
  const bar = document.getElementById('bar');
  const inView = new Set();
  const watcher = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) inView[isIntersecting ? 'add' : 'delete'](target);
    bar.hidden = inView.size > 0;
  });
  if (device !== 'iphone') for (const button of document.querySelectorAll('.install.large')) watcher.observe(button);
}
