// Temps réel sans SDK : flux SSE en lecture, écritures REST. Les cartes à usage unique sont
// prises avec « if-match: null_etag » : si deux personnes tapent le même code, une seule l'obtient.
import { BASE, SUFFIXE } from './config.js';
export const TS = { '.sv': 'timestamp' };

function poser(arbre, chemin, v) {
  const p = chemin.split('/').filter(Boolean);
  if (!p.length) return v ?? {};
  let n = arbre;
  for (const k of p.slice(0, -1)) n = n[k] = typeof n[k] === 'object' && n[k] ? n[k] : {};
  v === null ? delete n[p.at(-1)] : (n[p.at(-1)] = v);
  return arbre;
}

export class Reseau extends EventTarget {
  constructor(cle) { super(); this.cle = cle; this.pub = {}; this.pret = false; this.decalage = 0; this.enLigne = true; }
  url(c) { return `${BASE}/chalet/${this.cle}${c ? `/${c}` : ""}.json${SUFFIXE}`; }
  now() { return Date.now() + this.decalage; }
  async appel(methode, chemin, corps, entetes) {
    const ctl = new AbortController(), m = setTimeout(() => ctl.abort(), 12000);
    try {
      const r = await fetch(this.url(chemin), { method: methode, headers: entetes, body: corps === undefined ? undefined : JSON.stringify(corps), signal: ctl.signal });
      if (r.status === 412) return { pris: true, v: await r.json() };
      if (!r.ok) throw new Error(r.status === 401 ? 'refus' : 'reseau');
      const v = await r.json();
      // l'écriture confirmée compte tout de suite, sans attendre son retour par le flux
      if (methode === 'PUT' && chemin.startsWith('public/')) this.pub = poser(this.pub, chemin.slice(7), v);
      return { v };
    } finally { clearTimeout(m); }
  }
  lire(c) { return this.appel('GET', c).then((r) => r.v); }
  poser(c, v) { return this.appel('PUT', c, v); }
  prendre(c, v) { return this.appel('PUT', c, v, { 'if-match': 'null_etag' }); }
  patch(v) { return this.appel('PATCH', 'public', v); }
  racine(v) { return this.appel('PATCH', '', v); }
  async heure() {
    const a = Date.now();
    try { const { v } = await this.poser('public/horloge', TS); this.decalage = Math.round(v - (a + Date.now()) / 2); } catch { /* on garde l'heure du téléphone */ }
  }
  ouvrir() {
    clearTimeout(this._r); this.flux?.close(); this.signe = Date.now();
    const f = (this.flux = new EventSource(this.url('public')));
    const recu = (patch) => (e) => {
      if (f !== this.flux) return;
      this.signe = Date.now(); this.essais = 0;
      const { path, data } = JSON.parse(e.data);
      if (patch) for (const [k, v] of Object.entries(data)) this.pub = poser(this.pub, `${path}/${k}`, v);
      else this.pub = poser(this.pub, path, data);
      this.pret = true; this.enLigne = true;
      this.dispatchEvent(new Event('maj'));
    };
    f.addEventListener('put', recu(false)); f.addEventListener('patch', recu(true));
    f.addEventListener('keep-alive', () => { this.signe = Date.now(); });
    f.onerror = () => {
      if (f !== this.flux) return;
      f.close(); this.enLigne = false; this.dispatchEvent(new Event('maj'));
      this.essais = (this.essais ?? 0) + 1;
      this._r = setTimeout(() => this.ouvrir(), Math.min(15000, 800 * 2 ** this.essais));
    };
  }
  demarrer() {
    this.heure(); this.ouvrir();
    addEventListener('online', () => this.ouvrir());
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { this.heure(); if (this.flux.readyState !== 1 || Date.now() - this.signe > 45000) this.ouvrir(); } });
    setInterval(() => { if (document.visibilityState === 'visible' && Date.now() - this.signe > 75000) this.ouvrir(); }, 15000);
  }
}
export async function empreinte(...x) {
  const o = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(x.join('|')));
  return [...new Uint8Array(o)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
