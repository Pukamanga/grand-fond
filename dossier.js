/* Le dossier du joueur : ses statistiques par poste et l'historique de ses parties. */
const Dossier=(()=>{
const{texte,duree}=Fin,NOMS={capitaine:'Capitaine',second:'Second',mecano:'Mécano',oreille:'Oreille d\'or'},ISSUES={victoire:'Victoire',defaite:'Défaite',egalite:'Tous au fond'};
const n=(x,mot)=>`${x} ${mot}${x>1?'s':''}`,jour=t=>new Date(t).toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'});
const part=t=>`${Math.round(100*t.victoires/t.parties)} %`;
const poste=(r,t,ouvert)=>t.parties?`<details class="fposte" ${ouvert?'open':''}><summary><b>${NOMS[r]}</b><small>${n(t.parties,'partie')}, ${n(t.victoires,'victoire')}</small></summary><table><tbody>${[['Parties gagnées',part(t)],['Temps à ce poste',duree(t.duree)],...t.chiffres].map(([k,v])=>`<tr><th scope="row">${k}</th><td${v?'':' class="nul"'}>${v}</td></tr>`).join('')}</tbody></table></details>`:`<p class="fposte vierge"><b>${NOMS[r]}</b><small>Jamais tenu</small></p>`;
const equipage=(titre,l)=>`<dl><dt>${titre}</dt>${l.map((x,i)=>`<dd><small>${NOMS[Registre.POSTES[i]]}</small>${texte(x)||'Poste vide'}</dd>`).join('')}</dl>`;
/* Les coups joués, entre deux équipes qui avaient la carte à l'écran ou contre l'automate. Les caps d'une équipe tiennent sur une ligne jusqu'au coup suivant. */
const c_=p=>Moteur.nom(p),s_=(x,mot)=>`${x} ${mot}${x>1?'s':''}`,heure=m=>`${Math.floor(m/60)}:${String(m%60).padStart(2,'0')}`,loin=(a,b)=>{const n=Moteur.ecart(a,b);return n?`à ${s_(n,'case')}`:'en plein dessus'};
const effet=c=>{const a=c.e?'Nous':'L\'ennemi',n=c.n[1-c.e],soi=c.n[c.e];return`${a} ${c.e?'étions':'était'} en ${c_(c.o[1-c.e])}, ${loin(c.p,c.o[1-c.e])} : ${n?s_(n,'dégât'):'aucun dégât'}.${soi?` ${c.e?'L\'ennemi se touche':'Nous nous touchons'} aussi : ${s_(soi,'dégât')}.`:''}`};
const info=i=>`${i.k} ${texte(i.v)}`,sys=k=>Moteur.SYS[k].nom;
const DIT={depart:c=>`Départ en ${c_(c.p)}.`,torpille:c=>`<b>Torpille en ${c_(c.p)}</b>, tirée de ${c_(c.o[c.e])}. ${effet(c)}`,saute:c=>`<b>Mine déclenchée en ${c_(c.p)}</b>. ${effet(c)}`,chaine:c=>`<b>Réaction en chaîne</b> : ${c.q?'leur mine':'notre mine'}${c.x?' Kaos':''} en ${c_(c.p)} saute aussi. ${effet(c)}`,mine:c=>`Mine larguée en ${c_(c.p)}, depuis ${c_(c.o[c.e])}.`,
  drone:c=>`Drone sur le secteur ${c.s} : ${c.oui?'oui':'non'}. ${c.e?'Nous étions':'L\'ennemi était'} en ${c_(c.o[1-c.e])}.`,sonar:c=>`Sonar. Info vraie : ${info(c.r[0])}. Info fausse : ${info(c.r[1])}. ${c.e?'Nous étions':'L\'ennemi était'} en ${c_(c.o[1-c.e])}.`,
  silence:c=>String(c.de)===String(c.p)?`Silence, sur place en ${c_(c.p)}.`:`Silence, de ${c_(c.de)} à ${c_(c.p)}.`,surface:c=>`Surface en ${c_(c.o[c.e])}, secteur ${c.s}.`,plonge:()=>'Replongée.',scenario:()=>'Scénario déclenché.',
  kraken:c=>`<b>Missile Kraken en ${c_(c.p)}</b>. ${effet(c)}`,asgard:c=>`<b>Torpille Asgard en ${c_(c.p)}</b>, tirée de ${c_(c.o[c.e])}. ${effet(c)}`,kaos:c=>`<b>Mine Kaos déclenchée en ${c_(c.p)}</b>. ${effet(c)}`,pose:c=>`Mine Kaos larguée en ${c_(c.p)}, depuis ${c_(c.o[c.e])}.`,
  minos:c=>`<b>Contre-mesure Minos</b> : ${Moteur.BOUMS[c.x].toLowerCase()} en ${c_(c.p)}, sans effet. ${c.e?'Ils étaient':'Nous étions'} en ${c_(c.o[c.e])}.`,trident:c=>`Piratage Trident : ${c.e?'notre':'leur'} jauge ${sys(c.s).toLowerCase()} est vidée.`,ulysse:c=>`Réparation Ulysse : 1 dégât de moins. ${sys(c.s)} hors service.`,equipe:c=>`Équipement : ${Moteur.EQUIP[c.x].court}.`,
  rate:c=>`${c.x?Moteur.EQUIP[c.x].nom:sys(c.s)} : lancement raté, ${c.quoi==='tot'?'jauge pas pleine':'système en panne'}.`,avarie:c=>`<b>Avarie</b>, ${c.quoi==='panneau'?'panneau entièrement barré':'réacteur saturé'} : 1 dégât.`,
  caps:c=>`Cap${c.d.length>1?'s':''} ${c.d.join(' ')}, jusqu'en ${c_(c.p)}.`};
const lignes=l=>{const r=[];let att=[null,null];const vide=()=>{r.push(...att.filter(Boolean).sort((a,b)=>a.m-b.m));att=[null,null]};
  for(const c of l){if(c.k!=='cap'){vide();r.push(c);continue}const a=att[c.e]||(att[c.e]={m:c.m,e:c.e,k:'caps',d:[]});a.d.push(c.d);a.p=c.p}vide();return r};
const coups=l=>l&&l.length?`<details class="coups"><summary>Les coups joués</summary><ol>${lignes(l).map(c=>`<li class="${c.e?'eux':'nous'}"><time>${heure(c.m)}</time><span><b class="qui">${c.e?'Eux':'Nous'} :</b> ${DIT[c.k](c)}</span></li>`).join('')}</ol></details>`:'';
const partie=f=>`<li><details><summary><b class="${f.issue}">${ISSUES[f.issue]||''}</b><time>${jour(f.quand)}</time><small>${f.ia?`Contre l'automate, ${IA.NIVEAUX[f.ia]?IA.NIVEAUX[f.ia].nom:''}`:'Entre deux équipes'}. ${f.postes.map(r=>NOMS[r]).join(', ')}.</small></summary><p>Durée : ${duree(f.duree)}. Coque à la fin : ${f.coque[0]} pour nous, ${f.coque[1]} pour eux.</p><div class="equipages">${equipage('Nous',f.nous)}${f.ia?'':equipage('Eux',f.eux)}</div>${coups(f.coups)}</details></li>`;
function page(toutes,contre){const l=Registre.filtre(toutes,contre),t=Registre.total(l),p=Registre.parPoste(l);
  if(!l.length)return`<p>${toutes.length?'Aucune partie de ce genre pour l\'instant.':'Dossier vierge. Votre prochaine partie terminée sera classée ici.'}</p>`;
  const tenu=Registre.POSTES.reduce((a,r)=>p[r].parties>p[a].parties?r:a);
  return`<dl class="resume"><div><dt>Parties</dt><dd>${t.parties}</dd></div><div><dt>Victoires</dt><dd>${t.victoires} (${part(t)})</dd></div><div><dt>Temps de plongée</dt><dd>${duree(t.duree)}</dd></div></dl>
  <h3>À vos postes</h3>${Registre.POSTES.map(r=>poste(r,p[r],r===tenu)).join('')}<small>Les chiffres sont ceux de votre équipage, dans les parties où vous teniez ce poste.</small>
  <h3>Vos parties</h3><ol class="fparties">${l.map(partie).join('')}</ol>`}
return{page,lignes}
})();
