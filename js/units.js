/* Itiner: Kilometers or miles. */
/* distance units */
let UNIT = (() => {
  try {
    const u = localStorage.getItem('itiner:unit');
    if (u === 'mi' || u === 'km') return u;
  } catch (e) {}
  return /-(US|GB|LR|MM)$/i.test(navigator.language || 'en-US') ? 'mi' : 'km';
})();
const fd = (km) => (UNIT === 'mi' ? `${(km * 0.621371).toFixed(1)} mi` : `${km.toFixed(1)} km`);
const fm = (m) => (UNIT === 'mi' ? `${Math.round(m * 3.28084)} ft` : `${Math.round(m)} m`);
function paintUnits() {
  $$('#unitseg [data-u]').forEach((b) =>
    b.setAttribute('aria-pressed', String(b.dataset.u === UNIT)),
  );
}
$('#unitseg').onclick = (e) => {
  const b = e.target.closest('[data-u]');
  if (!b) return;
  UNIT = b.dataset.u;
  try {
    localStorage.setItem('itiner:unit', UNIT);
  } catch (x) {}
  paintUnits();
  if (trip && $('#s-trip').classList.contains('on')) renderList(false);
  if (!$('#ps').classList.contains('hid')) renderPS();
};
paintUnits();
