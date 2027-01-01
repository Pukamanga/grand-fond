/* Liaison directe entre téléphones (WebRTC, via PeerJS).
   L'appareil qui crée la partie est l'hôte : il garde l'état complet et n'envoie à chacun que ce que son poste peut voir. */
const Reseau=(()=>{
const PREFIXE='grandfond-v11-',ROLES=['capitaine','second','mecano','oreille'],APPELS=[0,.2,1],OREILLES=['indulgente','normale','severe'],bonneBande=b=>b>=14&&b<=44;
const lis=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},ecris=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}};
const hasard=n=>{const a='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';return[...crypto.getRandomValues(new Uint8Array(n))].map(x=>a[x%a.length]).join('')};
let cle=lis('gf-cle');if(!cle){cle=hasard(16);ecris('gf-cle',cle)}
/* Jeton connu du seul serveur de mise en relation : il laisse ce téléphone reprendre son code tout de suite après un rechargement. */
let jeton=lis('gf-jeton');if(!jeton){jeton=hasard(16);ecris('gf-jeton',jeton)}
/* Serveur de mise en relation local, réservé aux essais. */
const local=/^(localhost|127\.0\.0\.1)$/.test(location.hostname)&&new URLSearchParams(location.search).get('broker');
/* Les relais fournis d'office par PeerJS n'existent plus : on ne les demande pas, ils ne feraient que ralentir la liaison. */
const options=()=>local?{host:location.hostname,port:+local,path:'/',config:{iceServers:[]}}:{config:{iceServers:[{urls:'stun:stun.l.google.com:19302'}],sdpSemantics:'unified-plan'}};
let peer=null,conn=null,code='',hote=null,nom='',on={},micro=null,emis=null,finRetenue=0,dernier=0,arret=false;
const appels={},emet=(k,...a)=>on[k]&&on[k](...a);

const attends=ms=>new Promise(ok=>setTimeout(ok,ms));
function ouvrePeer(id){return new Promise((ok,ko)=>{const p=new Peer(id,Object.assign(options(),id?{token:jeton}:{}));let fait=false;
  const rate=e=>{if(fait)return;fait=true;clearTimeout(t);clearTimeout(t2);p.destroy();ko(e)},t=setTimeout(()=>rate(new Error('delai')),10000),t2=setTimeout(()=>sonde(p),3000);
  const pret=()=>{p.vu=Date.now();p.sonde=0;if(!fait){fait=true;clearTimeout(t);clearTimeout(t2);ok(p)}};
  p.on('open',pret);
  p.socket.on('message',m=>{if(m.type==='CANDIDATE'&&m.payload&&m.payload.connectionId===SONDE){p._lostMessages.delete(SONDE);p._open=true;pret()}});
  p.on('error',e=>{if(!fait)rate(e);else if(e.type==='unavailable-id'&&id&&p===peer){quitte();emet('ailleurs')}});
  p.on('disconnected',()=>{const d=p.presse?50:1500;p.presse=false;setTimeout(()=>{if(!p.destroyed&&p.disconnected)p.reconnect()},d)});
  p.on('call',recoitAppel)})}
/* Le serveur de mise en relation peut nous oublier sans que le téléphone le sache : l'hôte devient alors introuvable, page pourtant ouverte.
   On s'envoie donc régulièrement un message par ce serveur ; s'il ne revient pas, on s'y inscrit de nouveau, sans toucher aux liaisons en cours. */
const SONDE='dc_sonde';
function sonde(p){if(p.destroyed||p.disconnected)return;p.sonde=p.sonde||Date.now();p.socket.send({type:'CANDIDATE',payload:{candidate:{candidate:'candidate:1 1 udp 1 192.0.2.1 9 typ host',sdpMid:'0',sdpMLineIndex:0},type:'data',connectionId:SONDE},dst:p.id})}
function reinscrit(p){if(p.destroyed||p.disconnected)return;p.sonde=0;p.vu=Date.now()-9000;p.presse=true;p.disconnect()}
function veilleServeur(){const p=peer;if(!p||p.destroyed||p.disconnected)return;const t=Date.now();if(p.sonde&&t-p.sonde>6000)reinscrit(p);else if(!p.sonde&&t-p.vu>15000)sonde(p)}

/* ---------- voix reçue ---------- */
/* L'appel peut arriver avant la liste des postes : on le garde de côté, et on ne répond qu'au capitaine adverse. */
let voixActuelle=null,enAttente=[];
function recoitAppel(c){c.ne=Date.now();enAttente.push(c);trieAppels()}
function trieAppels(){const l=salonVu&&salonVu.attend||[],t=Date.now();enAttente=enAttente.filter(c=>{if(l.includes(c.peer)){decroche(c);return false}if(t-c.ne>15000){c.close();return false}return true})}
/* Un ancien appel qui finit de mourir ne doit pas couper celui qui l'a remplacé. */
function decroche(c){const avant=voixActuelle;voixActuelle=c;if(avant)avant.close();c.answer();
  c.on('stream',f=>{if(c===voixActuelle)emet('voix',f,c)});
  if(c.peerConnection)c.peerConnection.addEventListener('connectionstatechange',()=>{if(c===voixActuelle&&c.peerConnection)emet('liaison',c.peerConnection.connectionState)});
  c.on('close',()=>{if(c===voixActuelle){voixActuelle=null;emet('liaison','closed')}})}
let salonVu=null;

/* ---------- hôte ---------- */
const publie=()=>{ // salon : chacun reçoit la liste des postes, sans les clés
  const js=Object.values(hote.joueurs),occupe=(e,r)=>js.find(j=>j.eq===e&&j.roles.includes(r));
  for(const j of js){const a=1-j.eq,appelle=j.roles.includes('capitaine')?js.filter(x=>x.eq===a&&x.roles.includes('oreille')&&x.peer&&x.la).map(x=>x.peer):[];
    const attend=j.roles.includes('oreille')?js.filter(x=>x.eq===a&&x.roles.includes('capitaine')&&x.peer).map(x=>x.peer):[];
    envoieA(j,{t:'salon',acq:1,code:hote.code,lance:!!hote.g,eq:j.eq,roles:j.roles,appelle,attend,microEnnemi:js.some(x=>x.eq===a&&x.roles.includes('capitaine')&&x.micro),hote:j.cle===cle,six:hote.six,appel:hote.appel,oreille:hote.oreille,bande:hote.bande,ext:hote.ext,ia:hote.ia,num:hote.num,mer:mer(),
      carte:j.carte||null,gens:hote.g?[]:js.filter(x=>x.roles.length).map(x=>({eq:x.eq,roles:x.roles,nom:x.nom,moi:x===j,carte:x.carte||null})),
      sieges:[0,1].map(e=>Object.fromEntries(ROLES.map(r=>{if(hote.ia&&e)return[r,AUTOMATE];const o=occupe(e,r);return[r,o?{nom:o.nom,moi:o===j,la:!!o.la,micro:!!o.micro}:null]})))})}
  if(hote.g)for(const j of js)vueA(j);garde()};
const vueA=j=>{if(hote.g&&j.roles.length)envoieA(j,{t:'vue',v:Moteur.vue(hote.g,j.eq,j.roles)})};
const envoieA=(j,m)=>{if(j.cle===cle)setTimeout(()=>recoit(m),0);else if(j.conn&&j.conn.open)j.conn.send(m)};
/* L'automate tient tous les postes de l'équipe 2. */
const AUTOMATE={nom:'Automate',moi:false,la:true,micro:false};
const bonneIA=x=>x&&IA.NIVEAUX[x.niveau]&&IA.RYTHMES.includes(x.rythme)&&IA.MERS[x.mer]?{niveau:x.niveau,rythme:x.rythme,mer:x.mer}:null;
/* Carte à l'écran entre deux équipes : hote.num dit qui la veut. Avec les équipements spéciaux, l'appli a besoin des îles même si tout le monde joue sur papier. Une équipe sur papier a la carte de sa boîte, que l'hôte recopie donc une fois ; elle reste sur les téléphones de la partie. */
const RIEN=Array(15).fill('.'.repeat(15)),bonnesIles=l=>Array.isArray(l)&&l.length===15&&l.every(r=>/^[.#]{15}$/.test(r)),bonneMer=x=>x==='boite'||!!IA.MERS[x]&&Number.isInteger(x);
function mer(){if(hote.ia||!hote.ext&&!hote.num.some(Boolean))return null;const mixte=!hote.num.every(Boolean),b=mixte||hote.mer==='boite';
  return b?{i:'boite',mixte,nom:'Carte de votre boîte',iles:hote.iles,vide:!hote.iles.some(r=>r.includes('#'))}:{i:hote.mer,mixte,nom:IA.MERS[hote.mer].nom,iles:IA.MERS[hote.mer].iles}}
const garde=()=>ecris('gf-hote',{num:hote.num,mer:hote.mer,quand:Date.now(),code:hote.code,six:hote.six,ext:hote.ext,appel:hote.appel,oreille:hote.oreille,bande:hote.bande,ia:hote.ia,g:hote.g,joueurs:Object.values(hote.joueurs).map(({cle,nom,eq,roles,n,carte})=>({cle,nom,eq,roles,n,carte}))});
const diffuse=fx=>{for(const j of Object.values(hote.joueurs)){const micro=Object.values(hote.joueurs).some(x=>x.eq===1-j.eq&&x.roles.includes('capitaine')&&x.micro&&x.la);
  const l=fx.filter(f=>f.e===j.eq&&(!f.r||j.roles.includes(f.r))&&(f.a==='texte'||f.a==='marque'?j.roles.length:f.a==='oreille'?j.roles.includes('oreille'):j.roles.some(r=>r!=='oreille'))).map(f=>{const c=Object.assign({},f);if(micro)delete c.voix;return c});if(!l.length)continue;
  const m={t:'fx',fx:l,i:hote.i=Math.max((hote.i||0)+1,Date.now())};if(j.cle!==cle){(j.fx=j.fx||[]).push({q:Date.now(),m});if(j.fx.length>60)j.fx.shift()}envoieA(j,m)}};
/* Au retour d'un joueur : les annonces écrites qu'il a manquées, mais pas les vieux bruits. */
const rattrape=j=>{const t=Date.now();for(const{q,m}of j.fx||[]){const fx=t-q<10000?m.fx:t-q<6e5?m.fx.filter(f=>f.a==='texte'||f.a==='marque'):[];if(fx.length)envoieA(j,{t:'fx',fx,i:m.i})}};
const recu=(j,vu)=>{if(j.fx&&vu)j.fx=j.fx.filter(x=>x.m.i>vu)};
function applique(e,role,a){const r=Moteur.joue(hote.g,e,role,a);if(!r.erreur){diffuse(r.fx);Object.values(hote.joueurs).forEach(vueA);garde()}return r}
function traite(j,m){
  if(!m||typeof m!=='object')return;
  if(typeof m.n==='number'){envoieA(j,{t:'recu',n:m.n});if(m.n<=(j.n||0))return;j.n=m.n} // renvoyé après une coupure, déjà traité
  if(m.t==='siege'){const e=m.eq===1?1:0,r=m.role;if(!ROLES.includes(r))return;if(hote.ia&&e)return envoieA(j,{t:'non',m:'Ce poste est tenu par l\'automate.'});
    const pris=Object.values(hote.joueurs).find(x=>x!==j&&x.eq===e&&x.roles.includes(r));
    if(pris&&pris.la)return envoieA(j,{t:'non',m:'Ce poste est déjà pris.'});
    if(hote.g&&j.eq!==e&&j.roles.length)return envoieA(j,{t:'non',m:'On ne change pas d\'équipe en pleine partie.'});
    if(pris)pris.roles=pris.roles.filter(x=>x!==r);
    if(j.eq!==e){j.eq=e;j.roles=[]}
    j.roles=j.roles.includes(r)?j.roles.filter(x=>x!==r):[...j.roles,r];publie()}
  /* Chaque équipe choisit pour elle-même. */
  else if(m.t==='num'){if(!hote.g&&!hote.ia&&j.roles.length){hote.num[j.eq]=!!m.on;publie()}}
  /* Le portrait décoré du joueur, à montrer aux autres dans le salon. */
  else if(m.t==='portrait'){j.carte=Carriere.propreCarte(m.x);publie()}
  else if(m.t==='micro'){j.micro=!!m.on;publie()}
  /* Une oreille d'or sans casque prévient que son haut-parleur va parler : le micro de son capitaine attend. */
  else if(m.t==='hp'){if(j.roles.includes('oreille'))for(const x of Object.values(hote.joueurs))if(x.eq===j.eq&&x.roles.includes('capitaine'))envoieA(x,{t:'retiens',on:!!m.on})}
  else if(m.t==='act'){if(!hote.g)return;if(!j.roles.includes(m.role))return envoieA(j,{t:'non',m:'Ce n\'est pas votre poste.'});
    let r;try{r=applique(j.eq,m.role,m.a||{})}catch(e){r={erreur:'Action refusée.'}}if(r.erreur)envoieA(j,{t:'non',m:r.erreur})}}
function accueille(c){let j=null;
  c.on('data',m=>{c.vu=Date.now();if(m&&m.t==='ping'){if(j)recu(j,m.vu);c.send({t:'pong'});return}
    if(m&&m.t==='salut'&&typeof m.cle==='string'){j=hote.joueurs[m.cle]||(hote.joueurs[m.cle]={cle:m.cle,eq:0,roles:[]});j.nom=String(m.nom||'Joueur').slice(0,16);if(j.conn&&j.conn!==c)j.conn.close();j.conn=c;j.peer=c.peer;j.la=true;j.micro=!!m.micro;recu(j,m.vu);publie();rattrape(j);return}
    if(j)traite(j,m)});
  c.on('close',()=>{if(j&&j.conn===c){j.la=false;j.conn=null;publie()}})}
async function cree(n,reprise,contreIA){nom=n;arret=false;const r=reprise&&lis('gf-hote');code=r?r.code:hasard(4);
  for(let essai=0;;essai++){try{peer=await ouvrePeer(PREFIXE+code);break}catch(e){if(e.type!=='unavailable-id'||essai>12)throw e;if(r)await new Promise(ok=>setTimeout(ok,5000));else code=hasard(4)}}
  if(arret){peer.destroy();return}
  hote={code,six:r?!!r.six:false,ext:r?!!r.ext:false,appel:r&&APPELS.includes(r.appel)?r.appel:.2,oreille:r&&OREILLES.includes(r.oreille)?r.oreille:'normale',bande:r&&bonneBande(r.bande)?r.bande:Moteur.BANDE,ia:r?bonneIA(r.ia):contreIA?{niveau:'apprenti',rythme:0,mer:0}:null,num:r&&Array.isArray(r.num)?[!!r.num[0],!!r.num[1]]:[false,false],mer:r&&bonneMer(r.mer)?r.mer:0,iles:bonnesIles(lis('gf-iles'))?lis('gf-iles'):RIEN.slice(),g:r&&r.g&&r.g.v===7?r.g:null,joueurs:{}};
  for(const j of r?r.joueurs:[])hote.joueurs[j.cle]=Object.assign({la:false},j);
  const moi=hote.joueurs[cle]||(hote.joueurs[cle]={cle,eq:0,roles:[]});Object.assign(moi,{nom,la:true,peer:peer.id});
  peer.on('connection',accueille);emet('etat','ok');publie()}

/* ---------- joueur ---------- */
async function rejoint(n,c){nom=n;file=[];vu=0;code=c.toUpperCase().replace(/[^A-Z0-9]/g,'');arret=false;ecris('gf-client',{nom,code});peer=await ouvrePeer();
  /* L'hôte peut être en train de se réinscrire : on vérifie une seconde fois avant de croire à son absence.
     Le serveur ne répète pas « absent » avant 5 s : le silence du second essai vaut confirmation. */
  try{return await relie(12000)}catch(e){if(e.type!=='peer-unavailable'||arret)throw e;await attends(2000);try{return await relie(5000)}catch(x){throw e}}}
let file=[],vu=0,rates=0,dernierN=0;
function relie(delai){return new Promise((ok,ko)=>{const c=peer.connect(PREFIXE+code,{reliable:true});let ouvert=false;const t=setTimeout(()=>{if(!ouvert){c.close();ko(new Error('delai'))}},delai);
  if(!c){clearTimeout(t);ko(new Error('serveur'));return}
  const rate=e=>{if(e.type==='peer-unavailable'&&!ouvert&&!Object.keys(appels).some(id=>String(e.message).includes(id))){clearTimeout(t);peer.off('error',rate);ko(e)}};peer.on('error',rate);
  c.on('open',()=>{ouvert=true;clearTimeout(t);peer.off('error',rate);conn=c;dernier=Date.now();c.send({t:'salut',cle,nom,micro:!!micro,vu});const t0=Date.now();file=file.filter(x=>t0-x.q<30000);for(const x of file)c.send(x.m);emet('etat','ok');ok()});
  c.on('data',m=>{dernier=Date.now();if(!m||m.t==='pong')return;if(m.t==='recu'){file=file.filter(x=>x.m.n>m.n);return}if(m.i){if(m.i<=vu)return;vu=m.i}recoit(m)});
  c.on('close',()=>{if(conn===c){conn=null;emet('etat','coupe');setTimeout(renoue,300)}})})}
let enCours=false,tic=Date.now();
async function renoue(){if(hote||arret||!peer||!code||conn&&conn.open||enCours||!salonVu)return;enCours=true;
  try{if(peer.destroyed||rates>=4&&!voixActuelle&&!voixOk()){const p=peer;if(!p.destroyed)p.destroy();const neuf=await ouvrePeer();if(arret){neuf.destroy();enCours=false;return}peer=neuf;rates=0}
    if(!peer.disconnected){await relie(8000);rates=0}}catch(e){rates++}enCours=false}
/* Un seul battement pour tout. Au réveil du téléphone, les délais ont expiré pendant son sommeil : on laisse quelques secondes à chacun avant de le croire parti. */
function battement(){const t=Date.now();if(t-tic>8000)reveil();tic=t;veilleServeur();if(enAttente.length)trieAppels();
  if(hote){for(const j of Object.values(hote.joueurs))if(j.conn&&t-j.conn.vu>20000)j.conn.close();return}
  if(arret||!peer||!code)return;if(conn&&conn.open){if(t-dernier>12000)conn.close();else conn.send({t:'ping',vu})}else renoue()}
function reveil(reseau){const t=Date.now();dernier=Math.max(dernier,t-8000);if(hote)for(const j of Object.values(hote.joueurs))if(j.conn)j.conn.vu=Math.max(j.conn.vu||0,t-12000);
  if(peer&&!peer.destroyed){if(reseau)reinscrit(peer);else{peer.sonde=0;sonde(peer)}}if(conn&&conn.open)conn.send({t:'ping',vu})}
setInterval(battement,3000);
/* L'automate joue sur le téléphone de l'hôte ; page cachée, il attend comme tout le monde. */
setInterval(()=>{if(!hote||!hote.g||!hote.g.mer||document.hidden)return;let x=null;try{x=(hote.g.ia?IA.pense:IA.repond)(hote.g,Date.now());if(x){const r=applique(x.e,x.role,x.a);if(r.erreur)throw new Error(r.erreur)}}catch(e){console.warn('automate',x,e);if(hote.g.ia)hote.g.ia.quand=Date.now()+1500}},250);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){reveil();battement();if(microPerdu)rouvreMicro()}});
addEventListener('pageshow',e=>{if(e.persisted)reveil(true)});addEventListener('online',()=>reveil(true));

function recoit(m){if(!m||typeof m!=='object')return;if(m.t==='salon'){salonVu=m;appelleOreilles();trieAppels()}if(m.t==='retiens'){clearTimeout(finRetenue);if(emis)emis.retient(m.on);if(m.on)finRetenue=setTimeout(()=>recoit({t:'retiens',on:false}),2500)}emet(m.t,m)}
const envoie=m=>{if(hote)traite(hote.joueurs[cle],m);else if(conn&&conn.open){
  /* Un ordre parti juste avant une coupure est gardé jusqu'à son accusé, puis renvoyé une seule fois compté. */
  if((m.t==='act'||m.t==='siege')&&salonVu&&salonVu.acq){m=Object.assign({},m,{n:dernierN=Math.max(dernierN+1,Date.now())});file.push({q:Date.now(),m})}conn.send(m)}else emet('non',{m:'Liaison coupée, nouvelle tentative en cours.'})};

/* ---------- voix du capitaine ---------- */
function appelleOreilles(){const l=micro&&salonVu&&salonVu.appelle||[];
  for(const id in appels)if(!l.includes(id)){appels[id].close();delete appels[id]}
  /* Un trou passager se répare souvent seul : on ne rappelle qu'après 7 s. Un appel jamais abouti est refait après 12 s. */
  if(!peer||peer.disconnected||!emis)return;const t=Date.now();
  for(const id of l){const a=appels[id];if(a){const pc=a.peerConnection,e=pc?pc.connectionState:'closed';if(e==='connected'){a.bon=t;continue}if(!/failed|closed/.test(e)&&t-(a.bon||a.ne)<(a.bon?7000:12000))continue;delete appels[id];a.close()}
    const c=peer.call(id,emis.flux);if(c){c.ne=t;appels[id]=c;c.on('close',()=>{if(appels[id]===c)delete appels[id]})}}}
setInterval(()=>{if(micro&&salonVu)appelleOreilles()},2000);
/* Une veille ou un appel téléphonique peut reprendre le micro : on le rouvre au retour, muet s'il l'était. */
let microPerdu=false,muette=false;
const prendMicro=()=>navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:false,autoGainControl:false}});
function brancheMicro(f){micro=f;emis=Son.emission(f);if(muette)emis.muet(true);f.getAudioTracks()[0].onended=()=>{if(micro!==f)return;microPerdu=true;if(document.visibilityState==='visible')rouvreMicro()}}
async function rouvreMicro(){microPerdu=false;if(!micro)return;const vieux=micro;let f;try{f=await prendMicro()}catch(e){if(micro===vieux)fermeMicro();return}
  if(micro!==vieux){f.getTracks().forEach(t=>t.stop());return}emis.coupe();for(const id in appels){const a=appels[id];delete appels[id];a.close()}brancheMicro(f);appelleOreilles()}
async function ouvreMicro(){muette=false;brancheMicro(await prendMicro());envoie({t:'micro',on:true});appelleOreilles();return micro}
function fermeMicro(){if(micro)micro.getTracks().forEach(t=>t.stop());micro=null;microPerdu=muette=false;if(emis)emis.coupe();emis=null;for(const id in appels){appels[id].close();delete appels[id]}envoie({t:'micro',on:false});emet('microferme')}
const muet=v=>{muette=v;if(emis)emis.muet(v)};
const voixOk=()=>Object.values(appels).some(a=>a.peerConnection&&a.peerConnection.connectionState==='connected');

function quitte(){arret=true;if(micro)fermeMicro();if(peer)peer.destroy();peer=conn=hote=salonVu=voixActuelle=null;enAttente=[];file=[];rates=0;code=''}

return{ROLES,cree,rejoint,envoie,ouvreMicro,fermeMicro,muet,voixOk,lis,
  ecoute:(k,f)=>on[k]=f,
  lance(){if(!hote)return;if(hote.ia){const moi=hote.joueurs[cle];if(moi.eq){moi.eq=0;moi.roles=[]}for(const r of ROLES)if(!Object.values(hote.joueurs).some(j=>j.eq===0&&j.roles.includes(r)))moi.roles.push(r)}const o={six:hote.six,appel:hote.appel,oreille:hote.oreille,bande:hote.bande};o.id=hasard(12);o.tailles={scenario:hote.six?6:4};if(hote.ia){o.mer=IA.MERS[hote.ia.mer];o.ia=hote.ia}else{const c=mer();if(c){if(c.vide)return;o.mer={nom:c.nom,iles:c.iles.slice()};o.num=hote.num}}o.ext=hote.ext;hote.g=Moteur.nouvelle(o);for(const j of Object.values(hote.joueurs))j.fx=[];publie()},
  finit(){if(!hote)return;hote.g=null;publie()},
  /* x : {niveau, rythme, mer}, ou null pour jouer entre deux équipes. */
  automate(x){if(!hote||hote.g)return;hote.ia=bonneIA(x);if(hote.ia)for(const j of Object.values(hote.joueurs))if(j.eq){j.eq=0;j.roles=[]}publie()},
  carte(i){if(hote&&!hote.g&&bonneMer(i)){hote.mer=i;publie()}},
  /* Une case de la carte recopiée ; sans case, tout s'efface. */
  ile(x,y){if(!hote||hote.g)return;hote.iles=x===undefined?RIEN.slice():hote.iles.map((r,j)=>j===y?r.slice(0,x)+(r[x]==='#'?'.':'#')+r.slice(x+1):r);ecris('gf-iles',hote.iles);publie()},
  ext(v){if(hote&&!hote.g){hote.ext=v;publie()}},
  six(v){if(hote&&!hote.g){hote.six=v;publie()}},
  surface(appel,oreille,bande){if(hote&&!hote.g&&APPELS.includes(appel)&&OREILLES.includes(oreille)&&bonneBande(bande)){Object.assign(hote,{appel,oreille,bande});publie()}},
  quitte,
  oublie(){try{localStorage.removeItem('gf-hote')}catch(e){}},
  get code(){return code},get hote(){return!!hote},get micro(){return!!micro},
  /* Copie du micro déjà ouvert : elle reste audible même quand le capitaine a coupé sa voix vers l'ennemi. */
  copieMicro(){if(!micro)return null;const c=new MediaStream(micro.getAudioTracks().map(t=>t.clone()));c.getAudioTracks().forEach(t=>t.enabled=true);return c}}
})();
