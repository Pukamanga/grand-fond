const M=require('../moteur.js'),A=require('assert');
const deb=()=>{const g=M.nouvelle();M.joue(g,0,'capitaine',{t:'depart',p:[2,2]});M.joue(g,1,'capitaine',{t:'depart',p:[4,2]});return g};
const ok=(g,e,r,a)=>{const x=M.joue(g,e,r,a);A(!x.erreur,JSON.stringify(a)+' '+x.erreur);return x};const ko=(g,e,r,a)=>A(M.joue(g,e,r,a).erreur,JSON.stringify(a)+' aurait dû être refusé');
let n=0;const T=(t,f)=>{f();n++;console.log('ok',t)};
T('ordre et verrou',()=>{const g=deb();A.equal(g.phase,'jeu');ok(g,0,'capitaine',{t:'cap',d:'S'});ko(g,0,'capitaine',{t:'cap',d:'S'});ko(g,0,'mecano',{t:'jauge',k:'mine'});ok(g,0,'second',{t:'jauge',k:'mine'});ko(g,0,'mecano',{t:'barre',i:0});ok(g,0,'mecano',{t:'barre',i:12});ok(g,0,'capitaine',{t:'cap',d:'S'});ko(g,0,'capitaine',{t:'cap',d:'N'})});
T('torpille',()=>{const g=deb();g.eq[0].jauge.torpille=3;ko(g,0,'capitaine',{t:'systeme',k:'torpille',p:[7,2]});ok(g,0,'capitaine',{t:'systeme',k:'torpille',p:[4,2]});ko(g,1,'capitaine',{t:'cap',d:'S'});ko(g,0,'capitaine',{t:'impact'});ok(g,0,'hote',{t:'impact'});A.deepEqual([g.eq[0].coque,g.eq[1].coque],[4,2]);A.equal(g.gel,null)});
T('panne bloque, circuit répare',()=>{const g=deb();g.eq[0].jauge.torpille=3;g.eq[0].barre=[0];ko(g,0,'capitaine',{t:'systeme',k:'torpille',p:[4,2]});g.eq[0].barre=[0,1,14];g.eq[0].ordre={d:'O',s:true,m:false};ok(g,0,'mecano',{t:'barre',i:18});A.deepEqual(g.eq[0].barre,[]);A.equal(g.eq[0].coque,4)});
T('panneau et radiations',()=>{const g=deb();g.eq[0].barre=[0,1,2,3,4];g.eq[0].ordre={d:'N',s:true,m:false};ok(g,0,'mecano',{t:'barre',i:5});A.equal(g.eq[0].coque,3);A.equal(g.eq[0].barre.length,0);const r=g.cases.map((z,i)=>z.t==='rad'?i:-1).filter(i=>i>=0);g.eq[1].barre=r.slice(0,-1);g.eq[1].ordre={d:g.cases[r.at(-1)].cap,s:true,m:false};ok(g,1,'mecano',{t:'barre',i:r.at(-1)});A.equal(g.eq[1].coque,3)});
T('sonar',()=>{const g=deb();g.eq[0].jauge.sonar=3;ok(g,0,'second',{t:'systeme',k:'sonar'});const R=i=>({t:'reponse',infos:i});ko(g,0,'capitaine',R([{k:'ligne',v:3},{k:'colonne',v:'A'}]));ko(g,1,'capitaine',R([{k:'ligne',v:3},{k:'colonne',v:'E'}]));ko(g,1,'capitaine',R([{k:'ligne',v:4},{k:'colonne',v:'A'}]));const x=ok(g,1,'capitaine',R([{k:'ligne',v:3},{k:'colonne',v:'A'}]));A(x.fx.some(f=>f.e===0&&/ligne 3, colonne A/.test(f.texte)))});
T('silence, 0 et 3 cases',()=>{const g=deb();g.eq[0].jauge.silence=6;ok(g,0,'capitaine',{t:'systeme',k:'silence',p:[2,2]});A.equal(g.eq[0].ordre,null);g.eq[0].jauge.silence=6;const x=ok(g,0,'capitaine',{t:'systeme',k:'silence',p:[2,5]});A.equal(g.eq[0].trace.length,3);A.equal(g.eq[0].ordre.d,'S');A(!x.fx.some(f=>f.e===1&&JSON.stringify(f).includes('"S"')))});
T('mine',()=>{const g=deb();g.eq[0].jauge.mine=3;ok(g,0,'capitaine',{t:'systeme',k:'mine',p:[3,2]});ko(g,0,'capitaine',{t:'cap',d:'E'});ok(g,0,'capitaine',{t:'saute',p:[3,2]});A.deepEqual([g.eq[0].coque,g.eq[1].coque],[3,3])});
T('surface',()=>{const g=deb();g.eq[0].mines=[[9,9]];g.eq[0].barre=[1];ok(g,0,'capitaine',{t:'surface'});ko(g,0,'capitaine',{t:'saute',p:[9,9]});ok(g,1,'capitaine',{t:'cap',d:'S'});for(let i=0;i<4;i++)ok(g,0,'mecano',{t:'secu'});A.equal(g.eq[0].barre.length,0);ok(g,0,'capitaine',{t:'cap',d:'S'})});
T('secret',()=>{const g=deb();const v=JSON.stringify(M.vue(g,1,['oreille','second','mecano']));A(!v.includes('"pos"')&&!v.includes('"mines"')&&!v.includes('"trace"'));const x=ok(g,0,'capitaine',{t:'cap',d:'S'});A(x.fx.filter(f=>f.e===1).every(f=>f.a==='oreille'));A(!('d' in (M.vue(g,0,['oreille']).ordre)))});
T('5000 parties au hasard',()=>{let s=7;const al=n=>{s=(s*48271)%2147483647;return s%n},un=l=>l[al(l.length)];let fins=0,coups=0;
 for(let p=0;p<5000;p++){const g=M.nouvelle();for(const e of[0,1])ok(g,e,'capitaine',{t:'depart',p:[al(15),al(15)]});
  for(let c=0;c<260&&g.phase==='jeu';c++){coups++;const e=al(2),t=g.eq[e];if(g.gel){if(g.gel.t==='torpille')ok(g,0,'hote',{t:'impact'});else{const q=g.gel.cible,P=g.eq[q].pos;ok(g,q,'capitaine',{t:'reponse',infos:[{k:'ligne',v:P[1]+1},{k:'colonne',v:M.LET[(P[0]+1)%15]}]})}continue}
   if(t.secu){ok(g,e,'mecano',{t:'secu'});continue}
   if(t.ordre&&!t.ordre.s){ok(g,e,'second',{t:'jauge',k:un(Object.keys(M.SYS).filter(k=>t.jauge[k]<g.tailles[k]))});continue}
   if(t.ordre&&!t.ordre.m){ok(g,e,'mecano',{t:'barre',i:un(g.cases.map((z,i)=>i).filter(i=>g.cases[i].cap===t.ordre.d&&!t.barre.includes(i)))});continue}
   const k=un(Object.keys(M.SYS));if(M.dispo(g,e,k)&&al(2)){const l=M.cibles(t,k);if(k==='mine'&&!l.length)continue;ok(g,e,M.SYS[k].qui,{t:'systeme',k,p:l.length?un(l):undefined,s:1+al(9)});continue}
   if(t.mines.length&&!al(4)){ok(g,e,'capitaine',{t:'saute',p:un(t.mines)});continue}
   const d=Object.keys(M.DIR).filter(d=>M.libre(t,d));ok(g,e,'capitaine',d.length?{t:'cap',d:un(d)}:{t:'surface'});
   A(t.coque>=0&&t.coque<=4&&t.barre.length<24)}if(g.phase==='fin')fins++}
 console.log('   ',coups,'coups,',fins,'parties finies')});
console.log(n,'tests passés');
