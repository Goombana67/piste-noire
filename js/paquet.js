// Le paquet de départ. Tout se modifie ensuite dans la vue MJ, avant d'imprimer.
export const TYPES = {
  point:   { nom: 'Point gratuit', pts: 1, aide: 'Le point tombe tout de suite. La carte ne sert qu’une fois.' },
  defi:    { nom: 'Défi',          pts: 2, aide: 'Réalise le défi dans la soirée, puis annonce-le. Le MJ valide.' },
  tir:     { nom: 'Coup de feu',   pts: 1, aide: 'Choisis quelqu’un : cette personne perd 1 point.' },
  distri:  { nom: 'Distri-défi',   pts: 1, aide: 'Donne ce défi à quelqu’un. Si c’est accepté et réussi, vous gagnez 1 point chacun.' },
  discret: { nom: 'Défi discret',  pts: 3, aide: 'Fais-le sans te faire repérer, puis annonce-le. Les autres votent pendant 2 minutes.' },
  piege:   { nom: 'Piège',         pts: 1, aide: 'Fais taper le code à quelqu’un d’autre en 2 minutes, sinon tu perds 1 point.' },
};
const c = (type, texte = '') => ({ type, texte, pts: TYPES[type].pts });
export const PAQUET = [
  ...Array.from({ length: 16 }, () => c('point')),
  ...Array.from({ length: 10 }, () => c('tir')),
  ...Array.from({ length: 6 }, () => c('piege')),
  c('defi', 'Fais chanter un refrain entier à au moins trois personnes en même temps.'),
  c('defi', 'Raconte ton année 2026 comme une bande-annonce de film.'),
  c('defi', 'Prononce tes vœux de président devant tout le monde, pendant une minute.'),
  c('defi', 'Organise une photo de groupe où tout le monde fait la même grimace.'),
  c('defi', 'Fais deviner un film en mime, sans un bruit, en moins d’une minute.'),
  c('defi', 'Lance une chenille d’au moins quatre personnes.'),
  c('defi', 'Parle avec un accent de ton choix pendant dix minutes.'),
  c('defi', 'Présente la météo du 1er janvier comme à la télé, avec les gestes.'),
  c('defi', 'Raconte une blague. Si personne ne rit, raconte-en une deuxième.'),
  c('defi', 'Vends un objet banal du chalet comme au téléachat, pendant une minute.'),
  c('defi', 'Fais ton plus beau ralenti de skieur qui tombe.'),
  c('defi', 'Trouve quelqu’un avec qui tu as trois points communs surprenants, et annonce-les.'),
  c('defi', 'Fais applaudir quelqu’un par toute la pièce, avec une bonne raison.'),
  c('defi', 'Invente un cri de ralliement et fais-le reprendre par tout le monde.'),
  c('distri', 'Imite quelqu’un du chalet jusqu’à ce que les autres trouvent qui c’est.'),
  c('distri', 'Fais dix squats en chantant « Vive le vent ».'),
  c('distri', 'Appelle une personne absente pour lui chanter la bonne année.'),
  c('distri', 'Fais un compliment sincère à chaque personne de la pièce.'),
  c('distri', 'Danse trente secondes sans musique, avec le plus grand sérieux.'),
  c('distri', 'Raconte ta pire honte de l’année.'),
  c('distri', 'Termine toutes tes phrases par « comme au ski » pendant dix minutes.'),
  c('distri', 'Montre la dernière photo de ton téléphone et explique-la.'),
  c('distri', 'Invente un poème de quatre lignes sur la raclette.'),
  c('distri', 'Tiens en équilibre sur un pied pendant qu’on te pose cinq questions.'),
  c('discret', 'Fais dire le mot « marmotte » à quelqu’un sans le prononcer toi-même.'),
  c('discret', 'Mets un objet du salon à un endroit absurde. Il doit y rester trente minutes sans remarque.'),
  c('discret', 'Copie tous les gestes de quelqu’un pendant cinq minutes.'),
  c('discret', 'Fais trinquer la même personne trois fois, avec trois raisons différentes.'),
  c('discret', 'Glisse les paroles d’une chanson connue dans une conversation sérieuse.'),
  c('discret', 'Fais en sorte que quelqu’un te resserve à boire ou à manger deux fois.'),
  c('discret', 'Appelle quelqu’un par un autre prénom trois fois dans la soirée.'),
  c('discret', 'Lance une rumeur absurde et sans méchanceté, et fais-la répéter par quelqu’un.'),
];
const LETTRES = 'BCDFGHJKLMNPRSTVWX';
const hasard = (n) => { const m = 256 - (256 % n); let x; do x = crypto.getRandomValues(new Uint8Array(1))[0]; while (x >= m); return x % n; };
export const nouveauCode = (pris = {}) => { let k; do k = Array.from({ length: 4 }, () => LETTRES[hasard(18)]).join(''); while (pris[k]); return k; };
const ALPHA = 'abcdefghijkmnpqrstuvwxyz23456789';
export const nouvelleCle = (n = 22) => Array.from({ length: n }, () => ALPHA[hasard(32)]).join('');
export function melanger(t) { const a = [...t]; for (let i = a.length - 1; i > 0; i--) { const j = hasard(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
export function paquetInitial() { const o = {}; for (const x of melanger(PAQUET)) o[nouveauCode(o)] = x; return o; }

// Tirage du lancement : chacun vise quelqu'un d'autre, et est visé une seule fois.
export function tirerSecrets(ids, missions, facultes) {
  const ordre = melanger(ids), m = melanger(missions), f = melanger(facultes), o = {};
  if (ordre.length < 2) return o;
  ordre.forEach((id, i) => { o[id] = { cible: ordre[(i + 1) % ordre.length], mission: m[i % m.length], faculte: f[i % f.length] }; });
  return o;
}
