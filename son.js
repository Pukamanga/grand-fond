/* Bruitages synthétisés, voix de secours et voix en direct. */
const Son=(()=>{
let ac=null,salle,oreV,oreM,oreHP,casque=false,ambS,ambO,bruit,bal=.45,brute=null,fluxActif=null;
const voix={};
const session=t=>{try{if(navigator.audioSession)navigator.audioSession.type=t}catch(e){}};
/* À appeler depuis un toucher : les navigateurs bloquent le son avant. */
function ouvre(genre='playback'){
  if(ac){if(ac.state!=='running')ac.resume();return}
  session(genre);
  ac=new (window.AudioContext||window.webkitAudioContext)();ac.resume();
  const lim=ac.createDynamicsCompressor();lim.connect(ac.destination);
  salle=ac.createGain();salle.connect(lim);
  bruit=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate);{const d=bruit.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
  const ph=ac.createBiquadFilter(),pb=ac.createBiquadFilter(),rv=ac.createConvolver(),sec=ac.createGain(),mou=ac.createGain();
  ph.type='highpass';ph.frequency.value=150;pb.type='lowpass';pb.frequency.value=1700;pb.Q.value=1.5;
  const ir=ac.createBuffer(2,Math.round(ac.sampleRate*1.8),ac.sampleRate);
  for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3)}rv.buffer=ir;
  sec.gain.value=1;mou.gain.value=.35;ph.connect(pb);pb.connect(sec);pb.connect(rv);rv.connect(mou);sec.connect(lim);mou.connect(lim);
  oreV=ac.createGain();oreM=ac.createGain();oreV.connect(ph);oreM.connect(ph);oreHP=ac.createGain();oreHP.connect(lim);
  const amb=(f,type)=>{const s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=bruit;s.loop=true;b.type=type;b.frequency.value=f;g.gain.value=0;s.connect(b);b.connect(g);g.connect(lim);s.start();return g};
  ambS=amb(110,'lowpass');ambO=amb(420,'bandpass');
  const h=ac.createOscillator(),hg=ac.createGain();h.frequency.value=50;hg.gain.value=.12;h.connect(hg);hg.connect(ambS);h.start();
  balance(bal);
  for(const k in window.VOIX){const b=Uint8Array.from(atob(VOIX[k]),c=>c.charCodeAt(0));ac.decodeAudioData(b.buffer,x=>voix[k]=x,()=>{})}
  FICHIERS.forEach(charge);charge(salut)
}
const balance=v=>{bal=v;if(!ac)return;oreV.gain.value=.3+2.2*(1-v);oreHP.gain.value=.2+1.2*(1-v);oreM.gain.value=.15+1.5*v};
const ambiance=(s,o)=>{if(!ac)return;const t=ac.currentTime;ambS.gain.setTargetAtTime(s?.4:0,t,.4);ambO.gain.setTargetAtTime(o?.07:0,t,.4)};
const ton=(o,f,t,d,g,type='sine',f2)=>{const s=ac.createOscillator(),e=ac.createGain();s.type=type;s.frequency.setValueAtTime(f,t);if(f2)s.frequency.exponentialRampToValueAtTime(f2,t+d);e.gain.setValueAtTime(.0001,t);e.gain.exponentialRampToValueAtTime(g,t+.012);e.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(e);e.connect(o);s.start(t);s.stop(t+d+.05)};
const souf=(o,t,d,g,type,f,q=1,f2,att=.02)=>{const s=ac.createBufferSource(),b=ac.createBiquadFilter(),e=ac.createGain();s.buffer=bruit;s.loop=true;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f,t);if(f2)b.frequency.exponentialRampToValueAtTime(f2,t+d);e.gain.setValueAtTime(.0001,t);e.gain.exponentialRampToValueAtTime(g,t+att);e.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(b);b.connect(e);e.connect(o);s.start(t,Math.random()*2);s.stop(t+d+.05)};
const parle=(o,k,t)=>{if(!voix[k])return;const s=ac.createBufferSource();s.buffer=voix[k];s.connect(o);s.start(t)};
/* Sons enregistrés du dossier voix, avec un bruit synthétisé en secours s'ils ne sont pas chargés. */
const CAPS=['N','E','S','O'],FICHIERS=['poste-mecano','poste-second','poste-oreille','mine','tirperdu','dronevu','equipements','bienmal','kraken','impact','degat','frole','sonar','pot','paspot','inepties','alerte','torpille','approche','alleluia','alleluiacourt',...CAPS.map(d=>'cap-'+d),...CAPS.map(d=>'auto-'+d),...['mine','torpille','drone','sonar','silence','kraken','asgard','kaos','trident','minos','ulysse'].map(k=>'pret-'+k)];
const extrait=(n,g,sinon)=>(o,t)=>{const b=repliques[n];if(!b||b==='attend'){charge(n);if(sinon)S[sinon](o,t);return}const s=ac.createBufferSource(),e=ac.createGain();e.gain.value=g;s.buffer=b;s.connect(e);e.connect(o);s.start(t)};
/* Sons longs : un seul de chaque par sortie, qu'on peut baisser ou couper en route. */
const longs=new Map(),PINGS=10,PAS=3.5;
const coupeLong=(k,t=0)=>{const l=longs.get(k);if(!l)return;longs.delete(k);const d=Math.max(0,t-ac.currentTime);l.e.gain.cancelScheduledValues(0);l.e.gain.setTargetAtTime(0,ac.currentTime+d,.05);setTimeout(()=>{l.s.forEach(s=>{try{s.stop()}catch(x){}});l.e.disconnect()},400+d*1000)};
/* À la fin de la partie, l'alléluia, qui contient l'explosion, continue jusqu'à la musique. */
const coupeLongs=(t=0)=>{for(const k of[...longs.keys()])coupeLong(k,k.startsWith('alleluia')?t:0)};
const cle=(n,o)=>n+(o===salle?'-salle':'-oreille');
const long=(n,g,fois,sinon)=>(o,t)=>{const k=cle(n,o),b=repliques[n],pret=b&&b!=='attend';coupeLong(k);
  if(!pret){charge(n);for(let i=0;i<fois;i++)S[sinon](o,t+i*PAS);return}
  const e=ac.createGain(),l=[];e.gain.value=g;e.connect(o);for(let i=0;i<fois;i++){const s=ac.createBufferSource();s.buffer=b;s.connect(e);s.start(t+i*PAS);l.push(s)}
  const x={e,s:l,g};longs.set(k,x);l[fois-1].onended=()=>{if(longs.get(k)===x){longs.delete(k);e.disconnect()}}};
/* La réponse au sonar est arrivée : les pings restants passent au second plan. */
const baissePings=()=>{for(const[k,l]of longs)if(k.startsWith('sonar')&&!l.bas){l.bas=true;l.e.gain.setTargetAtTime(l.g*.25,ac.currentTime,.15)}};
const S={
  frole:extrait('frole',1,'pot'),
  sonar:long('sonar',.8,PINGS,'ping'),alerte:long('alerte',.8,1,'alarme'),pot:extrait('pot',1,'pret'),dronevu:long('dronevu',1,1,'pot'),bienmal:extrait('bienmal',1),equipements:long('equipements',1,1,'bulles'),paspot:(o,t)=>{coupeLong(cle('alerte',o));extrait('paspot',1,'rate')(o,t)},tirperdu:(o,t)=>{coupeLong(cle('alerte',o));extrait('tirperdu',1,'paspot')(o,t)},inepties:extrait('inepties',1),
  bip:(o,t)=>{ton(o,1650,t,.09,.12);ton(o,2200,t+.08,.1,.1)},
  oks:(o,t,v)=>{S.bip(o,t);parle(v,'oks',t+.2)},okm:(o,t,v)=>{S.bip(o,t);parle(v,'okm',t+.2)},
  sonnerie:(o,t)=>{[0,.16].forEach(x=>{ton(o,1240,t+x,.9,.16);ton(o,2790,t+x,.5,.06);ton(o,3890,t+x,.25,.03)})},
  helice:(o,t)=>{for(let i=0;i<8;i++){souf(o,t+i*.2,.17,.5,'lowpass',480,1.5,190);ton(o,190,t+i*.2,.15,.16,'triangle',120)}},
  cran:(o,t)=>{souf(o,t,.05,.5,'bandpass',2600,3);ton(o,220,t,.08,.2,'square',150)},
  pret:(o,t)=>{ton(o,660,t,.18,.15,'triangle');ton(o,990,t+.16,.4,.15,'triangle')},
  /* Chez l'oreille ennemie, juste avant la voix : un verrou qui claque, puis deux notes. */
  charge:(o,t)=>{souf(o,t,.06,.7,'bandpass',1500,3);ton(o,180,t,.14,.3,'square',90);ton(o,587,t+.2,.2,.22,'triangle');ton(o,880,t+.38,.45,.22,'triangle')},
  rate:(o,t)=>{souf(o,t,.07,.6,'bandpass',1500,3);ton(o,150,t,.16,.35,'square',70);[.3,.55,.8].forEach(x=>ton(o,95,t+x,.16,.3,'sawtooth',55))},
  telephone:(o,t)=>{[0,.55].forEach(x=>{for(let i=0;i<9;i++){ton(o,1480,t+x+i*.045,.09,.13);ton(o,1870,t+x+i*.045,.09,.09)}})},
  /* Minos : l'alerte s'arrête net, le parapluie s'ouvre, la pluie tombe dessus. */
  parapluie:(o,t)=>{for(const n of['alerte','torpille','kraken','alleluia','alleluiacourt'])coupeLong(cle(n,o));souf(o,t,.05,.8,'bandpass',1900,3);souf(o,t+.06,.32,.9,'lowpass',500,1,1600);ton(o,392,t+.3,.2,.16,'triangle');ton(o,523,t+.46,.5,.16,'triangle');for(let i=0;i<14;i++)souf(o,t+.5+i*.07+Math.random()*.03,.03,.25,'bandpass',2400+Math.random()*900,4)},
  /* Trident : une fourchette dans la prise, puis un téléscripteur qui s'emballe. */
  pirate:(o,t)=>{souf(o,t,.1,.7,'highpass',2600,1);for(let i=0;i<16;i++)ton(o,i%3?1180:790,t+.16+i*.055,.045,.13,'square');ton(o,620,t+1.1,.7,.22,'sawtooth',70)},
  geiger:(o,t)=>{for(let i=0;i<46;i++)souf(o,t+Math.pow(Math.random(),1.5)*2.4,.012,.7,'highpass',2200,1,null,.002)},
  fuite:(o,t)=>souf(o,t,1.6,.35,'bandpass',3600,1.2,1700,.15),
  cle:(o,t)=>{[0,.42,.8,1.05].forEach((x,i)=>{[523,1187,1873].forEach((f,j)=>ton(o,f*(1+i*.02),t+x,.35/(j+1),.2/(j+1),'triangle'));souf(o,t+x,.04,.4,'highpass',900)})},
  /* Chez le tireur : la chasse du tube, puis le son enregistré (7 s). L'oreille ennemie n'entend que la torpille. L'explosion coupe le son si elle arrive avant la fin. */
  torpille:(o,t)=>{const b=repliques.torpille;if(o!==salle||!b||b==='attend'){if(o===salle)charge('torpille');S.sillage(o,t);return}
    for(const n of['alerte','dronevu'])coupeLong(cle(n,o));souf(o,t,.5,.9,'lowpass',900,1,200);long('torpille',1,1,'sillage')(o,t+.45)},
  /* Missile Kraken, chez le tireur : la chasse du tube, puis l'extrait (5 s), qui finit juste avant l'explosion. */
  kraken:(o,t)=>{for(const n of['alerte','dronevu'])coupeLong(cle(n,o));if(typeof repliques.kraken==='object')souf(o,t,.5,.9,'lowpass',900,1,200);long('kraken',1,1,'sillage')(o,t+.15)},
  sillage:(o,t)=>{souf(o,t,.5,.9,'lowpass',900,1,200);souf(o,t+.2,2.6,.35,'bandpass',700,5,1500,.3);ton(o,340,t+.2,2.6,.1,'sawtooth',760)},
  /* Chez l'équipe visée (8 s) : fait taire l'alarme, et l'explosion le coupe aussi. */
  approche:(o,t)=>{for(const n of['alerte','dronevu'])coupeLong(cle(n,o));long('approche',1,1,'alarme')(o,t)},
  /* Torpille Asgard, un alléluia : complet (5 s) si elle touche, coupé (2 s) si elle est perdue. Le tireur l'entend après « solution de tir » ; l'équipe visée l'entend après « Torpille en approche ! ». */
  alleluia:long('alleluia',1,1,'pret'),alleluiacourt:long('alleluiacourt',1,1,'pret'),
  lanceAsgard:(o,t,perdu)=>{for(const n of['alerte','dronevu'])coupeLong(cle(n,o));souf(o,t,.5,.9,'lowpass',900,1,200);long('torpille',1,1,'sillage')(o,t+.45);S[perdu?'alleluiacourt':'alleluia'](o,t+7.55)},
  asgard:(o,t)=>S.lanceAsgard(o,t,false),asgardperdu:(o,t)=>S.lanceAsgard(o,t,true),
  approcheasgard:(o,t)=>{S.approche(o,t);S.alleluia(o,t+7.7)},approcheasgardperdu:(o,t)=>{S.approche(o,t);S.alleluiacourt(o,t+7.7)},
  /* Une explosion fait taire ce qui l'annonçait. */
  avantBoum:(o,t)=>{for(const n of['torpille','kraken','approche','alleluia','alleluiacourt','dronevu','equipements'])coupeLong(cle(n,o),t)},
  /* Explosion d'une torpille, chez l'équipe qui l'a tirée : un son enregistré (7 s), juste après celui du tir. */
  impact:(o,t)=>{S.avantBoum(o,t);extrait('impact',1,'boum')(o,t)},
  /* Chez l'équipe touchée, cette explosion (3 s) remplace l'ordinaire, juste avant l'alarme. Un peu plus fort pour 2 dégâts et plus. */
  degat:(o,t)=>{S.avantBoum(o,t);extrait('degat',.5,'boum')(o,t)},degatfort:(o,t)=>{S.avantBoum(o,t);extrait('degat',.8,'boum')(o,t)},
  boum:(o,t)=>{S.avantBoum(o,t);ton(o,170,t,1.8,1,'sine',38);souf(o,t,2.2,1,'lowpass',1100,1,90);souf(o,t+.5,1.8,.2,'bandpass',500,2,250)},
  /* Mine larguée : la chaîne, puis la réplique dans la salle de l'équipe seulement. L'oreille d'or ennemie n'entend que la chaîne. */
  chaine:(o,t)=>{if(o===salle){const b=repliques.mine;if(b&&b!=='attend')long('mine',1,1,'silence')(o,t+1.3);else charge('mine')}for(let i=0;i<10;i++){ton(o,900+(i%3)*170,t+i*.07,.07,.1,'square');souf(o,t+i*.07,.05,.25,'bandpass',1400,4)}souf(o,t+.8,.7,.6,'lowpass',700,1,200)},
  ping:(o,t)=>{ton(o,1180,t,1.9,.4);ton(o,1180,t+.75,1.4,.12);ton(o,1180,t+1.4,1.1,.05)},
  bulles:(o,t)=>{for(let i=0;i<16;i++)ton(o,300+Math.random()*500,t+i*.07+Math.random()*.05,.09,.13,'sine',900+Math.random()*500)},
  silence:(o,t)=>{ton(o,520,t,.9,.14,'sine',130);souf(o,t+.1,1.2,.2,'lowpass',500,1,80)},
  ballast:(o,t)=>{souf(o,t,3.4,.7,'bandpass',500,.7,1500,.6);S.bulles(o,t+.4);S.bulles(o,t+1.4)},
  craque:(o,t)=>{[0,.25,.6].forEach(x=>{ton(o,150+x*60,t+x,.5,.35,'sawtooth',70);souf(o,t+x,.2,.4,'bandpass',900,3,300)})},
  alarme:(o,t)=>{[0,.55,1.1].forEach(x=>ton(o,370,t+x,.42,.16,'sawtooth',520))}
};
/* Contre l'automate : l'ordre du capitaine, prononcé dans la salle. */
for(const d of CAPS)S['cap-'+d]=extrait('cap-'+d,1);
/* ---------- sons de fin : la fanfare de la sous-préfecture, dont le tuba est en retard, et l'aquarium. Ils font taire l'alarme et les pings restants. ---------- */
const scene=(k,o,duree)=>{const n=cle(k,o),e=ac.createGain(),x={e,s:[],g:1};coupeLong(n);e.connect(o);longs.set(n,x);setTimeout(()=>{if(longs.get(n)===x){longs.delete(n);e.disconnect()}},duree*1000);return e};
/* Air original, en si bémol : [temps, note, durée]. */
const MARCHE=[[0,65,.33],[.33,65,.33],[.67,65,.33],[1,70,1],[2,74,1],[3,77,1.5],[4.5,74,.5],[5,75,.5],[5.5,74,.5],[6,72,.5],[6.5,70,.5],[7,72,2],[9,65,.33],[9.33,65,.33],[9.67,65,.33],[10,70,1],[11,74,1],[12,79,1.5],[13.5,77,.5],[14,75,.5],[14.5,72,.5],[15,74,.5],[15.5,72,.5],[16,70,2]];
const TIERCE={70:65,74:70,77:74,75:72,72:69,79:75},BASSE=[46,41,46,41,46,41,41,48,46,46,41,51,46,41,41];
S.fanfare=(q,t)=>{coupeLongs(t);const o=scene('fanfare',q,12),T=.46,hz=m=>440*Math.pow(2,(m-69)/12);
  for(const[b,m,d]of MARCHE){cuivre(o,hz(m),t+b*T,Math.max(.12,d*T*.9),.2);if(TIERCE[m])cuivre(o,hz(TIERCE[m])*1.006,t+b*T+.015,Math.max(.12,d*T*.85),.11)}
  BASSE.forEach((m,i)=>cuivre(o,hz(m),t+(i+1)*T+.15,T*.6,.3)); // le tuba suit comme il peut
  cuivre(o,hz(41),t+18.3*T,.3,.3);cuivre(o,hz(46),t+19*T,1.1,.34); // et finit seul
  for(let i=1;i<17;i++){souf(o,t+i*T,.07,.3,'highpass',1700,.7,null,.003);if(i%2)souf(o,t+(i+.5)*T,.05,.18,'highpass',1700,.7,null,.003)}
  for(let i=0;i<8;i++)souf(o,t+(8+i/8)*T,.05,.1+i*.025,'highpass',1700,.7,null,.003);
  for(const b of[1,10,16])souf(o,t+b*T,1.1,.22,'highpass',5000,.7,null,.004)};
S.aquarium=(q,t)=>{coupeLongs(t);const D=15,o=scene('aquarium',q,D+8),e=ac.createGain();e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(1.9,t+1);e.gain.setValueAtTime(1.9,t+D-3);e.gain.linearRampToValueAtTime(0,t+D);e.connect(o);
  souf(e,t,D*2,.3,'lowpass',420,.8,null,.5);ton(e,100,t,D*2,.07,'triangle');ton(e,200,t,D*2,.04,'triangle'); // la pompe
  for(let x=.2;x<D-.6;){const n=3+Math.floor(Math.random()*7),f=260+Math.random()*260;for(let i=0;i<n;i++){const u=t+x+i*(.05+Math.random()*.05),v=f+i*28+Math.random()*90;ton(e,v,u,.07+Math.random()*.06,.22,'sine',v*1.9)}x+=n*.07+.12+Math.random()*.55}};
/* ---------- ligne du Général : air synthétisé, voix étouffée au bout du fil, battue sans hauteur ---------- */
let fil=null;
const coupeFil=()=>{if(!fil)return;const f=fil;fil=null;f.gain.setTargetAtTime(0,ac.currentTime,.02);setTimeout(()=>f.disconnect(),200)};
const ouvreFil=()=>{coupeFil();fil=ac.createGain();fil.connect(salle);return fil};
const cuivre=(o,f,t,d,g,vib)=>{const b=ac.createBiquadFilter(),e=ac.createGain();b.type='lowpass';b.Q.value=.8;b.frequency.setValueAtTime(500,t);b.frequency.linearRampToValueAtTime(vib?900:2400,t+.07);b.frequency.linearRampToValueAtTime(vib?500:1500,t+d);
  e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(g,t+.03);e.gain.setValueAtTime(g*.8,Math.max(t+.031,t+d-.05));e.gain.linearRampToValueAtTime(0,t+d);b.connect(e);e.connect(o);
  for(const x of[1,1.004]){const s=ac.createOscillator();s.type='sawtooth';s.frequency.setValueAtTime(f*x,t);if(vib)s.frequency.linearRampToValueAtTime(f*x*vib,t+d);s.connect(b);s.start(t);s.stop(t+d+.05)}};
const air=(notes,sec)=>{if(!ac)return;const o=ouvreFil(),t=ac.currentTime+.05;for(const n of notes)if(n.m!==null)cuivre(o,440*Math.pow(2,(n.m-69)/12),t+n.b*sec,Math.max(.09,n.d*sec*.94),.16)};
const murmure=d=>{if(!ac)return;const o=ouvreFil();let t=ac.currentTime+.1;const f=t+Math.max(.6,d);while(t<f){const l=.11+Math.random()*.2;cuivre(o,92+Math.random()*50,t,l,.2,.8+Math.random()*.35);t+=l+(Math.random()<.2?.22:.03)}};
/* Répliques enregistrées du Général, dans le dossier voix. */
const repliques={};
const charge=n=>{if(!ac||repliques[n])return;repliques[n]='attend';fetch(`voix/${n}.mp3?v=7`).then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(b=>new Promise((ok,ko)=>ac.decodeAudioData(b,ok,ko))).then(b=>repliques[n]=b).catch(()=>delete repliques[n])};
const replique=(n,seule)=>{const b=repliques[n];if(!ac||!b||b==='attend')return false;const s=ac.createBufferSource(),g=ac.createGain();g.gain.value=1.1;s.buffer=b;s.connect(g);g.connect(seule?salle:ouvreFil());s.start();return true};
/* Son d'un poste qu'on vient de prendre dans le salon : un seul à la fois, coupé si on rend le poste ou si on plonge. */
let poste=null;
/* Musique d'attente : un fichier long, lu au fil de l'eau pour ménager la mémoire. Les fondus du fichier couvrent la boucle, ceux d'ici les arrêts et les reprises. */
let fond=null;const VOLUME=.45;
const musique=(n,duree=3,rembobine=false)=>{if(!fond){if(!n||!ac)return;const el=new Audio('voix/accueil.mp3?v=1'),g=ac.createGain(),creux=ac.createGain();el.loop=true;g.gain.value=0;ac.createMediaElementSource(el).connect(g);g.connect(creux);creux.connect(salle);fond={el,g,creux,n:0,arret:0}}
  if(n&&fond.el.paused)fond.el.play().catch(()=>{if(fond.n)fond.n=-1});if(fond.n===n)return;fond.n=n;
  const t=ac.currentTime,p=fond.g.gain,v=p.value;p.cancelScheduledValues(t);p.setValueAtTime(v,t);p.linearRampToValueAtTime(n*VOLUME,t+duree);
  clearTimeout(fond.arret);if(!n)fond.arret=setTimeout(()=>{fond.el.pause();if(rembobine)fond.el.currentTime=0},duree*1000+100)};
/* Elle s'efface le temps d'une réplique. */
const creuse=d=>{if(!fond)return;const t=ac.currentTime,p=fond.creux.gain;p.cancelScheduledValues(t);p.setTargetAtTime(d?.15:1,t,d?.08:.4);if(d)p.setTargetAtTime(1,t+d,.5)};
const coupePoste=()=>{if(!poste)return;creuse(0);const p=poste;poste=null;p.e.gain.setTargetAtTime(0,ac.currentTime,.03);setTimeout(()=>{try{p.s.stop()}catch(x){}p.e.disconnect()},250)};
/* Capitaine : « Bonjour bonjour » et un nom au hasard. Les 22 passent tous avant qu'un nom revienne ; seul le prochain est chargé d'avance. */
const SALUTS=22;let chapeau=[],salut='';
const tireSalut=()=>{if(!chapeau.length)for(let i=1;i<=SALUTS;i++)chapeau.push('poste-capitaine-'+i);const i=Math.floor(Math.random()*chapeau.length),n=chapeau.splice(i,1)[0];if(n===salut&&chapeau.length){tireSalut();chapeau.push(n)}else salut=n};
tireSalut();
const prisePoste=r=>{coupePoste();const cap=r==='capitaine',n=cap?salut:'poste-'+r,b=repliques[n];if(!ac||!cap&&!FICHIERS.includes(n))return;if(!b||b==='attend'){charge(n);return}const s=ac.createBufferSource(),e=ac.createGain(),p={s,e};s.buffer=b;s.connect(e);e.connect(salle);s.onended=()=>{if(poste===p)poste=null};poste=p;creuse(b.duration);s.start();if(cap){tireSalut();charge(salut)}};
const battue=fort=>{if(ac)souf(salle,ac.currentTime+.01,.05,fort?.4:.1,'highpass',1800,.7,null,.003)};
/* Micro branché sur une oreille mécanique, jamais sur les haut-parleurs. */
const ligne=flux=>{const src=ac.createMediaStreamSource(flux),h=ac.createBiquadFilter(),an=ac.createAnalyser(),piste=flux.getAudioTracks()[0];h.type='highpass';h.frequency.value=85;an.fftSize=4096;src.connect(h);h.connect(an);const buf=new Float32Array(an.fftSize);
  return{fe:ac.sampleRate,lis(){an.getFloatTimeDomainData(buf);return buf},morte:()=>!piste||piste.readyState==='ended',coupe(){try{src.disconnect();h.disconnect()}catch(e){}flux.getTracks().forEach(t=>t.stop())}}};
const enSalle=(n,ret=0)=>{if(ac&&S[n])S[n](salle,ac.currentTime+.03+ret,salle)};
const enOreille=(n,ret=0)=>{if(ac&&S[n])S[n](oreM,ac.currentTime+.03+ret,oreM)};
const secours=(k,ret=0)=>{if(!ac)return;const b=repliques[k];if(b&&b!=='attend'){const s=ac.createBufferSource();s.buffer=b;s.connect(oreV);s.start(ac.currentTime+.03+ret)}else if(FICHIERS.includes(k))charge(k);else parle(oreV,k,ac.currentTime+.03+ret)};
/* Voix en direct : Chrome exige aussi un élément audio (muet) pour faire couler le flux. */
function flux(stream){
  coupeFlux();ouvre();
  const el=new Audio();el.srcObject=stream;el.autoplay=true;el.playsInline=true;el.muted=true;el.play().catch(()=>{});
  const src=ac.createMediaStreamSource(stream);fluxActif={el,src};branche()}
/* ---------- sans casque : la voix ennemie sort un peu en retard, sans réverbération, et on prévient avant qu'elle ne sorte ---------- */
const RETARD=.4;let surParole=null,guet=null;
const niveau=an=>{const b=new Float32Array(an.fftSize);return()=>{an.getFloatTimeDomainData(b);let s=0;for(const v of b)s+=v*v;return Math.sqrt(s/b.length)}};
function branche(){
  if(!fluxActif)return;const{src,el}=fluxActif;clearInterval(guet);guet=null;try{src.disconnect()}catch(e){}if(fluxActif.fin)fluxActif.fin.disconnect();fluxActif.fin=null;if(surParole)surParole(false);
  const direct=casque&&brute;el.muted=!direct;if(direct){el.play().catch(()=>{});return}
  if(casque){src.connect(oreV);return}
  const an=ac.createAnalyser(),d=ac.createDelay(1);an.fftSize=1024;const lis=niveau(an);d.delayTime.value=RETARD;src.connect(an);src.connect(d);d.connect(oreHP);fluxActif.fin=d;
  let vu=0,dit=0,parle=false;guet=setInterval(()=>{const t=performance.now();if(lis()>.006)vu=t;const p=t-vu<(RETARD+.35)*1000&&vu>0;
    if(p!==parle||(p&&t-dit>800)){parle=p;dit=t;if(surParole)surParole(p)}},30)}
const avecCasque=v=>{casque=v;branche()};
/* ---------- micro du capitaine : une porte ne laisse passer que la voix proche ----------
   L'écho d'un haut-parleur arrive plus faible que la dernière parole : il reste derrière la porte et ne tourne plus en boucle. */
const PORTE={plancher:.008,part:.25,tenue:280,oubli:6};
function emission(brut){
  ouvre();const src=ac.createMediaStreamSource(brut),h=ac.createBiquadFilter(),an=ac.createAnalyser(),d=ac.createDelay(1),g=ac.createGain(),dest=ac.createMediaStreamDestination();
  h.type='highpass';h.frequency.value=110;an.fftSize=1024;const lis=niveau(an);d.delayTime.value=.05;g.gain.value=0;src.connect(h);h.connect(an);h.connect(d);d.connect(g);g.connect(dest);
  let crete=0,vu=-1e9,coupee=false,retenue=false,t0=performance.now();
  const b=setInterval(()=>{const t=performance.now(),r=lis();crete=Math.max(r,crete*Math.pow(.5,(t-t0)/1000/PORTE.oubli));t0=t;
    if(!retenue&&r>Math.max(PORTE.plancher,PORTE.part*crete))vu=t;
    g.gain.setTargetAtTime(!coupee&&!retenue&&(t-vu<PORTE.tenue||document.hidden)?1.6:0,ac.currentTime,.012)},20);
  return{flux:dest.stream,muet(v){coupee=v},retient(v){retenue=v;if(v)g.gain.setTargetAtTime(0,ac.currentTime,.012)},coupe(){clearInterval(b);try{src.disconnect();g.disconnect()}catch(e){}}}}
function coupeFlux(){if(!fluxActif)return;clearInterval(guet);guet=null;if(fluxActif.fin)fluxActif.fin.disconnect();if(surParole)surParole(false);try{fluxActif.src.disconnect()}catch(e){}fluxActif.el.pause();fluxActif.el.srcObject=null;fluxActif=null}
function voixBrute(on){brute=on;branche()}
return{musique,prisePoste,coupePoste,coupeLongs,baissePings,emission,avecCasque,charge,replique,set surParole(f){surParole=f},air,murmure,battue,coupeFil,ligne,ouvre,session,balance,ambiance,enSalle,enOreille,secours,flux,coupeFlux,voixBrute,get contexte(){return ac},noms:Object.keys(S)}
})();
