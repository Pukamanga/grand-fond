/* Écrans de fin : une scène, un verdict, puis le rapport chiffré des deux équipages.
   Les compteurs viennent du moteur (V.bilan), qui ne les donne qu'une fois la partie finie. */
const Fin=(()=>{
const texte=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);

/* ---------- scènes, dans un cadre de 400 par 250 ---------- */
/* Le sous-marin de l'accueil, sans l'eau : 370 de long, posé sur y = 210. */
const agent='<path d="M196 114V84C196 74 204 70 212 70C221 70 228 74 228 84V114Z" fill="#0e1516"/><path d="M206 70L212 88L218 70Z" fill="#fbf5e4"/><path d="M207 73L212 76L217 73V79L212 76L207 79Z" fill="#d63a2b"/><path d="M203 55C203 46 221 46 221 55V61C221 68 216 71 212 71C208 71 203 68 203 61Z" fill="#eec39a"/><path d="M202 57C200 42 208 41 213 42C221 41 224 47 222 57C220 52 217 50 211 51C206 51 203 53 202 57Z" fill="#1c2426"/><path d="M198 84C190 92 188 98 196 102" stroke="#0e1516" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M226 82L236 92L242 80" stroke="#0e1516" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M236 66H250L243 74V81M239 81H247" stroke="#fbf5e4" stroke-width="2.500" fill="none"/>';
const drapeau='<path d="M184 112V62" stroke="#1c2426" stroke-width="3"/><path d="M182 62H171V80H182Z" fill="#d63a2b"/><path d="M171 62H160V80H171Z" fill="#f1e7cf"/><path d="M160 62H149V80H160Z" fill="#1d5c80"/>';
const navire=(feux,extra='')=>`<path d="M240 112V70H256" stroke="#1c2426" stroke-width="7" fill="none"/>${drapeau}${agent}<path d="M34 190C38 160 78 152 128 152H326C354 152 374 164 382 184C376 202 354 210 326 210H80C52 210 36 204 34 190Z" fill="#1c2426"/><path d="M34 190C38 160 78 152 128 152H326C340 152 352 155 362 161C300 164 120 160 34 190Z" fill="#3a4a4e"/><path d="M12 146H28L42 190H18Z" fill="#1c2426"/><path d="M168 152L178 112H252L258 152Z" fill="#1c2426"/><path d="M168 152L178 112H190L182 152Z" fill="#3a4a4e"/>${[110,146,182,218].map((x,i)=>`<circle cx="${x}" cy="180" r="7" fill="${i<feux?'#e8ad2b':'#0a1112'}"/>`).join('')}${extra}`;
const breche='<path d="M282 210L274 190L286 184L280 168L298 176L308 162L312 180L326 186L314 196L318 210Z" fill="#0a2629"/>';
const bulles=l=>`<g fill="none" stroke="#f1e7cf" stroke-width="2.500">${l.map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`;
const fond='<path d="M0 0H400V250H0Z" fill="#5a9a9c"/><path d="M0 70Q50 56 100 70T200 70T300 70T400 70V250H0Z" fill="#3f8086"/><path d="M0 142Q50 128 100 142T200 142T300 142T400 142V250H0Z" fill="#2c686f"/>';
const sable='<path d="M0 218Q70 204 150 214T300 212T400 208V250H0Z" fill="#b98d3a"/><path d="M0 234Q90 222 200 232T400 228V250H0Z" fill="#8f6b2a"/>';
const poisson=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s} ${Math.abs(s)})"><path d="M0 0C8 -11 26 -11 34 0C26 11 8 11 0 0ZM30 0L46 -9V9Z" fill="#e8ad2b"/><circle cx="9" cy="-2" r="2.500" fill="#1c2426"/></g>`;
const scene=(nom,s)=>`<svg class="mer" viewBox="0 0 400 250" role="img" aria-label="${nom}">${s}</svg>`;
const SCENES={
  victoire:scene('Votre sous-marin file au soleil, un agent en smoking lève son verre. À gauche, la poupe de l\'ennemi disparaît sous l\'eau.',
    `<path d="M0 0H400V250H0Z" fill="#e8ad2b"/><circle cx="296" cy="96" r="70" fill="#d63a2b"/><path d="M0 40H54M26 56H96M340 34H400" stroke="#f1e7cf" stroke-width="5" stroke-linecap="round"/><g transform="translate(118 48) scale(.72)">${navire(4)}</g>
     <g transform="translate(62 176) rotate(62)"><path d="M-62 -17C-40 -26 -10 -27 60 -27V27C-10 27 -40 24 -62 15Z" fill="#1c2426"/><path d="M-62 -17C-40 -26 -10 -27 60 -27V-14C-10 -14 -40 -12 -62 -4Z" fill="#3a4a4e"/><path d="M-78 -40H-62L-46 -14H-70ZM-78 38H-62L-46 12H-70Z" fill="#1c2426"/></g>
     <path d="M0 196Q50 180 100 196T200 196T300 196T400 196V250H0Z" fill="#226068"/><path d="M0 220Q50 206 100 220T200 220T300 220T400 220V250H0Z" fill="#17494f"/>${bulles([[30,212,5],[46,204,3],[92,210,6],[106,202,3]])}`),
  defaite:scene('Votre sous-marin repose au fond, percé. Sur le kiosque, l\'agent en smoking lève toujours son verre.',
    `${fond}<g transform="translate(6 30) rotate(-7 200 200) scale(.96)">${navire(1,breche)}</g>${sable}${bulles([[300,140,8],[316,112,5],[304,88,7],[320,60,4],[309,34,5]])}${poisson(352,84,-.9)}${poisson(30,62,.7)}`),
  egalite:scene('Les deux sous-marins reposent au fond, face à face. Leurs deux agents en smoking lèvent leur verre.',
    `${fond}<g transform="translate(-16 100) rotate(5 100 100) scale(.54)">${navire(1,breche)}</g><g transform="translate(416 100) rotate(-5 -100 100) scale(-.54 .54)">${navire(1,breche)}</g>${sable}${bulles([[196,96,7],[206,70,4],[198,44,6],[208,22,4]])}${poisson(178,176,1)}`)};

/* ---------- textes ----------
   L'unique tampon officiel est « TAMPONNÉ ». Pour les grandes occasions, on tamponne deux fois (coups). */
const VERDICTS={
  victoire:{titre:'Victoire',coups:2,mots:['Le Double est au fond. L\'Original peut rentrer déjeuner.','Une médaille vous sera remise, puis reprise.']},
  defaite:{titre:'Défaite',coups:1,mots:['Il s\'avère que vous étiez le Double.','Votre courage sera cité dans une note que personne ne lira.']},
  egalite:{titre:'Tous au fond',coups:2,mots:['Le Service découvre que les deux étaient à lui.']}};
const LIGNES=[
  ['Combat',[['coque','Coque restante, sur 4'],['infliges','Dégâts infligés à l\'ennemi'],['soi','Dégâts de ses propres tirs'],['avaries','Dégâts par avarie'],['torpille','Torpilles tirées'],['mine','Mines larguées'],['saute','Mines déclenchées'],['chaine','Mines parties en chaîne'],['touches','Tirs et mines au but']]],
  ['Systèmes',[['drone','Drones lancés'],['vus','Drones au bon endroit'],['sonar','Sonars lancés'],['silence','Silences'],['scenario','Scénarios'],['repare','Dégâts réparés'],['tot','Lancements trop tôt'],['panne','Lancements en panne']]],
  ['Machines',[['caps','Caps suivis par l\'équipage'],['crans','Crans de jauge cochés'],['barres','Symboles barrés'],['pannes','Mises en panne'],['circuits','Circuits réparés'],['doses','Radiations de punition']]],
  ['Surface',[['surfaces','Passages en surface'],['rates','Tracés ratés'],['appels','Appels du Général'],['chant','Secondes chantées juste']]]];
const minutes=ms=>Math.floor(ms/6e4);
const duree=ms=>{const m=minutes(ms);return m<1?'moins d\'une minute':m<60?`${m} min`:`${Math.floor(m/60)} h ${String(m%60).padStart(2,'0')}`};
const CAUSES={panneau:'Panneau entièrement barré',radiation:'Réacteur saturé'};
const cause=d=>CAUSES[d.quoi]||!d.p&&d.quoi||`${d.quoi} en ${Moteur.nom(d.p)}${d.suite?', en chaîne':''}`;

/* ---------- rapport ---------- */
const nombre=n=>`<td${n?'':' class="nul"'}>${n}</td>`;
const tableau=(V,b)=>{const val=(c,k,coque)=>k==='coque'?coque:Math.round(c[k]);
  return`<table><thead><tr><th scope="col">Nous</th><td></td><th scope="col">Eux</th></tr></thead>${LIGNES.map(([t,l])=>`<tbody><tr><th colspan="3" scope="rowgroup"><h3>${t}</h3></th></tr>${l.filter(([k])=>k!=='repare'||V.ext).map(([k,n])=>[k,k==='scenario'&&V.ext?'Équipement spécial':n]).map(([k,n])=>`<tr>${nombre(val(b.nous,k,V.coque))}<th scope="row">${n}</th>${nombre(val(b.eux,k,V.ennemi))}</tr>`).join('')}</tbody>`).join('')}</table>`};
const perte=(qui,n)=>n?`<b${n<0?' class="gain"':''}>${qui} ${n<0?'+':'−'}${Math.abs(n)}</b>`:'';
const deroule=b=>b.degats.length?`<h3>Les dégâts, dans l'ordre</h3><ol class="degats">${b.degats.map(d=>`<li><time>${minutes(d.m)} min</time><span>${cause(d)}</span><span>${perte('Nous',d.nous)}${perte('Eux',d.eux)}</span></li>`).join('')}</ol>`:'';
const equipages=eq=>`<h3>Les équipages</h3><div class="equipages">${eq.map((l,i)=>`<dl><dt>${i?'Eux':'Nous'}</dt>${l.map(([r,n])=>`<dd><small>${r}</small>${texte(n)||'Poste vide'}</dd>`).join('')}</dl>`).join('')}</div>`;
/* issue : 'victoire', 'defaite' ou 'egalite' ; eq : [nos postes, les leurs], en paires [poste, nom]. */
function rapport(V,issue,eq,routes=''){const v=VERDICTS[issue],b=V.bilan,mot=v.mots[b?Math.floor(b.temps/1000)%v.mots.length:0],fatal=b&&b.degats.filter(d=>d.nous>0||d.eux>0).pop();
  return`${SCENES[issue]}<div class="verdict ${issue}"><h1>${v.titre}</h1><p>${mot}</p>${['fin','encore'].slice(0,v.coups).map(Pupitres.tampon).join('')}</div>
  <div class="feuille"><h2>Rapport de mission</h2>${b?`<dl class="resume"><div><dt>Durée</dt><dd>${duree(b.temps)}</dd></div>${fatal?`<div><dt>Cause du naufrage</dt><dd>${cause(fatal)}</dd></div>`:''}${V.ext?`<div><dt>Équipement spécial</dt><dd>Nous ${Moteur.EQUIP[V.eqp].court}, eux ${Moteur.EQUIP[V.eqpEux].court}</dd></div>`:''}</dl>${routes}${tableau(V,b)}${deroule(b)}`:'<p>Cette partie a commencé avant l\'ouverture du registre : pas de chiffres.</p>'}${equipages(eq)}</div>`}
return{rapport,texte,duree}
})();
