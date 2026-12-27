import '../timber-notes.mjs';
import '../display-bar.mjs';
import {balance} from '../balance.mjs';
import {watchPixelRatio} from '../pixel-ratio.mjs';
import {frameDraw} from './grain-draw.mjs';
import {compileSection} from './compile.mjs';
import {sectionDepth,depthDomain} from './depth.mjs';
import {hallShader,setLights} from '../hall/shading.mjs';
import {woodFragment} from '../hall/wood.mjs';

const $=id=>document.getElementById(id), state=globalThis.__section={ready:false,stage:4,compare:false,variant:0,picking:false,picked:-1};
const params=new URLSearchParams(location.search),native=true;
const primary=$('model'),other=$('source'),btn=$('compare'),angle=$('angle'),color=$('color');
const math=Math, rad=math.PI/180,tan=math.tan(17.5*rad);
const views={iso:[19,13],front:[0,0],side:[90,0],rear:[180,0],top:[0,90],bottom:[0,-90]};
let rawBounds,center,span,dim,table,compiled,scope=null,ranges=null,metadata;
const chooser=$('scope'),plate=$('plate');
let plateID;
const wood={knotStyle:0,exposure:.42,damage:.04,grain:1.04,coatRough:.18,scale:1};
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
let model,source,recipe,supports,job=0,playing=0,zoom=1,yaw=0,pitch=0,pan=[0,0,0],distance=1,compareTicket=0,disposed=false;
// Camera support of oriented member bounds, shared by both panes.
function cameraLimits(data) {
  const {members,stocks}=compiled;
  const limits={};stocks.forEach(({skin},k)=>{
    const lo=[Infinity,Infinity,Infinity],hi=lo.map(x=>-x);
    const grow=q=>q.forEach((v,i)=>{lo[i]=Math.min(lo[i],v);hi[i]=Math.max(hi[i],v);});
    for(const r of skin) {
      if(r[0]===2){const a=Math.max(r[2],r[4]);grow([-a,-a,r[1]]);grow([a,a,r[3]]);continue;}
      for(let j=1;j<=4;j++)grow(r[0]===1?[r[j+8],r[j],r[j+4]]:[r[j],r[j+4],r[j+8]]);
    }
    limits[k]={lo,hi};
  });
  return members.filter(m=>!scope||scope.has(m.id)).map(m=>{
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
  gl.uniform3f(u('uLeftLight'),-2,1.5,-s+1.6);
  gl.uniform3f(u('uRightLight'),2,1.5,-s+1.6);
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
  job=0;if(!model||disposed||!supports)return;
  const [right,up,eye]=axes(), rows=[right,up,eye];
  const ratio=primary.width/primary.height;
  let maxZ=0;
  for(const x of [-.5,.5])for(const y of [-.5,.5])for(const z of [-.5,.5]){
    const p=[x*dim[0],y*dim[1],z*dim[2]],d=dot(p,eye);

    maxZ=math.max(maxZ,d);
  }
  distance=fitDistance(rows,ratio)/zoom;
  const offset=rows.map(r=>dot(pan,r));offset[2]+=distance;
  const near=math.max(.00055,offset[2]-maxZ-.01),far=math.max(near+.01,offset[2]+maxZ+.01);
  const camera=[1/(ratio*tan),1/tan,(far+near)/(far-near),2*far*near/(far-near)];
  const args={view:[0,1,2].flatMap(i=>rows.map(r=>r[i])),center,span,camera,offset,stage:state.stage};
  model.draw(args);
  if(state.compare&&source) {
    const c=[],v=[];
    recipe.axes.forEach((a,i)=>{
      const j=Math.abs(a)-1,f=Math.sign(a);c[j]=center[i]*f;
      for(let n=0;n<3;n++)v[3*j+n]=args.view[3*i+n]*f;
    });
    source.draw({...args,view:v,center:c,orange:true,ranges});
  }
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
  const pointers=new Map();let hit;
  c.oncontextmenu=e=>e.preventDefault();
  c.onpointerdown=e=>{hit=e.button===0&&pointers.size===0?[e.clientX,e.clientY]:null;c.focus({preventScroll:true});c.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);};
  c.onpointermove=e=>{
    const a=pointers.get(e.pointerId); if(!a)return;
    const dx=e.clientX-a[0],dy=e.clientY-a[1];
    pointers.set(e.pointerId,[e.clientX,e.clientY]);
    if(pointers.size===2){
      const b=[...pointers].find(([id])=>id!==e.pointerId)[1];
      dolly(math.hypot(e.clientX-b[0],e.clientY-b[1])/math.max(1,math.hypot(a[0]-b[0],a[1]-b[1])));move(dx/2,dy/2);
    }else if(e.shiftKey||e.buttons>1)move(dx,dy);else rotate(dx,dy);
  };
  c.onpointerup=e=>{
    pointers.delete(e.pointerId);
    if(hit&&Math.hypot(e.clientX-hit[0],e.clientY-hit[1])<3)pick(e,c);
    hit=null;
  };
  c.onlostpointercapture=c.onpointercancel=e=>pointers.delete(e.pointerId);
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
const fmt=n=>n.toLocaleString('en-US');

function announce(){
  const url=new URL(location.href);
  url.searchParams.set('plate',plateID);
  if(state.compare)url.searchParams.set('compare','1');else url.searchParams.delete('compare');
  history.replaceState(null,'',url);
  if(parent!==window)parent.postMessage({type:'building-section',plate:plateID,href:location.href},location.origin);
}
const appearance=['台基','石作','柱础','低柱','高柱','边界',null,'进深横材','承座','斗形件','横臂','立件',null,'梁形件',null,'斜材','椽列'];
function pick(e,c){
  if(!state.ready)return;
  const g=model.gl,r=c.getBoundingClientRect(),pixel=new Uint8Array(4);
  const x=Math.min(g.drawingBufferWidth-1,Math.max(0,Math.floor((e.clientX-r.left)/r.width*g.drawingBufferWidth)));
  const y=Math.min(g.drawingBufferHeight-1,Math.max(0,Math.floor((r.bottom-e.clientY)/r.height*g.drawingBufferHeight)));
  state.picking=true;render();g.readPixels(x,y,1,1,g.RGBA,g.UNSIGNED_BYTE,pixel);state.picking=false;
  const id=pixel[0]+256*pixel[1]-1, m=compiled.entries[id];
  state.picked=m&&m.role===pixel[2]&&(!scope||scope.has(id))?id:-1;
  const label=$('selection');label.textContent='';
  if(state.picked!==-1){
    const p=recipe.posts.find(a=>a.member===id);
    let text=appearance[m.role]+' '+id+' · 规格 '+m.stock;
    if(p)text+=' · 上方承座 '+p.seat+' · 横件 '+p.over.join('、')+' · 轴向高差 '+p.offset[2].toFixed(5);
    else if(m.parent!==null)text+=' · '+(m.kind==='cross'?'横组':'椽排')+' '+m.parent+' · 第 '+(m.slot+1)+' 位';
    text+=' · 原档记录 '+m.ranges.map(([a,b])=>a+'–'+(b-1)).join('、');
    label.textContent=text;
  }
  render();
}
function choose(){
  const selected=chooser.value,H=new Set();
  const add=ids=>ids.forEach(id=>{H.add(id);H.add(compiled.entries[id].owner??id);});
  switch(selected){
    case 'posts':for(const p of recipe.posts)add([p.member,p.deck]);break;
    case 'head':for(const p of recipe.posts)add([p.member,p.seat,...p.over]);break;
    case 'cross':for(const [ids]of recipe.crosses)add(ids);break;
    case 'one':add(recipe.crosses[0][0]);break;
    case 'course':for(const [ids]of recipe.courses)add(ids);break;
    case 'beams':for(const m of compiled.entries)if([7,13,15].includes(m.role))add([m.id]);break;
  }
  scope=selected==='all'?null:H;ranges=null;
  if(scope){
    ranges=[];
    const s=[...H].flatMap(id=>compiled.entries[id].ranges).sort(([a],[b])=>a-b);
    for(const [a,b]of s){
      const end=ranges.length;
      if(end>0&&ranges[end-2]+ranges[end-1]===a)ranges[end-1]+=b-a;
      else ranges.push(a,b-a);
    }
  }
  // A figure may contain several widely separated studies. Measure the
  // actual extents of the subset for both cameras, including its depth.
  rawBounds=recipe.bounds;
  if(selected==='one'){
    const p=recipe.parts[recipe.crosses[0][0][0]],u=p[6]*table.spacing,c=p.slice(2,5);c[2]+=22*u;
    rawBounds=[-1,1].map(sign=>c.map(v=>v+sign*62*u));
  }
  center=rawBounds[0].map((v,i)=>(v+rawBounds[1][i])/2);
  span=math.max(...rawBounds[0].map((v,i)=>rawBounds[1][i]-v));
  dim=rawBounds[0].map((v,i)=>(rawBounds[1][i]-v)/span);
  state.picked=-1;$('selection').textContent='';
  supports=cameraLimits(recipe);model.upload(table,compiled,scope);
  $('label').textContent='靠谱装配 · '+chooser.selectedOptions[0].textContent;
  $('caption').textContent='图 '+plateID+' · GitHub 原件'+(scope?' · 同范围':'');
  Object.assign(state,{scope:selected,members:model.members,stocks:compiled.stocks.size,parameterBytes:model.bytes,summary:recipe.summary});
  reset(angle.value||'iso');resize();
}
function describe(){
  const h=recipe.summary;
  $('facts').textContent='图 '+plateID+' · '+recipe.title+'　'+h.posts+' 柱 · '+h.families+' 种规格 · '+fmt(h.members)+' 件';
  $('fact').textContent=(plateID==='49'?'图中四套架位分列。':'')+(h.crosses?h.crosses+' 组横架各复用十一件。':'')+h.courses+' 列共 '+fmt(h.courseMembers)+' 件按原位排布。'+(h.repeated?h.repeated+' 个完全同位件保留独立记录并合显。':'');
  $('sourceTitle').textContent=recipe.category+' · '+recipe.sourceTitle;
  $('axes').textContent=recipe.postRows.map(r=>'台基 '+r.deck+'　中线 X '+r.mid.toFixed(4)+'　柱号 '+r.members.join('、')+'　柱距 '+r.pitch.map(x=>x.toFixed(4)).join(' / ')).join('。');
  const hg=recipe.posts.filter(p=>Math.abs(p.offset[2])>.0005),bg=recipe.posts.filter(p=>Math.abs(p.footOffset)>.0005);
  const desc=(p,x)=>'柱 '+p.member+' 与承座 '+p.seat+'　'+x.toFixed(5);
  $('gauges').textContent='按原档坐标检查，'+(hg.length?'以下柱顶存在标高差。'+hg.map(p=>desc(p,p.offset[2])).join('、')+'。':'柱顶与相邻承座标高差均小于 0.0005。')+(bg.length?'台基略斜，柱底与台基高差为 '+bg.map(p=>p.footOffset.toFixed(5)).join('、')+'。':'');
  $('check').textContent='核完 '+fmt(h.records)+' 条原件记录。双向抽样的最大偏差为 '+Math.max(h.metrics.maxForward,h.metrics.maxReverse).toFixed(8)+'，最大相对面积差为 '+(100*h.metrics.maxRelativeArea).toFixed(5)+'%。';
  const links=$('links');links.textContent='';
  function link(path,name,bytes){
    const a=document.createElement('a');a.href=path;a.target='_blank';a.rel='noopener';
    a.textContent=name+' · '+fmt(bytes)+' B';links.append(a,document.createTextNode('　'));
  }
  if(!native){link('./Sections.KaoPu','侧样原生包',metadata.bytes);link('./Sections.BUILD_REPORT.json','原生核验',metadata.test);link('./runtime-files.json','运行清单',metadata.list);}
  link('./'+plateID+'.native.json','图 '+plateID+' 位姿与关系',metadata.size[plateID]);
  link('./sections.native.json','共享母体参数',metadata.master);link('../NOTICES.md','授權 · Licences',2131);
}
const read=async(path)=>{const r=await fetch(path);if(!r.ok)throw Error('读取失败 '+path);return r.json();};
let loadTicket=0;
async function show(id,withSource){
  const tag=++loadTicket;compareTicket++;state.ready=false;state.error=null;state.comparisonError=null;
  state.compare=false;state.referenceFaces=0;btn.disabled=true;
  source?.dispose();source=null;supports=null;$('reference').hidden=true;btn.textContent='原件对照';btn.setAttribute('aria-pressed','false');
  $('loading').hidden=false;
  try{
    const next=await read('./'+id+'.native.json');if(tag!==loadTicket)return;
    plateID=id;plate.value=id;recipe=next;
    if(recipe.id!==plateID||table.origin!==metadata.commit)throw Error('版本与图号不符');
    compiled=compileSection(table,recipe);
    for(const option of chooser.options){
      option.disabled=['cross','one'].includes(option.value)&&!recipe.crosses.length;
    }
    chooser.value='all';angle.value='iso';describe();choose();
    if(model.gl.getError()!==model.gl.NO_ERROR)throw Error('构架上传失败');
    $('loading').hidden=true;btn.disabled=false;Object.assign(state,{ready:true,plate:plateID});
    if(withSource&&!native)await compare();
    if(tag===loadTicket)announce();
  }catch(e){if(tag===loadTicket)fail(e);}
}
try{
  $('file').textContent=document.title;
  [table,metadata]=await Promise.all([read('./sections.native.json'),read(native?'./native-files.json':'./files.json')]);
  btn.hidden=native;
  const ids=metadata.order;
  for(const id of ids)plate.add(new Option('图 '+id+' · '+metadata.titles[id],id));
  const fragment=hallShader(woodFragment,true).replace('flat in float vStoneTop;','in float vHeight;flat in float vStoneTop;').replace('vWorld.y<vStoneTop','vHeight<vStoneTop');
  model=frameDraw(primary,false,{fragment:sectionDepth(balance(fragment)),setUniforms(gl,p,args){
    depthDomain(gl,p,args);setUniforms(gl,p,args);
  }});
  plate.onchange=()=>show(plate.value,state.compare);
  connect(primary);connect(other);
  $('change').onclick=()=>{state.variant++;schedule();};
  color.onchange=()=>{$('change').disabled=!color.value.startsWith('wood-');schedule();};
  btn.onclick=compare;chooser.onchange=()=>{if(state.ready)choose();};
  $('reset').onclick=()=>{if(state.ready){chooser.value='all';angle.value='iso';choose();}};
  angle.onchange=()=>{if(angle.value)reset(angle.value);};
  const obs=new ResizeObserver(resize);obs.observe(primary);obs.observe(other);
  watchPixelRatio(resize);
  await show(ids.includes(params.get('plate'))?params.get('plate'):'32',params.get('compare')==='1');
  window.addEventListener('pagehide',e=>{if(e.persisted)return;disposed=true;obs.disconnect();source?.dispose();model.dispose();});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule();});
}catch(e){fail(e);}
