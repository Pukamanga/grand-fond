/* Dessin des pupitres : icônes, cadrans du second, panneaux et circuits du mécano, sections du sous-marin.
   Tout est en SVG et CSS. Les dessins sont originaux. */
const Pupitres=(()=>{
/* Icônes, dans un carré de 64. */
const I={
  mine:'<g stroke="#1c2426" stroke-width="5" stroke-linecap="round"><path d="M32 6V58M6 32H58M14 14L50 50M50 14L14 50"/></g><circle cx="32" cy="32" r="18" fill="#1c2426"/><path d="M20 26A14 14 0 0 1 32 18" stroke="#f1e7cf" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M32 36C28 32 22 34 20 39C25 41 30 41 32 38C34 41 39 41 44 39C42 34 36 32 32 36Z" fill="#f1e7cf"/><circle cx="26" cy="29" r="2" fill="#f1e7cf"/><circle cx="38" cy="29" r="2" fill="#f1e7cf"/>',
  torpille:'<g transform="rotate(-24 32 32)"><path d="M4 20L18 27V37L4 44L8 32Z" fill="#b3281d"/><rect x="11" y="23" width="49" height="18" rx="9" fill="#d08a35"/><path d="M13 36C24 42 48 42 58 35C56 39 54 41 51 41H20C16 41 14 39 13 36Z" fill="#a3611c"/><g stroke="#f6dca6" stroke-width="3.500" stroke-linecap="round"><path d="M23 35L29 26M33 35L39 26M43 35L49 26"/></g></g>',
  drone:'<path d="M8 40C14 24 30 22 40 26L44 38C40 50 22 52 14 46L2 50Z" fill="#8b98a3"/><path d="M14 40C22 30 32 32 36 40C30 46 20 46 14 40Z" fill="#5f6c78"/><circle cx="45" cy="21" r="11" fill="#8b98a3"/><path d="M55 20L63 24L54 27Z" fill="#e8ad2b"/><circle cx="48" cy="19" r="2.500" fill="#1c2426"/><path d="M34 21A11 11 0 0 1 54 14" stroke="#b3281d" stroke-width="4" fill="none"/><rect x="36" y="17" width="8" height="11" rx="3" fill="#b3281d"/><path d="M26 49V58M33 48V58" stroke="#d63a2b" stroke-width="3" stroke-linecap="round"/>',
  sonar:'<path d="M16 28C14 12 42 6 45 24C47 36 35 38 34 48C33 58 20 58 19 47" fill="#eec39a" stroke="#1c2426" stroke-width="3.500" stroke-linecap="round"/><path d="M24 29C24 19 37 18 37 27C37 33 29 32 29 40" fill="none" stroke="#1c2426" stroke-width="3.500" stroke-linecap="round"/><path d="M50 16C54 22 54 32 50 38M57 11C63 20 63 34 57 43" fill="none" stroke="#b3281d" stroke-width="4" stroke-linecap="round"/>',
  silence:'<path d="M4 44C3 30 9 24 17 25C25 26 26 33 35 34C50 35 61 38 60 48H6Z" fill="#a4362b"/><path d="M9 28L20 44M18 25L33 44M28 32L42 44M40 35L52 46M7 38H56" stroke="#e8ad2b" stroke-width="2"/><path d="M4 44H60V49C60 52 58 53 55 53H8C5 53 4 51 4 48Z" fill="#1c2426"/><path d="M5 34C6 26 12 23 19 26" stroke="#f1e7cf" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="33" cy="32" r="6" fill="#f1e7cf"/>',
  scenario:'<path d="M5 14H25L30 20H59V54H5Z" fill="#b9854a"/><rect x="11" y="10" width="42" height="34" fill="#fbf5e4"/><path d="M16 17H40M16 23H46" stroke="#8b98a3" stroke-width="2.500"/><path d="M5 27H59V54H5Z" fill="#d9a662"/><g transform="rotate(-8 32 41)"><rect x="13" y="34" width="38" height="13" fill="none" stroke="#b3281d" stroke-width="2.500"/><text x="32" y="44.500" text-anchor="middle" font-family="Plaque,sans-serif" font-weight="600" font-size="11.500" fill="#b3281d">SECRET</text></g>',
  cle:'<path d="M50 6A15 15 0 0 0 31 24L8 47A7 7 0 0 0 18 57L41 34A15 15 0 0 0 59 15L49 23L41 16Z" fill="#8b98a3" stroke="#1c2426" stroke-width="3" stroke-linejoin="round"/>'
};
/* Pictogrammes des boutons, d'une seule couleur. */
const T={
  arme:'<path d="M8 32C14 22 34 21 44 23C53 25 59 29 60 32C59 35 53 39 44 41C34 43 14 42 8 32Z"/><path d="M4 18L20 27V37L4 46L9 32Z"/>',
  detec:'<g fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"><path d="M10 38A23 23 0 0 1 54 38M20 41A13 13 0 0 1 44 41"/></g><circle cx="32" cy="45" r="6"/>',
  spec:'<path fill-rule="evenodd" d="M4 22C16 17 26 18 32 23C38 18 48 17 60 22C60 38 53 45 44 45C38 45 35 40 32 37C29 40 26 45 20 45C11 45 4 38 4 22ZM14 28C15 34 24 35 27 31C24 27 18 26 14 28ZM50 28C49 34 40 35 37 31C40 27 46 26 50 28Z"/>',
  rad:'<circle cx="32" cy="33" r="6"/><path d="M27 24.300A10 10 0 0 1 37 24.300L45 10.500A26 26 0 0 0 19 10.500ZM42 33A10 10 0 0 1 37 41.700L45 55.500A26 26 0 0 0 58 33ZM22 33H6A26 26 0 0 0 19 55.500L27 41.700A10 10 0 0 1 22 33Z"/>'
};
const ico=k=>`<svg class="ico" viewBox="0 0 64 64" aria-hidden="true">${I[k]}</svg>`,picto=t=>`<svg class="picto" viewBox="0 0 64 64" fill="currentColor" aria-hidden="true">${T[t]}</svg>`;

/* ---------- cadran d'une jauge : des crans de 45 degrés, à partir du haut ---------- */
const pol=(r,a)=>{const t=(a-90)*Math.PI/180;return`${(50+r*Math.cos(t)).toFixed(2)} ${(50+r*Math.sin(t)).toFixed(2)}`};
const cadran=(k,n)=>`<svg class="cadran" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="49" class="bord"/><circle cx="50" cy="50" r="46" class="fondc"/>${Array.from({length:n},(_,i)=>{const a=i*45+2.5,b=i*45+42.5;return`<path class="cran" d="M${pol(44,a)}A44 44 0 0 1 ${pol(44,b)}L${pol(32,b)}A32 32 0 0 0 ${pol(32,a)}Z"/>`}).join('')}<circle cx="50" cy="50" r="28.500" class="hublot"/><svg x="29" y="29" width="42" height="42" viewBox="0 0 64 64">${I[k]}</svg></svg>`;

/* ---------- mécano : quatre panneaux en croix, comme une rose des vents ---------- */
const L=340,H=400,PAS=52,PAN={N:[86,0],O:[0,136],E:[172,136],S:[86,272]};
const PLACES={};for(const d in PAN)PLACES[d]=[0,1,2,3,4,5].map(i=>[PAN[d][0]+32+PAS*(i%3),PAN[d][1]+(d==='S'?28:49)+PAS*Math.floor(i/3)]);
const TOUTES=Object.values(PLACES).flat();
/* Un conduit entre deux boutons : droit s'ils sont alignés, sinon en S souple. Son coût est sa longueur, avec une forte pénalité s'il frôle un bouton étranger au circuit. */
const memo={},courbe=(a,p,q,b,t)=>[0,1].map(i=>(1-t)**3*a[i]+3*(1-t)**2*t*p[i]+3*(1-t)*t*t*q[i]+t**3*b[i]);
const voies=(a,b)=>{const cle=a+'|'+b;if(memo[cle])return memo[cle];const dx=b[0]-a[0],dy=b[1]-a[1],k=.58;
  return memo[cle]=(!dx||!dy?[[a,b]]:[[[a[0],a[1]+dy*k],[b[0],b[1]-dy*k]],[[a[0]+dx*k,a[1]],[b[0]-dx*k,b[1]]]]).map(([p,q])=>{const pts=Array.from({length:25},(_,i)=>courbe(a,p,q,b,i/24)),l=pts.slice(1).reduce((t,z,i)=>t+Math.hypot(z[0]-pts[i][0],z[1]-pts[i][1]),0);
    return{a,p,q,b,l,court:l<60,sous:TOUTES.filter(z=>z!==a&&z!==b&&pts.some(u=>Math.hypot(u[0]-z[0],u[1]-z[1])<31))}})};
const tuyau=(a,b,siens)=>{let m=null;for(const v of voies(a,b)){const c=v.l+130*v.sous.filter(p=>!siens.includes(p)).length;if(!m||c<m.c)m={c,v}}return m};
const ordres=n=>n<2?[[...Array(n).keys()]]:ordres(n-1).flatMap(o=>Array.from({length:n},(_,i)=>[...o.slice(0,i),n-1,...o.slice(i)])).filter(o=>n<4||o[0]<o[n-1]);
const relie=pts=>{let m={c:Infinity};for(const o of ordres(pts.length)){let c=0;const v=[];for(let i=1;i<o.length&&c<m.c;i++){const t=tuyau(pts[o[i-1]],pts[o[i]],pts);c+=t.c;v.push(t.v)}if(c<m.c)m={c,v}}return m};
/* Range les symboles de chaque panneau pour que les tuyaux soient courts. Le même calcul donne le même pupitre sur tous les téléphones. */
function range(cases){
  const circuits=[...new Set(cases.map(z=>z.c).filter(Boolean))].sort(),ds=Object.keys(PAN),idx=Object.fromEntries(ds.map(d=>[d,cases.map((z,i)=>z.cap===d?i:-1).filter(i=>i>=0).sort((a,b)=>(cases[a].c?0:1)-(cases[b].c?0:1)||a-b)]));
  const pos=[];for(const d of ds)idx[d].forEach((c,i)=>pos[c]=PLACES[d][i]);
  const cout=()=>circuits.reduce((t,c)=>t+relie(cases.map((z,i)=>z.c===c?pos[i]:null).filter(Boolean)).c,0);
  let best=cout();for(let tour=0;tour<6;tour++){let mieux=false;for(const d of ds)for(let i=0;i<idx[d].length;i++)for(let j=i+1;j<idx[d].length;j++){const a=idx[d][i],b=idx[d][j];if(cases[a].c===cases[b].c)continue;[pos[a],pos[b]]=[pos[b],pos[a]];const c=cout();if(c<best-.1){best=c;mieux=true}else[pos[a],pos[b]]=[pos[b],pos[a]]}if(!mieux)break}
  return{pos,circuits,tuyaux:Object.fromEntries(circuits.map(c=>[c,relie(cases.map((z,i)=>z.c===c?pos[i]:null).filter(Boolean)).v]))}}
const NOM={N:'Nord',O:'Ouest',E:'Est',S:'Sud'},TITRE={arme:'Armes',detec:'Détection',spec:'Spécial'};
/* Un circuit est une seule pièce émaillée : les socles des boutons et les conduits sont fondus ensemble, puis le relief est posé dessus. */
const conduit=(c,v,socles,d)=>{const l=v.filter(x=>x.court).map(d).join(''),f=v.filter(x=>!x.court).map(d).join('');
  const couche=(q,r,g,p)=>`<g class="${q}">${socles.map(z=>`<circle cx="${z[0]}" cy="${z[1]}" r="${r}"/>`).join('')}<path d="${l}" stroke-width="${g}"/><path d="${f}" stroke-width="${p}"/></g>`;
  const manchons=v.filter(x=>!x.court).map(x=>{const m=courbe(x.a,x.p,x.q,x.b,.5),u=courbe(x.a,x.p,x.q,x.b,.52),a=Math.atan2(u[1]-m[1],u[0]-m[0])*180/Math.PI;return`<g transform="translate(${m[0].toFixed(1)} ${m[1].toFixed(1)}) rotate(${a.toFixed(1)})"><rect x="-6" y="-9.500" width="12" height="19" rx="3" fill="#c69a4c" stroke="#1c2426" stroke-width="2"/><path d="M-2 -7V7M2 -7V7" stroke="#7d5a21" stroke-width="1.500"/><path d="M-4 -5.500H4" stroke="#fff3cf" stroke-width="2" stroke-linecap="round"/></g>`}).join('');
  return`<g class="circuit t${c}" data-c="${c}">${couche('ombre',28,34,15)}${couche('contour',28,34,15)}${couche('email',26,30,11)}<path class="reflet" d="${f}"/>${socles.map(z=>`<path class="reflet" d="M${z[0]-18} ${z[1]-16.5}A24.500 24.500 0 0 1 ${z[0]+7} ${z[1]-23.5}"/>`).join('')}<path class="flux" d="${l+f}"/>${manchons}</g>`};
function mecano(cases){
  const r=range(cases),pc=(v,t)=>(v/t*100).toFixed(3)+'%',d=v=>`M${v.a}C${v.p} ${v.q} ${v.b}`;
  return`<div class="tableau"><div class="coin hg" data-y="arme"></div><div class="coin hd" data-y="detec"></div><div class="coin bg" data-y="spec"></div><div class="coin bd" data-y="rad"></div>`
   +Object.keys(PAN).map(k=>`<div class="panneau" data-d="${k}" style="left:${pc(PAN[k][0],L)};top:${pc(PAN[k][1],H)};width:${pc(168,L)};height:${pc(128,H)}"></div>`).join('')
   +`<svg class="tuyaux" viewBox="0 0 ${L} ${H}" aria-hidden="true">${r.circuits.map(c=>conduit(c,r.tuyaux[c],cases.map((z,i)=>z.c===c?r.pos[i]:null).filter(Boolean),d)).join('')}</svg>`
   +Object.keys(PAN).map(k=>`<b class="nom" data-d="${k}" style="left:${pc(PAN[k][0]+(k==='O'?32:k==='E'?136:84),L)};top:${pc(PAN[k][1]+(k==='S'?116:12),H)}">${NOM[k]}</b>`).join('')
   +cases.map((z,i)=>`<button data-i="${i}" class="bouton ${z.t}${z.c?' c'+z.c:''}" style="left:${pc(r.pos[i][0],L)};top:${pc(r.pos[i][1],H)}">${picto(z.t)}</button>`).join('')+'</div>'}
/* Instruments des coins : trois voyants et un compteur à aiguille. */
const DUO={arme:['mine','torpille'],detec:['drone','sonar'],spec:['silence','scenario']};
const voyant=(t,ko)=>`<i class="lampe${ko?' ko':''}" role="img" aria-label="${ko?'En panne':'En marche'}"></i><div class="ecusson ${t}">${picto(t)}<div>${DUO[t].map(ico).join('')}</div><b>${TITRE[t]}</b>${ko?`<span class="hs">En panne${tampon(t)}</span>`:''}</div>`;
const compteur=(n,max)=>`<svg viewBox="0 0 80 46" aria-hidden="true"><path d="M6 42A34 34 0 0 1 74 42Z" fill="#f1e7cf" stroke="#0a2629" stroke-width="3"/><path d="M57 20A34 34 0 0 1 69 38" stroke="#d63a2b" stroke-width="6" fill="none"/>${Array.from({length:max+1},(_,i)=>`<path d="M40 14V19" stroke="#1c2426" stroke-width="2" transform="rotate(${-75+150*i/max} 40 42)"/>`).join('')}<path d="M40 42V17" stroke="#1c2426" stroke-width="3" stroke-linecap="round" class="aiguille" transform="rotate(${-75+150*n/max} 40 42)"/><circle cx="40" cy="41" r="5" fill="#1c2426"/></svg><div class="ecusson rad">${picto('rad')}<b>Radiation</b><span>${n} sur ${max}</span></div>`;

/* ---------- surface : quatre sections à contourner au doigt, dans un cadre de 340 par 220 ---------- */
const rond=(x,y,w,h,r)=>[[x+w-r[1],y+r[1],r[1],-90],[x+w-r[2],y+h-r[2],r[2],0],[x+r[3],y+h-r[3],r[3],90],[x+r[0],y+r[0],r[0],180]].flatMap(([cx,cy,q,a])=>Array.from({length:q>30?13:5},(_,i,)=>{const t=(a+90*i/(q>30?12:4))*Math.PI/180;return[cx+q*Math.cos(t),cy+q*Math.sin(t)]}));
const SECTIONS=[
  {nom:'La soute à torpilles',ico:'torpille',o:rond(8,8,324,204,[14,100,100,14]),i:rond(52,52,236,116,[6,56,56,6])},
  {nom:'Le kiosque et son pigeonnier',ico:'drone',o:[[8,84],[104,84],[128,8],[232,8],[246,84],[332,84],[332,212],[8,212]],i:[[52,128],[137,128],[161,52],[195,52],[209,128],[288,128],[288,168],[52,168]]},
  {nom:'La salle des machines',ico:'cle',o:rond(8,8,324,204,[14,14,14,14]),i:rond(52,52,236,116,[6,6,6,6])},
  {nom:'Les archives et charentaises',ico:'silence',o:[[332,14],[332,206],[150,206],[8,146],[8,74],[150,14]],i:[[288,58],[288,162],[159,162],[52,117],[52,103],[159,58]]}];
const ch=l=>'M'+l.map(p=>p.map(v=>v.toFixed(1)).join(' ')).join('L');
const surface=n=>{const s=SECTIONS[n],cx=s.i.reduce((t,p)=>t+p[0],0)/s.i.length,m=n===1?[170,148]:[n===3?196:170,110];
  return`<div class="etapes">${SECTIONS.map((q,i)=>`<i class="${i<n?'fait':i===n?'ici':''}">${i+1}</i>`).join('')}</div><h3>${s.nom}</h3><svg id="trace" class="trace" viewBox="0 0 340 220" role="img" aria-label="Section ${n+1} : ${s.nom}"><path class="cloison" d="${ch(s.i)}Z"/><svg x="${m[0]-32}" y="${m[1]-32}" width="64" height="64" viewBox="0 0 64 64">${I[s.ico]}</svg><path class="bande" fill-rule="evenodd" d="${ch(s.o)}Z${ch(s.i)}Z"/><path class="doigt" id="doigt" d=""/></svg>`};

/* Vieux tampon administratif : l'encre manque par endroits. */
const tampon=n=>{let g=11+n.length*7;const al=m=>(g=g*48271%2147483647)%m;const usure=Array.from({length:90},()=>`<circle cx="${al(1300)/10}" cy="${al(440)/10}" r="${(3+al(11))/10}"/>`).join('')+Array.from({length:7},()=>{const x=al(120),y=al(44);return`<path d="M${x} ${y}l${6+al(16)} ${al(7)-3}" stroke="#000" stroke-width="${(5+al(8))/10}"/>`}).join('');
  return`<svg class="tampon" viewBox="0 0 130 44" aria-hidden="true"><defs><mask id="usure${n}"><rect width="130" height="44" fill="#fff"/><g fill="#000">${usure}</g><path d="M92 -4C100 12 108 30 134 34V-4Z" fill="#000" fill-opacity=".38"/></mask></defs><g mask="url(#usure${n})" fill="none" stroke="#43308f"><rect x="3" y="3" width="124" height="38" rx="4" stroke-width="3.500"/><rect x="8" y="8" width="114" height="28" rx="2" stroke-width="1.300"/><text x="65" y="30.500" text-anchor="middle" font-family="Machine,Courier New,monospace" font-size="21" textLength="102" lengthAdjust="spacingAndGlyphs" fill="#43308f" stroke-width=".7">TAMPONNÉ</text></g></svg>`};

/* Petit sous-marin à quatre hublots, pour l'état de la coque. */
const coque=n=>`<svg class="sm" viewBox="0 0 92 30" aria-hidden="true"><path d="M8 19C9 12 18 11 28 11H38L41 3H54L56 11C74 11 87 14 89 20C86 26 74 28 58 28H26C16 28 9 26 8 19ZM2 11H7V28H2Z"/>${[0,1,2,3].map(i=>`<circle cx="${24+i*15}" cy="19.500" r="4.600" class="${i<n?'vif':'mort'}"/>`).join('')}</svg>`;

const NOTES={
  second:['Note 14 : le second ne tapote pas les cadrans. Ils sont susceptibles.','Note 22 : la torpille de type baguette se tire du jour. Rassise, elle rebondit.','Note 31 : le pigeon du drone a droit à deux pauses. Il est syndiqué.','Note 40 : pour écouter, tendre l\'oreille. Pour bien écouter, se taire.','Note 58 : le port des charentaises est obligatoire en mode silence.','Note 63 : ce dossier est secret. Merci de ne pas y poser votre café.'],
  mecano:['Note 7 : toute fuite sera signalée en trois exemplaires, dont un sec.','Note 19 : le réacteur se répare à la clé de douze. Rendez la clé de treize.','Note 26 : un bouton barré n\'est pas décoratif.','Note 35 : il est interdit de réchauffer son plat sur le réacteur. On sait qui c\'est.','Note 44 : en cas de panne, dire « c\'est normal » avec assurance.','Note 51 : le Service nie l\'existence de ce sous-marin, et de cette note.']};
return{tampon,ico,picto,cadran,mecano,voyant,compteur,surface,coque,SECTIONS,NOTES,range}
})();
