/* Itiner: Nearby parking and transit for a stop, and browsing places by category. */
/* nearby parking and transit, and browse by category */
let NB = null;
function nbMarkers(m) {
  if (!NB || !NB.items || !trip.days[cur].some((x) => x.id === NB.id)) return;
  NB.items.forEach((it) =>
    L.marker([it.lat, it.lng], {
      icon: L.divIcon({
        className: '',
        html: `<div class="lp" style="background:${NB.type === 'park' ? '#2563eb' : '#b45309'};line-height:20px">${NB.type === 'park' ? 'P' : 'T'}</div>`,
        iconSize: [26, 26],
        iconAnchor: [13, 13],
      }),
      keyboard: false,
    })
      .bindTooltip(it.name)
      .addTo(m.layer),
  );
}
function nbHTML(s) {
  if (!NB || NB.id !== s.id) return '';
  const park = NB.type === 'park',
    c = park ? '#2563eb' : '#b45309';
  const g = (m) =>
    `https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}&travelmode=${m}`;
  return `<div class="nb"><div class="nbh"><b>${park ? 'Parking near here' : 'Transit near here'}</b><button data-a="nbx">Close</button></div>${NB.items === null ? '<p class="cap">Looking…</p>' : NB.items.length ? `<ul>${NB.items.map((x) => `<li><span class="nbk" style="background:${c}">${park ? 'P' : 'T'}</span><span><b>${esc(x.name)}</b><small>${esc(x.det)}${x.det ? ' · ' : ''}${fm(x.d * 1000)} away</small></span></li>`).join('')}</ul>` : `<p class="cap">${esc(NB.msg)}</p>`}<a href="${g(park ? 'driving' : 'transit')}" target="_blank" rel="noopener">${park ? 'Driving directions' : 'Transit directions'} in Google Maps</a><p class="cap" style="margin:6px 0 0">From OpenStreetMap, so it may be incomplete. Check signs and hours.</p></div>`;
}
async function loadNearby(s, type) {
  NB = { id: s.id, type, items: null, msg: '' };
  renderList(false);
  const A = (r) => `(around:${r},${s.lat},${s.lng})`;
  const q =
    type === 'park'
      ? `[out:json][timeout:25];(nwr["amenity"="parking"]${A(600)};nwr["amenity"="parking_entrance"]${A(600)};);out center tags 30;`
      : `[out:json][timeout:25];(nwr["railway"~"^(station|subway_entrance|tram_stop|halt)$"]["name"]${A(800)};nwr["highway"="bus_stop"]["name"]${A(500)};nwr["public_transport"="station"]["name"]${A(800)};);out center tags 40;`;
  try {
    const els = (await overpass(q)).elements,
      seen = new Set(),
      items = [];
    els.forEach((e) => {
      const t = e.tags || {};
      if (t.access === 'private' || t.access === 'no') return;
      const lat = e.lat ?? (e.center && e.center.lat),
        lng = e.lon ?? (e.center && e.center.lon);
      if (lat == null) return;
      const name = t['name:' + LANG] || t.name || (type === 'park' ? 'Parking' : 'Stop'),
        k2 = type === 'park' ? name + Math.round(lat * 2000) + Math.round(lng * 2000) : name;
      if (seen.has(k2)) return;
      seen.add(k2);
      const det =
        type === 'park'
          ? [
              t.parking === 'multi-storey'
                ? 'Garage'
                : t.parking === 'underground'
                  ? 'Underground'
                  : 'Lot',
              t.fee === 'yes' ? 'Paid' : t.fee === 'no' ? 'Free' : '',
              t.capacity ? t.capacity + ' spaces' : '',
            ]
              .filter(Boolean)
              .join(' · ')
          : t.railway
            ? {
                station: 'Rail station',
                subway_entrance: 'Subway',
                tram_stop: 'Tram',
                halt: 'Rail stop',
              }[t.railway] || 'Rail'
            : t.highway === 'bus_stop'
              ? 'Bus stop'
              : 'Station';
      items.push({ name, lat, lng, det, d: hav({ lat, lng }, s) });
    });
    items.sort((a, b) => a.d - b.d);
    NB.items = items.slice(0, 6);
    if (!NB.items.length)
      NB.msg =
        type === 'park'
          ? `No parking is mapped within ${fm(600)}. Try the driving directions link.`
          : `No stops are mapped within ${fm(800)}. Try the transit directions link.`;
  } catch (e) {
    NB.items = [];
    NB.msg = 'Could not load nearby places. Try again in a moment.';
  }
  renderList(false);
  renderMap();
}
const CATS = [
  ['museum', 'Museums'],
  ['landmark', 'Landmarks'],
  ['park', 'Parks'],
  ['restaurant', 'Restaurants'],
  ['cafe', 'Cafés'],
  ['market', 'Markets'],
  ['bar', 'Bars'],
];
const catChips = () =>
  `<div class="cats"><span class="lb3">Browse nearby</span><div class="chips">${CATS.map(([k, l]) => `<button class="chip" data-cat="${k}">${l}</button>`).join('')}</div></div>`;
function catFor(s) {
  const t = s.title.toLowerCase();
  if (/museum/.test(t)) return 'museum';
  if (/market/.test(t)) return 'market';
  if (/restaurant|ramen|bistro|izakaya|sushi|street food/.test(t)) return 'restaurant';
  if (/park|waterfront|viewpoint/.test(t)) return 'park';
  if (/walk|old town|landmark|tour/.test(t)) return 'landmark';
  if (/bar|music|stroll/.test(t)) return 'bar';
  return (
    { food: 'restaurant', culture: 'landmark', nature: 'park', shop: 'market', night: 'bar' }[
      s.kind
    ] || 'landmark'
  );
}
const CATQ = {
  museum: 'nwr["tourism"~"^(museum|gallery)$"]["name"]',
  landmark: 'nwr["tourism"="attraction"]["name"]',
  park: 'nwr["leisure"~"^(park|garden)$"]["name"]',
  restaurant: 'nwr["amenity"="restaurant"]["name"]["website"]',
  cafe: 'nwr["amenity"="cafe"]["name"]["website"]',
  market: 'nwr["amenity"="marketplace"]["name"]',
  bar: 'nwr["amenity"~"^(bar|pub)$"]["name"]["website"]',
};
async function browsePS(cat) {
  const c = curSeg().center;
  PS.busy = true;
  PS.msg = '';
  PS.view = 'list';
  PS.tab = 'search';
  PS.sortLabel = 'Well-known first';
  PS.q = '';
  renderPS();
  if (!c) {
    PS.msg = 'We need the city location first. Try searching by name.';
    PS.busy = false;
    return renderPS();
  }
  try {
    const els = (
        await overpass(
          `[out:json][timeout:25];(${CATQ[cat]}(around:8000,${c[0]},${c[1]}););out center tags 60;`,
        )
      ).elements,
      label = (CATS.find((x) => x[0] === cat) || [0, 'Place'])[1].replace(/s$/, '');
    PS.res = els
      .map((e) => {
        const t = e.tags || {},
          lat = e.lat ?? (e.center && e.center.lat),
          lng = e.lon ?? (e.center && e.center.lon);
        if (!t.name || lat == null) return null;
        const street = [t['addr:housenumber'], t['addr:street']].filter(Boolean).join(' ');
        return {
          name: t['name:' + LANG] || t.name,
          lat,
          lng,
          addr: street || t['addr:suburb'] || cityName(),
          area: t['addr:suburb'] || '',
          cat: label,
          dist: distDay(lat, lng),
          wd: t.wikidata ? 1 : 0,
        };
      })
      .filter(Boolean)
      .filter((p) => !trip.days.flat().some((x) => x.title === p.name)) // skip places already in the trip
      .sort((a, b) => b.wd - a.wd || (a.dist ?? 0) - (b.dist ?? 0))
      .slice(0, 25);
    PS.i = 0;
    if (!PS.res.length) PS.msg = 'Nothing found nearby in the map data. Try another category.';
  } catch (e) {
    PS.res = [];
    PS.msg = 'Could not reach the places service. Try again in a moment.';
  }
  PS.busy = false;
  renderPS();
}
$('#psbody').addEventListener('click', (e) => {
  const c = e.target.closest('[data-cat]');
  if (c) browsePS(c.dataset.cat);
});
