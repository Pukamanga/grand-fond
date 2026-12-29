/* L'appel du Général : la scène, vue par toute l'équipe et conduite par le téléphone du mécano.
   Le micro n'écoute que pendant l'étape 3, où ce téléphone ne joue aucune note : la musique ne peut pas compter comme du chant. */
const Appel=(()=>{
const PORTRAIT='img/general.jpg';
const M=Marseillaise,$=i=>document.getElementById(i),SONNE=0,PARLE=1,AIR=2,CHANTE=3,COMPTE=4,DELAI_TRACE=40;
let a=null,mene=false,gel=false,etape=-1,t0=0,b0=0,s=0,ligne=null,erreur='',pause=false,occupe=false,juge=null,avis='attente',mot='',tMot=0,tVu=0,tEnvoi=0,chante=0,battue=0,boucle=null,sonne=0,parle=-1,exige='normale',dessin='';
const maintenant=()=>performance.now()/1000,envoie=x=>Reseau.envoie({t:'act',role:'mecano',a:x});
const temps=()=>maintenant()-t0,place=()=>b0+temps()/M.SEC;
/* Durée des répliques enregistrées (voix/general-discours-phrase.mp3), en secondes. */
const DUREES=[[6.08,6.29,4.25,5.6],[5.58,5.62,4.63,6.6],[5.91,4.39,4.45,4.92]].map(d=>d.map(s=>s+.45)),dureeD=d=>DUREES[d].reduce((x,y)=>x+y,0);
const phrase=()=>{let t=temps(),i=0;const d=DUREES[a.d];while(i<d.length-1&&t>=d[i]){t-=d[i];i++}return i};

$('appel').innerHTML=`<div class="fil"><img src="${PORTRAIT}" alt="Le Général, au téléphone" width="640" height="800"><div><b class="etiquette">Ligne directe</b><p id="adit"></p></div></div>
<div id="chant"><div id="avers"></div><div id="asuite"></div>
<div class="juste"><span class="lampe" id="alampe"></span><b id="aavis"></b><span id="as"></span></div><div class="crans" id="acrans" role="img">${'<i></i>'.repeat(M.DUREE)}</div></div>
<button id="adecroche" class="fort"></button><button id="apasse"></button><button id="atrace">Raccrocher et faire le tracé</button>`;

/* ---------- conduite, sur le téléphone du mécano ---------- */
function va(e,b=0){etape=e;b0=b;t0=maintenant();parle=-1;battue=Math.floor(b)-1;avis='attente';mot='';tEnvoi=t0;Son.coupeFil();
  if(e===CHANTE){juge=M.juge(exige);tVu=t0;if(s>=M.DUREE){envoie({t:'chant',etape:e,b:0,s});return}}
  if(e===AIR)Son.air(M.NOTES.filter(n=>n.b<M.EXTRAIT),M.SEC);
  envoie({t:'chant',etape:e,b,s});dessine()}
async function decroche(){
  if(occupe||!a)return;occupe=true;erreur='';Son.ouvre();dessine();
  if(!ligne||ligne.morte()){if(ligne)ligne.coupe();ligne=null;
    try{let f=Reseau.copieMicro();if(!f){Son.session('play-and-record');f=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:true}})}
      if(!a||!mene)f.getTracks().forEach(t=>t.stop());else ligne=Son.ligne(f)}
    catch(e){if(!Reseau.micro)Son.session('playback');erreur=e&&e.name==='NotFoundError'?'Aucun micro sur ce téléphone. Le Général n\'entend rien.':'Micro refusé ou indisponible. Le Général n\'entend rien : autorisez-le dans les réglages du navigateur.'}}
  occupe=false;if(!a||!mene)return;if(ligne&&!gel){const reprise=pause||s>0;pause=false;va(reprise?CHANTE:PARLE,reprise?-COMPTE:0)}else dessine()}
function ferme(){Son.coupeFil();if(ligne){ligne.coupe();ligne=null;if(!Reseau.micro)Son.session('playback')}pause=false;erreur='';etape=-1}
function suspend(){if(mene&&etape>SONNE){pause=true;etape=SONNE;Son.coupeFil();dessine()}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible')suspend()});
$('adecroche').onclick=decroche;
$('apasse').onclick=()=>{if(etape===PARLE)va(CHANTE,-COMPTE);else if(etape===AIR)va(CHANTE,-COMPTE);else if(etape===CHANTE)va(AIR)};
$('atrace').onclick=()=>envoie({t:'raccroche'});

function tour(){
  if(!a)return;
  if(mene&&!gel){const t=maintenant();
    if(etape===SONNE){if(!pause&&!occupe&&!erreur&&t-sonne>3.4){sonne=t;Son.enSalle('telephone')}}
    else if(etape===PARLE){const i=phrase();if(i!==parle){parle=i;if(!Son.replique(`general-${a.d}-${i}`))Son.murmure(DUREES[a.d][i]-1)}if(temps()>dureeD(a.d))va(CHANTE,-COMPTE)}
    else if(etape===AIR){if(place()>M.EXTRAIT+1)va(CHANTE,-COMPTE)}
    else if(etape===CHANTE){const b=place(),dt=Math.min(.2,t-tVu);tVu=t;
      if(Math.floor(b)>battue){battue=Math.floor(b);Son.battue(b<0)}
      if(b>=0&&ligne){chante+=dt;if(ligne.morte()){suspend();return}
        avis=juge.ecoute(t,b,M.hauteur(ligne.lis(),ligne.fe));if(avis==='juste')s=Math.min(M.DUREE,s+dt);
        if(s>=M.DUREE||t-tEnvoi>1){tEnvoi=t;envoie({t:'chant',etape,b:b%M.TOTAL,s})}}}}
  dessine()}

/* ---------- dessin ---------- */
const ecris=(id,t)=>{if($(id).textContent!==t)$(id).textContent=t};
const syllabes=(l,x)=>l.s.map(n=>{return n.t==='~'||!n.t?'':`<span class="${x>=n.b?(x<fin(l,n)?'ici':'dit'):''}">${n.t.replace('_','')}</span>${n.t.endsWith('_')?' ':''}`}).join('');
const fin=(l,n)=>{let i=l.s.indexOf(n)+1;while(l.s[i]&&l.s[i].t==='~')i++;return l.s[i]?l.s[i].b:l.fin};
function dessine(){
  if(!a)return;
  const chant=etape===AIR||etape===CHANTE,b=place(),compte=etape===CHANTE&&b<0;
  let dit;
  if(erreur)dit=erreur;else if(gel)dit='Vous êtes attaqués ? Faites. Je patiente.';else if(pause)dit='Nous avons été coupés. Reprenez, je vous prie.';
  else if(etape===PARLE)dit=M.DISCOURS[a.d][phrase()];else if(etape===AIR)dit='Voici l\'air, pour mémoire. Écoutez d\'abord.';
  else if(compte)dit='À vous. Tous ensemble.';
  else if(etape===CHANTE){const t=maintenant(),k=mene?avis:'attente';if(!mot||(mot.k!==k&&t-tMot>1.5)||t-tMot>7){const l=M.REMARQUES[k];mot={k,t:l[Math.floor(Math.random()*l.length)]};tMot=t}dit=mot.t}
  else dit=mene?'Le téléphone sonne. C\'est un numéro très officiel.':'Le téléphone sonne chez le mécano. C\'est un numéro très officiel.';
  ecris('adit',dit);
  $('chant').hidden=!chant&&!s;$('avers').hidden=$('asuite').hidden=!chant;
  if(chant){const x=((b%M.TOTAL)+M.TOTAL)%M.TOTAL,i=compte?0:M.ligneA(x),l=M.LIGNES[i],h=compte?`<span class="compte">${Math.ceil(-b)}</span>`:syllabes(l,x);
    if(h!==dessin){dessin=h;$('avers').innerHTML=h}
    ecris('asuite',M.LIGNES[compte?0:(i+1)%M.LIGNES.length].s.map(n=>n.t==='~'?'':n.t.replace('_',' ')).join(''))}
  const v=etape!==CHANTE||compte||!mene?'':avis;$('alampe').className='lampe '+(v==='juste'?'':v==='faux'?'ko':'eteinte');$('alampe').hidden=!mene;
  ecris('aavis',etape===AIR?'On écoute':!mene||etape!==CHANTE?'Chant juste':{juste:'C\'est juste',faux:'Trop loin de l\'air',silence:'On n\'entend rien',attente:'Le Général écoute'}[avis]);
  ecris('as',`${Math.floor(s)} s sur ${M.DUREE}`);$('acrans').setAttribute('aria-label',`${Math.floor(s)} secondes sur ${M.DUREE}`);[...$('acrans').children].forEach((c,i)=>c.classList.toggle('mis',i<Math.floor(s)));
  $('adecroche').hidden=!mene||etape!==SONNE||gel;$('adecroche').disabled=occupe;ecris('adecroche',erreur?'Réessayer le micro':pause||s?'Reprendre le chant':'Décrocher');
  $('apasse').hidden=!mene||etape<PARLE||gel;ecris('apasse',etape===PARLE?'Passer le discours':etape===AIR?'Chanter tout de suite':'Entendre l\'air');
  $('atrace').hidden=!mene||gel||!(erreur||chante>DELAI_TRACE)}

/* Appelé à chaque mise à jour de la partie. x : état de l'appel ou null. */
function montre(x,conduit,arret,niveau){
  if(!x){if(a){a=null;if(mene&&s>=M.DUREE-.3)Son.replique('general-fin',true);ferme();clearInterval(boucle);boucle=null}return}
  const neuf=!a,change=mene!==conduit;a=x;exige=niveau;
  if(neuf||change){if(!neuf)ferme();mene=conduit;s=x.s;chante=0;sonne=0;mot='';etape=mene?SONNE:-1;if(mene){DUREES[x.d].forEach((_,i)=>Son.charge(`general-${x.d}-${i}`));Son.charge('general-fin')}}
  if(!mene){if(etape!==x.etape||Math.abs(place()-x.b)>.5){const nouvelle=etape!==x.etape;etape=x.etape;if(nouvelle||etape===CHANTE){b0=x.b;t0=maintenant()}}s=x.s}
  if(arret&&!gel)suspend();gel=arret;
  if(!boucle)boucle=setInterval(tour,60);dessine()}
return{montre}
})();
