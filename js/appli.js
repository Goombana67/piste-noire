import { html, render, nothing } from '../vendor/lit-html.js';
import { unsafeHTML } from '../vendor/directives/unsafe-html.js';
import { Reseau, TS, empreinte } from './reseau.js';
import { calculer, etatVote, etatPiege, MISSIONS, FACULTES, PTS_MISSION, PTS_REFUS, PTS_GRILLE, PTS_ERREUR, DUREE_VOTE, HASARD, avecSeuil, bloque, secretEnCours, etatChrono, parleDe, resume } from './logique.js';
import { TYPES, REGLES, nouvelleCle, paquetInitial } from './paquet.js';
import { avatar, avatarHasard, affiche, balise, picto, PIECES, PIECES_NOMS, FONDS } from './dessins.js';
import { son, toast, confettis } from './effets.js';
import { vueMJ } from './mj.js';

const LS = { lire: (k) => { try { return localStorage.getItem('pn:' + k); } catch { return null; } }, ecrire: (k, v) => { try { v == null ? localStorage.removeItem('pn:' + k) : localStorage.setItem('pn:' + k, v); } catch { /* navigation privée */ } } };
const racine = document.getElementById('appli');
racine.textContent = '';
export const svg = (s) => unsafeHTML(s);
const AFFICHE = affiche();

export const S = { cle: null, secret: null, moi: null, ecran: 'accueil', onglet: 'jouer', mj: false, r: null, code: '', pin: '', nom: '', av: avatarHasard(), piece: 't', choix: null, revele: null, ignore: new Set(), occupe: false, erreur: '', confirme: null };
export let net;
export const pub = () => net.pub;
export const nomDe = (id) => pub().joueurs?.[id]?.nom ?? 'Quelqu’un';
export const avDe = (id) => svg(avatar(pub().joueurs?.[id]?.av));
export const chrono = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
export const points = (n) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n)}`;
export const pluriel = (n, m) => `${n} ${m}${Math.abs(n) > 1 ? 's' : ''}`;

/** Lance une écriture en évitant le double appui, et prévient si le réseau lâche. */
export async function agir(f) {
  if (S.occupe) return;
  S.occupe = true; dessiner();
  try { return await f(); } catch (e) { toast(e.message === 'refus' ? 'La base refuse l’accès. Préviens le MJ.' : 'Pas de réseau. Réessaie dans un instant.', 'mal'); son.mal(); } finally { S.occupe = false; dessiner(); }
}
/** Bouton à deux appuis pour ce qui ne se rattrape pas facilement. */
export function sur(cle, f) {
  if (S.confirme === cle) { S.confirme = null; f(); } else { S.confirme = cle; clearTimeout(S._c); S._c = setTimeout(() => { S.confirme = null; dessiner(); }, 3500); }
  dessiner();
}

/* ---------- arrivée ---------- */
const accueil = () => html`<main class="accueil">${svg(AFFICHE)}
  <div class="titre"><h1>Piste<br>Noire</h1><p>Le jeu du Nouvel An</p></div>
  <div class="bas">
    <button class="btn" @click=${() => aller('pin')}>Créer mon profil</button>
    ${Object.keys(pub().joueurs ?? {}).length ? html`<button class="btn clair" @click=${() => aller('retour')}>J’ai déjà un profil</button>` : nothing}
  </div></main>`;

function aller(e) { S.ecran = e; S.pin = ''; S.erreur = ''; dessiner(); if (e === 'pin' || e === 'retour-pin') setTimeout(() => document.getElementById('pin')?.focus(), 60); }
const etapes = (n) => html`<div class="etapes" aria-label="Étape ${n} sur 3">${[1, 2, 3].map((i) => html`<i class=${i <= n ? 'on' : ''}></i>`)}</div>`;
const retour = (e) => html`<button class="retour" aria-label="Retour" @click=${() => aller(e)}><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;

function saisirPin(e, fini) {
  S.pin = e.target.value.replace(/\D/g, '').slice(0, 4); e.target.value = S.pin; S.erreur = ''; dessiner();
  if (S.pin.length === 4) setTimeout(fini, 160);
}
const champPin = (fini) => html`<label class="cases pin ${S.erreur ? 'non' : ''}"><input id="pin" inputmode="numeric" pattern="[0-9]*" autocomplete="off" maxlength="4" aria-label="Code PIN à 4 chiffres" .value=${S.pin} @input=${(e) => saisirPin(e, fini)}>
  ${[0, 1, 2, 3].map((i) => html`<b class=${S.pin.length === i ? 'ici' : ''}>${S.pin[i] ? '•' : ''}</b>`)}</label><p class="erreur" role="alert">${S.erreur}</p>`;

const ecranPin = () => html`<main class="etape">${retour('accueil')}${etapes(1)}<h1>Choisis ton code</h1><p>Quatre chiffres, pour retrouver ton profil sur n’importe quel téléphone.</p>${champPin(() => { S.pinOk = S.pin; aller('nom'); setTimeout(() => document.getElementById('nom')?.focus(), 60); })}</main>`;

function validerNom(e) {
  e?.preventDefault(); const n = S.nom.trim();
  if (!n) { S.erreur = 'Il te faut un nom.'; return dessiner(); }
  if (Object.values(pub().joueurs ?? {}).some((j) => j.nom.toLowerCase() === n.toLowerCase())) { S.erreur = 'Ce nom est déjà pris.'; return dessiner(); }
  S.nom = n; aller('avatar');
}
const ecranNom = () => html`<main class="etape">${retour('pin')}${etapes(2)}<h1>On t’appelle comment ?</h1><p>Ton prénom ou un pseudo que tout le monde reconnaîtra.</p>
  <form @submit=${validerNom}><input id="nom" class="champ" maxlength="14" autocomplete="off" aria-label="Nom ou pseudo" .value=${S.nom} @input=${(e) => { S.nom = e.target.value; S.erreur = ''; dessiner(); }}><p class="erreur" role="alert">${S.erreur}</p><button class="btn">Continuer</button></form></main>`;

const tourner = (k, d) => { const n = PIECES[k].length; S.av = { ...S.av, [k]: (S.av[k] + d + n) % n }; son.tic(); dessiner(); };
export const atelier = (fini, libelle) => html`<div class="atelier"><div class="miroir" style="background:${FONDS[S.av.f]}">${svg(avatar(S.av, false))}<button class="de" aria-label="Au hasard" @click=${() => { S.av = avatarHasard(); son.tic(); dessiner(); }}><svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5" fill="currentColor"/><g fill="#fff"><circle cx="8" cy="8" r="1.800"/><circle cx="16" cy="8" r="1.800"/><circle cx="12" cy="12" r="1.800"/><circle cx="8" cy="16" r="1.800"/><circle cx="16" cy="16" r="1.800"/></g></svg></button></div>
  ${Object.keys(PIECES_NOMS).map((k) => html`<div class="reglage"><button aria-label="${PIECES_NOMS[k]} précédente" @click=${() => tourner(k, -1)}>‹</button><span><small>${PIECES_NOMS[k]}</small>${PIECES[k][S.av[k]].nom}</span><button aria-label="${PIECES_NOMS[k]} suivante" @click=${() => tourner(k, 1)}>›</button></div>`)}
  <div class="fonds" role="group" aria-label="Couleur">${FONDS.map((c, i) => html`<button style="background:${c}" class=${i === S.av.f ? 'on' : ''} aria-label="Couleur ${i + 1}" @click=${() => { S.av = { ...S.av, f: i }; dessiner(); }}></button>`)}</div>
  <button class="btn" ?disabled=${S.occupe} @click=${fini}>${libelle}</button></div>`;
const ecranAvatar = () => html`<main class="etape">${retour('nom')}${etapes(3)}<h1>Ta plus belle tête</h1>${atelier(creer, 'C’est moi !')}</main>`;

const creer = () => agir(async () => {
  const id = nouvelleCle(8);
  await net.poser(`public/joueurs/${id}`, { nom: S.nom.trim(), av: S.av, pin: await empreinte(S.cle, id, S.pinOk), t: TS });
  S.moi = id; LS.ecrire('moi:' + S.cle, id); S.ecran = 'jeu'; son.bien(); confettis();
});

const ecranRetour = () => html`<main class="etape">${retour('accueil')}<h1>C’est toi, là ?</h1><div class="grille">${Object.entries(pub().joueurs ?? {}).map(([id, j]) => html`<button class="tuile" @click=${() => { S.qui = id; aller('retour-pin'); }}>${svg(avatar(j.av))}<span>${j.nom}</span></button>`)}</div></main>`;
const ecranRetourPin = () => html`<main class="etape">${retour('retour')}<div class="grand-av">${avDe(S.qui)}</div><h1>Salut ${nomDe(S.qui)}</h1><p>Tape ton code à 4 chiffres.</p>${champPin(async () => {
  const j = pub().joueurs?.[S.qui], h = await empreinte(S.cle, S.qui, S.pin);
  if (!j) return aller('retour');
  if (!j.pin) await agir(() => net.poser(`public/joueurs/${S.qui}/pin`, h));
  else if (j.pin !== h) { S.pin = ''; S.erreur = 'Ce n’est pas le bon code.'; son.mal(); return dessiner(); }
  S.moi = S.qui; LS.ecrire('moi:' + S.cle, S.moi); S.ecran = 'jeu'; dessiner();
})}</main>`;

/* ---------- salon d'attente ---------- */
const salon = () => { const js = Object.entries(pub().joueurs ?? {}); return html`<main class="salon"><header class="bandeau"><div class="grand-av">${avDe(S.moi)}</div><h1>Prêt au départ, ${nomDe(S.moi)}</h1><p>Le MJ ouvrira les pistes. Garde cette page sous la main.</p></header>
  <section class="corps"><h2>${pluriel(js.length, 'inscrit')} au chalet</h2><div class="grille">${js.map(([, j]) => html`<div class="tuile">${svg(avatar(j.av))}<span>${j.nom}</span></div>`)}</div>
  <button class="lien" @click=${() => { S.av = { ...pub().joueurs[S.moi].av }; for (const k in PIECES) S.av[k] ??= 0; S.ecran = 'retouche'; dessiner(); }}>Modifier mon avatar</button></section></main>`; };
const retouche = () => html`<main class="etape">${retour('jeu')}<h1>Ta plus belle tête</h1>${atelier(() => agir(async () => { await net.poser(`public/joueurs/${S.moi}/av`, S.av); S.ecran = 'jeu'; }), 'Enregistrer')}</main>`;

/* ---------- jouer ---------- */
async function jouerCode(e) {
  e?.preventDefault(); const code = S.code; if (code.length !== 4 || S.occupe) return;
  await agir(async () => {
    const carte = await net.lire('cartes/' + code);
    if (!carte || !TYPES[carte.type]) return rater('Ce code n’existe pas. Vérifie les lettres.');
    let p = pub().prises?.[code];
    // un piège déjà en circulation passe toujours, sinon on ne pourrait plus le refiler
    const main = S.r.prises.find((x) => bloque(x, S.moi));
    if (main && main.code !== code && p?.type !== 'piege') return rater(`Termine d’abord « ${main.nom || TYPES[main.type].nom} ».`);
    if (!p) {
      if (parleDe(carte.texte, nomDe(S.moi))) return rater('Cette carte n’est pas pour toi. Remets-la où tu l’as trouvée.');
      const autres = Object.keys(pub().joueurs).filter((i) => i !== S.moi), sort = carte.texte?.match(HASARD) && autres.length ? autres[Math.floor(Math.random() * autres.length)] : null;
      if (carte.texte) carte.texte = carte.texte.replace(HASARD, sort ? nomDe(sort) : 'quelqu’un');
      const base = { ...(carte.don ? { don: carte.don } : {}), ...(carte.duel ? { duel: true } : {}), ...(carte.seul ? { seul: true } : {}), ...(carte.choix ? { choix: carte.choix } : {}), ...(sort ? { vise: sort } : {}), ...(carte.duree ? { duree: carte.duree } : {}), type: carte.type, pts: carte.pts ?? 1, j: S.moi, t: TS, ...(carte.texte ? { texte: carte.texte } : {}), ...(carte.nom ? { nom: carte.nom } : {}), ...(carte.type === 'piege' ? { passes: { 0: { j: S.moi, t: TS } } } : {}) };
      const r = await net.prendre('public/prises/' + code, base);
      if (!r.pris) return reveler(code, r.v);
      p = r.v;
    }
    if (p.type !== 'piege') return rater(p.j === S.moi ? 'Tu as déjà joué cette carte.' : `${nomDe(p.j)} a déjà pris cette carte.`);
    const et = etatPiege(p, net.now(), pub().secrets);
    if (et.explose) return rater('Ce piège s’est déjà refermé.');
    if (et.passes.some((x) => x.j === S.moi)) return rater('Tu connais déjà ce piège. Trouve quelqu’un d’autre !');
    const r = await net.prendre(`public/prises/${code}/passes/${et.n}`, { j: S.moi, t: TS });
    if (r.pris) return rater('Quelqu’un vient de le taper avant toi. Ouf !');
    reveler(code, { ...p, refile: et.porteur });
  });
}
function rater(m) { S.erreur = m; son.mal(); dessiner(); }
function reveler(code, p) {
  S.code = ''; S.erreur = ''; S.revele = { code, ...p }; document.activeElement?.blur();
  if (p.type === 'piege') son.mal(); else { son.bien(); if (p.type === 'point') confettis(); }
}
const enonce = (p) => html`<div>${p.nom ? html`<p class="intitule">${p.nom}</p>` : nothing}<p class="consigne">${p.j === S.moi && p.don ? p.don : p.texte}</p>${p.option ? html`<p><b>Choix : ${p.option}, ${pluriel(p.pts, 'point')}</b></p>` : nothing}</div>`;
const maj = (code, v) => net.patch(Object.fromEntries(Object.entries(v).map(([k, x]) => [`prises/${code}/${k}`, x])));

const CHUT = 'Ne dis à personne que c’est un défi avant de l’avoir fini.';
const duree = (m) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60}` : ''}`);
function revelation() {
  const p = S.revele, T = TYPES[p.type], veinard = p.type === 'point' && S.r.journal.find((x) => x.id === p.code);
  const fermer = () => { S.revele = null; dessiner(); };
  const b = { tir: ['Choisir ma cible', () => { S.choix = { code: p.code, type: 'tir' }; fermer(); }], distri: ['Choisir à qui le donner', () => { S.choix = { code: p.code, type: 'distri' }; fermer(); }], point: ['Merci !', fermer], piege: ['Vite, je le refile', fermer] }[p.type] ?? ['C’est noté', fermer];
  return html`<div class="revele t-${p.type}" role="dialog" aria-modal="true" aria-label=${T.nom}><div class="dedans">${svg(balise(p.type))}${p.nom ? html`<p class="genre">${T.nom}, ${p.choix ? `${p.choix.map((o) => o.pts).join(' ou ')} points` : pluriel(p.pts, 'point')}</p>` : nothing}<h1>${p.nom || T.nom}</h1>
    ${p.type === 'point' ? html`<p class="gros">${points(veinard?.d ?? p.pts)}</p>` : nothing}
    ${p.type === 'piege' ? html`${p.refile ? html`<p class="consigne">${nomDe(p.refile)} vient de te piéger.</p>` : nothing}<p class="code-geant">${p.code}</p>` : nothing}
    ${p.vise ? html`<div class="sort">${avDe(p.vise)}<b>Le sort a choisi ${nomDe(p.vise)}</b></div>` : nothing}${p.texte ? html`<p class="consigne">${p.don || p.texte}</p>` : nothing}${p.type === 'discret' ? html`<p class="chut">${CHUT}</p>` : nothing}${p.duree ? html`<p><b>Durée : ${duree(p.duree)}.</b> Lance le chrono quand tu commences.</p>` : nothing}<p>${p.duel && p.vise ? `Si tu gagnes, les ${p.pts} points sont pour toi. Si tu perds, ils vont à ${nomDe(p.vise)}. Abandonner coûte ${PTS_REFUS} points.` : p.seul ? T.aide.replace('vous gagnez 1 point chacun', `tu gagnes ${pluriel(p.pts, 'point')}`) : T.aide}</p></div><button class="btn clair" @click=${b[1]}>${b[0]}</button></div>`;
}

const choisir = () => {
  const { code, type } = S.choix; if (type === 'griller') return griller();
  const p = pub().prises?.[code]; if (!p) return nothing;
  if (type === 'temoin') return p.ok || p.non ? nothing : choisirTemoin({ code, ...p });
  const js = S.r.classement.filter((j) => j.id !== S.moi && !p.refus?.[j.id] && !(type === 'distri' && (j.id === p.vise || parleDe(p.texte, j.nom))));
  return feuille(type === 'tir' ? 'Sur qui tu tires ?' : 'À qui tu donnes ce défi ?', html`${p.texte ? enonce(p) : nothing}<div class="grille">${js.map((j) => html`<button class="tuile" ?disabled=${S.occupe} @click=${() => agir(async () => {
    await maj(code, type === 'tir' ? { cible: j.id, tt: TS } : { cible: j.id }); S.choix = null; type === 'tir' ? son.mal() : toast(`Défi envoyé à ${j.nom}.`);
  })}>${svg(avatar(j.av))}<span>${j.nom}</span><small>${j.pts} pt${Math.abs(j.pts) > 1 ? 's' : ''}</small></button>`)}</div>${js.length ? nothing : html`<p>Plus personne à choisir.</p>`}`, () => { S.choix = null; dessiner(); });
};
export const feuille = (titre, corps, fermer) => html`<div class="voile" @click=${(e) => e.target === e.currentTarget && fermer?.()}><div class="feuille" role="dialog" aria-modal="true" aria-label=${titre}><div class="tete"><h2>${titre}</h2>${fermer ? html`<button class="croix" aria-label="Fermer" @click=${fermer}>×</button>` : nothing}</div>${corps}</div></div>`;

const offre = (p) => feuille(`${nomDe(p.j)} te lance un défi`, html`<div class="duo">${avDe(p.j)}${svg(balise('distri'))}${avDe(S.moi)}</div>${enonce(p)}<p>Si tu le réussis, ${p.seul ? `${nomDe(p.j)} gagne ${pluriel(p.pts, 'point')}` : `vous gagnez ${pluriel(p.pts, 'point')} chacun`}. Si tu refuses ou abandonnes, tu perds ${PTS_REFUS} points.</p>
  <div class="paire"><button class="btn clair" ?disabled=${S.occupe} @click=${() => sur('refus' + p.code, () => agir(() => maj(p.code, { [`refus/${S.moi}`]: TS, cible: null })))}>${S.confirme === 'refus' + p.code ? `Confirmer : −${PTS_REFUS}` : `Refuser (−${PTS_REFUS})`}</button><button class="btn" ?disabled=${S.occupe} @click=${() => agir(async () => { await maj(p.code, { acc: TS }); son.bien(); })}>J’accepte</button></div>`);

const jaugeVote = (v) => html`<div class="jauge"><i style="width:${Math.max(0, (v.fin - S.r.now) / DUREE_VOTE * 100)}%"></i></div><p class="petit">${chrono(v.fin - S.r.now)} restantes, ${v.oui + v.non} vote${v.oui + v.non > 1 ? 's' : ''} sur ${v.q} nécessaire${v.q > 1 ? 's' : ''}</p>`;
const voter = (p) => { const v = etatVote(p, S.r.now), vote = (x) => agir(async () => { await net.poser(`public/prises/${p.code}/votes/${S.moi}`, { v: x, t: TS }); son.tic(); });
  return feuille(`${nomDe(p.j)} dit avoir réussi`, html`<div class="duo">${avDe(p.j)}${svg(balise('discret'))}</div>${enonce(p)}<p>C’était son défi secret. C’est réussi, sans se faire griller ?</p>${jaugeVote(v)}
  <div class="paire"><button class="btn rouge" ?disabled=${S.occupe} @click=${() => vote(false)}>Non, grillé</button><button class="btn vert" ?disabled=${S.occupe} @click=${() => vote(true)}>Oui, bravo</button></div>`, () => { S.ignore.add(cleVote(p)); dessiner(); }); };

const mini = (t, f, c = '') => html`<button class="mini ${c}" ?disabled=${S.occupe} @click=${f}>${t}</button>`;
/** Tant qu'un défi à durée n'est pas allé au bout, son chrono remplace le bouton de validation. */
function minuteur(p) {
  const c = etatChrono(p, S.r.now); if (!c || (c.parti && !c.reste)) return null;
  const go = () => agir(async () => { await maj(p.code, { dep: TS }); son.bien(); });
  if (!c.parti) return html`<em class="plein">À tenir ${duree(p.duree)}. Lance le chrono quand tu commences.</em>${mini('C’est parti !', go)}${abandon(p)}`;
  return html`<div class="plein"><strong class="compte">${chrono(c.reste)}</strong><div class="jauge"><i style="width:${c.reste / (p.duree * 600)}%"></i></div></div>${mini(S.confirme === 'dep' + p.code ? 'Confirmer ?' : 'Recommencer le chrono', () => sur('dep' + p.code, go), 'doux')}${abandon(p)}`;
}
// Griller quelqu'un : l'appli tranche seule. Un défi déjà annoncé au vote n'est plus secret.
const accuser = (j) => sur('accus' + j.id, () => agir(async () => {
  const l = S.r.prises.filter((p) => secretEnCours(p, j.id, net.now())), p = l.filter((x) => !x.vt).sort((a, b) => !!b.dep - !!a.dep || a.t - b.t)[0];
  if (!p && l.length) return toast(`${j.nom} a déjà annoncé son défi. Vote plutôt.`);
  S.choix = null;
  if (!p) return void (await net.poser(`public/accus/${nouvelleCle(10)}`, { de: S.moi, cible: j.id, t: TS }));
  if ((await net.prendre(`public/prises/${p.code}/grille`, { j: S.moi, t: TS })).pris) toast(`Trop tard, quelqu’un vient de griller ${j.nom}.`);
}));
const griller = () => feuille('Qui a un défi secret ?', html`<p>Si tu as raison, tu gagnes ${pluriel(PTS_GRILLE, 'point')} et son défi est perdu. Si tu te trompes, tu perds ${PTS_ERREUR} points.</p>
  <div class="grille">${S.r.classement.filter((j) => j.id !== S.moi).map((j) => html`<button class="tuile" ?disabled=${S.occupe} @click=${() => accuser(j)}>${svg(avatar(j.av))}<span>${S.confirme === 'accus' + j.id ? 'Sûr ?' : j.nom}</span></button>`)}</div>`, () => { S.choix = null; dessiner(); });
const abandon = (p) => mini(S.confirme === p.code ? `Confirmer : −${PTS_REFUS} points` : `Abandonner (−${PTS_REFUS})`, () => sur(p.code, () => agir(() => maj(p.code, { non: TS, aba: true }))), 'doux');
// Un défi ne se valide jamais tout seul : un témoin ou le MJ confirme. Les personnes qui y gagnent sont exclues.
const jugeable = (p) => (p.type === 'defi' || (p.type === 'distri' && p.acc)) && p.fait && !p.ok && !p.non;
function demande(p) {
  if (p.duel && p.vise && !p.fait) {
    const conteste = !!p.refusT?.[p.vise], fini = (gagnant) => agir(() => maj(p.code, { ok: TS, gagnant }));
    return html`<em class="plein">${conteste ? `${nomDe(p.vise)} dit le contraire. Rejouez, ou laisse le MJ trancher.` : `Contre ${nomDe(p.vise)}. Qui a gagné ?`}</em>
      ${mini(conteste ? 'J’ai gagné, demander au MJ' : 'J’ai gagné', () => (pub().etat?.confiance ? fini(S.moi) : agir(async () => { await maj(p.code, { fait: TS, temoin: conteste ? null : p.vise }); toast(conteste ? 'Demande envoyée au MJ.' : `${nomDe(p.vise)} doit confirmer.`); })))}
      ${mini(S.confirme === 'duel' + p.code ? 'Confirmer ?' : 'J’ai perdu', () => sur('duel' + p.code, () => fini(p.vise)), 'doux')}${abandon(p)}`;
  }
  if (p.duel && p.vise) return html`<em class="plein">En attente ${p.temoin ? html`de ${nomDe(p.temoin)}` : 'du MJ'}</em>${p.temoin ? mini('Demander au MJ', () => agir(() => maj(p.code, { temoin: null })), 'doux') : nothing}`;
  if (p.choix && !p.option) return html`<em class="plein">À toi de choisir</em>${p.choix.map((o) => mini(`${o.nom} (+${o.pts})`, () => agir(() => maj(p.code, { option: o.nom, pts: o.pts }))))}${abandon(p)}`;
  const ouvrir = () => { S.choix = { code: p.code, type: 'temoin' }; dessiner(); }, refus = Object.entries(p.refusT ?? {}).sort((a, b) => b[1] - a[1])[0];
  const m = minuteur(p); if (m) return m;
  if (p.fait) return html`<em class="plein">En attente ${p.temoin ? html`de ${nomDe(p.temoin)}` : 'du MJ'}</em>${mini(p.temoin ? 'Changer de témoin' : 'Demander à un joueur', ouvrir, 'doux')}`;
  return html`${refus ? html`<em class="plein">${nomDe(refus[0])} n’a pas validé. Recommence, ou demande à quelqu’un d’autre.</em>` : nothing}${mini('C’est fait !', () => (pub().etat?.confiance ? agir(() => maj(p.code, { ok: TS })) : ouvrir()))}${p.option ? mini('Changer de choix', () => agir(() => maj(p.code, { option: null })), 'doux') : nothing}${abandon(p)}`;
}
const choisirTemoin = (p) => {
  const js = S.r.classement.filter((j) => ![S.moi, p.j, p.cible].includes(j.id) && !p.refusT?.[j.id]).sort((a, b) => (b.id === p.vise) - (a.id === p.vise)), envoyer = (id, nom) => agir(async () => { await maj(p.code, { fait: TS, temoin: id }); S.choix = null; toast(`Demande envoyée ${nom}.`); });
  return feuille('Qui t’a vu réussir ?', html`${enonce(p)}<p>Ton témoin reçoit la demande et confirme. Les points tombent à ce moment-là.</p><div class="grille">${js.map((j) => html`<button class="tuile" ?disabled=${S.occupe} @click=${() => envoyer(j.id, `à ${j.nom}`)}>${svg(avatar(j.av))}<span>${j.nom}</span></button>`)}</div><button class="btn clair" ?disabled=${S.occupe} @click=${() => envoyer(null, 'au MJ')}>Demander au MJ</button>`, () => { S.choix = null; dessiner(); });
};
const temoigner = (p) => { const qui = p.type === 'distri' ? p.cible : p.j;
  if (p.duel) return feuille(`${nomDe(qui)} dit t’avoir battu`, html`<div class="duo">${avDe(qui)}${svg(balise(p.type))}${avDe(S.moi)}</div>${enonce(p)}<p>Les ${p.pts} points vont à qui a gagné.</p>
  <div class="paire"><button class="btn clair" ?disabled=${S.occupe} @click=${() => agir(() => maj(p.code, { fait: null, temoin: null, [`refusT/${S.moi}`]: TS }))}>Non, c’est faux</button><button class="btn vert" ?disabled=${S.occupe} @click=${() => agir(() => maj(p.code, { ok: TS, gagnant: p.j }))}>Oui, bien joué</button></div>`);
  return feuille(`${nomDe(qui)} te prend à témoin`, html`<div class="duo">${avDe(qui)}${svg(balise(p.type))}</div>${enonce(p)}<p>Tu confirmes que c’est réussi ? Ton nom sera affiché avec les points.</p>
  <div class="paire"><button class="btn rouge" ?disabled=${S.occupe} @click=${() => agir(() => maj(p.code, { fait: null, temoin: null, [`refusT/${S.moi}`]: TS }))}>Non, pas validé</button><button class="btn vert" ?disabled=${S.occupe} @click=${() => agir(async () => { await maj(p.code, { ok: TS }); son.bien(); })}>Oui, je confirme</button></div>`); };
/** Ce qui attend une réponse de ma part : défi reçu, témoignage, vote. */
const monOffre = () => S.r.prises.find((p) => p.type === 'distri' && p.cible === S.moi && !p.acc && !p.ok && !p.non);
const monTemoignage = () => S.r.prises.find((p) => jugeable(p) && p.temoin === S.moi);
const monVote = () => S.r.prises.find((p) => p.type === 'discret' && p.j !== S.moi && !p.non && !p.ok && !p.votes?.[S.moi] && !S.ignore.has(cleVote(p)) && etatVote(p, S.r.now).etat === 'ouvert');
function actions(p) {
  if (p.type === 'tir') return mini('Choisir ma cible', () => { S.choix = { code: p.code, type: 'tir' }; dessiner(); });
  if (p.type === 'defi') return demande(p);
  if (p.type === 'piege') return html`<strong class="compte">${chrono(etatPiege(p, S.r.now, pub().secrets).fin - S.r.now)}</strong><em>Fais taper ce code à quelqu’un</em>`;
  if (p.type === 'discret') {
    const v = etatVote(p, S.r.now);
    if (v.etat === 'ouvert') return html`<div class="plein">${jaugeVote(v)}</div>`;
    const m = minuteur(p); if (m) return m;
    return html`${v.etat === 'nul' ? html`<em class="plein">Pas assez de votes. Tu peux relancer.</em>` : nothing}${mini('Je l’ai fait, votez !', () => agir(() => maj(p.code, { votes: null, vt: TS, base: Object.keys(pub().joueurs).length - 1 })))}${abandon(p)}`;
  }
  if (p.cible === S.moi) return demande(p);
  if (p.acc) return html`<em>${nomDe(p.cible)} a accepté${p.fait ? ' et attend la validation' : ''}</em>`;
  if (p.cible) return html`<em>${nomDe(p.cible)} réfléchit…</em>${mini('Reprendre', () => agir(() => maj(p.code, { cible: null })), 'doux')}`;
  return html`${mini('Choisir à qui le donner', () => { S.choix = { code: p.code, type: 'distri' }; dessiner(); })}${abandon(p)}`;
}
function mesCartes() {
  return S.r.prises.filter((p) => {
    if (p.ok || p.non) return false;
    if (p.type === 'piege') { const e = etatPiege(p, S.r.now, pub().secrets); return e && e.porteur === S.moi && !e.explose; }
    if (p.type === 'distri' && p.cible === S.moi && p.acc) return true;
    if (p.j !== S.moi) return false;
    if (p.type === 'tir') return !p.cible;
    if (p.type === 'discret') return !['gagne', 'perdu'].includes(etatVote(p, S.r.now).etat);
    return p.type !== 'point';
  }).sort((a, b) => (b.type === 'piege') - (a.type === 'piege') || b.t - a.t);
}
export const carte = (p, act) => html`<article class="carte"><div class="cote t-${p.type}">${svg(picto(p.type))}</div><div class="fond">${p.nom ? html`<small class="genre">${TYPES[p.type].nom}</small>` : nothing}<h3>${p.nom || TYPES[p.type].nom}${p.type === 'piege' ? html` <span class="code">${p.code}</span>` : nothing}</h3>${p.texte ? html`<p>${p.j === S.moi && p.don ? p.don : p.texte}</p>` : nothing}${p.option ? html`<p><b>Choix : ${p.option}, ${pluriel(p.pts, 'point')}</b></p>` : nothing}<div class="act">${act}</div></div></article>`;

const minuit = () => {
  const reste = (pub().etat?.fin ?? 0) - net.now();
  if (reste > 0 && reste < 12 * 36e5) { const m = Math.ceil(reste / 6e4); return reste < 6e5 ? `Fin dans ${chrono(reste)}` : `Fin dans ${m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}` : `${m} min`}`; }
  const n = new Date(net.now()), m = new Date(n); m.setHours(24, 0, 0, 0); const j31 = n.getMonth() === 11 && n.getDate() === 31, min = Math.ceil((m - n) / 6e4); return j31 ? `Minuit dans ${min >= 60 ? `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')}` : `${min} min`}` : n.getMonth() === 0 && n.getDate() === 1 ? 'Bonne année !' : ''; };

const ongletJouer = () => { const moi = S.r.classement.find((j) => j.id === S.moi), cs = mesCartes(), m = S.r.missions[S.moi], fa = FACULTES[pub().secrets?.[S.moi]?.faculte], enMain = cs.find((p) => bloque(p, S.moi));
  return html`<header class="bandeau jeu"><button class="moi" aria-label="Comment jouer" @click=${() => { S.regles = true; dessiner(); }}>${svg(avatar(moi.av))}<span><b>${moi.nom}</b><small>${minuit() || 'Comment jouer ?'}</small></span></button><div class="score"><b>${moi.pts < 0 ? '−' : ''}${Math.abs(moi.pts)}</b><small>${moi.rang === 1 ? '1re place' : `${moi.rang}e place`}</small></div></header>
  <form class="forfait" @submit=${jouerCode}><h2>Une carte trouvée ?</h2><label class="cases ${S.erreur ? 'non' : ''}"><input id="code" maxlength="4" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="go" aria-label="Code de la carte" .value=${S.code} @input=${(e) => { S.code = e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4); e.target.value = S.code; S.erreur = ''; dessiner(); }}>${[0, 1, 2, 3].map((i) => html`<b class=${S.code.length === i ? 'ici' : ''}>${S.code[i] ?? ''}</b>`)}</label><p class="erreur" role="alert">${S.erreur}</p>${enMain && !S.erreur ? html`<p class="main">Termine d’abord « ${enMain.nom || TYPES[enMain.type].nom} ». Seul un piège qu’on te refile passe quand même.</p>` : nothing}<button class="btn" ?disabled=${S.code.length < 4 || S.occupe}>${S.occupe ? 'Un instant…' : 'Révéler la carte'}</button></form>
  <section class="corps">${m ? html`<button class="secret ${S.voir ? 'ouvert' : ''}" aria-expanded=${!!S.voir} @click=${() => { S.voir = !S.voir; dessiner(); }}>${S.voir ? html`<span class="qui">${avDe(m.cible)}</span><span><small>Mission secrète, ${PTS_MISSION} points à la fin</small><b>${m.texte}</b>${m.etat === true ? html`<i>Mission accomplie</i>` : nothing}<small>Ton atout : ${fa.nom}</small>${fa.texte}<small>Touche pour cacher</small></span>` : html`${svg(balise('secret'))}<span><b>Ta mission secrète</b><small>Touche pour la lire, à l’abri des regards</small></span>`}</button>` : nothing}
  <h2>Mes cartes en cours</h2>${cs.length ? cs.map((p) => carte(p, html`${p.type === 'discret' && etatVote(p, S.r.now).etat !== 'ouvert' ? html`<strong class="chut plein">${CHUT}</strong>` : nothing}${actions(p)}`)) : html`<p class="vide">Rien pour l’instant. Des codes sont cachés dans tout le chalet.</p>`}
  <div class="louche"><span><b>Quelqu’un fait un truc louche ?</b><small>C’est peut-être un défi secret&nbsp;: +${PTS_GRILLE} si tu as raison, −${PTS_ERREUR} sinon.</small></span>${mini('Je t’ai grillé !', () => { S.choix = { type: 'griller' }; dessiner(); })}</div></section>`; };

/* ---------- la montagne ---------- */
export function montagne(liste, moi) {
  const H = 100, n = liste.length, x = (i) => 50 + (i % 2 ? 1 : -1) * (i === 0 ? 0 : 22), y = (i) => i * H + 60;
  const d = liste.map((_, i) => (i ? `C${x(i - 1)} ${y(i - 1) + H * .6} ${x(i)} ${y(i) - H * .6} ${x(i)} ${y(i)}` : `M${x(0)} ${y(0)}`)).join(' ');
  return html`<div class="montagne" style="height:${n * H + 60}px"><svg viewBox="0 0 100 ${n * H + 60}" preserveAspectRatio="none" aria-hidden="true">${unsafeSVG(`<path d="${d} V${n * H + 60}" fill="none" stroke="#0E1B4D" stroke-width="30" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`)}</svg>
  <ol>${liste.map((j, i) => html`<li class="${j.id === moi ? 'moi' : ''} ${i === 0 ? 'premier' : i % 2 ? 'd' : 'g'}" style="top:${y(i) - 36}px"><span class="pion">${svg(avatar(j.av))}<i>${j.rang}</i></span><span class="nom"><b>${j.nom}</b><small>${j.pts} pt${Math.abs(j.pts) > 1 ? 's' : ''}</small><em>${resume(S.r.stats[j.id])}</em></span></li>`)}</ol></div>`;
}
const unsafeSVG = (s) => unsafeHTML(`<svg x="0" y="0" width="100%" height="100%" overflow="visible">${s}</svg>`);
export const journal = (n = 14) => html`<ul class="journal">${S.r.journal.slice(0, n).map((e) => html`<li>${avDe(e.qui)}<span>${e.texte}<small>${new Date(e.t - net.decalage).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</small></span>${e.d ? html`<b class=${e.d > 0 ? 'plus' : 'moins'}>${points(e.d)}</b>` : nothing}</li>`)}</ul>${S.r.journal.length ? nothing : html`<p class="vide">La neige est encore vierge. Les exploits s’afficheront ici.</p>`}`;
const ongletMontagne = () => html`<header class="sommet"><h1>Le classement</h1><svg viewBox="0 0 400 90" preserveAspectRatio="none" aria-hidden="true"><path d="M0 90 70 48l44 22L200 6l78 58 46-22 76 48z" fill="#fff"/><path d="M200 6l78 58-34-6-18 14-14-20z" fill="#BFD5FF"/></svg></header>${montagne(S.r.classement, S.moi)}<section class="corps"><h2>Ce qui vient de se passer</h2>${journal()}</section>`;

const regles = () => feuille('Comment jouer', html`<p>${REGLES.but}</p><ul class="regles">${REGLES.cartes.map(([k, n, t]) => html`<li>${svg(balise(k))}<span><b>${TYPES[k].nom} <i>${n}</i></b>${t}</span></li>`)}</ul>
  <h3>À savoir</h3><ul class="regles">${REGLES.savoir.map(([n, q, t]) => html`<li><strong class="val">${n}</strong><span><b>${q}</b>${t}</span></li>`)}</ul><button class="lien" @click=${() => { LS.ecrire('moi:' + S.cle, null); S.moi = null; S.regles = false; S.ecran = 'accueil'; dessiner(); }}>Changer de profil</button>`, () => { S.regles = false; dessiner(); });

/* ---------- fin ---------- */
export const podium = () => { const c = S.r.classement, t = [c[1], c[0], c[2]], ms = Object.entries(S.r.missions);
  return html`<main class="fin"><header><h1>${c[0]?.nom} remporte la Piste Noire</h1><div class="podium">${t.map((j, i) => (j ? html`<div class="p${[2, 1, 3][i]}">${svg(avatar(j.av))}<b>${j.nom}</b><em>${S.r.titres[j.id].titre}</em><span>${j.pts}<small>pt${Math.abs(j.pts) > 1 ? 's' : ''}</small></span></div>` : nothing))}</div></header>
  <section class="corps"><h2>Classement final</h2><ol class="final">${c.map((j) => html`<li class=${j.id === S.moi ? 'moi' : ''}><i>${j.rang}</i>${svg(avatar(j.av))}<span>${j.nom}<small>${S.r.titres[j.id].titre}, ${S.r.titres[j.id].detail}</small></span><b>${j.pts}</b></li>`)}</ol>
  ${ms.length ? html`<h2>Les missions secrètes</h2><ul class="journal">${ms.map(([id, m]) => html`<li>${avDe(id)}<span><b>${nomDe(id)}</b> ${m.texte}</span><b class=${m.etat ? 'plus' : 'zero'}>${m.etat ? `+${PTS_MISSION}` : 'Raté'}</b></li>`)}</ul>` : nothing}</section></main>`; };

/* ---------- boucle ---------- */
const IC = { jouer: '<path d="M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3a2 2 0 0 0 0 4v3a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-3a2 2 0 0 0 0-4z"/>', montagne: '<path d="M2 20 9.500 6l4 7 2.500-3.500L22 20z"/>', mj: '<path d="m12 2 3 6.500 7 .8-5.200 4.800 1.400 7L12 17.600 5.800 21.100l1.400-7L2 9.300l7-.8z"/>' };
const nav = () => { const partie = pub().etat?.debut && !S.r.fini;
  const signal = { jouer: partie && S.mj && S.moi && (monOffre() || monTemoignage() || monVote()), mj: partie && !S.mj && S.r.prises.some((p) => jugeable(p) && !p.temoin) };
  const b = (k, t, on, f) => html`<button class="${on ? 'on' : ''} ${signal[k] ? 'signal' : ''}" aria-current=${on ? 'page' : 'false'} @click=${() => { f(); scrollTo(0, 0); dessiner(); }}>${svg(`<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${IC[k]}</svg>`)}${t}</button>`;
  return html`<nav class="nav">${b('jouer', 'Jouer', !S.mj && S.onglet === 'jouer', () => { S.mj = false; S.onglet = 'jouer'; })}${pub().etat?.debut ? b('montagne', 'Classement', !S.mj && S.onglet === 'montagne', () => { S.mj = false; S.onglet = 'montagne'; }) : nothing}${S.secret ? b('mj', 'MJ', S.mj, () => { S.mj = true; }) : nothing}</nav>`; };

function page() {
  if (!S.cle) return html`<main class="accueil">${svg(AFFICHE)}<div class="titre"><h1>Piste<br>Noire</h1><p>Le jeu du Nouvel An</p></div><div class="bas"><p class="info">Scanne le QR code affiché au chalet pour entrer.</p></div></main>`;
  if (!net.pret) return html`<main class="accueil">${svg(AFFICHE)}<div class="titre"><h1>Piste<br>Noire</h1><p>Préparation des pistes…</p></div></main>`;
  if (S.mj) return html`${vueMJ()}${nav()}`;
  if (S.moi && !pub().joueurs?.[S.moi]) { S.moi = null; LS.ecrire('moi:' + S.cle, null); S.ecran = 'accueil'; }
  if (!S.moi) return html`${({ pin: ecranPin, nom: ecranNom, avatar: ecranAvatar, retour: ecranRetour, 'retour-pin': ecranRetourPin }[S.ecran] ?? accueil)()}${S.secret && S.ecran === 'accueil' ? nav() : nothing}`;
  const etat = pub().etat ?? {};
  if (!etat.debut) return S.ecran === 'retouche' ? retouche() : html`${salon()}${S.secret ? nav() : nothing}`;
  if (S.r.fini) return html`${podium()}${S.secret ? nav() : nothing}`;
  const o = monOffre(), w = monTemoignage(), v = monVote();
  return html`${net.enLigne ? nothing : html`<p class="hors">Connexion perdue, on réessaie…</p>`}${S.onglet === 'jouer' ? ongletJouer() : ongletMontagne()}${nav()}
    ${S.revele ? revelation() : S.choix ? choisir() : o ? offre(o) : w ? temoigner(w) : v ? voter(v) : S.regles ? regles() : nothing}`;
}

// sans l'heure : la base l'ajuste parfois juste après l'écriture
const cleNote = (e) => e.id + e.genre + e.qui + e.d;
const cleVote = (p) => p.code + Math.round(p.vt / 1e4);
/** Prévient le joueur de ce qui le concerne, même quand ça vient du temps qui passe (piège, vote). */
function prevenir() {
  const etat = pub().etat ?? {};
  if (S.vus && !etat.debut) { S.vus = new Set(); S.portes = []; S.demandes = []; } // après une remise à zéro, les mêmes cartes redonnent leurs messages
  if (!S.vus) { S.vus = new Set(S.r.journal.map(cleNote)); S.avant = { debut: etat.debut, fin: S.r.fini, reste: Infinity }; }
  if (!S.avant.debut && etat.debut) { S.onglet = 'jouer'; son.bien(); confettis(); if (!S.mj) toast('Les pistes sont ouvertes !', 'bien'); }
  if (!S.avant.fin && S.r.fini) { son.bien(); confettis(200); S.revele = S.choix = null; }
  const reste = etat.debut && etat.fin ? etat.fin - S.r.now : Infinity;
  if (S.avant.reste > 6e5 && S.avant.reste !== Infinity && reste <= 6e5 && !S.r.fini) { toast('Plus que 10 minutes de jeu !'); son.alerte(); }
  S.avant = { debut: etat.debut, fin: S.r.fini, reste };
  for (const e of [...S.r.journal].reverse()) {
    const k = cleNote(e); if (S.vus.has(k)) continue; S.vus.add(k);
    if (!S.moi || S.mj || S.r.fini) continue;
    if (e.genre === 'point' && e.qui === S.moi) continue;
    if (e.qui === S.moi || e.avec === S.moi) { toast(`${e.texte}${e.d ? ` (${points(e.d)})` : ''}`, e.qui === S.moi && e.d ? (e.d > 0 ? 'bien' : 'mal') : ''); if (e.qui === S.moi) e.d > 0 ? son.bien() : e.d < 0 && son.mal(); }
  }
  // un piège que je portais est passé à quelqu'un d'autre
  const portes = new Map(S.r.prises.filter((p) => p.type === 'piege').map((p) => [p.code, etatPiege(p, S.r.now, pub().secrets)?.porteur]));
  for (const c of S.portes ?? []) if (portes.get(c) && portes.get(c) !== S.moi) { toast(`Piège refilé à ${nomDe(portes.get(c))} !`, 'bien'); son.bien(); if (S.revele?.code === c) S.revele = null; }
  S.portes = [...portes].filter(([, j]) => j === S.moi).map(([c]) => c);
  const alertes = S.r.prises.filter((p) => p.type === 'discret' && p.vt && p.j !== S.moi && etatVote(p, S.r.now).etat === 'ouvert').map(cleVote).concat(S.r.prises.filter((p) => p.type === 'distri' && p.cible === S.moi && !p.acc).map((p) => p.code + p.cible), S.r.prises.filter((p) => jugeable(p) && p.temoin === S.moi).map((p) => p.code + 'temoin'));
  // ma demande de validation vient d'être refusée par le témoin
  const mien = (p) => (p.type === 'distri' ? p.cible : p.j) === S.moi;
  for (const c of S.demandes ?? []) { const p = pub().prises?.[c]; if (p && !p.fait && !p.ok && !p.non && !S.mj) { toast('Ton défi n’a pas été validé.', 'mal'); son.mal(); } }
  S.demandes = S.r.prises.filter((p) => jugeable(p) && mien(p)).map((p) => p.code);
  // un de mes chronos arrive au bout
  const enCours = S.r.prises.filter((p) => mien(p) && !p.ok && !p.non && !p.fait && p.dep);
  for (const p of enCours) if (S.chronos?.includes(p.code) && !etatChrono(p, S.r.now).reste) { toast(`Temps écoulé pour « ${p.nom || TYPES[p.type].nom} ». Va le faire valider !`, 'bien'); son.bien(); }
  S.chronos = enCours.filter((p) => etatChrono(p, S.r.now).reste).map((p) => p.code);
  if (S.alertes && alertes.some((a) => !S.alertes.includes(a)) && S.moi) son.alerte();
  S.alertes = alertes;
  // arrivé après le lancement : on tire sa mission à ce moment-là
  if (S.moi && etat.debut && !S.r.fini && !pub().secrets?.[S.moi] && !S.tire) {
    const autres = Object.keys(pub().joueurs ?? {}).filter((i) => i !== S.moi), un = (t) => t[Math.floor(Math.random() * t.length)];
    const prisesM = Object.values(pub().secrets ?? {}).map((s) => s.mission), libres = Object.keys(MISSIONS).filter((m) => !prisesM.includes(m));
    if (autres.length && pub().joueurs[S.moi]) { S.tire = true; net.prendre(`public/secrets/${S.moi}`, avecSeuil({ cible: un(autres), mission: un(libres.length ? libres : Object.keys(MISSIONS)), faculte: un(Object.keys(FACULTES)) }, autres.length + 1)).catch(() => {}).finally(() => { S.tire = false; }); }
  }
}
// Espaces insécables avant « : ? ! » : pas de ponctuation seule en début de ligne sur les petits écrans.
function peindre() {
  render(page(), racine);
  const w = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT);
  for (let n; (n = w.nextNode());) if (/ [:?!;»]|« /.test(n.data)) n.data = n.data.replace(/ ([:?!;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
}
export function dessiner() { if (net?.pret) S.r = calculer(pub(), net.now()); peindre(); }
// Tous les défis du paquet sont terminés : la partie s'arrête pour tout le monde. « Rouvrir » pose etat/suite et désactive cet arrêt.
function finDesDefis() {
  const e = pub().etat ?? {}, d = S.r.defis;
  if (!e.debut || e.suite || S.r.fini || !d.total || d.finis < d.total || S.cloture || !net.enLigne) return;
  S.cloture = true; net.poser('public/etat/fin', TS).catch(() => {}).finally(() => setTimeout(() => { S.cloture = false; }, 4000));
}
function tour() { if (net?.pret) { S.r = calculer(pub(), net.now()); prevenir(); finDesDefis(); } peindre(); }

/** Crée la partie : clé des joueurs, clé du MJ, et codes tirés au hasard. */
export async function creerPartie() {
  const cle = nouvelleCle(), secret = nouvelleCle(), cartes = paquetInitial(); net = new Reseau(cle);
  await net.racine({ 'public/etat': { cree: TS }, cartes, [`mj/${secret}`]: { cartes } });
  return { cle, secret };
}
async function demarrer() {
  if (location.hash === '#creer') {
    render(html`<main class="etape"><h1>Nouvelle partie</h1><p>Crée la partie et ouvre la vue MJ.</p><button class="btn" @click=${() => agir2()}>Créer la partie</button></main>`, racine);
    const agir2 = async () => { try { const { cle, secret } = await creerPartie(); location.hash = `${cle}.${secret}`; location.reload(); } catch { toast('Impossible : une partie existe déjà, ou les règles de la base manquent.', 'mal'); } };
    return;
  }
  const [c, s] = location.hash.slice(1).split('.');
  S.cle = /^[a-z0-9]{20,40}$/.test(c) ? c : LS.lire('cle');
  if (!S.cle) return render(page(), racine);
  LS.ecrire('cle', S.cle);
  if (/^[a-z0-9]{20,40}$/.test(s ?? '')) { S.secret = s; S.mj = true; LS.ecrire('mj:' + S.cle, s); } else S.secret = LS.lire('mj:' + S.cle);
  S.moi = LS.lire('moi:' + S.cle); if (S.moi) S.ecran = 'jeu';
  net = new Reseau(S.cle); net.addEventListener('maj', tour); render(page(), racine);
  net.demarrer(); setInterval(tour, 1000);
}
addEventListener('hashchange', () => location.reload());
demarrer();
