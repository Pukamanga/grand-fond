/* Règles du jeu, sans affichage ni réseau. Un seul appareil (l'hôte) fait tourner ce moteur. */
(function(racine){
const NB=15,LET='ABCDEFGHIJKLMNO',COQUE=4;
const DIR={N:[0,-1,'nord'],E:[1,0,'est'],S:[0,1,'sud'],O:[-1,0,'ouest']};
const SYS={mine:{nom:'Mine',type:'arme',qui:'capitaine'},torpille:{nom:'Torpille',type:'arme',qui:'capitaine'},drone:{nom:'Drone',type:'detec',qui:'second'},sonar:{nom:'Sonar',type:'detec',qui:'second'},silence:{nom:'Silence',type:'spec',qui:'capitaine'},scenario:{nom:'Scénario',type:'spec',qui:'capitaine'}};
const TYPES={arme:'Mine et torpille',detec:'Drone et sonar',spec:'Silence et scénario',rad:'Radiation'};
/* Disposition d'exemple, inventée. La vraie vient du fichier de planches chargé par les joueurs. */
const EXEMPLE=[['N','arme','A'],['N','spec','A'],['N','detec','B'],['N','rad',''],['N','detec',''],['N','arme',''],['E','arme','B'],['E','spec','B'],['E','detec','C'],['E','rad',''],['E','spec',''],['E','rad',''],['S','arme','C'],['S','spec','C'],['S','detec','A'],['S','rad',''],['S','arme',''],['S','detec',''],['O','detec','A'],['O','arme','B'],['O','spec','C'],['O','rad',''],['O','spec',''],['O','rad','']].map(([cap,t,c])=>({cap,t,c}));
const TAILLES={mine:3,torpille:3,drone:4,sonar:3,silence:6,scenario:4};

const nom=p=>LET[p[0]]+(p[1]+1);
const secteur=p=>1+Math.floor(p[0]/5)+3*Math.floor(p[1]/5);
const dehors=(x,y)=>!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>=NB||y>=NB;
const cheb=(a,b)=>Math.max(Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1]));
const pareil=(a,b)=>a[0]===b[0]&&a[1]===b[1];
const equipe=()=>({pos:null,trace:[],mines:[],jauge:{mine:0,torpille:0,drone:0,sonar:0,silence:0,scenario:0},barre:[],coque:COQUE,ordre:null,secu:0,pret:false});
const nouvelle=(o={})=>({phase:'depart',cases:o.cases||EXEMPLE,tailles:Object.assign({},TAILLES,o.tailles),eq:[equipe(),equipe()],gel:null,gagnant:null,n:0});

const pris=(t,x,y)=>t.trace.some(p=>pareil(p,[x,y]))||t.mines.some(p=>pareil(p,[x,y]));
const libre=(t,d)=>{if(!t.pos||!DIR[d])return false;const x=t.pos[0]+DIR[d][0],y=t.pos[1]+DIR[d][1];return!dehors(x,y)&&!pris(t,x,y)};
const enPanne=(g,t,type)=>g.cases.some((z,i)=>z.t===type&&t.barre.includes(i));
const dispo=(g,e,k)=>{const t=g.eq[e];return g.phase==='jeu'&&!g.gel&&!t.secu&&!!SYS[k]&&t.jauge[k]>=g.tailles[k]&&!enPanne(g,t,SYS[k].type)&&!(k==='silence'&&t.ordre)};
const cibles=(t,k)=>{const r=[];if(!t.pos)return r;const p=t.pos;
  if(k==='silence'){r.push(p);for(const d in DIR)for(let n=1;n<=4;n++){const x=p[0]+DIR[d][0]*n,y=p[1]+DIR[d][1]*n;if(dehors(x,y)||pris(t,x,y))break;r.push([x,y])}return r}
  for(let x=0;x<NB;x++)for(let y=0;y<NB;y++){const m=Math.abs(x-p[0])+Math.abs(y-p[1]);if(k==='torpille'?m>0&&m<=4:k==='mine'&&cheb([x,y],p)===1&&!pris(t,x,y))r.push([x,y])}
  return r};

/* Chaque effet : {e: équipe concernée, a: 'salle' | 'oreille' | 'texte', ...}
   'salle' = bruit dans la salle de e ; 'oreille' = bruit dans le casque de l'oreille d'or de e ; 'texte' = message à toute l'équipe e. */
function joue(g,e,role,act){
  const t=g.eq[e],a=1-e,u=g.eq[a],fx=[];
  const non=m=>({erreur:m,fx:[]});
  const salle=(son,ret)=>fx.push({e,a:'salle',son,ret});
  const oreille=(son,x)=>fx.push(Object.assign({e:a,a:'oreille',son},x));
  const dit=(q,texte)=>fx.push({e:q,a:'texte',texte});
  const deux=texte=>{dit(0,texte);dit(1,texte)};
  const degat=(q,n)=>{if(!n)return;const v=g.eq[q];v.coque=Math.max(0,v.coque-n);fx.push({e:q,a:'salle',son:'alarme',ret:.8});fx.push({e:1-q,a:'oreille',son:'craque',ret:.8})};
  const bilan=()=>{const m=[0,1].filter(q=>!g.eq[q].coque);if(m.length){g.phase='fin';g.gel=null;g.gagnant=m.length===2?-1:1-m[0]}};
  const explose=(p,quoi)=>{const n=[0,1].map(q=>{const c=cheb(p,g.eq[q].pos);return c===0?2:c===1?1:0});
    for(const q of[0,1]){fx.push({e:q,a:'salle',son:'boum'});fx.push({e:q,a:'oreille',son:'boum'})}
    degat(0,n[0]);degat(1,n[1]);
    for(const q of[0,1])dit(q,`${quoi} en ${nom(p)}. ${n[q]?`Vous prenez ${n[q]} dégât${n[q]>1?'s':''}.`:'Vous n\'avez rien.'} ${n[1-q]?`L'ennemi en prend ${n[1-q]}.`:'L\'ennemi n\'a rien.'}`);
    bilan()};
  if(g.phase==='fin')return non('La partie est finie.');
  g.n++;

  if(g.phase==='depart'){
    if(role!=='capitaine'||act.t!=='depart'||dehors(...(act.p||[])))return non('On attend le choix des départs.');
    t.pos=act.p.slice(0,2);t.pret=true;
    if(u.pret){g.phase='jeu';deux('Plongée ! La partie commence.');for(const q of[0,1])fx.push({e:q,a:'salle',son:'ballast'})}
    else dit(e,`Départ en ${nom(t.pos)}. On attend l'autre équipe.`);
    return{fx}}

  if(g.gel){
    if(g.gel.t==='sonar'&&act.t==='reponse'&&role==='capitaine'&&g.gel.cible===e){
      const vrai={ligne:t.pos[1]+1,colonne:LET[t.pos[0]],secteur:secteur(t.pos)},r=act.infos;
      if(!Array.isArray(r)||r.length!==2||r[0].k===r[1].k||r.some(i=>!(i.k in vrai)))return non('Il faut deux infos de types différents.');
      const val=i=>i.k==='colonne'?String(i.v).toUpperCase():Number(i.v);
      if(r.some(i=>i.k==='colonne'?LET.indexOf(val(i))<0||val(i).length!==1:!(val(i)>=1&&val(i)<=(i.k==='ligne'?NB:9))))return non('Une des infos n\'existe pas sur la carte.');
      if(r.filter(i=>val(i)===vrai[i.k]).length!==1)return non('Il faut exactement une info vraie et une info fausse.');
      const txt=r.map(i=>`${i.k} ${val(i)}`).join(', ');g.gel=null;
      dit(a,`Sonar : ${txt}. L'une des deux est fausse.`);dit(e,`Réponse envoyée : ${txt}.`);return{fx}}
    if(g.gel.t==='torpille'&&act.t==='impact'&&role==='hote'){const p=g.gel.p;g.gel=null;explose(p,'Torpille');return{fx}}
    return non(g.gel.t==='sonar'?'Tout est arrêté : on attend la réponse au sonar.':'Tout est arrêté : torpille en route.')}

  if(act.t==='secu'){
    if(role!=='mecano'||!t.secu)return non('Rien à sécuriser.');
    t.secu--;salle('cle');oreille('cle');
    if(!t.secu){t.barre=[];salle('ballast',.8);oreille('ballast',{ret:.8});dit(e,'Sections sécurisées, pannes effacées. Plongée !');dit(a,'L\'ennemi replonge.')}
    return{fx}}
  if(t.secu)return non('En surface : sécurisez d\'abord les sections.');

  switch(act.t){
  case'cap':{
    if(role!=='capitaine')return non('Seul le capitaine donne le cap.');
    if(t.ordre)return non('Attendez les deux OK.');
    if(!libre(t,act.d))return non('Cap impossible.');
    t.trace.push(t.pos);t.pos=[t.pos[0]+DIR[act.d][0],t.pos[1]+DIR[act.d][1]];
    t.ordre={d:act.d,s:false,m:false};salle('sonnerie');salle('helice',.5);oreille('helice',{ret:.5,cap:act.d});
    if(Object.keys(SYS).every(k=>t.jauge[k]>=g.tailles[k])){t.ordre.s=true;salle('oks',1.4);oreille('oks',{ret:1.4})}
    return{fx}}
  case'jauge':{
    if(role!=='second')return non('Seul le second coche les jauges.');
    if(!t.ordre||t.ordre.s)return non('Attendez le prochain ordre.');
    if(!SYS[act.k]||t.jauge[act.k]>=g.tailles[act.k])return non('Cette jauge est pleine.');
    t.jauge[act.k]++;t.ordre.s=true;salle('oks');oreille('oks');
    if(t.jauge[act.k]===g.tailles[act.k])dit(e,`${SYS[act.k].nom} : prêt.`);break}
  case'barre':{
    if(role!=='mecano')return non('Seul le mécano barre un symbole.');
    const z=g.cases[act.i];
    if(!t.ordre||t.ordre.m)return non('Attendez le prochain ordre.');
    if(!z||z.cap!==t.ordre.d||t.barre.includes(act.i))return non('Choisissez un symbole libre du bon panneau.');
    const avant=enPanne(g,t,z.t);t.barre.push(act.i);t.ordre.m=true;salle('okm');oreille('okm');
    const tous=f=>{const l=g.cases.map((q,j)=>f(q)?j:-1).filter(j=>j>=0);return l.length&&l.every(j=>t.barre.includes(j))?l:null};
    const rad=tous(q=>q.t==='rad'),pan=tous(q=>q.cap===z.cap),cir=z.c&&tous(q=>q.c===z.c);
    if(rad||pan){t.barre=[];salle('boum');degat(e,1);const m=(rad?'Toutes les radiations sont barrées':'Un panneau est entièrement barré')+' : 1 dégât.';dit(e,m+' La planche est effacée.');dit(a,'L\'ennemi annonce 1 dégât.');bilan()}
    else if(cir){t.barre=t.barre.filter(j=>!cir.includes(j));salle('cle',.6);dit(e,'Circuit complet : il se répare tout seul.')}
    else if(!avant&&z.t!=='rad'){salle('fuite',.4);dit(e,`${TYPES[z.t]} : en panne.`)}
    break}
  case'systeme':{
    const k=act.k;
    if(!SYS[k]||SYS[k].qui!==role)return non('Ce système n\'est pas à votre poste.');
    if(!dispo(g,e,k))return non('Système indisponible.');
    const vide=()=>{t.jauge[k]=0};
    if(k==='torpille'||k==='mine'||k==='silence'){if(!Array.isArray(act.p)||!cibles(t,k).some(p=>pareil(p,act.p)))return non('Case hors de portée.')}
    if(k==='torpille'){vide();g.gel={t:'torpille',p:act.p,de:e};salle('torpille');oreille('torpille',{voix:'torp'});dit(e,`Torpille vers ${nom(act.p)}. Tout s'arrête.`);dit(a,`STOP ! L'ennemi tire une torpille en ${nom(act.p)}.`)}
    if(k==='mine'){vide();t.mines.push(act.p.slice(0,2));salle('chaine');oreille('chaine',{voix:'mine'});dit(e,`Mine posée en ${nom(act.p)}.`);dit(a,'L\'ennemi a largué une mine.')}
    if(k==='silence'){vide();const p=act.p,d=Object.keys(DIR).find(d=>Math.sign(p[0]-t.pos[0])===DIR[d][0]&&Math.sign(p[1]-t.pos[1])===DIR[d][1]);
      if(d){while(!pareil(t.pos,p)){t.trace.push(t.pos);t.pos=[t.pos[0]+DIR[d][0],t.pos[1]+DIR[d][1]]}t.ordre={d,s:Object.keys(SYS).every(q=>t.jauge[q]>=g.tailles[q]),m:false}}
      salle('silence');oreille('silence');dit(e,`Silence. Position ${nom(t.pos)}. Le second et le mécano jouent une fois.`);dit(a,'L\'ennemi passe en silence : 0 à 4 cases en ligne droite.')}
    if(k==='drone'){const s=Number(act.s);if(!(s>=1&&s<=9))return non('Choisissez un secteur.');vide();const oui=secteur(u.pos)===s;salle('ping');oreille('ping');dit(e,`Drone : l'ennemi ${oui?'est bien':'n\'est pas'} dans le secteur ${s}.`);dit(a,`Drone ennemi sur le secteur ${s}. Réponse : ${oui?'oui':'non'}.`)}
    if(k==='sonar'){vide();g.gel={t:'sonar',cible:a};salle('ping');oreille('ping');dit(e,'Sonar lancé. Le capitaine adverse prépare deux infos.');dit(a,'STOP ! Sonar ennemi. Au capitaine de répondre : une info vraie, une fausse.')}
    if(k==='scenario'){vide();salle('pret');oreille('pret');dit(e,'Scénario déclenché : appliquez l\'effet de votre carte.');dit(a,'L\'ennemi déclenche son système scénario.')}
    break}
  case'saute':{
    if(role!=='capitaine')return non('Seul le capitaine fait sauter les mines.');
    const i=t.mines.findIndex(p=>Array.isArray(act.p)&&pareil(p,act.p));if(i<0)return non('Pas de mine ici.');
    explose(t.mines.splice(i,1)[0],'Mine');break}
  case'surface':{
    if(role!=='capitaine')return non('Seul le capitaine ordonne la surface.');
    t.ordre=null;t.trace=[];t.secu=4;salle('ballast');oreille('ballast',{voix:'surf'});
    dit(e,`Surface en secteur ${secteur(t.pos)}. Sécurisez les 4 sections.`);dit(a,`L'ennemi fait surface dans le secteur ${secteur(t.pos)}.`);break}
  default:return non('Action inconnue.')}
  if(t.ordre&&t.ordre.s&&t.ordre.m){t.ordre=null;if(g.phase==='jeu')fx.push({e,a:'salle',son:'pret',ret:.9})}
  return{fx}}

/* Ce qu'une équipe a le droit de voir, réduit aux postes tenus par l'appareil. */
function vue(g,e,roles){
  const t=g.eq[e],a=r=>roles.includes(r),v={phase:g.phase,gagnant:g.gagnant,coque:t.coque,ennemi:g.eq[1-e].coque,ordre:t.ordre&&{s:t.ordre.s,m:t.ordre.m},secu:t.secu,pret:t.pret,gel:g.gel&&{t:g.gel.t,moi:g.gel.t==='sonar'&&g.gel.cible===e}};
  if(a('capitaine')||a('second')||a('mecano')){v.jauge=t.jauge;v.tailles=g.tailles;v.dispo={};v.panne={};for(const k in SYS)v.dispo[k]=dispo(g,e,k);for(const y of['arme','detec','spec'])v.panne[y]=enPanne(g,t,y);if(t.ordre)v.ordre.d=t.ordre.d}
  if(a('capitaine')){v.pos=t.pos;v.trace=t.trace;v.mines=t.mines;v.libre={};for(const d in DIR)v.libre[d]=libre(t,d);v.cibles={};for(const k of['torpille','mine','silence'])v.cibles[k]=cibles(t,k)}
  if(a('mecano')){v.barre=t.barre;v.cases=g.cases}
  return v}

const M={NB,LET,DIR,SYS,TYPES,EXEMPLE,TAILLES,COQUE,nom,secteur,nouvelle,joue,vue,libre,dispo,cibles};
if(typeof module!=='undefined')module.exports=M;else racine.Moteur=M;
})(typeof window!=='undefined'?window:globalThis);
