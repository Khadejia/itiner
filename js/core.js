/* Itiner: Icons, app state, saved trips (localStorage), toasts, date helpers and screen switching. */
const PA = {
  back: '<path d="M15 5l-7 7 7 7"/>',
  food: '<path d="M7 3v8M5 3v5a2 2 0 004 0V3M7 11v10M17 3c-2 2-3 5-3 8h3v10"/>',
  culture: '<path d="M3 21h18M5 21V10M19 21V10M9 21V10M15 21V10M2 10l10-6 10 6z"/>',
  nature: '<path d="M5 19C5 10 11 5 20 4c0 9-5 15-14 15zM5 19c3-5 6-8 10-10"/>',
  shop: '<path d="M5 8h14l-1 12H6zM9 8V6a3 3 0 016 0v2"/>',
  night: '<path d="M20 14A8 8 0 1110 4a6.5 6.5 0 0010 10z"/>',
  custom: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  pin: '<path d="M12 21s7-6.2 7-11.5A7 7 0 005 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',
  refresh: '<path d="M20 11a8 8 0 00-14-4M4 5v4h4M4 13a8 8 0 0014 4M20 19v-4h-4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  up: '<path d="M6 14l6-6 6 6"/>',
  down: '<path d="M6 10l6 6 6-6"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
  lock: '<path d="M7 11V8a5 5 0 0110 0v3M6 11h12v9H6z"/>',
  undo: '<path d="M9 14L4 9l5-5M4 9h10a6 6 0 010 11h-3"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  leaf: '<path d="M5 19C5 10 11 5 20 4c0 9-5 15-14 15zM5 19c3-5 6-8 10-10"/>',
};
const I = (k, s = 20, w = 2.2) =>
  `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PA[k]}</svg>`;
const lab = (el, k, t) => {
  el.innerHTML =
    I(k, el.matches('.nv') ? 24 : el.matches('.logo') ? 22 : el.matches('.btn') ? 15 : 20) +
    (t ? `<span>${t}</span>` : '');
};
$$('[data-i]').forEach((e) => {
  const k = e.dataset.i;
  e.innerHTML =
    I(k, e.matches('.nv') ? 24 : e.matches('.logo') ? 22 : 20) +
    (e.dataset.tab === 'home' ? 'Home' : e.dataset.tab === 'trip' ? 'My Trip' : '');
});
const DC = ['#16805a', '#2a9d70', '#0f5f43'],
  PN = { m: 'Morning', a: 'Afternoon', e: 'Evening' };
const t12 = (t) => {
  const [h, m] = t.split(':').map(Number);
  return LANG === 'es'
    ? String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0')
    : (h % 12 || 12) + ':' + String(m).padStart(2, '0') + (h < 12 ? ' am' : ' pm');
};
const period = (t) => {
  const h = parseInt(t);
  return h < 12 ? 'm' : h < 17 ? 'a' : 'e';
};
let trip = null,
  cur = 0,
  sel = null,
  sid = null,
  isNew = false,
  days = 3,
  pace = 4,
  undo = null,
  busy = false;
const ints = new Set(['Food', 'Culture']);
const store = {
  all() {
    try {
      let a = JSON.parse(localStorage.getItem('itiner:trips') || 'null');
      if (!a) {
        const o = JSON.parse(localStorage.getItem('tripify5') || 'null');
        a = o ? [Object.assign(o, { id: o.id || uid(), upd: Date.now() })] : [];
        localStorage.setItem('itiner:trips', JSON.stringify(a));
      }
      return a.map(normTrip);
    } catch (e) {
      return [];
    }
  },
  save() {
    if (!trip) return;
    try {
      trip.id = trip.id || uid();
      trip.upd = Date.now();
      const a = store.all().filter((t) => t.id !== trip.id);
      a.unshift(trip);
      localStorage.setItem('itiner:trips', JSON.stringify(a));
    } catch (e) {}
  },
  remove(id) {
    try {
      localStorage.setItem('itiner:trips', JSON.stringify(store.all().filter((t) => t.id !== id)));
    } catch (e) {}
  },
  load(id) {
    const a = store.all();
    return id ? a.find((t) => t.id === id) || null : a[0] || null;
  },
};
const toast = (m) => {
  const t = $('#toast');
  t.textContent = m;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 1800);
};
const fmt = (d, n = 0) => {
  const x = new Date(d + 'T12:00:00');
  x.setDate(x.getDate() + n);
  return x.toLocaleDateString(LOC(), { month: 'short', day: 'numeric' });
};
const wd = (d, n) => {
  const x = new Date(d + 'T12:00:00');
  x.setDate(x.getDate() + n);
  return [x.toLocaleDateString(LOC(), { weekday: 'short' }), x.getDate()];
};
function show(n) {
  $$('.screen').forEach((s) => s.classList.toggle('on', s.id === 's-' + n));
  $('#nav').classList.toggle('hid', n === 'gen' || n === 'plan');
  $$('.nv').forEach((t) => t.classList.toggle('on', t.dataset.tab === n));
  $('#s-' + n).scrollTop = 0;
}
function run(n, tick, done, ms = 650) {
  let i = 0;
  const f = () => {
    tick(i, n);
    if (i >= n) {
      done();
      return;
    }
    i++;
    setTimeout(f, ms + Math.random() * 350);
  };
  f();
}
