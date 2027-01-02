/* L'automate : un équipage entier tenu par une machine, et les cartes marines où l'affronter.
   Il ne triche pas : il déduit la position ennemie du journal public (caps, STOP, explosions, réponses), jamais de l'état de l'autre équipe. */
(function(racine){
const M=typeof module!=='undefined'?require('./moteur.js'):racine.Moteur;
const{NB,LET,DIR,SYS}=M,CASES=NB*NB,DIRS=Object.keys(DIR);
/* Cartes originales, 15 cases sur 15. # : île. */
const MERS=[
 {nom:'Archipel des Formulaires',iles:[
  '...............',
  '..##.....#.....',
  '..#......##..#.',
  '......#......#.',
  '......#........',
  '.#.........##..',
  '.##....#.......',
  '......##....#..',
  '...#........#..',
  '...#.....#.....',
  '.........#...#.',
  '.##...#........',
  '.#....##...##..',
  '............#..',
  '...............']},
 {nom:'Passe du Trombone',iles:[
  '...............',
  '.....#.........',
  '.##..#....###..',
  '.#...#....#....',
  '.#.............',
  '......##.......',
  '...#...##...#..',
  '...##.......##.',
  '....#...#......',
  '........##.....',
  '.#.............',
  '.#....#.....#..',
  '.##...#....##..',
  '......#........',
  '...............']},
 {nom:'Grand Large du Service',iles:[
  '...............',
  '...............',
  '...#.......##..',
  '...##..........',
  '...............',
  '.......#.......',
  '...............',
  '.#..........#..',
  '.#...##.....#..',
  '...............',
  '..........#....',
  '...#......##...',
  '...............',
  '.......#.......',
  '...............']}];
/* erreur : part des caps que son oreille d'or prend pour un autre, sans s'en apercevoir. Il connaît cette part et en tient compte ; seuil : dégâts espérés avant de tirer ; detec, silence : envie de s'en servir. */
const NIVEAUX={
 apprenti:{nom:'Apprenti',erreur:.15,seuil:.6,detec:.35,silence:.1,flair:.3},
 titulaire:{nom:'Titulaire',erreur:.07,seuil:.85,detec:.8,silence:.6,flair:.8},
 redoutable:{nom:'Redoutable',erreur:.03,seuil:.95,detec:1,silence:1,flair:1}};
/* 0 : l'automate joue après chaque cap de l'équipage ; sinon, millisecondes entre deux caps. */
const RYTHMES=[0,20000,12000];

const id=p=>p[1]*NB+p[0],de=i=>[i%NB,Math.floor(i/NB)],alea=n=>Math.floor(Math.random()*n),un=l=>l[alea(l.length)];

/* ---------- pistage : toutes les positions encore possibles d'une équipe ----------
   Une piste est une case, la route qui y mène et son poids : {i, avant, w}. Un cap entendu ne tue pas les autres directions,
   il les rend peu probables : une erreur se rattrape au premier indice qui la contredit (île, sonar, explosion, surface). */
const PAR_CASE=12,NEGLIGE=1e-9;
const passe=(k,i)=>{for(let x=k.avant;x;x=x.avant)if(x.i===i)return true;return false};
const malEntendu=(d,erreur,hasard=Math.random)=>hasard()<erreur?DIRS.filter(x=>x!==d)[Math.floor(hasard()*3)]:d;
function piste(g,cible,erreur,entend=d=>malEntendu(d,erreur)){
  const mer=[];for(let i=0;i<CASES;i++)if(M.enMer(g,de(i)))mer.push({i,avant:null,w:1});
  let l=mer,lu=0,version=0,perdu=0;
  const cote={};for(const d of DIRS)cote[d]=Array.from({length:CASES},(_,i)=>{const p=M.pas(de(i),d);return M.enMer(g,p)?id(p):-1});
  const bouge=(k,d,f)=>{const i=cote[d][k.i];return i<0||passe(k,i)?null:{i,avant:k,w:k.w*f}};
  const parCase=()=>{const c=new Map();for(const k of l){const q=c.get(k.i);if(q)q.push(k);else c.set(k.i,[k])}return c};
  /* Les poids retombent à une somme de 1. Trop de routes vers une même case : les moins probables cèdent leur poids à la meilleure. */
  const range=()=>{let s=0;for(const k of l)s+=k.w;l=l.filter(k=>(k.w/=s)>NEGLIGE);if(l.length<=mer.length)return;
    l=[...parCase().values()].flatMap(q=>{if(q.length<=PAR_CASE)return q;q.sort((a,b)=>b.w-a.w);for(let i=PAR_CASE;i<q.length;i++)q[0].w+=q[i].w;return q.slice(0,PAR_CASE)})};
  const lis=(x,d)=>{
    const garde=f=>l=l.filter(k=>f(de(k.i)));
    if(x.t==='boum'){const z=x.k==='kaos'&&new Set(M.onde(g,x.p).map(id));garde(p=>(z?+z.has(id(p)):M.coupPorte(g,x,p))===x.n[cible]);return}
    if(x.e!==cible)return;
    if(x.t==='cap')l=DIRS.flatMap(y=>{const f=y===d?1-erreur:erreur/3;return f?l.map(k=>bouge(k,y,f)).filter(Boolean):[]});
    else if(x.t==='silence')l=l.flatMap(k=>{const r=[{i:k.i,avant:k.avant,w:k.w}];for(const y of DIRS)for(let n=0,q=k;n<4;n++){q=bouge(q,y,1);if(!q)break;r.push(q)}return r});
    else if(x.t==='surface'){garde(p=>M.secteur(p)===x.s);l=[...parCase()].map(([i,q])=>({i,avant:null,w:q.reduce((s,k)=>s+k.w,0)}))}
    else if(x.t==='torpille'){const z=new Set(M.portee(g,x.p).map(String));garde(p=>z.has(String(p)))}
    else if(x.t==='asgard'){const z=new Set(M.droit(g,x.p).map(id));garde(p=>z.has(id(p)))}
    else if(x.t==='vudrone')garde(p=>(M.secteur(p)===x.s)===x.oui);
    else if(x.t==='vusonar')garde(p=>x.infos.filter(i=>M.vrai(i,p)).length===1)};
  const neuf=()=>mer.map(k=>({...k}));l=neuf();
  return{suis(){const j=g.ia.journal;for(;lu<j.length;lu++){const x=j[lu],d=x.t==='cap'&&x.e===cible?entend(x.d):null;lis(x,d);version++;
      if(!l.length){perdu++;l=neuf();lis(x,d);if(!l.length)l=neuf()} // plus rien ne colle : il repart de ce dernier indice
      range()}
      return this},
    get version(){return version},get perdu(){return perdu},
    /* [[case, probabilité]…] */
    cases(){const n=new Map();let s=0;for(const k of l){n.set(k.i,(n.get(k.i)||0)+k.w);s+=k.w}return[...n].map(([i,x])=>[de(i),x/s])}}}
/* Combien de cases se partagent vraiment le doute : 1 s'il est sûr, même s'il garde quelques cases improbables en tête. */
const doute=l=>1/l.reduce((s,[,x])=>s+x*x,0);
const memoires=new WeakMap();
/* Après un rechargement, les pistes se refont en relisant le journal. */
const memoire=(g,m,niv)=>{let a=memoires.get(g);if(!a)memoires.set(g,a=[]);return a[m]||(a[m]={eux:piste(g,1-m,niv.erreur),moi:piste(g,m,0),vu:-1})};

/* ---------- pannes ---------- */
const cout=(g,t,i)=>{const z=g.cases[i],c=M.complete(g.cases,t.barre,i);if(c==='circuit')return-4;if(c)return 60;
  if(z.t==='rad'){const r=g.cases.filter(q=>q.t==='rad').length,n=t.barre.filter(j=>g.cases[j].t==='rad').length;return 1+5*n/r}
  let v=M.enPanne(g,t,z.t)?.4:{arme:5,detec:2.5,spec:g.ext?4.5:2}[z.t];if(z.c)v-=.7*(1+t.barre.filter(j=>g.cases[j].c===z.c).length);return v};
const symbole=(g,t,d)=>g.cases.map((z,i)=>i).filter(i=>!t.barre.includes(i)&&(!DIR[d]||g.cases[i].cap===d)).map(i=>[i,cout(g,t,i)]).sort((a,b)=>a[1]-b[1])[0];
/* Cases encore atteignables : de quoi ne pas s'enfermer. */
const place=(g,route,p,max=45)=>{const vu=new Set(route.map(id));vu.add(id(p));const f=[p];let n=0;while(f.length&&n<max){const q=f.shift();n++;for(const d of DIRS){const r=M.pas(q,d);if(M.enMer(g,r)&&!vu.has(id(r))){vu.add(id(r));f.push(r)}}}return n-1};

/* ---------- décision de l'équipe m, sans horloge : {role, a} ou null ---------- */
const espoir=(l,p)=>l.reduce((s,[q,x])=>s+x*M.souffle(q,p),0);
/* Toute la réaction qu'un tir déclencherait, parmi ses propres mines : celles de l'ennemi, il ne sait pas où elles sont. */
const suites=(g,m,b)=>M.reaction(g,{...b,e:m},M.mines(g,m).filter(x=>x.k!==b.k||id(x.p)!==id(b.p)));
const total=(g,l,q)=>l.reduce((s,b)=>s+M.coupPorte(g,b,q),0);
/* Équipement spécial : quand il est prêt, l'automate s'en sert comme un joueur, avec ce qu'il a entendu. Un tir à 1 dégât demande moins de certitude.
   Sacrifice d'Ulysse : la détection d'abord, la torpille jamais. */
const PETIT=.6,SACRIFICES=['sonar','drone','silence','mine'];
function equipement(g,m,niv,mem,eux,mieux){
  const t=g.eq[m],x=t.eqp,a=y=>({role:'capitaine',a:Object.assign({t:'systeme',k:'scenario'},y)});
  if(x==='ulysse'){const s=SACRIFICES.find(k=>!t.hs.includes(k));return s&&(t.coque<3||t.coque<M.COQUE&&t.hs.length<2)?a({s}):null}
  if(x==='trident'){const l=M.EQUIP.trident.choix.filter(k=>!t.pirate.includes(k)&&!g.eq[1-m].hs.includes(k));return l.length?a({s:l.includes('torpille')&&Math.random()<niv.flair?'torpille':un(l)}):null}
  if(x==='kraken'){const c=mieux(eux.slice().sort((u,v)=>v[1]-u[1]).slice(0,12).map(([p])=>p),x);return c&&c[1]>=niv.seuil*PETIT?a({p:c[0]}):null}
  if(x==='asgard'){const c=mieux(M.droit(g,t.pos),x);return c&&c[1]>=niv.seuil*.8?a({p:c[0]}):null}
  if(x==='kaos'&&t.kaos.length<2){const c=M.cibles(g,t,'scenario').filter(p=>place(g,obstacles(t).concat([p]),t.pos)>12).map(p=>{const z=new Set(M.onde(g,p).map(id));return[p,eux.reduce((s,[q,w])=>s+(z.has(id(q))?w:0),0)*4+z.size*.05+Math.random()]}).sort((u,v)=>v[1]-u[1])[0];return c?a({p:c[0]}):null}
  return null}
/* Minos : il ne connaît que l'arme qui arrive, pas la case. Le Kraken ne fait qu'un dégât, il le laisse parfois passer. */
const pare=(g,m,quoi)=>{const t=g.eq[m];return t.jauge.scenario>=M.taille(g,t,'scenario')&&!M.enPanne(g,t,'spec')&&(t.coque<3||quoi!=='Kraken'||Math.random()<.5)};
const obstacles=t=>t.route.concat(t.mouille,t.kaos);
function systeme(g,m,niv,mem){
  const t=g.eq[m],pretes=k=>M.dispo(g,m,k)&&!M.enPanne(g,t,SYS[k].type),eux=mem.eux.cases();
  /* Jamais un tir dont la réaction le toucherait lui-même. */
  const reste=g.eq[1-m].coque,mieux=(l,k)=>l.map(p=>[p,suites(g,m,{k,p})]).filter(([,b])=>!total(g,b,t.pos)).map(([p,b])=>[p,eux.reduce((s,[q,x])=>s+x*Math.min(reste,total(g,b,q)),0)]).sort((a,b)=>b[1]-a[1])[0];
  const mine=mieux(t.mouille,'mine');if(mine&&mine[1]>=niv.seuil)return{role:'capitaine',a:{t:'saute',p:mine[0]}};
  if(t.kaos.length&&!M.enPanne(g,t,'spec')){const c=mieux(t.kaos,'kaos');/* Ses deux mines Kaos à l'eau, il hésite moins. */if(c&&c[1]>=niv.seuil*(t.kaos.length>1?.25:.4))return{role:'capitaine',a:{t:'saute',p:c[0]}}}
  const ligne=t.eqp==='asgard'&&pretes('scenario')&&mieux(M.droit(g,t.pos),'asgard');
  if(pretes('torpille')){const c=mieux(M.cibles(g,t,'torpille'),'torpille');if(c&&c[1]>=niv.seuil&&!(ligne&&ligne[1]>=c[1]))return{role:'capitaine',a:{t:'systeme',k:'torpille',p:c[0]}}}
  if(g.ext&&pretes('scenario')){const x=equipement(g,m,niv,mem,eux,mieux);if(x)return x}
  if(doute(eux)>7&&Math.random()<niv.detec){
    if(pretes('sonar'))return{role:'second',a:{t:'systeme',k:'sonar'}};
    if(pretes('drone')){const s=Array(10).fill(0);for(const[p,x]of eux)s[M.secteur(p)]+=x;const b=s.map((x,i)=>[i,Math.abs(x-.5)]).slice(1).sort((a,b)=>a[1]-b[1])[0];if(b[1]<.42)return{role:'second',a:{t:'systeme',k:'drone',s:b[0]}}}}
  if(pretes('silence')&&Math.random()<niv.silence&&doute(mem.moi.cases())<=12){const c=M.cibles(g,t,'silence').slice(1).map(p=>[p,place(g,obstacles(t),p)+M.trajet(p,t.pos)*3+Math.random()*14]).sort((a,b)=>b[1]-a[1])[0];if(c&&c[1]>12)return{role:'capitaine',a:{t:'systeme',k:'silence',p:c[0]}}}
  if(pretes('mine')&&t.mouille.length<3){const c=M.cibles(g,t,'mine').filter(p=>place(g,obstacles(t).concat([p]),t.pos)>12).map(p=>[p,espoir(eux,p)*4-(M.caps(g,t).some(d=>id(M.pas(t.pos,d))===id(p))?1:0)+Math.random()]).sort((a,b)=>b[1]-a[1])[0];if(c)return{role:'capitaine',a:{t:'systeme',k:'mine',p:c[0]}}}
  return null}
function cap(g,m,niv,mem){
  const t=g.eq[m],eux=mem.eux.cases(),arme=t.jauge.torpille>=g.tailles.torpille&&!M.enPanne(g,t,'arme');
  const loin=p=>eux.reduce((s,[q,x])=>s+x*Math.min(12,M.trajet(p,q)),0),sur=doute(eux)<40?niv.flair:.25*niv.flair;
  const l=M.caps(g,t).map(d=>{const p=M.pas(t.pos,d),n=place(g,obstacles(t),p),c=symbole(g,t,d)[1],e=loin(p);
    return{d,c,n,v:Math.min(n,45)*.25-c*1.1-(arme?Math.abs(e-3):-Math.min(e,8)*.6)*sur+Math.random()*2.5}}).sort((a,b)=>b.v-a.v);
  const surface={role:'capitaine',a:{t:'surface'}};
  /* Enfermé par ses propres mines, même après une surface : il en fait sauter une. */
  const miennes=t.mouille.concat(M.enPanne(g,t,'spec')?[]:t.kaos);
  if(!l.length&&t.route.length===1&&miennes.length)return{role:'capitaine',a:{t:'saute',p:miennes.sort((a,b)=>M.ecart(a,t.pos)-M.ecart(b,t.pos))[0]}};
  if(!l.length||l[0].c>=60)return surface;
  const pannes=['arme','detec','spec'].filter(y=>M.enPanne(g,t,y)).length;
  if(l[0].n<1&&t.barre.length>4||t.barre.length>=10&&pannes===3&&doute(mem.moi.cases())>15)return surface;
  return{role:'capitaine',a:{t:'cap',d:l[0].d}}}
/* Place de l'équipement spécial dans l'ordre des jauges : tout de suite, sinon après la torpille. */
const RANG={trident:1,kaos:1,ulysse:1};
function jauge(g,m,niv,mem){const t=g.eq[m],vide=k=>(k!=='scenario'||g.ext)&&!t.hs.includes(k)&&t.jauge[k]<M.taille(g,t,k),l=Object.keys(SYS).filter(vide);
  if(Math.random()>niv.flair)return un(l);const ordre=doute(mem.eux.cases())>12?['torpille','sonar','drone','mine','silence']:['torpille','mine','silence','sonar','drone'];ordre.splice(RANG[t.eqp]||0,0,'scenario');return ordre.find(vide)}
/* Une info vraie, une fausse, de types différents, dans le désordre. */
function reponse(p){const v={ligne:p[1]+1,colonne:LET[p[0]],secteur:M.secteur(p)},tout={ligne:Array.from({length:NB},(_,i)=>i+1),colonne:[...LET],secteur:[1,2,3,4,5,6,7,8,9]};
  const a=un(Object.keys(v)),b=un(Object.keys(v).filter(k=>k!==a)),l=[{k:a,v:v[a]},{k:b,v:un(tout[b].filter(x=>x!==v[b]))}];return Math.random()<.5?l:l.reverse()}
/* libre : a-t-il le droit de donner un cap maintenant ? */
function decide(g,m,niveau,libre=true){
  const t=g.eq[m],niv=NIVEAUX[niveau]||NIVEAUX.titulaire,l=g.gel;
  if(g.phase==='depart')return t.pret?null:{role:'capitaine',a:{t:'pret',eqp:g.ext?un(Object.keys(M.EQUIP)):undefined,p:un(M.cibles(g,t,'depart').filter(p=>place(g,[],p)>20))}};
  if(g.phase!=='jeu')return null;
  if(l&&l.t==='contre')return l.cible===m?{role:'capitaine',a:{t:'contre',oui:pare(g,m,l.quoi)}}:null;
  if(l)return l.t==='sonar'&&l.cible===m?{role:'capitaine',a:{t:'sonar',infos:reponse(t.pos)}}:null;
  /* En surface, il ne change d'équipement que si le sien ne sert plus à rien. */
  if(t.secu&&g.ext&&(t.eqp==='trident'&&t.pirate.length>=4||t.eqp==='ulysse'&&SACRIFICES.every(k=>t.hs.includes(k))))return{role:'capitaine',a:{t:'equipe',eqp:un(Object.keys(M.EQUIP).filter(k=>k!==t.eqp&&k!=='ulysse'&&!(k==='trident'&&t.pirate.length>=4)))}};
  if(t.secu)return{role:'mecano',a:{t:'secu'}};
  if(t.du)return{role:'mecano',a:{t:'barre',i:g.cases.findIndex((z,i)=>z.t==='rad'&&!t.barre.includes(i))}};
  const mem=memoire(g,m,niv);mem.eux.suis();mem.moi.suis();
  if(t.ordre)return t.suit.s?{role:'mecano',a:{t:'barre',i:symbole(g,t,t.ordre)[0]}}:{role:'second',a:{t:'jauge',k:jauge(g,m,niv,mem)}};
  /* Il ne réfléchit à ses systèmes que s'il s'est passé quelque chose. */
  if(mem.vu!==mem.eux.version){mem.vu=mem.eux.version;const s=systeme(g,m,niv,mem);if(s)return s}
  return libre?cap(g,m,niv,mem):null}

/* ---------- horloge de la partie : l'équipe 1 est l'automate ----------
   Rend {e, role, a} quand c'est le moment d'agir. Il conduit aussi les réponses que l'appli connaît : explosions et drones. */
const VOL=5200,MECHE=1700,VOL_DRONE=2400,GESTE=1100;
/* Le temps laissé pour sortir Minos ; passé ce délai, l'attaque arrive. */
const CONTRE=8000;
/* L'Asgard vole plus longtemps, pour qu'on entende « Torpille en approche ! » puis l'alléluia, court si le tir est perdu. Les dégâts tombent aux trois quarts du complet, avec l'alarme. Le temps passé à attendre Minos compte, et l'annonce calme de Minos va toujours à sa fin. */
const VOL_ASGARD=15000,ALLELUIA=[3900,1900];
const vol=(l,t)=>l.quoi==='Asgard'?Math.min(VOL_ASGARD,Math.max(MECHE,(l.chant||t+7700)+ALLELUIA[+!!l.perdu]-t)):l.quoi==='Mine'||l.quoi==='Mine Kaos'?MECHE:l.vite?Math.min(VOL_ASGARD,Math.max(MECHE,(l.chant||t)-t)):VOL;
function pense(g,t){
  const a=g.ia,l=g.gel,moi=g.eq[1];if(g.phase==='fin')return null;
  if(l&&!l.des){l.des=t+(l.t==='boum'?vol(l,t):l.t==='drone'?VOL_DRONE:l.t==='contre'?(l.cible?2200+Math.random()*3500:CONTRE):3800);return null}
  if(l){if(t<l.des)return null;a.quand=t+1500;
    if(l.t==='boum')return{e:l.rep[0]===null?0:1,role:'capitaine',a:{t:'degats'}};
    if(l.t==='drone')return{e:l.cible,role:'capitaine',a:{t:'drone'}};
    if(l.t==='contre'&&!l.cible)return{e:0,role:'capitaine',a:{t:'contre',oui:false}};
    const r=decide(g,1,a.niveau);return r&&Object.assign({e:1},r)}
  if(t<a.quand)return null;
  const tour=!a.rythme,libre=(tour?a.credit>0:t>=a.cap)&&t>=(a.annonce||0); // pas de cap par-dessus l'annonce d'un système chargé
  if(moi.secu&&tour&&!libre)return null; // en surface, il laisse passer trois caps
  const r=decide(g,1,a.niveau,libre);if(!r)return null;
  a.quand=t+GESTE*(.8+Math.random()*.5)+(moi.secu&&!tour?5000:0);
  if(r.a.t==='jauge'&&moi.jauge[r.a.k]+1===M.taille(g,moi,r.a.k)){a.quand=t+2600;a.annonce=t+6500}
  if(r.a.t==='cap'){a.quand=t+3300;if(tour)a.credit--;else a.cap=t+a.rythme*(.8+Math.random()*.4)}
  if(r.a.t==='systeme'&&r.a.k==='silence'&&tour)a.credit--;
  if(r.a.t==='surface')a.quand=t+(tour?1500:6000);
  return Object.assign({e:1},r)}
const passe_=(l,t)=>{if(!l.des){l.des=t+CONTRE;return null}return t<l.des?null:{e:l.cible,role:'capitaine',a:{t:'contre',oui:false}}};
/* Entre deux équipes, l'appli répond aux explosions et aux drones à la place des équipes qui ont la carte à l'écran. */
function repond(g,t){const l=g.gel;if(!l||g.phase!=='jeu'||l.t==='sonar')return null;
  if(l.t==='contre')return passe_(l,t);
  const e=l.t==='drone'?l.cible:[0,1].find(q=>l.rep[q]===null&&M.numerique(g,q));if(e===undefined||!M.numerique(g,e))return null;
  if(!l.des){l.des=t+(l.t==='drone'?VOL_DRONE:vol(l,t));return null}
  return t<l.des?null:{e,role:'capitaine',a:{t:l.t==='drone'?'drone':'degats'}}}
const X={repond,MERS,NIVEAUX,RYTHMES,decide,pense,piste,malEntendu,doute};
if(typeof module!=='undefined')module.exports=X;else racine.IA=X;
})(typeof window!=='undefined'?window:globalThis);
