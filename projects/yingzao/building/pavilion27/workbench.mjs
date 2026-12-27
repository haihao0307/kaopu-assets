import {watchPixelRatio} from '../pixel-ratio.mjs';
import {pavilionDraw} from './pavilion-draw.mjs';
import {compilePavilion} from './mother.mjs';
import {hallShader,setLights} from '../hall/shading.mjs';
import {woodFragment} from '../hall/wood.mjs';

const $=id=>document.getElementById(id), state=globalThis.__pavilion27={ready:false,stage:4,compare:false,variant:0,picking:false,picked:-1};
const params=new URLSearchParams(location.search),native=true;
const primary=$('model'),other=$('source'),btn=$('compare'),angle=$('angle'),color=$('color');
const math=Math, rad=math.PI/180,tan=math.tan(17.5*rad);
const views={iso:[24,14],front:[0,0],side:[90,0],rear:[180,0],top:[0,90],bottom:[0,-90]};
const rawBounds=[[-310.5813293457031,-296.60784912109375,0],[133.09178161621094,147.06527709960938,289.5726623535156]];
const center=rawBounds[0].map((v,i)=>(v+rawBounds[1][i])/2);
const span=math.max(...rawBounds[0].map((v,i)=>rawBounds[1][i]-v));
const dim=rawBounds[0].map((v,i)=>(rawBounds[1][i]-v)/span);
const wood={knotStyle:0,exposure:.42,damage:.04,grain:1.04,coatRough:.18,scale:1};
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
let model,source,recipe,supports,job=0,playing=0,zoom=1,yaw=0,pitch=0,pan=[0,0,0],distance=1,compareTicket=0,disposed=false;
// Camera support of oriented member bounds, shared by both panes.
function cameraLimits(data) {
  const {members,stocks}=compilePavilion(data);
  const limits=stocks.map(({skin})=>{
    const lo=[Infinity,Infinity,Infinity],hi=lo.map(x=>-x);
    const grow=q=>q.forEach((v,i)=>{lo[i]=Math.min(lo[i],v);hi[i]=Math.max(hi[i],v);});
    for(const r of skin) {
      if(r[0]===2){const a=Math.max(r[2],r[4]);grow([-a,-a,r[1]]);grow([a,a,r[3]]);continue;}
      for(let j=1;j<=4;j++)grow(r[0]===1?[r[j+8],r[j],r[j+4]]:[r[j],r[j+4],r[j+8]]);
    }
    return {lo,hi};
  });
  return members.map(m=>{
    const {lo,hi}=limits[m.stock];
    return {origin:m.origin.map((v,i)=>(v-center[i])/span),edges:m.axes.map((axis,i)=>({a:lo[i]/span,b:hi[i]/span,axis}))};
  });
}
function fitDistance(rows,ratio) {
  const [right,up,eye]=rows;
  const directions=[right,right,up,up].map((r,i)=>r.map((t,j)=>eye[j]+(i%2?-1:1)*1.125*t/(tan*(i<2?ratio:1))));
  let value=0;
  for(const s of supports)for(const dir of directions) {
    let depth=dot(s.origin,dir);
    for(const e of s.edges){const d=dot(dir,e.axis);depth+=d*(d<0?e.a:e.b);}
    value=Math.max(value,depth);
  }
  return value;
}
function fail(e) {state.error=String(e?.message||e);$('loading').textContent=state.error;$('loading').hidden=false;console.error(e);}
function setUniforms(gl,p,{offset,view}) {
  const u=x=>gl.getUniformLocation(p,x),s=offset[2];
  gl.uniform3f(u('uEye'),0,0,0);
  gl.uniform3f(u('uLeftLight'),-2,2,-s+1.6);
  gl.uniform3f(u('uRightLight'),2,1,-s+1.6);
  const basis=[0,1,2].map(j=>[view[j],view[j+3],view[j+6]].map(v=>v*span));
  const origin=center.map((v,i)=>v+dot(offset,basis.map(col=>col[i])));
  gl.uniformMatrix4fv(u('uViewToStone'),false,[...basis.flatMap(a=>[...a,0]),...origin,1]);
  setLights(gl,p,wood,color,state,{right:{x:1,y:0,z:0},up:{x:0,y:1,z:0},span:1});
}
function axes() {
  const s=math.sin(yaw),c=math.cos(yaw),t=math.sin(pitch),f=math.cos(pitch);
  return [[c,s,0],[-s*t,c*t,f],[s*f,-c*f,t]];
}
function render(){
  job=0;if(!model||disposed)return;
  const [right,up,eye]=axes(), rows=[right,up,eye];
  const ratio=primary.width/primary.height;
  let fit=0,maxZ=0;
  for(const x of [-.5,.5])for(const y of [-.5,.5])for(const z of [-.5,.5]){
    const p=[x*dim[0],y*dim[1],z*dim[2]],d=dot(p,eye);
    fit=math.max(fit,d+math.max(math.abs(dot(p,right))/ratio,math.abs(dot(p,up)))*1.04/tan);
    maxZ=math.max(maxZ,d);
  }
  distance=fitDistance(rows,ratio)/zoom;
  const offset=rows.map(r=>dot(pan,r));offset[2]+=distance;
  const near=math.max(.00055,offset[2]-maxZ-.01),far=math.max(near+.01,offset[2]+maxZ+.01);
  const camera=[1/(ratio*tan),1/tan,(far+near)/(far-near),2*far*near/(far-near)];
  const args={view:[0,1,2].flatMap(i=>rows.map(r=>r[i])),center,span,camera,offset,stage:state.stage};
  model.draw(args);
  if(state.compare&&source)source.draw({...args,orange:true});
  Object.assign(state,{pose:{yaw,pitch,zoom,pan,offset,camera},width:primary.width,height:primary.height,frame:(state.frame||0)+1,material:color.value});
}
function schedule(){if(!job&&!disposed)job=requestAnimationFrame(render);}
function resize(){
  if(disposed)return;
  for(const c of [primary,other]){
    if(!c.clientWidth||!c.clientHeight) continue;
    const r=c.getBoundingClientRect(),w=math.max(1,math.round(r.width*devicePixelRatio)),h=math.max(1,math.round(r.height*devicePixelRatio));
    if(c.width!==w||c.height!==h){c.width=w;c.height=h;}
  }
  render();
}
function reset(view='iso') {
  [yaw,pitch]=views[view].map(x=>x*rad);
  pan=[0,0,0];zoom=1;angle.value=view;schedule();
}
function rotate(dx,dy){
  yaw-=dx*.006;pitch=math.max(-math.PI/2,math.min(math.PI/2,pitch+.006*dy));angle.value='';schedule();
}
function move(dx,dy){
  const [right,up]=axes(),d=2*distance*tan/primary.clientHeight;
  pan=pan.map((v,i)=>v+(dy*up[i]-dx*right[i])*d);schedule();
}
function dolly(f){zoom=math.max(.42,math.min(27,zoom*f));schedule();}
function connect(c){
  const pointers=new Map();
  c.oncontextmenu=e=>e.preventDefault();
  c.onpointerdown=e=>{c.focus({preventScroll:true});c.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);};
  c.onpointermove=e=>{
    const a=pointers.get(e.pointerId); if(!a)return;
    const dx=e.clientX-a[0],dy=e.clientY-a[1];
    pointers.set(e.pointerId,[e.clientX,e.clientY]);
    if(pointers.size===2){
      const b=[...pointers].find(([id])=>id!==e.pointerId)[1];
      dolly(math.hypot(e.clientX-b[0],e.clientY-b[1])/math.max(1,math.hypot(a[0]-b[0],a[1]-b[1])));move(dx/2,dy/2);
    }else if(e.shiftKey||e.buttons>1)move(dx,dy);else rotate(dx,dy);
  };
  c.onpointerup=c.onlostpointercapture=c.onpointercancel=e=>pointers.delete(e.pointerId);
  c.addEventListener('wheel',e=>{e.preventDefault();dolly(math.exp(-e.deltaY*.001));},{passive:false});
  c.onkeydown=e=>{
    const keys={ArrowLeft:()=>rotate(-16,0),ArrowRight:()=>rotate(16,0),ArrowUp:()=>rotate(0,16),ArrowDown:()=>rotate(0,-16),Home:()=>reset(),'+':()=>dolly(1.18),'-':()=>dolly(1/1.18)};
    if(keys[e.key]){e.preventDefault();keys[e.key]();}
  };
  c.addEventListener('webglcontextlost',e=>{e.preventDefault();fail('显卡上下文已丢失，请重新加载。');});
  c.addEventListener('webglcontextrestored',()=>location.reload());
}
async function digest(d) {return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',d)),x=>x.toString(16).padStart(2,'0')).join('');}
async function compare(){}
function stop(){clearTimeout(playing);playing=0;$('play').textContent=state.stage===4?'从头演示':'播放';}
function stage(i){
  state.stage=i;$('count').textContent='已装配 '+recipe.stages[i].cumulative+' / 541 件';
  for(const b of $('steps').querySelectorAll('[data-step]'))b.setAttribute('aria-pressed',String(+b.dataset.step===i));
  if(!playing)stop();schedule();
}
function tick(){
  stage((state.stage+1)%5);
  if(state.stage===4)stop();else{playing=setTimeout(tick,3550);$('play').textContent='暂停';}
}
try {
  $('file').textContent=document.title;
  btn.hidden=native;
  recipe=await fetch('./pavilion.native.json').then(r=>r.json());
  if(recipe.schema!=='kaopu.yingzao.27/1'||recipe.stages[4].cumulative!==541)throw Error('亭榭母体身份不完整');
  supports=cameraLimits(recipe);
  model=pavilionDraw(primary,false,{fragment:hallShader(woodFragment,true),setUniforms});
  model.upload(recipe);
  for(const r of recipe.stages) {
    const b=document.createElement('button');b.type='button';b.dataset.step=r.id;b.textContent=(r.id+1)+' '+r.label;
    b.onclick=()=>{stop();stage(r.id);};$('steps').append(b);
  }
  connect(primary);connect(other);
  $('play').onclick=()=>{if(playing)stop();else tick();};
  $('change').onclick=()=>{state.variant++;schedule();};
  color.onchange=()=>{$('change').disabled=!color.value.startsWith('wood-');schedule();};
  btn.onclick=compare;$('reset').onclick=()=>reset();angle.onchange=()=>reset(angle.value);
  const obs=new ResizeObserver(resize);obs.observe(primary);obs.observe(other);
  reset();stage(4);watchPixelRatio(resize);
  if(model.gl.getError()!==model.gl.NO_ERROR)throw Error('亭榭上传失败');
  $('loading').hidden=true;Object.assign(state,{ready:true,members:model.members});
  if(!native&&params.get('compare')==='1')await compare();
  window.addEventListener('pagehide',e=>{if(e.persisted)return;disposed=true;stop();obs.disconnect();source?.dispose();model.dispose();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else schedule();});
} catch(e){fail(e);}
