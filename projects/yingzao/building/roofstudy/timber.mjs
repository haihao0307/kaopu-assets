import {watchPixelRatio} from '../pixel-ratio.mjs';
import {frameDraw} from '../frames/frame-draw.mjs';
import {compileRoof,roofSeed} from './compile.mjs';
import {sectionDepth,depthDomain} from '../sections/depth.mjs';
import {hallShader,setLights} from '../timber-notes.mjs';
import {woodFragment} from '../hall/wood.mjs';

const $=id=>document.getElementById(id), state=globalThis.__roofstudy={ready:false,stage:4,compare:false,variant:0,picking:false,picked:-1};
const params=new URLSearchParams(location.search),native=true;
const primary=$('model'),other=$('source'),btn=$('compare'),angle=$('angle'),color=$('color');
const math=Math, rad=math.PI/180,tan=math.tan(17.5*rad);
const views={iso:[19,13],front:[0,0],side:[90,0],rear:[180,0],top:[0,90],bottom:[0,-90]};
let rawBounds,center,span,dim,table,compiled,scope=null,ranges=null,metadata;
const chooser=$('scope'),plate=$('plate');
let plateID,pavilion=null,proof;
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
  if(parent!==window)parent.postMessage({type:'building-roofstudy',plate:plateID,href:location.href},location.origin);
}
const appearance=[null,null,'柱础',null,'木柱','标尺界片',null,'横材','承座','斗形件','横臂','角铺作',null,'梁形件','顶心与尖架','斜材',null,'角梁'];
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
    let text=appearance[m.role]+' '+id+' · 规格 '+m.stock;
    if(m.parentID!==undefined&&plateID!=='27-2')text+=' · 图 27-2 母件 '+m.parentID;
    if(plateID==='26'&&['west','east'].includes(m.group))text+=' · '+(m.group==='west'?'左':'右')+'铺作第 '+(m.slot+1)+' 位';
    if(m.group==='round')text+=' · 自脊起第 '+(m.slot+1)+' 道';
    text+=' · 原档记录 '+m.ranges.map(([a,b])=>a+'–'+(b-1)).join('、');
    label.textContent=text;
  }
  render();
}
function limits(){
  // Bound the subset in world coordinates without changing the model or
  // interpolating any element of its original assembly.
  const low=[Infinity,Infinity,Infinity],high=low.map(v=>-v);
  for(const m of compiled.members)if(scope.has(m.id)){
    const put=([x,y,z])=>m.origin.forEach((v,i)=>{
      const q=v+x*m.axes[0][i]+y*m.axes[1][i]+z*m.axes[2][i];
      low[i]=Math.min(low[i],q);high[i]=Math.max(high[i],q);
    });
    for(const e of compiled.stocks.get(m.stock).skin){
      if(e[0]===2){
        const r=Math.max(e[2],e[4]);
        for(const h of [e[1],e[3]])for(const x of [-r,r])for(const y of [-r,r])put([x,y,h]);
      }else for(let i=1;i<=4;i++)put(e[0]===1?[e[i+8],e[i],e[i+4]]:[e[i],e[i+4],e[i+8]]);
    }
  }
  if(!low.every(Number.isFinite))throw Error('界片范围无效');
  return [low,high];
}
const scopes={
  '26':[['all','全图'],['slope','举折与横材'],['round','六道圆材'],['pair','两侧铺作'],['west','左侧铺作'],['east','右侧铺作'],['loose','低处另置件']],
  '27-3':[['all','全图'],['tip','顶心与四向斜材'],['isolated','另置角梁']],
  common:[['all','全架'],['postRow','柱础与柱网'],['brackets','柱上铺作'],['rails','横架'],['tip','顶心与四向斜材'],['hips','角梁']]
};
function choose(){
  const selected=chooser.value;
  const take=({id,group})=>selected===group||(selected==='solid'&&group!=='diagram')||
     (selected==='slope'&&(group==='round'||id>=169))||
     (selected==='pair'&&(group==='west'||group==='east'))||
     (selected==='loose'&&[166,167,168].includes(id))||
     (selected==='postRow'&&(group==='feet'||group==='posts'))||
     (selected==='pavilion'&&group!=='sheet');
  scope=selected==='all'?null:new Set(compiled.members.filter(take).map(x=>x.id));ranges=null;
  if(scope){
    ranges=[];
    const s=[...scope].flatMap(id=>compiled.entries[id].ranges).sort(([a],[b])=>a-b);
    for(const [a,b]of s){
      const end=ranges.length;
      if(end>0&&ranges[end-2]+ranges[end-1]===a)ranges[end-1]+=b-a;
      else ranges.push(a,b-a);
    }
  }
  rawBounds=scope?limits():recipe.bounds;
  center=rawBounds[0].map((v,i)=>(v+rawBounds[1][i])/2);
  span=math.max(...rawBounds[0].map((v,i)=>rawBounds[1][i]-v));
  dim=rawBounds[0].map((v,i)=>(rawBounds[1][i]-v)/span);
  state.picked=-1;$('selection').textContent='';
  supports=cameraLimits(recipe);model.upload(compiled.upload,compiled,scope);
  $('label').textContent='靠谱装配 · '+chooser.selectedOptions[0].textContent;
  $('caption').textContent='图 '+plateID+' · GitHub 原件'+(scope?' · 同范围':'');
  Object.assign(state,{scope:selected,members:model.members,stocks:compiled.stocks.size,parameterBytes:model.bytes,summary:recipe.summary});
  if(['27-1','26'].includes(plateID))$('facts').textContent='圖 '+plateID+' · '+recipe.title+'　顯示 '+model.members+' / '+compiled.members.length+' · '+chooser.selectedOptions[0].textContent;
  reset(angle.value||'iso');resize();
}
function describe(){
  const h=proof.plates[plateID];
  $('facts').textContent='图 '+plateID+' · '+recipe.title+'　'+h.families+' 种规格 · '+fmt(h.members)+' 项';
  const txt={
    '26':['左右铺作各复用 80 件。六根同形圆材顺坡排列，低处另有一根与两片界标。原图没有完整屋顶。','以脊心 X '+table.plates['26'].mirrorX.toFixed(6)+' 为镜面，两侧铺作原位镜放偏差不超过 0.00003。六道圆材轴距 '+table.plates['26'].pitch.toFixed(6)+'。','自脊起第三根圆材前端沿进深退入 14.96063，顶面比同轴薄片上缘低 0.65356。两者分别照原位保留。'],
    '27-1':['梁架下方的斜向豎片沒有厚度，作用待考。可選「連輔助圖」對照。','首两条原档记录组成无厚度竖片，作用待证。其余 56,112 条经转向和平移与图 27-2 逐条对应。','四角各复用 50 件，补间八处各复用 35 件。原档重合记录的身份分配按相邻记录顺序核对。'],
    '27-2':['四柱亭架。图 27-4 与本图共用同一份三维原件。','柱础与柱各四，四角各复用 50 件，补间八处各复用 35 件。','原件与重建同机位对照。未补瓦作与四周台基。'],
    '27-3':['四组三节斜材环抱顶心，另有一副移开的角梁。其分置方式沿用原图。','顶心与四向斜材从图 27-2 的对应位置反变换。两段角梁还需镜向和单独移位。','图中只给出一副分置角梁。未按另外三角补做。'],
    '27-4':['与图 27-2 原始三维逐字节相同。此处从另一角度看同一座亭架。','原站分别标注甲甲、乙乙断面，压缩包中的模型散列一致。','母件、姿态和木纹种子完全复用，原始图号和打开视角分别保留。']
  }[plateID];
  $('fact').textContent=txt[0];$('sourceTitle').textContent='原图题名 · '+recipe.sourceTitle;
  $('axes').textContent=txt[1];$('gauges').textContent=txt[2];
  $('check').textContent='核完 '+fmt(h.sources)+' 条原件记录，双向抽样最大偏差 '+Math.max(h.maxForward,h.maxReverse).toFixed(8)+'。原件中 '+h.open+' 项含开口或多邻边，按原貌保留。';
  const links=$('links');links.textContent='';
  function link(path,name,bytes){
    const a=document.createElement('a');a.href=path;a.target='_blank';a.rel='noopener';
    a.textContent=name+' · '+fmt(bytes)+' B';links.append(a,document.createTextNode('　'));
  }
  if(!native){link('./RoofStudy.KaoPu','举折与亭榭原生包',metadata.bytes);link('./RoofStudy.BUILD_REPORT.json','原生核验',metadata.test);link('./runtime-files.json','运行清单',metadata.list);}
  link('./roof.native.json','举折参数与亭架排布',metadata.master);
  if(plateID!=='26')link('../pavilion27/pavilion.native.json','亭架共享母件',112397);
  link('./verification.json','形体核验',metadata.verify);link('../NOTICES.md','授權 · Licences',2131);
}
const read=async(path)=>{const r=await fetch(path);if(!r.ok)throw Error('读取失败 '+path);return r.json();};
let loadTicket=0;
async function show(id,withSource){
  const tag=++loadTicket;compareTicket++;state.ready=false;state.error=null;state.comparisonError=null;
  state.compare=false;state.referenceFaces=0;btn.disabled=true;
  source?.dispose();source=null;supports=null;$('reference').hidden=true;btn.textContent='原件对照';btn.setAttribute('aria-pressed','false');
  $('loading').hidden=false;
  try{
    if(id!=='26'&&!pavilion){
      const req=await fetch('../pavilion27/pavilion.native.json');
      if(!req.ok)throw Error('亭架共用参数未能读取');
      const raw=await req.arrayBuffer();
      if(await digest(raw)!==table.sharedPavilion)throw Error('图 27 共用母件已改动');
      pavilion=JSON.parse(new TextDecoder().decode(raw));
    }
    if(tag!==loadTicket)return;
    plateID=id;plate.value=id;recipe=table.plates[id];
    if(recipe.id!==plateID||table.origin!==metadata.commit)throw Error('版本与图号不符');
    compiled=compileRoof(table,pavilion,id);views.iso=recipe.angle;
    const choices=(scopes[id]||scopes.common).slice();
    if(id==='27-1')choices.unshift(['pavilion','只看亭架 · Frame'],['sheet','斜向豎片 · Guide']);
    if(id==='26')choices.unshift(['solid','只看構件 · Members'],['diagram','基準片 · Guides']);
    if(['27-1','26'].includes(id))choices.find(x=>x[0]==='all')[1]='連輔助圖 · With guides';
    chooser.replaceChildren(...choices.map(([key,title])=>new Option(title,key)));
    chooser.selectedIndex=0;angle.value='iso';describe();choose();
    if(model.gl.getError()!==model.gl.NO_ERROR)throw Error('构架上传失败');
    $('loading').hidden=true;btn.disabled=false;Object.assign(state,{ready:true,plate:plateID});
    if(withSource&&!native)await compare();
    if(tag===loadTicket)announce();
  }catch(e){if(tag===loadTicket)fail(e);}
}
try{
  $('file').textContent=document.title;
  [table,metadata,proof]=await Promise.all([read('./roof.native.json'),read(native?'./native-files.json':'./files.json'),read('./verification.json')]);
  btn.hidden=native;
  const ids=metadata.order;
  for(const id of ids)plate.add(new Option('图 '+id+' · '+metadata.titles[id],id));
  const fragment=hallShader(woodFragment,true).replace('flat in float vStoneTop;','in float vHeight;flat in float vStoneTop;').replace('vWorld.y<vStoneTop','vHeight<vStoneTop');
  model=frameDraw(primary,false,{fragment:sectionDepth(roofSeed(fragment)),setUniforms(gl,p,args){
    depthDomain(gl,p,args);setUniforms(gl,p,args);
  }});
  plate.onchange=()=>show(plate.value,state.compare);
  connect(primary);connect(other);
  $('change').onclick=()=>{state.variant++;schedule();};
  color.onchange=()=>{$('change').disabled=!color.value.startsWith('wood-');schedule();};
  btn.onclick=compare;chooser.onchange=()=>{if(state.ready)choose();};
  $('reset').onclick=()=>{if(state.ready){chooser.selectedIndex=0;angle.value='iso';choose();}};
  angle.onchange=()=>{if(angle.value)reset(angle.value);};
  const obs=new ResizeObserver(resize);obs.observe(primary);obs.observe(other);
  watchPixelRatio(resize);
  await show(ids.includes(params.get('plate'))?params.get('plate'):'26',params.get('compare')==='1');
  window.addEventListener('pagehide',e=>{if(e.persisted)return;disposed=true;obs.disconnect();source?.dispose();model.dispose();});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule();});
}catch(e){fail(e);}
