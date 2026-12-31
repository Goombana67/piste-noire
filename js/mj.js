// La vue du maître du jeu : lancer, arbitrer, corriger, modifier les cartes et imprimer.
import { html, nothing } from '../vendor/lit-html.js';
import { S, net, pub, nomDe, avDe, svg, agir, sur, dessiner, carte, chrono, feuille, journal, podium, pluriel } from './appli.js';
import { etatVote, etatPiege, etatChrono, estDefi, defiTermine, HASARD, avecSeuil, MISSIONS, FACULTES } from './logique.js';
import { TYPES, REGLES, tirerSecrets, nouveauCode, nouvelleCle } from './paquet.js';
import { avatar, avatarHasard, picto, balise, affiche } from './dessins.js';
import { TS } from './reseau.js';
import { toast } from './effets.js';
import { renderSVG } from '../vendor/uqr.js';

const M = { onglet: 'direct', cartes: null, edite: null, filtre: '' };
const lien = () => `${location.origin}${location.pathname}#${S.cle}`;
let qr; const QR = () => (qr ??= renderSVG(lien(), { border: 0, ecc: 'M' }));
const maj = (code, v) => net.patch(Object.fromEntries(Object.entries(v).map(([k, x]) => [`prises/${code}/${k}`, x])));
const b = (t, f, c = '') => html`<button class="mini ${c}" ?disabled=${S.occupe} @click=${f}>${t}</button>`;
const deux = (cle, t, f, c = 'doux') => b(S.confirme === cle ? 'Confirmer ?' : t, () => sur(cle, f), c);

async function charger() {
  if (M.cartes || M.charge) return; M.charge = true;
  try { const d = await net.lire('mj/' + S.secret); if (d) { M.cartes = d.cartes ?? {}; compterDefis(); } else { M.refus = true; } } catch { toast('Impossible de charger les cartes.', 'mal'); setTimeout(() => { M.charge = false; }, 4000); }
  dessiner();
}
// Les joueurs ne voient pas le paquet : on publie juste le nombre de défis, pour savoir quand ils sont tous terminés.
const compterDefis = () => { const n = Object.values(M.cartes).filter(estDefi).length; if (n !== pub().etat?.defis) net.poser('public/etat/defis', n).catch(() => {}); };
const ecrireCarte = (code, c) => agir(async () => { await net.racine({ [`cartes/${code}`]: c, [`mj/${S.secret}/cartes/${code}`]: c }); if (c) M.cartes[code] = c; else delete M.cartes[code]; M.edite = null; compterDefis(); });

const lancer = () => agir(async () => {
  const ids = Object.keys(pub().joueurs ?? {});
  await net.patch({ 'etat/debut': TS, 'etat/suite': null, ...finPassee(), secrets: Object.fromEntries(Object.entries(tirerSecrets(ids, Object.keys(MISSIONS), Object.keys(FACULTES))).map(([k, s]) => [k, avecSeuil(s, ids.length)])) });
});
const finPassee = () => ((pub().etat?.fin ?? 0) <= net.now() ? { 'etat/fin': null } : {}); // une heure de fin déjà fixée survit au lancement
const dateFr = (t) => new Date(t).toLocaleString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
const nouvelAn = (h) => { const n = new Date(net.now()), a = new Date(n.getFullYear(), 0, 1, h); return +(a > n ? a : new Date(n.getFullYear() + 1, 0, 1, h)); };
const local = (t) => { const d = new Date(t); return new Date(t - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16); };
const fixerFin = (t) => agir(async () => {
  if (t && t <= net.now()) return toast('Cette heure est déjà passée.', 'mal');
  await net.poser('public/etat/fin', t); M.heure = null; toast(t ? `Fin prévue ${dateFr(t)}.` : 'Plus d’heure de fin : tu termineras à la main.');
});
function heureFin() {
  const f = pub().etat?.fin, choix = [[nouvelAn(0), 'Minuit'], [nouvelAn(1), '1 h du matin']];
  return html`<div class="heure"><div><h2>Fin de la partie</h2><p>${f ? `Prévue ${dateFr(f)}. Le podium s’affichera tout seul chez tout le monde.` : 'Aucune heure fixée. Tu peux la changer à tout moment, même en pleine partie.'}</p>${pub().etat?.debut && S.r.defis.total && !pub().etat.suite ? html`<p><b>${S.r.defis.finis} ${S.r.defis.finis > 1 ? 'défis terminés' : 'défi terminé'} sur ${S.r.defis.total}.</b> Quand ils le seront tous, la partie s’arrêtera toute seule${f ? ', même avant l’heure' : ''}.</p>` : nothing}</div>
    <div class="filtres">${choix.map(([t, n]) => html`<button class=${f === t ? 'on' : ''} ?disabled=${S.occupe} @click=${() => fixerFin(t)}>${n}</button>`)}<button class=${f ? '' : 'on'} ?disabled=${S.occupe} @click=${() => fixerFin(null)}>Sans heure</button></div>
    <form class="act" @submit=${(e) => { e.preventDefault(); const v = +new Date(e.target.elements.fin.value); if (v) fixerFin(v); }}><input id="fin" name="fin" type="datetime-local" aria-label="Autre heure de fin" .value=${M.heure ?? local(f ?? nouvelAn(0))} @input=${(e) => { M.heure = e.target.value; }}><button class="mini doux">Fixer cette heure</button></form></div>`;
}
// Pour essayer le jeu sans attendre les invités. Effacés avec « Tout effacer ».
const fictifs = () => agir(async () => {
  const pris = Object.values(pub().joueurs ?? {}).map((j) => j.nom), noms = ['Test Flocon', 'Test Raclette', 'Test Luge', 'Test Tartiflette', 'Test Igloo', 'Test Moufle'].filter((n) => !pris.includes(n)).slice(0, 3);
  if (!noms.length) return toast('Les joueurs fictifs sont déjà tous là.');
  await net.patch(Object.fromEntries(noms.map((nom) => [`joueurs/${nouvelleCle(8)}`, { nom, av: avatarHasard(), t: TS }])));
});
const bonus = (j, d) => agir(() => net.poser(`public/bonus/${nouvelleCle(10)}`, { j, d, t: TS }));

const verdict = (p) => p.duel && p.vise ? [p.j, p.vise].map((id) => b(`${nomDe(id)} a gagné`, () => agir(() => maj(p.code, { ok: TS, temoin: null, gagnant: id })))) : html`${b('Validé', () => agir(() => maj(p.code, { ok: TS, temoin: null })))}${b('Raté', () => agir(() => maj(p.code, { non: TS })), 'doux')}`;
function direct() {
  const e = pub().etat ?? {}, js = Object.entries(pub().joueurs ?? {});
  if (!e.debut) return html`<div class="depart"><div class="qr">${svg(QR())}</div><div><h2>${js.length ? `${pluriel(js.length, 'inscrit')}` : 'Personne pour l’instant'}</h2><p>Fais scanner ce code pour créer les profils. Tant que tu n’as pas lancé, chacun ne voit que les noms des autres.</p>
    <button class="btn" ?disabled=${!js.length || S.occupe} @click=${() => sur('lancer', lancer)}>${S.confirme === 'lancer' ? js.length === 1 ? 'Appuie encore pour lancer en solo' : `Appuie encore pour lancer à ${js.length}` : 'Lancer la partie'}</button>${js.length > 1 ? nothing : html`<p class="petit">${js.length ? 'Tu es la seule personne inscrite : ça lance un essai en solo, sans mission secrète. Pour tirer ou donner un défi, ajoute des joueurs fictifs.' : 'Il faut au moins un profil pour lancer. Va dans l’onglet Jouer en bas pour créer le tien.'}</p>`}${b('Copier le lien joueurs', () => navigator.clipboard.writeText(lien()).then(() => toast('Lien copié.')), 'doux')}${b('Ajouter 3 joueurs fictifs', fictifs, 'doux')}</div></div>
    <div class="grille">${js.map(([, j]) => html`<div class="tuile">${svg(avatar(j.av))}<span>${j.nom}</span></div>`)}</div>${heureFin()}`;
  if (S.r.fini) { const reste = S.r.prises.filter((p) => !p.ok && !p.non && ((p.fait && ['defi', 'distri'].includes(p.type)) || (p.type === 'discret' && etatVote(p, S.r.now).etat === 'ouvert'))); return html`${podium()}
    ${reste.length ? html`<h2>Encore à trancher</h2><p>Ces défis étaient en attente à la fin. Ton verdict met le podium à jour.</p>${reste.map((p) => carte(p, html`<em class="plein">${nomDe(p.type === 'distri' ? p.cible : p.j)} dit l’avoir fait</em>${verdict(p)}`))}` : nothing}<div class="act centre">${deux('rouvrir', 'Rouvrir la partie', () => agir(() => net.patch({ 'etat/fin': null, ...(S.r.defis.total && S.r.defis.finis >= S.r.defis.total ? { 'etat/suite': true } : {}) })))}</div>`; }
  const P = S.r.prises.filter((p) => !p.ok && !p.non), attente = P.filter((p) => p.type === 'defi' && p.fait);
  const votes = P.filter((p) => p.type === 'discret' && etatVote(p, S.r.now).etat === 'ouvert');
  const pieges = P.filter((p) => p.type === 'piege' && !etatPiege(p, S.r.now, pub().secrets).explose), duos = P.filter((p) => p.type === 'distri' && p.acc).sort((a, b) => !!b.fait - !!a.fait);
  const vusEnHaut = new Set([...attente, ...duos, ...votes]), ouverts = P.filter((p) => estDefi(p) && !defiTermine(p, S.r.now) && !vusEnHaut.has(p));
  return html`${M.cartes ? html`<button class="heure compteur" @click=${() => { M.onglet = 'cartes'; M.vu = 'oui'; M.filtre = ''; dessiner(); }}>${compteur()}<small>Voir lesquelles</small></button>` : nothing}<div class="colonnes"><section><h2>À valider</h2>
    ${attente.map((p) => carte(p, html`<em class="plein">${nomDe(p.j)} dit l’avoir fait${p.temoin ? html`, demande à ${nomDe(p.temoin)}` : ''}</em>${verdict(p)}`))}
    ${duos.map((p) => carte(p, html`<em class="plein">${nomDe(p.cible)}, lancé par ${nomDe(p.j)}${p.fait ? html`. Dit l’avoir fait${p.temoin ? html`, demande à ${nomDe(p.temoin)}` : ''}` : '. En cours'}</em>${verdict(p)}`))}
    ${votes.map((p) => { const v = etatVote(p, S.r.now); return carte(p, html`<em class="plein">${nomDe(p.j)} : ${v.oui} oui, ${v.non} non, il faut ${pluriel(v.q, 'vote')}. Reste ${chrono(v.fin - S.r.now)}.</em>`); })}
    ${attente.length + duos.length + votes.length ? nothing : html`<p class="vide">Rien à trancher. Profite de la soirée.</p>`}
    ${pieges.length + ouverts.length ? html`<h2>En cours</h2>` : nothing}
    ${pieges.map((p) => { const x = etatPiege(p, S.r.now, pub().secrets); return carte(p, html`<em class="plein">Dans les mains de ${nomDe(x.porteur)}, encore ${chrono(x.fin - S.r.now)}</em>`); })}
    ${ouverts.map((p) => { const c = etatChrono(p, S.r.now); return carte(p, html`<em class="plein">${nomDe(p.j)}${p.type === 'distri' ? (p.cible ? `, attend la réponse de ${nomDe(p.cible)}` : ', doit encore choisir à qui le donner') : c?.parti ? (c.reste ? `, encore ${chrono(c.reste)}` : ', temps écoulé') : c ? ', chrono pas lancé' : ''}</em>${p.type === 'distri' ? b('Raté', () => agir(() => maj(p.code, { non: TS })), 'doux') : verdict(p)}`); })}
    ${heureFin()}<div class="act">${deux('fin', 'Terminer maintenant', () => agir(() => net.patch({ 'etat/fin': TS })), 'rouge')}</div></section>
    <section><h2>Ce qui vient de se passer</h2>${journal(20)}</section></div>`;
}

const joueurs = () => html`<ul class="gens">${S.r.classement.map((j) => html`<li>${svg(avatar(j.av))}<span><b>${j.nom}</b><small>${j.pts} pt${Math.abs(j.pts) > 1 ? 's' : ''}</small></span><div class="act">${b('−1', () => bonus(j.id, -1), 'doux')}${b('+1', () => bonus(j.id, 1))}${deux('pin' + j.id, 'Nouveau PIN', () => agir(async () => { await net.poser(`public/joueurs/${j.id}/pin`, null); toast(`${j.nom} choisira un nouveau code en se reconnectant.`); }))}${deux('sup' + j.id, 'Retirer', () => agir(() => net.patch({ [`joueurs/${j.id}`]: null, [`secrets/${j.id}`]: null })))}</div></li>`)}</ul>${S.r.classement.length ? nothing : html`<p class="vide">Aucun profil pour l’instant.</p>`}`;

const heure = (t) => new Date(t).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
function statut(code) {
  const p = pub().prises?.[code]; if (!p) return 'Pas encore trouvée';
  if (p.type === 'piege') { const e = etatPiege(p, S.r.now, pub().secrets); return e.explose ? `Trouvée par ${nomDe(p.j)} à ${heure(p.t)}, refermée sur ${nomDe(e.porteur)}` : `Trouvée par ${nomDe(p.j)} à ${heure(p.t)}, chez ${nomDe(e.porteur)}`; }
  return `Trouvée par ${nomDe(p.j)} à ${heure(p.t)}`;
}
const trouvees = () => Object.keys(M.cartes).filter((k) => pub().prises?.[k]).length;
const compteur = () => { const n = trouvees(), t = Object.keys(M.cartes).length; return html`<b><strong>${n}</strong> sur ${t} ${n > 1 ? 'trouvées' : 'trouvée'}</b><span class="jauge"><i style="width:${t ? (100 * n) / t : 0}%"></i></span>`; };
function cartes() {
  const prises = pub().prises ?? {}, vu = M.vu ?? (pub().etat?.debut ? 'oui' : ''), tout = Object.entries(M.cartes), n = trouvees(), ordre = Object.keys(TYPES);
  const cote = tout.filter(([k]) => !vu || !!prises[k] === (vu === 'oui')), l = cote.filter(([, c]) => !M.filtre || c.type === M.filtre).sort((a, x) => (vu === 'oui' ? prises[x[0]].t - prises[a[0]].t : 0) || ordre.indexOf(a[1].type) - ordre.indexOf(x[1].type) || a[0].localeCompare(x[0]));
  return html`<div class="heure compteur">${compteur()}<div class="filtres">${[['oui', `Trouvées (${n})`], ['non', `Restantes (${tout.length - n})`], ['', 'Toutes']].map(([k, t]) => html`<button class=${vu === k ? 'on' : ''} @click=${() => { M.vu = k; dessiner(); }}>${t}</button>`)}</div></div>
  <div class="filtres types"><button class=${M.filtre ? '' : 'on'} @click=${() => { M.filtre = ''; dessiner(); }}>Tous les types</button>${Object.entries(TYPES).map(([k, t]) => html`<button class=${M.filtre === k ? 'on' : ''} @click=${() => { M.filtre = k; dessiner(); }}>${t.nom} (${cote.filter(([, c]) => c.type === k).length})</button>`)}</div>
  ${l.length ? nothing : html`<p class="vide">${vu === 'oui' ? 'Aucune carte trouvée ici pour l’instant.' : 'Plus aucune carte ici.'}</p>`}
  <div class="paquet">${l.map(([code, c]) => html`<button class="ligne" @click=${() => { M.edite = { code, ...c }; dessiner(); }}><span class="cote t-${c.type}">${svg(picto(c.type))}</span><span><b class="code">${code}</b>${c.nom ? html`<strong>${c.nom}</strong>` : nothing}<span>${prises[code]?.texte || c.texte?.replace(HASARD, 'quelqu’un au hasard') || TYPES[c.type].nom}</span><small>${statut(code)}</small></span></button>`)}</div>
  <p class="petit">Touche une carte pour modifier son texte. Le code imprimé reste le même.</p><div class="act">${b('Ajouter une carte', () => { M.edite = { code: nouveauCode(M.cartes), type: M.filtre || 'defi', texte: '', pts: TYPES[M.filtre || 'defi'].pts, neuf: true }; dessiner(); })}</div>`;
}
function editeur() {
  const c = M.edite, p = pub().prises?.[c.code], texte = ['defi', 'distri', 'discret'].includes(c.type), ch = (k) => (e) => { M.edite = { ...M.edite, [k]: k === 'pts' || k === 'duree' ? +e.target.value : e.target.value, ...(k === 'type' ? { pts: TYPES[e.target.value].pts } : {}) }; dessiner(); };
  return feuille(`Carte ${c.code}`, html`<div class="form"><label>Type<select id="ed-type" @change=${ch('type')} ?disabled=${!!p}>${Object.entries(TYPES).map(([k, t]) => html`<option value=${k} ?selected=${k === c.type}>${t.nom}</option>`)}</select></label>
    ${texte ? html`<label>Nom du défi<input id="ed-nom" maxlength="32" .value=${c.nom ?? ''} @input=${ch('nom')}></label><label>${c.type === 'distri' ? 'Ce que lit la personne qui reçoit le défi' : 'Consigne'}<textarea id="ed-texte" rows="4" maxlength="200" .value=${c.texte ?? ''} @input=${ch('texte')}></textarea></label><p class="petit">Écris {hasard} là où tu veux le nom d’un joueur tiré au sort.</p><label>Durée à tenir<select id="ed-duree" @change=${ch('duree')}>${[0, 1, 2, 3, 5, 10, 15, 20, 30, 45, 60, 90, 120].map((n) => html`<option value=${n} ?selected=${n === (c.duree ?? 0)}>${n ? `${n} min` : 'Sans chrono'}</option>`)}</select></label>` : nothing}
    ${c.type === 'distri' ? html`<label>Ce que lit la personne qui trouve la carte<textarea id="ed-don" rows="2" maxlength="200" .value=${c.don ?? ''} @input=${ch('don')}></textarea></label><label>Qui gagne les points<select id="ed-seul" @change=${(e) => { M.edite = { ...M.edite, seul: e.target.value === '1' }; dessiner(); }}><option value="0" ?selected=${!c.seul}>Les deux</option><option value="1" ?selected=${!!c.seul}>Seulement la personne qui donne</option></select></label>` : nothing}
    ${c.type === 'defi' ? html`<label>Sorte de défi<select id="ed-duel" @change=${(e) => { M.edite = { ...M.edite, duel: e.target.value === '1' }; dessiner(); }}><option value="0" ?selected=${!c.duel}>À réussir</option><option value="1" ?selected=${!!c.duel}>Duel contre {hasard} : les points vont à qui gagne</option></select></label>` : nothing}
    ${c.type === 'defi' && c.choix ? html`<p>Au choix : ${c.choix.map((o) => `${o.nom} (${pluriel(o.pts, 'point')})`).join(' ou ')}.</p>` : html`<label>Points<select id="ed-pts" @change=${ch('pts')}>${[1, 2, 3, 4, 5].map((n) => html`<option value=${n} ?selected=${n === c.pts}>${n}</option>`)}</select></label>`}</div>
    <button class="btn" ?disabled=${S.occupe || (texte && !c.texte?.trim())} @click=${async () => { const v = { type: c.type, nom: texte ? (c.nom ?? '').trim() : '', texte: texte ? c.texte.trim() : '', pts: c.pts, ...(c.type === 'distri' && c.don?.trim() ? { don: c.don.trim() } : {}), ...(c.type === 'distri' && c.seul ? { seul: true } : {}), ...(c.type === 'defi' && c.duel ? { duel: true } : {}), ...(c.type === 'defi' && c.choix ? { choix: c.choix } : {}), ...(texte && c.duree ? { duree: c.duree } : {}) }; await ecrireCarte(c.code, v); if (p) await net.patch({ [`prises/${c.code}/texte`]: v.texte.replace(HASARD, p.vise ? nomDe(p.vise) : 'quelqu’un'), [`prises/${c.code}/duree`]: v.duree ?? null, [`prises/${c.code}/nom`]: v.nom, ...(v.choix ? {} : { [`prises/${c.code}/pts`]: v.pts }) }).catch(() => {}); }}>Enregistrer</button>
    <div class="act centre">${p ? deux('raz', 'Remettre en jeu', () => agir(async () => { await net.poser(`public/prises/${c.code}`, null); M.edite = null; toast('Carte remise en jeu, scores corrigés.'); })) : nothing}${c.neuf || p ? nothing : deux('jeter', 'Supprimer', () => ecrireCarte(c.code, null))}</div>`, () => { M.edite = null; dessiner(); });
}

const ticket = (code) => html`<div class="ticket"><div class="souche">${svg('<svg viewBox="0 0 40 40"><path d="M2 34 15 9l7 12 4-6 12 19z" fill="#fff"/></svg>')}</div><div><small>Piste Noire</small><b>${code}</b><small>À taper dans l’appli</small></div></div>`;
const feuilleRegles = () => html`<div class="a4 regles-a4"><header><h1>Les règles</h1><p>${REGLES.but}</p></header>
  <ul>${REGLES.cartes.map(([k, n, t]) => html`<li class="t-${k}">${svg(picto(k))}<div><h2>${TYPES[k].nom}</h2><p>${t}</p></div><strong>${n}</strong></li>`)}</ul>
  <footer>${REGLES.savoir.map(([n, q, t]) => html`<div><strong>${n}</strong><p><b>${q}</b>${t}</p></div>`)}</footer></div>`;
function impression() {
  const codes = Object.keys(M.cartes).sort(), pages = []; for (let i = 0; i < codes.length; i += 32) pages.push(codes.slice(i, i + 32));
  return html`<div class="noprint"><p>${pages.length > 1 ? `${pages.length} feuilles` : 'Une feuille'} A4 de cartes à découper, plus une affiche avec le QR code et une page de règles. Toutes les cartes se ressemblent, pour garder la surprise.</p><div class="act">${b('Imprimer les cartes', () => imprimer('cartes'))}${b('Imprimer l’affiche', () => imprimer('affiche-a4'))}${b('Imprimer les règles', () => imprimer('regles-a4'))}</div></div>
  <div class="feuilles"><div class="a4 affiche-a4">${svg(affiche())}<h1>Piste<br>Noire</h1><div class="scan"><div class="qr">${svg(QR())}</div><p><b>Scanne, crée ton profil, et ouvre l’œil.</b>Des codes sont cachés dans tout le chalet.</p></div></div>${feuilleRegles()}${pages.map((p) => html`<div class="a4 cartes">${p.map(ticket)}</div>`)}</div>`;
}
function imprimer(q) { document.body.dataset.impression = q; setTimeout(() => print(), 50); }

const reglages = () => html`<div class="options"><label class="bascule"><span><b>Faire confiance aux joueurs</b>Les défis sont validés dès qu’on appuie sur « C’est fait », sans témoin.</span><input id="confiance" type="checkbox" .checked=${!!pub().etat?.confiance} @change=${(e) => agir(() => net.poser('public/etat/confiance', e.target.checked))}></label>
  <div><b>Recommencer la partie</b><p>Garde les profils et les cartes, efface les scores, les missions et les cartes jouées. Pratique après un test.</p>${deux('zero', 'Remettre la partie à zéro', () => agir(async () => { await net.patch({ prises: null, bonus: null, secrets: null, accus: null, 'etat/debut': null, 'etat/suite': null, ...finPassee() }); toast('Partie remise à zéro.'); }), 'rouge')}</div>
  <div><b>Tout effacer, profils compris</b><p>Remet l’appli comme neuve : profils, scores, missions et cartes jouées disparaissent, et chacun recrée son profil. Tes cartes, leurs codes imprimés et leurs textes sont gardés. C’est définitif.</p>${b(S.confirme === 'tout' ? `Oui, effacer ${pluriel(Object.keys(pub().joueurs ?? {}).length, 'profil')}` : 'Tout effacer', () => sur('tout', () => agir(async () => { await net.patch({ joueurs: null, prises: null, bonus: null, secrets: null, accus: null, 'etat/debut': null, 'etat/suite': null, ...finPassee() }); toast('L’appli est comme neuve.'); })), 'rouge')}</div></div>`;

export function vueMJ() {
  charger();
  if (M.refus) return html`<main class="etape"><h1>Ce lien MJ n’est pas valide</h1><p>Rouvre le lien complet que tu as reçu.</p></main>`;
  const o = { direct: ['En direct', direct], joueurs: ['Joueurs', joueurs], cartes: ['Cartes', cartes], impression: ['Imprimer', impression], reglages: ['Réglages', reglages] };
  return html`<main class="mj"><header class="noprint"><h1>Vue MJ</h1><div class="filtres" role="tablist">${Object.entries(o).map(([k, [t]]) => html`<button role="tab" aria-selected=${M.onglet === k} class=${M.onglet === k ? 'on' : ''} @click=${() => { M.onglet = k; dessiner(); }}>${t}</button>`)}</div></header><div class="mj-corps">${M.cartes || !['cartes', 'impression'].includes(M.onglet) ? o[M.onglet][1]() : html`<p class="vide">Chargement des cartes…</p>`}</div>${M.edite ? editeur() : nothing}</main>`;
}
