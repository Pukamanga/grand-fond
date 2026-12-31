/* L'automate : règles à l'écran, cartes, honnêteté, parties complètes. */
const M=require('../moteur.js'),IA=require('../ia.js'),A=require('assert');
let n=0;const T=(t,f)=>{f();n++;console.log('ok',t)};
const ok=(g,e,r,a)=>{const x=M.joue(g,e,r,a);A(!x.erreur,JSON.stringify(a)+' '+x.erreur);return x},ko=(g,e,r,a)=>A(M.joue(g,e,r,a).erreur,JSON.stringify(a)+' aurait dû être refusé');
const VIDE={nom:'essai',iles:Array(15).fill('.'.repeat(15)).map((l,y)=>y===5?'....#..........':l)};
const deb=(a=[4,7],b=[10,10],mer=VIDE,rythme=20000)=>{const g=M.nouvelle({appel:0,mer,ia:{niveau:'titulaire',rythme}});ok(g,0,'capitaine',{t:'pret',p:a});ok(g,1,'capitaine',{t:'pret',p:b});return g};
const suite=(g,e)=>{const t=g.eq[e];if(!t.suit.s)ok(g,e,'second',{t:'jauge',k:Object.keys(M.SYS).find(k=>k!=='scenario'&&t.jauge[k]<g.tailles[k])});ok(g,e,'mecano',{t:'barre',i:g.cases.findIndex((z,i)=>!t.barre.includes(i)&&(t.ordre==='?'||z.cap===t.ordre))});t.barre=[]};
T('cartes : 15 sur 15, mer d\'un seul tenant',()=>{for(const m of IA.MERS){A.equal(m.iles.length,15);A(m.iles.every(l=>/^[.#]{15}$/.test(l)));const g={mer:m},mer=[];for(let i=0;i<225;i++){const p=[i%15,Math.floor(i/15)];if(M.enMer(g,p))mer.push(p)}
  const vu=new Set([String(mer[0])]),f=[mer[0]];while(f.length){const q=f.pop();for(const d in M.DIR){const r=M.pas(q,d);if(M.enMer(g,r)&&!vu.has(String(r))){vu.add(String(r));f.push(r)}}}A.equal(vu.size,mer.length,m.nom)}});
T('caps : île, bord, route, un seul à la fois',()=>{const g=deb();ko(g,0,'second',{t:'cap',d:'N'});const x=ok(g,0,'capitaine',{t:'cap',d:'N'});A.deepEqual(g.eq[0].pos,[4,6]);A(x.fx.some(f=>f.e===0&&f.son==='cap-N'));A(x.fx.some(f=>f.e===1&&f.voix==='auto-N'));
  ko(g,0,'capitaine',{t:'cap',d:'O'});ko(g,0,'mecano',{t:'barre',i:g.cases.findIndex(z=>z.cap==='S')});suite(g,0);A.equal(g.eq[0].ordre,null);ko(g,0,'second',{t:'jauge',k:'mine'});ko(g,0,'capitaine',{t:'cap',d:'N'});ko(g,0,'capitaine',{t:'cap',d:'S'});ok(g,0,'capitaine',{t:'cap',d:'E'});
  const h=deb([0,0]);ko(h,0,'capitaine',{t:'cap',d:'N'});ko(M.nouvelle({mer:VIDE}),0,'capitaine',{t:'pret',p:[4,5]});ko(M.nouvelle(),0,'capitaine',{t:'cap',d:'N'})});
T('le cap ennemi ne s\'écrit nulle part',()=>{const g=deb(),x=ok(g,1,'capitaine',{t:'cap',d:'O'});A(x.fx.filter(f=>f.e===0).every(f=>f.a==='oreille'));const v=JSON.stringify(M.vue(g,0,['capitaine','second','mecano','oreille']));A(!v.includes('journal')&&!v.includes('eux":{"pos'))});
T('gomme limitée au cap en cours',()=>{const g=deb();ok(g,0,'capitaine',{t:'cap',d:'E'});ok(g,0,'second',{t:'jauge',k:'mine'});ok(g,0,'second',{t:'gomme',k:'mine'});ok(g,0,'second',{t:'jauge',k:'sonar'});const i=g.cases.findIndex(z=>z.cap==='E');ok(g,0,'mecano',{t:'barre',i});ko(g,0,'mecano',{t:'gomme',i});ko(g,0,'second',{t:'gomme',k:'sonar'})});
T('torpille : portée, dégâts calculés par l\'appli, mine détruite',()=>{const g=deb([4,7],[7,7]),t=g.eq[0];t.jauge.torpille=3;ko(g,0,'capitaine',{t:'systeme',k:'torpille',p:[9,7]});A.equal(t.jauge.torpille,3);g.eq[1].mouille=[[6,6]];g.eq[1].mines=1;ok(g,0,'capitaine',{t:'systeme',k:'torpille',p:[6,6]});A.equal(M.vue(g,0,['capitaine']).gel.moi,false);
  ok(g,0,'capitaine',{t:'degats'});ok(g,1,'capitaine',{t:'degats'});A.deepEqual([g.eq[0].coque,g.eq[1].coque],[4,3]);A.deepEqual([g.eq[1].mouille,g.eq[1].mines],[[],0])});
T('une torpille contourne les îles, sans les traverser',()=>{const g={mer:{iles:VIDE.iles.map((l,y)=>y===5?'...###.........':l)}},v=p=>M.portee(g,[4,6]).some(q=>String(q)===String(p));A(!v([4,4])&&!v([4,5])&&v([4,10])&&v([2,4])&&!v([3,4])&&!v([4,6]))});
T('mine, silence, surface, drone et sonar',()=>{const g=deb([4,7],[10,10]),t=g.eq[0];Object.assign(t.jauge,{mine:3,silence:6,drone:4});ko(g,0,'capitaine',{t:'systeme',k:'mine',p:[4,7]});ok(g,0,'capitaine',{t:'systeme',k:'mine',p:[5,8]});ko(g,0,'capitaine',{t:'saute',p:[1,1]});
  ok(g,0,'capitaine',{t:'cap',d:'N'});suite(g,0);ko(g,0,'capitaine',{t:'systeme',k:'silence',p:[4,3]});const x=ok(g,0,'capitaine',{t:'systeme',k:'silence',p:[8,6]});A(x.fx.filter(f=>f.e===1).every(f=>!/est|8/.test(f.texte||'')));A.deepEqual([t.pos,t.ordre,t.route.length],[[8,6],'E',6]);suite(g,0);
  ok(g,0,'capitaine',{t:'cap',d:'S'});suite(g,0);t.jauge.silence=6;ok(g,0,'capitaine',{t:'systeme',k:'silence',p:[8,7]});A.equal(t.ordre,'?');suite(g,0);
  ok(g,0,'capitaine',{t:'cap',d:'S'});suite(g,0);ok(g,0,'capitaine',{t:'systeme',k:'drone',s:9});ok(g,1,'capitaine',{t:'drone'});A.equal(g.ia.journal.at(-1).oui,true);
  g.eq[1].jauge.sonar=3;ok(g,1,'second',{t:'systeme',k:'sonar'});ko(g,0,'capitaine',{t:'sonar',infos:[{k:'ligne',v:9},{k:'colonne',v:'I'}]});ko(g,0,'capitaine',{t:'sonar',infos:[{k:'ligne',v:1},{k:'colonne',v:'A'}]});ok(g,0,'capitaine',{t:'sonar',infos:[{k:'ligne',v:9},{k:'colonne',v:'A'}]});
  const y=ok(g,0,'capitaine',{t:'surface',s:1});A(y.fx.some(f=>f.e===1&&/secteur 5/.test(f.texte)));A.deepEqual(t.route,[t.pos]);A.equal(t.mouille.length,1)});
T('jauges pleines : le second n\'a rien à cocher',()=>{const g=deb();for(const k in M.SYS)if(k!=='scenario')g.eq[0].jauge[k]=g.tailles[k];ok(g,0,'capitaine',{t:'cap',d:'E'});ko(g,0,'second',{t:'jauge',k:'mine'});ok(g,0,'mecano',{t:'barre',i:g.cases.findIndex(z=>z.cap==='E')});A.equal(g.eq[0].ordre,null)});
T('la vraie position reste toujours parmi celles que l\'automate envisage, s\'il entend tout',()=>{for(let p=0;p<60;p++){let perdu=0;partie('titulaire','titulaire',p%3,g=>{const s=IA.piste(g,0,0).suis();if(!s.cases().some(([q])=>String(q)===String(g.eq[0].pos)))perdu++},12);A.equal(perdu,0)}});
/* Chacun son tour : un cap complet, puis l'autre. Un accès à la position adverse pendant la réflexion fait échouer le test. */
function partie(n0,n1,mer,vois,pas=1e9){const g=M.nouvelle({appel:0,mer:IA.MERS[mer],ia:{niveau:n1,rythme:20000}}),N=[n0,n1];let e=0,caps=0,k=0;
  const pense=q=>{const x=g.eq[1-q],cache={};for(const c of['pos','route','trace','mouille','jauge','barre'])cache[c]=Object.getOwnPropertyDescriptor(x,c),Object.defineProperty(x,c,{configurable:true,get(){throw new Error('l\'automate regarde '+c)}});try{return IA.decide(g,q,N[q])}finally{for(const c in cache)Object.defineProperty(x,c,cache[c])}};
  while(g.phase!=='fin'&&caps<1500){A(++k<4e4,'partie bloquée');
    if(g.phase==='depart'){for(const q of[0,1]){const x=pense(q);if(x)ok(g,q,x.role,x.a)}continue}
    if(g.gel){const l=g.gel;if(l.t==='sonar'){const x=pense(l.cible);ok(g,l.cible,x.role,x.a)}else ok(g,l.t==='boum'?(l.rep[0]===null?0:1):l.cible,'capitaine',{t:l.t==='boum'?'degats':'drone'});continue}
    const x=pense(e);ok(g,e,x.role,x.a);if(x.a.t==='cap'){caps++;if(vois&&caps%pas===0)vois(g)}
    if(!g.gel&&!g.eq[e].ordre&&['barre','surface','secu'].includes(x.a.t))e=1-e}
  return g}
T('oreille d\'or de l\'automate : elle se trompe parfois, de moins en moins selon le grade',()=>{const{apprenti:a,titulaire:t,redoutable:r}=IA.NIVEAUX;A(a.erreur>t.erreur&&t.erreur>r.erreur&&r.erreur>0&&a.erreur<=.2);
  let n=0;for(let i=0;i<20000;i++){const d=IA.malEntendu('N',t.erreur);A(M.DIR[d]);if(d!=='N')n++}A(Math.abs(n/20000-t.erreur)<.015,n/20000)});
T('il doute au lieu de se perdre : des caps mal entendus n\'excluent pas la vraie case',()=>{let exclu=0,naif=0,vus=0;for(let p=0;p<12;p++){const h=[],oreille=()=>{let c=0;return d=>{if(h[c]===undefined)h[c]=IA.malEntendu(d,.15);return h[c++]}};let s,n;
  partie('titulaire','titulaire',p%3,g=>{s=s||IA.piste(g,0,.15,oreille());n=n||IA.piste(g,0,0,oreille());const v=q=>!q.suis().cases().some(([x])=>String(x)===String(g.eq[0].pos));vus++;if(v(s))exclu++;if(v(n))naif++},6)}
  A(exclu<=vus*.02,exclu+' sur '+vus);A(naif>vus*.1,'le témoin naïf devrait se perdre : '+naif+' sur '+vus)});
T('un cap mal entendu est rattrapé par les indices suivants',()=>{const g=deb([0,14],[10,10]),j=g.ia.journal,c=d=>j.push({t:'cap',e:0,d}),s=IA.piste(g,0,.07,(k=>d=>k++===3?'S':d)(0)),proba=p=>(s.suis().cases().find(([q])=>String(q)===String(p))||[0,0])[1];
  j.push({t:'surface',e:0,s:7});for(let i=0;i<4;i++)c('N');const doute=proba([0,10]);A(doute>0&&doute<.1);j.push({t:'vudrone',e:0,s:4,oui:false},{t:'vudrone',e:0,s:7,oui:true});for(let i=0;i<3;i++)c('E');j.push({t:'vudrone',e:0,s:7,oui:true});const avant=s.suis().perdu;A.equal(avant,0);
  j.push({t:'vusonar',e:0,infos:[{k:'ligne',v:11},{k:'colonne',v:'N'}]});A(proba([3,10])>doute*3,'il devrait remonter : '+doute+' puis '+proba([3,10]))});
T('système chargé : l\'oreille ennemie l\'entend une fois, sans rien d\'écrit, et aucun cap ne le couvre',()=>{const g=deb([2,12],[12,9],IA.MERS[2],12000);let t=Date.now()+1e4,fin=0,n=0;
  for(let i=0;i<4000&&g.phase==='jeu'&&n<4;i++){t+=250;const x=IA.pense(g,t);if(g.gel&&g.gel.t==='sonar')g.gel=null;if(!x)continue;const plein=x.a.t==='jauge'&&g.eq[x.e].jauge[x.a.k]+1===g.tailles[x.a.k],r=ok(g,x.e,x.role,x.a),l=r.fx.filter(f=>/^pret-/.test(f.voix||''));if(x.a.t==='cap')A(t>=fin);
    A.equal(l.length,plein?1:0);if(plein){n++;fin=t+6200;A.deepEqual([l[0].e,l[0].a,l[0].voix],[0,'oreille','pret-'+x.a.k]);A(!r.fx.some(f=>f.e===0&&f.texte))}}
  A(n===4);for(const k in M.SYS)if(k!=='scenario')A(require('fs').existsSync(__dirname+'/../voix/pret-'+k+'.mp3'))});
T('aucun sous-marin ne traverse une île ni ne saute de case',()=>{for(let p=0;p<60;p++)for(const t of partie('titulaire','redoutable',p%3).eq)t.trace.forEach((q,i)=>{A(M.enMer({mer:IA.MERS[p%3]},q));if(i)A.equal(M.trajet(q,t.trace[i-1]),1)})});
T('300 parties complètes, sans coup refusé ni regard sur l\'ennemi',()=>{let fins=0;const v=[0,0];for(let p=0;p<300;p++){const g=partie('apprenti',p%2?'titulaire':'redoutable',p%3);if(g.phase==='fin')fins++;if(g.gagnant>=0)v[g.gagnant]++}A(fins>=297,fins+' finies');A(v[1]>v[0]*1.5,'le meilleur grade devrait gagner : '+v);console.log('    apprenti',v[0],', grades supérieurs',v[1])});
T('horloge : il attend nos caps, et trois caps après sa surface',()=>{const g=deb([2,12],[12,9],IA.MERS[2],0);let t=Date.now()+1e4;const court=(d=60)=>{let c=0;for(let i=0;i<d*4&&g.phase==='jeu';i++){t+=250;g.eq[1].jauge.silence=0;const x=IA.pense(g,t);if(x){ok(g,x.e,x.role,x.a);if(x.e&&x.a.t==='cap')c++}if(g.gel&&g.gel.t==='sonar'&&g.gel.cible===0)ok(g,0,'capitaine',{t:'sonar',infos:[{k:'ligne',v:g.eq[0].pos[1]+1},{k:'secteur',v:M.secteur(g.eq[0].pos)%9+1}]})}return c};
  A.equal(court(),0);ok(g,0,'capitaine',{t:'cap',d:'E'});suite(g,0);A.equal(court(),1);A.equal(court(),0);
  ok(g,1,'capitaine',{t:'surface'});for(let i=0;i<3;i++){A(g.eq[1].secu);ok(g,0,'capitaine',{t:'cap',d:M.caps(g,g.eq[0])[0]});suite(g,0);court()}
  ok(g,0,'capitaine',{t:'cap',d:M.caps(g,g.eq[0])[0]});suite(g,0);A.equal(court(),1);A.equal(g.eq[1].secu,0);
  ok(g,0,'capitaine',{t:'surface'});A.equal(court(90),3);
  const h=deb([2,12],[12,9],IA.MERS[2],12000);let c=0,u=Date.now()+1e4;for(let i=0;i<480;i++){u+=250;const x=IA.pense(h,u);if(x){ok(h,x.e,x.role,x.a);if(x.a.t==='cap')c++}if(h.gel&&h.gel.t==='sonar')break}A(c>=6&&c<=13,c+' caps en 2 min')});
T('un automate rechargé retrouve le fil',()=>{const g=partie('titulaire','titulaire',0),h=JSON.parse(JSON.stringify(g));h.phase='jeu';h.gel=null;h.eq[1].secu=h.eq[1].du=0;A(IA.decide(h,1,'titulaire'))});
console.log(n,'tests passés');
