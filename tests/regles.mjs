import {calculer,etatVote,etatPiege} from '../js/logique.js'; import a from 'assert';
const v=(base,vs,now=1000)=>etatVote({vt:0.5,base,votes:Object.fromEntries(vs.map((x,i)=>[i,{v:x,t:i+1}]))},now).etat;
a.equal(v(8,[1,1,1]),'ouvert');a.equal(v(8,[1,1,1,0]),'gagne');a.equal(v(8,[1,1,0,0]),'ouvert');a.equal(v(8,[1,1,0,0,0]),'perdu');a.equal(v(8,[1],2e5),'nul');a.equal(v(8,[1,1,0,0],2e5),'perdu');
const J={a:{nom:'A'},b:{nom:'B'},c:{nom:'C'}};
const base={joueurs:J,etat:{debut:1},secrets:{a:{cible:'b',mission:'chute',faculte:'miroir'},b:{cible:'c',mission:'devant',faculte:'bouclier'},c:{cible:'a',mission:'jumeau',faculte:'sangfroid'}}};
let r=calculer({...base,prises:{X:{type:'tir',pts:1,j:'b',cible:'a',t:2,tt:3},Y:{type:'tir',pts:1,j:'a',cible:'b',t:4,tt:5},Z:{type:'tir',pts:1,j:'a',cible:'b',t:6,tt:7}}},100);
a.deepEqual(r.scores,{a:0,b:-2,c:0});a.equal(r.missions.a.etat,true);
r=calculer({...base,prises:{P:{type:'piege',pts:1,j:'a',t:1,passes:[{j:'a',t:1},{j:'c',t:9}]}}},130e3);a.equal(r.scores.c,0);r=calculer({...base,prises:{P:{type:'piege',pts:1,j:'a',t:1,passes:[{j:'a',t:1},{j:'c',t:9}]}}},250e3);a.deepEqual(r.scores,{a:0,b:0,c:-1});
r=calculer({...base,etat:{debut:1,fin:500}},900);a.deepEqual(r.scores,{a:0,b:0,c:3});console.log('règles ok');
