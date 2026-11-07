/* Itiner: The Itiner globe seal and mark, drawn as inline SVG that follows the theme. */
/* logo */
let _sid = 0;
const LOGO_LAND = [
  'M14 56C18 40 34 28 52 24C64 22 74 26 84 24C92 22 98 28 94 36C90 44 84 48 82 56C80 64 74 70 68 74C66 78 70 82 66 84C62 86 58 82 54 78C48 74 40 72 32 68C24 64 12 66 14 56Z',
  'M62 90C70 86 80 90 86 98C92 108 90 122 84 134C78 146 70 156 64 164C60 168 54 162 54 152C52 138 54 124 54 112C54 100 56 94 62 90Z',
  'M96 18C106 12 118 16 116 26C112 36 102 38 98 30C94 26 94 22 96 18Z',
  'M110 54C112 46 120 42 128 42C134 36 144 38 148 44C154 44 158 50 152 56C150 62 144 62 140 60C136 66 128 68 122 64C116 62 108 60 110 54Z',
  'M104 44C108 40 112 44 110 50C108 52 104 50 104 44Z',
  'M116 74C126 70 140 70 152 76C160 84 158 96 154 106C152 118 148 130 140 142C134 150 126 148 122 138C118 126 120 112 116 100C112 88 110 80 116 74Z',
  'M156 122C160 118 163 126 160 133C157 134 155 128 156 122Z',
  'M154 44C164 38 178 42 188 50C194 62 190 76 180 82C170 86 160 82 156 74C152 66 150 52 154 44Z',
];
function globeG(cx, cy, r, u, route) {
  const P = [
      [64, 62],
      [127, 53],
      [147, 112],
      [76, 128],
    ],
    C = [
      [92, 28],
      [152, 70],
      [110, 152],
    ];
  let o = `<defs><clipPath id="c${u}"><circle cx="100" cy="100" r="90"/></clipPath></defs><g transform="translate(${cx} ${cy}) scale(${r / 90}) translate(-100 -100)"><circle cx="100" cy="100" r="90" style="fill:var(--gt)"/><g clip-path="url(#c${u})"><g style="fill:var(--g)">${LOGO_LAND.map((d) => `<path d="${d}"/>`).join('')}</g>`;
  if (route)
    o += `<g fill="none" style="stroke:var(--ink)" stroke-width="1.4" opacity=".28"><ellipse cx="100" cy="100" rx="34" ry="90"/><ellipse cx="100" cy="100" rx="64" ry="90"/><path d="M10 100H190"/><path d="M14 66Q100 54 186 66"/><path d="M14 134Q100 146 186 134"/></g>`;
  o += '</g>';
  if (route) {
    [
      [0, 1, 0],
      [1, 2, 1],
      [2, 3, 2],
    ].forEach(([a, b, c]) => {
      o += `<path class="route-dots" d="M${P[a][0]} ${P[a][1]}Q${C[c][0]} ${C[c][1]} ${P[b][0]} ${P[b][1]}" fill="none" style="stroke:var(--ink)" stroke-width="3.6" stroke-dasharray="0.1 7" stroke-linecap="round"/>`;
    });
    P.forEach(([x, y], i) => {
      o += `<g class="gpin" style="--i:${i}" transform="translate(${x} ${y}) scale(.62)"><path d="M0 0C-6-8-8-12-8-16a8 8 0 0116 0c0 4-2 8-8 16z" style="fill:var(--ink)"/><circle cx="0" cy="-16" r="3" style="fill:var(--bg)"/></g>`;
    });
  }
  o += `<circle cx="100" cy="100" r="90" fill="none" style="stroke:var(--ink)" stroke-width="4"/></g>`;
  return o;
}
function sealSVG(px) {
  const u = 'sl' + ++_sid;
  return `<svg viewBox="0 0 360 360" width="${px}" height="${px}" role="img" aria-label="Itiner"><defs><path id="${u}t" d="M86 180A94 94 0 0 1 274 180"/><path id="${u}b" d="M72 180A108 108 0 0 0 288 180"/></defs><circle cx="180" cy="180" r="154" fill="none" style="stroke:var(--ink)" stroke-width="3"/><circle cx="180" cy="180" r="76" fill="none" style="stroke:var(--ink)" stroke-width="1.5" opacity=".35"/>${globeG(180, 180, 60, u, true)}<text font-family="Fraunces,Georgia,serif" font-weight="700" font-size="50" letter-spacing="3" style="fill:var(--ink)" text-anchor="middle"><textPath href="#${u}t" startOffset="50%">Itiner</textPath></text><text font-family="Nunito,sans-serif" font-weight="800" font-size="15" letter-spacing="6" style="fill:var(--g)" text-anchor="middle"><textPath href="#${u}b" startOffset="50%">TRIP PLANNER</textPath></text></svg>`;
}
function markSVG(px) {
  const u = 'mk' + ++_sid;
  return `<svg viewBox="0 0 160 160" width="${px}" height="${px}" role="img" aria-label="Itiner">${globeG(80, 80, 62, u, false)}<circle cx="80" cy="80" r="76" fill="none" style="stroke:var(--ink)" stroke-width="5"/></svg>`;
}
$$('[data-seal]').forEach((e) => (e.innerHTML = sealSVG(+e.dataset.seal)));
$$('[data-mark]').forEach((e) => (e.innerHTML = markSVG(+e.dataset.mark)));
