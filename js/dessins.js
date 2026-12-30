// Toutes les images du jeu, en SVG. Les avatars sont des nombres : { t: tête, c: coiffe, y: yeux, b: bouche, f: fond }.
export const FONDS = ['#FF6B57', '#FFD23F', '#2F6BFF', '#1FA866', '#FF9EB5', '#7ED3F2', '#FF8A1F', '#0E1B4D'];
const VESTES = ['#1746D1', '#E3263A', '#FFD23F', '#FF6B57', '#0E1B4D', '#E3263A', '#1746D1', '#FF6B57'];
const N = '#0E1B4D', B = '#fff';

// pelage, ombre, museau, puis les traits propres à chaque bête
const TETES = [
  { nom: 'Marmotte', p: '#B9783F', o: '#97592A', m: '#F3D9B4',
    av: '<circle cx="35" cy="42" r="9"/><circle cx="85" cy="42" r="9"/>', nez: '<ellipse cx="60" cy="68" rx="6" ry="4.5"/>', dents: 1 },
  { nom: 'Ours', p: '#7A4B34', o: '#5E3524', m: '#D9A877',
    av: '<circle cx="33" cy="39" r="13"/><circle cx="87" cy="39" r="13"/>', nez: '<ellipse cx="60" cy="67" rx="8" ry="6"/>' },
  { nom: 'Renard', p: '#F0762B', o: '#CC5713', m: '#fff',
    av: '<path d="M28 58 27 20q14 5 25 17zM92 58l1-38q-14 5-25 17z"/>', nez: '<ellipse cx="60" cy="70" rx="6" ry="4.5"/>', joues: 1 },
  { nom: 'Pingouin', p: '#22315F', o: '#16214A', m: '#fff', av: '', pingouin: 1, nez: '' },
  { nom: 'Yéti', p: '#DDF1FA', o: '#B5D9EB', m: '#8FC3E0', av: '<path d="M27 62 18 52l11-3-7-12 13 2-3-13 13 7 4-11 11 9 11-9 4 11 13-7-3 13 13-2-7 12 11 3-9 10z"/>', nez: '<ellipse cx="60" cy="67" rx="5" ry="3.5"/>' },
  { nom: 'Bouquetin', p: '#C9A27A', o: '#A67F58', m: '#F0DFC8',
    av: '<path d="M46 42C40 22 28 14 16 16c12 6 14 18 18 32zM74 42c6-20 18-28 30-26-12 6-14 18-18 32z" fill="#6B5240"/><path d="M32 52q-14-3-17 8 11 6 18 1zM88 52q14-3 17 8-11 6-18 1z"/>', nez: '<path d="M54 65h12l-6 7z"/>' },
];
const COIFFES = [
  { nom: 'Rien', d: '' },
  { nom: 'Bonnet', d: '<path d="M31 47q-1-30 29-30t29 30z" fill="#E3263A"/><path d="M60 17q29 0 29 30H74q2-20-14-30" fill="#B91529"/><rect x="27" y="40" width="66" height="12" rx="6" fill="#fff"/><circle cx="60" cy="14" r="9" fill="#fff"/><path d="M60 5a9 9 0 0 1 0 18 12 12 0 0 0 0-18" fill="#D5E4F5"/>' },
  { nom: 'Casque', d: '<path d="M27 56q-3-40 33-40t33 40l-7-1q-3-12-26-12t-26 12z" fill="#1746D1"/><path d="M60 16q36 0 33 40l-7-1q-2-8-9-10 0-22-17-29" fill="#0F33A0"/><path d="M47 18h7v26h-7z" fill="#FFD23F"/>' },
  { nom: 'Chapka', d: '<path d="M30 40q2-22 30-22t30 22z" fill="#6B3F2A"/><rect x="24" y="33" width="72" height="17" rx="8.500" fill="#A8693F"/><path d="M24 44q-9 6-6 30 9 6 14-2 0-14 3-22zM96 44q9 6 6 30-9 6-14-2 0-14-3-22z" fill="#A8693F"/><path d="m60 34 2.500 5 5.500.7-4 3.800 1 5.500-5-2.700-5 2.700 1-5.500-4-3.800 5.500-.7z" fill="#FFD23F"/>' },
  { nom: 'Chapeau de fête', d: '<path d="m60 1 21 44q-21 8-42 0z" fill="#FFD23F"/><path d="m60 1 21 44q-8 3-15 3.500z" fill="#EFAF00"/><circle cx="55" cy="27" r="3.500" fill="#E3263A"/><circle cx="64" cy="38" r="3.500" fill="#1746D1"/><circle cx="50" cy="41" r="3" fill="#1FA866"/><circle cx="60" cy="3" r="6" fill="#E3263A"/>' },
  { nom: 'Couronne', d: '<path d="m33 46-4-28 15 11L60 9l16 20 15-11-4 28q-27 7-54 0z" fill="#FFD23F"/><path d="m60 9 16 20 15-11-4 28q-9 2.500-18 3.200Q68 26 60 9" fill="#EFAF00"/><circle cx="60" cy="38" r="4" fill="#E3263A"/><circle cx="44" cy="39" r="3" fill="#1746D1"/><circle cx="76" cy="39" r="3" fill="#1746D1"/>' },
  { nom: 'Sapin', d: '<path d="M60-2 76 18h-7l13 15h-8l14 14H32l14-14h-8l13-15h-7z" fill="#1FA866"/><path d="M60-2 76 18h-7l13 15h-8l14 14H70Q72 20 60-2" fill="#14804B"/><circle cx="52" cy="29" r="3" fill="#FFD23F"/><circle cx="65" cy="21" r="3" fill="#E3263A"/><circle cx="66" cy="40" r="3" fill="#FFD23F"/><circle cx="47" cy="42" r="3" fill="#E3263A"/>' },
];
const oeil = (x, r = 4.5) => `<circle cx="${x}" cy="57" r="${r}" fill="${N}"/><circle cx="${x + 1.5}" cy="55.500" r="1.500" fill="#fff"/>`;
const YEUX = [
  { nom: 'Ronds', d: oeil(48) + oeil(72) },
  { nom: 'Masque de ski', d: '<path d="M27 52h66v8H27z" fill="#0E1B4D"/><path d="M35 46h50q6 0 6 7v5q0 9-10 9-9 0-14-5-3-3-7-3t-7 3q-5 5-14 5-10 0-10-9v-5q0-7 6-7z" fill="#0E1B4D"/><path d="M37 49h46q5 0 5 5v3q0 7-7 7-8 0-12-4-4-3.500-9-3.500T51 60q-4 4-12 4-7 0-7-7v-3q0-5 5-5z" fill="#FF6B57"/><path d="M58 49h14L60 56.500q-5 0-9 3.500l-2 1.500z" fill="#FFD23F"/>' },
  { nom: '2027', d: '<g fill="none" stroke="#0E1B4D" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"><path d="M20 50q8-6 9 1 0 5-9 14h11M66 50q8-6 9 1 0 5-9 14h11M86 48h12l-7 17"/><circle cx="48" cy="57" r="9"/></g><circle cx="48" cy="57" r="8" fill="#fff"/><g fill="none" stroke="#FFD23F" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round"><path d="M20 50q8-6 9 1 0 5-9 14h11M66 50q8-6 9 1 0 5-9 14h11M86 48h12l-7 17"/><circle cx="48" cy="57" r="9"/></g><circle cx="48" cy="57" r="3" fill="#0E1B4D"/>' },
  { nom: 'Lunettes', d: '<circle cx="47" cy="57" r="11" fill="#fff"/><circle cx="73" cy="57" r="11" fill="#fff"/>' + oeil(48) + oeil(72) + '<g fill="none" stroke="#0E1B4D" stroke-width="3.500"><circle cx="47" cy="57" r="11"/><circle cx="73" cy="57" r="11"/><path d="M57 55q3-2 6 0"/></g>' },
  { nom: 'Clin d’œil', d: oeil(48, 5) + '<path d="M66 58q6-6 12 0" fill="none" stroke="#0E1B4D" stroke-width="3.500" stroke-linecap="round"/>' },
  { nom: 'Étoiles', d: ['48', '72'].map((x) => `<path transform="translate(${x} 57) scale(1.150)" d="m0-9 2.700 5.800 6.300.8-4.600 4.300 1.200 6.200L0 5l-5.600 3.100 1.200-6.200L-9-2.400l6.300-.8z" fill="#FFD23F" stroke="#0E1B4D" stroke-width="2" stroke-linejoin="round"/>`).join('') },
  { nom: 'Blasé', d: `<circle cx="48" cy="58" r="6" fill="#fff"/><circle cx="72" cy="58" r="6" fill="#fff"/><circle cx="48" cy="60" r="3.500" fill="${N}"/><circle cx="72" cy="60" r="3.500" fill="${N}"/><path d="M41 55h14M65 55h14" stroke="${N}" stroke-width="4" stroke-linecap="round"/>` },
];
const BOUCHES = [
  { nom: 'Sourire', d: '<path d="M51 75q9 8 18 0" fill="none" stroke="#0E1B4D" stroke-width="3.500" stroke-linecap="round"/>' },
  { nom: 'Rire', d: '<path d="M48 74h24q-1 13-12 13T48 74z" fill="#0E1B4D"/><path d="M53 82q7-5 14 0-3 5-7 5t-7-5" fill="#FF6B57"/>' },
  { nom: 'Moustache', d: '<path d="M60 74q-5-5-11-1-5 4-12 0 3 11 13 10 7-1 10-5 3 4 10 5 10 1 13-10-7 4-12 0-6-4-11 1" fill="#0E1B4D"/>' },
  { nom: 'Langue', d: '<path d="M50 74q10 5 20 0" fill="none" stroke="#0E1B4D" stroke-width="3.500" stroke-linecap="round"/><path d="M57 76.500h11V83q0 6-5.500 6T57 83z" fill="#FF5C77"/>' },
  { nom: 'Sans-gêne', d: '<path d="m62 76 30 4" stroke="#0E1B4D" stroke-width="7"/><path d="m62 76 30 4" stroke="#FFD23F" stroke-width="4"/><path d="M90 74q18-3 18 8t-9 9-7-8 6-3" fill="none" stroke="#E3263A" stroke-width="6" stroke-linecap="round"/><circle cx="60" cy="76" r="4" fill="#0E1B4D"/>' },
  { nom: 'Grimace', d: '<rect x="47" y="73" width="26" height="11" rx="5.500" fill="#fff" stroke="#0E1B4D" stroke-width="3"/><path d="M53.500 74v9M60 74v9M66.500 74v9M48 78.500h24" stroke="#0E1B4D" stroke-width="2"/>' },
];
export const PIECES = { t: TETES, c: COIFFES, y: YEUX, b: BOUCHES, f: FONDS };
export const PIECES_NOMS = { t: 'Tête', c: 'Coiffe', y: 'Yeux', b: 'Bouche' };
const borne = (v, t) => t[Math.abs(Math.trunc(+v || 0)) % t.length];
export const avatarHasard = () => Object.fromEntries(Object.entries(PIECES).map(([k, t]) => [k, Math.floor(Math.random() * t.length)]));

export function avatar(a = {}, rond = true) {
  const t = borne(a.t, TETES), f = borne(a.f, FONDS), v = borne(a.f, VESTES);
  const tete = t.pingouin
    ? `<circle cx="60" cy="58" r="34" fill="${t.p}"/><path d="M60 24a34 34 0 0 1 0 68q22-30 0-68" fill="${t.o}"/><path d="M60 47q-9-12-20-3-9 10-2 25 7 16 22 17 15-1 22-17 7-15-2-25-11-9-20 3" fill="#fff"/><path d="M51 64q9-6 18 0l-9 9z" fill="#FF8A1F"/>`
    : `<g fill="${t.p}">${t.av}</g><circle cx="60" cy="59" r="33" fill="${t.p}"/><path d="M70 27.600a33 33 0 0 1-8 64.300Q86 62 70 27.600" fill="${t.o}"/>`
      + (t.joues ? `<path d="M28 66q14-6 24 1 8 6 16 0 10-7 24-1-6 26-32 26T28 66" fill="${t.m}"/>` : `<ellipse cx="60" cy="75" rx="19" ry="14.500" fill="${t.m}"/>`)
      + `<g fill="${N}">${t.nez}</g>`;
  return `<svg viewBox="0 0 120 120" aria-hidden="true" class="av${rond ? ' rond' : ''}"><rect width="120" height="120" fill="${f}"/><path d="M0 120V84q30-24 62-14t58-8v58z" fill="#fff" opacity=".22"/><path d="M14 124q2-34 46-34t46 34z" fill="${v}"/><path d="M60 90q44 0 46 34H76Q78 100 60 90" fill="#000" opacity=".16"/><path d="M36 92q24 14 48 0l3 8q-27 15-54 0z" fill="#fff"/><path d="M60 103v18" stroke="#fff" stroke-width="3"/>${tete}${borne(a.b, BOUCHES).d}${t.dents && +a.b % 6 === 0 ? '<path d="M56 79h8v7h-8z" fill="#fff" stroke="#0E1B4D" stroke-width="1.500"/>' : ''}${borne(a.y, YEUX).d}<g transform="translate(0 ${t.pingouin ? -2 : 0})">${borne(a.c, COIFFES).d}</g></svg>`;
}

// Balises de piste : une couleur et un pictogramme par type de carte.
const PICTOS = {
  point: '<path d="m50 20 8.500 18.500 20 2.500-14.800 13.800L67.500 75 50 65l-17.500 10 3.800-20.200L21.500 41l20-2.500z"/>',
  defi: '<path d="M30 18h7v66h-7z"/><path d="M40 21q12-6 22 0t20-1L74 38l8 16q-10 6-20 1t-22 1z"/>',
  tir: '<path fill-rule="evenodd" d="M50 22a28 28 0 1 1 0 56 28 28 0 0 1 0-56zm0 9a19 19 0 1 0 0 38 19 19 0 0 0 0-38z"/><path d="M46 12h8v20h-8zM46 68h8v20h-8zM12 46h20v8H12zM68 46h20v8H68z"/><circle cx="50" cy="50" r="6"/>',
  distri: '<path d="M16 34h42V20l26 22-26 21V49H16z"/><path d="M84 74H42v10L22 71l20-13v8h42z" opacity=".75"/>',
  discret: '<path fill-rule="evenodd" d="M12 38q19-9 38 0 19-9 38 0 1 30-20 31-12 0-18-12-6 12-18 12Q11 68 12 38zm13 10q2 11 9 11 8 0 10-7-9-6-19-4zm50 0q-10-2-19 4 2 7 10 7 7 0 9-11z"/>',
  piege: '<path fill-rule="evenodd" d="M50 14 90 82H10zm-5 24 2 24h6l2-24zm5 29a5 5 0 1 0 0 10 5 5 0 0 0 0-10z"/>',
  secret: '<path fill-rule="evenodd" d="M30 44v-8a20 20 0 0 1 40 0v8h6v38H24V44zm9 0h22v-8a11 11 0 0 0-22 0zm11 10a6 6 0 0 0-3 11v9h6v-9a6 6 0 0 0-3-11z"/>',
};
export const picto = (type) => `<svg viewBox="0 0 100 100" aria-hidden="true" class="picto" fill="currentColor">${PICTOS[type] ?? PICTOS.point}</svg>`;
export const balise = (type) => `<span class="balise t-${type in PICTOS ? type : 'point'}">${picto(type)}</span>`;

const sapin = (x, y, s, c = '#0B2A7A', o = '#081E5C') => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0-60 14-38H8l13 18h-7l14 20h-56l14-20h-7L-8-38h-6z" fill="${c}"/><path d="M0-60 14-38H8l13 18h-7l14 20H6Q10-30 0-60" fill="${o}"/><path d="M0-60 7-49q-7 4-14 0zM-13-26q6 4 13 1 6 4 12 0l5 5H-17z" fill="#fff"/><path d="M-3 0h6v8h-6z" fill="#3B2418"/></g>`;
export const affiche = () => `<svg class="affiche" viewBox="0 0 400 520" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
<defs><linearGradient id="ciel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF6B57"/><stop offset=".75" stop-color="#FFB08A"/></linearGradient><linearGradient id="roche" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2F6BFF"/><stop offset="1" stop-color="#1746D1"/></linearGradient></defs>
<rect width="400" height="520" fill="url(#ciel)"/><circle cx="292" cy="128" r="58" fill="#FFE9B8"/>
<path d="M0 262 58 204l40 34 62-72 58 66 48-42 62 62 72-58v130H0z" fill="#FF8F78"/><path d="m160 166 58 66-32-8-14 14-12-20-22 10zM58 204l40 34-24-4-14 8-16-24z" fill="#FFC9B0"/>
<path d="M-20 420 70 292l34 26L214 108l58 92 26-20 122 200v80H-20z" fill="url(#roche)"/>
<path d="M214 108 104 318l26-10 22 22 28-40 20 30 22-46 20 18 12-34 38 36-20-94z" fill="#fff"/><path d="m214 108 58 92 20 94-38-36-12 34-20-18Q232 180 214 108" fill="#BFD5FF"/><path d="m298 180 52 85-22-12-14 16-22-38z" fill="#DDE9FF"/>
<path d="M-20 392q90-60 190-28t250-34v190H-20z" fill="#DCE8FF"/><path d="M-20 430q110-46 220-14t220-24v128H-20z" fill="#fff"/>
<path d="M214 128q-14 60 20 92t-26 74 34 66-60 62 50 98h70q-66-50-34-92t-12-74-30-62 22-66-34-98" fill="#0E1B4D" opacity=".92"/>
<path d="M8 214 400 90" stroke="#0E1B4D" stroke-width="2"/><g transform="translate(110 182)"><path d="M0 0v16" stroke="#0E1B4D" stroke-width="3"/><rect x="-19" y="14" width="38" height="28" rx="8" fill="#E3263A"/><path d="M4 14h7q8 0 8 8v12q0 8-8 8H4z" fill="#B91529"/><rect x="-14" y="19" width="12" height="11" rx="2" fill="#FFE9B8"/><rect x="2" y="19" width="12" height="11" rx="2" fill="#FFE9B8"/></g>
${sapin(28, 432, 1.1)}${sapin(66, 446, 1.5)}${sapin(372, 424, 1.300)}${sapin(338, 440, .9)}
<g transform="translate(104 408)"><path d="M0 24h84v38H0z" fill="#8A4B2A"/><path d="M50 24h34v38H50z" fill="#6B361C"/><path d="M-12 28 42-14l54 42-6 6L42-3-6 34z" fill="#fff"/><path d="M0 28 42-4l42 32z" fill="#A25B34"/><rect x="10" y="34" width="16" height="14" fill="#FFD23F"/><rect x="58" y="34" width="16" height="14" fill="#FFD23F"/><path d="M34 38h16v24H34z" fill="#3B2418"/><circle cx="42" cy="16" r="6" fill="#FFD23F"/></g></svg>`;
