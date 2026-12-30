import {chromium} from 'playwright-core'; import http from 'http'; import fs from 'fs'; import path from 'path';
const R=path.resolve(import.meta.dirname,'..'), mt={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.woff2':'font/woff2','.png':'image/png'};
http.createServer((q,r)=>{const f=path.join(R,decodeURI(q.url.split('?')[0]).replace(/\/$/,'/index.html'));fs.readFile(f,(e,d)=>{r.writeHead(e?404:200,{'content-type':mt[path.extname(f)]??'text/plain','cache-control':'no-store'});r.end(d)})}).listen(8080);
await fetch('http://127.0.0.1:9000/chalet.json?ns=demo-chalet-default-rtdb',{method:'DELETE',headers:{Authorization:'Bearer owner'}});
const br=await chromium.launch({executablePath:'/usr/bin/google-chrome'}); fs.mkdirSync('vues',{recursive:true});
const err=[];process.on("uncaughtException",e=>{console.log("ERR",String(e).slice(0,600),err);process.exit(1)}); const page=async(o)=>{const c=await br.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,...o});const p=await c.newPage();p.setDefaultTimeout(7000);p.on('pageerror',e=>err.push(String(e)));p.on('console',m=>m.type()==='error'&&err.push(m.text()));return p};
const shot=(p,n)=>p.screenshot({path:`vues/${n}.png`}); const ok=(c,m)=>console.log(c?'ok  ':'RATÉ',m);
const mj=await page({viewport:{width:1200,height:850}}); await mj.goto('http://localhost:8080/#creer'); await mj.getByRole('button',{name:'Créer la partie'}).click(); await mj.locator('.mj .qr').waitFor();
const [cle,sec]=(await mj.evaluate(()=>location.hash.slice(1))).split('.');
const noms=['Yoann','Léa','Mehdi','Camille','Tom'], J={};
for(const [i,n] of noms.entries()){const p=J[n]=await page();await p.goto('http://localhost:8080/#'+cle);await p.getByRole('button',{name:'Créer mon profil'}).waitFor();if(!i)await shot(p,'01-accueil');await p.getByRole('button',{name:'Créer mon profil'}).click();if(!i)await shot(p,'02-pin');await p.locator('#pin').fill('123'+i);await p.locator('#nom').fill(n);if(!i)await shot(p,'03-nom');await p.getByRole('button',{name:'Continuer'}).click();for(let k=0;k<=i;k++)await p.locator('.de').click();if(!i)await shot(p,'04-avatar');await p.getByRole('button',{name:'C’est moi !'}).click();await p.getByText('Prêt au départ').waitFor().catch(async e=>{await shot(p,'err');throw e});}
await J.Yoann.waitForTimeout(1800);await shot(J.Yoann,'05-salon');await shot(mj,'06-mj-salon');
ok(!(await J.Yoann.locator('#code').count()),'pas de saisie avant lancement');
await mj.getByRole('button',{name:'Lancer la partie'}).click();await mj.getByRole('button',{name:/Lancer à 5/}).click();await J.Tom.locator('#code').waitFor();
const db=async(c,m='GET',b)=>(await fetch(`http://127.0.0.1:9000/chalet/${cle}/${c}.json?ns=demo-chalet-default-rtdb`,{method:m,headers:{Authorization:'Bearer owner'},body:b&&JSON.stringify(b)})).json();
const ids=Object.fromEntries(Object.entries(await db('public/joueurs')).map(([k,v])=>[v.nom,k]));
const secrets=await db('public/secrets');ok(Object.keys(secrets).length===5&&Object.entries(secrets).every(([k,s])=>s.cible!==k),'missions : 5, jamais soi-même');
for(const k in secrets)await db(`public/secrets/${k}/faculte`,'PUT','veinard'); // atouts neutralisés pour des scores prévisibles
await db(`public/secrets/${ids.Yoann}`,'PUT',{cible:ids.Tom,mission:'chute',faculte:'bouclier'});
const cartes=await db('cartes');ok(Object.keys(cartes).length===64,'64 cartes');const pris=[];const de=(t)=>{const c=Object.keys(cartes).find(k=>cartes[k].type===t&&!pris.includes(k));pris.push(c);return c};
const taper=async(n,c)=>{await J[n].locator('#code').fill(c.toLowerCase());await J[n].locator('.forfait .btn').click()}; const clic=(n,t)=>J[n].getByRole('button',{name:t}).last().click();
await shot(J.Yoann,'07-jouer');
let c=de('point');await Promise.all([taper('Léa',c),taper('Tom',c)]);await J.Léa.waitForTimeout(900);
const pr=await db('public/prises/'+c);const g=noms.find(n=>ids[n]===pr.j),perd=g==='Léa'?'Tom':'Léa';ok(await J[g].locator('.revele').count()===1&&await J[perd].locator('.revele').count()===0,'point : un seul gagnant en simultané');ok(/déjà pris/.test(await J[perd].locator('.erreur').innerText()),'message au second');await shot(J[g],'08-point');await clic(g,'Merci');
await taper('Mehdi','ZZZZ');await J.Mehdi.getByText('n’existe pas').waitFor();
c=de('tir');await taper('Mehdi',c);await J.Mehdi.waitForTimeout(700);await shot(J.Mehdi,'09-tir');await clic('Mehdi','Choisir ma cible');await shot(J.Mehdi,'10-cible');await J.Mehdi.locator('.tuile',{hasText:'Tom'}).click();await J.Tom.locator('.toast').first().waitFor();
c=de('tir');await taper('Mehdi',c);await clic('Mehdi','Choisir ma cible');await J.Mehdi.locator('.tuile',{hasText:'Yoann'}).click();
c=de('distri');await taper('Camille',c);await clic('Camille','Choisir à qui');await J.Camille.locator('.tuile',{hasText:'Mehdi'}).click();await J.Mehdi.getByText('te lance un défi').waitFor();await J.Mehdi.waitForTimeout(400);await shot(J.Mehdi,'11-offre');await clic('Mehdi','Je refuse');await J.Camille.waitForTimeout(600);await clic('Camille','Choisir à qui');ok(!(await J.Camille.locator('.feuille .tuile',{hasText:'Mehdi'}).count()),'refus : plus proposé à la même personne');await J.Camille.locator('.tuile',{hasText:'Yoann'}).click();await clic('Yoann','J’accepte');await clic('Camille','Réussi');
c=de('defi');await taper('Yoann',c);await J.Yoann.waitForTimeout(700);await shot(J.Yoann,'12-defi');await clic('Yoann','C’est noté');await clic('Yoann','C’est fait !');await mj.getByRole('button',{name:'Validé'}).waitFor();
c=de('discret');await taper('Camille',c);await clic('Camille','C’est noté');await clic('Camille','Je l’ai fait');for(const n of ['Tom','Mehdi'])await J[n].getByText('dit avoir réussi').waitFor();await J.Tom.waitForTimeout(400);await shot(J.Tom,'13-vote');await shot(J.Camille,'14-annonce');await clic('Tom','Oui, bravo');await J.Camille.waitForTimeout(500);await shot(mj,'15-mj-direct');await clic('Mehdi','Oui, bravo');
await mj.getByRole('button',{name:'Validé'}).click();
const cp=de('piege');await taper('Léa',cp);await J.Léa.waitForTimeout(700);await shot(J.Léa,'16-piege');if(await J.Yoann.locator('.voile').count())await J.Yoann.locator('.croix').click();await taper('Yoann',cp);await J.Léa.getByText('Piège refilé').waitFor();await clic('Yoann','Vite');ok(true,'piège refilé');
await db(`public/prises/${cp}/passes/0/t`,'PUT',Date.now()-200e3);await db(`public/prises/${cp}/passes/1/t`,'PUT',Date.now()-121e3);await J.Yoann.waitForTimeout(1500);
await mj.waitForTimeout(500);const lire=async(p)=>Object.fromEntries((await p.locator('.gens li').allInnerTexts()).map(x=>x.split('\n').slice(0,2)));
await mj.getByRole('tab',{name:'Joueurs'}).click();await shot(mj,'17-mj-joueurs');const sc=await lire(mj);console.log(sc);
const att={Yoann:1+2-1,Camille:1+3,Mehdi:0,Léa:0,Tom:-1};att[g]+=2;ok(noms.every(n=>parseInt(sc[n])===att[n]),'scores attendus '+JSON.stringify(att));
await J.Yoann.locator('.secret').click();await shot(J.Yoann,'18-jouer-mission');await J.Yoann.locator('.nav button').nth(1).click();await J.Yoann.waitForTimeout(5000);await J.Yoann.screenshot({path:'vues/19-classement.png',fullPage:true});
await mj.getByRole('tab',{name:'Cartes'}).click();await shot(mj,'20-mj-cartes');await mj.locator('.ligne',{hasText:cp}).click();await mj.waitForTimeout(400);await shot(mj,'21-mj-editeur');await mj.getByRole('button',{name:'Remettre en jeu'}).click();await mj.getByRole('button',{name:'Confirmer'}).click();await mj.waitForTimeout(700);await mj.getByRole('tab',{name:'Joueurs'}).click();ok(parseInt((await lire(mj)).Yoann)===3,'annuler le piège rend le point');
await mj.getByRole('tab',{name:'Imprimer'}).click();for(const q of ['cartes','affiche-a4']){await mj.evaluate(q=>{document.body.dataset.impression=q},q);await mj.pdf({path:`${q}.pdf`,preferCSSPageSize:true,printBackground:true})}
// retour avec le PIN sur un autre téléphone
const x=await page();await x.goto('http://localhost:8080/#'+cle);await x.getByRole('button',{name:'J’ai déjà un profil'}).click();await x.locator('.tuile',{hasText:'Léa'}).click();await x.locator('#pin').fill('9999');await x.getByText('pas le bon code').waitFor();await x.locator('#pin').fill('1231');await x.locator('#code').waitFor();ok(true,'reconnexion par PIN');
await mj.getByRole('tab',{name:'En direct'}).click();await mj.getByRole('button',{name:'Terminer'}).click();await mj.getByRole('button',{name:'Confirmer'}).click();await J.Yoann.getByText('Classement final').waitFor();await J.Yoann.waitForTimeout(2500);await J.Yoann.screenshot({path:'vues/22-fin.png',fullPage:true});
for(const n of noms){const w=await J[n].evaluate(()=>document.documentElement.scrollWidth);if(w>390)console.log('déborde',n,w)}
console.log('erreurs',err);await br.close();process.exit();
