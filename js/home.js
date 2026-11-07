/* Itiner: Home screen: popular destination cards and the saved-trips list. */
/* home */
const DEST = [
  ['Tokyo, Japan', '4.8'],
  ['Paris, France', '4.7'],
  ['Lisbon, Portugal', '4.6'],
];
$('#pop').innerHTML = DEST.map(
  ([n, r]) =>
    `<button class="dc" data-dest="${n}">${art(key(n))}<span class="ov2"><b>${n.split(',')[0]}</b><small>${n.split(', ')[1]} · ★ ${r}</small></span></button>`,
).join('');
$('#pop').onclick = (e) => {
  const b = e.target.closest('[data-dest]');
  if (b) openPlan(b.dataset.dest);
};

function mineCard() {
  const a = store.all().filter((t) => t.days && t.days.length);
  $('#mine').classList.toggle('hid', !a.length);
  $('#minelist').innerHTML = a
    .map(
      (t) =>
        `<div class="mrow" data-tid="${t.id}"><button class="mine" data-open="1">${art(key(t.dest))}<span><b>${esc(t.title)}</b><small>${t.days.length} days · ${fmt(t.dates[0])} – ${fmt(t.dates[t.dates.length - 1])}</small></span></button><button class="mdel" data-del="1" aria-label="Delete trip ${esc(t.title)}">${I('trash', 18)}</button></div>`,
    )
    .join('');
}
$('#minelist').onclick = (e) => {
  const row = e.target.closest('.mrow');
  if (!row) return;
  const id = row.dataset.tid,
    b = e.target.closest('[data-del]');
  if (b) {
    if (b.dataset.arm) {
      store.remove(id);
      if (trip && trip.id === id) trip = null;
      mineCard();
      toast('Trip deleted');
      return;
    }
    b.dataset.arm = '1';
    b.textContent = 'Tap again';
    b.classList.add('arm');
    setTimeout(() => {
      if (b.isConnected) mineCard();
    }, 3000);
    return;
  }
  if (e.target.closest('[data-open]')) {
    trip = store.load(id);
    cur = 0;
    sel = null;
    NB = null;
    undo = null;
    renderTrip(true);
    show('trip');
  }
};
