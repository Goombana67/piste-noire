// Toutes les règles du jeu. Les scores ne sont jamais stockés : ils se déduisent des cartes
// jouées, donc annuler une carte dans la vue MJ corrige tout le monde d'un coup.
export const DUREE_VOTE = 120e3, DUREE_PIEGE = 120e3, PTS_MISSION = 3;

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
  jumeau: { texte: 'Termine avec 2 points d’écart maximum avec {X}.', etat: (r, m, c, fin) => (fin ? Math.abs(r.scores[m] - r.scores[c]) <= 2 : null) },
};
export const rang = (scores, id) => 1 + Object.values(scores).filter((s) => s > scores[id]).length;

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
  const joueurs = pub.joueurs ?? {}, ids = Object.keys(joueurs), secrets = pub.secrets ?? {}, fini = !!pub.etat?.fin;
  const now = fini ? Math.min(maintenant, pub.etat.fin) : maintenant;
  const zero = () => Object.fromEntries(ids.map((i) => [i, 0]));
  const r = { scores: zero(), pertes: zero(), rates: zero(), reussis: zero(), trouvees: zero(), journal: [], missions: {} };
  const plus = (id, d) => { if (id in r.scores) { r.scores[id] += d; if (d < 0) r.pertes[id] -= d; } };
  const note = (id, t, genre, qui, texte, d = 0, avec) => r.journal.push({ id, t, genre, qui, texte, d, avec });
  const nom = (i) => joueurs[i]?.nom ?? 'Quelqu’un';
  const prises = Object.entries(pub.prises ?? {}).map(([code, p]) => ({ code, ...p })).sort((a, b) => a.t - b.t);
  const chance = {};

  for (const p of prises) {
    const n = p.pts ?? 1;
    if (p.type !== 'piege' && p.j in r.trouvees) r.trouvees[p.j]++;
    if (p.type === 'point') {
      const d = secrets[p.j]?.faculte === 'veinard' && !chance[p.j] ? n + 1 : n;
      chance[p.j] = 1; plus(p.j, d);
      note(p.code, p.t, 'point', p.j, `${nom(p.j)} trouve un point gratuit`, d);
    } else if (p.type === 'defi') {
      if (p.ok) { plus(p.j, n); if (p.j in r.reussis) r.reussis[p.j]++; note(p.code, p.ok, 'defi', p.j, `${nom(p.j)} réussit un défi`, n); }
      if (p.non) { if (p.j in r.rates) r.rates[p.j]++; note(p.code, p.non, 'defi', p.j, `${nom(p.j)} rate un défi`); }
    } else if (p.type === 'distri') {
      for (const [k, t] of Object.entries(p.refus ?? {})) { if (k in r.rates) r.rates[k]++; note(p.code + k, t, 'distri', k, `${nom(k)} refuse le défi lancé par ${nom(p.j)}`, 0, p.j); }
      if (p.ok) { plus(p.j, n); plus(p.cible, n); if (p.cible in r.reussis) r.reussis[p.cible]++; note(p.code, p.ok, 'distri', p.cible, `${nom(p.cible)} réussit le défi lancé par ${nom(p.j)}`, n, p.j); }
      if (p.non) { if (p.cible in r.rates) r.rates[p.cible]++; note(p.code, p.non, 'distri', p.cible, `${nom(p.cible)} rate le défi lancé par ${nom(p.j)}`, 0, p.j); }
    } else if (p.type === 'discret') {
      const v = etatVote(p, now);
      if (p.non) { if (p.j in r.rates) r.rates[p.j]++; note(p.code, p.non, 'discret', p.j, `${nom(p.j)} abandonne un défi discret`); }
      else if (v.etat === 'gagne') { plus(p.j, n); if (p.j in r.reussis) r.reussis[p.j]++; note(p.code, v.t, 'discret', p.j, `${nom(p.j)} réussit un défi discret`, n); }
      else if (v.etat === 'perdu') { if (p.j in r.rates) r.rates[p.j]++; note(p.code, v.t, 'discret', p.j, `Défi discret refusé au vote pour ${nom(p.j)}`); }
    } else if (p.type === 'piege') {
      const e = etatPiege(p, now, secrets);
      if (!e) continue;
      for (const x of new Set(e.passes.map((y) => y.j))) if (x in r.trouvees) r.trouvees[x]++;
      if (e.explose) { plus(e.porteur, -n); note(p.code, e.fin, 'piege', e.porteur, `Le piège se referme sur ${nom(e.porteur)}`, -n); }
    }
  }
  const vus = {};
  for (const p of prises.filter((x) => x.type === 'tir' && x.cible && x.tt).sort((a, b) => a.tt - b.tt)) {
    const n = p.pts ?? 1, f = vus[p.cible] ? null : secrets[p.cible]?.faculte;
    vus[p.cible] = 1;
    if (f === 'bouclier') note(p.code, p.tt, 'tir', p.cible, `${nom(p.j)} tire sur ${nom(p.cible)}… qui a la peau dure`, 0, p.j);
    else if (f === 'miroir') { plus(p.j, -n); note(p.code, p.tt, 'tir', p.j, `${nom(p.j)} tire sur ${nom(p.cible)}… ricochet !`, -n, p.cible); }
    else { plus(p.cible, -n); note(p.code, p.tt, 'tir', p.cible, `${nom(p.j)} tire sur ${nom(p.cible)}`, -n, p.j); }
  }
  for (const [id, b] of Object.entries(pub.bonus ?? {})) { plus(b.j, b.d); note(id, b.t, 'mj', b.j, b.d > 0 ? `Le MJ récompense ${nom(b.j)}` : `Le MJ sanctionne ${nom(b.j)}`, b.d); }

  // Missions secrètes : jugées sur les scores d'avant missions, comptées seulement à la fin.
  for (const [id, s] of Object.entries(secrets)) {
    if (!joueurs[id] || !joueurs[s.cible] || !MISSIONS[s.mission]) continue;
    r.missions[id] = { ...s, texte: MISSIONS[s.mission].texte.replaceAll('{X}', nom(s.cible)), etat: MISSIONS[s.mission].etat(r, id, s.cible, fini) };
  }
  r.avantMissions = { ...r.scores };
  if (fini) for (const [id, m] of Object.entries(r.missions)) if (m.etat) r.scores[id] += PTS_MISSION;
  r.classement = ids.map((id) => ({ id, ...joueurs[id], pts: r.scores[id], rang: rang(r.scores, id) })).sort((a, b) => b.pts - a.pts || a.nom.localeCompare(b.nom));
  r.journal.sort((a, b) => b.t - a.t);
  r.prises = prises; r.now = now;
  return r;
}
