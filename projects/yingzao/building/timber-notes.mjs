import {attach} from './treatise/plates.mjs';
import {hallShader as base} from './hall/shading.mjs';
import {balance} from './balance.mjs';
export {setLights} from './hall/shading.mjs';
export function hallShader(...args){
 return balance(base(...args)).replace('WoodResult m=woodEvaluate(vWoodP,localN,par,dFdx(vWoodP),dFdy(vWoodP));',`
    vec3 grainPoint=vWoodP*vec3(3.6,1.45,3.6);
    WoodResult m=woodEvaluate(grainPoint,localN,par,dFdx(grainPoint),dFdy(grainPoint));`)
 .replace('float screen=max(length(dFdx(vWoodP)),length(dFdy(vWoodP)));','float screen=max(length(dFdx(grainPoint)),length(dFdy(grainPoint)));')
 .replace('float fill=.152','if(uWoodRecipe.x==8)base*=mix(vec3(.81,.61,.48),vec3(1.25,1.31,1.29),float(hallMix(identity^0xa2b35u)%5u)*.25); float fill=.22');
}
const $=id=>document.getElementById(id);
const draw=$('draw');
if(draw&&!$('ink32')){
 const style=document.createElement('style');
 style.textContent=`#woodNotes{flex:0 0 clamp(165px,19vw,265px);background:#25272a;padding:14px 16px;align-content:center;overflow:auto;font:14px/1.7 system-ui;color:#ebeeee}#woodNotes strong{font-size:16px;color:#f4d29b}#woodNotes small{display:block;color:#bdc8ca;margin-top:12px}#woodNotes p{margin:10px 0}#draw:has(#reference:not([hidden])) #woodNotes{display:none}#draw #label{display:none}#model{background:#25272a}@media(max-width:720px){#draw{flex-direction:column}#woodNotes{flex-basis:98px;padding:6px 10px;font-size:12px}#draw section{min-height:0}}`;
 style.textContent+=`
 #draw,#draw section,canvas:focus{border:0!important;outline:0!important;background:#25272a}
 #woodNotes:has(.ink-field)>:not(.drawing-note){display:none}
 #woodNotes:has(.ink-field){flex-basis:clamp(190px,27vw,435px);box-sizing:border-box;padding:5px 12px}
 .ink-field{mix-blend-mode:screen}
 #woodNotes .drawing-note>button{display:none}
 @media(max-width:720px){#woodNotes:has(.ink-field){flex-basis:112px} .ink-field{max-width:285px;margin:auto}}
 `;
 document.head.append(style);
 const original=document.createElement('button');original.textContent='放大圖註 · Enlarge';
 document.querySelector('nav')?.append(original);
 original.onclick=()=>note.querySelector('.drawing-note')?.showPlate();
 const note=document.createElement('aside');note.id='woodNotes';
 note.innerHTML='<strong></strong><p></p><p></p><small></small>';
 draw.append(note);
 function update(){
  const [title,count,body,extra]=note.children;
  attach(note,$('plate')?.value);original.hidden=!note.querySelector('.drawing-note');
  const [name,...info]=($('facts')?.textContent||'').split('　');
  title.textContent=name||$('plate')?.selectedOptions[0]?.textContent||'';
  count.textContent=info.join(' · ');
  body.textContent=$('fact')?.textContent||$('sourceTitle')?.textContent||'';
  extra.textContent=$('selection')?.textContent?.trim()||'點選構件查看名稱與位置 · Select a member';
 }
 const observer=new MutationObserver(update);
 for(const id of ['facts','fact','selection','sourceTitle'])if($(id))observer.observe($(id),{childList:true,subtree:true,characterData:true});
 update();
}