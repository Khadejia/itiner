/* Itiner: Six color themes, the light/dark button and the settings panel. */
const TH = {
  Cloud: [
    '#e6e9ed',
    '#f7f8fa',
    '#ffffff',
    '#e3e6ea',
    '#eceff1',
    '#cde3ea',
    '#d5e8d8',
    '#ffffff',
    '#e0f0e8',
    '#1f2326',
    '#5d666d',
    'rgba(30,40,50,.12)',
  ],
  Mint: [
    '#cfeedd',
    '#f3fbf6',
    '#fcfffd',
    '#d9eee2',
    '#e6f4ea',
    '#c8e6e8',
    '#cbe9d3',
    '#fbfffc',
    '#d8f0e3',
    '#1b2a23',
    '#55695e',
    'rgba(20,70,45,.14)',
  ],
  Sky: [
    '#cfe3fa',
    '#f3f8ff',
    '#fcfeff',
    '#dbe7f7',
    '#e6eef9',
    '#c4def5',
    '#d3eadb',
    '#fbfdff',
    '#dcefe6',
    '#1c2530',
    '#566679',
    'rgba(30,60,110,.14)',
  ],
  Lilac: [
    '#e2d9f7',
    '#f8f5ff',
    '#fffeff',
    '#e8e1f7',
    '#efe9fa',
    '#d3e1f3',
    '#d7ead9',
    '#fdfcff',
    '#e0f0e8',
    '#231f2e',
    '#63597a',
    'rgba(70,40,130,.14)',
  ],
  Sand: [
    '#eadfcb',
    '#fbf8f2',
    '#fffdf9',
    '#eee5d3',
    '#f1e8d6',
    '#cfe3dc',
    '#d6e6cf',
    '#fffdf8',
    '#dff0e3',
    '#272320',
    '#6f6455',
    'rgba(90,70,30,.13)',
  ],
  Night: [
    '#0b130f',
    '#101a16',
    '#17241e',
    '#263a31',
    '#1f2f28',
    '#1d3a3f',
    '#23402f',
    '#2f4339',
    '#1d3a2d',
    '#eaf4ee',
    '#a6bbb0',
    'rgba(0,0,0,.4)',
  ],
};
const TK = [
  '--shell',
  '--bg',
  '--card',
  '--bd',
  '--land',
  '--water',
  '--park',
  '--road',
  '--gt',
  '--ink',
  '--mute',
  '--sh',
];
function applyTheme(n) {
  const v = TH[n],
    r = document.documentElement.style,
    dk = n === 'Night';
  TK.forEach((k, i) => r.setProperty(k, k === '--sh' ? `0 8px 24px ${v[i]}` : v[i]));
  r.setProperty('--g', dk ? '#4fc994' : '#16805a');
  r.setProperty('--g2', dk ? '#3fb283' : '#2a9d70');
  r.setProperty('--on', dk ? '#07261a' : '#ffffff');
  try {
    localStorage.setItem('tripify5theme', n);
  } catch (e) {}
  $('#sw').innerHTML = Object.keys(TH)
    .map(
      (k) =>
        `<button aria-label="${k} theme" aria-pressed="${k === n}" data-th="${k}" style="background:linear-gradient(135deg,${TH[k][0]} 50%,${TH[k][1]} 50%)"></button>`,
    )
    .join('');
}
PA.sun =
  '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>';
PA.palette =
  '<path d="M12 3a9 9 0 100 18c1.4 0 2-1 1.6-2.2-.4-1.2.4-2.3 1.7-2.3H17a4 4 0 004-4c0-5-4-9.5-9-9.5z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="14.5" cy="7" r="1"/>';
let curTh = 'Cloud',
  lastLight = 'Cloud';
const _apply = applyTheme;
applyTheme = function (n) {
  curTh = n;
  if (n !== 'Night') lastLight = n;
  _apply(n);
  const dk = n === 'Night';
  $('#mode').innerHTML = I(dk ? 'sun' : 'night', 20);
  $('#mode').setAttribute('aria-label', dk ? 'Switch to light mode' : 'Switch to dark mode');
};
$('#pal').innerHTML = I('palette', 20);
const popClose = () => {
  $('#pop2').classList.add('hid');
  $('#pal').setAttribute('aria-expanded', 'false');
};
$('#pal').onclick = (e) => {
  e.stopPropagation();
  const hidden = $('#pop2').classList.toggle('hid');
  $('#pal').setAttribute('aria-expanded', String(!hidden));
};
$('#mode').onclick = () => applyTheme(curTh === 'Night' ? lastLight : 'Night');
$('#sw').onclick = (e) => {
  const b = e.target.closest('[data-th]');
  if (b) applyTheme(b.dataset.th);
};
document.addEventListener('click', (e) => {
  if (!e.target.closest('#pop2') && !e.target.closest('#pal')) popClose();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') popClose();
});
let th0 = 'Cloud';
try {
  th0 = localStorage.getItem('tripify5theme') || th0;
} catch (e) {}
applyTheme(TH[th0] ? th0 : 'Cloud');
const _show = show;
show = function (n) {
  _show(n);
  $('.tc').classList.remove('tc-hide');
  if (n === 'home') mineCard();
  setTimeout(() => {
    Object.values(MAPS).forEach((m) => m.map.invalidateSize());
    if (n === 'trip' && trip) renderMap();
  }, 80);
};
const _ap2 = applyTheme;
applyTheme = function (n) {
  _ap2(n);
  document.body.classList.toggle('nt', n === 'Night');
};
document.body.classList.toggle('nt', curTh === 'Night');

/* Hide the floating theme buttons while scrolling down, and bring them back when scrolling up. */
$$('.screen').forEach((sc) => {
  let last = 0;
  sc.addEventListener(
    'scroll',
    () => {
      const y = sc.scrollTop;
      const panelOpen = !$('#pop2').classList.contains('hid');
      $('.tc').classList.toggle('tc-hide', !panelOpen && y > 70 && y > last);
      last = y;
    },
    { passive: true },
  );
});
