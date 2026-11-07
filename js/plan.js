/* Itiner: Plan screen: places, dates (From/Until), pace and interests. */
/* plan */
const p2 = (n) => String(n).padStart(2, '0');
const iso = (x) => `${x.getFullYear()}-${p2(x.getMonth() + 1)}-${p2(x.getDate())}`;
const addDays = (d, n) => {
  const x = new Date(d + 'T12:00:00');
  x.setDate(x.getDate() + n);
  return iso(x);
};
const daysBetween = (a, b) =>
  Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MAXD = 60;
function normTrip(t) {
  if (!t || !t.days) return t;
  if (!t.segs)
    t.segs = [{ dest: t.dest, title: t.title, center: t.center || null, bbox: t.bbox || null }];
  t.segs.forEach((g) => {
    if (!g.id) g.id = uid();
  });
  if (!t.dayPlace) t.dayPlace = t.days.map(() => 0);
  if (!t.dates) t.dates = t.days.map((_, i) => addDays(t.start, i));
  return t;
}
const curSeg = () => trip.segs[trip.dayPlace[cur] || 0] || trip.segs[0];
const dayTrip = (i) => ({ ...trip, dest: trip.segs[trip.dayPlace[i] || 0].dest });
PA.car =
  '<path d="M5 16l1.5-5A2 2 0 018.4 9.6h7.2a2 2 0 011.9 1.4L19 16M4 16h16v3H4zM7 19v1.5M17 19v1.5"/>';
PA.train =
  '<rect x="5" y="3" width="14" height="14" rx="3"/><path d="M5 11h14M8 21l2-4M16 21l-2-4"/>';
PA.trash = '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>';
let STAYS = [];
const nDays = (x) => Math.max(0, daysBetween(x.from, x.to) + 1);
const newStay = (d, prev) => {
  const from = prev ? addDays(prev.to, 1) : addDays(iso(new Date()), 30);
  return { dest: d || '', from, to: addDays(from, 2) };
};
const TI = [
  ['Food', 'food'],
  ['Culture', 'culture'],
  ['Nature', 'nature'],
  ['Shopping', 'shop'],
  ['Nightlife', 'night'],
];
const stayHTML = (
  x,
  i,
) => `<div class="stay" data-si="${i}"><div class="sth"><b>Place ${i + 1}</b>${STAYS.length > 1 ? `<button class="rm" data-rm="${i}" aria-label="Remove place ${i + 1}">Remove</button>` : ''}</div>
<label class="lb" for="sd${i}">Destination</label><div class="cbx"><input class="fld" id="sd${i}" data-f="dest" value="${esc(x.dest)}" placeholder="City, e.g. Atlanta, GA" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="sg${i}" autocomplete="off" autocapitalize="words" spellcheck="false"><ul class="sug hid" id="sg${i}" role="listbox" aria-label="Place suggestions"></ul></div><div class="pk" id="pk${i}">${x.place ? pkText(x.place) : ''}</div><button type="button" class="lnk2" data-pickmap="${i}">Pick on map</button>
<div class="two"><div><label class="lb" for="sf${i}">From</label><input class="fld" id="sf${i}" type="date" data-f="from" value="${x.from}"></div><div><label class="lb" for="su${i}">Until</label><input class="fld" id="su${i}" type="date" data-f="to" value="${x.to}"></div></div><div class="cap" id="sn${i}" style="margin-top:6px">${nDays(x)} days</div></div>`;
function totalNote() {
  const t = STAYS.reduce((a, x) => a + nDays(x), 0);
  $('#tot').textContent =
    `${t} day${t === 1 ? '' : 's'} in total` + (t > MAXD ? ` (the maximum is ${MAXD})` : '');
}
function renderStays() {
  $('#stays').innerHTML = STAYS.map(stayHTML).join('');
  totalNote();
}
function paceTiles() {
  $('#pace').innerHTML = [
    ['3', 'Relaxed'],
    ['4', 'Balanced'],
    ['5', 'Packed'],
  ]
    .map(
      ([v, l]) => `<button class="chip" data-p="${v}" aria-pressed="${+v === pace}">${l}</button>`,
    )
    .join('');
  $('#tiles').innerHTML = TI.map(
    ([n, k]) =>
      `<button class="tile" data-i2="${n}" aria-pressed="${ints.has(n)}"><span>${I(k, 22)}</span>${n}</button>`,
  ).join('');
}
function openPlan(d, place) {
  EDITING = null;
  $('#go').textContent = 'Generate trip';
  STAYS = [newStay(place ? place.label : d)];
  if (place) STAYS[0].place = place;
  $('#pt').textContent = 'Plan your trip';
  renderStays();
  paceTiles();
  show('plan');
}
$('#s-plan').addEventListener('input', (e) => {
  const f = e.target.dataset.f,
    st = e.target.closest('.stay');
  if (!f || !st) return;
  const i = +st.dataset.si,
    x = STAYS[i];
  x[f] = e.target.value;
  dropArm = false;
  if (f === 'dest') {
    if (x.place && x.dest !== x.place.label) {
      x.place = null;
      $('#pk' + i).textContent = '';
    }
    queueSuggest(i);
  }
  if (f !== 'dest' && x.from && x.to && x.to < x.from) {
    x.to = x.from;
    $('#su' + i).value = x.to;
  }
  $('#sn' + i).textContent = nDays(x) + ' days';
  totalNote();
});
$('#s-plan').addEventListener('click', (e) => {
  const g = (q) => e.target.closest(q);
  if (g('[data-rm]')) {
    dropArm = false;
    STAYS.splice(+g('[data-rm]').dataset.rm, 1);
    renderStays();
  } else if (g('#addstay')) {
    dropArm = false;
    STAYS.push(newStay('', STAYS[STAYS.length - 1]));
    renderStays();
    $('#sd' + (STAYS.length - 1)).focus();
  } else if (g('[data-p]')) {
    pace = +g('[data-p]').dataset.p;
    paceTiles();
  } else if (g('[data-i2]')) {
    const i = g('[data-i2]').dataset.i2;
    ints.has(i) ? ints.delete(i) : ints.add(i);
    paceTiles();
  }
});
