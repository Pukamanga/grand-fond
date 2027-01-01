/* Comptes en ligne : pseudo, mot de passe et parties, dans le projet Firebase « grand-fond ».
   La clé ci-dessous est publique par nature : elle désigne le projet, sans ouvrir la base. Ce sont les règles de Firestore qui protègent les dossiers :
   chacun ne lit et n'écrit que sous joueurs/{son identifiant}. */
(function(racine){
const PROJET='grand-fond',CLE='AIzaSyBE2UyDKToxdzVfAKBwo21sv2t_kdm2YaQ';
const COMPTE='https://identitytoolkit.googleapis.com/v1/accounts:',JETON='https://securetoken.googleapis.com/v1/token?key='+CLE,BASE=`projects/${PROJET}/databases/(default)/documents`,DOCS='https://firestore.googleapis.com/v1/'+BASE;
const MESSAGES={EMAIL_EXISTS:'Ce pseudo est déjà pris. Si c\'est le vôtre, touchez « Me connecter ».',INVALID_LOGIN_CREDENTIALS:'Pseudo ou mot de passe inconnu.',EMAIL_NOT_FOUND:'Pseudo ou mot de passe inconnu.',INVALID_PASSWORD:'Pseudo ou mot de passe inconnu.',WEAK_PASSWORD:'Il faut au moins 6 caractères.',TOO_MANY_ATTEMPTS_TRY_LATER:'Trop d\'essais. Réessayez dans quelques minutes.',USER_DISABLED:'Ce compte est désactivé.'};
/* Refus définitifs : il faut redonner son mot de passe. */
const PERIMES=['TOKEN_EXPIRED','USER_DISABLED','USER_NOT_FOUND','INVALID_REFRESH_TOKEN','INVALID_GRANT'];
async function appelle(url,corps,jeton){const arret=new AbortController(),t=setTimeout(()=>arret.abort(),12000);
  try{const r=await fetch(url,{method:corps?'POST':'GET',signal:arret.signal,headers:Object.assign(corps?{'Content-Type':'application/json'}:{},jeton?{Authorization:'Bearer '+jeton}:{}),body:corps&&JSON.stringify(corps)}),x=await r.json();
    if(!r.ok){const e=new Error('refus');e.code=String(x.error&&x.error.message||r.status).split(/[ :]/)[0];throw e}return x}
  finally{clearTimeout(t)}}
/* Firebase identifie par e-mail : on en fabrique un qui n'existe pas, tiré du pseudo. Le début reste lisible dans la console, la fin évite les confusions. */
async function adresse(pseudo){const p=pseudo.normalize('NFKC').toLocaleLowerCase('fr'),h=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(p)));
  const debut=p.normalize('NFD').replace(/[^a-z0-9]+/g,'').slice(0,16)||'joueur';return`${debut}-${[...h.slice(0,8)].map(x=>x.toString(16).padStart(2,'0')).join('')}@joueurs.grand-fond.invalid`}
const passe=async(action,pseudo,mdp)=>{const r=await appelle(COMPTE+action+'?key='+CLE,{email:await adresse(pseudo),password:mdp,returnSecureToken:true});acces[r.localId]={t:r.idToken,fin:Date.now()+r.expiresIn*1000-6e4};return{uid:r.localId,jeton:r.refreshToken}};
const cree=(pseudo,mdp)=>passe('signUp',pseudo,mdp),connecte=(pseudo,mdp)=>passe('signInWithPassword',pseudo,mdp);
/* Laissez-passer d'une heure, renouvelé avec le jeton gardé sur le téléphone. */
const acces={};
async function laissez(c){const a=acces[c.uid];if(a&&a.fin>Date.now())return a.t;
  const r=await appelle(JETON,{grant_type:'refresh_token',refresh_token:c.jeton});acces[c.uid]={t:r.id_token,fin:Date.now()+r.expires_in*1000-6e4};return r.id_token}
/* c : {uid, jeton}. */
async function lis(c){const t=await laissez(c),l=[];let page='';do{const r=await appelle(`${DOCS}/joueurs/${c.uid}/parties?pageSize=300${page&&'&pageToken='+encodeURIComponent(page)}`,null,t);
    for(const d of r.documents||[])try{l.push(JSON.parse(d.fields.fiche.stringValue))}catch(e){}page=r.nextPageToken||''}while(page);return l}
async function ecris(c,fiches){for(let i=0;i<fiches.length;i+=200){const t=await laissez(c);
  await appelle(DOCS+':commit',{writes:fiches.slice(i,i+200).map(f=>({update:{name:`${BASE}/joueurs/${c.uid}/parties/${f.id}`,fields:{fiche:{stringValue:JSON.stringify(f)},quand:{timestampValue:new Date(f.quand).toISOString()}}}}))},t)}}
/* Réglages de la carrière : un seul petit document, à côté des parties. */
const lisCarriere=async c=>{const r=await appelle(`${DOCS}/joueurs/${c.uid}/reglages?pageSize=5`,null,await laissez(c)),d=(r.documents||[]).find(x=>x.name.endsWith('/carriere'));try{return d?JSON.parse(d.fields.reglages.stringValue):null}catch(e){return null}};
const ecrisCarriere=async(c,r)=>appelle(DOCS+':commit',{writes:[{update:{name:`${BASE}/joueurs/${c.uid}/reglages/carriere`,fields:{reglages:{stringValue:JSON.stringify(r)}}}}]},await laissez(c));
const N={cree,connecte,lis,ecris,lisCarriere,ecrisCarriere,adresse,explique:e=>MESSAGES[e.code]||(e.code?'Le Service en ligne a refusé. Réessayez plus tard.':'Pas de réponse. Vérifiez votre réseau et réessayez.'),perime:e=>PERIMES.includes(e.code)};
if(typeof module!=='undefined')module.exports=N;else racine.Nuage=N;
})(typeof window!=='undefined'?window:globalThis);
