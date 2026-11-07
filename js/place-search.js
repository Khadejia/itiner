/* Itiner: Find a place: search in the city, confirm on the map, address or link, drop a pin. */
/* place search */
const PS = {
  tab: 'search',
  view: 'list',
  target: null,
  q: '',
  res: [],
  i: 0,
  busy: false,
  msg: '',
  keep: null,
};
const findStop = (id) => trip.days.flat().find((s) => s.id === id);
const cityName = () => curSeg().title.split(',')[0];
function distDay(lat, lng) {
  const p = { lat, lng },
    pts = trip.days[cur].filter((s) => s.lat != null);
  if (pts.length) return Math.min(...pts.map((s) => hav(p, s)));
  return curSeg().center ? hav(p, { lat: curSeg().center[0], lng: curSeg().center[1] }) : null;
}
function toCand(x) {
  const a = x.address || {};
  return {
    name: x.name || x.display_name.split(',')[0],
    lat: +x.lat,
    lng: +x.lon,
    addr: x.display_name.split(',').slice(0, 4).join(',').trim(),
    area: a.suburb || a.neighbourhood || a.city_district || a.quarter || a.city || a.town || '',
    cat: (x.type || 'place').replace(/_/g, ' '),
    dist: distDay(+x.lat, +x.lon),
  };
}
function openPS(target, q) {
  PS.target = target;
  PS.tab = 'search';
  PS.view = 'list';
  PS.q = q || '';
  PS.res = [];
  PS.msg = '';
  PS.busy = false;
  PS.link = null;
  $('#ps').classList.remove('hid');
  renderPS();
  const st0 = target && findStop(target);
  if (st0 && st0.kind !== 'custom' && st0.lat == null) browsePS(catFor(st0));
  else if (q) searchPS();
}
function closePS() {
  killMap('cm');
  $('#ps').classList.add('hid');
  renderTrip(false);
}
async function searchPS() {
  const q = ($('#psq') ? $('#psq').value : PS.q).trim();
  if (!q) return;
  PS.q = q;
  PS.busy = true;
  PS.msg = '';
  PS.sortLabel = 'Nearest first';
  renderPS();
  try {
    const sg = curSeg();
    let r = await geocode(sg.bbox ? q : q + ', ' + sg.dest, sg.bbox, true);
    PS.res = r.map(toCand).sort((a, b) => (a.dist ?? 0) - (b.dist ?? 0));
    PS.i = 0;
    if (!PS.res.length)
      PS.msg = `No places named “${q}” inside ${cityName()}. Try a category below, or use the Address or Pin tabs.`;
  } catch (e) {
    PS.res = [];
    PS.msg = 'Could not reach the map search. Check your connection and try again.';
  }
  PS.busy = false;
  renderPS();
}
function parseLL(v) {
  const m =
    v.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/) ||
    v.match(/[?&](?:q|ll|query)=(-?\d+\.\d+)(?:,|%2C)(-?\d+\.\d+)/) ||
    v.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) ||
    v.match(/^\s*(-?\d{1,2}\.\d+)\s*[, ]\s*(-?\d{1,3}\.\d+)\s*$/);
  return m ? [+m[1], +m[2]] : null;
}
async function addrPS() {
  const v = ($('#psa') ? $('#psa').value : '').trim();
  if (!v) return;
  PS.msg = '';
  if (/^https?:\/\/(maps\.app\.goo\.gl|goo\.gl)/.test(v)) {
    PS.msg =
      'Short links hide the place, and browsers cannot follow them. Tap “Open the link”, then paste the full address from that page, or type the place name in Search.';
    PS.link = v;
    return renderPS();
  }
  PS.link = null;
  PS.busy = true;
  renderPS();
  const ll = parseLL(v);
  try {
    if (ll) {
      const pm = v.match(/\/place\/([^/@?]+)/),
        c = {
          name: pm ? decodeURIComponent(pm[1].replace(/\+/g, ' ')) : 'Dropped pin',
          lat: ll[0],
          lng: ll[1],
          addr: 'Looking up address…',
          area: '',
          cat: 'pin',
          dist: distDay(ll[0], ll[1]),
        };
      PS.res = [c];
      revGeo(ll[0], ll[1]).then((a) => {
        c.addr = a;
        const el = $('#pa');
        if (el) el.textContent = a;
      });
    } else {
      const r = await geocode(v, curSeg().bbox, false);
      PS.res = r.slice(0, 1).map(toCand);
      if (!PS.res.length)
        PS.msg = 'We could not find that address. Add the street and city, or use the Pin tab.';
    }
  } catch (e) {
    PS.res = [];
    PS.msg = 'Could not reach the map search. Check your connection and try again.';
  }
  PS.i = 0;
  PS.busy = false;
  PS.view = PS.res.length ? 'confirm' : 'list';
  renderPS();
}
function renderPS() {
  const b = $('#psbody'),
    t = PS.target ? findStop(PS.target) : null;
  $('#pst').textContent = t ? 'Find on map' : 'Add a stop';
  const seg = `<div class="seg">${[
    ['search', 'Search'],
    ['address', 'Address'],
    ['pin', 'Pin'],
  ]
    .map(([k, l]) => `<button data-pt="${k}" aria-pressed="${PS.tab === k}">${l}</button>`)
    .join('')}</div>`;
  let h = seg;
  if (PS.view === 'confirm') {
    h += confirmHTML(t);
    b.innerHTML = h;
    mountConfirm();
    return;
  }
  if (PS.tab === 'search') {
    const n = PS.res.length;
    h += `<span class="cityc">${I('pin', 14)}Searching in ${esc(cityName())}</span><div class="srch">${I('search', 20)}<label for="psq" class="sr">Search a place</label><input id="psq" value="${esc(PS.q)}" placeholder="Name of a place" enterkeyhint="search"><button class="btn s" id="psgo" ${PS.busy ? 'disabled' : ''}>${PS.busy ? 'Searching…' : 'Search'}</button></div>`;
    h += catChips();
    if (PS.msg) h += `<p class="msg">${esc(PS.msg)}</p>`;
    if (n)
      h +=
        `<div class="sh" style="margin:18px 0 10px"><h3>${n} place${n > 1 ? 's' : ''} found</h3><span>${PS.sortLabel || 'Nearest first'}</span></div>` +
        PS.res
          .map(
            (c, i) =>
              `<button class="rr${i === 0 && n > 1 ? ' best' : ''}" data-ri="${i}"><span style="flex:1;min-width:0"><h4>${esc(c.name)}${i === 0 && n > 1 ? '<span class="tg">Closest to your day</span>' : ''}</h4><small>${esc(c.cat)}${c.area ? ' · ' + esc(c.area) : ''}</small><span class="dist">${I('pin', 13)}${c.dist == null ? '' : fd(c.dist) + ' from ' + (trip.days[cur].some((s) => s.lat != null) ? 'your route' : 'city centre')}</span></span></button>`,
          )
          .join('');
    h += `<button class="lnk" id="psnoloc">Add without a location</button>`;
  } else if (PS.tab === 'address') {
    h += `<label class="lb" for="psa" style="margin-top:6px">Address or map link</label><input class="fld" id="psa" placeholder="Street, city, or a Google Maps link" enterkeyhint="go"><p class="cap" style="margin:8px 0">Full addresses and long Google Maps links work. Short links like maps.app.goo.gl cannot be read.</p>${PS.msg ? `<p class="msg">${esc(PS.msg)}</p>` : ''}${PS.link ? `<a class="lnk" href="${esc(PS.link)}" target="_blank" rel="noopener">Open the link</a>` : ''}<button class="btn" id="psgoa" ${PS.busy ? 'disabled' : ''} style="margin-top:14px">${PS.busy ? 'Looking up…' : 'Find address'}</button>`;
  }
  b.innerHTML = h;
}
function confirmHTML(t) {
  const c = PS.res[PS.i],
    n = PS.res.length;
  return `<div class="mapcard" style="margin-top:4px;height:270px"><div id="cm" style="height:100%"></div>${n > 1 ? `<div class="mchip">${PS.i + 1} of ${n} matches</div>` : ''}</div>
 <div class="pcard">${
   c
     ? `${t ? `<div class="plc">Placing “${esc(t.title)}”</div>` : `<label class="lb" for="pn" style="margin-top:0">Name</label><input class="fld" id="pn" value="${esc(c.name)}">`}<div class="pa">${I('pin', 14)}<span id="pa">${esc(c.addr)}</span></div>
  ${!t ? `<label class="lb" for="pt2" style="margin-top:0">Time</label><input class="fld" type="time" id="pt2" value="16:00" style="margin-bottom:14px">` : ''}`
     : `<p class="plc">Tap the map to drop a pin.</p>`
 }
 ${n > 1 ? `<div class="two" style="margin:0 0 12px"><button class="btn o s" data-nav="-1">‹ Previous</button><button class="btn o s" data-nav="1">Next ›</button></div>` : ''}
 <button class="btn" id="psuse" ${c ? '' : 'disabled'}>${t ? 'Use this place' : 'Add to Day ' + (cur + 1)}</button><button class="lnk" id="psback">${PS.tab === 'search' && n > 1 ? 'Back to results' : 'Back'}</button></div>`;
}
function mountConfirm() {
  killMap('cm');
  const m = getMap('cm');
  if (!m) return;
  m.map.invalidateSize();
  const mk = (x, i) =>
    L.marker([x.lat, x.lng], {
      icon: L.divIcon({
        className: '',
        html: `<div class="lc${i === PS.i ? ' on' : ''}"></div>`,
        iconSize: i === PS.i ? [30, 30] : [20, 20],
        iconAnchor: i === PS.i ? [15, 15] : [10, 10],
      }),
      zIndexOffset: i === PS.i ? 1000 : 0,
      draggable: PS.tab !== 'search' && i === PS.i,
      keyboard: false,
    });
  PS.res.forEach((x, i) => {
    const k = mk(x, i).addTo(m.layer);
    k.on('click', () => {
      if (i !== PS.i) {
        PS.i = i;
        renderPS();
      }
    });
    k.on('dragend', () => {
      const p = k.getLatLng();
      x.lat = p.lat;
      x.lng = p.lng;
      x.addr = 'Looking up address…';
      const el = $('#pa');
      if (el) el.textContent = x.addr;
      revGeo(p.lat, p.lng).then((a) => {
        x.addr = a;
        const e2 = $('#pa');
        if (e2) e2.textContent = a;
      });
    });
  });
  if (PS.tab === 'pin')
    m.map.on('click', (ev) => {
      const c = {
        name: 'Dropped pin',
        lat: ev.latlng.lat,
        lng: ev.latlng.lng,
        addr: 'Looking up address…',
        area: '',
        cat: 'pin',
        dist: distDay(ev.latlng.lat, ev.latlng.lng),
      };
      PS.res = [c];
      PS.i = 0;
      PS.keep = { c: m.map.getCenter(), z: m.map.getZoom() };
      renderPS();
      revGeo(c.lat, c.lng).then((a) => {
        c.addr = a;
        const el = $('#pa');
        if (el) el.textContent = a;
      });
    });
  if (PS.keep) {
    m.map.setView(PS.keep.c, PS.keep.z);
    PS.keep = null;
  } else if (PS.res.length)
    m.map.fitBounds(
      PS.res.map((x) => [x.lat, x.lng]),
      { padding: [40, 40], maxZoom: 16 },
    );
  else m.map.setView(curSeg().center || [20, 0], curSeg().center ? 13 : 2);
}
function usePlace() {
  const c = PS.res[PS.i];
  if (!c) return;
  let s;
  if (PS.target) {
    s = findStop(PS.target);
    s.lat = c.lat;
    s.lng = c.lng;
    s.addr = c.addr;
  } else {
    s = {
      id: uid(),
      time: ($('#pt2') ? $('#pt2').value : '') || '16:00',
      title: ($('#pn') ? $('#pn').value.trim() : '') || c.name,
      note: c.area || c.cat,
      kind: 'custom',
      lat: c.lat,
      lng: c.lng,
      addr: c.addr,
    };
    trip.days[cur].push(s);
  }
  trip.days[cur].sort(byTime);
  sel = s.id;
  store.save();
  closePS();
  toast(PS.target ? 'Location saved' : 'Added to Day ' + (cur + 1));
}
$('#psbody').addEventListener('click', (e) => {
  const g = (x) => e.target.closest(x);
  if (g('[data-pt]')) {
    PS.tab = g('[data-pt]').dataset.pt;
    PS.msg = '';
    PS.res = [];
    PS.i = 0;
    PS.view = PS.tab === 'pin' ? 'confirm' : 'list';
    renderPS();
  } else if (g('[data-ri]')) {
    PS.i = +g('[data-ri]').dataset.ri;
    PS.view = 'confirm';
    renderPS();
  } else if (g('[data-nav]')) {
    const n = PS.res.length;
    PS.i = (PS.i + +g('[data-nav]').dataset.nav + n) % n;
    renderPS();
  } else if (g('#psgo')) searchPS();
  else if (g('#psgoa')) addrPS();
  else if (g('#psuse')) usePlace();
  else if (g('#psback')) {
    if (PS.tab === 'search' && PS.res.length > 1) {
      PS.view = 'list';
      renderPS();
    } else closePS();
  } else if (g('#psnoloc')) {
    killMap('cm');
    $('#ps').classList.add('hid');
    const s = { id: uid(), time: '16:00', title: '', note: '', kind: 'custom' };
    trip.days[cur].push(s);
    isNew = true;
    openSheet(s.id);
  }
});
$('#psbody').addEventListener('keydown', (e) => {
  if (e.key !== 'Enter') return;
  if (e.target.id === 'psq') searchPS();
  else if (e.target.id === 'psa') addrPS();
});

$('#psb').innerHTML = I('back', 20);
$('#psb').onclick = () => {
  if (PS.view === 'confirm' && PS.tab === 'search' && PS.res.length > 1) {
    PS.view = 'list';
    renderPS();
  } else closePS();
};
