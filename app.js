/* Écrans : accueil, salon, quatre postes. */
{
const $=i=>document.getElementById(i),M=Moteur,{DIR,SYS,TYPES,LET,NB}=M;
const NOMS={capitaine:'Capitaine',second:'Second',mecano:'Mécano',oreille:'Oreille d\'or'};
const ICO={arme:'<path d="M12 3L21 20H3Z" fill="#e2eff2"/>',detec:'<circle cx="12" cy="13" r="3" fill="#e2eff2"/><path d="M5 13a7 7 0 0 1 14 0M1.500 13a10.500 10.500 0 0 1 21 0" fill="none" stroke="#e2eff2" stroke-width="2"/>',spec:'<path d="M12 2L22 12L12 22L2 12Z" fill="none" stroke="#e2eff2" stroke-width="2.500"/>',rad:'<path d="M4 8h16M4 12h16M4 16h16" stroke="#e2eff2" stroke-width="2.500" stroke-linecap="round"/>'};
const ico=t=>`<svg viewBox="0 0 24 24" aria-hidden="true">${ICO[t]}</svg>`;
let salon=null,V=null,onglet='',vise=null,planches=null,photoOk={second:true,mecano:true},journal=[],coupe=false,cEnceinte=null,liaison='',tracer=[],decal=[7,7],microMsg='';
const ecran=n=>{for(const s of['accueil','salon','jeu'])$(s).hidden=s!==n};
const acte=(role,a)=>Reseau.envoie({t:'act',role,a});
const tient=r=>!!salon&&salon.roles.includes(r);
const enceinte=()=>cEnceinte===null?tient('second'):cEnceinte;
const dis=t=>{journal.unshift(t);journal.length=Math.min(journal.length,40);montreMsg()};
const montreMsg=()=>{$('msg').classList.toggle('coupe',coupe);$('msg').textContent=coupe?'Liaison coupée. Nouvelle tentative…':journal[0]||'Donnez votre départ.'};
const demande=(q,f)=>{$('cq').textContent=q;$('dconf').showModal();$('coui').onclick=()=>{$('dconf').close();f()}};$('cnon').onclick=()=>$('dconf').close();
let veille=null;const eveille=async()=>{try{if(navigator.wakeLock&&document.visibilityState==='visible')veille=await navigator.wakeLock.request('screen')}catch(e){}};
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&salon){eveille();if(Son.contexte)Son.ouvre()}});
/* un appel téléphonique ou une mise en veille peut suspendre le son : le prochain toucher le relance */
addEventListener('pointerdown',()=>{if(Son.contexte&&Son.contexte.state!=='running')Son.ouvre()},true);

/* ---------- accueil ---------- */
const ERR={'peer-unavailable':'Aucune partie avec ce code. Vérifiez-le, et que le créateur a bien sa page ouverte.','browser-incompatible':'Ce navigateur ne permet pas la liaison directe. Essayez Safari ou Chrome.'};
const entre=async f=>{const nom=$('nom').value.trim();if(!nom){$('erreur').textContent='Donnez votre nom d\'abord.';$('nom').focus();return}
  Son.ouvre();eveille();for(const b of['rejoindre','creer','reprendre'])$(b).disabled=true;$('erreur').textContent='Connexion…';
  try{await f(nom);$('erreur').textContent=''}catch(e){Reseau.quitte();$('erreur').textContent=ERR[e.type]||'La connexion a échoué. Vérifiez votre réseau et réessayez.'}
  for(const b of['rejoindre','creer','reprendre'])$(b).disabled=false};
$('rejoindre').onclick=()=>{const c=$('code').value.trim();if(c.length!==4){$('erreur').textContent='Le code a 4 caractères.';$('code').focus();return}entre(n=>Reseau.rejoint(n,c))};
$('creer').onclick=()=>entre(n=>{Reseau.oublie();return Reseau.cree(n,false)});
{const c=Reseau.lis('gf-client'),h=Reseau.lis('gf-hote');if(c)$('nom').value=c.nom||'';
 if(h){const moi=(h.joueurs||[]).find(j=>j.cle===Reseau.lis('gf-cle'));if(moi)$('nom').value=moi.nom||$('nom').value;if(Date.now()-h.quand<8*36e5){$('reprendre').hidden=false;$('reprendre').textContent=`Reprendre ma partie ${h.code}`;$('reprendre').onclick=()=>entre(n=>Reseau.cree(n,true))}}
 const l=location.hash.slice(1).toUpperCase();if(/^[A-Z0-9]{4}$/.test(l))$('code').value=l;else if(c&&!h)$('code').value=c.code||''}

/* ---------- salon ---------- */
const lien=()=>location.href.split('#')[0]+'#'+Reseau.code;
$('partage').onclick=async()=>{const u=lien();try{if(navigator.share)await navigator.share({title:'Grand-Fond',text:'Rejoins la partie '+Reseau.code,url:u});else{await navigator.clipboard.writeText(u);$('partage').textContent='Lien copié'}}catch(e){if(e.name!=='AbortError')$('partage').textContent=u}};
$('sieges').innerHTML=[0,1].map(e=>`<div class="eq"><h2>Équipe ${e+1}</h2>${Reseau.ROLES.map(r=>`<button data-e="${e}" data-r="${r}">${NOMS[r]}<small></small></button>`).join('')}</div>`).join('');
$('sieges').onclick=e=>{const b=e.target.closest('button');if(b)Reseau.envoie({t:'siege',eq:+b.dataset.e,role:b.dataset.r})};
for(const c of document.querySelectorAll('.enceinte'))c.onchange=()=>{cEnceinte=c.checked;regleSon();for(const d of document.querySelectorAll('.enceinte'))d.checked=enceinte();if(c.checked)Son.enSalle('pret')};
const basculeMicro=async()=>{if(Reseau.micro){Reseau.fermeMicro();return}Son.session('play-and-record');try{await Reseau.ouvreMicro();microMsg='Micro ouvert. Votre voix partira en direct chez l\'ennemi.'}catch(e){Son.session('playback');microMsg=e.name==='NotFoundError'?'Aucun micro trouvé.':'Micro refusé. Autorisez-le dans les réglages du navigateur. En attendant, une voix de synthèse annonce vos caps.'}majMicro()};
const majMicro=()=>{const m=Reseau.micro;$('micro').textContent=m?'Micro ouvert, toucher pour couper':'Autoriser le micro';$('micro').className=m?'':'fort';$('amicro').textContent=microMsg||'Votre voix part en direct dans le casque de l\'oreille d\'or adverse.';
  $('microjeu').textContent=m?(Reseau.voixOk()?'Micro ouvert, l\'ennemi vous entend':'Micro ouvert, liaison vocale en cours…'):'Micro coupé, toucher pour l\'ouvrir';$('microjeu').className=m?'':'fort'};
$('micro').onclick=$('microjeu').onclick=basculeMicro;setInterval(()=>{if(tient('capitaine'))majMicro()},2000);
Reseau.ecoute('microferme',()=>{microMsg='';Son.session('playback');majMicro()});
$('six').onchange=()=>Reseau.six($('six').checked);
$('lancer').onclick=()=>Reseau.lance();
const bonneImage=s=>typeof s==='string'&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s);
const nombre=v=>typeof v==='number'&&v>=0&&v<=100;
const valide=p=>{try{return bonneImage(p.meca.img)&&bonneImage(p.sec.img)&&p.meca.z.length<=60&&p.meca.z.every(z=>nombre(z.x)&&nombre(z.y)&&DIR[z.cap]&&TYPES[z.t]&&['','A','B','C'].includes(z.c))&&Object.keys(DIR).every(d=>p.meca.z.some(z=>z.cap===d))&&p.meca.sections.length===4&&p.meca.sections.every(s=>[...s.o,...s.i].every(q=>nombre(q[0])&&nombre(q[1])))
  &&p.sec.z.length<=60&&p.sec.z.every(z=>nombre(z.x)&&nombre(z.y)&&(SYS[z.s]||z.s==='coque'))&&Object.keys(SYS).every(k=>p.sec.z.some(z=>z.s===k)&&p.sec.aires[k].length===4&&p.sec.aires[k].every(nombre))}catch(e){return false}};
$('fplanches').onchange=async e=>{const f=e.target.files[0];if(!f)return;let p=null;try{if(f.size<6e6)p=JSON.parse(await f.text())}catch(x){}e.target.value='';if(!p||!valide(p)){$('aplanches').textContent='Ce fichier n\'est pas un fichier de planches.';return}Reseau.planches(p)};
Reseau.ecoute('planches',m=>{if(m.p&&valide(m.p)){planches=m.p;construit();maj()}});
Reseau.ecoute('salon',m=>{const avant=salon;salon=m;
  $('lecode').textContent=$('mcode').textContent=m.code;
  for(const b of $('sieges').querySelectorAll('button')){const o=m.sieges[+b.dataset.e][b.dataset.r];b.setAttribute('aria-pressed',!!(o&&o.moi));b.disabled=!!(o&&!o.moi&&o.la);b.querySelector('small').textContent=o?(o.moi?'Vous':o.nom)+(o.la?'':', déconnecté')+(b.dataset.r==='capitaine'&&o.micro?', micro prêt':''):'Libre'}
  $('pmicro').hidden=!m.roles.includes('capitaine');$('pcasque').hidden=!m.roles.includes('oreille');$('phote').hidden=!m.hote;$('attentehote').hidden=m.hote;$('mfinir').hidden=!m.hote;
  if(!m.roles.includes('capitaine')&&Reseau.micro)Reseau.fermeMicro();
  $('six').checked=m.six;$('aplanches').textContent=m.planches?'Planches chargées, envoyées aux téléphones de la partie.':'Sans ce fichier, l\'appli utilise des planches d\'exemple au dessin simplifié.';
  const vides=[0,1].flatMap(e=>Reseau.ROLES.filter(r=>!m.sieges[e][r]).map(r=>`${NOMS[r].toLowerCase()} ${e+1}`));$('lancer').disabled=!!vides.length;$('manque').textContent=vides.length?'Postes libres : '+vides.join(', ')+'.':'';
  for(const d of document.querySelectorAll('.enceinte'))d.checked=enceinte();
  if(!m.lance){V=null;vise=null;ecran('salon')}
  else if(!avant||!avant.lance||avant.roles.join()!==m.roles.join()){if(!avant||!avant.lance){journal=[];tracer=[]}if(!m.roles.length)ecran('salon');else{construit();ecran('jeu');montreMsg()}}
  regleSon();majMicro()});
Reseau.ecoute('etat',e=>{coupe=e==='coupe';montreMsg()});
Reseau.ecoute('non',m=>dis(m.m));
Reseau.ecoute('vue',m=>{const o=V;V=m.v;
  if(V.ordre&&(!o||!o.ordre)&&(tient('second')||tient('mecano'))&&navigator.vibrate)navigator.vibrate(120);
  if(vise&&!(V.dispo&&V.dispo[vise]))vise=null;
  maj()});
let tMuet=0;
Reseau.ecoute('fx',m=>{for(const f of m.fx){
  if(f.a==='texte')dis(f.texte);
  else if(f.a==='salle'){if(enceinte())Son.enSalle(f.son,f.ret);if(f.son==='silence'&&Reseau.micro){Reseau.muet(true);clearTimeout(tMuet);tMuet=setTimeout(()=>Reseau.muet(false),6000)}}
  else{Son.enOreille(f.son,f.ret);if(f.cap)Son.secours(f.cap);if(f.voix)Son.secours(f.voix)}}});
Reseau.ecoute('voix',s=>{Son.flux(s);liaison='connected';maj()});
Reseau.ecoute('liaison',e=>{liaison=e;if(e==='closed')Son.coupeFlux();maj()});
const regleSon=()=>Son.ambiance(!!(salon&&salon.lance&&enceinte()),!!(salon&&salon.lance&&tient('oreille')));

/* ---------- dessin commun ---------- */
const C=32,L=NB*C,px=p=>`${p[0]*C+16} ${p[1]*C+16}`,ligne=l=>l.length?'M'+l.map(px).join('L'):'';
const feuille=(()=>{let s='';for(let i=0;i<=NB;i++)s+=`<path d="M${i*C} 0V${L}M0 ${i*C}H${L}" stroke="#5b8794" stroke-opacity="${i%5?.35:1}" stroke-width="${i%5?1:2}"/>`;
  for(let i=0;i<9;i++)s+=`<text x="${(i%3)*160+80}" y="${Math.floor(i/3)*160+106}" text-anchor="middle" font-size="74" font-weight="800" fill="#2f5f6d" fill-opacity=".16">${i+1}</text>`;
  for(let i=0;i<NB;i++)s+=`<text x="${i*C+16}" y="-6" text-anchor="middle" font-size="17" fill="#26070a">${LET[i]}</text><text x="-5" y="${i*C+22}" text-anchor="end" font-size="17" fill="#26070a">${i+1}</text>`;return s})();
const svg=(l,g)=>`<svg viewBox="-28 -24 512 508" role="group" aria-label="${l}">${feuille}<g id="${g}"></g></svg>`;
$('carte').innerHTML=svg('Feuille de route','gc');$('calque').innerHTML=svg('Tracé de l\'ennemi','go');
$('sys').innerHTML=Object.entries(SYS).filter(([,s])=>s.qui==='capitaine').map(([k,s])=>`<button data-k="${k}">${s.nom}<small></small></button>`).join('')+'<button id="surf">Faire surface</button>';
const photo=r=>!!planches&&photoOk[r];
function construit(){
  const roles=salon?salon.roles.slice().sort((a,b)=>Reseau.ROLES.indexOf(a)-Reseau.ROLES.indexOf(b)):[];if(!roles.includes(onglet))onglet=roles[0]||'';
  $('onglets').innerHTML=roles.map(r=>`<button role="tab" data-r="${r}">${r==='oreille'?'Oreille':NOMS[r]}</button>`).join('');
  const ps=photo('second'),pm=photo('mecano');
  $('jauges').hidden=ps;$('fsec').hidden=!ps;$('pmec').hidden=pm;$('fmec').hidden=!pm;$('vuesec').hidden=$('vuemec').hidden=!planches;$('vuesec').textContent=ps?'Vue simplifiée':'Voir ma planche';$('vuemec').textContent=pm?'Vue simplifiée':'Voir ma planche';
  $('jauges').innerHTML='';$('pmec').innerHTML='';
  const cadre=u=>{const c=document.createElement('div'),im=new Image();c.className='cadre';im.src=u;im.alt='Photo de la planche';c.append(im);return c},pose=(c,b,z)=>{b.style.left=z.x+'%';b.style.top=z.y+'%';c.append(b)};
  if(ps){const c=cadre(planches.sec.img);for(const k in SYS){const b=document.createElement('button'),a=planches.sec.aires[k];b.className='aire';b.dataset.k=k;b.style.cssText=`left:${a[0]}%;top:${a[1]}%;width:${a[2]}%;height:${a[3]}%`;c.append(b)}
    for(const z of planches.sec.z){const i=document.createElement('i');i.dataset.s=z.s;pose(c,i,z)}$('fsec').replaceChildren(c)}
  if(pm){const c=cadre(planches.meca.img);planches.meca.z.forEach((z,i)=>{const b=document.createElement('button');b.dataset.i=i;pose(c,b,z)});const g=document.createElementNS('http://www.w3.org/2000/svg','svg');g.id='trace';g.setAttribute('class','trace');g.setAttribute('viewBox','0 0 100 100');g.setAttribute('preserveAspectRatio','none');c.append(g);$('fmec').replaceChildren(c)}
}
$('onglets').onclick=e=>{const r=e.target.dataset.r;if(r){onglet=r;maj();scrollTo(0,0)}};
$('vuesec').onclick=()=>{photoOk.second=!photoOk.second;construit();maj()};$('vuemec').onclick=()=>{photoOk.mecano=!photoOk.mecano;construit();maj()};

/* ---------- mise à jour ---------- */
const cran=n=>[0,1,2,3].map(i=>`<i class="${i<n?'p':''}"></i>`).join('');
const pose=(id,t,on)=>{$(id).textContent=t;$(id).classList.toggle('on',!!on)};
function maj(){
  if(!V||!salon||!salon.lance)return;
  const o=V.ordre,arret=V.gel?(V.gel.t==='sonar'?(V.gel.moi?'STOP. Sonar ennemi, au capitaine de répondre.':'STOP. On attend la réponse au sonar.'):'STOP. Torpille en route.'):'',fin=V.phase==='fin';
  $('coques').innerHTML=`<span aria-label="Votre coque : ${V.coque} sur 4">Nous ${cran(V.coque)}</span><span aria-label="Coque ennemie : ${V.ennemi} sur 4">Eux ${cran(V.ennemi)}</span>`;
  const agir={capitaine:!fin&&!arret&&!V.secu&&!o&&(V.phase!=='depart'||!V.pret)||(V.gel&&V.gel.moi),second:!!o&&!o.s&&!arret,mecano:(!!o&&!o.m||!!V.secu)&&!arret,oreille:false};
  for(const b of $('onglets').children){b.setAttribute('aria-selected',b.dataset.r===onglet);b.classList.toggle('appel',agir[b.dataset.r]&&b.dataset.r!==onglet)}
  for(const r of Reseau.ROLES)$('p-'+r).hidden=r!==onglet;
  const verdict=fin?(V.gagnant===-1?'Les deux sous-marins coulent ensemble.':V.gagnant===salon.eq?'Victoire ! L\'ennemi est au fond.':'Défaite. Votre sous-marin est perdu.'):'';
  if(tient('capitaine'))majCap(o,arret,verdict);if(tient('second'))majSec(o,arret,verdict);if(tient('mecano'))majMec(o,arret,verdict);if(tient('oreille'))majOre(arret,verdict);
  if(V.gel&&V.gel.moi&&tient('capitaine')){if(!$('dsonar').open)prepareSonar()}else if($('dsonar').open)$('dsonar').close()}
const qui=o=>[!o.s&&'le second',!o.m&&'le mécano'].filter(Boolean).join(' et ');
function majCap(o,arret,verdict){
  const dep=V.phase==='depart',pos=V.pos,coince=V.phase==='jeu'&&!Object.values(V.libre).some(Boolean);
  pose('ocap',verdict||(dep?(V.pret?`Départ en ${M.nom(pos)}. On attend l'autre équipe.`:'Touchez votre case de départ, hors des îles de la carte.'):arret||(V.secu?`En surface. Encore ${V.secu} section${V.secu>1?'s':''} à sécuriser.`:vise?{torpille:'Touchez la cible, à 4 cases au plus.',mine:'Touchez la case où larguer la mine.',silence:'Touchez la case d\'arrivée, ou la vôtre pour ne pas bouger.'}[vise]:o?`On attend ${qui(o)}.`:coince?'Aucun cap possible : faites surface.':`Position ${M.nom(pos)}. Annoncez un cap.`)),!verdict&&(dep?!V.pret:!arret&&!V.secu&&!o));
  const bloque=dep||!!arret||!!V.secu||!!verdict;
  for(const b of $('rose').querySelectorAll('button'))b.disabled=bloque||!!o||!V.libre[b.dataset.d];
  $('centre').innerHTML=pos?`Secteur<br>${M.secteur(pos)}`:'';
  for(const b of $('sys').querySelectorAll('[data-k]')){const k=b.dataset.k;b.disabled=!V.dispo[k];b.setAttribute('aria-pressed',vise===k);b.lastChild.textContent=V.panne[SYS[k].type]?'En panne':V.jauge[k]>=V.tailles[k]?'Prêt':`${V.jauge[k]} sur ${V.tailles[k]}`}
  $('surf').disabled=bloque;
  const cs=dep&&!V.pret?Array.from({length:NB*NB},(_,i)=>[i%NB,Math.floor(i/NB)]):vise?V.cibles[vise]:[];
  $('gc').innerHTML=`<path d="${pos?ligne([...V.trace,pos]):''}" fill="none" stroke="#b3111e" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>`+V.trace.map(p=>`<circle cx="${p[0]*C+16}" cy="${p[1]*C+16}" r="5" fill="#b3111e"/>`).join('')
   +V.mines.map(p=>`<g transform="translate(${px(p)})"><path d="M-14 0H14M0-14V14M-10-10L10 10M10-10L-10 10" stroke="#26070a" stroke-width="3" stroke-linecap="round"/><circle r="10" fill="#26070a"/><rect x="-16" y="-16" width="32" height="32" fill="#fff" fill-opacity="0" tabindex="0" role="button" aria-label="Mine en ${M.nom(p)}" data-m="${p}"/></g>`).join('')
   +(pos?`<g transform="translate(${px(pos)})" pointer-events="none"><circle r="13" fill="#26070a"/><circle r="5" fill="#ffd23f"/></g>`:'')
   +cs.map(p=>`<rect x="${p[0]*C+1.5}" y="${p[1]*C+1.5}" width="29" height="29" rx="4" fill="#ffd23f" fill-opacity="${dep?.16:.6}" stroke="#26070a" stroke-opacity="${dep?.25:1}" tabindex="0" role="button" aria-label="${M.nom(p)}" data-v="${p}"/>`).join('')}
function majSec(o,arret,verdict){
  const a=!!o&&!o.s&&!arret;pose('osec',verdict||arret||(o?(o.s?'Coché. On attend le mécano.':`Cap ${DIR[o.d][2]} : cochez une jauge.`):V.phase==='depart'?'Le capitaine choisit le départ.':'En attente du prochain ordre.'),a);
  const etat=k=>{const pl=V.jauge[k]>=V.tailles[k],hs=V.panne[SYS[k].type],sec=SYS[k].qui==='second';return{pl,hs,actif:pl?sec&&V.dispo[k]:a,txt:pl?(hs?'Prêt, mais en panne':sec?'Prêt, touchez pour activer':'Prêt pour le capitaine'):hs?'En panne':''}};
  if(!photo('second')){if(!$('jauges').children.length||$('jauges').dataset.t!==JSON.stringify(V.tailles)){$('jauges').dataset.t=JSON.stringify(V.tailles);$('jauges').innerHTML=Object.entries(SYS).map(([k,s])=>`<button data-k="${k}"><span>${s.nom}<small></small></span><span class="crans">${'<i></i>'.repeat(V.tailles[k])}</span></button>`).join('')}
    for(const b of $('jauges').children){const k=b.dataset.k,e=etat(k);b.disabled=!e.actif;b.className=e.pl?'plein':'';b.querySelector('small').textContent=e.txt;b.querySelectorAll('i').forEach((i,j)=>i.className=j<V.jauge[k]?'p':'')}}
  else{const vu={};for(const i of $('fsec').querySelectorAll('i')){const k=i.dataset.s;vu[k]=(vu[k]||0)+1;i.className=k==='coque'?(vu[k]<=4-V.coque?'p':''):vu[k]<=V.jauge[k]?'p':''}
    for(const b of $('fsec').querySelectorAll('button')){const k=b.dataset.k,e=etat(k);b.disabled=!e.actif;b.className='aire'+(e.hs?' hs':e.pl?' plein':'');b.setAttribute('aria-label',`${SYS[k].nom}, ${V.jauge[k]} sur ${V.tailles[k]}. ${e.txt}`)}}
  if(vise!=='drone')$('secteurs').hidden=true}
function majMec(o,arret,verdict){
  const a=!!o&&!o.m&&!arret,sx=aTracer();
  pose('omec',verdict||arret||(V.secu?(sx?`Section ${5-V.secu} sur 4 : faites le tour de la bande jaune au doigt, puis passez le téléphone.`:'En surface : sécurisez les 4 sections.'):o?(o.m?'Barré. On attend le second.':`Cap ${DIR[o.d][2]} : barrez un symbole.`):V.phase==='depart'?'Le capitaine choisit le départ.':'Machines stables.'),a||V.secu);
  $('secu').hidden=!V.secu||!!sx;$('secu').textContent=`Sécuriser la section ${5-V.secu}`;
  if(!photo('mecano')&&!$('pmec').children.length)$('pmec').innerHTML=Object.keys(DIR).map(d=>`<div class="pan" data-d="${d}"><b>${d}</b><div>${V.cases.map((z,i)=>z.cap===d?`<button data-i="${i}">${ico(z.t)}</button>`:'').join('')}</div></div>`).join('');
  for(const b of document.querySelectorAll('#pmec button,#fmec button')){const i=+b.dataset.i,z=V.cases[i];if(!z)continue;const x=V.barre.includes(i);b.className=(b.closest('#pmec')&&z.c?'c'+z.c+' ':'')+(x?'x':'');b.disabled=!a||x||z.cap!==o.d;b.setAttribute('aria-label',`${DIR[z.cap][2]}, ${TYPES[z.t]}${x?', barré':''}`)}
  for(const p of $('pmec').children)p.classList.toggle('on',a&&o.d===p.dataset.d);
  const f=$('fmec').firstChild;if(f&&photo('mecano')){let t='';const q=sx?sx.o:a?V.cases.map((z,i)=>z.cap===o.d?[planches.meca.z[i].x,planches.meca.z[i].y]:null).filter(Boolean):null;
    if(q){const g=sx?2:5,xs=q.map(p=>p[0]),ys=q.map(p=>p[1]),x0=Math.min(...xs)-g,x1=Math.max(...xs)+g,y0=Math.min(...ys)-g*1.3,y1=Math.max(...ys)+g*1.3,s=Math.min(4,100/(x1-x0),100/(y1-y0)),h=100/s,b=v=>Math.min(100-h,Math.max(0,v-h/2));t=`scale(${s}) translate(${-b((x0+x1)/2)}%,${-b((y0+y1)/2)}%)`}f.style.transform=t;dessineTrace()}
  const r=V.cases.map((z,i)=>z.t==='rad'?i:-1).filter(i=>i>=0);
  $('etat').innerHTML=['arme','detec','spec'].map(t=>`<li><span>${ico(t)}${TYPES[t]}</span><span class="${V.panne[t]?'ko':''}">${V.panne[t]?'en panne':'en marche'}</span></li>`).join('')+`<li><span>${ico('rad')}Radiation</span><span>${r.filter(i=>V.barre.includes(i)).length} sur ${r.length}</span></li>`}
function majOre(arret,verdict){
  const s=liaison==='connected'?'Voix du capitaine ennemi en direct.':salon.microEnnemi?'Liaison vocale en cours…':'Capitaine ennemi sans micro : voix de synthèse.';
  pose('oore',verdict||arret||s,false);dessineOreille()}
function dessineOreille(){const l=[decal.slice()];const traits=[];for(const d of tracer){const p=l[l.length-1];if(d==='?'){traits.push(p);continue}l.push([p[0]+DIR[d][0],p[1]+DIR[d][1]])}
  const f=l[l.length-1];$('go').innerHTML=`<path d="${ligne(l)}" fill="none" stroke="#26070a" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>`+l.map((p,i)=>`<circle cx="${p[0]*C+16}" cy="${p[1]*C+16}" r="5" fill="#26070a"/>`).join('')+traits.map(p=>`<circle cx="${p[0]*C+16}" cy="${p[1]*C+16}" r="15" fill="none" stroke="#b3111e" stroke-width="4" stroke-dasharray="7 5"/>`).join('')+`<circle cx="${l[0][0]*C+16}" cy="${l[0][1]*C+16}" r="8" fill="#fff" stroke="#26070a" stroke-width="3"/><circle cx="${f[0]*C+16}" cy="${f[1]*C+16}" r="9" fill="#b3111e"/>`;$('annule').disabled=!tracer.length}

/* ---------- commandes ---------- */
$('rose').onclick=e=>{const d=e.target.dataset.d;if(d){vise=null;acte('capitaine',{t:'cap',d})}};
$('sys').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.id==='surf'){demande('Faire surface ? Votre secteur sera annoncé à l\'ennemi.',()=>acte('capitaine',{t:'surface'}));return}const k=b.dataset.k;if(k==='scenario'){acte('capitaine',{t:'systeme',k});return}vise=vise===k?null:k;maj()};
const surCarte=e=>{const v=e.target.dataset.v,m=e.target.dataset.m;if(v){const p=v.split(',').map(Number);if(V.phase==='depart')demande(`Partir de ${M.nom(p)}, secteur ${M.secteur(p)} ?`,()=>acte('capitaine',{t:'depart',p}));else if(vise){acte('capitaine',{t:'systeme',k:vise,p});vise=null}}
  else if(m&&!V.secu&&!V.gel&&V.phase==='jeu'){const p=m.split(',').map(Number);demande(`Faire sauter la mine en ${M.nom(p)} ?`,()=>acte('capitaine',{t:'saute',p}))}};
$('carte').onclick=surCarte;$('carte').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();surCarte(e)}};
const surJauge=e=>{const b=e.target.closest('button');if(!b)return;const k=b.dataset.k;if(V.jauge[k]<V.tailles[k]){acte('second',{t:'jauge',k});return}if(k==='sonar')acte('second',{t:'systeme',k});if(k==='drone'){vise='drone';$('secteurs').hidden=false;$('secteurs').scrollIntoView({block:'center'})}};
$('jauges').onclick=$('fsec').onclick=surJauge;
$('secteurs').innerHTML='<p>Quel secteur interroger ?</p>'+[1,2,3,4,5,6,7,8,9].map(s=>`<button data-s="${s}">${s}</button>`).join('')+'<button class="annule">Annuler</button>';
$('secteurs').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.s)acte('second',{t:'systeme',k:'drone',s:+b.dataset.s});vise=null;$('secteurs').hidden=true};
$('pmec').onclick=$('fmec').onclick=e=>{const b=e.target.closest('button');if(b&&b.dataset.i)acte('mecano',{t:'barre',i:+b.dataset.i})};
$('secu').onclick=()=>acte('mecano',{t:'secu'});
$('traits').onclick=e=>{const t=e.target.dataset.t;if(t){tracer.push(t);dessineOreille()}};
$('annule').onclick=()=>{tracer.pop();dessineOreille()};$('silent').onclick=()=>{tracer.push('?');dessineOreille()};$('vide').onclick=()=>demande('Effacer tout le tracé ?',()=>{tracer=[];decal=[7,7];dessineOreille()});
$('bal').oninput=()=>Son.balance($('bal').value/100);$('brute').onchange=()=>Son.voixBrute($('brute').checked);
{let g=null;const ou=e=>{const r=$('calque').firstChild.getBoundingClientRect();return[(e.clientX-r.left)/r.width*512/C,(e.clientY-r.top)/r.height*508/C]};
 $('calque').onpointerdown=e=>{e.preventDefault();g={a:ou(e),d:decal.slice()}};addEventListener('pointermove',e=>{if(!g)return;const p=ou(e),n=[g.d[0]+Math.round(p[0]-g.a[0]),g.d[1]+Math.round(p[1]-g.a[1])];if(n[0]!==decal[0]||n[1]!==decal[1]){decal=n;dessineOreille()}});for(const x of['pointerup','pointercancel'])addEventListener(x,()=>g=null)}

/* sonar : une vraie, une fausse */
let sVrai='ligne';
const vraies=()=>({ligne:String(V.pos[1]+1),colonne:LET[V.pos[0]],secteur:String(M.secteur(V.pos))});
const toutes={ligne:Array.from({length:NB},(_,i)=>String(i+1)),colonne:[...LET],secteur:['1','2','3','4','5','6','7','8','9']};
const remplit=()=>{const v=vraies();for(const b of $('svrai').children)b.setAttribute('aria-pressed',b.dataset.k===sVrai);const k0=$('sk').value,ks=Object.keys(v).filter(k=>k!==sVrai);$('sk').innerHTML=ks.map(k=>`<option value="${k}">${k}</option>`).join('');if(ks.includes(k0))$('sk').value=k0;valeurs()};
const valeurs=()=>{const k=$('sk').value,v=vraies();$('sv').innerHTML=toutes[k].filter(x=>x!==v[k]).map(x=>`<option>${x}</option>`).join('')};
const prepareSonar=()=>{const v=vraies();$('svrai').innerHTML=Object.keys(v).map(k=>`<button data-k="${k}">${k} ${v[k]}</button>`).join('');remplit();$('dsonar').showModal();if(navigator.vibrate)navigator.vibrate([200,80,200])};
$('svrai').onclick=e=>{if(e.target.dataset.k){sVrai=e.target.dataset.k;remplit()}};$('sk').onchange=valeurs;$('dsonar').oncancel=e=>e.preventDefault();
$('senvoie').onclick=()=>{const l=[{k:sVrai,v:vraies()[sVrai]},{k:$('sk').value,v:$('sv').value}];if(Math.random()<.5)l.reverse();acte('capitaine',{t:'reponse',infos:l})};

/* surface : tour de chaque section au doigt, en % de la photo */
let doigt=null;
const aTracer=()=>photo('mecano')&&V&&V.secu&&!V.gel?planches.meca.sections[4-V.secu]:null;
const dans=(p,q)=>{let r=false;for(let i=0,j=q.length-1;i<q.length;j=i++){const a=q[i],b=q[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])r=!r}return r};
const juge=(l,s)=>{if(l.length<8)return'trop court';let hors=0,tot=0,ang=0;const n=s.i.length,cx=s.i.reduce((t,p)=>t+p[0],0)/n,cy=s.i.reduce((t,p)=>t+p[1],0)/n;
  for(let k=1;k<l.length;k++){const a=l[k-1],b=l[k],m=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.4));for(let t=1;t<=m;t++){const p=[a[0]+(b[0]-a[0])*t/m,a[1]+(b[1]-a[1])*t/m];tot++;if(!dans(p,s.o)||dans(p,s.i))hors++}let d=Math.atan2(b[1]-cy,b[0]-cx)-Math.atan2(a[1]-cy,a[0]-cx);if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;ang+=d}
  return Math.abs(ang)<5.7?'pas refermé':hors/tot>.12?'sorti de la bande':''};
const ou=e=>{const r=$('trace').getBoundingClientRect();return[(e.clientX-r.left)/r.width*100,(e.clientY-r.top)/r.height*100]};
function dessineTrace(){const g=$('trace');if(!g)return;const s=aTracer(),ch=l=>'M'+l.map(p=>p.map(v=>v.toFixed(2)).join(' ')).join('L');g.style.pointerEvents=s?'auto':'none';g.innerHTML=s?`<path d="${ch(s.o)}Z${ch(s.i)}Z" fill="#ffd23f" fill-opacity=".45" fill-rule="evenodd"/>`+(doigt&&doigt.length>1?`<path d="${ch(doigt)}" fill="none" stroke="#b3111e" stroke-width="5" vector-effect="non-scaling-stroke" stroke-linecap="round" stroke-linejoin="round"/>`:''):''}
$('fmec').onpointerdown=e=>{if(!aTracer()||!e.target.closest('#trace'))return;e.preventDefault();doigt=[ou(e)];dessineTrace()};
addEventListener('pointermove',e=>{if(doigt&&$('trace')){doigt.push(ou(e));dessineTrace()}});
addEventListener('pointerup',()=>{const l=doigt,s=aTracer();doigt=null;if(!l||!s)return;const f=juge(l,s);dessineTrace();if(f)dis(`Contour ${f}. Suivez la bande jaune en un seul tour.`);else acte('mecano',{t:'secu'})});
addEventListener('pointercancel',()=>{doigt=null;if(V)dessineTrace()});

/* menu */
$('menu').onclick=()=>{$('journal').replaceChildren(...journal.map(t=>{const p=document.createElement('p');p.textContent=t;return p}));$('dmenu').showModal()};
$('mfermer').onclick=()=>$('dmenu').close();$('mfinir').onclick=()=>{$('dmenu').close();demande('Arrêter la partie et revenir au salon ?',()=>Reseau.finit())};
$('mquitter').onclick=()=>{$('dmenu').close();demande(Reseau.hote?'Vous hébergez la partie : elle s\'arrêtera pour tout le monde. Vous pourrez la reprendre depuis l\'accueil.':'Quitter la partie ?',()=>{Reseau.quitte();location.hash='';location.reload()})};
addEventListener('beforeunload',e=>{if(salon&&salon.lance&&Reseau.hote)e.preventDefault()});
}
