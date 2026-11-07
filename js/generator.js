/* Itiner: Builds one day of stops from a list of places (time slots, interests, pace). */
/* generator */
const SLOTS = [
  ['09:00', 'sight'],
  ['12:30', 'food'],
  ['14:30', 'sight'],
  ['18:30', 'food'],
  ['20:30', 'night'],
];
function buildDay(t, avoid = []) {
  const used = new Set(avoid),
    sel = t.interests.length ? t.interests : ['Culture', 'Food'],
    out = [];
  const order = t.pace >= 5 ? [0, 1, 2, 3, 4] : t.pace === 4 ? [0, 1, 2, 3] : [0, 1, 3];
  const pick = (k) => {
    let l = pool(t.dest, k).filter((p) => !used.has(p[0]));
    if (!l.length) l = pool(t.dest, k);
    const p = rnd(l);
    used.add(p[0]);
    return p;
  };
  order.forEach((i) => {
    const [time, type] = SLOTS[i];
    let k;
    if (type === 'food') k = 'food';
    else if (type === 'night') k = sel.includes('Nightlife') ? 'night' : 'food';
    else {
      const o = sel.map((s) => KMAP[s]).filter((x) => x !== 'food' && x !== 'night');
      k = rnd(o.length ? o : ['culture']);
    }
    const p = pick(k);
    out.push({ id: uid(), time, title: p[0], note: p[1], kind: k });
  });
  return out;
}
const others = (t, skip) => t.days.flatMap((d, i) => (i === skip ? [] : d.map((s) => s.title)));
