import {watchPixelRatio} from '../pixel-ratio.mjs';
import {frameDraw} from './frame-draw.mjs';
import {compileFrame} from './compile.mjs';
import {hallShader,setLights} from '../hall/shading.mjs';
import {woodFragment} from '../hall/wood.mjs';

const $=id=>document.getElementById(id), state=globalThis.__frame={ready:false,stage:4,compare:false,variant:0,picking:false,picked:-1};
const params=new URLSearchParams(location.search),native=true;
const primary=$('model'),other=$('source'),btn=$('compare'),angle=$('angle'),color=$('color');
const math=Math, rad=math.PI/180,tan=math.tan(17.5*rad);
const views={iso:[19,13],front:[0,0],side:[90,0],rear:[180,0],top:[0,90],bottom:[0,-90]};
let rawBounds,center,span,dim,table,compiled,scope=null,ranges=null,metadata;
const chooser=$('scope'),plate=$('plate');
const plateID=['31-1','34','37','40-1'].includes(params.get('plate'))?params.get('plate'):'31-1';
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
function pick(e,canvas){
  const g=model.gl,r=canvas.getBoundingClientRect(),px=new Uint8Array(4);
  const x=Math.min(g.drawingBufferWidth-1,Math.max(0,Math.floor((e.clientX-r.left)/r.width*g.drawingBufferWidth)));
  const y=Math.min(g.drawingBufferHeight-1,Math.max(0,Math.floor((r.bottom-e.clientY)/r.height*g.drawingBufferHeight)));
  state.picking=true;render();
  g.readPixels(x,y,1,1,g.RGBA,g.UNSIGNED_BYTE,px);state.picking=false;
  const id=(px[0]+256*px[1])-1;
  const member=compiled.entries[id];
  state.picked=member&&member.role===px[2]&&(!scope||scope.has(id))?id:-1;
  const label=$('selection');
  label.textContent='';
  if(state.picked!==-1){
    const {first,count,stock,parent,origin}=member,record=table.stocks[stock];
    const post=recipe.posts.find(p=>p.member===id);
    const note=post?(post.seat!==null?'柱轴 '+post.axis+' · 对应上方记录 '+post.over.join('、'):'柱轴 '+post.axis+' · 上方对应待证'):
      parent!==null?'横组 '+parent+' · 槽位 '+(member.slot+1):'源记录 '+first+'–'+(first+count-1);
    label.textContent='图 '+recipe.id+' / '+id+' · 形体 '+stock+' · '+note+
      (record.placements['001']?' · 001 同形 '+record.placements['001']+' 次':'')+
      (record.placements['27-2']?' · 图 27-2 同形 '+record.placements['27-2']+' 次':'');
  }
  render();
}
function choose(){
  const selected=chooser.value,H=new Set(),all=compiled.entries;
  const add=list=>list.forEach(id=>{H.add(id);H.add(all[id].owner??id);});
  const cross=recipe.crosses;
  switch(selected){
    case 'posts':for(const p of recipe.posts)add([p.member]);break;
    case 'head':for(const p of recipe.posts)add([p.member,...p.over]);break;
    case 'cross':for(const [ids]of cross)add(ids);break;
    case 'bay':for(const [i,[ids]] of cross.entries())if(recipe.plan[i]?.[0]==='between')add(ids);break;
    case 'one':add(cross[0][0]);break;
    case 'corner':add(recipe.corners[0].arms);break;
    case 'corner2':add(recipe.corners[1].arms);break;
    case 'shared':for(const p of compiled.members)if(table.stocks[p.stock].placements['001'])add([p.id]);break;
  }
  scope=selected==='all'?null:H;
  ranges=scope?[]:null;
  if(scope)for(const r of all)if(H.has(r.id)){
    const end=ranges.length;
    if(end>0&&ranges[end-2]+ranges[end-1]===r.first)ranges[end-1]+=r.count;
    else ranges.push(r.first,r.count);
  }
  rawBounds=recipe.bounds;
  if(selected.startsWith('corner'))rawBounds=recipe.corners[selected==='corner'?0:1].bounds;
  if(selected==='one'){
    const ids=cross[0][0],r=recipe.parts[ids[0]],g=r[6]*table.spacing;
    const p=r.slice(2,5);p[2]+=22*g;
    rawBounds=[-1,1].map(m=>p.map(v=>v+m*62*g));
  }
  center=rawBounds[0].map((v,i)=>(v+rawBounds[1][i])/2);
  span=math.max(...rawBounds[0].map((v,i)=>rawBounds[1][i]-v));
  dim=rawBounds[0].map((v,i)=>(rawBounds[1][i]-v)/span);
  state.picked=-1;$('selection').textContent='';
  supports=cameraLimits(recipe);model.upload(table,compiled,scope);
  $('label').textContent='靠谱函数 · '+chooser.selectedOptions[0].textContent+
    (scope?' · '+fmt(model.members)+' 个显示区间':recipe.pending.length?' · '+recipe.pending.length+' 个区间待补':'');
  $('caption').textContent='图 '+plateID+' · GitHub 原件'+(scope?' · 同范围':'');
  Object.assign(state,{scope:selected,members:model.members,stocks:compiled.stocks.size,parameterBytes:model.bytes,summary:recipe.summary});
  reset(angle.value||'iso');resize();
}
function describe(){
  const h=recipe.summary;
  $('facts').textContent='图 '+recipe.id+' · '+recipe.title+'　'+fmt(h.posts)+' 根柱轴 · '+fmt(h.crosses)+' 组十一件横组';
  $('fact').textContent=recipe.caption+' '+(h.original===h.records?'原图范围已全部由母函数生成。':
    '由母函数生成 '+fmt(h.generated)+' / '+fmt(h.intervals)+' 个原件区间。余 '+recipe.pending.length+' 个只在左侧原件中保留。');
  $('sourceTitle').textContent='图 '+recipe.id+'　'+recipe.sourceTitle+'。原件坐标转换到开间、进深、竖向的顺序为 '+
    recipe.axes.map(a=>(a<0?'−':'+')+'XYZ'[Math.abs(a)-1]).join('、')+'。原文件比例不变。';
  $('assembly').textContent='每组由一座、两层横件和每层四个对称件构成。取座宽的 1/32 为一格，'+
    '上两层中心距座心 9.5、30.5 格。两边外侧承托中心距中线分别 26、41 格。'+
    h.plan.above+' 组与柱顶对中，'+h.plan.between+' 组位于相邻柱轴间。其余按原件位置保留。';
  $('check').textContent='本图共 '+fmt(h.families)+' 种局部形体，已核验 '+fmt(h.verified)+' 种。'+
    '逐次摆放检查原件和母函数的边界端点及内部取样，双向最大偏差 '+Math.max(h.test.source,h.test.function).toFixed(7)+
    ' 个源坐标单位。相对面积差最大 '+(h.test.area*100).toFixed(5)+'%。'+
    (h.copied?'同位置完全重叠的 '+h.copied+' 份保留独立记录并合并显示。':'');
  function link(url,name,size){
    const a=document.createElement('a');a.target='_blank';a.rel='noopener';a.href=url;
    a.textContent=name+(size?' · '+fmt(size)+' B':'');
    $('links').append(a,document.createTextNode('　'));
  }
  if(!native){
    link('../atlas/index.html?plate='+recipe.id,'原站图册',metadata.atlas);
    link('./Frames.KaoPu','构架原生包',metadata.bytes);
    link('./Frames.BUILD_REPORT.json','读回核验',metadata.test);
    link('./runtime-files.json','运行清单',metadata.list);
  }
  link('./'+recipe.id+'.native.json','图 '+recipe.id+' 姿态',metadata.size[recipe.id]);
  link('./bridges.native.json','与 001、图 27 的对应',metadata.bridges);
  link('../NOTICES.md','授權 · Licences',2131);
}
try{
  $('file').textContent=document.title;
  const read=async(path)=>{const r=await fetch(path);if(!r.ok)throw Error('读取失败 '+path);return r.json();};
  [table,recipe,metadata]=await Promise.all([read('./masters.native.json'),read('./'+plateID+'.native.json'),read(native?'./native-files.json':'./files.json')]);
  if(recipe.id!==plateID||table.origin!==metadata.commit)throw Error('版本与图号不符');
  btn.hidden=native;
  if(recipe.corners?.length===2){
    chooser.add(new Option('出角斜件 · 第一组','corner'));chooser.add(new Option('出角斜件 · 第二组','corner2'));
  }
  if([...chooser.options].some(o=>o.value===params.get('scope')))chooser.value=params.get('scope');
  for(const [id,label] of Object.entries(metadata.titles).sort((a,b)=>parseFloat(a[0])-parseFloat(b[0]))){
    plate.add(new Option('图 '+id+' · '+label,id));
  }
  plate.value=plateID;plate.onchange=()=>{
    const url=new URL(location.href);url.searchParams.set('plate',plate.value);
    if(state.compare)url.searchParams.set('compare','1');else url.searchParams.delete('compare');
    location.href=url;
  };
  if(parent!==window)parent.postMessage({type:'building-frame',plate:plateID,href:location.href},location.origin);
  const fragment=hallShader(woodFragment,true).replace('flat in float vStoneTop;','in float vHeight;flat in float vStoneTop;').replace('vWorld.y<vStoneTop','vHeight<vStoneTop');
  compiled=compileFrame(table,recipe);
  model=frameDraw(primary,false,{fragment,setUniforms});
  connect(primary);connect(other);
  $('change').onclick=()=>{state.variant++;schedule();};
  color.onchange=()=>{$('change').disabled=!color.value.startsWith('wood-');schedule();};
  btn.onclick=compare;chooser.onchange=choose;
  $('reset').onclick=()=>{chooser.value='all';angle.value='iso';choose();};
  angle.onchange=()=>{if(angle.value)reset(angle.value);};
  const obs=new ResizeObserver(resize);obs.observe(primary);obs.observe(other);
  describe();choose();watchPixelRatio(resize);
  if(model.gl.getError()!==model.gl.NO_ERROR)throw Error('构架上传失败');
  $('loading').hidden=true;Object.assign(state,{ready:true,plate:plateID});
  if(!native&&params.get('compare')==='1')await compare();
  window.addEventListener('pagehide',e=>{if(e.persisted)return;disposed=true;obs.disconnect();source?.dispose();model.dispose();});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule();});
}catch(e){fail(e);}
