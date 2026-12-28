const M=require('../moteur.js'),A=require('assert');
const deb=()=>{const g=M.nouvelle();ok(g,0,'capitaine',{t:'pret'});ok(g,1,'capitaine',{t:'pret'});return g};
const ok=(g,e,r,a)=>{const x=M.joue(g,e,r,a);A(!x.erreur,JSON.stringify(a)+' '+x.erreur);return x};const ko=(g,e,r,a)=>A(M.joue(g,e,r,a).erreur,JSON.stringify(a)+' aurait dû être refusé');
const sons=(x,e,a)=>x.fx.filter(f=>f.e===e&&f.a===a).map(f=>f.son);
let n=0;const T=(t,f)=>{f();n++;console.log('ok',t)};
T('départ',()=>{const g=M.nouvelle();ko(g,0,'second',{t:'jauge',k:'mine'});ok(g,0,'capitaine',{t:'pret'});A.equal(g.phase,'depart');ok(g,1,'capitaine',{t:'pret'});A.equal(g.phase,'jeu')});
T('planches libres, sans cap ni ordre',()=>{const g=deb();ko(g,0,'capitaine',{t:'cap',d:'S'});ko(g,0,'mecano',{t:'jauge',k:'mine'});for(let i=0;i<3;i++)ok(g,0,'second',{t:'jauge',k:'mine'});ko(g,0,'second',{t:'jauge',k:'mine'});ok(g,0,'mecano',{t:'barre',i:0});ok(g,0,'mecano',{t:'barre',i:20});ko(g,0,'mecano',{t:'barre',i:0});ko(g,0,'second',{t:'barre',i:3})});
T('OK dans le casque ennemi, hélice quand les deux ont joué',()=>{const g=deb();A.deepEqual(sons(ok(g,0,'second',{t:'jauge',k:'mine'}),1,'oreille'),['oks']);A.deepEqual(sons(ok(g,0,'mecano',{t:'barre',i:0}),1,'oreille'),['okm','helice']);A.deepEqual(sons(ok(g,0,'mecano',{t:'barre',i:1}),1,'oreille'),['okm'])});
T('gomme',()=>{const g=deb();ko(g,0,'second',{t:'gomme',k:'mine'});ok(g,0,'second',{t:'jauge',k:'mine'});A.equal(ok(g,0,'second',{t:'gomme',k:'mine'}).fx.length,0);A.equal(g.eq[0].jauge.mine,0);ok(g,0,'mecano',{t:'barre',i:0});ok(g,0,'mecano',{t:'gomme',i:0});A.deepEqual(g.eq[0].barre,[]);ko(g,0,'capitaine',{t:'gomme',k:'mine'})});
T('torpille, chaque capitaine répond',()=>{const g=deb();g.eq[0].jauge.torpille=3;ko(g,0,'capitaine',{t:'systeme',k:'torpille',p:[15,2]});ok(g,0,'capitaine',{t:'systeme',k:'torpille',p:[4,2]});ok(g,1,'second',{t:'jauge',k:'mine'});ko(g,1,'capitaine',{t:'surface',s:1});ok(g,0,'capitaine',{t:'degats',n:1});ko(g,0,'capitaine',{t:'degats',n:1});A.equal(g.eq[0].coque,4);ko(g,1,'capitaine',{t:'degats',n:3});ok(g,1,'capitaine',{t:'degats',n:2});A.deepEqual([g.eq[0].coque,g.eq[1].coque],[3,2]);A.equal(g.gel,null)});
T('panne bloque, circuit répare',()=>{const g=deb();g.eq[0].jauge.torpille=3;g.eq[0].barre=[0];ko(g,0,'capitaine',{t:'systeme',k:'torpille',p:[4,2]});g.eq[0].barre=[0,1,14];ok(g,0,'mecano',{t:'barre',i:18});A.deepEqual(g.eq[0].barre,[]);A.equal(g.eq[0].coque,4)});
T('panneau et radiations',()=>{const g=deb();g.eq[0].barre=[0,1,2,3,4];A.equal(M.complete(g.cases,g.eq[0].barre,5),'panneau');ok(g,0,'mecano',{t:'barre',i:5});A.equal(g.eq[0].coque,3);A.equal(g.eq[0].barre.length,0);const r=g.cases.map((z,i)=>z.t==='rad'?i:-1).filter(i=>i>=0);g.eq[1].barre=r.slice(0,-1);ok(g,1,'mecano',{t:'barre',i:r.at(-1)});A.equal(g.eq[1].coque,3)});
T('sonar',()=>{const g=deb();g.eq[0].jauge.sonar=3;ok(g,0,'second',{t:'systeme',k:'sonar'});const R=i=>({t:'sonar',infos:i});ko(g,0,'capitaine',R([{k:'ligne',v:3},{k:'colonne',v:'A'}]));ko(g,1,'capitaine',R([{k:'ligne',v:3},{k:'ligne',v:4}]));ko(g,1,'capitaine',R([{k:'ligne',v:16},{k:'colonne',v:'A'}]));ko(g,1,'capitaine',R([{k:'ligne',v:3},{k:'colonne',v:'<b>'}]));const x=ok(g,1,'capitaine',R([{k:'ligne',v:3},{k:'colonne',v:'A'}]));A(x.fx.some(f=>f.e===0&&/ligne 3, colonne A/.test(f.texte)))});
T('drone',()=>{const g=deb();g.eq[0].jauge.drone=4;ko(g,0,'second',{t:'systeme',k:'drone',s:10});ok(g,0,'second',{t:'systeme',k:'drone',s:5});ko(g,0,'capitaine',{t:'drone',oui:true});const x=ok(g,1,'capitaine',{t:'drone',oui:true});A(x.fx.some(f=>f.e===0&&/est bien/.test(f.texte)))});
T('mine',()=>{const g=deb();ko(g,0,'capitaine',{t:'saute',p:[3,2]});g.eq[0].jauge.mine=3;ok(g,0,'capitaine',{t:'systeme',k:'mine'});A.equal(g.eq[0].mines,1);ok(g,0,'capitaine',{t:'saute',p:[3,2]});ok(g,1,'capitaine',{t:'degats',n:1});ok(g,0,'capitaine',{t:'degats',n:0});A.deepEqual([g.eq[0].coque,g.eq[1].coque,g.eq[0].mines],[4,3,0])});
T('surface',()=>{const g=deb();g.eq[0].mines=1;g.eq[0].barre=[1];ko(g,0,'capitaine',{t:'surface'});ok(g,0,'capitaine',{t:'surface',s:4});ko(g,0,'capitaine',{t:'saute',p:[9,9]});ko(g,0,'mecano',{t:'barre',i:3});ok(g,1,'second',{t:'jauge',k:'mine'});for(let i=0;i<4;i++)ok(g,0,'mecano',{t:'secu'});A.equal(g.eq[0].barre.length,0);ok(g,0,'mecano',{t:'barre',i:3})});
T('secret',()=>{const g=deb();g.eq[0].jauge.mine=3;ok(g,0,'capitaine',{t:'systeme',k:'mine'});A.equal(M.vue(g,0,['second']).mines,undefined);const v=M.vue(g,1,['oreille']);A(!('jauge' in v)&&!('barre' in v)&&!('mines' in v));const x=ok(g,0,'second',{t:'jauge',k:'sonar'});A(x.fx.filter(f=>f.e===1).every(f=>f.a==='oreille'&&!/sonar/i.test(JSON.stringify(f))))});
T('5000 parties au hasard',()=>{let s=7;const al=n=>{s=(s*48271)%2147483647;return s%n},un=l=>l[al(l.length)];let fins=0,coups=0;
 for(let p=0;p<5000;p++){const g=deb();
  for(let c=0;c<200&&g.phase==='jeu';c++){coups++;let e=al(2);const l=g.gel;
   if(l&&al(3)){if(l.t==='boum'){e=l.rep[0]===null?0:1;ok(g,e,'capitaine',{t:'degats',n:al(3)})}else if(l.t==='drone')ok(g,l.cible,'capitaine',{t:'drone',oui:!al(2)});else ok(g,l.cible,'capitaine',{t:'sonar',infos:[{k:'ligne',v:1+al(15)},{k:'secteur',v:1+al(9)}]});continue}
   const t=g.eq[e];if(t.secu){ok(g,e,'mecano',{t:'secu'});continue}
   const k=un(Object.keys(M.SYS));if(M.dispo(g,e,k)&&al(2)){ok(g,e,M.SYS[k].qui,{t:'systeme',k,p:[al(15),al(15)],s:1+al(9)});continue}
   if(!g.gel&&t.mines&&!al(4)){ok(g,e,'capitaine',{t:'saute',p:[al(15),al(15)]});continue}
   if(!g.gel&&!al(40)){ok(g,e,'capitaine',{t:'surface',s:1+al(9)});continue}
   if(al(2)){if(t.jauge[k]<g.tailles[k])ok(g,e,'second',{t:'jauge',k});else ok(g,e,'second',{t:'gomme',k})}
   else ok(g,e,'mecano',{t:'barre',i:un(g.cases.map((z,i)=>i).filter(i=>!t.barre.includes(i)))});
   A(t.coque>=0&&t.coque<=4&&t.barre.length<24)}if(g.phase==='fin')fins++}
 console.log('   ',coups,'coups,',fins,'parties finies')});
console.log(n,'tests passés');
