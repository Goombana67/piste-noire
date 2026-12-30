// Taux de réussite estimé de chaque mission secrète, sur des soirées tirées au hasard : node tests/equilibre.mjs
import {calculer,MISSIONS,FACULTES} from '../js/logique.js';import {tirerSecrets} from '../js/paquet.js';
// Paquet du 31 décembre, sans les textes : type, points et particularités.
const C=(n,x)=>Array.from({length:n},()=>x),P=[...C(20,{type:'tir',pts:1}),...C(16,{type:'point',pts:1}),...C(5,{type:'piege',pts:1}),...C(10,{type:'discret',pts:3}),...C(9,{type:'defi',pts:2}),{type:'defi',pts:1},{type:'defi',pts:2,duel:true},{type:'distri',pts:1},{type:'distri',pts:1,seul:true}].map((c,i)=>['C'+i,c]);
const R=Math.random,un=t=>t[Math.floor(R()*t.length)],K=Object.keys(MISSIONS),F=Object.keys(FACULTES);
const mel=a=>{a=[...a];for(let i=a.length;i>1;){const j=Math.floor(R()*i--);[a[i],a[j]]=[a[j],a[i]]}return a};
// actif = chance que le porteur de mission agisse pour elle quand il en a l'occasion ; coop = part des cartes trouvées
export function soiree(N,{actif=.7,trouve=.9}={}){
  const ids=Array.from({length:N},(_,i)=>'j'+i),joueurs=Object.fromEntries(ids.map(i=>[i,{nom:i}])),sec=tirerSecrets(ids,K,F),w=ids.map(()=>Math.exp((R()+R()+R()-1.5)*1)),W=w.reduce((a,b)=>a+b);
  const qui=()=>{let x=R()*W;for(let i=0;i<N;i++)if((x-=w[i])<0)return ids[i];return ids[0]},autre=(...x)=>un(ids.filter(i=>!x.includes(i)));
  const M=j=>sec[j].mission,C=j=>sec[j].cible,act=()=>R()<actif;const pub={joueurs,etat:{debut:1,fin:1e9},secrets:sec,prises:{},accus:{}};let t=10;const sc={};for(const i of ids)sc[i]=0;
  for(const [code,c] of mel(P)){if(R()>trouve)continue;t+=1000;let j=qui();
    // aider sa cible à trouver des cartes
    for(const m of ids)if(['pisteur','ange','lanterne','rate'].includes(M(m))&&C(m)!==j&&m===j&&act()&&R()<.35){j=C(m);break}
    const p={type:c.type,pts:c.pts,j,t};pub.prises[code]=p;const m=M(j),x=C(j);
    if(c.type==='tir'){const tete=ids.filter(i=>i!==j).sort((a,b)=>sc[b]-sc[a]).slice(0,3);p.cible=['chute','sniper','claques','devant','podium'].includes(m)&&act()?x:R()<.5?un(tete):autre(j);if(['garde','lanterne'].includes(m)&&p.cible===x)p.cible=autre(j,x);p.tt=t;sc[p.cible]--}
    else if(c.type==='point')sc[j]++;
    else if(c.type==='defi'){const r=R();if(r<.1){p.non=t;p.aba=true;sc[j]-=4}else if(r<.2)p.non=t;else{p.ok=t;p.temoin=m==='temoin'&&act()?x:R()<.25?undefined:autre(j);if(c.duel){p.duel=true;p.vise=autre(j);p.gagnant=un([j,p.vise]);delete p.temoin;sc[p.gagnant]+=2}else sc[j]+=c.pts}}
    else if(c.type==='discret'){const ch=ids.find(i=>M(i)==='balance'&&i!==j);const r=R();if(ch&&act()&&R()<.15)p.grille={j:ch,t};else if(r<.12){p.non=t;p.aba=true;sc[j]-=4}else if(r<.32)p.grille={j:autre(j),t};else if(r<.45)p.non=t;else{p.ok=t;p.vt=t-9;p.votes=Object.fromEntries(mel(ids.filter(i=>i!==j)).slice(0,Math.ceil((N-1)/2)).map(i=>[i,{v:R()<.8,t:t-5}]));if(m==='temoin'&&act())p.votes[x]={v:true,t:t-5};sc[j]+=3}}
    else if(c.type==='distri'){let y=autre(j);if(R()<.15){p.refus={[y]:t};y=autre(j,y)}p.cible=y;p.acc=t;if(R()<.85){p.ok=t;if(c.seul)p.seul=true}else p.non=t}
    else if(c.type==='piege'){p.passes=[{j,t}];let h=j;while(R()<(p.passes.length>1?.4:.65)&&p.passes.length<N){const libres=ids.filter(i=>!p.passes.some(q=>q.j===i));if(!libres.length)break;h=M(h)==='patate'&&act()&&libres.includes(C(h))?C(h):un(libres);p.passes.push({j:h,t:t+p.passes.length})}}
  }
  // soupçons à tort
  let k=0;for(const j of ids){let n=(R()<.45)+(R()<.25);const parano=ids.find(i=>M(i)==='parano'&&C(i)===j);if(parano&&act()&&R()<.4)n++;if(M(j)==='balance'&&act()&&R()<.4)pub.accus['a'+k++]={de:j,cible:C(j),t:++t};const f=ids.find(i=>M(i)==='fantome'&&C(i)===j);if(f&&act()&&R()<.7)pub.accus['a'+k++]={de:j,cible:f,t:++t};while(n-->0)pub.accus['a'+k++]={de:j,cible:autre(j),t:++t}}
  return calculer(pub,2e9)}
if(process.argv[1].endsWith('equilibre.mjs')){const T={};for(const [nom,o] of [['actif',{actif:.7}],['passif',{actif:0}]])for(const N of [8,12,15]){const n={},g={};for(let i=0;i<+(process.argv[2]??4000);i++){const r=soiree(N,o);for(const m of Object.values(r.missions)){n[m.mission]=(n[m.mission]??0)+1;g[m.mission]=(g[m.mission]??0)+!!m.etat}}for(const m of K)(T[m]??={})[nom+N]=Math.round(100*g[m]/n[m])}console.table(T)}
