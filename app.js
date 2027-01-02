/* Écrans : accueil, salon, quatre postes. */
{
const $=i=>document.getElementById(i),M=Moteur,{DIR,SYS,TYPES,LET,NB}=M;
const NOMS={capitaine:'Capitaine',second:'Second',mecano:'Mécano',oreille:'Oreille d\'or'};
let salon=null,V=null,onglet='',vise=null,journal=[],coupe=false,cEnceinte=null,liaison='',tracer=[],decal=[7,7],microMsg='',gomme=false,coupure=0,depart=null,choixEqp=null,etape='';
const ecran=n=>{for(const s of['accueil','salon','jeu','fin'])$(s).hidden=s!==n};
const acte=(role,a)=>Reseau.envoie({t:'act',role,a});
const tient=r=>!!salon&&salon.roles.includes(r);
/* Contre l'automate, l'écran mène le jeu. Une carte à l'écran entre deux équipes (V.mer sans lui) garde les règles de la table. */
const auto=()=>!!salon&&!!salon.ia;
const enceinte=()=>cEnceinte===null?tient('second'):cEnceinte;
const dis=(t,r)=>{journal.unshift({t,r});journal.length=Math.min(journal.length,40);montreMsg()};
/* Un message réservé à un poste ne s'affiche que sur son onglet. */
const visibles=()=>journal.filter(m=>!m.r||m.r===onglet).map(m=>m.t);
const montreMsg=()=>{$('salcoupe').hidden=!coupe;$('msg').classList.toggle('coupe',coupe);$('msg').textContent=coupe?'Liaison coupée. Nouvelle tentative…':visibles()[0]||(V&&V.mer&&V.phase!=='depart'?'La partie continue.':'Choisissez votre départ sur la carte.')};
const demande=(q,f)=>{$('cq').textContent=q;$('dconf').showModal();$('coui').onclick=()=>{$('dconf').close();f()}};$('cnon').onclick=()=>$('dconf').close();
let veille=null;const eveille=async()=>{try{if(navigator.wakeLock&&document.visibilityState==='visible'&&(!veille||veille.released)){veille=await navigator.wakeLock.request('screen');veille.onrelease=()=>{if(salon)setTimeout(eveille,1000)}}}catch(e){}};
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&salon){eveille();if(Son.contexte)Son.ouvre()}});
/* un appel téléphonique ou une mise en veille peut suspendre le son : le prochain toucher le relance */
addEventListener('pointerdown',()=>{if(Son.contexte&&Son.contexte.state!=='running')Son.ouvre()},true);

/* ---------- accueil ---------- */
const ERR={'peer-unavailable':'Aucune partie avec ce code. Vérifiez-le, et que le créateur a bien sa page ouverte.','browser-incompatible':'Ce navigateur ne permet pas la liaison directe. Essayez Safari ou Chrome.'};
/* Un téléphone à court de mémoire recharge la page tout seul : au retour, on reprend la partie sans rien demander. */
const encours=v=>{try{if(v===undefined)return sessionStorage.getItem('gf-encours');if(v)sessionStorage.setItem('gf-encours',v);else sessionStorage.removeItem('gf-encours')}catch(e){}return null};
/* Comptes : un pseudo par joueur, gardé sur ce téléphone et, avec un mot de passe, en ligne. */
const registre=Registre.range((()=>{try{return localStorage}catch(e){return null}})());
const majCompte=()=>{const c=registre.actif(),l=registre.comptes();$('connu').hidden=!c;$('inconnu').hidden=!!c;for(const b of document.querySelectorAll('.ouvredossier'))b.hidden=!c;if(c){$('nom').value=$('pseudo').textContent=c.pseudo;$('etatcompte').textContent=c.jeton?'Votre compte, en ligne':c.uid?'Votre compte, déconnecté':'Votre compte, sur ce téléphone seulement';$('enligne').hidden=!!c.jeton;$('enligne').textContent=c.uid?'Me reconnecter':'Mettre mon compte en ligne'}
  $('comptes').hidden=!l.length;$('comptes').replaceChildren(...l.map(x=>{const b=document.createElement('button');b.textContent=x.pseudo;b.onclick=()=>{registre.ouvre(x.pseudo);majCompte()};return b}))};
$('autre').onclick=()=>{registre.ferme();$('nom').value='';majCompte();$('nom').focus()};
const montreDossier=()=>{const c=registre.actif();if(!c)return;$('dpseudo').textContent=c.pseudo;$('dcarriere').innerHTML=Carriere.page(registre.parties(),registre.carriere());$('dpage').innerHTML=Dossier.page(registre.parties(),$('dcontre').value);$('drenomme').hidden=!!salon||!!c.uid;$('dretire').hidden=!!salon||!c.jeton;$('dnom').value=c.pseudo;$('derreur').textContent=''};
for(const b of document.querySelectorAll('.ouvredossier'))b.onclick=()=>{montreDossier();$('ddossier').showModal();$('ddossier').scrollTop=0};
$('dcontre').onchange=montreDossier;$('dfermer').onclick=()=>$('ddossier').close();
/* La carrière : choisir son portrait, lire une décoration, la porter ou la ranger. Le choix part en ligne à la fermeture du dossier. */
let carriereChangee=false;
const gagnees=()=>Carriere.calcule(registre.parties(),registre.carriere().acquis);
const regleCarriere=x=>{registre.regleCarriere(x,true);carriereChangee=true;const t=!!document.querySelector('.tiroir[open]');montreDossier();const d=document.querySelector('.tiroir');if(d)d.open=t};
$('dcarriere').onclick=e=>{const p=e.target.closest('[data-portrait]'),d=e.target.closest('[data-deco]');if(p)regleCarriere({portrait:p.dataset.portrait});else if(d)montreDeco(d.dataset.deco)};
const montreDeco=id=>{$('decocorps').innerHTML=Carriere.detail(id,gagnees(),registre.carriere());if(!$('ddeco').open)$('ddeco').showModal()};
$('decocorps').onclick=e=>{const b=e.target.closest('[data-porter]');if(!b)return;regleCarriere({portes:Carriere.bascule(b.dataset.porter,gagnees(),registre.carriere().portes)});$('ddeco').close()};
$('decofermer').onclick=()=>$('ddeco').close();
/* Dans le salon : chacun envoie son portrait à l'hôte, qui le montre à tous. On ne renvoie que ce qui a changé. */
let envoiPortrait=0,galerieVue='';
const montrePortraits=()=>{if(!salon||salon.lance||!salon.gens)return;const c=registre.actif(),x=c?Carriere.carte(registre.parties(),registre.carriere()):null;
  if(JSON.stringify(x)!==JSON.stringify(salon.carte)&&Date.now()-envoiPortrait>1500){envoiPortrait=Date.now();Reseau.envoie({t:'portrait',x})}
  const v=JSON.stringify([salon.gens,!!salon.ia]);if(v===galerieVue)return;galerieVue=v;$('galerie').hidden=!salon.gens.length;$('galerie').innerHTML=Carriere.galerie(salon.gens,NOMS,Fin.texte)};
$('galerie').onclick=e=>{const b=e.target.closest('[data-qui]');if(!b)return;if(b.dataset.qui==='moi'){montreDossier();$('ddossier').showModal();$('ddossier').scrollTop=0;return}
  const x=salon.gens[+b.dataset.qui];if(!x||!x.carte)return;$('ptitre').textContent=x.nom;$('ppostes').textContent=`Équipe ${x.eq+1}. ${x.roles.map(r=>NOMS[r]).join(', ')}.`;$('pcorps').innerHTML=Carriere.dessine(x.carte,true,'Portrait officiel');$('dportrait').showModal();$('dportrait').scrollTop=0};
$('pcorps').onclick=e=>{const b=e.target.closest('[data-deco]');if(b){$('decocorps').innerHTML=Carriere.citation(b.dataset.deco,+b.dataset.n);$('ddeco').showModal()}};
$('pfermer').onclick=()=>$('dportrait').close();
$('ddossier').addEventListener('close',()=>{montrePortraits();if(carriereChangee){carriereChangee=false;synchroCarriere().catch(()=>{})}});
const synchroCarriere=async()=>{const c=registre.actif();if(!c||!c.jeton)return;if(registre.fusionneCarriere(c.id,await Nuage.lisCarriere(c)))await Nuage.ecrisCarriere(c,registre.carriere(c.id))};
/* Une partie vient d'être classée : ce qu'elle rapporte. Une médaille toute neuve va sur la veste s'il y reste une place. */
const decore=avant=>{const r=registre.carriere(),apres=gagnees(),l=Carriere.nouvelles(avant,apres),x={acquis:Carriere.aNoter(apres)};
  if(r.portes)for(const d of l)if(d.ou==='veste'&&!r.portes.includes(d.id)&&r.portes.length<Carriere.MAX)r.portes.push(d.id),x.portes=r.portes;
  registre.regleCarriere(x,!!x.portes);$('remise').innerHTML=Carriere.annonce(l,apres,Pupitres.tampon)};
$('drenomme').onsubmit=e=>{e.preventDefault();const r=registre.renomme($('dnom').value);if(!r){montreDossier();majCompte()}$('derreur').textContent=r||'Pseudo enregistré.'};
/* Copie en ligne. Un échec passe inaperçu : la partie reste sur le téléphone et repart à la prochaine ouverture du jeu. Rend vrai quand tout est à jour. */
const synchro=async()=>{const c=registre.actif();if(!c||!c.jeton)return false;
  try{const manque=registre.fusionne(c.id,await Nuage.lis(c));if(manque.length)await Nuage.ecris(c,manque);await synchroCarriere();if($('ddossier').open)montreDossier();return true}
  catch(e){if(Nuage.perime(e)){registre.perime(c.id);majCompte()}return false}};
for(const b of document.querySelectorAll('.ouvreligne'))b.onclick=()=>{$('lnom').value=$('nom').value;$('lmdp').value=$('lerreur').textContent='';$('dligne').showModal()};
$('lnon').onclick=()=>$('dligne').close();
const passe=async nouveau=>{const n=registre.propre($('lnom').value),mdp=$('lmdp').value,b=['lconnecte','lcree'].map($);if(!n||mdp.length<6){$('lerreur').textContent=n?'Il faut au moins 6 caractères.':'Donnez votre pseudo.';return}
  for(const x of b)x.disabled=true;$('lerreur').textContent='Connexion…';
  try{const r=await(nouveau?Nuage.cree:Nuage.connecte)(n,mdp);registre.relie(n,r,nouveau);$('lmdp').value='';majCompte();$('dligne').close();$('erreur').textContent=await synchro()?'Votre dossier est à jour en ligne.':'Connecté. Votre dossier sera copié en ligne à la prochaine ouverture du jeu.'}
  catch(e){$('lerreur').textContent=Nuage.explique(e)}
  for(const x of b)x.disabled=false};
$('lform').onsubmit=e=>{e.preventDefault();passe(false)};$('lcree').onclick=()=>passe(true);
$('dretire').onclick=()=>demande('Retirer ce compte de ce téléphone ? Votre dossier reste en ligne : il reviendra avec votre mot de passe.',async()=>{const c=registre.actif();$('dretire').disabled=true;const a=await synchro();$('dretire').disabled=false;
  if(!a){$('dretire').textContent='Pas de réseau : votre dossier n\'est pas encore copié. Réessayer';return}
  registre.retire(c.id);$('dretire').textContent='Retirer ce compte de ce téléphone';$('nom').value='';$('ddossier').close();majCompte()});
const entre=async f=>{const c=registre.ouvre($('nom').value),nom=c&&c.pseudo;if(!nom){$('erreur').textContent='Choisissez un pseudo d\'abord.';$('nom').focus();return}majCompte();if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
  Son.ouvre();Son.session('playback');eveille();for(const b of['rejoindre','creer','seul','reprendre'])$(b).disabled=true;$('erreur').textContent='Connexion…';
  try{await f(nom);$('erreur').textContent='';encours(Reseau.hote?'hote':'client')}catch(e){Reseau.quitte();$('erreur').textContent=ERR[e.type]||'La connexion a échoué. Vérifiez votre réseau et réessayez.'}
  for(const b of['rejoindre','creer','seul','reprendre'])$(b).disabled=false};
$('rejoindre').onclick=()=>{const c=$('code').value.trim();if(c.length!==4){$('erreur').textContent='Le code a 4 caractères.';$('code').focus();return}entre(n=>Reseau.rejoint(n,c))};
$('creer').onclick=()=>entre(n=>{Reseau.oublie();return Reseau.cree(n,false)});
$('seul').onclick=()=>entre(n=>{Reseau.oublie();return Reseau.cree(n,false,true)});
{const c=Reseau.lis('gf-client'),h=Reseau.lis('gf-hote');if(c)$('nom').value=c.nom||'';
 if(h){const moi=(h.joueurs||[]).find(j=>j.cle===Reseau.lis('gf-cle'));if(moi)$('nom').value=moi.nom||$('nom').value;if(Date.now()-h.quand<8*36e5){$('reprendre').hidden=false;$('reprendre').textContent=`Reprendre ma partie ${h.code}`;$('reprendre').onclick=()=>entre(n=>Reseau.cree(n,true))}}
 const l=location.hash.slice(1).toUpperCase();if(/^[A-Z0-9]{4}$/.test(l))$('code').value=l;else if(c&&!h)$('code').value=c.code||''}
majCompte();synchro();

/* ---------- salon ---------- */
const lien=()=>location.href.split('#')[0]+'#'+Reseau.code;
$('partage').onclick=async()=>{const u=lien();try{if(navigator.share)await navigator.share({title:'Grand-Fond',text:'Rejoins la partie '+Reseau.code,url:u});else{await navigator.clipboard.writeText(u);$('partage').textContent='Lien copié'}}catch(e){if(e.name!=='AbortError')$('partage').textContent=u}};
$('sieges').innerHTML=[0,1].map(e=>`<div class="eq"><h2>Équipe ${e+1}</h2><label class="sans-auto">Carte du capitaine<select data-num="${e}"><option value="">Sur papier</option><option value="1">À l'écran</option></select></label>${Reseau.ROLES.map(r=>`<button data-e="${e}" data-r="${r}">${NOMS[r]}<small></small></button>`).join('')}</div>`).join('');
/* Le son d'un poste ne part que sur le téléphone de qui vient de le toucher, une fois le poste obtenu. */
let touche='';
$('sieges').onclick=e=>{const b=e.target.closest('button');if(!b)return;touche=b.dataset.e+b.dataset.r;Reseau.envoie({t:'siege',eq:+b.dataset.e,role:b.dataset.r})};
$('sieges').onchange=e=>Reseau.envoie({t:'num',on:!!e.target.value});
for(const c of document.querySelectorAll('.enceinte'))c.onchange=()=>{cEnceinte=c.checked;regleSon();for(const d of document.querySelectorAll('.enceinte'))d.checked=enceinte();if(c.checked)Son.enSalle('pret')};
let casque=!!Reseau.lis('gf-casque');
const regleCasque=()=>{for(const d of document.querySelectorAll('.casque'))d.checked=casque;$('lbrute').hidden=!casque;Son.avecCasque(casque)};
for(const c of document.querySelectorAll('.casque'))c.onchange=()=>{casque=c.checked;try{localStorage.setItem('gf-casque',JSON.stringify(casque))}catch(e){}regleCasque();maj()};
regleCasque();
Son.surParole=on=>{if(salon&&tient('oreille'))Reseau.envoie({t:'hp',on})};
let retenu=false;Reseau.ecoute('retiens',m=>{if(retenu!==m.on){retenu=m.on;majMicro()}});
const basculeMicro=async()=>{if(Reseau.micro){Reseau.fermeMicro();return}Son.session('play-and-record');try{await Reseau.ouvreMicro();microMsg='Micro ouvert. Votre voix partira en direct chez l\'ennemi.'}catch(e){Son.session('playback');microMsg=e.name==='NotFoundError'?'Aucun micro trouvé.':'Micro refusé. Autorisez-le dans les réglages du navigateur. Sans lui, l\'ennemi n\'entend pas vos caps.'}majMicro()};
const majMicro=()=>{const m=Reseau.micro;regleMusique();$('micro').textContent=m?'Micro ouvert, toucher pour couper':'Autoriser le micro';$('micro').className=m?'':'fort';$('amicro').textContent=microMsg||'Votre voix part en direct dans le casque de l\'oreille d\'or adverse.';
  $('microjeu').textContent=!m?'Micro coupé, toucher pour l\'ouvrir':coupure?'L\'ennemi ne vous entend pas. Rouvrir le micro':retenu?'L\'ennemi parle : votre micro attend':Reseau.voixOk()?'L\'ennemi vous entend. Couper un instant':'Micro ouvert, liaison vocale en cours…';$('microjeu').className=m&&!coupure?'':'fort'};
/* Coupure passagère, sans fermer le micro : pendant un silence, ou pour parler à son équipe seulement.
   Seul le capitaine le rouvre : une réouverture automatique pourrait trahir sa direction. */
const coupeMicro=()=>{coupure=1;Reseau.muet(true);majMicro();maj()};
const rouvre=()=>{coupure=0;Reseau.muet(false);majMicro();maj()};
$('micro').onclick=basculeMicro;$('microjeu').onclick=()=>Reseau.micro?(coupure?rouvre():coupeMicro()):basculeMicro();setInterval(()=>{if(tient('capitaine'))majMicro()},2000);
Reseau.ecoute('microferme',()=>{microMsg='';coupure=0;Son.session('playback');majMicro()});
$('ext').onchange=()=>Reseau.ext($('ext').checked);
$('six').onchange=()=>Reseau.six($('six').checked);
for(const i of['gfreq','gexige','gbande'])$(i).onchange=()=>Reseau.surface(+$('gfreq').value,$('gexige').value,+$('gbande').value);
const montreBande=()=>{$('vbande').innerHTML=Pupitres.apercu(+$('gbande').value)};$('gbande').oninput=montreBande;
/* L'automate : grade, rythme et carte. */
$('ianiveau').innerHTML=Object.entries(IA.NIVEAUX).map(([k,n])=>`<option value="${k}">${n.nom}</option>`).join('');$('iamer').innerHTML=IA.MERS.map((m,i)=>`<option value="${i}">${m.nom}</option>`).join('');
for(const i of['avecia','ianiveau','iarythme','iamer'])$(i).onchange=()=>Reseau.automate($('avecia').checked?{niveau:$('ianiveau').value,rythme:+$('iarythme').value,mer:+$('iamer').value}:null);
$('lancer').onclick=()=>Reseau.lance();
/* Carte commune quand au moins une équipe la veut à l'écran. Face à une équipe sur papier, c'est celle de la boîte : l'hôte recopie ses îles au doigt. */
$('lamer').innerHTML=$('iamer').innerHTML+'<option value="boite">Celle de votre boîte, à recopier</option>';
$('lamer').onchange=()=>Reseau.carte($('lamer').value==='boite'?'boite':+$('lamer').value);
$('mercarte').onclick=e=>{const m=salon&&salon.mer;if(!m||m.i!=='boite'||!salon.hote)return;const b=$('mercarte').firstChild.getBoundingClientRect(),x=Math.floor(((e.clientX-b.left)/b.width*512-28)/C),y=Math.floor(((e.clientY-b.top)/b.height*508-24)/C);if(x>=0&&y>=0&&x<NB&&y<NB)Reseau.ile(x,y)};
$('mervide').onclick=()=>demande('Effacer toutes les îles recopiées ?',()=>Reseau.ile());
const majMer=m=>{const c=m.mer;$('pmer').hidden=!c;for(const l of $('sieges').querySelectorAll('select')){const e=+l.dataset.num;l.value=m.num&&m.num[e]?'1':'';l.disabled=m.eq!==e||!m.roles.length}if(!c)return;
  if(!$('mercarte').firstChild)$('mercarte').innerHTML=svg('Carte marine commune','gm');$('mercarte').querySelector('.iles').innerHTML=iles(c.iles);$('lmer').hidden=!m.hote||c.mixte;$('lamer').value=c.i;$('mervide').hidden=c.i!=='boite'||!m.hote||c.vide;
  const papier=!m.num.some(Boolean);$('amer').textContent=(papier?'Les équipements spéciaux ont besoin de connaître les îles de votre carte. ':c.mixte?`L'équipe ${m.num[0]?2:1} joue sur papier : tout le monde prend donc la même carte de la boîte. `:c.i==='boite'?'':`${c.nom}. `)+(c.i!=='boite'?'Les deux équipes la verront à l\'écran.':m.hote?'Touchez chaque case d\'île pour la recopier ici. C\'est à faire une seule fois : ce téléphone la garde.':c.vide?'La personne qui a créé la partie recopie les îles.':'Vérifiez que les îles sont bien celles de votre carte.')};
/* Les anciens liens personnels (#p=…) ouvrent le jeu normalement : la carte du mécano est la même pour tout le monde. */
if(/^#p=/.test(location.hash))history.replaceState(null,'',location.pathname+location.search);
Reseau.ecoute('salon',m=>{const avant=salon;salon=m;
  if(m.lance)Son.coupePoste();else if(touche&&avant){const e=+touche[0],r=touche.slice(1),a=s=>!!(s.sieges[e][r]&&s.sieges[e][r].moi);if(a(m)!==a(avant)){touche='';if(a(m))Son.prisePoste(r);else Son.coupePoste()}}
  $('lecode').textContent=$('mcode').textContent=m.code;
  for(const b of $('sieges').querySelectorAll('button')){const o=m.sieges[+b.dataset.e][b.dataset.r];b.setAttribute('aria-pressed',!!(o&&o.moi));b.disabled=!!(o&&!o.moi&&o.la);b.querySelector('small').textContent=o?(o.moi?'Vous':o.nom)+(o.la?'':', déconnecté')+(b.dataset.r==='capitaine'&&o.micro?', micro prêt':''):'Libre'}
  document.body.classList.toggle('auto',!!m.ia);$('avecia').checked=!!m.ia;$('pia').hidden=!m.ia;if(m.ia){$('ianiveau').value=m.ia.niveau;$('iarythme').value=m.ia.rythme;$('iamer').value=m.ia.mer;$('iacarte').innerHTML=svg('Carte marine','gx',IA.MERS[m.ia.mer].iles)}
  $('aidesalon').textContent=m.ia?'L\'automate tient l\'équipe 2. Prenez vos postes dans l\'équipe 1 : ceux qui restent libres reviennent au téléphone qui a créé la partie.':'Touchez un poste pour le prendre. À moins de huit, prenez-en plusieurs dans la même équipe.';
  $('attentehote').textContent=m.ia?'La personne qui a créé la partie lance la plongée.':'La personne qui a créé la partie lance la plongée quand tous les postes sont pris.';
  $('pmicro').hidden=!!m.ia||!m.roles.includes('capitaine');$('pcasque').hidden=!!m.ia||!m.roles.includes('oreille');$('phote').hidden=!m.hote;$('attentehote').hidden=m.hote;$('mfinir').hidden=!m.hote;
  if((m.ia||!m.roles.includes('capitaine'))&&Reseau.micro)Reseau.fermeMicro();
  majMer(m);$('ext').checked=!!m.ext;$('aext').hidden=!m.ext;$('aext').textContent=`Extension : ${m.ia?'votre capitaine et l\'automate en choisissent':'chaque capitaine en choisit'} un en secret avant la plongée. ${m.ia?'Cette jauge s\'ajoute aux cinq autres.':'Il remplace le scénario.'}`;document.body.classList.toggle('ext',!!m.ext);$('lsix').hidden=!!m.ext;$('six').checked=m.six;$('gfreq').value=m.appel;$('gexige').value=m.oreille;$('gbande').value=m.bande;montreBande();
  const vides=[0,1].flatMap(e=>Reseau.ROLES.filter(r=>!m.sieges[e][r]).map(r=>`${NOMS[r].toLowerCase()} ${e+1}`));$('lancer').disabled=!m.ia&&!!vides.length||!!m.mer&&!!m.mer.vide;const muets=(m.ia?[]:[0,1]).filter(e=>m.sieges[e].capitaine&&!m.sieges[e].capitaine.micro);
  $('manque').textContent=[vides.length?m.ia?`Vous tiendrez aussi : ${vides.map(v=>v.slice(0,-2)).join(', ')}.`:'Postes libres : '+vides.join(', ')+'.':'',m.mer&&m.mer.vide?'Recopiez d\'abord les îles de la carte.':'',muets.length?`Micro à autoriser par le capitaine ${muets.map(e=>e+1).join(' et le capitaine ')} : sinon, l'ennemi n'entend pas ses caps.`:''].filter(Boolean).join(' ');
  for(const d of document.querySelectorAll('.enceinte'))d.checked=enceinte();
  regleMusique();if(!m.lance){V=null;clearTimeout(tFin);Son.coupeLongs();Appel.montre(null);vise=null;ecran('salon')}
  else if(!avant||!avant.lance||avant.roles.join()!==m.roles.join()){if(!avant||!avant.lance){journal=[];tracer=[];prets.clear();minesCap.clear();minesOre.clear();kaosOre.clear();marqueCap=marqueOre=false;gomme=false;depart=choixEqp=null;onglet=etape='';for(const d of['ddeco','dportrait','ddossier'])$(d).close()}if(!m.roles.length)ecran('salon');else{construit();ecran('jeu');montreMsg()}}
  montrePortraits();regleSon();majMicro()});
Reseau.ecoute('etat',e=>{coupe=e==='coupe';montreMsg()});
Reseau.ecoute('ailleurs',()=>{encours('');salon=V=null;Son.coupeLongs();regleMusique();ecran('accueil');$('erreur').textContent='Cette partie continue dans une autre page ouverte sur ce téléphone.'});
Reseau.ecoute('non',m=>dis(m.m));
Reseau.ecoute('vue',m=>{const avant=V&&V.phase;V=m.v;if(!V.gel)Son.baissePings();suitCap();if(vise&&!permis(vise))vise=null;maj();
  if(V.phase!=='fin')clearTimeout(tFin);else if(avant!=='fin'){const eues=registre.actif()?gagnees():{},r=registre.classe(Registre.fiche(V,salon));$('remise').innerHTML='';if(r==='classee')decore(eues);$('classee').textContent=r==='refus'?'Ce navigateur refuse de garder la partie dans votre dossier.':r?'Partie classée dans votre dossier.':'';if(r==='classee')synchro();clearTimeout(tFin);if(avant)tFin=setTimeout(rapport,2600);else rapport()}});
Reseau.ecoute('fx',m=>{for(const f of m.fx){
  if(f.a==='texte')dis(f.texte,f.r);
  else if(f.a==='marque')poseRepere(f);
  else if(f.a==='salle'){if(f.r||enceinte())Son.enSalle(f.son,f.ret);if(f.son==='silence'&&Reseau.micro)coupeMicro()}
  else{Son.enOreille(f.son,f.ret);if(f.voix)Son.secours(f.voix,f.ret)}}});
Reseau.ecoute('voix',s=>{Son.flux(s);liaison='connected';regleMusique();maj()});
Reseau.ecoute('liaison',e=>{liaison=e;if(e==='closed')Son.coupeFlux();regleMusique();maj()});
/* ---------- musique d'attente : à l'accueil et dans le salon, jamais en partie ----------
   Elle ne part qu'au premier toucher : avant, les navigateurs l'interdisent. Elle se tait sur le téléphone dont le micro est ouvert, car l'ennemi l'entendrait. */
let sansMusique=!!Reseau.lis('gf-sans-musique');
const regleMusique=()=>{const ici=!salon||!salon.lance;Son.musique(!ici||sansMusique||Reseau.micro||document.hidden?0:liaison==='connected'?.35:1,document.hidden?.1:3,!ici);
  for(const b of document.querySelectorAll('.musique'))b.textContent=sansMusique?'Remettre la musique':'Couper la musique'};
for(const b of document.querySelectorAll('.musique'))b.onclick=()=>{sansMusique=!sansMusique;try{localStorage.setItem('gf-sans-musique',JSON.stringify(sansMusique))}catch(e){}regleMusique()};
for(const x of['click','keydown'])addEventListener(x,()=>{if(salon&&salon.lance)return;if(!sansMusique&&!Son.contexte)Son.ouvre('ambient');regleMusique()});
document.addEventListener('visibilitychange',regleMusique);regleMusique();
let telephone=false; // pendant l'appel, le ronflement de la salle se tait
const regleSon=()=>Son.ambiance(!!(salon&&salon.lance&&enceinte()&&!telephone),!!(salon&&salon.lance&&tient('oreille')));

/* ---------- fin de partie : l'explosion d'abord, puis le rapport ---------- */
let tFin=0;
const rapport=()=>{if(!V||V.phase!=='fin'||!salon||!salon.lance)return;clearTimeout(tFin);for(const d of document.querySelectorAll('dialog[open]'))d.close();
  const rem=$('remise');$('fin').prepend(rem); // elle se glisse entre le verdict et le rapport
  $('rapport').innerHTML=Fin.rapport(V,V.gagnant===-1?'egalite':V.gagnant===salon.eq?'victoire':'defaite',[salon.eq,1-salon.eq].map(e=>Reseau.ROLES.map(r=>[NOMS[r],salon.sieges[e][r]?salon.sieges[e][r].nom:''])),V.fond?cartesFin():'');
  $('rapport').querySelector('.verdict').after(rem);
  $('rejouer').hidden=!salon.hote;$('attendhote').hidden=salon.hote;ecran('fin');scrollTo(0,0)};
$('voirfin').onclick=rapport;$('revoir').onclick=()=>{ecran('jeu');maj();scrollTo(0,0)};
$('rejouer').onclick=()=>demande('Revenir au salon pour une nouvelle partie ? Le rapport se ferme sur tous les téléphones.',()=>Reseau.finit());

/* ---------- dessin commun ---------- */
const C=32,L=NB*C,px=p=>`${p[0]*C+16} ${p[1]*C+16}`,ligne=l=>l.length?'M'+l.map(px).join('L'):'';
const feuille=(()=>{let s='';for(let i=0;i<=NB;i++)s+=`<path d="M${i*C} 0V${L}M0 ${i*C}H${L}" stroke="#5b8794" stroke-opacity="${i%5?.35:1}" stroke-width="${i%5?1:2}"/>`;
  for(let i=0;i<9;i++)s+=`<text x="${(i%3)*160+80}" y="${Math.floor(i/3)*160+106}" text-anchor="middle" font-size="74" font-weight="800" fill="#2f5f6d" fill-opacity=".16">${i+1}</text>`;
  for(let i=0;i<NB;i++)s+=`<text x="${i*C+16}" y="-6" text-anchor="middle" font-size="17" fill="#26070a">${LET[i]}</text><text x="-5" y="${i*C+22}" text-anchor="end" font-size="17" fill="#26070a">${i+1}</text>`;return s})();
/* Îles d'un seul tenant : le contour d'abord, puis le sable par-dessus. */
const iles=l=>{const t=l.flatMap((r,y)=>[...r].map((c,x)=>c==='#'?[x,y]:null)).filter(Boolean),d=t.map(([x,y])=>{const a=(X,Y)=>l[Y]&&l[Y][X]==='#';return`<rect x="${x*C+4}" y="${y*C+4}" width="24" height="24" rx="7"/>`+(a(x+1,y)?`<rect x="${x*C+16}" y="${y*C+4}" width="32" height="24"/>`:'')+(a(x,y+1)?`<rect x="${x*C+4}" y="${y*C+16}" width="24" height="32"/>`:'')}).join('');
  return`<g fill="#1c2426" stroke="#1c2426" stroke-width="5" stroke-linejoin="round">${d}</g><g fill="#b98d3a">${d}</g>`};
const svg=(l,g,m)=>`<svg viewBox="-28 -24 512 508" role="group" aria-label="${l}">${feuille}<g class="iles">${m?iles(m):''}</g><g class="route"></g><g id="${g}"></g></svg>`;
$('carte').innerHTML=svg('Choisir une case','gc');
$('gc').innerHTML=Array.from({length:NB*NB},(_,i)=>[i%NB,Math.floor(i/NB)]).map(p=>`<rect x="${p[0]*C+1.5}" y="${p[1]*C+1.5}" width="29" height="29" rx="4" fill="#ffd23f" fill-opacity=".16" stroke="#26070a" stroke-opacity=".25" tabindex="0" role="button" aria-label="${M.nom(p)}" data-v="${p}"/>`).join('');
$('calque').innerHTML=svg('Tracé de l\'ennemi','go');
$('sys').innerHTML=Object.entries(SYS).map(([k,s])=>`<button data-k="${k}">${Pupitres.ico(k)}<span>${s.nom}</span></button>`).join('')+'<button id="saute"><span>Faire sauter une mine<small></small></span></button><button id="surf"><span>Faire surface</span></button>';
function construit(){
  const roles=salon?salon.roles.slice().sort((a,b)=>Reseau.ROLES.indexOf(a)-Reseau.ROLES.indexOf(b)):[];if(!roles.includes(onglet))onglet=roles[0]||'';
  $('onglets').innerHTML=roles.map(r=>`<button role="tab" data-r="${r}">${r==='oreille'?'Oreille':NOMS[r]}</button>`).join('');
  $('jauges').innerHTML=$('pmec').innerHTML='';schema='';for(const r of['second','mecano'])$('n-'+r).textContent=Pupitres.NOTES[r][Math.floor(Math.random()*Pupitres.NOTES[r].length)]}
let schema='';
$('onglets').onclick=e=>{const r=e.target.dataset.r;if(r){onglet=r;maj();montreMsg();scrollTo(0,0)}};
/* Contre l'automate, un joueur qui tient plusieurs postes passe tout seul au poste suivant : cap, jauge, symbole, cap. */
function suitCap(){if(!auto()||V.phase!=='jeu'){etape='';return}const e=V.reste.s?'second':V.reste.m||V.du||V.secu?'mecano':'capitaine',a=etape;etape=e;if((!a||a!==e&&onglet===a)&&tient(e)&&onglet!==e){onglet=e;montreMsg();scrollTo(0,0)}}
let merVue='';
const poseIles=()=>{document.body.classList.toggle('num',!!V.mer);const c=V.mer?V.mer.iles.join():'';if(merVue===c)return;merVue=c;for(const i of['carte','calque'])$(i).querySelector('.iles').innerHTML=V.mer?iles(V.mer.iles):''};
/* ---------- mise à jour ---------- */
const pose=(id,t,on)=>{$(id).textContent=t;$(id).classList.toggle('on',!!on)};
function maj(){
  if(!V||!salon||!salon.lance)return;
  const arret=V.gel?(V.gel.moi?'STOP. Au capitaine de répondre.':auto()?'STOP. Tout s\'arrête un instant.':'STOP. On attend la réponse d\'un capitaine.'):'',fin=V.phase==='fin';$('voirfin').hidden=!fin;
  $('coques').innerHTML=`<span aria-label="Votre coque : ${V.coque} sur 4">Nous ${Pupitres.coque(V.coque)}</span><span aria-label="Coque ennemie : ${V.ennemi} sur 4">Eux ${Pupitres.coque(V.ennemi)}</span>`;
  poseIles();const seul=auto()&&V.phase==='jeu'&&!V.gel;
  const agir={capitaine:(V.phase==='depart'&&!V.pret)||(V.gel&&V.gel.moi)||(seul&&!V.ordre&&!V.secu&&!V.du&&!V.tourIA),second:seul&&V.reste.s,mecano:!!V.secu||(seul&&(V.reste.m||!!V.du)),oreille:false};
  for(const b of $('onglets').children){b.setAttribute('aria-selected',b.dataset.r===onglet);b.classList.toggle('appel',agir[b.dataset.r]&&b.dataset.r!==onglet)}
  for(const r of Reseau.ROLES)$('p-'+r).hidden=r!==onglet;
  const ligne=!fin&&V.appel||null;Appel.montre(ligne,tient('mecano'),!!V.gel,V.exige);$('appel').hidden=!ligne||onglet==='oreille';if(telephone!==!!ligne){telephone=!!ligne;if(telephone)Son.coupeLongs();regleSon()}
  const verdict=fin?(V.gagnant===-1?'Les deux sous-marins coulent ensemble. Le Service classe l\'affaire.':V.gagnant===salon.eq?'Victoire ! L\'ennemi est au fond. Officiellement, vous n\'y étiez pas.':'Défaite. Votre sous-marin est perdu. Le Service nie vous connaître.'):'';
  if(tient('capitaine'))majCap(arret,verdict);if(tient('second'))majSec(arret,verdict);if(tient('mecano'))majMec(arret,verdict);if(tient('oreille'))majOre(arret,verdict);
  if(V.gel&&V.gel.moi&&tient('capitaine')){if(!$('drep').open||$('drep').dataset.t!==V.gel.t)prepareReponse()}else if($('drep').open)$('drep').close();
  for(const b of document.querySelectorAll('.gomme')){b.setAttribute('aria-pressed',gomme);b.disabled=V.phase!=='jeu'||!!V.gel||!!V.secu}}
/* L'équipement spécial peut-il servir maintenant ? Minos attend une attaque, Ulysse un dégât, et Trident une jauge encore jamais piratée. */
const equipUtile=()=>V.eqp!=='minos'&&!(V.eqp==='ulysse'&&V.coque>=4)&&!(V.eqp==='trident'&&V.pirate.length>=M.EQUIP.trident.choix.length);
const permis=k=>k==='depart'?V.phase==='depart'&&!V.pret:k==='saute'?V.calme&&V.mines>0:!!V.calme&&!V.bloque&&!(V.hs&&V.hs.includes(k))&&(!V.ext||k!=='scenario'||equipUtile())&&(!V.mer||!V.ordre&&(!V.cibles[k]||V.cibles[k].length>0));
const jeuVisees={depart:'Touchez votre case de départ, puis le bouton.',torpille:'Touchez la cible, à 4 cases au plus de vous.',mine:'Touchez la case voisine où larguer la mine.',silence:'Touchez votre case d\'arrivée, ou la vôtre pour ne pas bouger.',saute:'Touchez la mine à faire sauter.'};
const viseesEquip={kraken:'Touchez n\'importe quelle case de la carte.',asgard:'Touchez la cible, tout droit, à 6 cases au plus et sans île entre vous.',kaos:'Touchez la case voisine où larguer la mine Kaos.'},ditVisee=()=>vise==='scenario'?viseesEquip[V.eqp]:jeuVisees[vise];
/* Le bouton du scénario prend le nom et le dessin de l'équipement choisi. */
const majEquip=()=>{const b=$('sys').querySelector('[data-k=scenario]'),k=V.ext&&V.eqp||'scenario',d=V.phase==='depart';if(b.dataset.i!==k){b.dataset.i=k;b.innerHTML=`${Pupitres.ico(k)}<span>${k==='scenario'?SYS.scenario.nom:M.EQUIP[k].nom}<small></small></span>`}
  b.querySelector('small').textContent=k==='minos'?'Proposé à chaque attaque':k==='ulysse'&&V.coque>=4?'La coque est intacte':'';for(const c of $('sys').querySelectorAll('[data-k]'))c.classList.toggle('perdu',!!V.hs&&V.hs.includes(c.dataset.k));
  const ici=!!V.ext&&(d?!V.pret:!!V.secu&&V.phase==='jeu'&&!V.gel),n=d?choixEqp:V.eqp;$('equip').hidden=!ici;$('equip').className=d&&!choixEqp?'fort':'';$('equip').textContent=n?`Équipement spécial : ${M.EQUIP[n].court}. Changer`:'Choisir votre équipement spécial';if(!ici&&$('dequip').open)$('dequip').close()};
function majCap(arret,verdict){
  const dep=V.phase==='depart';majEquip();if(V.mer){majCapAuto(arret,verdict,dep);return}
  $('minecap').hidden=$('caps').hidden=$('capfaux').hidden=true;{const l=(V.mouille||[]).concat(V.kaos||[]).map(String),pose=vise==='mine'||vise==='scenario'&&V.eqp==='kaos';for(const r of $('gc').children)r.style.display=vise==='saute'?l.includes(r.dataset.v)?'':'none':pose&&l.includes(r.dataset.v)?'none':'';$('carte').querySelector('.route').innerHTML=croixDe(V,'#1d5c80')}$('pret').disabled=!!V.ext&&!choixEqp;
  pose('ocap',verdict||(dep?(V.pret?'On attend l\'autre équipe.':'Marquez votre départ sur la carte de la boîte, puis touchez le bouton.'):arret||(vise?ditVisee():V.appel?'En surface. Le Général est en ligne : tout l\'équipage chante.':V.secu?`En surface. Encore ${V.secu} section${V.secu>1?'s':''} à sécuriser.`:coupure&&Reseau.micro?'Micro coupé : rouvrez-le avant le prochain cap.':V.bloque?`Système lancé. ${V.bloque>1?'Le silence se joue, puis donnez un cap':'Attendez un cap et les deux OK'} avant le prochain.`:'Annoncez vos caps à voix haute.')),!verdict&&(dep?!V.pret:!!vise));
  $('pret').hidden=!dep||V.pret;$('sys').hidden=dep||!!V.appel;$('carte').hidden=$('laisse').hidden=!vise;
  for(const b of $('sys').querySelectorAll('[data-k]')){const k=b.dataset.k;b.disabled=!permis(k);b.setAttribute('aria-pressed',vise===k)}
  $('saute').disabled=!permis('saute');$('saute').setAttribute('aria-pressed',vise==='saute');$('saute').querySelector('small').textContent=V.mines?`${V.mines} à l'eau`:'Aucune à l\'eau';
  $('surf').disabled=dep||!!V.gel||!!V.secu||!!verdict}
/* ---------- capitaine contre l'automate : la carte est à l'écran, les caps aussi ---------- */
const rond=(p,r,x)=>`<circle cx="${p[0]*C+16}" cy="${p[1]*C+16}" r="${r}" ${x}/>`;
const croix=(p,c)=>`<g transform="translate(${p[0]*C+16} ${p[1]*C+16})" stroke="${c}" stroke-width="4" stroke-linecap="round"><path d="M-10 0H10M0 -10V10M-7 -7L7 7M7 -7L-7 7"/><circle r="6" fill="${c}"/></g>`;
/* Mine Kaos : un K, et sa ligne et sa colonne en pointillé court. */
const croixK=(p,c)=>`<g transform="translate(${p[0]*C+16} ${p[1]*C+16})"><path d="M0 -15L5 -9H-5ZM0 15L5 9H-5ZM-15 0L-9 5V-5ZM15 0L9 5V-5Z" fill="${c}"/><circle r="9" fill="${c}"/><path d="M-3 -5V5M4 -5L-2 0L4 5" stroke="#fbf5e4" stroke-width="2.500" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`;
const croixDe=(o,c)=>(o.mouille||[]).map(p=>croix(p,c)).join('')+(o.kaos||[]).map(p=>croixK(p,c)).join('');
const trace=(o,c,x='')=>o.route&&o.route.length?`<path d="${ligne(o.route)}" fill="none" stroke="${c}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" ${x}/>${o.route.map(p=>rond(p,4.5,`fill="${c}"`)).join('')}${rond(o.pos,10,`fill="${c}" stroke="#fbf5e4" stroke-width="3"`)}`:'';
/* Fin de partie : tout le chemin des deux sous-marins, surfaces comprises. Les silences sont en pointillé. L'ennemi est décalé d'un rien, pour les cases communes. */
const chemin=(o,c,nom,dx)=>{let s='';for(let i=1;i<o.trace.length;i++)s+=`<path d="M${px(o.trace[i-1])}L${px(o.trace[i])}" ${o.muets.includes(i)?'stroke-dasharray="1 8"':''}/>`;
  return`<g class="r-${nom}" transform="translate(${dx} ${dx})"><g fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round">${s}</g>${croixDe(o,c)}${o.trace.length?rond(o.trace[0],8,`fill="#fff" stroke="${c}" stroke-width="4"`)+rond(o.pos,10,`fill="${c}" stroke="#fbf5e4" stroke-width="3"`):''}</g>`};
const trajets=()=>(V.eux?chemin(V.eux,'#b3111e','eux',3):'')+(V.nous?chemin(V.nous,'#26070a','nous',-3):'');
const cartesFin=()=>`<div class="routes"><h3>Les routes</h3><div class="carte">${svg('Routes des sous-marins','gf',V.fond.iles).replace('<g class="route"></g>',`<g class="route">${trajets()}</g>`)}</div><div class="cles">${[['nous','Nous'],['eux','Eux']].filter(([k])=>V[k]).map(([k,n])=>`<label class="sw"><input type="checkbox" data-route="${k}" checked><span class="trait ${k}"></span>${n}</label>`).join('')}</div><small>Rond blanc : départ. Rond plein : fin. Pointillé : silence. Croix : mine restante.${V.ext?' K : mine Kaos restante.':''}${V.nous&&V.eux?'':' L\'équipe sur papier n\'a pas de route ici.'}</small></div>`;
/* Mines marquées à la main, chacun sur sa carte : l'oreille d'or prévient le capitaine d'une mine ennemie, le capitaine lui indique les nôtres.
   L'appli ne les transmet pas : ça se dit de vive voix. Le cadre pointillé est la zone de l'explosion.
   Nos mines Kaos ont leur propre marque, un K. L'appli ne les efface que si l'équipe change d'équipement, comme à l'eau. */
const minesCap=new Set(),minesOre=new Set(),kaosOre=new Set();let marqueCap=false,marqueOre=false;
const dessineMines=(l,c)=>[...l].map(k=>{const p=k.split(',').map(Number),x=Math.max(0,p[0]-1),y=Math.max(0,p[1]-1),X=Math.min(NB,p[0]+2),Y=Math.min(NB,p[1]+2);return`<rect x="${x*C+2}" y="${y*C+2}" width="${(X-x)*C-4}" height="${(Y-y)*C-4}" rx="6" fill="${c}" fill-opacity=".08" stroke="${c}" stroke-width="2" stroke-dasharray="5 5"/>${croix(p,c)}`}).join('');
/* Nos mines Kaos : leur ligne et leur colonne jusqu'aux îles. Sur papier, la feuille ne les connaît pas : le K seul. */
const dessineKaos=(l,c)=>{const q=[...l].map(k=>k.split(',').map(Number));return(V.mer?q.map(p=>{const z=M.onde(V,p);return[0,1].map(a=>{const v=z.filter(s=>s[1-a]===p[1-a]).map(s=>s[a]),m=Math.min(...v),n=Math.max(...v)-m+1,x=a?p[0]:m,y=a?m:p[1];return`<rect x="${x*C+4}" y="${y*C+4}" width="${(a?1:n)*C-8}" height="${(a?n:1)*C-8}" rx="6" fill="${c}" fill-opacity=".08" stroke="${c}" stroke-width="2" stroke-dasharray="5 5"/>`}).join('')}).join(''):'')+q.map(p=>croixK(p,c)).join('')};
const bascule=(l,k)=>{if(!l.delete(k))l.add(k)};
function majCapAuto(arret,verdict,dep){
  if(dep&&!V.pret)vise='depart';else if(vise==='depart')vise=null;
  const surf=V.secu?(V.appel?'En surface. Le Général est en ligne : tout l\'équipage chante.':`En surface. Encore ${V.secu} section${V.secu>1?'s':''} à sécuriser.`):'';
  pose('ocap',verdict||(dep&&V.pret?(auto()?'On attend l\'automate.':'On attend l\'autre équipe.'):arret||(vise?ditVisee():surf||(V.ordre?(V.reste.s?'Le second coche une jauge.':'Le mécano barre un symbole.'):!V.calme?'Un instant.':V.tourIA?'À l\'automate de donner son cap. Oreille d\'or, écoutez.':V.bouche?'Route bloquée : faites surface, ou passez en silence si vous pouvez.':V.bloque?auto()?'Système lancé. Donnez un cap avant le prochain.':`Système lancé. ${V.bloque>1?'Le silence se joue, puis donnez un cap':'Attendez un cap et les deux OK'} avant le prochain.`:auto()?'Donnez votre cap.':coupure&&Reseau.micro?'Micro coupé : rouvrez-le avant le prochain cap.':'Dites votre cap à voix haute, puis touchez-le ici.'))),!verdict&&(!!vise||(!V.ordre&&V.calme&&!V.tourIA)));
  $('pret').hidden=!dep||V.pret;$('pret').disabled=!depart||!!V.ext&&!choixEqp;$('carte').hidden=false;$('laisse').hidden=!vise||vise==='depart';
  if(dep||verdict||vise)marqueCap=false;$('minecap').hidden=dep||!!verdict;$('minecap').textContent=marqueCap?'Terminé':'Marquer une mine ennemie';$('minecap').setAttribute('aria-pressed',marqueCap);$('gc').classList.toggle('marque',marqueCap);if(marqueCap)pose('ocap','Touchez une case pour poser ou retirer une mine ennemie.',true);
  const permisIci=new Set(vise?(V.cibles[vise]||[]).map(String):[]);for(const r of $('gc').children)r.style.display=permisIci.has(r.dataset.v)||marqueCap&&M.enMer(V,r.dataset.v.split(',').map(Number))?'':'none';
  $('carte').querySelector('.route').innerHTML=(V.fond?trajets():dessineMines(minesCap,'#b3281d')+croixDe(V,'#1d5c80')+trace(V,'#26070a'))+(dep&&depart?rond(depart,10,'fill="#26070a" stroke="#fbf5e4" stroke-width="3"'):'');
  $('caps').hidden=dep||!!verdict||!!V.secu||!!vise;$('capfaux').hidden=$('caps').hidden||!V.retour;for(const b of $('caps').children)b.disabled=!V.calme||!V.caps.includes(b.dataset.d);
  $('sys').hidden=dep||!!V.appel||!!verdict;
  for(const b of $('sys').querySelectorAll('[data-k]')){const k=b.dataset.k;b.disabled=!permis(k);b.setAttribute('aria-pressed',vise===k)}
  $('saute').disabled=!permis('saute');$('saute').setAttribute('aria-pressed',vise==='saute');$('saute').querySelector('small').textContent=V.mines?`${V.mines} à l'eau`:'Aucune à l\'eau';
  $('surf').disabled=!!V.gel||!!V.secu}
const nomDe=(k,eqp,ext)=>k==='scenario'&&ext?eqp?M.EQUIP[eqp].court:'Équipement':SYS[k].nom;
function majSec(arret,verdict){
  const jeu=V.phase==='jeu'&&!V.secu&&!V.gel;pose('osec',verdict||arret||(V.appel?'Le Général est en ligne : chantez aussi.':V.secu?'En surface : les jauges attendent la plongée.':jeu?(gomme?'Touchez la jauge à corriger.':auto()?(V.reste.s?`Cap ${VERS(V.ordre)} : cochez une jauge.`:'Attendez le prochain cap.'):'Un cap annoncé, une jauge.'):'On attend le départ.'),jeu&&(gomme||(auto()&&V.reste.s)));
  $('jauges').hidden=!!V.appel;const cle=JSON.stringify([V.tailles,V.eqp,V.ext]);if(!$('jauges').children.length||$('jauges').dataset.t!==cle){$('jauges').dataset.t=cle;
    $('jauges').innerHTML=['arme','detec','spec'].map(t=>`<div class="rang ${t}" data-y="${t}">${Object.keys(SYS).filter(k=>SYS[k].type===t).map(k=>`<button data-k="${k}">${Pupitres.cadran(k==='scenario'&&V.ext&&V.eqp||k,V.tailles[k])}<b>${nomDe(k,V.eqp,V.ext)}</b><small></small></button>`).join('')}<span class="badge">${Pupitres.picto(t)}</span></div>`).join('')}
  for(const b of $('jauges').querySelectorAll('button')){const k=b.dataset.k,n=V.jauge[k],max=V.tailles[k],pl=n>=max,sec=SYS[k].qui==='second',lance=pl&&sec&&V.dispo[k]&&!V.ordre,perdu=!!V.hs&&V.hs.includes(k),vain=auto()&&k==='scenario'&&!V.ext||perdu;
    b.disabled=vain||!(jeu&&(gomme?n>0:pl?lance:!auto()||V.reste.s));b.className=(pl?'plein':'')+(lance?' lance':'')+(vain?' vain':'');const txt=perdu?'Hors service':vain?'Sans objet ici':pl?(sec?(V.bloque||V.ordre?'Prêt, après un cap':'Appuyez pour lancer'):'Prêt, dites-le au capitaine'):`${n} sur ${max}`;b.querySelector('small').textContent=txt;b.setAttribute('aria-label',`${nomDe(k,V.eqp,V.ext)}. ${txt}${V.pirates.includes(k)?'. Déjà piratée une fois':''}`);b.classList.toggle('piratee',V.pirates.includes(k));
    b.querySelectorAll('.cran').forEach((c,j)=>c.classList.toggle('mis',j<n))}}
function majMec(arret,verdict){if(V.du)gomme=false;
  if(V.gel&&doigt){doigt=null;dessineTrace()}
  const jeu=V.phase==='jeu'&&!V.secu&&!V.gel,n=4-V.secu;
  pose('omec',verdict||arret||(V.appel?'Le Général appelle. Tenez le téléphone au milieu de l\'équipage.':V.secu?`Section ${n+1} sur 4. Un tour complet au doigt, sans toucher les bords, puis passez le téléphone.`:!jeu?'On attend le départ.':V.du?'Cochez une radiation.':gomme?'Touchez le bouton à rétablir.':auto()?(V.reste.m?(DIR[V.ordre]?`Cap ${VERS(V.ordre)} : barrez un bouton du panneau ${DIR[V.ordre][2]}.`:'Silence sans bouger : barrez le bouton de votre choix.'):'Attendez le prochain cap.'):'Barrez un bouton du cap annoncé.'),V.secu||gomme||V.du||(auto()&&V.reste.m));
  $('pmec').hidden=!!V.secu;$('plongee').hidden=!V.secu||!!V.appel;$('p-mecano').querySelector('.gomme').hidden=!!V.secu;
  if(V.secu&&$('plongee').dataset.n!==String(n)){$('plongee').dataset.n=n;$('plongee').innerHTML=Pupitres.surface(n,V.bande);$('plongee').classList.remove('faux')}
  const cle=JSON.stringify([V.cases,V.plan]);if(schema!==cle){schema=cle;$('pmec').innerHTML=Pupitres.mecano(V.cases,V.plan)}
  for(const b of $('pmec').querySelectorAll('.bouton')){const i=+b.dataset.i,z=V.cases[i],x=V.barre.includes(i);const ds=V.dose.includes(i);b.classList.toggle('x',x);b.classList.toggle('dose',ds);const duRad=!!V.du&&!V.secu&&z.t==='rad'&&!x;b.classList.toggle('choix',duRad);b.disabled=!jeu||x!==gomme||ds||(!!V.du&&!duRad)||(auto()&&!gomme&&!V.du&&(!V.reste.m||!!DIR[V.ordre]&&z.cap!==V.ordre));b.setAttribute('aria-label',`${DIR[z.cap][2]}, ${TYPES[z.t]}${ds?', dose reçue':x?', barré':''}`)}
  for(const p of $('pmec').querySelectorAll('[data-d]'))p.classList.toggle('vise',jeu&&auto()&&V.reste.m&&!V.du&&p.dataset.d===V.ordre),p.classList.toggle('danger',V.cases.filter((z,i)=>z.cap===p.dataset.d&&!V.barre.includes(i)).length===1);
  const r=V.cases.map((z,i)=>z.t==='rad'?i:-1).filter(i=>i>=0);
  for(const c of $('pmec').querySelectorAll('.coin')){const y=c.dataset.y,h=y==='rad'?Pupitres.compteur(r.filter(i=>V.barre.includes(i)).length,r.length):Pupitres.voyant(y,V.panne[y],V.ext&&V.eqp);if(c.v!==h){c.v=h;c.innerHTML=h}}}
function majOre(arret,verdict){
  const s=auto()?'Écoutez les caps de l\'automate et notez-les : ils ne s\'affichent jamais. La route glisse au doigt sur la carte.':liaison==='connected'?casque?'Voix du capitaine ennemi en direct.':'Voix ennemie sur haut-parleur : le micro de votre capitaine attend pendant qu\'elle parle.':salon.microEnnemi?'Liaison vocale en cours…':'Le capitaine ennemi n\'a pas ouvert son micro : ses caps ne s\'entendent pas.';
  pose('oore',verdict||arret||(V.appel?'Le Général est en ligne : chantez avec l\'équipage. ':'')+s,false);const K=!!V.ext&&V.eqp==='kaos';if(!K){kaosOre.clear();if(marqueOre==='kaos')marqueOre=false}
  if(marqueOre)pose('oore',`Touchez une case pour poser ou retirer une de nos mines${marqueOre==='kaos'?' Kaos':''}. La route ne bouge pas pendant ce temps.`,true);for(const[id,k,n]of[['mineore','mine','une de nos mines'],['kaosore','kaos','une mine Kaos']]){$(id).textContent=marqueOre===k?'Terminé':'Marquer '+n;$(id).setAttribute('aria-pressed',marqueOre===k)}$('kaosore').hidden=!K;$('nosmines').className=K?'ligne':'';dessineEtat();dessineOreille()}
/* ---------- feuille de l'oreille d'or ----------
   tracer : la suite des caps entendus ('N'…) et des repères ({k…}) posés entre eux. L'appli pose les repères toute seule, au bout de la route ;
   l'oreille d'or peut les avancer ou les reculer d'un cap. Un silence porte des balises b, une par arrivée possible : {k (branche d'origine + déplacement), c (couleur)}.
   Chaque balise fait partir sa copie de la route, et tous les caps suivants s'ajoutent à toutes les copies. */
const REPERES={sonar:['S','#2f8558','Sonar'],drone:['D','#2f8558','Drone'],torpille:['T','#b3281d','Torpille ennemie'],mine:['M','#b3281d','Mine ennemie'],boum:['X','#1c2426','Explosion'],silence:['?','#8a5d06','Silence'],surface:['F','#1d5c80','Surface'],asgard:['A','#b3281d','Torpille Asgard ennemie'],kaos:['K','#b3281d','Mine Kaos ennemie']};
const court=m=>m.k==='sonar'?m.infos.map(i=>i.k==='secteur'?'s'+i.v:i.v).join(' · '):m.k==='drone'?`s${m.s} ${m.oui?'oui':'non'}`:m.k==='surface'?'s'+m.s:m.k==='torpille'||m.k==='asgard'?M.nom(m.p):m.k==='boum'?`${M.nom(m.p)} −${m.n}`:'';
/* Où était l'ennemi, touché ou non, selon l'explosion. */
const OU={kraken:['dessus','ailleurs'],asgard:['dessus ou juste à côté','plus loin'],kaos:['sur la même ligne ou la même colonne, sans île entre les deux','hors de cette ligne et de cette colonne']};
const long=m=>m.k==='sonar'?`Sonar : ${m.infos.map(i=>`${i.k} ${i.v}`).join(', ')}. L'une des deux est fausse.`:m.k==='drone'?`Drone : l'ennemi ${m.oui?'était':'n\'était pas'} dans le secteur ${m.s}.`:m.k==='torpille'?`Torpille ennemie tirée d'ici vers ${M.nom(m.p)}, à 4 cases au plus.`:m.k==='asgard'?`Torpille Asgard tirée d'ici vers ${M.nom(m.p)}, tout droit, à 6 cases au plus.`:m.k==='kaos'?'Mine Kaos ennemie larguée sur une case voisine.':m.k==='mine'?'Mine ennemie larguée sur une case voisine.':m.k==='surface'?`L'ennemi a fait surface ici, dans le secteur ${m.s}.`:m.k==='boum'?`${m.g==='torpille'||m.g==='mine'||!m.g?'Explosion':M.BOUMS[m.g]} en ${M.nom(m.p)} : ${OU[m.g]?m.n?`l'ennemi a pris ${m.n} dégât${m.n>1?'s':''}, il était ${OU[m.g][0]}`:`l'ennemi n'a rien, il était ${OU[m.g][1]}`:m.n?`l'ennemi a pris ${m.n} dégât${m.n>1?'s':''}, il était ${m.n>1?'dessus':'juste à côté'}`:'l\'ennemi n\'a rien, il était plus loin'}.`:'Silence : touchez sur la carte chaque arrivée possible. Chaque balise a sa copie de la route, et les caps suivants s\'y ajoutent.';
let choisi=null;
/* Systèmes ennemis chargés : l'oreille d'or les entend, puis coche et décoche elle-même. */
const prets=new Set();
const dessineEtat=()=>{const cle=(auto()?'m':'')+[...prets]+'|'+(V.ext?V.eqpEux+'|'+V.hsEux:'');if($('etat').dataset.c===cle)return;$('etat').dataset.c=cle;$('etat').innerHTML='<p>Systèmes ennemis prêts</p><div>'+Object.keys(SYS).filter(k=>!auto()||V.ext||k!=='scenario').map(k=>`<button role="checkbox" aria-checked="${prets.has(k)}" data-k="${k}" ${V.ext&&V.hsEux.includes(k)?'disabled aria-label="Hors service"':''}>${Pupitres.ico(k==='scenario'&&V.ext&&V.eqpEux||k)}<span>${nomDe(k,V.eqpEux,V.ext)}</span><i></i></button>`).join('')+'</div>'};
$('etat').onclick=e=>{const b=e.target.closest('button');if(!b)return;const k=b.dataset.k;if(!prets.delete(k))prets.add(k);dessineEtat();$('etat').querySelector(`[data-k=${k}]`).focus()};
/* Place d'une bulle : assez loin de son point pour voir le trait, sans couvrir une autre bulle, une étiquette ou la route. */
const placeBulle=(p,larg,boites,route)=>{const ox=p[0]*C+16,oy=p[1]*C+16;let mieux=null;
  for(const r of[30,42,56,72,90])for(let a=0;a<16;a++){const x=ox+r*Math.cos(a*Math.PI/8+.2),y=oy+r*Math.sin(a*Math.PI/8+.2);
    for(const g of larg?[false,true]:[false]){const b=[g?x-16-larg:x-15,y-15,g?x+15:x+16+larg,y+15];if(b[0]<0||b[1]<0||b[2]>L||b[3]>L)continue;
      let c=r+(g?3:0)+(y>oy?2:0);
      for(const q of boites){if(b[0]<q.b[2]&&b[2]>q.b[0]&&b[1]<q.b[3]&&b[3]>q.b[1])c+=900;for(let i=1;i<8;i++){const u=ox+(x-ox)*i/8,v=oy+(y-oy)*i/8;if(u>q.b[0]&&u<q.b[2]&&v>q.b[1]&&v<q.b[3])c+=60;const s=q.o[0]+(q.x-q.o[0])*i/8,t=q.o[1]+(q.y-q.o[1])*i/8;if(s>b[0]&&s<b[2]&&t>b[1]&&t<b[3])c+=60}}
      for(const q of route){const u=q[0]*C+16,v=q[1]*C+16;if(u>b[0]-4&&u<b[2]+4&&v>b[1]-4&&v<b[3]+4)c+=22}
      if(!mieux||c<mieux.c)mieux={c,x,y,g,b,o:[ox,oy]}}}
  return mieux||{x:ox,y:oy,g:false,b:[ox-15,oy-15,ox+15,oy+15],o:[ox,oy]}};
const avanceDe=x=>typeof x==='string'||x.k==='silence';
/* Zone de la carte où l'ennemi pouvait se trouver au moment du repère. */
const zone=m=>{const r=(x,y,l,h,c)=>`<rect x="${x*C}" y="${y*C}" width="${l*C}" height="${h*C}" fill="${c}" fill-opacity=".3"/>`,sec=(s,c)=>r((s-1)%3*5,Math.floor((s-1)/3)*5,5,5,c),v='#2f8558',n='#b3281d';
  if(m.k==='sonar')return m.infos.map(i=>i.k==='ligne'?r(0,i.v-1,NB,1,v):i.k==='colonne'?r(LET.indexOf(i.v),0,1,NB,v):sec(i.v,v)).join('');
  if(m.k==='drone')return sec(m.s,m.oui?v:n);if(m.k==='surface')return sec(m.s,v);
  if(m.k==='torpille')return M.portee(V.mer?{mer:V.mer}:{},m.p).map(p=>r(p[0],p[1],1,1,v)).join('')+r(m.p[0],m.p[1],1,1,n);
  if(m.k==='asgard')return M.droit(V.mer?{mer:V.mer}:{},m.p).map(p=>r(p[0],p[1],1,1,v)).join('')+r(m.p[0],m.p[1],1,1,n);
  if(m.k==='boum'&&OU[m.g]){const l=m.g==='kaos'?m.z:m.g==='kraken'?[m.p]:[-1,0,1].flatMap(x=>[-1,0,1].map(y=>[m.p[0]+x,m.p[1]+y])).filter(([x,y])=>x>=0&&y>=0&&x<NB&&y<NB);return l.map(p=>r(p[0],p[1],1,1,m.n?v:n)).join('')}
  if(m.k==='boum'){let s='';for(let x=-1;x<2;x++)for(let y=-1;y<2;y++){const c=!x&&!y,X=m.p[0]+x,Y=m.p[1]+y;if(X<0||Y<0||X>=NB||Y>=NB||(m.n===2?!c:m.n===1&&c))continue;s+=r(X,Y,1,1,m.n?v:n)}return s}
  return''};
/* Couleurs des copies, lisibles sur le sable et sur le papier. */
const TEINTES=['#c3161c','#1766b0','#1f8a43','#8b2fa8','#d96a00','#00838a','#d12b86','#6d4a1a'];
const pasDe=k=>k.split('/').pop().split(',').map(Number),mere=k=>k.slice(0,k.lastIndexOf('/'));
const nomPas=k=>{const[x,y]=pasDe(k),n=Math.abs(x+y),d=x>0?'E':x<0?'O':y>0?'S':'N';return n?`${n} ${{N:'nord',E:'est',S:'sud',O:'ouest'}[d]}`:'sur place'};
/* Déroule la feuille : les branches encore vivantes, leurs traits, et les points où se posent les repères. */
function deroule(){
  let br=[{k:'',c:null,p:decal.slice()}];const traits=[],points=[{p:br[0].p,i:-1}],ancres=new Map(),departs=new Map();
  tracer.forEach((x,i)=>{
    const va=(b,d,muet)=>{const q=M.pas(b.p,d);traits.push({a:b.p,b:q,c:b.c,i,muet});b.p=q;points.push({p:q,i,c:b.c})};
    if(typeof x==='string'){for(const b of br)va(b,x);return}
    if(x.k==='silence'){departs.set(x,br.map(b=>({k:b.k,c:b.c,p:b.p})));ancres.set(x,br.map(b=>({p:b.p,c:b.c})));
      br=br.flatMap(b=>{const l=x.b.filter(q=>mere(q.k)===b.k);if(!l.length)return[{...b,k:b.k+'/-'}];
        return l.map(q=>{const[u,v]=pasDe(q.k),n={k:q.k,c:q.c,p:b.p},d=u>0?'E':u<0?'O':v>0?'S':'N';for(let e=Math.abs(u+v);e--;)va(n,d,true);return n})});return}
    ancres.set(x,br.map(b=>({p:b.p,c:b.c})))});
  return{br,traits,points,ancres,departs}}
/* Les copies qui se longent sont décalées de quelques points pour rester toutes visibles. */
const ecarts=l=>{const u=[...new Set(l.map(t=>t.c).filter(c=>c!==null))].sort((a,b)=>a-b),e=Math.min(5,18/Math.max(1,u.length));return c=>c===null?0:(u.indexOf(c)-(u.length-1)/2)*e};
/* Balises proposées autour de chaque branche quand un silence est choisi : quatre cases au plus, tout droit. */
const balises=(m,dep)=>{const pris=new Set();let s='';
  for(const b of dep)for(const[u,v]of[[0,0],...[1,2,3,4].flatMap(n=>[[0,-n],[n,0],[0,n],[-n,0]])]){const p=[b.p[0]+u,b.p[1]+v],k=`${b.k}/${u},${v}`,on=m.b.find(q=>q.k===k);
    if(p[0]<0||p[1]<0||p[0]>=NB||p[1]>=NB||pris.has(String(p))&&!on)continue;pris.add(String(p));
    let mur=false;if(V.mer)for(let n=1;n<=Math.abs(u+v);n++)if(!M.enMer(V,[b.p[0]+Math.sign(u)*n,b.p[1]+Math.sign(v)*n]))mur=true;
    const x=p[0]*C+16,y=p[1]*C+16;
    s+=`<g data-b="${k}" role="checkbox" aria-checked="${!!on}" aria-label="${M.nom(p)}, ${nomPas(k)}" style="cursor:pointer" ${mur&&!on?'opacity=".35"':''}><rect x="${p[0]*C}" y="${p[1]*C}" width="${C}" height="${C}" fill="#fff" fill-opacity="${on?0:.01}"/><circle cx="${x}" cy="${y}" r="11" fill="${on?TEINTES[on.c]:'#fbf5e4'}" stroke="${on?'#fbf5e4':'#8a5d06'}" stroke-width="2.5" ${on?'':'stroke-dasharray="4 3"'}/>${on?`<path d="M${x-5} ${y}l4 4 7-8" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`:''}</g>`}
  return s};
const EFFACE=.28;
function dessineOreille(){
  if(choisi&&!tracer.includes(choisi))choisi=null;
  const{br,traits,points,ancres,departs}=deroule(),surf=tracer.findLastIndex(x=>x.k==='surface'),vieux=i=>i<surf,dec=ecarts(traits),l=points.filter(q=>!vieux(q.i)).map(q=>q.p).concat([...minesOre,...kaosOre].map(k=>k.split(',').map(Number)));
  const trait=t=>{const e=dec(t.c);return`<path d="M${px(t.a)}L${px(t.b)}" transform="translate(${e} ${e})" stroke="${t.c===null?t.muet?'#b3111e':'#26070a':TEINTES[t.c]}" stroke-width="${t.c===null?5:4}" stroke-linecap="round" ${t.muet?'stroke-dasharray="2 8"':''}/>`},point=q=>{const e=q.c===undefined?0:dec(q.c);return`<g transform="translate(${e} ${e})">${rond(q.p,q.c===undefined||q.c===null?5:3.5,`fill="${q.c===undefined||q.c===null?'#26070a':TEINTES[q.c]}"`)}</g>`};
  const dessin=(f)=>`<g fill="none">${traits.filter(t=>f(t.i)).map(trait).join('')}</g>${points.filter(q=>f(q.i)).map(point).join('')}`;
  const poses=[],bulles=[[],[]];
  const ordre=[...ancres].filter(([m])=>m===choisi||!vieux(tracer.indexOf(m))).concat([...ancres].filter(([m])=>m!==choisi&&vieux(tracer.indexOf(m))));
  for(const[m,tous]of ordre){const i=tracer.indexOf(m),pale=vieux(i)&&m!==choisi,p=tous[0].p,[lettre,c]=REPERES[m.k],t=court(m),b=placeBulle(p,t.length*8.5,poses,l),{g}=b,x=b.x.toFixed(1),y=b.y.toFixed(1),yt=(b.y+6).toFixed(1),sel=m===choisi;poses.push(b);
    /* Un fil vers le point d'origine ; choisi, le repère montre son point sur chaque copie. */
    const fils=(sel?tous:[tous[0]]).map(q=>{const e=dec(q.c),o=`M${q.p[0]*C+16+e} ${q.p[1]*C+16+e}L${x} ${y}`;return`<path d="${o}" stroke="#fbf5e4" stroke-width="${sel?8:6}"/><path d="${o}" stroke="${sel?'#e8ad2b':c}" stroke-width="${sel?4:2.5}"/>`}).join('')+tous.map(q=>{const e=dec(q.c);return`<circle cx="${q.p[0]*C+16+e}" cy="${q.p[1]*C+16+e}" r="4" fill="${c}" stroke="#fbf5e4" stroke-width="1.5"/>`}).join('');
    bulles[pale?0:1].push([fils,`<g data-m="${i}" style="cursor:pointer"><circle cx="${x}" cy="${y}" r="12" fill="${c}" stroke="${sel?'#e8ad2b':'#fbf5e4'}" stroke-width="${sel?4:2}"/><text x="${x}" y="${yt}" text-anchor="middle" font-size="16" font-weight="700" fill="#fff">${lettre}</text>${t?`<text x="${(b.x+(g?-16:16)).toFixed(1)}" y="${yt}" text-anchor="${g?'end':'start'}" font-size="18" font-weight="700" fill="${c}" stroke="#f1e7cf" stroke-width="5" paint-order="stroke" stroke-linejoin="round">${t}</text>`:''}</g>`])}
  const tas=l=>l.map(x=>x[0]).join('')+l.map(x=>x[1]).join(''),depart=rond(decal,8,'fill="#fff" stroke="#26070a" stroke-width="3"');
  $('go').innerHTML=(choisi?zone(choisi):'')+dessineMines(minesOre,'#1d5c80')+dessineKaos(kaosOre,'#1d5c80')+`<g class="ancien" opacity="${EFFACE}">${surf<0?'':dessin(vieux)+depart+tas(bulles[0])}</g>`+dessin(i=>!vieux(i))+(surf<0?depart:'')
    +br.map(b=>{const e=dec(b.c);return`<g transform="translate(${e} ${e})">${rond(b.p,b.c===null?9:7,`fill="${b.c===null?'#b3111e':TEINTES[b.c]}" stroke="#fbf5e4" stroke-width="2"`)}</g>`}).join('')+tas(bulles[1])+(choisi&&choisi.k==='silence'?balises(choisi,departs.get(choisi)):'');
  $('annule').disabled=!tracer.some(x=>typeof x==='string');
  $('reperes').innerHTML=tracer.map((m,i)=>typeof m==='string'?'':`<button data-m="${i}" aria-pressed="${m===choisi}" ${vieux(i)&&m!==choisi?'class="ancien"':''}><span class="puce" style="background:${REPERES[m.k][1]}">${REPERES[m.k][0]}</span>${court(m)||REPERES[m.k][2]}${m.k==='silence'&&m.b.length?` (${m.b.length})`:''}</button>`).reverse().join('');
  $('repere').hidden=!choisi;if(choisi){const i=tracer.indexOf(choisi),sil=choisi.k==='silence',vives=sil?choisi.b.filter(q=>departs.get(choisi).some(b=>b.k===mere(q.k))):[];
    $('repere').innerHTML=`<p>${long(choisi)}</p>${vives.length?`<div class="copies">${vives.map(q=>`<button data-b="${q.k}" style="background:${TEINTES[q.c]}" aria-label="Décocher ${nomPas(q.k)}">${nomPas(q.k)} ✕</button>`).join('')}</div>`:''}<div class="${sil?'quatre':''}"><button data-r="-1" ${tracer.slice(0,i).some(avanceDe)?'':'disabled'}>Un cap avant</button><button data-r="1" ${tracer.slice(i+1).some(avanceDe)?'':'disabled'}>Un cap après</button><button data-r="0">Retirer</button>${sil?'<button data-r="ok">Terminé</button>':''}</div>`}}
/* Une balise dont la copie d'origine a disparu s'en va avec elle. */
const purge=()=>{for(let encore=true;encore;){encore=false;const{departs}=deroule();for(const[m,l]of departs){const b=m.b.filter(q=>l.some(x=>x.k===mere(q.k)));if(b.length<m.b.length){m.b=b;encore=true}}}};
/* Coche ou décoche une balise. Une nouvelle copie prend la première couleur libre. */
const coche=k=>{const m=choisi,i=m.b.findIndex(q=>q.k===k);if(i>=0)m.b.splice(i,1);else{const pris=tracer.flatMap(x=>x.b||[]).map(q=>q.c);let c=TEINTES.findIndex((_,n)=>!pris.includes(n));if(c<0){dis(`${TEINTES.length} balises au plus : décochez-en une d'abord.`,'oreille');return}m.b.push({k,c})}purge();dessineOreille()};
const poseRepere=f=>{const m={k:f.k};for(const c of['infos','s','oui','p','n','g','z'])if(f[c]!==undefined)m[c]=f[c];if(m.k==='silence'){m.b=[];choisi=m;if(marqueOre){marqueOre=false;tracer.push(m);maj();return}}tracer.push(m);dessineOreille()};
const choisis=e=>{if(marqueOre&&e.currentTarget===$('calque')){const b=$('calque').firstChild.getBoundingClientRect(),x=Math.floor(((e.clientX-b.left)/b.width*512-28)/C),y=Math.floor(((e.clientY-b.top)/b.height*508-24)/C);if(x>=0&&y>=0&&x<NB&&y<NB&&(!V.mer||M.enMer(V,[x,y]))){const[l,autre]=marqueOre==='kaos'?[kaosOre,minesOre]:[minesOre,kaosOre];autre.delete(x+','+y);bascule(l,x+','+y);dessineOreille()}return}
  const q=e.target.closest('[data-b]');if(q){coche(q.dataset.b);return}const b=e.target.closest('[data-m]');if(b){const m=tracer[+b.dataset.m];choisi=choisi===m?null:m;dessineOreille()}};
$('reperes').onclick=choisis;$('calque').onclick=choisis;
$('repere').onclick=e=>{const b=e.target.closest('button');if(!b||!choisi)return;const m=choisi,r=b.dataset.r;
  if(b.dataset.b){coche(b.dataset.b);return}
  if(r==='ok')choisi=null;
  else if(r==='0')tracer.splice(tracer.indexOf(m),1);
  else{const s=+r;let i=tracer.indexOf(m),j=i+s;while(tracer[j]!==undefined&&!avanceDe(tracer[j]))j+=s;if(tracer[j]!==undefined){tracer.splice(i,1);tracer.splice(j,0,m)}}
  purge();dessineOreille()};

/* ---------- commandes ---------- */
/* Un double toucher involontaire ne doit pas cocher deux fois. */
let tCoup=0;const unCoup=()=>{const t=Date.now();if(t-tCoup<350)return false;tCoup=t;return true};
let choixSecteur=null;
$('lsecteurs').innerHTML=[1,2,3,4,5,6,7,8,9].map(s=>`<button data-s="${s}">${s}</button>`).join('');
const VERS=d=>M.VERS[d]||'silencieux';
const demandeSecteur=(q,f)=>{$('sq').textContent=q;choixSecteur=f;$('dsecteur').showModal()};
$('lsecteurs').onclick=e=>{const s=+e.target.dataset.s;if(s){$('dsecteur').close();choixSecteur(s)}};$('snon').onclick=()=>$('dsecteur').close();
const lanceDrone=role=>demandeSecteur('Quel secteur le drone doit-il survoler ?',s=>acte(role,{t:'systeme',k:'drone',s}));
/* Choix d'un système : le nôtre à sacrifier pour Ulysse, celui d'en face à vider pour Trident. */
const demandeSysteme=(q,l,pris,f)=>{$('yq').textContent=q;$('lsystemes').innerHTML=l.map(k=>`<button data-s="${k}" ${pris.includes(k)?'disabled':''}>${Pupitres.ico(k)}<span>${SYS[k].nom}</span></button>`).join('');$('lsystemes').onclick=e=>{const b=e.target.closest('button');if(b){$('dsysteme').close();f(b.dataset.s)}};$('dsysteme').showModal()};$('ynon').onclick=()=>$('dsysteme').close();
/* Choix de l'équipement : en secret avant la plongée, puis en surface seulement, et l'ennemi en est prévenu. */
$('equip').onclick=()=>{const d=V.phase==='depart',n=d?choixEqp:V.eqp;$('eaide').textContent=d?'L\'ennemi ne connaîtra votre choix qu\'à la plongée, et vous le sien.':'La jauge repartira de zéro et l\'ennemi sera prévenu.'+(V.kaos&&V.kaos.length?' Vos mines Kaos à l\'eau seront effacées.':'');
  $('lequip').innerHTML=Object.entries(M.EQUIP).map(([k,x])=>`<button data-x="${k}" aria-pressed="${k===n}" ${!d&&k===n?'disabled':''}>${Pupitres.ico(k)}<span>${x.nom}<small>${x.lent?'6 crans':'4 crans'}. ${x.dit}</small></span></button>`).join('');$('dequip').showModal();$('dequip').scrollTop=0};
$('lequip').onclick=e=>{const b=e.target.closest('button');if(!b)return;$('dequip').close();if(V.phase==='depart'){choixEqp=b.dataset.x;maj()}else acte('capitaine',{t:'equipe',eqp:b.dataset.x})};$('enon').onclick=()=>$('dequip').close();
$('pret').onclick=()=>acte('capitaine',Object.assign({t:'pret'},V.mer&&{p:depart},V.ext&&{eqp:choixEqp}));
$('capfaux').onclick=()=>{if(unCoup())acte('capitaine',{t:'retour'})};
$('caps').onclick=e=>{const d=e.target.dataset.d;if(d&&unCoup()){vise=null;acte('capitaine',{t:'cap',d})}};
$('sys').onclick=e=>{const b=e.target.closest('button');if(!b)return;
  if(V.mer&&b.id==='surf'){demande(`Faire surface ? Votre secteur, le ${M.secteur(V.pos)}, sera annoncé à l'ennemi.`,()=>acte('capitaine',{t:'surface'}));return}
  if(b.id==='surf'){demandeSecteur('Faire surface. Dans quel secteur êtes-vous ? Il sera annoncé à l\'ennemi.',s=>acte('capitaine',{t:'surface',s}));return}
  const k=b.id==='saute'?'saute':b.dataset.k;if(k==='torpille'||k==='saute'||k==='mine'||V.mer&&k==='silence'||V.ext&&k==='scenario'&&M.EQUIP[V.eqp].vise){vise=vise===k?null:k;maj();return}
  if(k==='drone'){lanceDrone('capitaine');return}
  if(V.ext&&k==='scenario'){const u=V.eqp==='ulysse';demandeSysteme(u?'Réparer 1 dégât. Quel système mettre hors service, pour toujours ?':'Quelle jauge ennemie vider ? Chaque système ne se pirate qu\'une fois.',M.EQUIP[V.eqp].choix,u?V.hs:V.pirate,s=>acte('capitaine',{t:'systeme',k,s}));return}
  demande({sonar:'Lancer le sonar ?',silence:'Passer en silence ? Votre micro se coupe. Montrez votre direction du pouce à votre équipe, sans parler, puis rouvrez-le avant le prochain cap.',scenario:'Déclencher le système scénario ?'}[k],()=>acte('capitaine',{t:'systeme',k}))};
$('minecap').onclick=()=>{marqueCap=!marqueCap;vise=null;maj()};for(const[id,k]of[['mineore','mine'],['kaosore','kaos']])$(id).onclick=()=>{marqueOre=marqueOre===k?false:k;choisi=null;maj()};
$('laisse').onclick=()=>{vise=null;maj()};
const surCarte=e=>{const v=e.target.dataset.v;if(v&&marqueCap){bascule(minesCap,v);maj();return}if(!v||!vise)return;const p=v.split(',').map(Number),k=vise;if(k==='depart'){depart=p;maj();return}demande(k==='mine'?`Larguer une mine en ${M.nom(p)} ?`:k==='silence'?(String(p)===String(V.pos)?'Passer en silence sans bouger ?':`Passer en silence jusqu'en ${M.nom(p)} ?`)+(auto()?'':' Votre micro se coupe. Montrez votre direction du pouce, sans parler, puis rouvrez-le avant le prochain cap.'):k==='saute'?`Faire sauter la mine en ${M.nom(p)} ?`:k==='scenario'?`${{kraken:'Tirer le missile Kraken',asgard:'Tirer la torpille Asgard',kaos:'Larguer la mine Kaos'}[V.eqp]} en ${M.nom(p)} ?`:`Tirer la torpille en ${M.nom(p)} ?`,()=>{vise=null;maj();acte('capitaine',k==='saute'?{t:'saute',p}:{t:'systeme',k,p})})};
$('carte').onclick=surCarte;$('carte').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();surCarte(e)}};
for(const b of document.querySelectorAll('.gomme'))b.onclick=()=>{gomme=!gomme;maj()};
const surJauge=e=>{const b=e.target.closest('button');if(!b||!unCoup())return;const k=b.dataset.k;if(gomme){gomme=false;maj();acte('second',{t:'gomme',k});return}
  if(V.jauge[k]<V.tailles[k]){acte('second',{t:'jauge',k});return}
  if(k==='sonar')demande('Lancer le sonar ?',()=>acte('second',{t:'systeme',k}));if(k==='drone')lanceDrone('second')};
$('jauges').onclick=surJauge;
const surSymbole=b=>{if(!unCoup())return;const i=+b.dataset.i,g=gomme,fin=()=>{gomme=false;maj()};
  if(g){fin();acte('mecano',{t:'gomme',i});return}
  const c=M.complete(V.cases,V.barre,i),f=()=>{fin();acte('mecano',{t:'barre',i});if(c==='circuit'){const q=$('pmec').querySelector(`[data-c="${V.cases[i].c}"]`);q.classList.add('repare');setTimeout(()=>q.classList.remove('repare'),1500)}};
  if(c==='panneau'||c==='radiation')demande(`Ce symbole termine ${c==='panneau'?'le panneau':'les radiations'} : votre sous-marin prend 1 dégât. Le barrer ?`,f);else f()};
$('pmec').onclick=e=>{const b=e.target.closest('.bouton');if(b)surSymbole(b)};
$('traits').onclick=e=>{const t=e.target.dataset.t;if(t){tracer.push(t);dessineOreille()}};
$('annule').onclick=()=>{for(let i=tracer.length-1;i>=0;i--)if(typeof tracer[i]==='string'){tracer.splice(i,1);break}dessineOreille()};$('vide').onclick=()=>demande('Effacer tout le tracé et ses repères ?',()=>{tracer=[];decal=[7,7];dessineOreille()});
$('bal').oninput=()=>Son.balance($('bal').value/100);$('brute').onchange=()=>Son.voixBrute($('brute').checked);
{let g=null;const ou=e=>{const r=$('calque').firstChild.getBoundingClientRect();return[(e.clientX-r.left)/r.width*512/C,(e.clientY-r.top)/r.height*508/C]};
 $('calque').onpointerdown=e=>{e.preventDefault();if(marqueOre)return;g={a:ou(e),d:decal.slice()}};addEventListener('pointermove',e=>{if(!g)return;const p=ou(e),n=[g.d[0]+Math.round(p[0]-g.a[0]),g.d[1]+Math.round(p[1]-g.a[1])];if(n[0]!==decal[0]||n[1]!==decal[1]){decal=n;dessineOreille()}});for(const x of['pointerup','pointercancel'])addEventListener(x,()=>g=null)}

/* réponses du capitaine : l'appli ne connaît pas la position, il répond d'après sa carte */
const toutes={ligne:Array.from({length:NB},(_,i)=>i+1),colonne:[...LET],secteur:[1,2,3,4,5,6,7,8,9]};
const listes=['v','f'].map(x=>({k:$('s'+x+'k'),v:$('s'+x+'v')})),choix=`<option value="">Choisir</option>`;
/* Contre l'automate, l'appli connaît la position : elle ne propose que l'info vraie, et l'écarte des fausses. */
const juste=(l,x)=>!V.mer||M.vrai({k:l.k.value,v:x},V.pos)===(l===listes[0]);
const valeurs=l=>l.v.innerHTML=(V.mer&&l===listes[0]?'':choix)+toutes[l.k.value].filter(x=>juste(l,x)).map(x=>`<option>${x}</option>`).join('');
const verifie=()=>{const[a,b]=listes;$('senvoie').disabled=!a.v.value||!b.v.value||a.k.value===b.k.value;$('saide').textContent=a.k.value===b.k.value?'Les deux infos doivent être de types différents.':''};
for(const l of listes){l.k.innerHTML=Object.keys(toutes).map(k=>`<option>${k}</option>`).join('');l.k.onchange=()=>{valeurs(l);verifie()};l.v.onchange=verifie}
/* Sonar reçu, carte à l'écran : le capitaine fait glisser son tracé comme un calque, pour voir où l'ennemi peut le croire. Sa vraie place reste en pâle. */
let glisse=[0,0];
const dessineCalque=()=>{const[u,v]=glisse,d=p=>[p[0]+u,p[1]+v],b=u||v,q=d(V.pos);
  $('rcarte').querySelector('.route').innerHTML=dessineMines(minesCap,'#b3281d')+croixDe(V,'#1d5c80')+(b?`<g opacity=".28">${trace(V,'#26070a')}</g>`:'')+trace(b?{route:V.route.map(d),pos:q}:V,b?'#1766b0':'#26070a');
  $('rcale').textContent=b?`Calque en ${M.nom(q)}, secteur ${M.secteur(q)}. Vous êtes en ${M.nom(V.pos)}.`:'Faites glisser votre tracé pour voir où l\'ennemi peut vous croire.';$('rplace').disabled=!b};
{let g=null;const ou=e=>{const r=$('rcarte').firstChild.getBoundingClientRect();return[(e.clientX-r.left)/r.width*512/C,(e.clientY-r.top)/r.height*508/C]},borne=(n,p)=>Math.max(-p,Math.min(NB-1-p,n));
 $('rcarte').onpointerdown=e=>{if(!V||!V.mer||!$('rcarte').firstChild)return;e.preventDefault();g={a:ou(e),d:glisse}};
 addEventListener('pointermove',e=>{if(!g||!V||!V.pos)return;const p=ou(e),n=[0,1].map(i=>borne(g.d[i]+Math.round(p[i]-g.a[i]),V.pos[i]));if(String(n)!==String(glisse)){glisse=n;dessineCalque()}});for(const x of['pointerup','pointercancel'])addEventListener(x,()=>g=null)}
$('rplace').onclick=()=>{glisse=[0,0];dessineCalque()};
const prepareReponse=()=>{const g=V.gel;$('drep').dataset.t=g.t;for(const t of['boum','contre','drone','sonar'])$('r-'+t).hidden=g.t!==t;
  $('rt').textContent=g.t==='contre'?`L'ennemi attaque : ${g.quoi}`:g.t==='drone'?`Drone sur le secteur ${g.s}`:'Sonar ennemi';if(g.t==='boum')prepareBoums(g.boums);
  $('rcarte').hidden=$('rcalque').hidden=!V.mer||g.t!=='sonar';if(g.t==='sonar'&&V.mer){$('rcarte').innerHTML=svg('Votre carte','gs',V.mer.iles);glisse=[0,0];dessineCalque()}
  if(g.t==='sonar'){listes[0].k.value='ligne';listes[1].k.value='colonne';listes.forEach(valeurs);verifie()}
  for(const d of document.querySelectorAll('dialog[open]'))d.close();$('drep').showModal();if(navigator.vibrate)navigator.vibrate([200,80,200])};
$('drep').oncancel=e=>e.preventDefault();
/* Une explosion : la réponse part au toucher. Une réaction en chaîne : une réponse par explosion, puis le bouton. */
let boums=[];
const CHOIX=[[2,'Dessus','2 dégâts'],[1,'Juste à côté','1 dégât'],[0,'Plus loin','Aucun dégât']],CHOIXDE={kraken:[[1,'Dessus','1 dégât'],[0,'Ailleurs','Aucun dégât']],asgard:[[2,'Dessus ou à côté','2 dégâts'],[0,'Plus loin','Aucun dégât']],kaos:[[1,'Dans ces cases','1 dégât'],[0,'Ailleurs','Aucun dégât']]};
/* Les cases frappées par une mine Kaos, jusqu'aux îles : « H3 à H12 et B7 à O7 ». */
const bras=b=>{if(!b.z)return'';const f=i=>{const l=b.z.filter(q=>q[1-i]===b.p[1-i]).sort((u,v)=>u[i]-v[i]);return`${M.nom(l[0])} à ${M.nom(l[l.length-1])}`};return`, qui frappe de ${f(1)} et de ${f(0)}`};
const QUESTION={kraken:'D\'après votre carte, êtes-vous exactement sur cette case ?',asgard:'D\'après votre carte, êtes-vous sur cette case ou juste à côté, même en diagonale ?',kaos:'D\'après votre carte, êtes-vous dans ces cases ?'};
const prepareBoums=l=>{boums=l.map(()=>null);const seul=l.length===1;$('rboum').hidden=$('rtotal').hidden=seul;$('rt').textContent=seul?`${M.BOUMS[l[0].k]} en ${M.nom(l[0].p)}${bras(l[0])}`:`Réaction en chaîne : ${l.length} explosions`;
  $('rquoi').textContent=seul?QUESTION[l[0].k]||'D\'après votre carte, où êtes-vous par rapport à cette case ? À côté compte aussi en diagonale.':'D\'après votre carte, où êtes-vous par rapport à chaque case ? À côté compte aussi en diagonale. Les dégâts s\'ajoutent.';
  $('rboums').className=seul?'seul':'';$('rboums').innerHTML=l.map((b,i)=>`<div role="group" aria-label="${M.BOUMS[b.k]} en ${M.nom(b.p)}" data-i="${i}">${seul?'':`<b>${M.BOUMS[b.k]} en ${M.nom(b.p)}${bras(b)}</b>`}<div>${(CHOIXDE[b.k]||CHOIX).map(([n,t,d])=>`<button data-n="${n}">${t}<small>${d}</small></button>`).join('')}</div></div>`).join('');majBoums()};
const majBoums=()=>{for(const b of $('rboums').querySelectorAll('button'))b.setAttribute('aria-pressed',boums[+b.closest('[data-i]').dataset.i]===+b.dataset.n);const reste=boums.filter(x=>x===null).length,n=boums.reduce((a,b)=>a+(b||0),0);$('rboum').disabled=!!reste;$('rtotal').textContent=reste?`Encore ${reste} réponse${reste>1?'s':''}.`:n?`En tout : ${n} dégât${n>1?'s':''}.`:'En tout : aucun dégât.'};
$('rboums').onclick=e=>{const b=e.target.closest('button');if(!b)return;boums[+b.closest('[data-i]').dataset.i]=+b.dataset.n;if(boums.length===1)acte('capitaine',{t:'degats',n:boums});else majBoums()};
$('rboum').onclick=()=>acte('capitaine',{t:'degats',n:boums});
$('r-contre').onclick=e=>{const o=e.target.dataset.o;if(o&&unCoup())acte('capitaine',{t:'contre',oui:o==='1'})};
$('r-drone').onclick=e=>{const o=e.target.dataset.o;if(o)acte('capitaine',{t:'drone',oui:o==='1'})};
$('senvoie').onclick=()=>{const l=listes.map(({k,v})=>({k:k.value,v:k.value==='colonne'?v.value:+v.value}));if(Math.random()<.5)l.reverse();acte('capitaine',{t:'sonar',infos:l})};

/* surface : tour de chaque section au doigt, dans le repère du dessin */
let doigt=null;
const aTracer=()=>tient('mecano')&&onglet==='mecano'&&V&&V.secu&&!V.appel&&!V.gel?Pupitres.section(4-V.secu,V.bande):null;
const dans=(p,q)=>{let r=false;for(let i=0,j=q.length-1;i<q.length;j=i++){const a=q[i],b=q[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])r=!r}return r};
/* Zéro tolérance : le trait, avec son épaisseur, ne doit jamais toucher un bord, et le tour doit se refermer. */
const TRAIT=4.5,auBord=(p,q)=>q.some((b,i)=>{const a=q[i?i-1:q.length-1],dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy,t=l?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/l)):0;return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy)<TRAIT});
const propre=(p,s)=>dans(p,s.o)&&!dans(p,s.i)&&!auBord(p,s.o)&&!auBord(p,s.i);
let tourFait=0;
/* Avance le trait jusqu'à p. Rend 'raté' au premier contact, 'fini' quand le tour est complet. */
const avance=(p,s)=>{const a=doigt[doigt.length-1],n=s.i.length,cx=s.i.reduce((t,q)=>t+q[0],0)/n,cy=s.i.reduce((t,q)=>t+q[1],0)/n,m=Math.max(1,Math.ceil(Math.hypot(p[0]-a[0],p[1]-a[1])));
  for(let k=1;k<=m;k++){const q=[a[0]+(p[0]-a[0])*k/m,a[1]+(p[1]-a[1])*k/m],b=doigt[doigt.length-1];doigt.push(q);if(!propre(q,s))return'raté';
    let d=Math.atan2(q[1]-cy,q[0]-cx)-Math.atan2(b[1]-cy,b[0]-cx);if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;tourFait+=d;if(Math.abs(tourFait)>=2*Math.PI)return'fini'}return''};
const ou=e=>{const r=$('trace').getBoundingClientRect();return[(e.clientX-r.left)/r.width*340,(e.clientY-r.top)/r.height*220]};
const dessineTrace=faux=>{const d=$('doigt');if(d){d.setAttribute('d',doigt&&doigt.length>1?'M'+doigt.map(p=>p.map(v=>v.toFixed(1)).join(' ')).join('L'):'');$('plongee').classList.toggle('faux',!!faux)}};
const refuse=pourquoi=>{dessineTrace(true);doigt=null;Son.enSalle('rate');if(navigator.vibrate)navigator.vibrate(250);dis(pourquoi,'mecano');acte('mecano',{t:'echec'})};
$('plongee').onpointerdown=e=>{const s=aTracer();if(!s||!e.target.closest('#trace'))return;e.preventDefault();doigt=[ou(e)];tourFait=0;if(propre(doigt[0],s))dessineTrace();else{doigt=null;dis('Posez le doigt au milieu de la bande claire.','mecano')}};
addEventListener('pointermove',e=>{const s=aTracer();if(!doigt||!s||!$('trace'))return;
  for(const x of e.getCoalescedEvents&&e.getCoalescedEvents().length?e.getCoalescedEvents():[e]){const r=avance(ou(x),s);
    if(r==='raté'){refuse('Bord touché : tracé refusé. Le Service ne tolère aucun débordement : on recommence cette section.');return}
    if(r==='fini'){dessineTrace();doigt=null;dis(s.nom+' : section sécurisée.');acte('mecano',{t:'secu'});return}}dessineTrace()});
addEventListener('pointerup',()=>{if(doigt&&aTracer())refuse('Tour incomplet : tracé refusé. Un seul trait, sans lever le doigt : on recommence cette section.');doigt=null});
addEventListener('pointercancel',()=>{doigt=null;if(V)dessineTrace()});

/* menu */
$('menu').onclick=()=>{$('journal').replaceChildren(...visibles().map(t=>{const p=document.createElement('p');p.textContent=t;return p}));$('dmenu').showModal()};
$('mfermer').onclick=()=>$('dmenu').close();$('mfinir').onclick=()=>{$('dmenu').close();demande('Arrêter la partie et revenir au salon ?',()=>Reseau.finit())};
$('mquitter').onclick=()=>{$('dmenu').close();demande(Reseau.hote?'Vous hébergez la partie : elle s\'arrêtera pour tout le monde. Vous pourrez la reprendre depuis l\'accueil.':'Quitter la partie ?',()=>{encours('');Reseau.quitte();location.hash='';location.reload()})};
addEventListener('beforeunload',e=>{if(salon&&salon.lance&&Reseau.hote)e.preventDefault()});

/* tout est prêt : reprise automatique après un rechargement subi */
{const h=Reseau.lis('gf-hote'),c=Reseau.lis('gf-client'),l=location.hash.slice(1).toUpperCase(),autre=x=>/^[A-Z0-9]{4}$/.test(l)&&l!==x,e=encours();
 if(e==='hote'&&h&&Date.now()-h.quand<8*36e5&&!autre(h.code)&&$('nom').value)entre(n=>Reseau.cree(n,true));
 else if(e==='client'&&c&&!autre(c.code)&&$('nom').value)entre(n=>Reseau.rejoint(n,c.code))}
}
