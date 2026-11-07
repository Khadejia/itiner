/* Itiner: Language settings, small helpers and the built-in place lists (Tokyo, Paris, Lisbon). */
let LANG = (() => {
  try {
    const l = localStorage.getItem('itiner:lang');
    if (l === 'en' || l === 'es') return l;
  } catch (e) {}
  return /^es/i.test(navigator.language || '') ? 'es' : 'en';
})();
const LOC = () => (LANG === 'es' ? 'es' : 'en-US');

const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)];
const esc = (s) =>
  String(s).replace(
    /[&<>"]/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c],
  );
const uid = () => Math.random().toString(36).slice(2),
  rnd = (a) => a[Math.floor(Math.random() * a.length)];
const KMAP = {
  Food: 'food',
  Culture: 'culture',
  Nature: 'nature',
  Shopping: 'shop',
  Nightlife: 'night',
};
const P = {
  tokyo: {
    culture: [
      ['Senso-ji Temple', 'Tokyo’s oldest temple. Go early to beat the crowds.'],
      ['Meiji Shrine', 'A forest path from Harajuku to a quiet shrine.'],
    ],
    nature: [
      ['Shinjuku Gyoen', 'Big garden, lovely in cherry blossom season.'],
      ['Ueno Park', 'Lakes, museums and a slow stroll.'],
    ],
    food: [
      ['Tsukiji Outer Market', 'Tamagoyaki, tuna bowls and street snacks.'],
      ['Ramen in Shinjuku', 'Solo booths and rich pork broth.'],
      ['Sushi counter in Ginza', 'Book ahead for an omakase set.'],
      ['Izakaya in Omoide Yokocho', 'Skewers in smoky lanes.'],
    ],
    shop: [
      ['Shibuya & Harajuku', 'Fashion, vintage and the famous crossing.'],
      ['Akihabara', 'Electronics, anime and arcades.'],
    ],
    night: [
      ['Shibuya Sky', 'Sunset-to-night views over the city.'],
      ['Golden Gai bars', 'Tiny bars seating a handful each.'],
    ],
  },
  paris: {
    culture: [
      ['Louvre Museum', 'Pick three wings rather than everything.'],
      ['Musée d’Orsay', 'Impressionists in a former train station.'],
    ],
    nature: [
      ['Luxembourg Gardens', 'Chairs by the fountain and a slow walk.'],
      ['Canal Saint-Martin', 'Picnic spot along the water.'],
    ],
    food: [
      ['Boulangerie in Le Marais', 'Fresh croissants and coffee.'],
      ['Bistro near Saint-Germain', 'Steak-frites or a plat du jour.'],
      ['Marché des Enfants Rouges', 'Covered market with global stalls.'],
    ],
    shop: [
      ['Le Marais boutiques', 'Independent designers and concept stores.'],
      ['Puces de Saint-Ouen', 'Huge flea market on weekends.'],
    ],
    night: [
      ['Seine evening walk', 'Lights on the bridges.'],
      ['Jazz cellar, Latin Quarter', 'Late sets in a cellar.'],
    ],
  },
  lisbon: {
    culture: [
      ['Belém Tower & Jerónimos', 'Manueline architecture by the river.'],
      ['Alfama walking tour', 'Fado echoes in the oldest quarter.'],
    ],
    nature: [
      ['Miradouro da Senhora do Monte', 'The best sunset viewpoint.'],
      ['Day trip to Sintra', 'Palaces in the hills.'],
    ],
    food: [
      ['Pastéis de Belém', 'The original custard tarts.'],
      ['Time Out Market', 'Many stalls under one roof.'],
      ['Tasca in Bairro Alto', 'Grilled fish and vinho verde.'],
    ],
    shop: [
      ['LX Factory', 'Creative hub with shops and cafés.'],
      ['Rua Augusta', 'Main pedestrian shopping street.'],
    ],
    night: [
      ['Fado dinner in Alfama', 'Live music with dinner.'],
      ['Pink Street bars', 'Casual late-night crawl.'],
    ],
  },
};
const GEN = {
  culture: (d) => [
    [`${d} old town walk`, 'Wander the historic centre at your pace.'],
    [`Top museum in ${d}`, 'Book a timed ticket.'],
  ],
  nature: (d) => [
    [`Park or waterfront in ${d}`, 'A slow morning outdoors.'],
    [`Best viewpoint over ${d}`, 'Go at golden hour.'],
  ],
  food: (d) => [
    [`Local market in ${d}`, 'Sample regional specialties.'],
    ['Neighbourhood restaurant', 'Ask for the house speciality.'],
    ['Street food crawl', 'Share small plates.'],
  ],
  shop: (d) => [
    ['Main shopping district', 'Local brands and souvenirs.'],
    ['Craft and design shops', 'Independent makers.'],
  ],
  night: (d) => [
    [`Evening stroll in ${d}`, 'Lit-up streets and a nightcap.'],
    ['Live music bar', 'Local bands most nights.'],
  ],
};
const NAMES = { tokyo: 'Tokyo, Japan', paris: 'Paris, France', lisbon: 'Lisbon, Portugal' };
const key = (d) => Object.keys(P).find((c) => d.toLowerCase().includes(c)) || 'def';
const EXTRA = {};
const pool = (dest, k) => {
  const x = EXTRA[dest.toLowerCase()];
  if (x && x[k] && x[k].length) return x[k];
  const c = key(dest);
  return c !== 'def' ? P[c][k] : GEN[k](dest.split(',')[0].trim() || 'town');
};
