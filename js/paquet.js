// Le paquet de départ. Tout se modifie ensuite dans la vue MJ, avant d'imprimer.
export const TYPES = {
  point:   { nom: 'Point gratuit', pts: 1, aide: 'Le point tombe tout de suite. La carte ne sert qu’une fois.' },
  defi:    { nom: 'Défi',          pts: 2, aide: 'Réalise-le dans la soirée devant quelqu’un. Ton témoin ou le MJ valide. Finis-le avant de taper un autre code. Abandonner coûte 4 points.' },
  tir:     { nom: 'Coup de feu',   pts: 1, aide: 'Choisis quelqu’un : cette personne perd 1 point.' },
  distri:  { nom: 'Distri-défi',   pts: 1, aide: 'Donne ce défi à quelqu’un. Si c’est réussi devant un témoin, vous gagnez 1 point chacun. Refuser lui coûte 4 points.' },
  discret: { nom: 'Défi secret',   pts: 3, aide: 'Si quelqu’un te grille dans l’appli, il est perdu. Il est mis de côté : tu peux jouer d’autres cartes en attendant. À la fin, les autres votent pendant 2 minutes. Abandonner coûte 4 points.' },
  piege:   { nom: 'Piège',         pts: 1, aide: 'Fais taper le code à quelqu’un d’autre en 2 minutes, sinon tu perds 1 point.' },
};
// Les règles, telles qu'on les lit dans l'appli et sur la feuille A4 à afficher. Sans dévoiler les défis.
export const REGLES = {
  but: 'Trouve les cartes cachées dans le chalet et tape leur code dans l’appli. Le plus de points à la fin gagne.',
  cartes: [
    ['point', '+1', 'Le point tombe tout de suite. Chaque carte ne sert qu’une fois.'],
    ['defi', '+2', 'Fais-le devant un témoin, qui valide dans l’appli. Le MJ peut valider aussi. Finis-le avant de taper un autre code.'],
    ['discret', '+3', 'Ne dis à personne que c’est un défi avant de l’avoir fini. Il ne bloque pas les autres cartes. À la fin, les autres votent.'],
    ['distri', '+1', 'Choisis qui doit faire ce défi. La carte dit qui gagne le point.'],
    ['tir', '−1', 'Choisis quelqu’un : cette personne perd 1 point.'],
    ['piege', '−1', 'Tu as 2 minutes pour faire taper ce code à quelqu’un d’autre. Sinon, le point perdu est pour toi.'],
  ],
  savoir: [
    ['−4', 'Refuser ou abandonner un défi', 'Le rater ne coûte rien.'],
    ['+1', 'Griller un défi secret', 'Touche « Je t’ai grillé ! » et désigne la personne. Si tu te trompes, tu perds 2 points.'],
    ['+2', 'Gagner un duel', 'Les points vont à qui gagne, même si l’autre a trouvé la carte.'],
    ['+3', 'Réussir ta mission secrète', 'Tu la reçois au départ, avec un atout. Elle compte à la fin.'],
  ],
};
const c = (type, texte = '', nom = '', duree) => ({ type, nom, texte, pts: TYPES[type].pts, ...(duree ? { duree } : {}) }); // durée en minutes
export const PAQUET = [
  ...Array.from({ length: 12 }, () => c('point')),
  ...Array.from({ length: 10 }, () => c('tir')),
  ...Array.from({ length: 10 }, () => c('piege')),
  c('defi', 'Fais chanter un refrain entier à au moins trois personnes en même temps.', 'Chef de chœur'),
  c('defi', 'Raconte ton année 2026 comme une bande-annonce de film.', 'Bande-annonce'),
  c('defi', 'Prononce tes vœux de président devant tout le monde, pendant une minute.', 'Le discours présidentiel'),
  c('defi', 'Organise une photo de groupe où tout le monde fait la même grimace.', 'La grimace officielle'),
  c('defi', 'Fais deviner un film en mime, sans un bruit, en moins d’une minute.', 'Mime sans frontières'),
  c('defi', 'Lance une chenille d’au moins quatre personnes.', 'La chenille redémarre'),
  c('defi', 'Parle avec un accent de ton choix pendant dix minutes.', 'L’accent', 10),
  c('defi', 'Présente la météo du 1er janvier comme à la télé, avec les gestes.', 'Le bulletin météo'),
  c('defi', 'Raconte une blague. Si personne ne rit, raconte-en une deuxième.', 'Humoriste d’un soir'),
  c('defi', 'Vends un objet banal du chalet comme au téléachat, pendant une minute.', 'Téléachat'),
  c('defi', 'Fais ton plus beau ralenti de skieur qui tombe.', 'Chute au ralenti'),
  c('defi', 'Trouve quelqu’un avec qui tu as trois points communs surprenants, et annonce-les.', 'Trois points communs'),
  c('defi', 'Fais applaudir quelqu’un par toute la pièce, avec une bonne raison.', 'Standing ovation'),
  c('defi', 'Invente un cri de ralliement et fais-le reprendre par tout le monde.', 'Cri de ralliement'),
  c('distri', 'Imite quelqu’un du chalet jusqu’à ce que les autres trouvent qui c’est.', 'L’imitation'),
  c('distri', 'Fais dix squats en chantant « Vive le vent ».', 'Squats du réveillon'),
  c('distri', 'Appelle une personne absente pour lui chanter la bonne année.', 'Allô, bonne année ?'),
  c('distri', 'Fais un compliment sincère à chaque personne de la pièce.', 'Pluie de compliments'),
  c('distri', 'Danse trente secondes sans musique, avec le plus grand sérieux.', 'Danse du silence'),
  c('distri', 'Raconte ta pire honte de l’année.', 'La honte de l’année'),
  c('distri', 'Termine toutes tes phrases par « comme au ski » pendant dix minutes.', 'Comme au ski', 10),
  c('distri', 'Montre la dernière photo de ton téléphone et explique-la.', 'Dernière photo'),
  c('distri', 'Invente un poème de quatre lignes sur la raclette.', 'Ode à la raclette'),
  c('distri', 'Tiens en équilibre sur un pied pendant qu’on te pose cinq questions.', 'Le flamant rose'),
  c('discret', 'Fais dire le mot « marmotte » à quelqu’un sans le prononcer toi-même.', 'Le mot marmotte'),
  c('discret', 'Mets un objet du salon à un endroit absurde. Il doit y rester trente minutes sans remarque.', 'L’objet perdu', 30),
  c('discret', 'Copie tous les gestes de quelqu’un pendant cinq minutes.', 'Le miroir'),
  c('discret', 'Fais trinquer la même personne trois fois, avec trois raisons différentes.', 'Trois fois santé'),
  c('discret', 'Glisse les paroles d’une chanson connue dans une conversation sérieuse.', 'Parolier infiltré'),
  c('discret', 'Fais en sorte que quelqu’un te resserve à boire ou à manger deux fois.', 'Service à volonté'),
  c('discret', 'Appelle quelqu’un par un autre prénom trois fois dans la soirée.', 'Erreur de prénom'),
  c('discret', 'Lance une rumeur absurde et sans méchanceté, et fais-la répéter par quelqu’un.', 'La rumeur'),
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
