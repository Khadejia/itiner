/* Itiner: Welcome screen. Shows the logo in English, then in Spanish, then fades to the home screen. */
(function () {
  const splash = $('#splash');
  if (!splash) return;
  // Already shown in this tab (or ?nosplash): remove it right away.
  if (document.documentElement.classList.contains('no-splash')) {
    splash.remove();
    return;
  }
  try {
    sessionStorage.setItem('itiner:splash', '1');
  } catch (e) {}

  // Keep keyboard focus and screen readers on the welcome screen while it is showing.
  const behind = [...splash.parentNode.children].filter((el) => el !== splash);
  behind.forEach((el) => (el.inert = true));

  let closed = false;
  const timers = [];
  function close() {
    if (closed) return;
    closed = true;
    timers.forEach(clearTimeout);
    behind.forEach((el) => (el.inert = false));
    splash.classList.add('out');
    setTimeout(() => splash.remove(), 500);
  }

  // Tap, click, Enter, Space or Escape skips it.
  splash.addEventListener('click', close);
  splash.addEventListener('keydown', (e) => {
    if (['Enter', ' ', 'Escape'].includes(e.key)) {
      e.preventDefault();
      close();
    }
  });
  splash.focus({ preventScroll: true });

  // The words on the screen, in the order they appear. These are not run through the
  // translation layer (the text block is marked data-notr), so the order is always English, Spanish.
  const WORDS = {
    es: { hello: 'Bienvenido a Itiner', tag: 'Planifícalo día a día.', caption: 'PLAN DE VIAJE' },
  };
  const text = splash.querySelector('#splash-text');
  const hello = splash.querySelector('.splash-hello');
  const tag = splash.querySelector('.splash-tag');
  const caption = splash.querySelector('.splash-seal text:last-of-type textPath');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const EN_HOLD = reduceMotion ? 1500 : 2600; // English is on screen (it fades in first)
  const ES_HOLD = reduceMotion ? 1500 : 2000; // Spanish is on screen
  const FADE = reduceMotion ? 0 : 500; // how long a fade out takes

  // English fades in -> fades out -> Spanish fades in -> fades out -> the home screen.
  function fadeOut(then) {
    if (closed) return;
    splash.classList.add('swapping');
    timers.push(setTimeout(then, FADE));
  }

  function showSpanish() {
    hello.textContent = WORDS.es.hello;
    tag.textContent = WORDS.es.tag;
    hello.lang = tag.lang = 'es';
    if (caption) caption.textContent = WORDS.es.caption;
    splash.setAttribute('aria-label', 'Bienvenido a Itiner');
    splash.classList.remove('swapping');
    text.classList.add('reveal');
    timers.push(setTimeout(() => fadeOut(close), ES_HOLD));
  }

  timers.push(setTimeout(() => fadeOut(showSpanish), EN_HOLD));
})();
