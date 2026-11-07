/* Itiner: Destination suggestions as you type, spelling correction, pick on map, and the home search box. */
/* place suggestions */
const US = Object.fromEntries(
  'AL Alabama,AK Alaska,AZ Arizona,AR Arkansas,CA California,CO Colorado,CT Connecticut,DE Delaware,DC District of Columbia,FL Florida,GA Georgia,HI Hawaii,ID Idaho,IL Illinois,IN Indiana,IA Iowa,KS Kansas,KY Kentucky,LA Louisiana,ME Maine,MD Maryland,MA Massachusetts,MI Michigan,MN Minnesota,MS Mississippi,MO Missouri,MT Montana,NE Nebraska,NV Nevada,NH New Hampshire,NJ New Jersey,NM New Mexico,NY New York,NC North Carolina,ND North Dakota,OH Ohio,OK Oklahoma,OR Oregon,PA Pennsylvania,RI Rhode Island,SC South Carolina,SD South Dakota,TN Tennessee,TX Texas,UT Utah,VT Vermont,VA Virginia,WA Washington,WV West Virginia,WI Wisconsin,WY Wyoming'
    .split(',')
    .map((x) => [x.slice(0, 2), x.slice(3)]),
);
function normQuery(q) {
  q = q.trim();
  const p = q.split(',').map((x) => x.trim());
  if (p.length > 1)
    return p
      .map((x, k) =>
        k > 0 && /^[A-Za-z]{2}$/.test(x) && US[x.toUpperCase()] ? US[x.toUpperCase()] : x,
      )
      .join(', ');
  const m = q.match(/^(.+?)\s+([A-Za-z]{2})$/);
  return m && US[m[2].toUpperCase()] ? m[1] + ', ' + US[m[2].toUpperCase()] : q;
}
const TYPEL = {
  city: 'City',
  locality: 'Town',
  district: 'District',
  county: 'County',
  state: 'State or region',
  country: 'Country',
  town: 'Town',
  village: 'Village',
};
const pkText = (p) =>
  '✓ ' +
  p.label +
  (p.type === 'state' || p.type === 'country'
    ? '. This is a whole region, so a city gives better places.'
    : '');
function mkItem(name, type, state, country, lat, lon, bb) {
  if (!name || lat == null) return null;
  const parts =
      type === 'state' ? [name, country] : type === 'country' ? [name] : [name, state, country],
    label = parts.filter((x, k) => x && parts.indexOf(x) === k).join(', ');
  return {
    label,
    name,
    type,
    center: [lat, lon],
    bbox: bb || [lat - 0.15, lat + 0.15, lon - 0.2, lon + 0.2],
    sub:
      (TYPEL[type] || 'Place') +
      (type === 'country'
        ? ''
        : ' · ' + [type === 'state' ? null : state, country].filter(Boolean).join(', ')),
  };
}
const fromPhoton = (f) => {
  const p = f.properties || {},
    [lon, lat] = f.geometry.coordinates;
  return mkItem(
    p.name,
    p.type,
    p.state,
    p.country,
    lat,
    lon,
    p.extent ? [p.extent[3], p.extent[1], p.extent[0], p.extent[2]] : null,
  );
};
const fromNom = (x) => {
  const a = x.address || {},
    t = x.addresstype || x.type;
  const type = ['city', 'town', 'village', 'state', 'country', 'county', 'municipality'].includes(t)
    ? t === 'municipality'
      ? 'city'
      : t
    : 'locality';
  return mkItem(
    x.name || x.display_name.split(',')[0],
    type,
    a.state,
    a.country,
    +x.lat,
    +x.lon,
    x.boundingbox ? x.boundingbox.map(Number) : null,
  );
};
const DICT =
  'New York,Los Angeles,Chicago,Houston,Phoenix,Philadelphia,San Antonio,San Diego,Dallas,San Jose,Austin,Jacksonville,Fort Worth,Columbus,Charlotte,San Francisco,Indianapolis,Seattle,Denver,Washington,Boston,El Paso,Nashville,Detroit,Oklahoma City,Portland,Las Vegas,Memphis,Louisville,Baltimore,Milwaukee,Albuquerque,Tucson,Fresno,Sacramento,Kansas City,Atlanta,Miami,Orlando,Tampa,Savannah,Charleston,New Orleans,Honolulu,Anchorage,Salt Lake City,Minneapolis,Pittsburgh,Cincinnati,Cleveland,Raleigh,Richmond,Santa Fe,Asheville,Key West,Myrtle Beach,San Juan,Aspen,Sedona,Boise,Napa,London,Paris,Rome,Madrid,Barcelona,Lisbon,Porto,Berlin,Munich,Vienna,Prague,Budapest,Amsterdam,Brussels,Zurich,Geneva,Athens,Istanbul,Dublin,Edinburgh,Copenhagen,Stockholm,Oslo,Helsinki,Reykjavik,Warsaw,Krakow,Venice,Florence,Milan,Naples,Seville,Valencia,Nice,Lyon,Marseille,Tokyo,Kyoto,Osaka,Seoul,Beijing,Shanghai,Hong Kong,Singapore,Bangkok,Hanoi,Ho Chi Minh City,Bali,Jakarta,Kuala Lumpur,Manila,Mumbai,Delhi,Jaipur,Dubai,Abu Dhabi,Doha,Cairo,Marrakech,Cape Town,Johannesburg,Nairobi,Sydney,Melbourne,Auckland,Toronto,Vancouver,Montreal,Quebec City,Mexico City,Cancun,Havana,Bogota,Lima,Cusco,Santiago,Buenos Aires,Rio de Janeiro,Sao Paulo,Tel Aviv,Jerusalem,Moscow,Tbilisi,Taipei,Kathmandu,Colombo,Dubrovnik,Santorini,Mykonos'.split(
    ',',
  );
function dl(a, b) {
  const m = a.length,
    n = b.length,
    d = Array.from({ length: m + 1 }, (_, i) => {
      const r = Array(n + 1).fill(0);
      r[0] = i;
      return r;
    });
  for (let j = 0; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++) {
      const c = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  return d[m][n];
}
function spellFix(p0) {
  const q = p0.toLowerCase().trim();
  if (q.length < 4) return null;
  let best = null,
    bd = 9;
  for (const n of DICT) {
    const nl = n.toLowerCase();
    if (nl.startsWith(q)) return null;
    const lim = q.length <= 5 ? 1 : 2,
      d = Math.min(dl(q, nl), dl(q, nl.slice(0, q.length)));
    if (d <= lim && d < bd) {
      bd = d;
      best = n;
    }
  }
  return best;
}
async function photonQ(q) {
  try {
    const r = await fetch(
      'https://photon.komoot.io/api/?' +
        new URLSearchParams([
          ['q', q],
          ['limit', '7'],
          ['lang', 'en'],
          ['layer', 'city'],
          ['layer', 'locality'],
          ['layer', 'state'],
          ['layer', 'country'],
        ]),
    );
    if (!r.ok) throw new Error('p');
    return (await r.json()).features.map(fromPhoton);
  } catch (e) {
    try {
      return (await geocode(q)).map(fromNom);
    } catch (e2) {
      return [];
    }
  }
}
async function suggest(q) {
  q = normQuery(q);
  if (q.length < 2) return [];
  const parts = q.split(','),
    fix = spellFix(parts[0]),
    fq = fix ? [fix, ...parts.slice(1).map((x) => x.trim())].join(', ') : null;
  const [a, b] = await Promise.all([fq ? photonQ(fq) : Promise.resolve([]), photonQ(q)]);
  if (a.length)
    a.forEach((x) => {
      if (x) x.fixed = true;
    });
  const seen = new Set(),
    all = fix && a.length ? [...a.slice(0, 5), ...b.slice(0, 2)] : [...a, ...b],
    out = all.filter((x) => x && !seen.has(x.label) && seen.add(x.label));
  if (fix && a.length) out.fix = fix;
  return out;
}
const isAmbiguous = (it) => {
  const a = it[0],
    b = it[1];
  return !!(a && b && a.name.toLowerCase() === b.name.toLowerCase() && a.type !== b.type);
};
let _sg,
  _sgn = 0,
  SUG = {},
  SUGI = -1;
function hideSug(i) {
  const l = $('#sg' + i),
    inp = $('#sd' + i);
  if (l) l.classList.add('hid');
  if (inp) inp.setAttribute('aria-expanded', 'false');
  SUGI = -1;
}
function showSug(i, items, v) {
  SUG[i] = items;
  SUGI = -1;
  const l = $('#sg' + i);
  if (!l) return;
  const w = (v || '').trim().split(/[ ,]/)[0].toLowerCase();
  let h = '';
  if (!items.length)
    h = '<li class="sugn">No matches. Check the spelling, or use Pick on map.</li>';
  else {
    if (items.fix) h += `<li class="sugn">Did you mean ${esc(items.fix)}? Showing it first.</li>`;
    else if (w && !items[0].name.toLowerCase().startsWith(w.slice(0, 3)))
      h += `<li class="sugn">Closest matches for “${esc(v.trim())}”</li>`;
    h += items
      .map(
        (it, k) =>
          `<li role="option" id="sg${i}o${k}" data-s="${k}"><b>${esc(it.name)}</b><small>${esc(it.sub)}</small></li>`,
      )
      .join('');
  }
  l.innerHTML = h;
  l.classList.remove('hid');
  $('#sd' + i).setAttribute('aria-expanded', 'true');
}
function queueSuggest(i) {
  clearTimeout(_sg);
  _sg = setTimeout(async () => {
    const v = STAYS[i] && STAYS[i].dest;
    if (!v || v.trim().length < 2) {
      hideSug(i);
      return;
    }
    const my = ++_sgn,
      items = await suggest(v);
    if (my !== _sgn || !STAYS[i] || STAYS[i].dest !== v) return;
    showSug(i, items, v);
  }, 350);
}
function choosePlace(i, it) {
  STAYS[i].dest = it.label;
  STAYS[i].place = it;
  dropArm = false;
  const inp = $('#sd' + i);
  if (inp) inp.value = it.label;
  $('#pk' + i).textContent = pkText(it);
  hideSug(i);
}
$('#s-plan').addEventListener('click', (e) => {
  const li = e.target.closest('[data-s]');
  if (li) {
    const i = +li.closest('.stay').dataset.si;
    choosePlace(i, SUG[i][+li.dataset.s]);
    return;
  }
  const pm = e.target.closest('[data-pickmap]');
  if (pm) openMP(+pm.dataset.pickmap);
});
document.addEventListener('click', (e) => {
  if (!e.target.closest('.cbx')) STAYS.forEach((_, i) => hideSug(i));
});
$('#s-plan').addEventListener('keydown', (e) => {
  const inp = e.target;
  if (inp.dataset.f !== 'dest') return;
  const i = +inp.closest('.stay').dataset.si,
    l = $('#sg' + i),
    opts = l ? [...l.querySelectorAll('[role=option]')] : [];
  if (e.key === 'Escape') {
    hideSug(i);
    return;
  }
  if (!opts.length || l.classList.contains('hid')) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    SUGI = (SUGI + (e.key === 'ArrowDown' ? 1 : -1) + opts.length) % opts.length;
    opts.forEach((o, k) => o.classList.toggle('on', k === SUGI));
    inp.setAttribute('aria-activedescendant', opts[SUGI].id);
  } else if (e.key === 'Enter' && SUGI >= 0) {
    e.preventDefault();
    choosePlace(i, SUG[i][+opts[SUGI].dataset.s]);
  }
});
async function resolveStays(st) {
  for (let k = 0; k < st.length; k++) {
    const x = st[k];
    if (x.place) continue;
    if (
      EDITING &&
      trip &&
      trip.segs &&
      x.id &&
      trip.segs.find((g) => g.id === x.id && g.dest.toLowerCase() === x.dest.toLowerCase())
    )
      continue;
    const items = await suggest(x.dest);
    if (!items.length)
      return `We could not find “${x.dest}”. Check the spelling, or use Pick on map.`;
    const a = items[0],
      b = items[1];
    if (isAmbiguous(items)) {
      const inp = $('#sd' + k);
      if (inp) inp.focus();
      showSug(k, items, x.dest);
      return `“${x.dest}” could mean more than one place. Pick one from the list.`;
    }
    x.place = a;
    x.dest = a.label;
    STAYS[k].place = a;
    STAYS[k].dest = a.label;
    const inp = $('#sd' + k);
    if (inp) inp.value = a.label;
    const pk = $('#pk' + k);
    if (pk) pk.textContent = pkText(a);
  }
  return null;
}
/* pick on the map */
let MPI = -1,
  MPSEL = null,
  MPK = null;
async function revCity(lat, lng) {
  const r = await fetch(
    `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=10&addressdetails=1&accept-language=${LANG}`,
  );
  const j = await r.json(),
    a = j.address || {};
  const name = a.city || a.town || a.village || a.municipality || a.county || j.name;
  if (!name) return null;
  return mkItem(
    name,
    'city',
    a.state,
    a.country,
    +j.lat || lat,
    +j.lon || lng,
    j.boundingbox ? j.boundingbox.map(Number) : null,
  );
}
function openMP(i) {
  MPI = i;
  MPSEL = null;
  $('#mpl').textContent = 'No place chosen yet';
  $('#mpuse').disabled = true;
  $('#mp').classList.remove('hid');
  killMap('pm');
  const m = getMap('pm');
  if (!m) {
    $('#mpl').textContent = 'The map could not load. Check your connection.';
    return;
  }
  m.map.invalidateSize();
  const c = (STAYS[i].place && STAYS[i].place.center) || null;
  m.map.setView(c || [30, -20], c ? 8 : 2);
  MPK = null;
  m.map.on('click', async (ev) => {
    const { lat, lng } = ev.latlng;
    if (MPK) m.layer.removeLayer(MPK);
    MPK = L.marker([lat, lng], { keyboard: false }).addTo(m.layer);
    $('#mpl').textContent = 'Looking up that spot…';
    $('#mpuse').disabled = true;
    try {
      const it = await revCity(lat, lng);
      if (!it) {
        $('#mpl').textContent = 'No city found there. Tap closer to a town.';
        return;
      }
      MPSEL = it;
      $('#mpl').textContent = it.label;
      $('#mpuse').disabled = false;
    } catch (e) {
      $('#mpl').textContent = 'Could not look that up. Try again.';
    }
  });
}
$('#mpb').innerHTML = I('back', 20);
$('#mpb').onclick = () => {
  killMap('pm');
  $('#mp').classList.add('hid');
};
$('#mpuse').onclick = () => {
  if (!MPSEL || MPI < 0) return;
  choosePlace(MPI, MPSEL);
  killMap('pm');
  $('#mp').classList.add('hid');
};

/* home search box: suggestions as you type */
let _hq,
  _hn = 0,
  HSUG = [],
  HI = -1;
const hideH = () => {
  $('#sgh').classList.add('hid');
  $('#q').setAttribute('aria-expanded', 'false');
  HI = -1;
};
function showH(items, v) {
  HSUG = items;
  HI = -1;
  const w = v.trim().split(/[ ,]/)[0].toLowerCase();
  let h = '';
  if (!items.length)
    h = '<li class="sugn">No matches. Check the spelling, then press Enter to try again.</li>';
  else {
    if (items.fix) h += `<li class="sugn">Did you mean ${esc(items.fix)}? Showing it first.</li>`;
    else if (w && !items[0].name.toLowerCase().startsWith(w.slice(0, 3)))
      h += `<li class="sugn">Closest matches for “${esc(v.trim())}”</li>`;
    h += items
      .map(
        (it, k) =>
          `<li role="option" id="sgho${k}" data-h="${k}"><b>${esc(it.name)}</b><small>${esc(it.sub)}</small></li>`,
      )
      .join('');
  }
  $('#sgh').innerHTML = h;
  $('#sgh').classList.remove('hid');
  $('#q').setAttribute('aria-expanded', 'true');
}
const goPlace = (it) => {
  hideH();
  $('#q').value = '';
  openPlan('', it);
};
$('#q').addEventListener('input', () => {
  clearTimeout(_hq);
  const v = $('#q').value;
  _hq = setTimeout(async () => {
    if (v.trim().length < 2) {
      hideH();
      return;
    }
    const my = ++_hn,
      items = await suggest(v);
    if (my !== _hn || $('#q').value !== v) return;
    showH(items, v);
  }, 350);
});
$('#sgh').addEventListener('click', (e) => {
  const li = e.target.closest('[data-h]');
  if (li) goPlace(HSUG[+li.dataset.h]);
});
$('#q').addEventListener('keydown', async (e) => {
  const opts = [...$('#sgh').querySelectorAll('[role=option]')];
  if (e.key === 'Escape') {
    hideH();
    return;
  }
  if (
    (e.key === 'ArrowDown' || e.key === 'ArrowUp') &&
    opts.length &&
    !$('#sgh').classList.contains('hid')
  ) {
    e.preventDefault();
    HI = (HI + (e.key === 'ArrowDown' ? 1 : -1) + opts.length) % opts.length;
    opts.forEach((o, k) => o.classList.toggle('on', k === HI));
    $('#q').setAttribute('aria-activedescendant', opts[HI].id);
    return;
  }
  if (e.key !== 'Enter') return;
  e.preventDefault();
  if (HI >= 0) {
    goPlace(HSUG[+opts[HI].dataset.h]);
    return;
  }
  const v = $('#q').value.trim();
  if (!v) {
    toast('Type a destination');
    return;
  }
  clearTimeout(_hq);
  const my = ++_hn,
    items = await suggest(v);
  if (my !== _hn) return;
  if (!items.length) {
    showH(items, v);
    toast(`We could not find “${v}”. Check the spelling.`);
    return;
  }
  if (isAmbiguous(items)) {
    showH(items, v);
    toast(`“${v}” could mean more than one place. Pick one from the list.`);
    return;
  }
  goPlace(items[0]);
});
document.addEventListener('click', (e) => {
  if (!e.target.closest('.cbx')) hideH();
});
