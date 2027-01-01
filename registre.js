/* Comptes, historique et statistiques. Chacun garde sur son téléphone sa propre copie de chaque partie finie, avec les postes qu'il y tenait.
   Un compte relié en ligne (uid, jeton) est aussi copié dans son dossier privé par nuage.js. */
(function(racine){
const POSTES=['capitaine','second','mecano','oreille'],Carriere_=()=>racine.Carriere||require('./carriere.js');
/* Chiffres montrés pour chaque poste, tirés des compteurs du moteur. L'appli compte par équipage : une partie nourrit donc les postes que le joueur y tenait. */
const CHIFFRES={
  capitaine:[['infliges','Dégâts infligés'],['touches','Tirs et mines au but'],['torpille','Torpilles tirées'],['mine','Mines larguées'],['silence','Silences'],['surfaces','Passages en surface'],['tot','Lancements trop tôt'],['panne','Lancements en panne']],
  second:[['crans','Crans de jauge cochés'],['drone','Drones lancés'],['vus','Drones au bon endroit'],['sonar','Sonars lancés']],
  mecano:[['barres','Symboles barrés'],['pannes','Mises en panne'],['circuits','Circuits réparés'],['avaries','Dégâts par avarie'],['doses','Radiations de punition'],['rates','Tracés ratés'],['chant','Secondes chantées juste']],
  oreille:[['vus','Drones au bon endroit'],['infliges','Dégâts infligés'],['touches','Tirs et mines au but']]};

/* Résumé d'une partie finie pour ce joueur, ou null si elle n'a pas de rapport (commencée avant le registre) ou s'il n'y tenait aucun poste.
   salon : {eq, roles, sieges, ia} ; vue : celle du moteur, partie finie. */
function fiche(vue,salon){const b=vue&&vue.phase==='fin'&&vue.bilan;if(!b||!b.id||!salon||!salon.roles.length)return null;
  const noms=e=>POSTES.map(r=>salon.sieges[e][r]?String(salon.sieges[e][r].nom).slice(0,16):''),s={};
  for(const k in b.nous)if(b.nous[k])s[k]=Math.round(b.nous[k]);
  const f={id:b.id,quand:b.quand,duree:b.temps,issue:vue.gagnant===-1?'egalite':vue.gagnant===salon.eq?'victoire':'defaite',postes:POSTES.filter(r=>salon.roles.includes(r)),ia:salon.ia?salon.ia.niveau:null,coque:[vue.coque,vue.ennemi],s,nous:noms(salon.eq),eux:noms(1-salon.eq)};
  if(b.coups)f.coups=b.coups;return f}
/* Un coup joué : moment en secondes, équipe (0 : la nôtre), genre, puis ce que le genre demande. Voir coup() dans moteur.js. */
const ent=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b,case_=p=>Array.isArray(p)&&p.length===2&&p.every(v=>ent(v,0,14)),deux=(l,f)=>Array.isArray(l)&&l.length===2&&l.every(f),places=c=>deux(c.o,case_);
const tir=c=>case_(c.p)&&places(c)&&deux(c.n,n=>ent(n,0,2)),SYSTEMES=['mine','torpille','drone','sonar','silence','scenario'],EQUIPEMENTS=['kraken','asgard','kaos','trident','minos','ulysse'],sys=c=>SYSTEMES.includes(c.s);
const GENRES={depart:c=>case_(c.p),cap:c=>['N','E','S','O'].includes(c.d)&&case_(c.p),silence:c=>case_(c.de)&&case_(c.p),torpille:tir,saute:tir,chaine:c=>tir(c)&&ent(c.q,0,1),mine:c=>case_(c.p)&&places(c),drone:c=>ent(c.s,1,9)&&typeof c.oui==='boolean'&&places(c),
  sonar:c=>places(c)&&deux(c.r,i=>!!i&&['ligne','colonne','secteur'].includes(i.k)&&(ent(i.v,1,15)||/^[A-O]$/.test(i.v))),surface:c=>ent(c.s,1,9)&&places(c),rate:c=>sys(c)&&(c.x===undefined||EQUIPEMENTS.includes(c.x))&&['tot','panne'].includes(c.quoi),avarie:c=>['panneau','radiation'].includes(c.quoi),plonge:()=>true,scenario:()=>true,
  kraken:tir,asgard:tir,kaos:tir,pose:c=>case_(c.p)&&places(c),minos:c=>case_(c.p)&&places(c)&&['torpille','mine','kraken','asgard','kaos'].includes(c.x),trident:sys,ulysse:sys,equipe:c=>EQUIPEMENTS.includes(c.x)};
const bonCoup=c=>!!c&&Number.isFinite(c.m)&&(c.e===0||c.e===1)&&Object.hasOwn(GENRES,c.k)&&GENRES[c.k](c);
/* Une fiche relue en ligne doit avoir la bonne forme avant d'être affichée. */
const bonne=f=>!!f&&/^[A-Z0-9]{12}$/.test(f.id)&&[f.quand,f.duree].every(Number.isFinite)&&['victoire','defaite','egalite'].includes(f.issue)&&Array.isArray(f.postes)&&f.postes.every(r=>POSTES.includes(r))&&Array.isArray(f.coque)&&f.coque.length===2&&f.coque.every(Number.isInteger)&&!!f.s&&Object.values(f.s).every(Number.isFinite)&&[f.nous,f.eux].every(l=>Array.isArray(l)&&l.length===4&&l.every(x=>typeof x==='string'))&&(f.coups===undefined||Array.isArray(f.coups)&&f.coups.every(bonCoup));
/* Une partie déjà classée ne compte pas deux fois. La plus récente d'abord. */
const ajoute=(l,f)=>!f||l.some(x=>x.id===f.id)?l:[f,...l].sort((a,b)=>b.quand-a.quand);
const total=l=>({parties:l.length,victoires:l.filter(f=>f.issue==='victoire').length,duree:l.reduce((n,f)=>n+f.duree,0)});
/* Par poste : parties, victoires, durée et cumul des chiffres. */
const parPoste=l=>Object.fromEntries(POSTES.map(r=>{const m=l.filter(f=>f.postes.includes(r));return[r,Object.assign(total(m),{chiffres:CHIFFRES[r].map(([k,nom])=>[nom,m.reduce((n,f)=>n+(f.s[k]||0),0)])})]}));
/* contre : '' pour tout, 'equipe' ou 'ia'. */
const filtre=(l,contre)=>contre==='ia'?l.filter(f=>f.ia):contre==='equipe'?l.filter(f=>!f.ia):l;

/* ---------- rangement : plusieurs joueurs peuvent partager un téléphone ---------- */
function range(stock){
  const lis=k=>{try{return JSON.parse(stock.getItem(k))}catch(e){return null}},ecris=(k,v)=>{try{stock.setItem(k,JSON.stringify(v));return true}catch(e){return false}};
  const lu=lis('gf-comptes'),etat=lu&&Array.isArray(lu.l)?lu:{actif:null,l:[]},garde=()=>ecris('gf-comptes',etat),propre=n=>String(n).trim().replace(/\s+/g,' ').slice(0,16),pareil=(a,b)=>a.toLocaleLowerCase('fr')===b.toLocaleLowerCase('fr');
  const actif=()=>etat.l.find(c=>c.id===etat.actif)||null,de=id=>{const l=lis('gf-parties-'+id);return Array.isArray(l)?l:[]},neuf=n=>{const c={id:Date.now().toString(36)+Math.random().toString(36).slice(2,8),pseudo:n,cree:Date.now()};etat.l.push(c);return c},parties=()=>{const c=actif();return c?de(c.id):[]};
  /* Si la place manque, ce sont les coups qui partent, les plus anciens d'abord : jamais la partie elle-même. */
  const range_=(id,l)=>[Infinity,10,0].some(n=>ecris('gf-parties-'+id,l.map((f,i)=>{if(i<n)return f;const x=Object.assign({},f);delete x.coups;return x})));
  /* Réglages de la carrière : portrait choisi, médailles portées, médailles notées. */
  const carriere=id=>Carriere_().propre(lis('gf-carriere-'+(id||etat.actif))),poseCarriere=(id,r)=>ecris('gf-carriere-'+id,r);
  return{actif,parties,carriere,
    /* Un choix du joueur est daté ; une médaille notée ne l'est pas, elle s'ajoute toujours. */
    regleCarriere(x,choix){const c=actif();if(!c)return;const r=Object.assign(carriere(c.id),x);if(choix)r.maj=Date.now();poseCarriere(c.id,r)},
    /* Réunit les réglages relus en ligne avec ceux d'ici, et dit s'il faut les renvoyer. */
    fusionneCarriere(id,loin){const K=Carriere_(),l=K.propre(loin),r=K.reunit(carriere(id),l);poseCarriere(id,r);return!loin?JSON.stringify(r)!==JSON.stringify(K.propre(null)):['portrait','portes','maj'].some(k=>JSON.stringify(r[k])!==JSON.stringify(l[k]))||Object.keys(r.acquis).some(k=>!l.acquis[k])},
    comptes:()=>etat.l.slice(),
    /* Rouvre le compte de ce pseudo sur ce téléphone, ou le crée. */
    ouvre(n){n=propre(n);if(!n)return null;let c=etat.l.find(x=>pareil(x.pseudo,n));if(!c)c=neuf(n);etat.actif=c.id;garde();return c},
    renomme(n){n=propre(n);const c=actif();if(!c||!n)return'Donnez un pseudo.';if(c.uid)return'Un compte en ligne garde son pseudo.';if(etat.l.some(x=>x!==c&&pareil(x.pseudo,n)))return'Ce pseudo est déjà pris sur ce téléphone.';c.pseudo=n;garde();return''},
    propre,
    /* Relie un compte en ligne à celui de ce téléphone. Un compte qu'on vient de créer prend le dossier ouvert ; sinon, c'est le même pseudo qui compte. */
    relie(n,{uid,jeton},nouveau){n=propre(n);const a=actif();let c=etat.l.find(x=>x.uid===uid)||(nouveau&&a&&(!a.uid||!a.jeton)?a:null)||etat.l.find(x=>pareil(x.pseudo,n))||neuf(n);
      Object.assign(c,{pseudo:n,uid,jeton});etat.actif=c.id;garde();return c},
    /* Le mot de passe est redemandé, le dossier reste. */
    perime(id){const c=etat.l.find(x=>x.id===id);if(c){c.jeton=null;garde()}},
    /* Ajoute les parties relues en ligne, et rend celles qui n'y sont pas encore. */
    fusionne(id,loin){loin=loin.filter(bonne);const ici=de(id),l=loin.reduce(ajoute,ici);if(l!==ici)range_(id,l);return ici.filter(f=>!loin.some(x=>x.id===f.id))},
    retire(id){etat.l=etat.l.filter(c=>c.id!==id);if(etat.actif===id)etat.actif=null;garde();try{stock.removeItem('gf-parties-'+id);stock.removeItem('gf-carriere-'+id)}catch(e){}},
    ferme(){etat.actif=null;garde()},
    /* Rend 'classee', 'deja', 'refus' (le navigateur ne garde rien) ou '' s'il n'y a rien à classer. */
    classe(f){const c=actif();if(!c||!f)return'';const l=parties(),n=ajoute(l,f);return n===l?'deja':range_(c.id,n)?'classee':'refus'}}}

const R={POSTES,CHIFFRES,fiche,bonne,ajoute,total,parPoste,filtre,range};
if(typeof module!=='undefined')module.exports=R;else racine.Registre=R;
})(typeof window!=='undefined'?window:globalThis);
