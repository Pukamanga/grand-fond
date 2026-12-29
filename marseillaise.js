/* L'appel du Général : air, paroles et oreille. Sans affichage ni son.
   Paroles et mélodie de Rouget de Lisle, domaine public. */
(function(racine){
/* ---------- réglages ---------- */
const DUREE=15;           // secondes de chant juste à cumuler
const TEMPO=100;          // noires par minute
/* tol : écart admis en demi-tons ; part : proportion du chant récent qui doit tomber dans cet écart. */
const OREILLES={indulgente:{tol:1.3,part:.58},normale:{tol:1.1,part:.6},severe:{tol:.7,part:.7}};

/* ---------- air : note, durée en noires, syllabe. « _ » finit un mot, « ~ » prolonge la syllabe, « - » est un silence ---------- */
const AIR=[
'D4 .25 Al|D4 .75 lons_|D4 .25 en|G4 1 fants_|G4 1 de_|A4 1 la_|A4 1 Pa|D5 1.5 tri|B4 .5 ~|G4 .75 e,_',
'G4 .25 Le_|B4 .75 jour_|G4 .25 de_|E4 1 gloi|C5 2 re est_|A4 .75 ar|F#4 .25 ri|G4 2 vé !_|- 1',
'G4 .75 Con|A4 .25 tre_|B4 1 nous_|B4 1 de_|B4 1 la_|C5 .75 ty|B4 .25 ran|B4 1 ni|A4 1 e,_|- 1',
'A4 .75 L\'é|B4 .25 ten|C5 1 dard_|C5 1 san|C5 1 glant_|D5 .75 est_|C5 .25 le|B4 2 vé,_|- 1',
'D5 .75 L\'é|D5 .25 ten|D5 1 dard_|B4 .75 san|G4 .25 glant_|D5 1 est_|B4 .75 le|G4 .25 ~|D4 2 vé !_|- .75',
'D4 .25 En|D4 .75 ten|F#4 .25 dez-|A4 2 vous_|C5 1 dans_|A4 .75 les_|F#4 .25 cam|A4 1 pa|G4 1 gnes_',
'F4 2 Mu|E4 1 gir_|G4 .75 ces_|G4 .25 fé|G4 1 ro|F#4 .75 ces_|G4 .25 sol|A4 3 dats ?_|- .5',
'A4 .5 Ils_|A#4 1.5 vien|A#4 .5 nent_|A#4 .5 jus|A#4 .5 que_|C5 .5 dans_|D5 .5 vos_|A4 2 bras_|- 1',
'A#4 .75 É|A4 .25 gor|G4 1.5 ger_|G4 .5 vos_|G4 .5 fils,_|A#4 .5 vos_|A4 .5 com|G4 .5 ~|G4 1 pa|F#4 1 gnes !_|- 1.75',
'D5 .25 Aux_|D5 2 ar|D5 .75 mes,_|D5 .25 ci|B4 .75 toy|G4 .25 ~|A4 3 ens !_|- .75',
'D5 .25 For|D5 2 mez_|D5 .75 ~|D5 .25 vos_|B4 .75 ba|G4 .25 tail|A4 3 lons !_',
'D4 1 Mar|G4 3 chons,_|A4 1 mar|B4 3 chons !_|- 1',
'C5 2 Qu\'un_|D5 1 sang_|E5 1 im|A4 3 pur_|E5 1 A|D5 1.5 breu|B4 .5 ve_|C5 1.5 nos_|A4 .5 sil|G4 3 lons !_|- 2'];
const DEMI={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
const midi=n=>n==='-'?null:DEMI[n[0]]+(n[1]==='#'?1:0)+12*(+n.at(-1)+1);
let b=0;
const LIGNES=AIR.map(l=>{const o={b,s:[]};for(const x of l.split('|')){const[n,d,...t]=x.split(' '),m=midi(n);o.s.push({b,d:+d,m,t:t.join(' ')});b+=+d}o.fin=b;return o});
const NOTES=LIGNES.flatMap(l=>l.s),TOTAL=b,SEC=60/TEMPO;
/* Extrait joué avant le chant : jusqu'à « arrivé ». */
const EXTRAIT=LIGNES[1].fin-1;
const noteA=x=>{x=((x%TOTAL)+TOTAL)%TOTAL;let a=0,z=NOTES.length-1;while(a<z){const c=(a+z+1)>>1;if(NOTES[c].b<=x)a=c;else z=c-1}return NOTES[a].m};
const ligneA=x=>{x%=TOTAL;return Math.max(0,LIGNES.findIndex(l=>x<l.fin))};

/* ---------- hauteur d'une voix : autocorrélation normalisée. Rend une note midi, ou null (silence, bruit, parole soufflée) ---------- */
const SEUIL_SON=.006,CLAIR=.6;
function hauteur(brut,fe){
  const pas=Math.max(1,Math.round(fe/12000)),n=Math.floor(brut.length/pas),x=new Float32Array(n),f=fe/pas;let moy=0,e=0;
  for(let i=0;i<n;i++){let s=0;for(let k=0;k<pas;k++)s+=brut[i*pas+k];x[i]=s/pas;moy+=x[i]/n}
  for(let i=0;i<n;i++){x[i]-=moy;e+=x[i]*x[i]}
  if(Math.sqrt(e/n)<SEUIL_SON)return null;
  const l0=Math.floor(f/1000),l1=Math.min(Math.ceil(f/75),n>>1),r=new Float32Array(l1+2);let max=0;
  for(let l=l0;l<=l1+1;l++){let s=0,p=0;for(let i=0;i<n-l;i++){s+=x[i]*x[i+l];p+=x[i]*x[i]+x[i+l]*x[i+l]}r[l]=p?2*s/p:0}
  for(let l=l0+1;l<=l1;l++)if(r[l]>r[l-1]&&r[l]>=r[l+1])max=Math.max(max,r[l]);
  if(max<CLAIR)return null;
  for(let l=l0+1;l<=l1;l++)if(r[l]>r[l-1]&&r[l]>=r[l+1]&&r[l]>=.88*max){const q=r[l-1]-2*r[l]+r[l+1],d=q?(r[l-1]-r[l+1])/(2*q):0;return 69+12*Math.log2(f/(l+d)/440)}
  return null}

/* ---------- juge ----------
   On compare ce qui est chanté à l'air, à une transposition près : seuls comptent les écarts entre les notes,
   donc chacun prend la tonalité et l'octave qui l'arrangent. Un petit retard ou une petite avance sont admis. */
const FENETRE=5,RECENT=1.4,RETARDS=[-.15,0,.15,.3,.45];
const cercle=d=>{d=((d%12)+12)%12;return d>6?d-12:d};
/* Plus grande part d'une suite de notes tenant dans une même hauteur, à 1 demi-ton près. */
const fixite=l=>{let m=0;for(let o=0;o<12;o+=.5){let k=0;for(const v of l)if(Math.abs(cercle(v-o))<=1)k++;if(k>m)m=k}return m/l.length};
function juge(niveau){
  const{tol,part}=OREILLES[niveau]||OREILLES.normale;let l=[],avis='attente';
  /* t : secondes ; x : position dans l'air, en noires ; m : note entendue ou null. Rend 'juste', 'faux', 'silence' ou 'attente'. */
  const ecoute=(t,x,m)=>{l.push({t,x,m});while(l[0].t<t-FENETRE)l.shift();
    let r0=0,r1=0;for(const q of l)if(q.t>t-RECENT){r0++;if(q.m!==null)r1++}if(r1<.25*r0)return avis=(l[0].t<t-RECENT?'silence':'attente');
    const v=l.filter(q=>q.m!==null);
    if(v.at(-1).t-v[0].t<2||v.length<.3*l.length)return avis==='silence'?avis='attente':avis;
    let mieux=0,bon=false,prevu=null;
    for(const r of RETARDS){const e=[],n=[],f=[];for(const q of v){const k=noteA(q.x-r/SEC);if(k!==null){e.push(q.m-k);n.push(k);f.push(q.t>t-RECENT)}}
      if(e.length<.6*v.length)continue;
      for(let o=-6;o<6;o+=.25){let k=0,fr=0,fk=0;for(let i=0;i<e.length;i++){const j=Math.abs(cercle(e[i]-o))<=tol;if(j)k++;if(f[i]){fr++;if(j)fk++}}
        if(k/e.length>mieux){mieux=k/e.length;prevu=n;bon=mieux>=part&&fk>=.45*fr}}}
    if(!prevu)return avis;
    if(bon){const a=fixite(prevu);
      if(fixite(v.map(q=>q.m))>a+.2)bon=false;          // une note tenue ne suffit pas : il faut suivre l'air
      else if(a>.7&&avis!=='juste')return avis}         // passage sur une seule note : il ne prouve rien
    return avis=bon?'juste':'faux'};
  return{ecoute,vide(){l=[];avis='attente'}}}

/* ---------- texte original ---------- */
const DISCOURS=[
['Allô ? Ici le Général. Restez au garde-à-vous, je l\'entendrais si vous bougiez.','On me rapporte que vous êtes remontés. C\'est bien. La France, elle, n\'était pas descendue.','Avant de vous rendre aux profondeurs, je dois m\'assurer que vous êtes des nôtres.','Chantez-moi La Marseillaise. Quinze secondes. Juste. Je reste debout.'],
['Ne quittez pas. Le Général va vous parler. Le Général, c\'est moi.','Un sous-marin en surface, messieurs-dames, c\'est un bateau. J\'en ai déjà.','Je consens à votre plongée, à une condition que l\'Histoire comprendra.','La Marseillaise. Quinze secondes, et dans le ton. Mon standard écoute aussi.'],
['Équipage ! C\'est le Général. Oui, à cette heure-ci. Il n\'y a pas d\'heure.','Le Service prétend que vous n\'existez pas. Prouvez-moi le contraire.','Un double agent sait tout imiter, sauf une chose, qu\'il chante toujours faux.','La Marseillaise, je vous prie. Quinze secondes convenables suffiront.']];
const REMARQUES={
 juste:['Continuez. Je sens le pays se redresser.','Voilà. On croirait presque un équipage.','C\'est cela. Le standard s\'est levé.'],
 faux:['Ce n\'est pas l\'hymne. C\'est une avarie.','Quel pays est-ce là ? Pas le mien.','Le ton, équipage. Le ton.'],
 silence:['J\'entends la mer. Je n\'entends pas la France.','Votre silence est noté. Et classé.','Plus fort. Je suis à Paris.'],
 attente:['Je vous écoute.']};
const M={DUREE,TEMPO,SEC,OREILLES,LIGNES,NOTES,TOTAL,EXTRAIT,noteA,ligneA,hauteur,juge,DISCOURS,REMARQUES};
if(typeof module!=='undefined')module.exports=M;else racine.Marseillaise=M;
})(typeof window!=='undefined'?window:globalThis);
