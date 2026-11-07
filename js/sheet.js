/* Itiner: Edit-stop sheet, navigation between screens and Copy plan. */
/* sheet */
const cs = () => trip.days[cur].find((s) => s.id === sid);
function openSheet(id) {
  sid = id;
  const s = cs();
  $('#sht').textContent = isNew ? 'Add stop' : 'Edit stop';
  $('#ft').value = s.time;
  $('#fp').value = s.title;
  $('#fn').value = s.note;
  $('#fd').classList.toggle('hid', isNew);
  $('#fw').classList.toggle('hid', isNew);
  $('#ff').classList.toggle('hid', isNew);
  $('#ov').classList.add('on');
  $('#fp').focus();
}
function closeSheet(cancel) {
  if (cancel && isNew) {
    const d = trip.days[cur];
    d.splice(
      d.findIndex((s) => s.id === sid),
      1,
    );
  }
  isNew = false;
  $('#ov').classList.remove('on');
  renderTrip(false);
}
$('#fc').onclick = () => closeSheet(true);
$('#ov').onclick = (e) => {
  if (e.target.id === 'ov') closeSheet(true);
};
$('#fs').onclick = () => {
  const s = cs();
  s.time = $('#ft').value || s.time;
  s.title = $('#fp').value.trim() || 'New stop';
  s.note = $('#fn').value;
  trip.days[cur].sort(byTime);
  store.save();
  closeSheet(false);
  toast('Changes saved');
};
$('#fd').onclick = () => {
  const d = trip.days[cur];
  undo = { day: cur, stops: JSON.parse(JSON.stringify(d)) };
  d.splice(
    d.findIndex((s) => s.id === sid),
    1,
  );
  sel = null;
  store.save();
  closeSheet(false);
  toast('Stop deleted');
};
$('#fw').onclick = () => {
  const s = cs(),
    k = s.kind === 'custom' ? 'culture' : s.kind,
    taken = new Set(trip.days.flat().map((x) => x.title));
  const l = pool(curSeg().dest, k).filter((p) => !taken.has(p[0]));
  if (!l.length) return toast('No other places to swap in');
  const p = rnd(l);
  s.title = p[0];
  s.note = p[1];
  const cc = COORD[s.title];
  s.lat = cc ? cc[0] : null;
  s.lng = cc ? cc[1] : null;
  $('#fp').value = s.title;
  $('#fn').value = s.note;
  store.save();
  toast('Place swapped');
};
$$('[data-go]').forEach((b) => (b.onclick = () => show(b.dataset.go)));
$$('.nv').forEach(
  (t) =>
    (t.onclick = () => {
      if (t.dataset.tab === 'trip') {
        trip = trip || store.load();
        if (!trip) return toast('Plan a trip first');
        renderTrip(false);
        show('trip');
      } else show('home');
    }),
);
$('#copy').onclick = () => {
  const txt = trip.days
    .map(
      (d, i) =>
        `Day ${i + 1} (${fmt(trip.dates[i], 0)})\n` +
        d.map((s) => `${t12(s.time)}  ${s.title} - ${s.note}`).join('\n'),
    )
    .join('\n\n');
  navigator.clipboard?.writeText(txt).then(
    () => toast('Plan copied'),
    () => toast('Copy not allowed here'),
  );
};
