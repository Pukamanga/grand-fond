/* Règles du jeu, sans affichage ni réseau. Un seul appareil (l'hôte) fait tourner ce moteur. */
(function(racine){
const NB=15,LET='ABCDEFGHIJKLMNO',COQUE=4;
/* Part des surfaces où le Général appelle au lieu du tracé, et secondes de chant juste à cumuler. */
const APPEL=.2,CHANT=15,DISCOURS=1;
/* Largeur de la bande à suivre au doigt en surface, trait compris (il en occupe 9). */
const BANDE=28;
const DIR={N:[0,-1,'nord'],E:[1,0,'est'],S:[0,1,'sud'],O:[-1,0,'ouest']};
const SYS={mine:{nom:'Mine',type:'arme',qui:'capitaine'},torpille:{nom:'Torpille',type:'arme',qui:'capitaine'},drone:{nom:'Drone',type:'detec',qui:'second'},sonar:{nom:'Sonar',type:'detec',qui:'second'},silence:{nom:'Silence',type:'spec',qui:'capitaine'},scenario:{nom:'Scénario',type:'spec',qui:'capitaine'}};
const TYPES={arme:'Mine et torpille',detec:'Drone et sonar',spec:'Silence et scénario',rad:'Radiation'};
/* Carte du mécano, la même pour toutes les parties : cap, type, circuit, colonne et rangée dans le panneau. */
const CARTE=[['O','arme','A',0,0],['O','spec','A',2,0],['O','detec','A',2,1],['O','detec','',0,2],['O','rad','',1,2],['O','rad','',2,2],['N','spec','B',0,0],['N','arme','B',0,1],['N','spec','B',2,1],['N','detec','',0,2],['N','arme','',1,2],['N','rad','',2,2],['S','detec','C',0,0],['S','spec','C',0,1],['S','arme','C',2,1],['S','arme','',0,2],['S','rad','',1,2],['S','spec','',2,2],['E','detec','B',0,0],['E','spec','C',0,1],['E','arme','A',2,1],['E','rad','',0,2],['E','detec','',1,2],['E','rad','',2,2]].map(([cap,t,c,x,y])=>({cap,t,c,p:[x,y]}));
/* Conduits (v), manchons (m : x, y, angle) et plaques, dans un cadre de 340 sur 491. */
const PLAN={voies:{
  A:{v:'M40 193H140V243M40 193C18 193 8 200 8 220V262Q8 277 23 277H317Q332 277 332 262V260C332 248 322 243 300 243',m:[[90,193,0],[8,236,90],[84,277,0],[262,277,0]]},
  B:{v:'M220 86H120V36C126 12 142 10 160 10H234Q252 10 252 28V146C252 174 200 158 200 193',m:[[170,86,0],[205,10,0],[252,118,90]]},
  C:{v:'M120 367V417H220V366C220 330 170 344 170 312V268C170 250 182 243 200 243',m:[[170,417,0],[220,378,90]]}},
  noms:{N:[196,38],O:[62,243],E:[268,193],S:[168,364]}};
/* Extension « équipements spéciaux » (g.ext) : chaque équipe en choisit un, qui remplace le système scénario. lent : 6 crans au lieu de 4.
   vise : il se lance sur une case ; choix : il se lance sur un système (les nôtres pour Ulysse, ceux d'en face pour Trident). */
const EQUIP={
  kraken:{nom:'Missile Kraken',court:'Kraken',vise:true,dit:'1 dégât sur la case de votre choix, où que ce soit, et jamais à côté. Livré en recommandé.'},
  asgard:{nom:'Torpille Asgard',court:'Asgard',vise:true,dit:'Jusqu\'à 6 cases, tout droit. 2 dégâts, dessus comme à côté. C\'est une ficelle, bien cuite.'},
  kaos:{nom:'Mine Kaos',court:'Kaos',lent:true,vise:true,dit:'Se largue comme une mine. Elle frappe toute sa ligne et toute sa colonne, jusqu\'aux îles : 1 dégât. Tous les services sont concernés.'},
  trident:{nom:'Piratage Trident',court:'Trident',lent:true,choix:['mine','torpille','drone','sonar'],dit:'Vide une jauge ennemie, une seule fois par système. C\'est une fourchette, mais branchée.'},
  minos:{nom:'Contre-mesures Minos',court:'Minos',lent:true,dit:'Annule une attaque ennemie, juste après son annonce. Le Service ouvre le parapluie.'},
  ulysse:{nom:'Réparation Ulysse',court:'Ulysse',lent:true,choix:['mine','torpille','drone','sonar','silence'],dit:'Répare 1 dégât et met un autre système hors service, pour toujours. Le ruban adhésif est fourni.'}};
const RAPIDE=4,LENT=6;
const TAILLES={mine:3,torpille:3,drone:4,sonar:3,silence:6,scenario:4};

const nom=p=>LET[p[0]]+(p[1]+1);
const surCarte=p=>Array.isArray(p)&&p.length===2&&p.every(v=>Number.isInteger(v)&&v>=0&&v<NB);
/* ---------- carte à l'écran : la mer est dans l'appli (g.mer), qui connaît donc routes, mines et positions ----------
   Contre l'automate, tout passe par l'écran (strict). Entre deux équipes, chacune choisit : g.num dit lesquelles ont la carte numérique, les autres jouent sur papier.
   Une équipe numérique garde les règles de la table : caps à la voix, planches libres. L'appli suit seulement sa route et répond à sa place quand elle sait. */
const strict=g=>!!g.mer&&!g.num,numerique=(g,e)=>!!g.mer&&(!g.num||!!g.num[e]);
const memes=(a,b)=>a[0]===b[0]&&a[1]===b[1],dedans=(l,p)=>l.some(q=>memes(q,p));
const enMer=(g,p)=>surCarte(p)&&g.mer.iles[p[1]][p[0]]!=='#';
const secteur=p=>Math.floor(p[1]/5)*3+Math.floor(p[0]/5)+1;
const ecart=(a,b)=>Math.max(Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1])),trajet=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1]);
const souffle=(a,b)=>Math.max(0,2-ecart(a,b)); // 2 dessus, 1 à côté même en diagonale, 0 plus loin
const pas=(p,d,n=1)=>[p[0]+DIR[d][0]*n,p[1]+DIR[d][1]*n];
/* Une explosion : {k: genre, p: case, e: équipe d'où elle vient}. Dégâts pour un sous-marin en q, et cases où elle fait sauter les mines. */
const BOUMS={torpille:'Torpille',mine:'Mine',kraken:'Kraken',asgard:'Asgard',kaos:'Mine Kaos'};
/* Dégâts qu'un capitaine sur papier peut annoncer, selon l'explosion. */
const VALEURS={torpille:[2,1,0],mine:[2,1,0],kraken:[1,0],asgard:[2,0],kaos:[1,0]};
/* Cases frappées par une mine Kaos : sa ligne et sa colonne, jusqu'aux îles. */
const mouillee=(g,p)=>surCarte(p)&&(!g.mer||enMer(g,p));
const onde=(g,p)=>{const l=[p];for(const d in DIR)for(let n=1;;n++){const q=pas(p,d,n);if(!mouillee(g,q))break;l.push(q)}return l};
const coupPorte=(g,b,q)=>b.k==='kraken'?+memes(q,b.p):b.k==='asgard'?(ecart(q,b.p)<=1?2:0):b.k==='kaos'?+dedans(onde(g,b.p),q):souffle(q,b.p);
const atteint=(g,b,q)=>b.k==='kraken'?memes(q,b.p):b.k==='kaos'?dedans(onde(g,b.p),q):ecart(q,b.p)<=1;
/* Mines à l'eau d'une équipe, classiques et Kaos. */
const mines=(g,e)=>g.eq[e].mouille.map(p=>({k:'mine',p,e})).concat(g.eq[e].kaos.map(p=>({k:'kaos',p,e})));
/* Réaction en chaîne : toute mine atteinte saute à son tour, quel que soit son camp. La première explosion vient en tête. */
const reaction=(g,b,reste=mines(g,0).concat(mines(g,1)))=>{const l=[b];
  for(let i=0;i<l.length;i++)for(let j=0;j<reste.length;)if(atteint(g,l[i],reste[j].p))l.push(reste.splice(j,1)[0]);else j++;
  return l};
/* Cases qu'une torpille atteint depuis p : 4 au plus, sans diagonale ni île à traverser. Sans carte à l'écran, les îles sont inconnues. */
const portee=(g,p)=>{const vu=new Set([String(p)]),l=[];let f=[p];for(let n=0;n<4;n++){const s=[];for(const q of f)for(const d in DIR){const r=pas(q,d);if(!surCarte(r)||g.mer&&!enMer(g,r)||vu.has(String(r)))continue;vu.add(String(r));s.push(r);l.push(r)}f=s}return l};
/* Cases d'une torpille Asgard : 6 au plus, tout droit, sans passer d'île. */
const droit=(g,p)=>Object.keys(DIR).flatMap(d=>{const l=[];for(let n=1;n<=6;n++){const q=pas(p,d,n);if(!mouillee(g,q))break;l.push(q)}return l});
/* Un sous-marin ne repasse ni sur sa route, ni sur une de ses propres mines. */
const libre=(g,t,p)=>enMer(g,p)&&!dedans(t.route,p)&&!dedans(t.mouille,p)&&!dedans(t.kaos,p);
/* Ce que le capitaine peut viser depuis sa case. */
const cibles=(g,t,k)=>{const l=[];if(k==='scenario')k=t.eqp==='kaos'?'mine':t.eqp;if(k==='saute')return t.mouille.concat(t.kaos);if(k==='asgard')return droit(g,t.pos);if(k==='torpille')return portee(g,t.pos);
  if(k==='silence'){l.push(t.pos);for(const d in DIR)for(let n=1;n<=4;n++){const p=pas(t.pos,d,n);if(!libre(g,t,p))break;l.push(p)}return l}
  for(let y=0;y<NB;y++)for(let x=0;x<NB;x++){const p=[x,y];if(!enMer(g,p))continue;
    if(k==='mine'?ecart(p,t.pos)===1&&libre(g,t,p):k==='depart'||k==='kraken')l.push(p)}
  return l};
const caps=(g,t)=>t.pos?Object.keys(DIR).filter(d=>{const p=pas(t.pos,d);return libre(g,t,p)}):[];
const vrai=(i,p)=>i.k==='ligne'?i.v===p[1]+1:i.k==='colonne'?i.v===LET[p[0]]:i.v===secteur(p);
/* Au tour par tour, l'équipage attend que l'automate ait rendu ses caps. */
const tourIA=(g,e)=>!!g.ia&&!e&&!g.ia.rythme&&g.ia.credit>0;
const VERS={N:'au nord',E:'à l\'est',S:'au sud',O:'à l\'ouest'};
const unSecteur=s=>Number.isInteger(s)&&s>=1&&s<=9;
/* Comme sur la table, l'appli ne connaît ni la route ni la position : les caps se disent à voix haute et les capitaines répondent eux-mêmes.
   Seules les mines sont notées, case par case et pour leur équipe seulement : il le faut pour les réactions en chaîne. */
const equipe=()=>({jauge:{mine:0,torpille:0,drone:0,sonar:0,silence:0,scenario:0},barre:[],dose:[],du:0,mines:0,mouille:[],kaos:[],eqp:null,pirate:[],hs:[],bloque:0,coque:COQUE,secu:0,appel:null,pret:false,suit:{s:false,m:false}});
/* Compteurs du rapport de fin, par équipe. Ils restent secrets jusqu'au naufrage. */
const COMPTES=['caps','torpille','mine','saute','chaine','drone','sonar','silence','scenario','repare','vus','touches','infliges','soi','tot','panne','crans','barres','pannes','circuits','doses','avaries','surfaces','rates','appels','chant'];
const compteurs=()=>Object.fromEntries(COMPTES.map(k=>[k,0]));
/* Entre deux actions, on ne compte pas plus de dix minutes : une partie reprise plus tard ne dure pas toute la nuit. */
const PAUSE=6e5;
/* Secondes entre deux explosions d'une même réaction. */
const ECHO=.8,CALME=10900;
const nouvelle=(o={})=>{const g=({v:7,id:o.id,phase:'depart',cases:o.cases||CARTE,plan:o.plan||PLAN,tailles:Object.assign({},TAILLES,o.tailles),eq:[equipe(),equipe()],gel:null,gagnant:null,temps:0,vu:0,stat:[compteurs(),compteurs()],degats:[],appel:o.appel===undefined?APPEL:o.appel,oreille:o.oreille||'normale',bande:o.bande||BANDE});
  if(o.ext)g.ext=true;
  if(o.mer){g.mer=o.mer;if(o.num&&!o.ia)g.num=o.num.map(Boolean);for(const t of g.eq)Object.assign(t,{pos:null,route:[],trace:[],muets:[],ordre:null,fait:{},retour:0})}
  /* coups : tout ce qui s'est joué, avec les positions, quand les deux équipes ont la carte à l'écran, automate compris (il n'y regarde pas). Secret jusqu'au naufrage, puis gardé dans les dossiers. */
  if(g.mer&&(!g.num||g.num.every(Boolean)))g.coups=[];
  /* journal : ce que tout le monde entend. L'automate ne joue qu'avec ça. credit : caps qu'il doit encore à sa montre, au tour par tour. */
  if(o.ia)g.ia={niveau:o.ia.niveau,rythme:o.ia.rythme,journal:[],credit:0,quand:0,cap:0};
  return g};

/* Crans à remplir, et nom du système : l'équipement choisi prend la place du scénario. */
const taille=(g,t,k)=>g.ext&&k==='scenario'&&t.eqp?(EQUIP[t.eqp].lent?LENT:RAPIDE):g.tailles[k];
const nomSys=(t,k)=>k==='scenario'&&t.eqp?EQUIP[t.eqp].nom:SYS[k].nom;
const enPanne=(g,t,type)=>g.cases.some((z,i)=>z.t===type&&t.barre.includes(i));
/* Le capitaine et le second ne sont pas prévenus d'une panne : elle se demande au mécano, ou se découvre à ses dépens. */
const calme=(g,e)=>g.phase==='jeu'&&!g.gel&&!g.eq[e].secu;
/* Le capitaine lance tous les systèmes ; le second, le drone et le sonar seulement. */
const peut=(role,k)=>!!SYS[k]&&(role==='capitaine'||SYS[k].qui===role);
/* bloque : nombre de déplacements à jouer (second et mécano) avant de pouvoir lancer un autre système. */
const dispo=(g,e,k)=>{const t=g.eq[e];return calme(g,e)&&!t.bloque&&!!SYS[k]&&!t.hs.includes(k)&&t.jauge[k]>=taille(g,t,k)};
/* Ce que barrer la case i terminerait : 'radiation', 'panneau', 'circuit' ou null. */
const complete=(cases,barre,i)=>{const z=cases[i],tous=f=>cases.every((q,j)=>!f(q)||j===i||barre.includes(j));
  return z.t==='rad'&&tous(q=>q.t==='rad')?'radiation':tous(q=>q.cap===z.cap)?'panneau':z.c&&tous(q=>q.c===z.c)?'circuit':null};
const attendu=(g,e)=>{const l=g.gel;return!!l&&(l.t==='boum'?l.rep[e]===null:l.cible===e)};

/* Chaque effet : {e: équipe concernée, a: 'salle' | 'oreille' | 'texte', ...}
   'salle' = bruit dans la salle de e ; 'oreille' = bruit dans le casque de l'oreille d'or de e ; 'texte' = message à toute l'équipe e.
   Avec r, l'effet ne va qu'au téléphone de ce poste. */
function joue(g,e,role,act){
  const t=g.eq[e],a=1-e,fx=[],dur=strict(g),carte=numerique(g,e);
  const h=Date.now();if(g.phase==='jeu'&&g.stat)g.temps+=Math.max(0,Math.min(PAUSE,h-g.vu));g.vu=h;
  const note=(q,k,n=1)=>{if(g.stat)g.stat[q][k]+=n}; // une partie commencée avant les statistiques n'en a pas
  const archive=x=>{if(g.stat&&(x.n[0]||x.n[1]))g.degats.push(Object.assign({m:g.temps},x))};
  /* q : l'équipe qui joue. Hors des déplacements, on note aussi où étaient les deux sous-marins. */
  const coup=(q,k,x)=>{if(g.coups)g.coups.push(Object.assign({m:g.temps,e:q,k},x))},ou=()=>({o:g.eq.map(v=>v.pos)});
  const non=m=>({erreur:m,fx:[]});
  const salle=(son,ret)=>fx.push({e,a:'salle',son,ret});
  const oreille=(son,x)=>fx.push(Object.assign({e:a,a:'oreille',son},x));
  const dit=(q,texte)=>fx.push({e:q,a:'texte',texte});
  /* Un repère à poser sur la feuille de l'oreille d'or de q, là où en est la route ennemie. */
  const marque=(q,x)=>fx.push(Object.assign({e:q,a:'marque',r:'oreille'},x));
  const mecano=(son,texte,ret)=>{if(son)fx.push({e,a:'salle',son,ret,r:'mecano'});if(texte)fx.push({e,a:'texte',texte,r:'mecano'})};
  const public_=(x,q=e)=>{if(!g.ia)return;g.ia.journal.push(Object.assign({e:q},x));if(q!==e)return;const c=x.t==='avance'?1:x.t==='surface'?3:0;if(c)g.ia.credit=Math.min(4,g.ia.credit+(e?(x.t==='avance'?0:-3):c));if(!e&&g.ia.credit<2)g.ia.quand=Math.max(g.ia.quand,h+1900)};
  const vide=()=>{t.barre=[];t.dose=[]};
  /* Rend les points de coque vraiment perdus : le coup de grâce peut en annoncer plus qu'il n'en reste. */
  const degat=(q,n)=>{if(!n)return 0;const v=g.eq[q];n=Math.min(n,v.coque);v.coque-=n;fx.push({e:1-q,a:'oreille',son:'craque',ret:.8});return n};
  const bilan=(ret=0)=>{const m=[0,1].filter(q=>!g.eq[q].coque);if(m.length){g.phase='fin';g.gel=null;g.gagnant=m.length===2?-1:1-m[0];
    for(const q of[0,1])fx.push(q===g.gagnant?{e:q,a:'salle',son:'fanfare',ret:ret+2.6}:{e:q,a:'salle',son:'aquarium',ret:ret+2.6})}};
  /* Tout s'arrête jusqu'à la réponse des deux capitaines. */
  const ANNONCES={torpille:p=>[`Torpille vers ${p}. Tout s'arrête.`,`STOP ! L'ennemi tire une torpille en ${p}.`],mine:p=>[`Mine déclenchée en ${p}.`,`STOP ! Une mine ennemie saute en ${p}.`],kraken:p=>[`Missile Kraken vers ${p}. Tout s'arrête.`,`STOP ! L'ennemi tire un missile Kraken en ${p}.`],
    asgard:p=>[`Torpille Asgard vers ${p}. Tout s'arrête.`,`STOP ! L'ennemi tire une torpille Asgard en ${p}.`],kaos:p=>[`Mine Kaos déclenchée en ${p}.`,`STOP ! Une mine Kaos ennemie saute en ${p} : sa ligne et sa colonne sont frappées.`]};
  /* La case visée devient publique. D'où est parti un tir, l'oreille d'or d'en face peut le déduire pour une torpille. */
  const revele=b=>{public_({t:b.k==='mine'||b.k==='kaos'?'declenche':b.k,p:b.p},b.e);if(b.k==='torpille'||b.k==='asgard')marque(1-b.e,{k:b.k,p:b.p})};
  /* Asgard : l'alléluia est complet si le tir touche un sous-marin, coupé sinon. Une équipe visée sur papier laisse le doute : il est complet. */
  const perdu=b=>b.k==='asgard'&&numerique(g,1-b.e)&&!reaction(g,b).some(c=>[0,1].some(q=>numerique(g,q)&&coupPorte(g,c,g.eq[q].pos)));
  const minos=()=>!!g.ext&&g.eq[a].eqp==='minos'&&!g.eq[a].secu;
  /* Une équipe équipée de Minos entend une annonce calme de 11 s (CALME), les autres « Torpille en approche ! ». L'attaque attend la fin de l'annonce. */
  const annonce=(b,vite)=>{const chant=Math.max(b.tir+(vite?CALME:7700),h);revele(b);if(vite&&b.k==='asgard')for(const q of[0,1])fx.push({e:q,a:'salle',son:perdu(b)?'alleluiacourt':'alleluia',ret:(chant-h)/1000});
    g.gel={t:'boum',par:b.e,quoi:BOUMS[b.k],p:b.p,boums:reaction(g,b),rep:[null,null],vite,tir:b.tir,chant,perdu:perdu(b)};ANNONCES[b.k](nom(b.p)).forEach((x,i)=>dit(i?1-b.e:b.e,x))};
  /* Une équipe équipée de Minos a quelques secondes pour réagir, avant que la case soit dite. L'attente a lieu même si sa jauge est vide, sinon elle la trahirait. */
  const attaque=b=>{b.tir=h;if(!minos())return annonce(b);g.gel={t:'contre',par:e,cible:a,quoi:BOUMS[b.k],b};
    dit(e,`${BOUMS[b.k]} en ${nom(b.p)} : ne dites pas encore la case. L'ennemi peut sortir Minos.`);dit(a,`STOP ! L'ennemi attaque : ${BOUMS[b.k]}. Contre-mesure ?`)};
  const retire=b=>{const v=g.eq[b.e];for(const l of['mouille','kaos'])v[l]=v[l].filter(m=>!memes(m,b.p));v.mines=v.mouille.length+v.kaos.length};
  /* Lancement manqué : rien ne part, et le mécano doit cocher une radiation de son choix. */
  const manque=(k,quoi)=>{const n=nomSys(t,k);t.du=1;note(e,quoi);coup(e,'rate',Object.assign({s:k,quoi},k==='scenario'&&t.eqp&&{x:t.eqp}));salle('rate');return n};
  /* Le second et le mécano ont tous deux joué : le sous-marin avance. */
  const avance=q=>{t.suit[q]=true;if(t.suit.s&&t.suit.m){t.suit={s:false,m:false};if(g.mer)t.ordre=null;public_({t:'avance'});note(e,'caps');if(t.bloque)t.bloque--;salle('helice',.9);oreille('helice',{ret:.9})}};
  /* « Y'a pot ! » : bonne nouvelle pour l'équipe q, une fois les autres bruits passés. Jamais quand la partie est finie. */
  const pot=(q,ret,r,son='pot')=>{if(g.phase==='jeu')fx.push(Object.assign({e:q,a:'salle',son,ret},r&&{r}))};
  /* « Y'a pas pot ! » : mauvaise nouvelle sans dégât. Un dégât déclenche directement l'alarme générale, ou l'aquarium si on a coulé.
     Le Général au téléphone écoute le chant : dans ce cas, l'alarme est la courte. */
  const pasPot=(q,ret,son='paspot')=>{if(g.gagnant!==q)fx.push({e:q,a:'salle',son,ret})};
  const alerte=(q,ret)=>{if(g.phase==='jeu')fx.push({e:q,a:'salle',son:g.eq[q].appel?'alarme':'alerte',ret})};
  /* Le sous-marin avance sur la carte ; si toutes les jauges sont pleines, le second n'a rien à faire. */
  const avanceVers=(d,n)=>{for(let i=0;i<n;i++){t.pos=pas(t.pos,d);t.route.push(t.pos);t.trace.push(t.pos)}if(!dur)return;t.fait={};t.suit={s:Object.keys(SYS).every(k=>k==='scenario'&&!g.ext||t.hs.includes(k)||t.jauge[k]>=taille(g,t,k)),m:false}};
  const plonge=quoi=>{vide();coup(e,'plonge');salle('ballast',.8);oreille('ballast',{ret:.8});dit(e,quoi+', pannes effacées. Plongée !');dit(a,'L\'ennemi replonge.');pot(e,3.4)};
  const avarie=fini=>{vide();salle('degat');const n=[0,0];n[e]=degat(e,1);note(e,'avaries',n[e]);archive({quoi:fini,n});coup(e,'avarie',{quoi:fini});dit(e,'Avarie aux machines : 1 dégât.');mecano('',(fini==='radiation'?'Toutes les radiations sont barrées':'Un panneau est entièrement barré')+' : 1 dégât. La planche est effacée.');dit(a,'L\'ennemi subit 1 dégât.');bilan();pot(a,.3);alerte(e,2.3)};
  if(g.phase==='fin')return non('La partie est finie.');

  if(g.phase==='depart'){
    if(role!=='capitaine'||act.t!=='pret')return non('On attend que les deux capitaines soient prêts.');
    if(t.pret)return non('On attend l\'autre équipe.');
    if(g.ext&&!Object.hasOwn(EQUIP,act.eqp))return non('Choisissez d\'abord votre équipement spécial.');
    if(carte){if(!enMer(g,act.p))return non('Choisissez une case en mer.');t.pos=act.p;t.route=[act.p];t.trace=[act.p];coup(e,'depart',{p:act.p})}
    t.pret=true;if(g.ext){t.eqp=act.eqp;coup(e,'equipe',{x:t.eqp})}
    if(g.eq[a].pret){g.phase='jeu';for(const q of[0,1]){dit(q,g.ext?`Plongée ! Équipement ennemi : ${EQUIP[g.eq[1-q].eqp].court}. Le vôtre : ${EQUIP[g.eq[q].eqp].court}.`:'Plongée ! La partie commence.');fx.push({e:q,a:'salle',son:'ballast'});if(g.ext)fx.push({e:q,a:'salle',son:'equipements',ret:1.6})}}
    else{dit(e,g.ext?`Sous-marin équipé : ${EQUIP[t.eqp].court}. On attend l'autre équipe.`:'Prêts. On attend l\'autre équipe.');dit(a,'L\'autre équipe est prête.')}
    return{fx}}

  /* Après un lancement raté, le mécano doit d'abord cocher sa radiation. */
  if(t.du&&['systeme','saute','surface',dur&&'cap'].includes(act.t))return non('Le mécano doit d\'abord cocher une radiation.');

  /* STOP : tout le monde lève son feutre jusqu'à la réponse. */
  if(g.gel&&['jauge','barre','gomme','secu','echec'].includes(act.t))return non('STOP : on lève les feutres jusqu\'à la réponse.');

  switch(act.t){
  /* ---------- carte à l'écran : le cap se touche. Contre l'automate, l'appli le prononce ; entre équipes, le capitaine le dit lui-même et peut corriger une erreur de doigt ---------- */
  case'cap':{
    if(!carte)return non('Les caps se disent à voix haute.');
    if(role!=='capitaine')return non('Seul le capitaine donne les caps.');
    if(t.secu)return non('Impossible en surface.');if(g.gel)return non('Attendez la réponse en cours.');
    if(t.ordre)return non('Attendez les deux OK avant le prochain cap.');
    if(tourIA(g,e))return non('Un instant : c\'est à l\'automate de donner un cap.');
    if(!DIR[act.d]||!caps(g,t).includes(act.d))return non('Route impossible de ce côté.');
    avanceVers(act.d,1);coup(e,'cap',{d:act.d,p:t.pos});if(!dur){t.retour=(t.retour||0)+1;break}t.ordre=act.d;public_({t:'cap',d:act.d});
    salle('cap-'+act.d);oreille('',{voix:'auto-'+act.d});dit(e,`Nous mettons le cap ${VERS[act.d]}.`);break}
  case'retour':{
    if(role!=='capitaine'||dur||!carte||!t.retour||t.secu)return non('Aucun cap à corriger.');if(g.gel)return non('Attendez la réponse en cours.');
    t.retour--;t.route.pop();t.trace.pop();t.pos=t.route[t.route.length-1];
    if(g.coups){const i=g.coups.map(c=>c.k==='cap'&&c.e===e).lastIndexOf(true);if(i>=0)g.coups.splice(i,1)}break}
  /* ---------- planches, libres hors STOP et surface ---------- */
  case'jauge':{
    if(role!=='second')return non('Seul le second coche les jauges.');
    if(t.secu)return non('En surface : les jauges attendent la plongée.');
    if(dur){if(act.k==='scenario'&&!g.ext)return non('Pas de scénario contre l\'automate.');if(!t.ordre)return non('Attendez le prochain cap.');if(t.suit.s)return non('Une seule jauge par cap.')}
    if(t.hs.includes(act.k))return non('Ce système est hors service.');
    if(!SYS[act.k]||t.jauge[act.k]>=taille(g,t,act.k))return non('Cette jauge est pleine.');
    t.jauge[act.k]++;if(dur)t.fait.s=act.k;note(e,'crans');salle('oks');oreille('oks');avance('s');
    if(t.jauge[act.k]===taille(g,t,act.k))fx.push({e,a:'texte',texte:`${nomSys(t,act.k)} : prêt.`,r:'second'});
    if(dur&&t.jauge[act.k]===taille(g,t,act.k)){oreille('charge',{ret:1.2});oreille('',{voix:'pret-'+(act.k==='scenario'?t.eqp:act.k),ret:2})} // contre l'automate, l'oreille ennemie l'entend et rien ne s'écrit ; entre joueurs, ça se dit de vive voix
    break}
  case'barre':{
    if(role!=='mecano')return non('Seul le mécano barre un symbole.');
    if(t.secu)return non('En surface : sécurisez d\'abord les 4 sections.');
    const z=g.cases[act.i];if(!z||t.barre.includes(act.i))return non('Ce symbole est déjà barré.');
    if(t.du&&z.t!=='rad')return non('Dose à prendre : cochez d\'abord une radiation, dans le panneau de votre choix.');
    if(dur&&!t.du){if(!t.ordre)return non('Attendez le prochain cap.');if(t.suit.m)return non('Un seul symbole par cap.');if(DIR[t.ordre]&&z.cap!==t.ordre)return non(`Cap ${VERS[t.ordre]} : barrez un symbole du panneau ${DIR[t.ordre][2]}.`);t.fait.m=act.i}
    const avant=enPanne(g,t,z.t),fini=complete(g.cases,t.barre,act.i);
    note(e,'barres');
    if(t.du){t.du=0;note(e,'doses');t.barre.push(act.i);t.dose.push(act.i);mecano('geiger','Radiation cochée. Vous pouvez reprendre.',.2);if(fini)avarie(fini);break} // l'ennemi n'entend rien, ce n'est pas un cap
    t.barre.push(act.i);salle('okm');oreille('okm');avance('m');
    if(!avant&&z.t!=='rad')note(e,'pannes');
    if(fini==='circuit'){note(e,'circuits');t.barre=t.barre.filter(j=>g.cases[j].c!==z.c);mecano('cle','Circuit complet : il se répare tout seul.',.6);pot(e,2.1,'mecano')}
    else if(fini)avarie(fini);
    else if(!avant&&z.t!=='rad')mecano('fuite',`${TYPES[z.t]} : en panne. Prévenez le second et le capitaine.`,.4);
    break}
  case'gomme':{
    if(dur&&(!t.ordre||(role==='second'?t.fait.s!==act.k:t.fait.m!==act.i)))return non('Contre l\'automate, la gomme ne corrige que le cap en cours.');
    if(role==='second'){if(t.secu)return non('En surface : les jauges attendent la plongée.');if(!SYS[act.k]||!t.jauge[act.k])return non('Rien à effacer ici.');t.jauge[act.k]--;note(e,'crans',-1);t.suit.s=false;if(dur)t.fait.s=null}
    else if(role==='mecano'){if(!t.barre.includes(act.i))return non('Rien à effacer ici.');if(t.dose.includes(act.i))return non('Une dose de radiation ne s\'efface pas à la gomme.');const y=g.cases[act.i].t;t.barre=t.barre.filter(j=>j!==act.i);note(e,'barres',-1);if(y!=='rad'&&!enPanne(g,t,y))note(e,'pannes',-1);t.suit.m=false;if(dur)t.fait.m=null}
    else return non('Rien à effacer ici.');
    break}
  case'secu':{
    if(role!=='mecano'||!t.secu)return non('Rien à sécuriser.');
    if(t.appel)return non('Le Général est en ligne : décrochez.');
    t.secu--;salle('cle');oreille('cle');
    if(!t.secu)plonge('Sections sécurisées');
    break}
  /* ---------- appel du Général : étape 0 sonnerie, 1 discours, 2 air joué, 3 chant ; b : place dans l'air, s : secondes justes ---------- */
  case'chant':{
    if(role!=='mecano'||!t.appel)return non('Personne au bout du fil.');
    if(g.gel)break; // STOP : le téléphone du mécano reprendra après la réponse
    if(![0,1,2,3].includes(act.etape)||!(act.b>=-8&&act.b<1000)||!(act.s>=0))return non('Le standard n\'a rien compris.');
    const deja=t.appel.s;t.appel.etape=act.etape;t.appel.b=act.b;t.appel.s=Math.max(deja,Math.min(CHANT,act.s));note(e,'chant',t.appel.s-deja);
    if(t.appel.s>=CHANT){t.appel=null;t.secu=0;plonge('Le Général a raccroché, ému')}
    break}
  case'raccroche':{ // pas de micro, ou pas de voix : le tracé reste possible
    if(role!=='mecano'||!t.appel)return non('Personne au bout du fil.');
    t.appel=null;dit(e,'Ligne coupée. Le Général rappellera. Sécurisez les 4 sections au doigt.');break}

  case'echec':{ // un trait raté : seule la section en cours est à refaire
    if(role!=='mecano'||!t.secu)return non('Rien à sécuriser.');if(t.appel)break;note(e,'rates');break}

  /* ---------- réponses des capitaines ---------- */
  case'degats':{
    if(role!=='capitaine'||!g.gel||g.gel.t!=='boum'||!attendu(g,e))return non('Aucune explosion en attente.');
    const{boums}=g.gel,n=carte?boums.map(b=>coupPorte(g,b,t.pos)):[].concat(act.n);
    if(n.length!==boums.length||!n.every((x,i)=>VALEURS[boums[i].k].includes(x)))return non('Réponse inconnue.');
    g.gel.rep[e]=n;if(g.gel.rep.includes(null))break;
    /* Toute la réaction compte avant de chercher qui a coulé. */
    const{rep:dit_,par,chant,perdu:vide_}=g.gel,rep=dit_.map(l=>l.reduce((x,y)=>x+y,0)),{k:genre,p}=boums[0],quoi=BOUMS[genre],suite=boums.slice(1);g.gel=null;
    /* Asgard : l'alléluia contient déjà une explosion, on n'en rajoute pas. L'alarme part à ses trois quarts, la réplique à sa fin. Une réponse plus rapide le coupe, et l'explosion revient. */
    const dejaBoum=genre==='asgard'&&h>=chant+(vide_?1900:3900)-300;
    boums.forEach((b,i)=>{const r=dit_.map(l=>l[i]);public_({t:'boum',k:b.k,p:b.p,n:r});
      for(const q of[0,1]){if(i||!dejaBoum)fx.push({e:q,a:'salle',son:i===dit_.map(l=>l.findIndex(x=>x))[q]?(rep[q]>1?'degatfort':'degat'):!i&&b.k==='torpille'&&q===par?'impact':'boum',ret:i*ECHO});fx.push({e:q,a:'oreille',son:'boum',ret:i*ECHO})}
      const n=[0,1].map(q=>degat(q,r[q]));note(par,'infliges',n[1-par]);note(par,'soi',n[par]);archive({quoi:BOUMS[b.k],p:b.p,par,n,suite:i>0||undefined});
      coup(par,i?'chaine':b.k==='mine'?'saute':b.k,Object.assign({p:b.p,n,...ou()},i&&{q:b.e},i&&b.k==='kaos'&&{x:'kaos'}));
      if(i){note(b.e,'chaine');retire(b)}
      for(const q of[0,1])if(par===q||r[1-q])marque(q,Object.assign({k:'boum',g:b.k,p:b.p,n:r[1-q]},b.k==='kaos'&&{z:onde(g,b.p)}))});
    if(rep[1-par])note(par,'touches');
    const fin=(suite.length)*ECHO;
    for(const q of[0,1]){const texte=`${quoi} en ${nom(p)}. ${suite.length?`Réaction en chaîne : mine${suite.length>1?'s':''} en ${suite.map(b=>nom(b.p)).join(', ')}. `:''}${rep[q]?`Vous prenez ${rep[q]} dégât${rep[q]>1?'s':''}.`:'Vous n\'avez rien.'} ${rep[1-q]?`L'ennemi en prend ${rep[1-q]}.`:'L\'ennemi n\'a rien.'}`;dit(q,texte);
      const m=suite.filter(b=>b.e===q).map(b=>nom(b.p));if(m.length)fx.push({e:q,a:'texte',texte:`${texte} ${m.length>1?'Vos mines':'Votre mine'} en ${m.join(', ')} ${m.length>1?'ont':'a'} sauté aussi.${numerique(g,q)?'':` Rayez-${m.length>1?'les':'la'} de votre carte.`}`,r:'capitaine'})}
    bilan(fin);
    const cale=(ms,sinon)=>dejaBoum&&!suite.length?Math.max(0,(chant+ms-h)/1000):sinon,replique=cale((vide_?1900:5250)+150,null);
    for(const q of[0,1])if(rep[q])alerte(q,cale(3940,fin+2.3));else if(par===q&&!rep[1-q])pasPot(q,replique??fin+2.3,genre==='torpille'||genre==='asgard'?'tirperdu':'paspot');else if(rep[1-q])pot(q,replique??fin+2);else if(par===1-q)pot(q,replique??fin+2,null,['torpille','kraken','asgard'].includes(genre)?'frole':'pot'); // touché, ou tir perdu ; sinon l'ennemi est touché, ou nous a ratés
    break}
  case'contre':{
    if(role!=='capitaine'||!g.gel||g.gel.t!=='contre'||!attendu(g,e))return non('Aucune attaque à contrer.');
    const{b}=g.gel;if(act.oui!==true){annonce(b,true);break}
    if(t.jauge.scenario<taille(g,t,'scenario')){manque('scenario','tot');mecano('geiger','Minos lancé trop tôt : cochez une radiation, dans le panneau de votre choix.',.5);annonce(b,true);dit(e,`Minos n'était pas prêt : l'attaque passe, en ${nom(b.p)}. Le mécano devra cocher une radiation.`);break}
    t.jauge.scenario=0;
    if(enPanne(g,t,'spec')){manque('scenario','panne');mecano('geiger','Minos lancé en panne : cochez une radiation, dans le panneau de votre choix.',.5);annonce(b,true);dit(e,`Minos : raté, la jauge est perdue. L'attaque passe, en ${nom(b.p)}.`);break}
    g.gel=null;note(e,'scenario');t.bloque=Math.max(t.bloque,1);revele(b);public_({t:'minos'});coup(e,'minos',{p:b.p,x:b.k,...ou()});
    dit(e,`Contre-mesure Minos ! ${BOUMS[b.k]} en ${nom(b.p)} : aucun effet.`);dit(a,`STOP ! Contre-mesure Minos. ${BOUMS[b.k]} en ${nom(b.p)} : aucun effet, et vous ne saurez pas si c'était bien visé.`);/* Chez l'équipe visée, l'annonce va jusqu'à « activez les contre-mesures », puis « Y'a pot ! ». Chez le tireur, « Y'a pas pot ! » attend la fin du son du tir. Une mine n'a pas d'annonce. */
    const arme=b.k!=='mine'&&b.k!=='kaos',dans=ms=>Math.max(.2,(b.tir+ms-h)/1000);if(arme)salle('contremesures',Math.max(0,(b.tir+10800-h)/1000));
    pot(e,arme?dans(CALME+2000):.2);pasPot(a,arme?dans(b.k==='kraken'?5300:7700):.2);break}
  /* En surface, le capitaine peut changer d'équipement : sa jauge repart de zéro. L'ennemi en est prévenu. */
  case'equipe':{
    if(!g.ext||role!=='capitaine')return non('Seul le capitaine choisit l\'équipement.');
    if(!t.secu)return non('L\'équipement ne se change qu\'en surface.');if(g.gel)return non('Attendez la réponse en cours.');
    if(!Object.hasOwn(EQUIP,act.eqp)||act.eqp===t.eqp)return non('Choisissez un autre équipement.');
    const perdues=t.kaos.length;t.eqp=act.eqp;t.kaos=[];t.mines=t.mouille.length;t.jauge.scenario=0;
    coup(e,'equipe',{x:t.eqp});public_({t:'equipe',x:t.eqp});salle('pret');if(!t.appel)salle('bienmal',.5); // le Général au téléphone écoute le chant : pas de réplique par-dessus
    dit(e,`${EQUIP[t.eqp].court} équipé. Jauge à zéro.${perdues?` Vos mines Kaos sont effacées${carte?'':' : rayez-les de votre carte'}.`:''}`);dit(a,`L'ennemi change d'équipement : ${EQUIP[t.eqp].court}.`);break}
  case'drone':{
    if(role!=='capitaine'||!g.gel||g.gel.t!=='drone'||!attendu(g,e))return non('Aucun drone en attente.');
    const s=g.gel.s,oui=carte?secteur(t.pos)===s:act.oui===true;g.gel=null;public_({t:'vudrone',s,oui});marque(a,{k:'drone',s,oui});if(oui)note(a,'vus');coup(a,'drone',{s,oui,...ou()});
    dit(a,`Drone : l'ennemi ${oui?'est bien':'n\'est pas'} dans le secteur ${s}.`);dit(e,`Réponse au drone envoyée : ${oui?'oui':'non'}.`);pot(oui?a:e,.2,null,oui?'dronevu':'pot');pasPot(oui?e:a,.2);break}
  case'sonar':{
    if(role!=='capitaine'||!g.gel||g.gel.t!=='sonar'||!attendu(g,e))return non('Aucun sonar en attente.');
    const r=act.infos,bon=i=>i&&(i.k==='ligne'?Number.isInteger(i.v)&&i.v>=1&&i.v<=NB:i.k==='colonne'?typeof i.v==='string'&&i.v.length===1&&LET.includes(i.v):i.k==='secteur'&&unSecteur(i.v));
    if(!Array.isArray(r)||r.length!==2||!r.every(bon)||r[0].k===r[1].k)return non('Il faut deux infos de types différents.');
    if(carte&&r.filter(i=>vrai(i,t.pos)).length!==1)return non('Il faut une info vraie et une info fausse.');
    public_({t:'vusonar',infos:r});marque(a,{k:'sonar',infos:r.map(({k,v})=>({k,v}))});if(carte)coup(a,'sonar',{r:(vrai(r[0],t.pos)?r:[r[1],r[0]]).map(({k,v})=>({k,v})),...ou()});const txt=r.map(i=>`${i.k} ${i.v}`).join(', ');g.gel=null;
    dit(a,`Sonar : ${txt}. L'une des deux est fausse.`);dit(e,`Réponse envoyée : ${txt}.`);fx.push({e:a,a:'salle',son:'inepties',ret:.4});break}

  /* ---------- systèmes ---------- */
  case'systeme':{
    const k=act.k,x=g.ext&&k==='scenario'?t.eqp:null,genre=x||k;
    if(!peut(role,k))return non('Ce système n\'est pas à votre poste.');
    if(!calme(g,e))return non(g.gel?'Attendez la réponse en cours.':'Impossible en surface.');
    if(t.hs.includes(k))return non('Ce système est hors service.');
    if(x==='minos')return non('Minos se déclenche quand l\'ennemi attaque.');if(x==='ulysse'&&t.coque===COQUE)return non('La coque est intacte : rien à réparer.');
    if(dur){if(k==='scenario'&&!x)return non('Pas de scénario contre l\'automate.');if(t.ordre)return non('Attendez les deux OK avant de lancer.')}
    if(t.bloque)return non('Un seul système à la fois : donnez d\'abord un cap, puis attendez les deux OK.');
    if(!dispo(g,e,k)){ // lancé trop tôt : la jauge ne bouge pas, mais le capitaine le paie d'une radiation au choix du mécano
      if(role!=='capitaine')return non(`${SYS[k].nom} : pas prêt.`);
      const n=manque(k,'tot');dit(e,`${n} : pas prêt. Le mécano doit cocher une radiation.`);
      mecano('geiger',`${n}, lancement trop tôt : cochez une radiation, dans le panneau de votre choix.`,.5);pasPot(e,1.1);break}
    if((k==='torpille'||k==='mine'||x&&EQUIP[x].vise)&&!mouillee(g,act.p))return non('Choisissez une case en mer.');
    if(x&&EQUIP[x].choix&&!EQUIP[x].choix.includes(act.s))return non('Choisissez un système.');
    if(x==='trident'&&t.pirate.includes(act.s))return non('Vous avez déjà piraté ce système.');if(x==='ulysse'&&t.hs.includes(act.s))return non('Ce système est déjà hors service.');
    if((k==='mine'||x==='kaos')&&dedans(t.mouille.concat(t.kaos),act.p))return non('Vous avez déjà une mine sur cette case.');
    if(k==='drone'&&!unSecteur(act.s))return non('Choisissez un secteur.');
    const place=['torpille','mine','silence'].includes(k)||!!x&&!!EQUIP[x].vise;
    if(carte&&place&&!(surCarte(act.p)&&dedans(cibles(g,t,k),act.p)))return non('Case hors de portée.');
    t.jauge[k]=0;
    if(enPanne(g,t,SYS[k].type)){ // rien ne part, la jauge est perdue et le mécano doit cocher une radiation de son choix
      const n=manque(k,'panne');dit(e,`${n} : raté, la jauge est perdue. Il fallait demander au mécano.`);
      mecano('geiger',`${n}, lancement en panne : cochez une radiation, dans le panneau de votre choix.`,.5);pasPot(e,1.1);break}
    if(!['torpille','kraken','asgard'].includes(genre))public_({t:genre,s:x?act.s:undefined}); // une mine larguée ou un silence ne disent pas où ; un tir, seulement à l'annonce de sa case
    if(['mine','kaos','silence'].includes(genre))marque(a,{k:genre});
    if(carte&&place)t.retour=0; // la route a servi : elle ne se corrige plus
    note(e,k);t.bloque=k==='silence'?2:1; // le silence est lui-même un déplacement : il faut encore un cap après lui
    if(['torpille','kraken','asgard'].includes(genre)){const b={k:genre,p:act.p,e},suite=genre!=='asgard'||minos()?'':perdu(b)?'asgardperdu':'asgard'; // face à Minos, l'alléluia attend la décision : il dirait si le tir va toucher
      salle(genre==='kraken'?'kraken':suite||'torpille');oreille('torpille',genre==='kraken'?{}:{voix:'torp'});fx.push({e:a,a:'salle',son:minos()?'approchecalme':'approche'+suite});attaque(b)}
    if(k==='mine'){t.mouille.push(act.p);t.mines++;if(carte){coup(e,'mine',{p:act.p,...ou()})}salle('chaine');oreille('chaine',{voix:'mine'});dit(e,carte?`STOP ! Mine larguée en ${nom(act.p)}.`:`STOP ! Mine larguée. Notez ${nom(act.p)} sur votre carte.`);dit(a,'STOP ! L\'ennemi a largué une mine.')}
    if(k==='silence'){salle('silence');oreille('silence');if(carte){const n=trajet(act.p,t.pos),d=n?Object.keys(DIR).find(d=>memes(pas(t.pos,d,n),act.p)):'?',de=t.trace.length;coup(e,'silence',{de:t.pos,p:act.p});avanceVers(d,n);for(let i=0;i<n;i++)(t.muets=t.muets||[]).push(de+i);if(dur)t.ordre=d;dit(e,`Silence : ${n?`${n} case${n>1?'s':''} ${VERS[d]}`:'on ne bouge pas'}. Le second et le mécano jouent une fois.`)}
      else dit(e,'STOP ! Silence : 0 à 4 cases en ligne droite, direction montrée du pouce. Le second et le mécano jouent une fois.');dit(a,'STOP ! L\'ennemi passe en silence : 0 à 4 cases en ligne droite.')}
    if(k==='drone'){g.gel={t:'drone',cible:a,s:act.s};salle('ping');oreille('ping');dit(e,`Drone lancé sur le secteur ${act.s}. On attend la réponse.`);dit(a,`STOP ! Drone ennemi sur le secteur ${act.s}.`)}
    if(k==='sonar'){g.gel={t:'sonar',cible:a};salle('sonar');oreille('sonar');dit(e,'Sonar lancé. Le capitaine adverse prépare deux infos.');dit(a,'STOP ! Sonar ennemi. Au capitaine de répondre.')}
    if(x==='kaos'){t.kaos.push(act.p);t.mines++;if(carte)coup(e,'pose',{p:act.p,...ou()});salle('chaine');oreille('chaine',{voix:'mine'});dit(e,`STOP ! Mine Kaos larguée en ${nom(act.p)}.${carte?'':' Notez-la d\'un K sur votre carte.'}`);dit(a,'STOP ! L\'ennemi a largué une mine Kaos.')}
    if(x==='trident'){const s=SYS[act.s].nom.toLowerCase();t.pirate.push(act.s);g.eq[a].jauge[act.s]=0;coup(e,'trident',{s:act.s});salle('pirate');oreille('pirate');fx.push({e:a,a:'salle',son:'pirate'});dit(e,`Piratage Trident : la jauge ${s} de l'ennemi est vidée.`);dit(a,`STOP ! Piratage Trident : votre jauge ${s} est vidée.`);pasPot(a,1.3)}
    if(x==='ulysse'){const s=SYS[act.s].nom;t.hs.push(act.s);t.jauge[act.s]=0;t.coque++;note(e,'repare');archive({quoi:'Réparation Ulysse',n:[0,1].map(q=>q===e?-1:0)});coup(e,'ulysse',{s:act.s});salle('cle');oreille('cle');dit(e,`STOP ! Réparation Ulysse : 1 dégât de moins. ${s} : hors service, pour toujours.`);dit(a,`STOP ! L'ennemi répare 1 dégât avec Ulysse. Chez lui, ${s.toLowerCase()} : hors service pour toujours.`);pot(e,1.8)}
    if(k==='scenario'&&!x){coup(e,'scenario');salle('pret');oreille('pret');dit(e,'STOP ! Scénario déclenché : appliquez l\'effet de votre carte.');dit(a,'STOP ! L\'ennemi déclenche son système scénario.')}
    break}
  case'saute':{
    if(role!=='capitaine')return non('Seul le capitaine fait sauter les mines.');
    if(!t.mines)return non('Vous n\'avez pas de mine à l\'eau.');
    if(t.secu)return non('Impossible en surface.');if(g.gel)return non('Attendez la réponse en cours.');
    if(!surCarte(act.p))return non('Choisissez une case.');
    const b=mines(g,e).find(m=>memes(m.p,act.p));if(!b)return non('Vous n\'avez pas de mine sur cette case.');
    /* Une mine Kaos ne saute pas si le mécano a une panne jaune : elle reste à l'eau. */
    if(b.k==='kaos'&&enPanne(g,t,'spec')){manque('scenario','panne');dit(e,'Mine Kaos : raté, elle reste à l\'eau. Il fallait demander au mécano.');mecano('geiger','Mine Kaos déclenchée en panne : cochez une radiation, dans le panneau de votre choix.',.5);pasPot(e,1.1);break}
    retire(b);note(e,'saute');attaque(b);break}
  case'surface':{
    if(role!=='capitaine')return non('Seul le capitaine ordonne la surface.');
    if(t.secu)return non('Vous êtes déjà en surface.');if(g.gel)return non('Attendez la réponse en cours.');
    if(carte){act={t:'surface',s:secteur(t.pos)};t.ordre=null;t.retour=0;t.route=[t.pos]}
    if(!unSecteur(act.s))return non('Choisissez votre secteur.');
    coup(e,'surface',{s:act.s,...ou()});public_({t:'surface',s:act.s});marque(a,{k:'surface',s:act.s});
    t.secu=4;t.suit={s:false,m:false};t.appel=!(g.ia&&e)&&Math.random()<(g.appel===undefined?APPEL:g.appel)?{etape:0,b:0,s:0,d:Math.floor(Math.random()*DISCOURS)}:null;note(e,'surfaces');if(t.appel)note(e,'appels');salle('ballast');oreille('ballast',{voix:'surf'});
    dit(e,`Surface en secteur ${act.s}. ${carte?'Votre route est effacée':'Effacez votre route'}${t.appel?'. Le téléphone sonne : au mécano de décrocher.':carte?'. Sécurisez les 4 sections.':' et sécurisez les 4 sections.'}`);dit(a,`L'ennemi fait surface dans le secteur ${act.s}.`);pot(a,.3);break}
  default:return non('Action inconnue.')}
  return{fx}}

/* Ce qu'une équipe a le droit de voir, réduit aux postes tenus par l'appareil. */
function vue(g,e,roles){
  const t=g.eq[e],x=g.eq[1-e],l=g.gel,v={phase:g.phase,gagnant:g.gagnant,coque:t.coque,ennemi:g.eq[1-e].coque,secu:t.secu,appel:t.appel||null,exige:g.oreille||'normale',bande:g.bande||BANDE,pret:t.pret,gel:l&&{t:l.t,moi:attendu(g,e),quoi:l.quoi,p:l.p,s:l.s,boums:l.boums&&l.boums.map(({k,p})=>k==='kaos'?{k,p,z:onde(g,p)}:{k,p})}};
  /* L'équipement adverse reste secret jusqu'à la plongée. */
  if(g.ext)Object.assign(v,{ext:true,eqp:t.eqp,eqpEux:g.phase==='depart'?null:x.eqp,hs:t.hs,hsEux:x.hs});
  if(roles.includes('second')||roles.includes('capitaine'))v.bloque=t.bloque;
  if(roles.includes('second')){v.jauge=t.jauge;v.tailles=Object.fromEntries(Object.keys(SYS).map(k=>[k,taille(g,t,k)]));v.pirates=x.pirate;v.dispo={};for(const k in SYS)v.dispo[k]=dispo(g,e,k)}
  if(roles.includes('capitaine')){v.mines=t.mines;v.mouille=t.mouille;v.kaos=t.kaos;v.pirate=t.pirate;v.calme=calme(g,e)}
  if(roles.includes('mecano')){v.barre=t.barre;v.dose=t.dose;v.du=t.du||0;v.cases=g.cases;v.plan=g.plan;v.panne={};for(const y of['arme','detec','spec'])v.panne[y]=enPanne(g,t,y)}
  if(numerique(g,e)){v.mer=g.mer;if(v.gel)v.gel.moi=v.gel.moi&&(l.t==='sonar'||l.t==='contre');
    if(strict(g)){v.ordre=t.ordre;v.reste={s:!!t.ordre&&!t.suit.s,m:!!t.ordre&&!t.suit.m}}
    if(roles.includes('capitaine')){v.pos=t.pos;v.route=t.route;v.tourIA=tourIA(g,e);v.caps=t.ordre||v.tourIA?[]:caps(g,t);v.retour=!!g.num&&!!t.retour&&!t.secu&&!l;v.bouche=!!t.pos&&!caps(g,t).length;v.cibles={};if(!t.pos)v.cibles.depart=cibles(g,t,'depart');else for(const k of['torpille','mine','silence','saute'])v.cibles[k]=cibles(g,t,k);if(g.ext&&t.eqp&&EQUIP[t.eqp].vise)v.cibles.scenario=cibles(g,t,'scenario')}}
  /* Au rapport, on montre la route de chaque équipe qui avait la carte à l'écran. */
  if(g.mer&&g.phase==='fin'&&[0,1].some(q=>numerique(g,q))){v.fond=g.mer;[v.nous,v.eux]=[e,1-e].map(q=>[g.eq[q],numerique(g,q)]).map(([x,oui])=>!oui?null:({pos:x.pos,trace:x.trace,muets:x.muets||[],mouille:x.mouille,kaos:x.kaos}))}
  if(g.phase==='fin'&&g.stat)v.bilan={id:g.id,quand:g.vu,temps:g.temps,nous:g.stat[e],eux:g.stat[1-e],degats:g.degats.map(d=>({m:d.m,quoi:d.quoi,p:d.p,suite:d.suite,nous:d.n[e],eux:d.n[1-e]}))};
  /* Dans les coups, l'équipe 0 est toujours la nôtre. */
  if(v.bilan&&g.coups){const tour=l=>e?[l[1],l[0]]:l;v.bilan.coups=g.coups.map(c=>Object.assign({},c,{m:Math.round(c.m/1000),e:c.e===e?0:1},c.o&&{o:tour(c.o)},c.n&&{n:tour(c.n)},c.q!==undefined&&{q:c.q===e?0:1}))}
  return v}

const M={NB,LET,DIR,SYS,TYPES,CARTE,PLAN,TAILLES,COQUE,CHANT,BANDE,nom,numerique,strict,nouvelle,joue,vue,dispo,peut,complete,enPanne,enMer,secteur,ecart,trajet,portee,souffle,coupPorte,reaction,mines,libre,onde,droit,BOUMS,VALEURS,EQUIP,taille,nomSys,pas,cibles,caps,vrai,VERS};
if(typeof module!=='undefined')module.exports=M;else racine.Moteur=M;
})(typeof window!=='undefined'?window:globalThis);
