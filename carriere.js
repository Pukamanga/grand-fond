/* La carrière : décorations calculées à partir des parties classées, et portrait décoré du joueur.
   Contre l'automate, des pin's sur le béret. Entre humains, des médailles sur la veste et un collier. Rien n'est stocké ici, tout se recalcule ;
   seules les médailles lues dans les coups joués sont notées à part (acquis), car les vieux coups peuvent s'effacer du téléphone. */
(function(racine){
/* Les caricatures des copains : le nom du fichier dans img/carriere/, puis le nom affiché. */
const COPAINS={julie:'Julie',ju:'Ju',tom:'Tom'};
const MAX=10,PORTRAITS=['homme','femme',...Object.keys(COPAINS)],s=(f,k)=>f.s[k]||0,gagne=f=>f.issue==='victoire',tient=r=>f=>f.postes.includes(r),n_=(n,mot)=>`${n} ${mot}${n>1?'s':''}`;
const coup=(f,t)=>!!f.coups&&f.coups.some(t);
/* Les deux sous-marins sur la même case, à un moment quelconque. */
const voisins=f=>{const p=[null,null];return coup(f,c=>{if(!['depart','cap','silence'].includes(c.k))return false;p[c.e]=c.p;return!!p[0]&&!!p[1]&&p[0][0]===p[1][0]&&p[0][1]===p[1][1]})};
const COMME={capitaine:'comme capitaine',second:'comme second',mecano:'comme mécano',oreille:'comme oreille d\'or'},TOUS=Object.keys(COMME);

/* Chaque décoration : ou (béret, veste, cou), genre, paliers de parties qui passent ok(f), et quoi(n), le motif montré une fois gagnée. */
const pin=(id,genre,nom,cit,n,ok,quoi)=>({id:'pin-'+id,ou:'beret',genre,nom,cit,paliers:[n],ok:f=>!!f.ia&&ok(f),quoi});
const med=(id,genre,nom,cit,paliers,ok,quoi,ou='veste')=>({id,ou,genre,nom,cit,paliers,ok:f=>!f.ia&&ok(f),quoi});
const ia=n=>`${n_(n,'partie')} contre l'automate`,hum=n=>`${n_(n,'partie')} entre humains`,tout=()=>true;
/* Un fait d'armes ne décore que les postes impliqués. lu : il faut les coups joués. */
const fait=(id,nom,cit,postes,ok,quoi,lu)=>Object.assign(med(id,'fait',nom,cit,[1],f=>f.postes.some(r=>postes.includes(r))&&ok(f),()=>quoi),{postes,lu:!!lu});
const C='capitaine',S='second',K='mecano',O='oreille';
const DECOS=[
  pin('trombone','total','Le Trombone','Votre dossier tient désormais ensemble.',1,tout,ia),
  pin('tasse','total','La Tasse ébréchée','La machine ne boit pas de café. Vous buvez le sien.',5,tout,ia),
  pin('sardine','total','La Sardine','Grade obtenu à l\'ancienneté, dans l\'huile.',15,tout,ia),
  pin('prise','total','La Prise de courant','Vous savez où elle se débranche. Le Service apprécie votre retenue.',40,tout,ia),
  pin('boulon','total','Le Boulon d\'or','Retrouvé par terre après votre passage. L\'automate marche aussi bien sans.',100,tout,ia),
  pin('boussole','poste','La Boussole sans aiguille','Le nord est en haut. L\'aiguille n\'apportait rien.',5,tient(C),n=>`${ia(n)}, ${COMME[C]}`),
  pin('jauge','poste','La Jauge pleine','Pleine depuis mardi. Personne n\'a demandé au mécano.',5,tient(S),n=>`${ia(n)}, ${COMME[S]}`),
  pin('cle','poste','La Clé de douze','Elle mesure treize. Une note est en préparation.',5,tient(K),n=>`${ia(n)}, ${COMME[K]}`),
  pin('cotontige','poste','Le Coton-tige','Matériel de précision. Fourni une fois.',5,tient(O),n=>`${ia(n)}, ${COMME[O]}`),
  pin('taillecrayon','grade','Le Taille-crayon','L\'Apprenti a demandé une deuxième chance, en trois exemplaires.',1,f=>gagne(f)&&f.ia==='apprenti',()=>'Une victoire contre l\'Apprenti'),
  pin('agrafeuse','grade','L\'Agrafeuse','Il a perdu la bataille. Il garde le poste.',1,f=>gagne(f)&&f.ia==='titulaire',()=>'Une victoire contre le Titulaire'),
  pin('fusible','grade','Le Fusible grillé','Le Redoutable a refait ses calculs. Ils étaient justes.',1,f=>gagne(f)&&f.ia==='redoutable',()=>'Une victoire contre le Redoutable'),

  med('presence','total','Médaille de la Présence constatée','Vous étiez là. Le Service n\'en demandait pas tant.',[1],tout,hum),
  med('cafe','total','Croix du Café froid','Pour avoir laissé refroidir trois cafés en service commandé.',[3],tout,hum),
  med('parquet','total','Médaille du Parquet grinçant','Le parquet vous reconnaît au bruit.',[10],tout,hum),
  med('etoile','total','Étoile de l\'Ancienneté humide','L\'humidité est désormais considérée comme acquise.',[25],tout,hum),
  med('collier','total','Grand Collier de la Bouée','Le budget des calendriers y est passé.',[50],tout,hum,'cou'),
  med('cap-tenu','poste','Croix du Cap tenu','Pour un cap tenu avec assurance. Son exactitude n\'était pas un critère.',[3,10,25],tient(C),n=>`${hum(n)}, ${COMME[C]}`),
  med('case-cochee','poste','Médaille de la Case cochée','Tout a été coché. Certaines cases étaient même les bonnes.',[3,10,25],tient(S),n=>`${hum(n)}, ${COMME[S]}`),
  med('tournevis','poste','Ordre du Tournevis','Remis par Gaspard Tournevire, après vingt minutes à four moyen.',[3,10,25],tient(K),n=>`${hum(n)}, ${COMME[K]}`),
  med('oreille-or','poste','Grande Oreille d\'or','Vous avez tout entendu. Le Service espère que non.',[3,10,25],tient(O),n=>`${hum(n)}, ${COMME[O]}`),
  med('merite','victoire','Ordre du Mérite Immergé','Pour avoir coulé le Double. À rendre lundi.',[1,5,15],gagne,n=>`${n_(n,'victoire')} entre humains`),

  fait('hublot','Hublot de la Coque vierge','Pas une rayure. Le Service vérifie que vous avez bien quitté le quai.',TOUS,f=>gagne(f)&&f.coque[0]===4&&!s(f,'repare'),'Gagner sans un seul dégât'),
  fait('dernier-rivet','Médaille du Dernier Rivet','Un rivet a tenu. Il est décoré, vous l\'accompagnez.',TOUS,f=>gagne(f)&&f.coque[0]===1,'Gagner avec 1 point de coque'),
  fait('plein-dessus','Croix du Plein dessus','Remis en main propre. L\'accusé de réception a coulé.',[C,O],f=>coup(f,c=>c.e===0&&(c.k==='torpille'||c.k==='asgard')&&c.n[1]===2),'Une torpille en plein sur l\'ennemi',1),
  fait('ramier','Médaille du Brigadier Ramier','Le brigadier a demandé à garder votre adresse.',[S,O],f=>s(f,'drone')>=3&&s(f,'vus')===s(f,'drone'),'3 drones au moins, tous au bon endroit'),
  fait('apnee','Étoile de l\'Apnée','Lucien Grandin attend toujours ses olives.',[C,K],f=>gagne(f)&&!s(f,'surfaces')&&f.duree>=20*6e4,'Gagner sans faire surface, en 20 minutes au moins'),
  fait('charentaises','Ordre des Charentaises','On ne vous a pas entendus. On a failli vous oublier.',[C,S],f=>gagne(f)&&s(f,'silence')>=3,'Gagner avec 3 silences au moins'),
  fait('circuit','Médaille du Circuit court','Tout fonctionnait. Une enquête est ouverte.',[K],f=>gagne(f)&&s(f,'circuits')>=5&&!s(f,'avaries'),'Gagner avec 5 circuits réparés et aucune avarie'),
  fait('gustave','Chaîne de Gustave','Gustave remercie Gustave.',[C],f=>coup(f,c=>c.k==='chaine'&&c.q===0&&c.n[1]>0),'Toucher l\'ennemi par une mine prise dans une réaction en chaîne',1),
  fait('expediteur','Croix du Retour à l\'expéditeur','Colis bien reçu. L\'adresse était la vôtre.',[C],f=>s(f,'soi')>0,'Se blesser avec ses propres armes'),
  fait('boulangerie','Médaille de la Boulangerie sous-marine','Les poissons remercient la maison.',[C,O],f=>s(f,'torpille')>=4&&!s(f,'touches'),'4 torpilles tirées, aucun tir au but'),
  fait('bouton','Ordre du Bouton pressé','Le bouton a demandé sa mutation.',[C,S,K],f=>s(f,'tot')+s(f,'panne')>=5,'5 lancements ratés'),
  fait('carte-postale','Médaille de la Carte postale','Le brigadier n\'a vu personne. Il a pris des photos.',[S,O],f=>s(f,'drone')>=3&&!s(f,'vus'),'3 drones au moins, aucun au bon endroit'),
  fait('bain-soleil','Médaille du Bain de soleil','Le Service a commandé un sous-marin. Vous en faites une terrasse.',[C,K],f=>s(f,'surfaces')>=4,'4 passages en surface'),
  fait('reunion','Médaille de la Réunion à un','Le compte rendu a été adopté à l\'unanimité.',TOUS,f=>f.postes.length===4,'Tenir les quatre postes à la fois'),
  fait('voix-juste','Palme de la Voix juste','Le Général a raccroché, ému. Il le conteste.',TOUS,f=>s(f,'chant')>=15,'Mener La Marseillaise au bout pour le Général'),
  fait('voisinage','Médaille du Bon Voisinage','Aucun des deux équipages n\'a dit bonjour.',[C,O],voisins,'Se trouver sur la même case que l\'ennemi',1),
  fait('repas','Médaille du Repas manqué','Le dîner a été tenu au chaud, puis classé.',TOUS,f=>f.duree>=90*6e4,'Une partie de 90 minutes'),
  fait('double','Médaille en double exemplaire','Remise aux deux équipages. Il n\'y avait qu\'un formulaire.',TOUS,f=>f.issue==='egalite','Couler ensemble')];
const PAR=Object.fromEntries(DECOS.map(d=>[d.id,d]));

/* Ce qui est gagné : {id: {n: niveau, fois, quand}}. quand : date de la partie qui a donné le dernier niveau. */
function calcule(parties,acquis={}){const l=parties.slice().sort((a,b)=>a.quand-b.quand),r={};
  for(const d of DECOS){const m=l.filter(d.ok),n=d.paliers.filter(p=>m.length>=p).length;
    if(n)r[d.id]={n,fois:m.length,quand:m[d.paliers[n-1]-1].quand};else if(d.lu&&acquis[d.id])r[d.id]={n:1,fois:1,quand:acquis[d.id]}}
  return r}
/* Médailles lues dans les coups, à noter pour de bon. */
const aNoter=g=>Object.fromEntries(DECOS.filter(d=>d.lu&&g[d.id]).map(d=>[d.id,g[d.id].quand]));
/* Ce qu'une partie vient de donner, le plus remarquable d'abord. */
const RANG={cou:0,fait:1,victoire:2,total:3,grade:4,poste:5},rang=d=>d.ou==='cou'?RANG.cou:RANG[d.genre];
const nouvelles=(avant,apres)=>DECOS.filter(d=>apres[d.id]&&apres[d.id].n>(avant[d.id]?avant[d.id].n:0)).sort((a,b)=>rang(a)-rang(b));
const veste=g=>DECOS.filter(d=>d.ou==='veste'&&g[d.id]),dernier=(l,g)=>l.filter(d=>g[d.id]).slice(-1);
/* Sans choix du joueur : le plus haut palier, les postes, les victoires, puis les faits d'armes les plus récents. */
const dOffice=g=>{const v=veste(g),serv=[...v.filter(d=>d.genre==='victoire'),...v.filter(d=>d.genre==='total').slice(-1),...v.filter(d=>d.genre==='poste')],f=v.filter(d=>d.genre==='fait').sort((a,b)=>g[b.id].quand-g[a.id].quand);return[...serv,...f].slice(0,MAX).map(d=>d.id)};
const portees=(g,choix)=>choix?choix.filter(id=>PAR[id]&&PAR[id].ou==='veste'&&g[id]).slice(0,MAX):dOffice(g);
/* Le béret : dernier palier, quatre postes, plus haut grade battu. */
const beret=g=>{const p=x=>DECOS.filter(d=>d.ou==='beret'&&d.genre===x);return[...dernier(p('total'),g),...p('poste').filter(d=>g[d.id]),...dernier(p('grade'),g)].map(d=>d.id)};
/* Service à gauche, faits d'armes à droite ; le trop-plein d'un côté passe de l'autre. */
const range=ids=>{const a=ids.filter(id=>PAR[id].genre!=='fait'),b=ids.filter(id=>PAR[id].genre==='fait'),g=a.slice(0,5),d=b.slice(0,5),reste=[...a.slice(5),...b.slice(5)];for(const x of reste)(d.length<5?d:g).push(x);return[g,d]};

/* ---------- affichage ---------- */
const X=[[[12.2,67.8],[24.3,66.7],[36.5,69.2],[17.9,82.7],[31.3,83.2]],[[59.5,69.2],[71.4,66.7],[83.6,67.8],[65.2,83.2],[78.7,82.7]]],B=[[36.9,16.9],[48.5,13],[58.2,13.2],[44.3,19.3],[53.6,17.9],[63.4,17.5]];
const img=(id,alt='')=>`<img src="img/carriere/${id}.webp?v=3" alt="${alt}">`,LARGE={'cap-tenu':50,merite:60};
const medaille=(id,n)=>`<span class="med">${img(id)}${PAR[id].paliers.length>1?Array.from({length:n-1},(_,i)=>`<i style="top:${11+i*9}%;width:${LARGE[id]||68}%"></i>`).join(''):''}</span>`;
const bouton=(id,n,classe,style,vif=true)=>{const t=vif?'button':'span';return`<${t} class="${classe}"${vif?` data-deco="${id}" data-n="${n}" aria-label="${PAR[id].nom}"`:''}${style?` style="${style}"`:''}>${medaille(id,n)}</${t}>`};
/* La carte d'un joueur : p son portrait, b le béret, v la veste en paires [médaille, niveau], c le collier. C'est tout ce que les autres téléphones reçoivent. */
const carte=(parties,r)=>{if(!r.portrait)return null;const g=calcule(parties,r.acquis);return{p:r.portrait,b:beret(g),v:portees(g,r.portes).map(id=>[id,g[id].n]),c:!!g.collier}};
const propreCarte=x=>{if(!x||typeof x!=='object'||!PORTRAITS.includes(x.p))return null;const vus=new Set(),neuf_=id=>typeof id==='string'&&!vus.has(id)&&!!vus.add(id),est=(id,ou)=>Object.hasOwn(PAR,id)&&PAR[id].ou===ou;
  return{p:x.p,b:(Array.isArray(x.b)?x.b:[]).filter(id=>neuf_(id)&&est(id,'beret')).slice(0,6),v:(Array.isArray(x.v)?x.v:[]).filter(a=>Array.isArray(a)&&neuf_(a[0])&&est(a[0],'veste')&&Number.isInteger(a[1])&&a[1]>=1&&a[1]<=PAR[a[0]].paliers.length).slice(0,MAX).map(a=>[a[0],a[1]]),c:x.c===true}};
/* vif : les décorations se touchent. Sinon, simple vignette. */
const dessine=(x,vif,alt)=>{const n=Object.fromEntries(x.v),cotes=range(x.v.map(a=>a[0]));return`<${vif?'div':'span'} class="portrait">${img(x.p,alt||'')}${x.c?bouton('collier',1,'cou','',vif):''}${x.b.map((id,i)=>bouton(id,1,'pin',`left:${B[i][0]}%;top:${B[i][1]}%`,vif)).join('')}${cotes.map((l,c)=>l.map((id,i)=>bouton(id,n[id],'acc',`left:${X[c][i][0]}%;top:${X[c][i][1]}%`,vif)).join('')).join('')}</${vif?'div':'span'}>`};
/* Les portraits du salon, une colonne par équipe. gens : [{eq, roles, nom, moi, carte}]. */
const galerie=(gens,noms,net)=>[0,1].map(e=>{const l=gens.filter(x=>x.eq===e);return`<div class="${l.length>1?'serre':''}">${l.map(x=>{const nom=net(x.nom);return x.carte?`<button class="vignette" data-qui="${gens.indexOf(x)}" aria-label="Voir le portrait de ${nom}">${dessine(x.carte,false)}<b>${nom}</b></button>`:x.moi?`<button class="vignette sans" data-qui="moi"><span class="cadre">Choisir mon portrait</span><b>${nom}</b></button>`:`<div class="vignette sans"><span class="cadre">Portrait en cours d'habilitation</span><b>${nom}</b></div>`}).join('')}</div>`}).join('');
/* r : réglages du joueur {portrait, portes, acquis}. */
function page(parties,r){const choix=t=>`<div class="choixportrait" role="group" aria-label="${t}">${PORTRAITS.map((p,i)=>`<button data-portrait="${p}" aria-label="Portrait ${COPAINS[p]?'de '+COPAINS[p]:i+1}" aria-pressed="${r.portrait===p}">${img(p)}${COPAINS[p]?`<b>${COPAINS[p]}</b>`:''}</button>`).join('')}</div>`;
  if(!r.portrait)return`<h3>Votre portrait officiel</h3><p>Choisissez un portrait. Le Service y accrochera vos décorations.</p>${choix('Choisir un portrait')}`;
  const g=calcule(parties,r.acquis),l=DECOS.filter(d=>g[d.id]),reste=DECOS.length-l.length;
  return`<h3>Votre portrait officiel</h3>${dessine(carte(parties,r),true,'Votre portrait officiel')}${l.length?'<p>Touchez une décoration pour lire son motif.</p><p class="citation">Toutes sont à rendre lundi. Comme nous sommes toujours le mardi 15 mars 1960, personne n\'a jamais rien rendu, et les vestes se remplissent.</p>':'<p>Aucune décoration pour l\'instant. Le Service reste confiant, par principe.</p>'}
  ${l.length?`<details class="tiroir"><summary><b>Le tiroir</b><small>${n_(l.length,'décoration')} en tout</small></summary><div>${l.map(d=>bouton(d.id,g[d.id].n,'rangee')).join('')}</div></details>`:''}
  <p class="doux2">${reste?`${n_(reste,'décoration')} encore à obtenir. Motif confidentiel.`:'Il ne reste rien à vous remettre. Le Service a fermé le guichet.'}</p>
  <details class="changeportrait"><summary>Changer de portrait</summary>${choix('Changer de portrait')}</details>`}
const jour=t=>new Date(t).toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'});
/* La fiche d'une décoration, avec de quoi la porter ou la ranger. */
function detail(id,g,r){const d=PAR[id],x=g[id];if(!d||!x)return'';const p=portees(g,r.portes),porte=p.includes(id),plein=!porte&&p.length>=MAX;
  return`<div class="detail">${medaille(id,x.n)}<h2 id="dectitre">${d.nom}</h2><p class="citation">« ${d.cit} »</p><p><b>Motif :</b> ${d.quoi(d.paliers[x.n-1])}.${d.genre==='fait'&&x.fois>1?` Obtenue ${x.fois} fois.`:''}</p><p>${d.ou==='beret'?'Décerné':'Décernée'} le ${jour(x.quand)}.</p></div>
  ${d.ou==='veste'?`<button data-porter="${id}"${plein?' disabled':''}>${porte?'Ranger dans le tiroir':'Porter sur la veste'}</button>${plein?'<p class="doux">La veste est pleine. Rangez d\'abord une autre médaille.</p>':''}`:''}`}
/* La décoration d'un autre : son nom et sa citation, jamais le motif. */
const citation=(id,n)=>PAR[id]?`<div class="detail">${medaille(id,n)}<h2 id="dectitre">${PAR[id].nom}</h2><p class="citation">«\u00a0${PAR[id].cit}\u00a0»</p></div>`:'';
/* Porter ou ranger : rend la nouvelle liste. */
const bascule=(id,g,choix)=>{const p=portees(g,choix);return p.includes(id)?p.filter(x=>x!==id):p.length<MAX?[...p,id]:p};
/* Annonce de fin de partie : une seule décoration, tampon compris ; deux coups pour le Grand Collier. */
const annonce=(l,g,tampon)=>{if(!l.length)return'';const d=l[0];return`<div class="remise"><div>${medaille(d.id,g[d.id].n)}</div><div><small>${g[d.id].n>1?'Agrafe supplémentaire':'Décoration accordée'}</small><h3>${d.nom}</h3><p>« ${d.cit} »</p>${l.length>1?`<small>${l.length>2?`Et ${l.length-1} autres, à voir`:'Et une autre, à voir'} dans votre dossier.</small>`:''}</div>${['deco',...(d.ou==='cou'?['deco2']:[])].map(tampon).join('')}</div>`};

/* ---------- réglages relus ou réunis ---------- */
const neuf=()=>({portrait:null,portes:null,acquis:{},maj:0});
const propre=x=>{const r=neuf();if(!x||typeof x!=='object')return r;if(PORTRAITS.includes(x.portrait))r.portrait=x.portrait;if(Array.isArray(x.portes))r.portes=[...new Set(x.portes)].filter(id=>PAR[id]&&PAR[id].ou==='veste').slice(0,MAX);
  if(x.acquis&&typeof x.acquis==='object')for(const d of DECOS)if(d.lu&&Number.isFinite(x.acquis[d.id]))r.acquis[d.id]=x.acquis[d.id];if(Number.isFinite(x.maj))r.maj=x.maj;return r};
/* Le choix le plus récent l'emporte, et une médaille notée d'un côté l'est partout. */
const reunit=(a,b)=>{a=propre(a);b=propre(b);const[v,w]=a.maj>=b.maj?[a,b]:[b,a];return{portrait:v.portrait||w.portrait,portes:v.portes,acquis:Object.assign({},w.acquis,v.acquis),maj:v.maj}};

const R={DECOS,MAX,carte,propreCarte,dessine,galerie,citation,calcule,aNoter,nouvelles,portees,beret,range,page,detail,bascule,annonce,propre,reunit};
if(typeof module!=='undefined')module.exports=R;else racine.Carriere=R;
})(typeof window!=='undefined'?window:globalThis);
