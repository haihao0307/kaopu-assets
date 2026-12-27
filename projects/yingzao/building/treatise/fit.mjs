import {standaloneLayout} from './ink.mjs';
import {arrangements,pose,doctrine} from './interfaces.mjs';
const by=id=>document.getElementById(id);
function elem(p,tag,text){
 const e=document.createElement(tag);if(text)e.textContent=text;p.append(e);return e;
}
export function interfaceStudy({state,redraw}){
 standaloneLayout();
 const scope=by('scope'),nav=document.querySelector('body>nav'),bar=elem(nav,'div');
 bar.className='fit-study';
 const more=elem(nav,'button','更多 · More'),tools=elem(nav,'div');
 tools.id='fit-options';tools.popover='auto';more.popoverTargetElement=tools;
 more.className='fit-more';
 function layout(){
  for(const b of nav.querySelectorAll(':scope > :is(button,select,a)')){
   if(!b.matches('#scope,.fit-more,.pen-choice,.ink-choice'))tools.append(b);
  }
  tools.querySelector('#reset')?.setAttribute('title','復位 · Reset');
 }
 nav.addEventListener('wheel',e=>{if(nav.scrollWidth>nav.clientWidth&&!e.ctrlKey&&Math.abs(e.deltaY)>Math.abs(e.deltaX)){nav.scrollLeft+=e.deltaY;e.preventDefault()}},{passive:false});
 tools.addEventListener('click',e=>{if(e.target.closest('a,button')&&tools.matches(':popover-open'))tools.hidePopover()});
 const play=elem(bar,'button','試合 · Fit'),slider=elem(bar,'input'),guide=elem(bar,'span'),credit=elem(bar,'small');
 const inspect=elem(bar,'button','接口 · Links'),dialog=elem(document.body,'dialog');
 dialog.style.cssText='max-width:min(540px,88vw);max-height:75svh;padding:16px;background:#292d31;color:#eee;border:1px solid #515960;font:15px/1.7 system-ui';
 inspect.onclick=()=>{
  if(!recipe)return;
  dialog.replaceChildren();
  elem(dialog,'strong',group?.title||recipe.title);
  elem(dialog,'p',guide.textContent);elem(dialog,'p',credit.textContent);
  for(const p of group?.ports||[]){
   const line=p.faces?'木鍵 '+p.key+' ↔ 柱瓣 '+p.faces.join(' / '):p.root!=null?'承位 '+p.slot+' · 栱 '+p.root+' → 枓 '+p.id+'　Δ '+p.offset.map(x=>x.toFixed(3)).join(' , '):p.member+' ↔ '+p.mate+'　'+p.feature+(p.coincident?' · '+p.coincident+' 組同位邊界點':'');
   elem(dialog,'div',line);
  }
  if(group?.control)elem(dialog,'p','合樣 '+group.control.plate+' · '+group.control.pairs.map(p=>p.join(' → ')).join('　'));
  elem(dialog,'p','數字為本圖件號，位移按模型座標。施工接觸面與實際單位待考。 · Model references only.');
  elem(dialog,'button','關閉 · Close').onclick=()=>dialog.close();
  dialog.showModal();
 };
 slider.type='range';slider.min=0;slider.max=1000;slider.value=0;
 slider.setAttribute('aria-label','試合進度 · Fit');
 const status=elem(bar,'output');
 const style=elem(document.head,'style');
 style.textContent=`
 body:has(.fit-study)>nav{display:flex!important;flex-flow:row nowrap!important;align-items:center;gap:6px!important;padding:5px 9px!important;background:#1f252a;white-space:nowrap;overflow:auto;scrollbar-width:thin;scrollbar-color:#62727a #25292d}
 body:has(.fit-study)>nav :is(select,button){font:13px/1.35 system-ui!important;padding:6px 8px!important;flex:none;white-space:nowrap;min-width:0}
 body:has(.fit-study)>nav select{max-width:clamp(112px,13vw,231px)!important}
 body:has(.fit-study)>nav #scope{max-width:clamp(156px,17vw,360px)!important;order:-2}
 body:has(.fit-study)>nav #guide,.fit-study span,.fit-study small{display:none}
 .fit-study{display:flex;align-items:center;order:-5;gap:9px;flex:none;color:#eee;font-size:13px;position:sticky;left:0;background:#1f252a;z-index:2;padding-right:6px}
 .fit-study input{width:clamp(90px,10vw,234px);accent-color:#edbf72;margin:0}
 body:has(.fit-study)>nav .fit-study button:first-child{border:1px solid #fdce80;background:#f3c172;color:#262019;border-radius:6px;font-size:15px!important;font-weight:700!important;padding:8px 14px!important;min-width:124px}
 .fit-study button:first-child:before{content:'▶';font-size:17px;padding-right:9px}
 .fit-study button:first-child[data-back=yes]:before{content:'◀'}
 .fit-study button:first-child:hover{filter:brightness(1.1)}
 .fit-study button:disabled{opacity:.52}
 .fit-study output{order:-1;font:13px/1.3 system-ui;color:#edd5ad;font-variant-numeric:tabular-nums}
 .fit-study output:not(:empty){width:132px;text-align:center;white-space:normal}
 .fit-study button:first-child{order:-2}
 .fit-study button:last-of-type{color:#f9d594}
 .fit-study [hidden],body>nav .pen-choice[hidden]{display:none!important}
 body>nav .fit-more{order:4;margin-left:auto}
 body>nav #fit-options{inset:auto 10px 66px auto;margin:0;border:1px solid #53616b;border-radius:8px;background:#272d32;color:#eee;padding:10px;max-width:calc(100vw - 52px);max-height:65svh;overflow:auto;box-shadow:0 5px 24px #17191c77}
 body>nav #fit-options:popover-open{display:grid;gap:7px;grid-template-columns:repeat(2,minmax(0,1fr))}
 body:has(.fit-study)>nav #fit-options :is(button,select,a){max-width:100%!important;width:100%;box-sizing:border-box;text-align:center}
 body:has(.fit-study)>nav #fit-options a{align-self:center}
 body>nav .pen-choice{order:-1}
 @media(max-width:1160px){body:has(.fit-study)>nav :is(select,button){font-size:12px!important;padding-inline:5px!important}.fit-study{gap:5px}.fit-study output:not(:empty){width:87px}}
 @media(max-width:990px){.fit-study output,.fit-study input{display:none}body:has(.fit-study)>nav .fit-study button:first-child{min-width:94px}.fit-study{position:static}}
 @media(max-width:640px){body:has(.fit-study)>nav{flex-wrap:wrap!important;justify-content:center}.fit-study button:last-of-type{font-size:11px}.fit-study{margin-inline:auto}body>nav .fit-more{margin-left:0}}
 
 @media(max-width:920px){.fit-study{position:static}.fit-study output:not(:empty){width:95px}body:has(.fit-study)>nav .fit-study button:first-child{min-width:88px;padding:7px!important}}
 `;
 let groups=[],group,frame=0,origin,ref,t=0,recipe,seen=false,plan=null,direction=1,previous,frames,lastMeter=0;
 function meter(active,now=performance.now()){
  if(window===top)return;
  if(active&&now-lastMeter<340)return;
  const fps=active&&now>previous?Math.round(1000*(state.frame-frames)/(now-previous)):0;
  previous=lastMeter=now;frames=state.frame||0;
  top.postMessage({kind:'yz-fit-meter',active,fps},location.origin);
 }
 function label(){
  const reverse=frame?direction>0:t>=1;
  play.dataset.back=reverse?'yes':'no';
  play.textContent=reverse?'倒放 · Back':'播放 · Play';
  play.title=reverse?'反向拆開 · Reverse':'由分件組合 · Assemble';
 }
 function cancel(){cancelAnimationFrame(frame);frame=0;label();meter(false)}
 // Use the actual selected identities. Parent assemblies precede the parts they carry.
 // A layer reveal makes no claim about unobserved tenons or tool paths.
 function prepare(selected){
  const visible=ref.members.filter(m=>!selected||selected.has(m.id));
  const ids=new Set(visible.map(m=>m.id));
  const key=recipe.id.startsWith('key-');
  const exact=!!group?.move.length;
  const keyed=exact&&key;
  const batches=!group&&['14-2','20-2'].includes(recipe.id)?groups.filter(g=>g.move.length&&g.parts.every(i=>ids.has(i))):[];
  const arms=groups.filter(g=>g.withdraw&&g.parts.every(i=>ids.has(i)));
  const multi=visible.length>1;
  const sequence=visible.slice().sort((a,b)=>a.stage-b.stage||a.origin[2]-b.origin[2]||a.id-b.id);
  const order=new Map(),parents=new Map(sequence.map(m=>[m.id,m.parent]));
  for(const g of arms)for(const port of g.ports)parents.set(port.id,port.root);
  const visiting=new Set();
  function visit(i){
   if(order.has(i)||visiting.has(i)||!ids.has(i))return;
   visiting.add(i);visit(parents.get(i));order.set(i,order.size);visiting.delete(i);
  }
  for(const m of sequence)visit(m.id);
  const size=order.size;
  const duration=keyed?3800+1200*size/2:exact?4400:batches.length?3800*batches.length:Math.min(36000,4000+1100*Math.sqrt(size));
  return {exact,keyed,batches,arms,order,size,duration,multi};
 }
 const clamp=v=>Math.min(1,Math.max(0,v));
 const ease=v=>{v=clamp(v);return v*v*(3-2*v)};
 function apply(value){
  if(!plan)return;
  t=clamp(value);slider.value=Math.round(1000*t);
  const {exact,keyed,batches,order,size,arms}=plan;
  let shift=new Map(),hide=new Set(),message='';
  if(exact){
   if(keyed){
    const keys=size/2;
    const phase=(t-.46)/.54*keys;
    for(const [[i],travel] of group.move){
     const u=i%2?ease(phase-Math.floor(i/2)):ease(t/.42);
     shift.set(i,travel.map(x=>x*u));
    }
    message=t<.46?'合柱瓣 · Sectors':t===1?'合柱完成 · Seated':'木鍵 · Key '+(1+Math.floor(phase))+' / '+keys;
   }else{
    shift=pose(group,group.withdraw?1-t:t);
    message=group.withdraw?'端枓 · Blocks':group.evidence?.includes('不完全吻合')?'止於肩上 · Gap':group.move.some(r=>r[3])?(t<.72?'梁舌 · Tenons':'橫銷 · Pin'):'試合 · Fit';
   }
  }else if(batches.length){
   const pos=t*batches.length;
   for(const [k,g] of batches.entries())for(const [i,v]of pose(g,clamp(pos-k)))shift.set(i,v);
   message='試合 · Fit '+Math.min(batches.length,1+Math.floor(pos))+' / '+batches.length;
  }else{
   const count=t>=1?size:Math.max(1,Math.floor(t*size)+1);
   for(const [i,k]of order)if(k>=count)hide.add(i);
   // Only registered bearings move along their known local normal.
   for(const g of arms)for(const i of g.move[0][0]){
    const amount=1-ease((t*size-order.get(i))/Math.min(3,size-order.get(i)));
    if(!hide.has(i)&&amount>0)shift.set(i,g.move[0][1].map(v=>v*amount));
   }
   message='原位 · Parts '+count+' / '+size;
  }
  const members=ref.members.map(m=>hide.has(m.id)?{...m,stage:5}:shift.has(m.id)?{...m,origin:origin[m.id].map((x,j)=>x+shift.get(m.id)[j])}:m);
  status.textContent=message;
  redraw({...ref,members});
  state.fit={t,shift:Object.fromEntries(shift),unit:null,contact:null,shown:size-hide.size,mode:exact?'joint':batches.length?'groups':'sequence',playing:!!frame};
 }
 function start(){
  if(!plan?.multi||state.compare)return;
  if(frame)direction*=-1;
  else direction=t>=1?-1:1;
  cancelAnimationFrame(frame);
  let last=performance.now();previous=last;frames=state.frame||0;
  function tick(now){
   const dt=Math.min(95,Math.max(0,now-last));last=now;
   const next=t+direction*dt/plan.duration;
   const end=direction>0?next>=1:next<=0;
   if(end)frame=0;
   apply(next);meter(!end,now);
   if(!end)frame=requestAnimationFrame(tick);
   else label();
  }
  frame=requestAnimationFrame(tick);apply(t);label();
 }
 play.onclick=start;
 slider.oninput=()=>{cancel();apply(+slider.value/1000);label()};
 const levels=id=>id.startsWith('key-')?'卷三十 · 第七':id.startsWith('14-')?'卷三十 · 第五':id==='20-2'?'卷三十 · 第六':'';
 function stop(){cancel();if(state.fit)redraw(ref);state.fit=null;t=0;slider.value=0;status.textContent='';label()}
 function bind(doc,compiled){
  cancel();group=null;ref=compiled;recipe=doc;t=0;
  origin=compiled.entries.map(m=>m.origin.slice());
  groups=arrangements(doc,compiled);
  for(const o of Array.from(scope.options))if(o.value.startsWith('joint-'))o.remove();
  const choices=document.createElement('optgroup');choices.label='榫卯 · Joints';
  for(const [i,g] of groups.entries())choices.append(new Option(g.title,'joint-'+i));
  if(groups.length)scope.insertBefore(choices,scope.options[1]||null);
  scope.querySelectorAll('optgroup:empty').forEach(e=>e.remove());
  const param=new URLSearchParams(location.search).get('joint');
  if(!seen&&param&&groups[Number(param)-1])scope.value='joint-'+(Number(param)-1);
  if(doc.id.startsWith('key-')){
   scope.value='joint-0';scope.options[0].disabled=true;
  }
  seen=true;
 }
 function update(){
  cancel();t=0;slider.value=0;state.fit=null;status.textContent='';plan=null;
  group=groups.find((_,i)=>scope.value==='joint-'+i);
  const id=recipe.id,anim=!!group?.move.length;
  inspect.hidden=!group?.ports;label();play.hidden=slider.hidden=!anim;play.disabled=slider.disabled=state.compare;
  const help=group?.cut||doctrine[id]||(groups.length?'在「範圍」選一組，分看開口、承面與配件。 · Choose a joint in the scope menu.':'');
  bar.hidden=false;guide.textContent=help+(!group&&groups.some(g=>g.withdraw)?'　選栱號查看兩端承位 · Select an arm.':'');
  credit.textContent=[levels(id),group?.withdraw?'提放演示 · Study':anim?'推定試合 · Study':'',group?.evidence].filter(Boolean).join('　');
  state.relation=group?{...group,source:recipe.sha256}:null;
  nav.append(bar);layout();
  const n=group?groups.indexOf(group):-1;
  by('woodNotes')?.dispatchEvent(new CustomEvent('joint-change',{detail:n}));
 }
 function selected(ids){
  plan=prepare(ids);
  inspect.hidden=false;play.hidden=slider.hidden=!plan.multi;
  if(plan.multi){
   status.textContent=plan.exact?'試合 · Fit':plan.batches.length?'逐組 · Joints':'原位 · Parts';
   if(!plan.exact&&!plan.batches.length)credit.textContent+=' 按原位層次顯示，未確證的接點只作位置對讀。 · Placement sequence';
   if(plan.batches.length)guide.textContent=plan.batches.map(g=>g.title+'　'+g.cut).join('　');
  }
  inspect.textContent=group?.ports?'接口 · Links':'圖說 · Notes';
  label();
 }
 function compare(){stop();play.disabled=slider.disabled=true}
 window.addEventListener('pagehide',cancel);
 return {bind,stop,compare,update,selected,enable(){play.disabled=slider.disabled=false},
  ids(value){return groups.find((_,i)=>value==='joint-'+i)?.parts}};
}