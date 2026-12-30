// Toutes les règles du jeu. Les scores ne sont jamais stockés : ils se déduisent des cartes
// jouées, donc annuler une carte dans la vue MJ corrige tout le monde d'un coup.
export const DUREE_VOTE = 120e3, DUREE_PIEGE = 120e3, PTS_MISSION = 3, PTS_REFUS = 4, PTS_GRILLE = 1, PTS_ERREUR = 2;

export const FACULTES = {
  bouclier: { nom: 'Peau dure', texte: 'Le premier coup de feu que tu reçois ne te coûte rien.' },
  miroir: { nom: 'Ricochet', texte: 'Le premier coup de feu que tu reçois repart sur la personne qui a tiré.' },
  veinard: { nom: 'Bonne étoile', texte: 'Ta première carte Point gratuit vaut 2 points.' },
  sangfroid: { nom: 'Sang-froid', texte: 'Tu as 4 minutes pour refiler un piège, au lieu de 2.' },
};
// {X} est remplacé par le nom de la cible. etat() renvoie true (réussi), false (raté) ou null (en cours).
export const MISSIONS = {
  chute: { texte: 'Débrouille-toi pour que {X} perde au moins 1 point.', etat: (r, m, c, fin) => r.pertes[c] > 0 || (fin ? false : null) },
  rate: { texte: 'Débrouille-toi pour que {X} rate ou refuse au moins un défi.', etat: (r, m, c, fin) => r.rates[c] > 0 || (fin ? false : null) },
  ange: { texte: 'Aide {X} à réussir au moins un défi, sans jamais dire pourquoi.', etat: (r, m, c, fin) => r.reussis[c] > 0 || (fin ? false : null) },
  pisteur: { texte: 'Mets {X} sur la piste : il lui faut au moins 3 cartes trouvées.', etat: (r, m, c, fin) => r.trouvees[c] >= 3 || (fin ? false : null) },
  devant: { texte: 'Termine la soirée devant {X} au classement.', etat: (r, m, c, fin) => (fin ? r.scores[m] > r.scores[c] : null) },
  podium: { texte: 'Empêche {X} de finir dans les trois premières places.', etat: (r, m, c, fin) => (fin ? rang(r.scores, c) > 3 : null) },
  lanterne: { texte: 'Fais en sorte que {X} ne finisse pas en dernière place.', etat: (r, m, c, fin) => (fin ? Object.values(r.scores).some((s) => s < r.scores[c]) : null) },
  sniper: { texte: 'Tire toi-même un coup de feu sur {X}.', etat: (r, m, c, fin) => r.liens.has(`tir:${m}:${c}`) || (fin ? false : null) },
  patate: { texte: 'Refile un piège à {X}.', etat: (r, m, c, fin) => r.liens.has(`patate:${m}:${c}`) || (fin ? false : null) },
  claques: { texte: 'Fais en sorte que {X} se prenne au moins 2 coups de feu dans la soirée.', etat: (r, m, c, fin) => r.stats[c].recus >= 2 || (fin ? false : null) },
  garde: { texte: 'Protège {X} : aucun coup de feu ne doit l’atteindre de la soirée.', etat: (r, m, c, fin) => (r.stats[c].recus ? false : fin || null) },
  cadeau: { texte: 'Donne un distri-défi à {X} et fais-le-lui réussir.', etat: (r, m, c, fin) => r.liens.has(`distri:${m}:${c}`) || (fin ? false : null) },
  temoin: { texte: 'Fais valider un de tes défis par {X}.', etat: (r, m, c, fin) => r.liens.has(`temoin:${c}:${m}`) || (fin ? false : null) },
  parano: { texte: 'Pousse {X} à accuser quelqu’un à tort.', etat: (r, m, c, fin) => r.stats[c].erreurs > 0 || (fin ? false : null) },
  balance: { texte: 'Démasque {X} pendant un de ses défis secrets.', etat: (r, m, c, fin) => r.liens.has(`grille:${m}:${c}`) || (fin ? false : null) },
  fantome: { texte: 'Ne te fais jamais accuser par {X}, à tort ou à raison.', etat: (r, m, c, fin) => (r.liens.has(`accuse:${c}:${m}`) ? false : fin || null) },
};
// L'heure de fin peut être fixée à l'avance : la partie s'arrête toute seule quand elle passe.
export const estFinie = (pub, now) => !!pub.etat?.fin && now >= pub.etat.fin;
export const rang = (scores, id) => 1 + Object.values(scores).filter((s) => s > scores[id]).length;

// Une carte est « en main » tant que la personne doit encore agir. Un défi secret, à durée, ou déjà
// envoyé en validation est mis de côté : il n'empêche pas de taper un nouveau code.
export function bloque(p, moi) {
  if (p.ok || p.non) return false;
  if (p.type === 'tir') return p.j === moi && !p.cible;
  if (p.type === 'distri' && p.j === moi && !p.cible) return true;
  const aFaire = (p.type === 'defi' && p.j === moi) || (p.type === 'distri' && p.cible === moi && !!p.acc);
  return aFaire && !p.fait && !p.duree;
}
export const secretEnCours = (p, id, now) => p.type === 'discret' && p.j === id && !p.ok && !p.non && !['gagne', 'perdu'].includes(etatVote(p, now).etat);
/** Chrono d'un défi à durée : null sans durée, sinon { parti, reste }. */
export const etatChrono = (p, now) => (p.duree ? { parti: !!p.dep, reste: p.dep ? Math.max(0, p.dep + p.duree * 6e4 - now) : p.duree * 6e4 } : null);
const plat = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/** Vrai si la consigne cite un prénom qu'on retrouve dans le pseudo : on ne se vise pas soi-même. */
export function parleDe(texte = '', pseudo = '') {
  const mots = new Set(plat(pseudo).split(/[^a-z0-9]+/).filter((m) => m.length > 2));
  return [...texte.matchAll(/([.!?]\s+)?(\p{Lu}[\p{L}]+)/gu)].some((m) => m.index && !m[1] && mots.has(plat(m[2])));
}
export const HASARD = /\{hasard\}/gi;

export const quorum = (base) => Math.max(1, Math.ceil(base / 2));

// Le vote se clôt dès que la moitié des autres joueurs a voté, ou au bout de 2 minutes.
export function etatVote(p, now) {
  if (!p.vt) return { etat: 'repos' };
  const fin = p.vt + DUREE_VOTE, q = quorum(p.base ?? 1);
  const votes = Object.values(p.votes ?? {}).filter((v) => v.t >= p.vt && v.t <= fin).sort((a, b) => a.t - b.t);
  let oui = 0, non = 0;
  for (const v of votes) {
    v.v ? oui++ : non++;
    if (oui + non >= q && oui !== non) return { etat: oui > non ? 'gagne' : 'perdu', oui, non, q, t: v.t };
  }
  if (now < fin) return { etat: 'ouvert', oui, non, q, fin };
  return oui + non >= q ? { etat: 'perdu', oui, non, q, t: fin } : { etat: 'nul', oui, non, q, t: fin };
}

export function etatPiege(p, now, secrets = {}) {
  const passes = Object.values(p.passes ?? {}).sort((a, b) => a.t - b.t);
  const der = passes.at(-1);
  if (!der) return null;
  const fin = der.t + DUREE_PIEGE * (secrets[der.j]?.faculte === 'sangfroid' ? 2 : 1);
  return { passes, porteur: der.j, fin, explose: now >= fin, n: passes.length };
}

export function calculer(pub, maintenant) {
  const joueurs = pub.joueurs ?? {}, ids = Object.keys(joueurs), secrets = pub.secrets ?? {}, fini = estFinie(pub, maintenant);
  const now = fini ? Math.min(maintenant, pub.etat.fin) : maintenant;
  const zero = () => Object.fromEntries(ids.map((i) => [i, 0]));
  const r = { scores: zero(), pertes: zero(), rates: zero(), reussis: zero(), trouvees: zero(), journal: [], missions: {}, liens: new Set(), fini };
  const lien = (genre, de, a) => r.liens.add(`${genre}:${de}:${a}`); // qui a fait quoi à qui, pour les missions
  r.stats = Object.fromEntries(ids.map((i) => [i, { cartes: 0, defis: 0, tirs: 0, recus: 0, refiles: 0, temoin: 0, erreurs: 0 }]));
  const stat = (id, k) => { if (r.stats[id]) r.stats[id][k]++; };
  const plus = (id, d) => { if (id in r.scores) { r.scores[id] += d; if (d < 0) r.pertes[id] -= d; } };
  const note = (id, t, genre, qui, texte, d = 0, avec) => r.journal.push({ id, t, genre, qui, texte, d, avec });
  const nom = (i) => joueurs[i]?.nom ?? 'Quelqu’un';
  const par = (p) => (p.temoin ? `, témoin : ${nom(p.temoin)}` : '');
  const prises = Object.entries(pub.prises ?? {}).map(([code, p]) => ({ code, ...p, ...(p.grille ? { non: p.grille.t } : {}) })).sort((a, b) => a.t - b.t);
  const chance = {};

  for (const p of prises) {
    const n = p.pts ?? 1;
    if (p.ok && p.temoin) { stat(p.temoin, 'temoin'); lien('temoin', p.temoin, p.type === 'distri' ? p.cible : p.j); }
    if (p.ok && p.type === 'distri') lien('distri', p.j, p.cible);
    if (p.type !== 'piege' && p.j in r.trouvees) r.trouvees[p.j]++;
    // Refuser ou abandonner coûte des points ; tenter et rater n'en coûte pas.
    if (p.non && p.aba) plus(p.type === 'distri' && p.cible ? p.cible : p.j, -PTS_REFUS);
    const cout = p.aba ? -PTS_REFUS : 0, rate = p.aba ? 'abandonne' : 'rate';
    if (p.type === 'point') {
      const d = secrets[p.j]?.faculte === 'veinard' && !chance[p.j] ? n + 1 : n;
      chance[p.j] = 1; plus(p.j, d);
      note(p.code, p.t, 'point', p.j, `${nom(p.j)} trouve un point gratuit`, d);
    } else if (p.type === 'defi' && p.duel && p.vise && p.ok) {
      // duel : les points vont à qui gagne, et perdre ne coûte rien
      const g = p.gagnant ?? p.j, x = g === p.j ? p.vise : p.j; plus(g, n);
      if (p.j in r.scores) (g === p.j ? r.reussis : r.rates)[p.j]++;
      note(p.code, p.ok, 'defi', g, `${nom(g)} gagne son duel contre ${nom(x)}`, n, x);
    } else if (p.type === 'defi') {
      if (p.ok) { plus(p.j, n); if (p.j in r.reussis) r.reussis[p.j]++; note(p.code, p.ok, 'defi', p.j, `${nom(p.j)} réussit un défi${par(p)}`, n); }
      if (p.non) { if (p.j in r.rates) r.rates[p.j]++; note(p.code, p.non, 'defi', p.j, `${nom(p.j)} ${rate} un défi`, cout); }
    } else if (p.type === 'distri') {
      for (const [k, t] of Object.entries(p.refus ?? {})) { plus(k, -PTS_REFUS); if (k in r.rates) r.rates[k]++; note(p.code + k, t, 'distri', k, `${nom(k)} refuse le défi lancé par ${nom(p.j)}`, -PTS_REFUS, p.j); }
      if (p.ok) { plus(p.j, n); if (!p.seul) plus(p.cible, n); if (p.cible in r.reussis) r.reussis[p.cible]++; note(p.code, p.ok, 'distri', p.seul ? p.j : p.cible, `${nom(p.cible)} réussit le défi lancé par ${nom(p.j)}${par(p)}`, n, p.seul ? p.cible : p.j); }
      if (p.non && !p.cible) { if (p.j in r.rates) r.rates[p.j]++; note(p.code, p.non, 'distri', p.j, `${nom(p.j)} garde un distri-défi pour soi`, cout); }
      else if (p.non) { if (p.cible in r.rates) r.rates[p.cible]++; note(p.code, p.non, 'distri', p.cible, `${nom(p.cible)} ${rate} le défi lancé par ${nom(p.j)}`, cout, p.j); }
    } else if (p.type === 'discret') {
      const v = etatVote(p, now), g = p.grille;
      if (g) { lien('grille', g.j, p.j); lien('accuse', g.j, p.j); plus(g.j, PTS_GRILLE); if (p.j in r.rates) r.rates[p.j]++; note(p.code, g.t, 'grille', g.j, `${nom(g.j)} grille ${nom(p.j)} en plein défi secret`, PTS_GRILLE, p.j); }
      else if (p.non) { if (p.j in r.rates) r.rates[p.j]++; note(p.code, p.non, 'discret', p.j, `${nom(p.j)} ${rate} un défi secret`, cout); }
      else if (p.ok) { plus(p.j, n); if (p.j in r.reussis) r.reussis[p.j]++; note(p.code, p.ok, 'discret', p.j, `${nom(p.j)} réussit un défi secret`, n); }
      else if (v.etat === 'gagne') { plus(p.j, n); if (p.j in r.reussis) r.reussis[p.j]++; note(p.code, v.t, 'discret', p.j, `${nom(p.j)} réussit un défi secret`, n); }
      else if (v.etat === 'perdu') { if (p.j in r.rates) r.rates[p.j]++; note(p.code, v.t, 'discret', p.j, `Défi secret refusé au vote pour ${nom(p.j)}`); }
    } else if (p.type === 'piege') {
      const e = etatPiege(p, now, secrets);
      if (!e) continue;
      for (const x of new Set(e.passes.map((y) => y.j))) if (x in r.trouvees) r.trouvees[x]++;
      e.passes.slice(0, -1).forEach((x, i) => { stat(x.j, 'refiles'); lien('patate', x.j, e.passes[i + 1].j); });
      if (e.explose) { plus(e.porteur, -n); note(p.code, e.fin, 'piege', e.porteur, `Le piège se referme sur ${nom(e.porteur)}`, -n); }
    }
  }
  const vus = {};
  for (const p of prises.filter((x) => x.type === 'tir' && x.cible && x.tt).sort((a, b) => a.tt - b.tt)) {
    const n = p.pts ?? 1, f = vus[p.cible] ? null : secrets[p.cible]?.faculte;
    vus[p.cible] = 1; lien('tir', p.j, p.cible); stat(p.j, 'tirs'); stat(p.cible, 'recus');
    if (f === 'bouclier') note(p.code, p.tt, 'tir', p.cible, `${nom(p.j)} tire sur ${nom(p.cible)}… qui a la peau dure`, 0, p.j);
    else if (f === 'miroir') { plus(p.j, -n); note(p.code, p.tt, 'tir', p.j, `${nom(p.j)} tire sur ${nom(p.cible)}… ricochet !`, -n, p.cible); }
    else { plus(p.cible, -n); note(p.code, p.tt, 'tir', p.cible, `${nom(p.j)} tire sur ${nom(p.cible)}`, -n, p.j); }
  }
  for (const [id, a] of Object.entries(pub.accus ?? {})) { lien('accuse', a.de, a.cible); stat(a.de, 'erreurs'); plus(a.de, -PTS_ERREUR); note(id, a.t, 'erreur', a.de, `${nom(a.de)} soupçonne ${nom(a.cible)} à tort`, -PTS_ERREUR, a.cible); }
  for (const [id, b] of Object.entries(pub.bonus ?? {})) { plus(b.j, b.d); note(id, b.t, 'mj', b.j, b.d > 0 ? `Le MJ récompense ${nom(b.j)}` : `Le MJ sanctionne ${nom(b.j)}`, b.d); }

  // Missions secrètes : jugées sur les scores d'avant missions, comptées seulement à la fin.
  for (const [id, s] of Object.entries(secrets)) {
    if (!joueurs[id] || !joueurs[s.cible] || !MISSIONS[s.mission]) continue;
    r.missions[id] = { ...s, texte: MISSIONS[s.mission].texte.replaceAll('{X}', nom(s.cible)), etat: MISSIONS[s.mission].etat(r, id, s.cible, fini) };
  }
  for (const i of ids) { r.stats[i].cartes = r.trouvees[i] - (fini ? 0 : prises.filter((p) => secretEnCours(p, i, now)).length); /* un défi secret en cours ne se devine pas au compteur */ r.stats[i].defis = r.reussis[i]; }
  if (fini) for (const [id, m] of Object.entries(r.missions)) if (m.etat) r.scores[id] += PTS_MISSION;
  r.classement = ids.map((id) => ({ id, ...joueurs[id], pts: r.scores[id], rang: rang(r.scores, id) })).sort((a, b) => b.pts - a.pts || a.nom.localeCompare(b.nom));
  if (fini) r.titres = titres(r);
  r.journal.sort((a, b) => b.t - a.t);
  r.prises = prises; r.now = now;
  return r;
}

const plur = (n, m) => `${n} ${m.split(' ').map((x) => x + (n > 1 ? 's' : '')).join(' ')}`;
const TITRES = {
  defis: ['Cœur vaillant', (n) => plur(n, 'défi réussi')], refiles: ['Patate chaude', (n) => plur(n, 'piège refilé')], tirs: ['Fine gâchette', (n) => plur(n, 'coup tiré')],
  recus: ['Cible préférée', (n) => plur(n, 'coup reçu')], temoin: ['Œil de lynx', (n) => plur(n, 'témoignage')], cartes: ['Flair de marmotte', (n) => plur(n, 'carte trouvée')],
};
/** Un titre par joueur : d'abord les meilleurs de chaque catégorie, puis ce que chacun a fait de mieux. */
function titres(r) {
  const o = {}, max = Object.fromEntries(Object.keys(TITRES).map((k) => [k, Math.max(0, ...Object.values(r.stats).map((s) => s[k]))]));
  const essais = r.classement.flatMap((j) => Object.keys(TITRES).map((k, i) => ({ id: j.id, k, n: r.stats[j.id][k], part: max[k] ? r.stats[j.id][k] / max[k] : 0, i }))).filter((x) => x.n).sort((a, b) => b.part - a.part || a.i - b.i);
  const pris = new Set();
  for (const e of essais) if (!o[e.id] && !pris.has(e.k)) { o[e.id] = e; pris.add(e.k); }
  for (const e of essais) o[e.id] ??= e;
  return Object.fromEntries(r.classement.map((j) => { const e = o[j.id]; return [j.id, e ? { titre: TITRES[e.k][0], detail: TITRES[e.k][1](e.n) } : { titre: 'Piste tranquille', detail: 'aucune carte trouvée' }]; }));
}
export const resume = (s) => `${plur(s.cartes, 'carte')}, ${plur(s.defis, 'défi')}`;
