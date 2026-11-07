/* Itiner: Map and place services (Leaflet, Nominatim, Overpass), spelling-safe lookups, and building or editing a trip. */
/* generate */
const COORD = {
  'Senso-ji Temple': [35.7148, 139.7967],
  'Meiji Shrine': [35.6764, 139.6993],
  'Shinjuku Gyoen': [35.6852, 139.71],
  'Ueno Park': [35.7141, 139.7741],
  'Tsukiji Outer Market': [35.6655, 139.7707],
  'Ramen in Shinjuku': [35.6896, 139.7006],
  'Sushi counter in Ginza': [35.6717, 139.764],
  'Izakaya in Omoide Yokocho': [35.693, 139.6998],
  'Shibuya & Harajuku': [35.6595, 139.7005],
  Akihabara: [35.6984, 139.7731],
  'Shibuya Sky': [35.6585, 139.7022],
  'Golden Gai bars': [35.694, 139.7035],
  'Louvre Museum': [48.8606, 2.3376],
  'Musée d’Orsay': [48.86, 2.3266],
  'Luxembourg Gardens': [48.8462, 2.3372],
  'Canal Saint-Martin': [48.872, 2.366],
  'Boulangerie in Le Marais': [48.8575, 2.3622],
  'Bistro near Saint-Germain': [48.854, 2.3338],
  'Marché des Enfants Rouges': [48.8628, 2.3631],
  'Le Marais boutiques': [48.8575, 2.3622],
  'Puces de Saint-Ouen': [48.9016, 2.3449],
  'Seine evening walk': [48.857, 2.3413],
  'Jazz cellar, Latin Quarter': [48.8503, 2.347],
  'Belém Tower & Jerónimos': [38.6916, -9.216],
  'Alfama walking tour': [38.7139, -9.1306],
  'Miradouro da Senhora do Monte': [38.7192, -9.1324],
  'Day trip to Sintra': [38.7979, -9.3873],
  'Pastéis de Belém': [38.6975, -9.2032],
  'Time Out Market': [38.7068, -9.146],
  'Tasca in Bairro Alto': [38.7131, -9.1458],
  'LX Factory': [38.7035, -9.1788],
  'Rua Augusta': [38.7107, -9.1383],
  'Fado dinner in Alfama': [38.712, -9.129],
  'Pink Street bars': [38.7064, -9.145],
};
const _bd = buildDay;
buildDay = function (t, a) {
  const X = EXTRA[t.dest.toLowerCase()];
  if (X) return geoDay(t, X, a);
  return _bd(t, a).map((s) => {
    const c = COORD[s.title];
    if (c) {
      s.lat = c[0];
      s.lng = c[1];
    }
    return s;
  });
};
function geoDay(t, X, avoid) {
  const used = new Set(avoid),
    sel = t.interests.length ? t.interests : ['Culture', 'Food'],
    out = [];
  const order = t.pace >= 5 ? [0, 1, 2, 3, 4] : t.pace === 4 ? [0, 1, 2, 3] : [0, 1, 3];
  let prev = null;
  order.forEach((i) => {
    const [time, type] = SLOTS[i];
    let k;
    if (type === 'food') k = 'food';
    else if (type === 'night') k = sel.includes('Nightlife') ? 'night' : 'food';
    else {
      const o = sel.map((s) => KMAP[s]).filter((x) => x !== 'food' && x !== 'night');
      k = rnd(o.length ? o : ['culture']);
    }
    let l = (X[k] || []).filter((p) => !used.has(p[0]));
    if (!l.length) l = X[k] || X.culture;
    l = l.slice(0, 16);
    const ll = (p) => ({ lat: COORD[p[0]][0], lng: COORD[p[0]][1] });
    if (prev)
      l = l
        .slice()
        .sort((a, b) => hav(prev, ll(a)) - hav(prev, ll(b)))
        .slice(0, 3);
    const p = rnd(l),
      c = COORD[p[0]];
    used.add(p[0]);
    prev = { lat: c[0], lng: c[1] };
    out.push({ id: uid(), time, title: p[0], note: p[1], kind: k, lat: c[0], lng: c[1] });
  });
  return out;
}
const OPS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];
async function overpass(q) {
  const one = (u) =>
    fetch(u, { method: 'POST', body: 'data=' + encodeURIComponent(q) }).then((r) => {
      if (!r.ok) throw new Error('overpass');
      return r.json();
    });
  return Promise.any(OPS.map(one));
}
async function loadPool0(sg) {
  const [la, lo] = sg.center,
    A = `(around:8000,${la},${lo})`,
    K = '[~"^(wikidata|website)$"~"."]';
  const Qs = [
    `nwr["tourism"~"^(museum|gallery|attraction)$"]["name"]${K}${A};`,
    `nwr["historic"]["name"]["wikidata"]${A};`,
    `nwr["leisure"~"^(park|garden)$"]["name"]["wikidata"]${A};nwr["tourism"="viewpoint"]["name"]${A};`,
    `nwr["amenity"~"^(restaurant|cafe)$"]["name"]["website"]${A};`,
    `nwr["amenity"="marketplace"]["name"]${A};`,
    `nwr["shop"~"^(mall|department_store)$"]["name"]${A};`,
    `nwr["amenity"~"^(bar|pub|theatre|cinema)$"]["name"]["website"]${A};`,
  ];
  const els = (
    await overpass(
      `[out:json][timeout:25];${Qs.map((x) => `(${x})->.s;.s out center tags 25;`).join('')}`,
    )
  ).elements;
  const X = { culture: [], nature: [], food: [], shop: [], night: [] },
    seen = new Set();
  for (const e of els) {
    const t = e.tags || {},
      nm = t['name:' + LANG] || t.name,
      lat = e.lat ?? (e.center && e.center.lat),
      lng = e.lon ?? (e.center && e.center.lon);
    if (!nm || lat == null || seen.has(nm)) continue;
    let k = null,
      lab = '';
    if (
      t.tourism === 'museum' ||
      t.tourism === 'gallery' ||
      t.tourism === 'attraction' ||
      t.historic
    ) {
      k = 'culture';
      lab =
        t.tourism === 'museum'
          ? 'Museum'
          : t.tourism === 'gallery'
            ? 'Gallery'
            : t.historic
              ? 'Historic site'
              : 'Attraction';
    } else if (t.leisure || t.tourism === 'viewpoint') {
      k = 'nature';
      lab = t.leisure === 'garden' ? 'Garden' : t.tourism === 'viewpoint' ? 'Viewpoint' : 'Park';
    } else if (t.amenity === 'restaurant' || t.amenity === 'cafe' || t.amenity === 'marketplace') {
      k = 'food';
      lab =
        t.amenity === 'cafe'
          ? 'Café'
          : t.amenity === 'marketplace'
            ? 'Market'
            : 'Restaurant' +
              (t.cuisine
                ? ' · ' +
                  t.cuisine
                    .split(';')[0]
                    .replace(/_/g, ' ')
                    .replace(/^./, (c) => c.toUpperCase())
                : '');
    } else if (t.shop) {
      k = 'shop';
      lab = t.shop === 'mall' ? 'Shopping mall' : 'Department store';
    } else if (t.amenity) {
      k = 'night';
      lab = { bar: 'Bar', pub: 'Pub', theatre: 'Theatre', cinema: 'Cinema' }[t.amenity] || 'Venue';
    }
    if (!k) continue;
    seen.add(nm);
    COORD[nm] = [lat, lng];
    X[k].push([nm, lab + (t['addr:street'] ? ' · ' + t['addr:street'] : ''), t.wikidata ? 1 : 0]);
  }
  Object.values(X).forEach((a) => a.sort((a, b) => b[2] - a[2]));
  const all = [...X.culture, ...X.food, ...X.nature, ...X.shop, ...X.night];
  if (all.length < 4) return false;
  ['culture', 'nature', 'food', 'shop', 'night'].forEach((k) => {
    if (!X[k].length) X[k] = all.slice(0, 10);
  });
  EXTRA[sg.dest.toLowerCase()] = X;
  return true;
}

const hav = (a, b) => {
  const r = (x) => (x * Math.PI) / 180,
    dl = r(b.lat - a.lat),
    dg = r(b.lng - a.lng),
    h = Math.sin(dl / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dg / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
};
const MAPS = {};
function getMap(id) {
  if (!window.L) return null;
  let m = MAPS[id];
  if (m) return m;
  const el = document.getElementById(id);
  if (!el) return null;
  const map = L.map(el, { zoomControl: false, attributionControl: false }).setView([20, 0], 2);
  L.control.attribution({ prefix: false }).addTo(map);
  L.control.zoom({ position: 'bottomleft' }).addTo(map);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '© OpenStreetMap contributors',
  }).addTo(map);
  m = MAPS[id] = { map, layer: L.layerGroup().addTo(map) };
  return m;
}
function killMap(id) {
  if (MAPS[id]) {
    MAPS[id].map.remove();
    delete MAPS[id];
  }
}
const pinIcon = (n, on, col, drop) =>
  L.divIcon({
    className: '',
    html: `<div class="lp${on ? ' on' : ''}${drop ? ' drop' : ''}" style="background:${on ? '#0b3d2b' : col}">${n}</div>`,
    iconSize: on ? [34, 34] : [28, 28],
    iconAnchor: on ? [17, 17] : [14, 14],
  });
async function geocode(q, bb, bounded = true) {
  const p = new URLSearchParams({
    format: 'jsonv2',
    q,
    limit: '8',
    addressdetails: '1',
    'accept-language': LANG,
  });
  if (bb) {
    p.set('viewbox', `${bb[2]},${bb[1]},${bb[3]},${bb[0]}`);
    if (bounded) p.set('bounded', '1');
  }
  const r = await fetch('https://nominatim.openstreetmap.org/search?' + p);
  if (!r.ok) throw new Error('geocode');
  return r.json();
}
async function revGeo(lat, lng) {
  try {
    const r = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=${LANG}`,
    );
    const j = await r.json();
    return j.display_name ? j.display_name.split(',').slice(0, 4).join(',').trim() : 'Dropped pin';
  } catch (e) {
    return 'Dropped pin';
  }
}
function drawGen(latest) {
  const m = getMap('gm');
  if (!m) return;
  m.layer.clearLayers();
  const all = [];
  trip.days.forEach((d, di) => {
    const pts = d.filter((s) => s.lat != null),
      col = DC[di % 3];
    if (pts.length > 1)
      L.polyline(
        pts.map((s) => [s.lat, s.lng]),
        { color: col, weight: 5, opacity: 0.9, className: di === latest ? 'rfade' : '' },
      ).addTo(m.layer);
    pts.forEach((s, i) => {
      L.marker([s.lat, s.lng], { icon: pinIcon(i + 1, false, col, di === latest) }).addTo(m.layer);
      all.push([s.lat, s.lng]);
    });
  });
  if (all.length) m.map.fitBounds(all, { padding: [30, 30], maxZoom: 14 });
  else if (curSeg().center) m.map.setView(curSeg().center, 12);
}
let EDITING = null,
  dropArm = false;
const cget = (k) => {
  try {
    const o = JSON.parse(localStorage.getItem('itiner:' + k));
    return o && Date.now() - o.t < 2592e6 ? o.v : null;
  } catch (e) {
    return null;
  }
};
const cset = (k, v) => {
  try {
    localStorage.setItem('itiner:' + k, JSON.stringify({ t: Date.now(), v }));
  } catch (e) {}
};
async function resolveSeg(g) {
  const k = 'g:' + g.dest.toLowerCase(),
    c = cget(k);
  if (c) {
    g.center = c.center;
    g.bbox = c.bbox;
    return true;
  }
  try {
    const r = await geocode(g.dest);
    if (!r.length) return false;
    const b = r.find((x) => x.class === 'boundary' || x.class === 'place') || r[0];
    g.center = [+b.lat, +b.lon];
    g.bbox = b.boundingbox.map(Number);
    cset(k, { center: g.center, bbox: g.bbox });
    return true;
  } catch (e) {
    return null;
  }
}
async function loadPool(sg) {
  const k = 'p:' + LANG + ':' + sg.dest.toLowerCase(),
    c = cget(k);
  if (c) {
    Object.assign(COORD, c.co);
    EXTRA[sg.dest.toLowerCase()] = c.X;
    return true;
  }
  const ok = await loadPool0(sg);
  if (ok) {
    const X = EXTRA[sg.dest.toLowerCase()],
      co = {};
    Object.values(X)
      .flat()
      .forEach((p) => {
        co[p[0]] = COORD[p[0]];
      });
    cset(k, { X, co });
  }
  return ok;
}
$('#go').onclick = () => runBuild();
async function runBuild() {
  const st = STAYS.map((x) => ({ ...x, dest: x.dest.trim() }));
  if (st.some((x) => !x.dest)) {
    toast('Enter a destination for each place');
    return;
  }
  if (st.some((x) => !x.from || !x.to || x.to < x.from)) {
    toast('Check your dates: Until must not be before From');
    return;
  }
  const tot = st.reduce((a, x) => a + nDays(x), 0);
  if (tot > MAXD) {
    toast(`Trips are limited to ${MAXD} days`);
    return;
  }
  const sorted = [...st].sort((a, b) => (a.from < b.from ? -1 : 1));
  for (let i = 1; i < sorted.length; i++)
    if (sorted[i].from <= sorted[i - 1].to) {
      toast('Your places have overlapping dates');
      return;
    }
  const rerr = await resolveStays(st);
  if (rerr) {
    toast(rerr);
    return;
  }
  const old = EDITING && trip && trip.segs ? trip : null,
    prevTrip = trip,
    segs = [],
    dates = [],
    dayPlace = [],
    keep = [];
  sorted.forEach((x, si) => {
    const o =
      old && x.id
        ? old.segs.find((g) => g.id === x.id && g.dest.toLowerCase() === x.dest.toLowerCase())
        : null;
    const seg = o || {
      id: uid(),
      dest: x.dest,
      title: NAMES[key(x.dest)] || x.dest.replace(/\b\w/g, (c) => c.toUpperCase()),
      center: x.place ? x.place.center : null,
      bbox: x.place ? x.place.bbox : null,
    };
    segs.push(seg);
    keep.push(o ? old.days.filter((_, k) => old.dayPlace[k] === old.segs.indexOf(o)) : null);
    for (let k = 0; k < nDays(x); k++) {
      dates.push(addDays(x.from, k));
      dayPlace.push(si);
    }
  });
  const N = dates.length,
    first = segs.map((_, i) => dayPlace.indexOf(i));
  if (old) {
    const used = keep.reduce((a, k, i) => a + (k ? Math.min(k.length, nDays(sorted[i])) : 0), 0),
      drop = old.days.length - used;
    if (drop > 0 && !dropArm) {
      dropArm = true;
      toast(
        `This removes ${drop} day${drop > 1 ? 's' : ''} of planned stops. Tap Save changes again to confirm.`,
      );
      return;
    }
  }
  dropArm = false;
  const title = segs.map((x) => x.title.split(',')[0]).join(' → ');
  trip = {
    ...(old || {}),
    dest: segs[0].dest,
    title,
    start: dates[0],
    pace,
    interests: [...ints],
    days: [],
    segs,
    dates,
    dayPlace,
  };
  undo = null;
  sel = null;
  cur = 0;
  NB = null;
  const need = segs.filter((g, i) => !keep[i] || keep[i].length < nDays(sorted[i])),
    fresh = need.length > 0;
  let real = true;
  let setStep = () => {},
    pills = () => {};
  if (fresh) {
    $('#gt').textContent = 'Building your trip to ' + title;
    const steps = [
      'Reading your preferences',
      'Finding places',
      'Building your days',
      'Linking the route',
    ];
    $('#gs').innerHTML = steps.map((x) => `<li><span class="ic"></span>${x}</li>`).join('');
    setStep = (i, p, txt) => {
      [...$('#gs').children].forEach((li, j) => {
        li.className = j < i ? 'done' : j === i ? 'on' : '';
        li.firstChild.textContent = j < i ? '✓' : '';
      });
      $('#gn').textContent = p + '%';
      $('#gst').textContent = txt;
    };
    pills = (k) => {
      $('#gd').innerHTML =
        N <= 10
          ? Array.from(
              { length: N },
              (_, d) =>
                `<span class="gp ${d < k ? 'done' : d === k ? 'now' : ''}">Day ${d + 1}</span>`,
            ).join('')
          : `<span class="gp now">Day ${Math.min(k + 1, N)} of ${N}</span>`;
    };
    show('gen');
    pills(0);
    setStep(0, 5, 'Reading your preferences…');
    await sleep(300);
    setStep(1, 20, 'Finding places…');
  }
  const bad = [];
  await Promise.all(
    need.map(async (g) => {
      if (!g.center) {
        const r = await resolveSeg(g);
        if (r === false) {
          bad.push(g.dest);
          return;
        }
        if (r === null) {
          real = false;
          return;
        }
      }
      if (g.center && key(g.dest) === 'def' && !EXTRA[g.dest.toLowerCase()]) {
        try {
          if (!(await loadPool(g))) real = false;
        } catch (e) {
          real = false;
        }
      }
    }),
  );
  if (bad.length) {
    trip = prevTrip;
    toast(`We could not find “${bad[0]}”. Check the spelling.`);
    show('plan');
    return;
  }
  let reused = 0;
  keep.forEach((k, i) => {
    if (k) reused += Math.min(k.length, nDays(sorted[i]));
  });
  const toGen = N - reused,
    chunk = Math.max(1, Math.ceil(toGen / 8));
  let gc = 0;
  if (fresh) setStep(2, 35, 'Building your days…');
  const cm = getMap('gm');
  if (fresh && cm && segs[0].center) cm.map.setView(segs[0].center, 11);
  for (let d = 0; d < N; d++) {
    const si = dayPlace[d],
      k = d - first[si],
      re = keep[si] && keep[si][k];
    if (re) trip.days.push(re);
    else {
      const stops = buildDay(dayTrip(d), others(trip, -1));
      if (!keep[si] && k === 0 && si > 0) {
        const sg = segs[si];
        stops.unshift({
          id: uid(),
          time: '08:00',
          title: 'Travel to ' + sg.title.split(',')[0],
          note: 'Travel day. Add your flight, train or drive.',
          kind: 'custom',
          lat: sg.center ? sg.center[0] : undefined,
          lng: sg.center ? sg.center[1] : undefined,
        });
      }
      trip.days.push(stops);
      gc++;
      if (fresh && gc % chunk === 0) {
        pills(trip.days.length);
        setStep(
          2,
          Math.round(35 + (60 * gc) / toGen),
          'Building day' + (gc > 1 ? 's' : '') + ' ' + (gc === 1 ? '1' : `1 to ${gc}`) + '…',
        );
        drawGen(trip.days.length - 1);
        await sleep(toGen > 10 ? 200 : 350);
      }
    }
  }
  if (fresh) {
    setStep(3, 97, 'Linking the route…');
    await sleep(250);
    [...$('#gs').children].forEach((li) => {
      li.className = 'done';
      li.firstChild.textContent = '✓';
    });
    $('#gn').textContent = '100%';
    $('#gst').textContent = 'Your trip is ready';
    await sleep(300);
  }
  store.save();
  mineCard();
  renderTrip(true);
  show('trip');
  const wasEdit = !!old;
  EDITING = null;
  if (!real) toast('Some places could not be loaded. Use Find on map for those stops.');
  else if (wasEdit) toast('Trip updated');
}
$('#edittrip').onclick = () => {
  EDITING = trip.id || 'x';
  dropArm = false;
  STAYS = trip.segs.map((g, i) => {
    const ix = trip.dayPlace.map((p, k) => (p === i ? k : -1)).filter((k) => k >= 0);
    return { id: g.id, dest: g.dest, from: trip.dates[ix[0]], to: trip.dates[ix[ix.length - 1]] };
  });
  $('#pt').textContent = 'Edit your trip';
  $('#go').textContent = 'Save changes';
  renderStays();
  paceTiles();
  show('plan');
};
