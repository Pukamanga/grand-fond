/* Le dossier du joueur : ses statistiques par poste et l'historique de ses parties. */
const Dossier=(()=>{
const{texte,duree}=Fin,NOMS={capitaine:'Capitaine',second:'Second',mecano:'Mécano',oreille:'Oreille d\'or'},ISSUES={victoire:'Victoire',defaite:'Défaite',egalite:'Tous au fond'};
const n=(x,mot)=>`${x} ${mot}${x>1?'s':''}`,jour=t=>new Date(t).toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'});
const part=t=>`${Math.round(100*t.victoires/t.parties)} %`;
const poste=(r,t,ouvert)=>t.parties?`<details class="fposte" ${ouvert?'open':''}><summary><b>${NOMS[r]}</b><small>${n(t.parties,'partie')}, ${n(t.victoires,'victoire')}</small></summary><table><tbody>${[['Parties gagnées',part(t)],['Temps à ce poste',duree(t.duree)],...t.chiffres].map(([k,v])=>`<tr><th scope="row">${k}</th><td${v?'':' class="nul"'}>${v}</td></tr>`).join('')}</tbody></table></details>`:`<p class="fposte vierge"><b>${NOMS[r]}</b><small>Jamais tenu</small></p>`;
const equipage=(titre,l)=>`<dl><dt>${titre}</dt>${l.map((x,i)=>`<dd><small>${NOMS[Registre.POSTES[i]]}</small>${texte(x)||'Poste vide'}</dd>`).join('')}</dl>`;
const partie=f=>`<li><details><summary><b class="${f.issue}">${ISSUES[f.issue]||''}</b><time>${jour(f.quand)}</time><small>${f.ia?`Contre l'automate, ${IA.NIVEAUX[f.ia]?IA.NIVEAUX[f.ia].nom:''}`:'Entre deux équipes'}. ${f.postes.map(r=>NOMS[r]).join(', ')}.</small></summary><p>Durée : ${duree(f.duree)}. Coque à la fin : ${f.coque[0]} pour nous, ${f.coque[1]} pour eux.</p><div class="equipages">${equipage('Nous',f.nous)}${f.ia?'':equipage('Eux',f.eux)}</div></details></li>`;
function page(toutes,contre){const l=Registre.filtre(toutes,contre),t=Registre.total(l),p=Registre.parPoste(l);
  if(!l.length)return`<p>${toutes.length?'Aucune partie de ce genre pour l\'instant.':'Dossier vierge. Votre prochaine partie terminée sera classée ici.'}</p>`;
  const tenu=Registre.POSTES.reduce((a,r)=>p[r].parties>p[a].parties?r:a);
  return`<dl class="resume"><div><dt>Parties</dt><dd>${t.parties}</dd></div><div><dt>Victoires</dt><dd>${t.victoires} (${part(t)})</dd></div><div><dt>Temps de plongée</dt><dd>${duree(t.duree)}</dd></div></dl>
  <h3>À vos postes</h3>${Registre.POSTES.map(r=>poste(r,p[r],r===tenu)).join('')}<small>Les chiffres sont ceux de votre équipage, dans les parties où vous teniez ce poste.</small>
  <h3>Vos parties</h3><ol class="fparties">${l.map(partie).join('')}</ol>`}
return{page}
})();
