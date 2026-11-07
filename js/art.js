/* Itiner: Illustrated scenes used on the destination cards. */
/* art: illustrated stand-ins for photos */
const ART = {
  tokyo: [
    'linear-gradient(#f9b9cb,#c4e2f6)',
    `<path d="M196 260 L202 110 L204 30 L206 110 L212 260Z" fill="#eef2f8"/><rect x="190" y="104" width="28" height="9" rx="4" fill="#d3dbe8"/><rect x="194" y="66" width="20" height="6" rx="3" fill="#d3dbe8"/><circle cx="60" cy="210" r="44" fill="#f7a8c2"/><circle cx="120" cy="238" r="38" fill="#f48fb1"/><circle cx="330" cy="205" r="48" fill="#f7a8c2"/><circle cx="380" cy="245" r="36" fill="#fbc9d9"/><circle cx="270" cy="250" r="30" fill="#f48fb1"/>`,
  ],
  paris: [
    'linear-gradient(#ff9560,#ffd9a8)',
    `<circle cx="280" cy="90" r="40" fill="#ffe59a"/><path d="M150 260l26-110 10-50 8-70 8 70 10 50 26 110h-20l-12-34h-24l-12 34z" fill="#7a3b2e"/><rect x="170" y="150" width="44" height="6" fill="#ffd9a8"/><rect x="0" y="200" width="120" height="60" fill="#8f4a38"/><rect x="250" y="190" width="150" height="70" fill="#8f4a38"/>`,
  ],
  lisbon: [
    'linear-gradient(#9bdaf5,#fff1be)',
    `<circle cx="320" cy="70" r="36" fill="#ffd45e"/><path d="M0 260V150l90-50 100 60 90-70 120 70v100z" fill="#e0764a"/><path d="M0 260v-60l120-40 120 50 160-40v90z" fill="#c95b36"/><rect x="130" y="205" width="80" height="34" rx="9" fill="#ffd23f"/><rect x="144" y="212" width="18" height="14" fill="#fff"/><rect x="178" y="212" width="18" height="14" fill="#fff"/>`,
  ],
  def: [
    'linear-gradient(#a8ecd0,#e9fbf1)',
    `<circle cx="290" cy="80" r="42" fill="#ffe08a"/><path d="M0 200c50-24 80 20 130 0s80-24 130 0 80 24 140 0v60H0z" fill="#2fb27a"/><path d="M90 220c0-60-6-100-6-100M84 120c-28-6-42 10-48 18M84 120c28-6 42 10 48 18M84 120c-10-24-30-28-42-26M84 120c12-24 30-28 42-26" stroke="#1d6b4a" stroke-width="6" fill="none" stroke-linecap="round"/>`,
  ],
};
const art = (k, cls = '') =>
  `<div class="art ${cls}" style="background:${ART[k][0]}"><svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${ART[k][1]}</svg></div>`;
