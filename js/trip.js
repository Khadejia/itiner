/* Itiner: Trip screen: map pins and routes, day stepper, time-grouped stops, travel legs and regeneration. */
/* trip */
const LEG = {};
function fetchLeg(a, b, mode) {
  const k = a.id + '>' + b.id + '>' + mode + '>' + a.lat + a.lng + b.lat + b.lng;
  if (LEG[k]) return LEG[k].p || Promise.resolve(LEG[k]);
  const prof = mode === 'walk' ? ['routed-foot', 'foot'] : ['routed-car', 'driving'];
  const p = fetch(
    `https://routing.openstreetmap.de/${prof[0]}/route/v1/${prof[1]}/${a.lng},${a.lat};${b.lng},${b.lat}?overview=simplify&geometries=geojson`,
  )
    .then((r) => r.json())
    .then((j) => {
      const rt = j.routes[0];
      return (LEG[k] = {
        st: 'ok',
        sec: rt.duration,
        m: rt.distance,
        geom: rt.geometry.coordinates.map((c) => [c[1], c[0]]),
      });
    })
    .catch(() => {
      delete LEG[k];
      return { st: 'err' };
    });
  LEG[k] = { p };
  return p;
}
const legOf = (a, b, mode) => {
  const k = a.id + '>' + b.id + '>' + mode + '>' + a.lat + a.lng + b.lat + b.lng;
  return LEG[k] && LEG[k].st ? LEG[k] : null;
};
const MODEL = { walk: 'Walk', transit: 'Transit', drive: 'Drive' };
function legHTML(a, b) {
  if (a.lat == null || b.lat == null)
    return `<div class="tv">${I('clock', 13)}Add real locations to see travel time</div>`;
  const md = b.mode || 'walk';
  return `<div class="leg" data-from="${a.id}" data-to="${b.id}"><button class="lsum" aria-expanded="false"><span data-res>Finding route…</span><span class="lchg">Change</span></button><div class="lm hid" role="group" aria-label="Travel mode">${[
    ['walk', 'Walk'],
    ['transit', 'Transit'],
    ['drive', 'Drive'],
  ]
    .map(([k, l]) => `<button data-mode="${k}" aria-pressed="${md === k}">${l}</button>`)
    .join('')}</div></div>`;
}
let _rm;
const renderMapSoon = () => {
  clearTimeout(_rm);
  _rm = setTimeout(renderMap, 200);
};
function fillLegs() {
  $$('#rows .leg').forEach(async (el) => {
    const d = trip.days[cur],
      a = d.find((s) => s.id === el.dataset.from),
      b = d.find((s) => s.id === el.dataset.to);
    if (!a || !b) return;
    const md = b.mode || 'walk',
      res = el.querySelector('[data-res]'),
      km = hav(a, b),
      L = MODEL[md];
    if (md === 'transit') {
      res.innerHTML = `${L} · <a href="https://www.google.com/maps/dir/?api=1&origin=${a.lat},${a.lng}&destination=${b.lat},${b.lng}&travelmode=transit" target="_blank" rel="noopener">times in Google Maps</a> · ${fd(km)}`;
      return;
    }
    const lg = await fetchLeg(a, b, md);
    if (!document.body.contains(el)) return;
    if (lg.st === 'ok') {
      res.innerHTML = `${L} · <b>${Math.max(1, Math.round(lg.sec / 60))} min</b> · ${fd(lg.m / 1000)}`;
      renderMapSoon();
    } else
      res.innerHTML = `${L} · <b>~${Math.max(1, Math.round(km * (md === 'walk' ? 12 : 2)))} min</b> · ${fd(km)} (estimate)`;
  });
}
function cardHTML(s, i, n, anim) {
  const open = sel === s.id;
  return `<div class="it${anim ? ' in' : ''}${s.locked ? ' lk' : ''}" data-id="${s.id}" style="${anim ? `animation-delay:${i * 0.09}s` : ''}"><span class="node">${I(PA[s.kind] ? s.kind : 'custom', 18)}</span>
 <div class="ic2${open ? ' open' : ''}"><button class="hd" data-pick="1" aria-expanded="${open}"><span class="t">${t12(s.time)}</span><h4>${esc(s.title)}</h4>${s.locked ? `<span class="lkb">${I('lock', 12, 2.6)} Kept</span>` : ''}<p>${esc(s.note)}</p>${s.lat == null ? `<span class="nol">${I('pin', 12, 2.6)} Not on the map yet</span>` : s.addr ? `<span class="adr">${I('pin', 12, 2.2)} ${esc(s.addr)}</span>` : ''}</button>
 ${open ? `<div class="ac"><button data-a="find">${I('search', 14)}${s.lat == null ? 'Find on map' : 'Change place'}</button><button data-a="edit">${I('edit', 14)}Edit</button><button data-a="lock">${I('lock', 14)}${s.locked ? 'Unkeep' : 'Keep'}</button><button data-a="rm">${I('trash', 14)}Remove</button>${s.lat != null ? `<button data-a="park">${I('car', 14)}Parking</button><button data-a="transit">${I('train', 14)}Transit</button>` : ''}<span class="mv"><button data-a="up" aria-label="Move up" ${i === 0 ? 'disabled' : ''}>${I('up', 14, 2.6)}</button><button data-a="down" aria-label="Move down" ${i === n - 1 ? 'disabled' : ''}>${I('down', 14, 2.6)}</button></span></div>${nbHTML(s)}` : ''}</div></div>`;
}
function renderMap() {
  if (!trip || !trip.days[cur]) return;
  const d = trip.days[cur],
    m = getMap('map'),
    s = d.find((x) => x.id === sel);
  $('#tint').dataset.p = s ? period(s.time) : '';
  $('#mchip').textContent = s ? `${PN[period(s.time)]} · ${t12(s.time)}` : `Day ${cur + 1} route`;
  const pts = d.filter((x) => x.lat != null);
  $('#mempty').classList.toggle('hid', pts.length > 0);
  if (!m) return;
  m.layer.clearLayers();
  const col = DC[cur % 3],
    ll = [];
  d.forEach((x, i) => {
    if (x.lat == null) return;
    ll.push([x.lat, x.lng]);
    const on = x.id === sel;
    L.marker([x.lat, x.lng], {
      icon: pinIcon(i + 1, on, col),
      zIndexOffset: on ? 1000 : 0,
      keyboard: false,
    })
      .on('click', () => {
        sel = on ? null : x.id;
        renderMap();
        renderList(false);
      })
      .addTo(m.layer);
  });
  for (let i = 1; i < d.length; i++) {
    const a = d[i - 1],
      b = d[i];
    if (a.lat == null || b.lat == null) continue;
    const lg = b.mode === 'transit' ? null : legOf(a, b, b.mode || 'walk'),
      ok = lg && lg.st === 'ok';
    L.polyline(
      ok
        ? lg.geom
        : [
            [a.lat, a.lng],
            [b.lat, b.lng],
          ],
      { color: col, weight: 5, opacity: ok ? 0.95 : 0.6, dashArray: ok ? null : '6 8' },
    ).addTo(m.layer);
  }
  nbMarkers(m);
  if (s && s.lat != null) m.map.setView([s.lat, s.lng], Math.max(m.map.getZoom(), 14));
  else if (ll.length) m.map.fitBounds(ll, { padding: [34, 34], maxZoom: 15 });
  else if (curSeg().center) m.map.setView(curSeg().center, 12);
}
const byTime = (a, b) => (a.time < b.time ? -1 : a.time > b.time ? 1 : 0);
function renderList(anim) {
  const d = trip.days[cur];
  let last = '';
  $('#rows').innerHTML =
    d
      .map((s, i) => {
        const p = period(s.time),
          head = p !== last ? `<div class="per">${PN[p]}</div>` : '';
        last = p;
        return head + (i ? legHTML(d[i - 1], s) : '') + cardHTML(s, i, d.length, anim);
      })
      .join('') || '<p style="color:var(--mute)">No stops yet. Add one or regenerate this day.</p>';
  fillLegs();
}
function renderTrip(anim) {
  const n = trip.days.length;
  $('#tt').textContent = trip.title;
  $('#tmeta').textContent =
    `${fmt(trip.dates[0])} – ${fmt(trip.dates[trip.dates.length - 1])} · ${n} day${n > 1 ? 's' : ''}`;
  lab($('#edittrip'), 'edit', 'Edit trip');
  $('#days').innerHTML = trip.days
    .map((d, i) => {
      const [w, dd] = wd(trip.dates[i], 0);
      return `<button class="dp" role="tab" aria-selected="${i === cur}" data-d="${i}"><small>${w}</small><b>${dd}</b>${trip.segs.length > 1 ? `<small class="dpl">${esc(trip.segs[trip.dayPlace[i]].title.split(',')[0])}</small>` : ''}</button>`;
    })
    .join('');
  const a = $('#days [aria-selected=true]');
  if (a && a.scrollIntoView) a.scrollIntoView({ inline: 'center', block: 'nearest' });
  const dt = new Date(trip.dates[cur] + 'T12:00:00');
  $('#dt').textContent = `Day ${cur + 1} of ${n}`;
  $('#dsub').textContent =
    dt.toLocaleDateString(LOC(), { weekday: 'long', month: 'long', day: 'numeric' }) +
    (trip.segs.length > 1 ? ' · ' + curSeg().title.split(',')[0] : '');
  $('#dprev').innerHTML = I('back', 20);
  $('#dnext').innerHTML =
    `<span style="display:inline-block;transform:scaleX(-1)">${I('back', 20)}</span>`;
  $('#dprev').disabled = cur === 0;
  $('#dnext').disabled = cur === n - 1;
  lab($('#regen'), 'refresh', 'Regenerate');
  lab($('#addb'), 'plus', ' Add stop');
  lab($('#undo'), 'undo', 'Undo');
  $('#undo').classList.toggle('hid', !(undo && undo.day === cur));
  renderMap();
  renderList(anim);
}
const goDay = (i) => {
  if (busy || i < 0 || i >= trip.days.length) return;
  cur = i;
  sel = null;
  NB = null;
  renderTrip(true);
};
$('#dprev').onclick = () => goDay(cur - 1);
$('#dnext').onclick = () => goDay(cur + 1);
let _tx = null,
  _ty = null;
$('#rows').addEventListener(
  'touchstart',
  (e) => {
    _tx = e.touches[0].clientX;
    _ty = e.touches[0].clientY;
  },
  { passive: true },
);
$('#rows').addEventListener(
  'touchend',
  (e) => {
    if (_tx == null) return;
    const dx = e.changedTouches[0].clientX - _tx,
      dy = e.changedTouches[0].clientY - _ty;
    _tx = null;
    if (Math.abs(dx) > 80 && Math.abs(dy) < 40) goDay(cur + (dx < 0 ? 1 : -1));
  },
  { passive: true },
);
function openDays() {
  let h = '';
  trip.segs.forEach((sg, si) => {
    const ds = trip.dayPlace.map((p, i) => (p === si ? i : -1)).filter((i) => i >= 0);
    h += `<div class="sh" style="margin:${si ? 20 : 4}px 0 8px"><h3>${esc(sg.title)}</h3><span>${ds.length} day${ds.length > 1 ? 's' : ''}</span></div>`;
    ds.forEach((i) => {
      const [w, dd] = wd(trip.dates[i], 0),
        st = trip.days[i],
        nm = st.filter((x) => x.lat == null).length;
      h += `<button class="dvr${i === cur ? ' on' : ''}" data-day="${i}"><span class="dvd"><small>${w}</small><b>${dd}</b></span><span class="dvt"><b>Day ${i + 1}</b><small>${
        st.length
          ? st
              .slice(0, 3)
              .map((x) => esc(x.title))
              .join(' · ')
          : 'No stops yet'
      }</small>${nm ? `<em>${nm} not on the map yet</em>` : ''}</span></button>`;
    });
  });
  $('#dvbody').innerHTML = h;
  $('#dv').classList.remove('hid');
  const on = $('#dvbody .on');
  if (on && on.scrollIntoView) on.scrollIntoView({ block: 'center' });
}
$('#alldays').onclick = openDays;
$('#dvb').innerHTML = I('back', 20);
$('#dvb').onclick = () => $('#dv').classList.add('hid');
$('#dvbody').onclick = (e) => {
  const b = e.target.closest('[data-day]');
  if (b) {
    $('#dv').classList.add('hid');
    goDay(+b.dataset.day);
  }
};
function flip(change) {
  const a = new Map($$('#rows .it').map((e) => [e.dataset.id, e.getBoundingClientRect().top]));
  change();
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  $$('#rows .it').forEach((e) => {
    const o = a.get(e.dataset.id);
    if (o == null) return;
    const dy = o - e.getBoundingClientRect().top;
    if (dy)
      e.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], {
        duration: 380,
        easing: 'cubic-bezier(.2,.8,.2,1)',
      });
  });
}
$('#days').onclick = (e) => {
  const b = e.target.closest('[data-d]');
  if (b && !busy) {
    cur = +b.dataset.d;
    sel = null;
    renderTrip(true);
  }
};
$('#rows').onclick = (e) => {
  if (busy) return;
  const d = trip.days[cur],
    lg = e.target.closest('.leg');
  if (lg) {
    const m = e.target.closest('[data-mode]');
    if (m) {
      d.find((s) => s.id === lg.dataset.to).mode = m.dataset.mode;
      store.save();
      renderList(false);
      renderMap();
    } else if (e.target.closest('.lsum')) {
      const p = lg.querySelector('.lm'),
        o = p.classList.toggle('hid');
      lg.querySelector('.lsum').setAttribute('aria-expanded', String(!o));
    }
    return;
  }
  const it = e.target.closest('.it');
  if (!it) return;
  if (e.target.closest('.nb') && !e.target.closest('[data-a]')) return;
  const i = d.findIndex((s) => s.id === it.dataset.id),
    a = e.target.closest('[data-a]');
  if (!a) {
    sel = sel === it.dataset.id ? null : it.dataset.id;
    renderMap();
    renderList(false);
    return;
  }
  const k = a.dataset.a;
  if (k === 'find') openPS(it.dataset.id, d[i].title);
  else if (k === 'park' || k === 'transit') loadNearby(d[i], k);
  else if (k === 'nbx') {
    NB = null;
    renderList(false);
    renderMap();
  } else if (k === 'edit') openSheet(it.dataset.id);
  else if (k === 'rm') {
    undo = { day: cur, stops: JSON.parse(JSON.stringify(d)) };
    if (NB && NB.id === d[i].id) NB = null;
    d.splice(i, 1);
    sel = null;
    store.save();
    renderTrip(false);
    toast('Stop removed. Tap Undo to bring it back.');
  } else if (k === 'lock') {
    d[i].locked = !d[i].locked;
    store.save();
    renderList(false);
    toast(d[i].locked ? 'Kept: stays when you regenerate' : 'No longer kept');
  } else if (k === 'up' && i > 0)
    flip(() => {
      [d[i - 1], d[i]] = [d[i], d[i - 1]];
      [d[i - 1].time, d[i].time] = [d[i].time, d[i - 1].time];
      store.save();
      renderMap();
      renderList(false);
    });
  else if (k === 'down' && i < d.length - 1)
    flip(() => {
      [d[i + 1], d[i]] = [d[i], d[i + 1]];
      [d[i + 1].time, d[i].time] = [d[i].time, d[i + 1].time];
      store.save();
      renderMap();
      renderList(false);
    });
};
$('#regen').onclick = () => {
  if (busy) return;
  busy = true;
  const d = trip.days[cur];
  const steps = [
    'Setting aside kept stops',
    'Finding new places',
    'Ordering by distance',
    'Final check',
  ];
  $('#rows').classList.add('out');
  $('#mbar').classList.add('on');
  run(
    steps.length,
    (i, n) => {
      $('#mb').style.width = Math.round(((i + 1) / (n + 1)) * 100) + '%';
      $('#mt').textContent = i < n ? `Day ${cur + 1}: ${steps[i].toLowerCase()}…` : 'Done';
    },
    () => {
      undo = { day: cur, stops: JSON.parse(JSON.stringify(d)) };
      const nd = buildDay(dayTrip(cur), others(trip, cur).concat(d.map((s) => s.title)));
      d.forEach((s, i) => {
        if (s.locked) {
          if (i < nd.length) nd[i] = s;
          else nd.push(s);
        }
      });
      trip.days[cur] = nd;
      sel = null;
      busy = false;
      store.save();
      $('#rows').classList.remove('out');
      $('#mbar').classList.remove('on');
      $('#mb').style.width = '0';
      renderTrip(true);
      toast('Day ' + (cur + 1) + ' regenerated');
    },
    900,
  );
};
$('#undo').onclick = () => {
  if (!undo) return;
  trip.days[undo.day] = undo.stops;
  undo = null;
  sel = null;
  store.save();
  renderTrip(true);
  toast('Restored');
};
$('#addb').onclick = () => openPS(null, '');
