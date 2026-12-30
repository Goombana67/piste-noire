// Sons, vibrations, messages éphémères et confettis.
let ctx;
addEventListener('pointerdown', () => { try { ctx ??= new AudioContext(); ctx.resume(); } catch { /* sans son */ } });
const note = (f, t, d, type = 'triangle', v = .16) => {
  if (ctx?.state !== 'running') return;
  const o = ctx.createOscillator(), g = ctx.createGain(), a = ctx.currentTime + t;
  o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, a); g.gain.exponentialRampToValueAtTime(.001, a + d);
  o.connect(g).connect(ctx.destination); o.start(a); o.stop(a + d);
};
export const son = {
  bien: () => { [523, 659, 784, 1047].forEach((f, i) => note(f, i * .08, .25)); navigator.vibrate?.([30, 40, 60]); },
  mal: () => { [330, 262, 196].forEach((f, i) => note(f, i * .12, .3, 'sawtooth', .07)); navigator.vibrate?.([120, 60, 120]); },
  alerte: () => { [880, 660, 880].forEach((f, i) => note(f, i * .13, .16, 'square', .06)); navigator.vibrate?.([80, 40, 80, 40, 80]); },
  tic: () => note(700, 0, .06),
};
export function toast(texte, genre = '') {
  const e = document.createElement('div'); e.className = 'toast ' + genre; e.textContent = texte;
  const pile = document.getElementById('toasts'); pile.append(e); while (pile.children.length > 2) pile.firstChild.remove(); setTimeout(() => e.classList.add('part'), 4200); setTimeout(() => e.remove(), 4600);
}
export function confettis(n = 110) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = document.getElementById('confettis'), x = c.getContext('2d'); c.width = innerWidth; c.height = innerHeight;
  const cs = ['#FF6B57', '#FFD23F', '#1746D1', '#ffffff', '#1FA866'];
  const ps = Array.from({ length: n }, (_, i) => ({ x: innerWidth / 2, y: innerHeight * .45, vx: (Math.random() - .5) * 15, vy: -Math.random() * 15 - 3, r: Math.random() * 6, s: 6 + Math.random() * 7, c: cs[i % 5] }));
  let i = 0; const tour = () => {
    x.clearRect(0, 0, c.width, c.height);
    for (const p of ps) { p.x += p.vx; p.y += p.vy; p.vy += .42; p.vx *= .985; p.r += .13; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); x.restore(); }
    if (++i < 150) requestAnimationFrame(tour); else x.clearRect(0, 0, c.width, c.height);
  }; tour();
}
