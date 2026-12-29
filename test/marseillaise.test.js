const M=require('../marseillaise.js'),A=require('assert');
let n=0;const T=(t,f)=>{f();n++;console.log('ok',t)};
let g=11;const al=()=>(g=(g*48271)%2147483647)/2147483647,FE=48000,N=4096;
/* voix : harmoniques, léger vibrato, souffle ; plusieurs chanteurs s'additionnent */
const trame=(voix,bruit=.01)=>Float32Array.from({length:N},(_,i)=>{let s=(al()-.5)*bruit;for(const[m,ph]of voix){const f=440*2**((m-69)/12);for(let h=1;h<7;h++)s+=.12/h*Math.sin(2*Math.PI*f*h*i/FE+ph*h)}return s});
const chante=(niveau,note,duree=30)=>{const j=M.juge(niveau);let s=0;for(let t=0;t<duree;t+=.06)if(j.ecoute(t,t/M.SEC,note(t/M.SEC,t))==='juste')s+=.06;return s};
const mod=(a,b)=>((a-b)%12+12)%12;
T('mesures complètes et paroles',()=>{A.equal(M.NOTES[0].t,'Al');A.equal((M.TOTAL-1.25)%1,0);const barre=i=>(M.LIGNES[i].b-1.25)%4;A.equal(barre(12),0);A.equal(barre(6),2);A.equal(barre(11),3);A.equal(M.DUREE,require('../moteur.js').CHANT)});
T('hauteur d\'une voix, d\'un chœur, du bruit',()=>{for(let m=43;m<76;m+=1.5){const h=M.hauteur(trame([[m,al()*6]]),FE);A(Math.abs(h-m)<.3,m+' → '+h)}
 let bon=0;for(let i=0;i<60;i++){const m=48+al()*14,h=M.hauteur(trame([[m+al()*.3,al()*6],[m+12+al()*.3,al()*6],[m-al()*.3,al()*6]]),FE);if(h!==null&&Math.min(mod(h,m),mod(m,h))<1)bon++}A(bon>45,'chœur '+bon);
 A.equal(M.hauteur(new Float32Array(N),FE),null);let b=0;for(let i=0;i<40;i++)if(M.hauteur(trame([],.6),FE)!==null)b++;A(b<4,'bruit '+b)});
T('un chant juste passe dans toutes les tonalités et octaves',()=>{for(const k of[-17,-8,-5,0,3.5,7])for(const o of Object.keys(M.OREILLES)){const s=chante(o,x=>{const m=M.noteA(x-.25);return m===null?null:m+k+(al()-.5)*.6});A(s>22,k+' '+o+' '+s)}});
T('une note tenue, une autre chanson ou le silence ne passent pas',()=>{for(const o of['normale','severe']){A(chante(o,()=>60+al()*.4)<1);A.equal(chante(o,()=>null),0);const fj=[60,62,64,60,60,62,64,60,64,65,67,67,64,65,67,67];A(chante(o,x=>fj[Math.floor(x)%16])<7)}});
T('le compteur s\'arrête puis repart',()=>{const j=M.juge('normale');let s=0,arret;for(let t=0;t<40;t+=.06){const m=M.noteA(t/M.SEC);const r=j.ecoute(t,t/M.SEC,m===null?null:t>15&&t<25?50+al()*20:m);if(r==='juste'){s+=.06;if(t>18&&t<25)arret=1}}A(!arret);A(s>20&&s<33,s)});
console.log(n,'tests passés');
