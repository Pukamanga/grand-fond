const R=require('../registre.js'),M=require('../moteur.js'),A=require('assert');
let n=0;const T=(t,f)=>{f();n++;console.log('ok',t)};
const ok=(g,e,r,a)=>{const x=M.joue(g,e,r,a);A(!x.erreur,x.erreur);return x};
const nom=x=>({nom:x}),sieges=[{capitaine:nom('Ana'),second:nom('Bob'),mecano:nom('Bob'),oreille:null},{capitaine:nom('Zoé'),second:nom('Zoé'),mecano:nom('Zoé'),oreille:nom('Zoé')}];
/* L'équipe 1 tire, l'équipe 2 coule. */
const finie=id=>{const g=M.nouvelle({id,appel:0});for(const e of[0,1])ok(g,e,'capitaine',{t:'pret'});ok(g,0,'second',{t:'jauge',k:'drone'});ok(g,0,'mecano',{t:'barre',i:4});g.eq[1].coque=1;g.eq[0].jauge.torpille=3;ok(g,0,'capitaine',{t:'systeme',k:'torpille',p:[4,2]});ok(g,0,'capitaine',{t:'degats',n:0});ok(g,1,'capitaine',{t:'degats',n:2});A.equal(g.phase,'fin');return g};
const pour=(g,eq,roles,ia)=>R.fiche(M.vue(g,eq,roles),{eq,roles,sieges,ia});
const memoire=(plein)=>{const m={};return{getItem:k=>k in m?m[k]:null,setItem(k,v){if(plein&&plein.on)throw new Error('plein');m[k]=v}}};
T('fiche : issue et postes vus de chaque équipe',()=>{const g=finie('a'),v=pour(g,0,['mecano','second']),d=pour(g,1,['capitaine']);A.equal(v.issue,'victoire');A.deepEqual(v.postes,['second','mecano']);A.deepEqual(v.coque,[4,0]);A.equal(v.s.infliges,1);A.equal(d.issue,'defaite');A.deepEqual(d.nous,['Zoé','Zoé','Zoé','Zoé']);A.deepEqual(d.eux,['Ana','Bob','Bob','']);g.gagnant=-1;A.equal(pour(g,0,['second']).issue,'egalite')});
T('rien à classer : partie en cours, sans poste ou commencée avant le registre',()=>{A.equal(pour(M.nouvelle({id:'x'}),0,['second']),null);A.equal(pour(finie('b'),0,[]),null);A.equal(pour(finie(undefined),0,['second']),null)});
T('les chiffres vont aux postes tenus',()=>{const p=R.parPoste([pour(finie('a'),0,['second']),pour(finie('b'),0,['capitaine','mecano'])]),c=(r,k)=>p[r].chiffres.find(x=>x[0]===k)[1];A.deepEqual([p.capitaine.parties,p.second.parties,p.mecano.parties,p.oreille.parties],[1,1,1,0]);A.equal(c('second','Crans de jauge cochés'),1);A.equal(c('capitaine','Dégâts infligés'),1);A.equal(c('mecano','Symboles barrés'),1);A.equal(p.second.victoires,1)});
T('tous les chiffres existent dans le moteur',()=>{const s=M.nouvelle().stat[0];for(const l of Object.values(R.CHIFFRES))for(const[k]of l)A(k in s,k)});
T('une partie ne compte qu\'une fois, la plus récente d\'abord',()=>{const r=R.range(memoire());r.ouvre('Ana');const f=pour(finie('a'),0,['second']);A.equal(r.classe(f),'classee');A.equal(r.classe(f),'deja');r.classe({...f,id:'b',quand:f.quand+5});A.deepEqual(r.parties().map(x=>x.id),['b','a'])});
T('comptes : séparés, gardés, pseudo sans doublon',()=>{const m=memoire(),r=R.range(m),f=pour(finie('a'),0,['second']);A.equal(r.ouvre('  '),null);const id=r.ouvre(' Ana ').id;r.classe(f);r.ferme();A.equal(r.actif(),null);A.equal(r.classe(f),'');r.ouvre('Bob');A.equal(r.parties().length,0);A(r.renomme('ANA'));A.equal(r.renomme('Bobby'),'');A.equal(r.ouvre('ana').id,id);
 const s=R.range(m);A.equal(s.actif().pseudo,'Ana');A.equal(s.parties().length,1);A.deepEqual(s.comptes().map(c=>c.pseudo),['Ana','Bobby'])});
T('mémoire absente ou pleine : le jeu continue',()=>{const p={on:false},r=R.range(memoire(p));r.ouvre('Ana');p.on=true;A.equal(r.classe(pour(finie('a'),0,['second'])),'refus');A.equal(R.range(null).ouvre('Ana').pseudo,'Ana')});
T('filtre',()=>{const l=[{ia:'apprenti'},{ia:null}];A.equal(R.filtre(l,'ia').length,1);A.equal(R.filtre(l,'equipe').length,1);A.equal(R.filtre(l,'').length,2)});
console.log(n,'tests');
