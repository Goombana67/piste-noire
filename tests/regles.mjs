import {calculer, defiTermine,etatVote,etatPiege,MISSIONS,avecSeuil} from '../js/logique.js'; import a from 'assert';
const v=(base,vs,now=1000)=>etatVote({vt:0.5,base,votes:Object.fromEntries(vs.map((x,i)=>[i,{v:x,t:i+1}]))},now).etat;
a.equal(v(8,[1,1,1]),'ouvert');a.equal(v(8,[1,1,1,0]),'gagne');a.equal(v(8,[1,1,0,0]),'ouvert');a.equal(v(8,[1,1,0,0,0]),'perdu');a.equal(v(8,[1],2e5),'nul');a.equal(v(8,[1,1,0,0],2e5),'perdu');
const J={a:{nom:'A'},b:{nom:'B'},c:{nom:'C'}};
const base={joueurs:J,etat:{debut:1},secrets:{a:{cible:'b',mission:'chute',n:2,faculte:'miroir'},b:{cible:'c',mission:'devant',faculte:'bouclier'},c:{cible:'a',mission:'garde',faculte:'sangfroid'}}};
let r=calculer({...base,prises:{X:{type:'tir',pts:1,j:'b',cible:'a',t:2,tt:3},Y:{type:'tir',pts:1,j:'a',cible:'b',t:4,tt:5},Z:{type:'tir',pts:1,j:'a',cible:'b',t:6,tt:7}}},100);
a.deepEqual(r.scores,{a:0,b:-2,c:0});a.equal(r.missions.a.etat,true);
r=calculer({...base,prises:{P:{type:'piege',pts:1,j:'a',t:1,passes:[{j:'a',t:1},{j:'c',t:9}]}}},130e3);a.equal(r.scores.c,0);r=calculer({...base,prises:{P:{type:'piege',pts:1,j:'a',t:1,passes:[{j:'a',t:1},{j:'c',t:9}]}}},250e3);a.deepEqual(r.scores,{a:0,b:0,c:-1});
r=calculer({...base,etat:{debut:1,fin:500}},900);a.deepEqual(r.scores,{a:0,b:0,c:5});
// les missions « qui a fait quoi à qui » : a vise b, jugées en cours de partie puis à la fin
const m=(mission,pub,fin,n)=>calculer({joueurs:J,etat:{debut:1,...(fin?{fin:500}:{})},secrets:{a:{cible:'b',mission,faculte:'veinard',...(n==null?{}:{n})}},...pub},900).missions.a.etat;
const tir=(j,cible,t)=>({type:'tir',pts:1,j,cible,t,tt:t}), piege=(x,y)=>({type:'piege',pts:1,j:x,t:1,passes:[{j:x,t:1},{j:y,t:9}]});
for(const [k,oui,non] of [
  ['sniper',{prises:{X:tir('a','b',2)}},{prises:{X:tir('c','b',2)}}],
  ['patate',{prises:{X:piege('c','b')}},{prises:{X:piege('c','a')}}],
  ['claques',{prises:{X:tir('c','b',2),Y:tir('a','b',3),Z:tir('a','b',4)}},{prises:{X:tir('c','b',2),Y:tir('a','b',3)}}],
  ['fantome',{accus:{q:{de:'b',cible:'a',t:3}}},{accus:{q:{de:'c',cible:'a',t:3}}}],
  ['temoin',{prises:{X:{type:'discret',pts:3,j:'a',t:1,vt:2,base:2,votes:{b:{v:true,t:3}}}}},{prises:{X:{type:'discret',pts:3,j:'a',t:1,vt:2,base:2,votes:{c:{v:true,t:3}}}}}],
  ['temoin',{prises:{X:{type:'defi',pts:2,j:'a',temoin:'b',t:1,ok:3}}},{prises:{X:{type:'defi',pts:2,j:'a',temoin:'c',t:1,ok:3}}}],
  ['parano',{accus:{q:{de:'b',cible:'c',t:3}}},{accus:{q:{de:'c',cible:'b',t:3}}}],
  ['balance',{prises:{X:{type:'discret',pts:3,j:'c',t:1,grille:{j:'a',t:3}},Y:{type:'discret',pts:3,j:'a',t:1,grille:{j:'b',t:9}}}},{}],
]){a.equal(m(k,oui),true,k);a.equal(m(k,non),null,k);a.equal(m(k,non,1),false,k);}
a.equal(m('balance',{prises:{X:{type:'discret',pts:3,j:'c',t:1,grille:{j:'b',t:3}}}}),false);
const un={prises:{X:tir('c','b',2)}},deux={prises:{X:tir('c','b',2),Y:tir('a','b',3)}};
a.equal(m('garde',un,0,1),null);a.equal(m('garde',un,1,1),true);a.equal(m('garde',deux,0,1),false);a.equal(m('garde',un,0,0),false);a.equal(m('garde',{},1,0),true);
a.equal(m('chute',deux,0,2),true);a.equal(m('chute',deux,1,3),false);a.equal(m('podium',un,1),true);a.equal(m('lanterne',un,1),false);a.equal(m('lanterne',{},1),true);
for(const nb of [3,8,12,15,30])for(const k in MISSIONS){const x=calculer({joueurs:J,secrets:{a:avecSeuil({cible:'b',mission:k,faculte:'veinard'},nb)}},9).missions.a.texte;a.ok(!/[{}]|undefined/.test(x),k+x);}
r=calculer({...base,secrets:{},prises:{X:{type:'discret',pts:3,j:'b',t:1,grille:{j:'a',t:3}}},accus:{q:{de:'c',cible:'b',t:4}}},900);a.deepEqual(r.scores,{a:1,b:0,c:-2});
console.log('règles ok');
r=calculer({...base,secrets:{},prises:{X:{type:'distri',pts:1,seul:true,j:'a',cible:'b',t:1,ok:3},Y:{type:'distri',pts:1,j:'c',t:1,non:3,aba:true}}},900);a.deepEqual(r.scores,{a:1,b:0,c:-4});console.log('distri ok');

// égalité départagée aux défis réussis, puis vraie égalité ; fin quand tous les défis sont terminés
r=calculer({...base,secrets:{},prises:{X:{type:'defi',pts:2,j:'b',t:1,ok:2},W:{type:'defi',pts:2,j:'c',t:1,non:2}},bonus:{q:{j:'a',d:2,t:3},s:{j:'c',d:2,t:3}},etat:{debut:1,defis:3}},900);
a.deepEqual(r.classement.map((j)=>[j.id,j.pts,j.rang]).sort(),[['a',2,2],['b',2,1],['c',2,2]]);a.equal(r.classement[0].id,'b');a.deepEqual(r.defis,{total:3,finis:2});
{const d=(p,now=900e3)=>defiTermine({type:'discret',t:1,...p},now);a.equal(d({}),false);a.equal(d({vt:1,base:4,votes:{}}),false);a.equal(d({vt:1,base:2,votes:{x:{v:false,t:2}}}),true);a.equal(d({non:3}),true);a.equal(d({grille:{j:'a',t:3}}),true);a.equal(defiTermine({type:'defi',fait:3},9),false);}
console.log('égalité et fin ok');
