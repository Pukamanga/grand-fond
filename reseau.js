/* Liaison directe entre téléphones (WebRTC, via PeerJS).
   L'appareil qui crée la partie est l'hôte : il garde l'état complet et n'envoie à chacun que ce que son poste peut voir. */
const Reseau=(()=>{
const PREFIXE='grandfond-v8-',ROLES=['capitaine','second','mecano','oreille'],APPELS=[0,.2,1],OREILLES=['indulgente','normale','severe'],bonneBande=b=>b>=14&&b<=44;
const lis=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},ecris=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}};
const hasard=n=>{const a='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';return[...crypto.getRandomValues(new Uint8Array(n))].map(x=>a[x%a.length]).join('')};
let cle=lis('gf-cle');if(!cle){cle=hasard(16);ecris('gf-cle',cle)}
/* Serveur de mise en relation local, réservé aux essais. */
const local=/^(localhost|127\.0\.0\.1)$/.test(location.hostname)&&new URLSearchParams(location.search).get('broker');
const options=()=>local?{host:location.hostname,port:+local,path:'/',config:{iceServers:[]}}:{};
/* Des planches, l'appli ne garde que la disposition : les photos éventuelles ne quittent pas le fichier. */
const allege=p=>p&&p.v===3?{v:3,meca:{z:p.meca.z.map(({cap,t,c,p})=>({cap,t,c,p})),voies:p.meca.voies,noms:p.meca.noms},sec:{z:p.sec.z.map(({s,opt})=>opt?{s,opt:1}:{s})}}:null;
let peer=null,conn=null,code='',hote=null,nom='',on={},micro=null,emis=null,finRetenue=0,dernier=0,arret=false;
const appels={},emet=(k,...a)=>on[k]&&on[k](...a);

function ouvrePeer(id){return new Promise((ok,ko)=>{const p=id?new Peer(id,options()):new Peer(options());let fait=false;
  p.on('open',()=>{if(!fait){fait=true;ok(p)}});
  p.on('error',e=>{if(!fait){fait=true;p.destroy();ko(e)}else if(e.type==='peer-unavailable')emet('etat','coupe')});
  p.on('disconnected',()=>{if(!p.destroyed)setTimeout(()=>{if(!p.destroyed&&p.disconnected)p.reconnect()},1500)});
  p.on('call',c=>{const s=salonVu&&salonVu.attend;if(!s||!s.includes(c.peer)){c.close();return}c.answer();ecoute(c)})})}
let salonVu=null;
function ecoute(c){c.on('stream',s=>emet('voix',s,c));const suit=()=>{const pc=c.peerConnection;if(pc)emet('liaison',pc.connectionState)};if(c.peerConnection)c.peerConnection.addEventListener('connectionstatechange',suit);c.on('close',()=>emet('liaison','closed'))}

/* ---------- hôte ---------- */
const publie=()=>{ // salon : chacun reçoit la liste des postes, sans les clés
  const js=Object.values(hote.joueurs),occupe=(e,r)=>js.find(j=>j.eq===e&&j.roles.includes(r));
  for(const j of js){const a=1-j.eq,appelle=j.roles.includes('capitaine')?js.filter(x=>x.eq===a&&x.roles.includes('oreille')&&x.peer).map(x=>x.peer):[];
    const attend=j.roles.includes('oreille')?js.filter(x=>x.eq===a&&x.roles.includes('capitaine')&&x.peer).map(x=>x.peer):[];
    envoieA(j,{t:'salon',code:hote.code,lance:!!hote.g,eq:j.eq,roles:j.roles,appelle,attend,microEnnemi:js.some(x=>x.eq===a&&x.roles.includes('capitaine')&&x.micro),hote:j.cle===cle,six:hote.six,appel:hote.appel,oreille:hote.oreille,bande:hote.bande,planches:!!hote.planches,
      sieges:[0,1].map(e=>Object.fromEntries(ROLES.map(r=>{const o=occupe(e,r);return[r,o?{nom:o.nom,moi:o===j,la:!!o.la,micro:!!o.micro}:null]})))})}
  if(hote.g)for(const j of js)vueA(j);garde()};
const vueA=j=>{if(hote.g&&j.roles.length)envoieA(j,{t:'vue',v:Moteur.vue(hote.g,j.eq,j.roles)})};
const envoieA=(j,m)=>{if(j.cle===cle)setTimeout(()=>recoit(m),0);else if(j.conn&&j.conn.open)j.conn.send(m)};
const garde=()=>ecris('gf-hote',{quand:Date.now(),code:hote.code,six:hote.six,appel:hote.appel,oreille:hote.oreille,bande:hote.bande,g:hote.g,joueurs:Object.values(hote.joueurs).map(({cle,nom,eq,roles})=>({cle,nom,eq,roles}))});
const diffuse=fx=>{for(const j of Object.values(hote.joueurs)){const micro=Object.values(hote.joueurs).some(x=>x.eq===1-j.eq&&x.roles.includes('capitaine')&&x.micro&&x.la);
  const l=fx.filter(f=>f.e===j.eq&&(!f.r||j.roles.includes(f.r))&&(f.a==='texte'?j.roles.length:f.a==='oreille'?j.roles.includes('oreille'):j.roles.some(r=>r!=='oreille'))).map(f=>{const c=Object.assign({},f);if(micro)delete c.voix;return c});if(l.length)envoieA(j,{t:'fx',fx:l})}};
function applique(e,role,a){const r=Moteur.joue(hote.g,e,role,a);if(!r.erreur){diffuse(r.fx);Object.values(hote.joueurs).forEach(vueA);garde()}return r}
function traite(j,m){
  if(!m||typeof m!=='object')return;
  if(m.t==='siege'){const e=m.eq===1?1:0,r=m.role;if(!ROLES.includes(r))return;
    const pris=Object.values(hote.joueurs).find(x=>x!==j&&x.eq===e&&x.roles.includes(r));
    if(pris&&pris.la)return envoieA(j,{t:'non',m:'Ce poste est déjà pris.'});
    if(hote.g&&j.eq!==e&&j.roles.length)return envoieA(j,{t:'non',m:'On ne change pas d\'équipe en pleine partie.'});
    if(pris)pris.roles=pris.roles.filter(x=>x!==r);
    if(j.eq!==e){j.eq=e;j.roles=[]}
    j.roles=j.roles.includes(r)?j.roles.filter(x=>x!==r):[...j.roles,r];publie()}
  else if(m.t==='micro'){j.micro=!!m.on;publie()}
  /* Une oreille d'or sans casque prévient que son haut-parleur va parler : le micro de son capitaine attend. */
  else if(m.t==='hp'){if(j.roles.includes('oreille'))for(const x of Object.values(hote.joueurs))if(x.eq===j.eq&&x.roles.includes('capitaine'))envoieA(x,{t:'retiens',on:!!m.on})}
  else if(m.t==='act'){if(!hote.g)return;if(!j.roles.includes(m.role))return envoieA(j,{t:'non',m:'Ce n\'est pas votre poste.'});
    let r;try{r=applique(j.eq,m.role,m.a||{})}catch(e){r={erreur:'Action refusée.'}}if(r.erreur)envoieA(j,{t:'non',m:r.erreur})}}
function accueille(c){let j=null;
  c.on('data',m=>{c.vu=Date.now();if(m&&m.t==='ping'){c.send({t:'pong'});return}
    if(m&&m.t==='salut'&&typeof m.cle==='string'){j=hote.joueurs[m.cle]||(hote.joueurs[m.cle]={cle:m.cle,eq:0,roles:[]});j.nom=String(m.nom||'Joueur').slice(0,16);if(j.conn&&j.conn!==c)j.conn.close();j.conn=c;j.peer=c.peer;j.la=true;j.micro=!!m.micro;publie();return}
    if(j)traite(j,m)});
  c.on('close',()=>{if(j&&j.conn===c){j.la=false;j.conn=null;publie()}})}
setInterval(()=>{if(!hote)return;for(const j of Object.values(hote.joueurs))if(j.conn&&Date.now()-j.conn.vu>15000)j.conn.close()},5000);

async function cree(n,reprise){nom=n;arret=false;const r=reprise&&lis('gf-hote');code=r?r.code:hasard(4);
  for(let essai=0;;essai++){try{peer=await ouvrePeer(PREFIXE+code);break}catch(e){if(e.type!=='unavailable-id'||essai>12)throw e;if(r)await new Promise(ok=>setTimeout(ok,5000));else code=hasard(4)}}
  hote={code,six:r?!!r.six:false,appel:r&&APPELS.includes(r.appel)?r.appel:.2,oreille:r&&OREILLES.includes(r.oreille)?r.oreille:'normale',bande:r&&bonneBande(r.bande)?r.bande:Moteur.BANDE,g:r&&r.g&&r.g.v===5?r.g:null,joueurs:{},planches:allege(lis('gf-planches'))};
  for(const j of r?r.joueurs:[])hote.joueurs[j.cle]=Object.assign({la:false},j);
  const moi=hote.joueurs[cle]||(hote.joueurs[cle]={cle,eq:0,roles:[]});Object.assign(moi,{nom,la:true,peer:peer.id});
  peer.on('connection',accueille);emet('etat','ok');publie()}

/* ---------- joueur ---------- */
async function rejoint(n,c){nom=n;code=c.toUpperCase().replace(/[^A-Z0-9]/g,'');arret=false;ecris('gf-client',{nom,code});peer=await ouvrePeer();await relie();}
function relie(){return new Promise((ok,ko)=>{const c=peer.connect(PREFIXE+code,{reliable:true});let ouvert=false;const t=setTimeout(()=>{if(!ouvert){c.close();ko(new Error('delai'))}},12000);
  const rate=e=>{if(e.type==='peer-unavailable'&&!ouvert){clearTimeout(t);peer.off('error',rate);ko(e)}};peer.on('error',rate);
  c.on('open',()=>{ouvert=true;clearTimeout(t);peer.off('error',rate);conn=c;dernier=Date.now();c.send({t:'salut',cle,nom,micro:!!micro});emet('etat','ok');ok()});
  c.on('data',m=>{dernier=Date.now();if(m&&m.t!=='pong')recoit(m)});
  c.on('close',()=>{if(conn===c){conn=null;emet('etat','coupe')}})})}
let enCours=false;
setInterval(async()=>{if(hote||arret||!peer||!code)return;if(conn&&conn.open){if(Date.now()-dernier>12000)conn.close();else conn.send({t:'ping'});return}
  if(enCours||!salonVu)return;enCours=true;try{if(peer.destroyed)peer=await ouvrePeer();await relie()}catch(e){}enCours=false},3000);

function recoit(m){if(!m||typeof m!=='object')return;if(m.t==='salon'){salonVu=m;appelleOreilles()}if(m.t==='retiens'){clearTimeout(finRetenue);if(emis)emis.retient(m.on);if(m.on)finRetenue=setTimeout(()=>recoit({t:'retiens',on:false}),2500)}emet(m.t,m)}
const envoie=m=>{if(hote)traite(hote.joueurs[cle],m);else if(conn&&conn.open)conn.send(m);else emet('non',{m:'Liaison coupée, nouvelle tentative en cours.'})};

/* ---------- voix du capitaine ---------- */
function appelleOreilles(){const l=micro&&salonVu&&salonVu.appelle||[];
  for(const id in appels)if(!l.includes(id)){appels[id].close();delete appels[id]}
  for(const id of l){const a=appels[id],pc=a&&a.peerConnection;if(a&&!(pc&&/failed|closed|disconnected/.test(pc.connectionState)))continue;if(a)a.close();const c=peer.call(id,emis.flux);if(c){appels[id]=c;c.on('close',()=>{if(appels[id]===c)delete appels[id]})}}}
setInterval(()=>{if(micro&&salonVu)appelleOreilles()},4000);
async function ouvreMicro(){micro=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:false,autoGainControl:false}});emis=Son.emission(micro);micro.getAudioTracks()[0].onended=()=>fermeMicro();envoie({t:'micro',on:true});appelleOreilles();return micro}
function fermeMicro(){if(micro)micro.getTracks().forEach(t=>t.stop());micro=null;if(emis)emis.coupe();emis=null;for(const id in appels){appels[id].close();delete appels[id]}envoie({t:'micro',on:false});emet('microferme')}
const muet=v=>{if(emis)emis.muet(v)};
const voixOk=()=>Object.values(appels).some(a=>a.peerConnection&&a.peerConnection.connectionState==='connected');

return{ROLES,cree,rejoint,envoie,ouvreMicro,fermeMicro,muet,voixOk,lis,
  ecoute:(k,f)=>on[k]=f,
  lance(){if(!hote)return;const o={six:hote.six,appel:hote.appel,oreille:hote.oreille,bande:hote.bande};const p=hote.planches;if(p){o.cases=p.meca.z;o.plan={voies:p.meca.voies,noms:p.meca.noms};o.tailles={};for(const k in Moteur.SYS)o.tailles[k]=p.sec.z.filter(z=>z.s===k&&(!z.opt||hote.six)).length}else o.tailles={scenario:hote.six?6:4};hote.g=Moteur.nouvelle(o);publie()},
  finit(){if(!hote)return;hote.g=null;publie()},
  six(v){if(hote&&!hote.g){hote.six=v;publie()}},
  surface(appel,oreille,bande){if(hote&&!hote.g&&APPELS.includes(appel)&&OREILLES.includes(oreille)&&bonneBande(bande)){Object.assign(hote,{appel,oreille,bande});publie()}},
  planches(p){p=allege(p);const ok=ecris('gf-planches',p);if(!hote||hote.g)return ok;hote.planches=p;publie();return true},
  quitte(){arret=true;if(micro)fermeMicro();if(peer)peer.destroy();peer=conn=hote=salonVu=null;code=''},
  oublie(){try{localStorage.removeItem('gf-hote')}catch(e){}},
  get code(){return code},get hote(){return!!hote},get micro(){return!!micro},
  /* Copie du micro déjà ouvert : elle reste audible même quand le capitaine a coupé sa voix vers l'ennemi. */
  copieMicro(){if(!micro)return null;const c=new MediaStream(micro.getAudioTracks().map(t=>t.clone()));c.getAudioTracks().forEach(t=>t.enabled=true);return c}}
})();
