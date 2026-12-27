import {interfaceStudy} from '../treatise/fit.mjs';
import {setupDimensions} from './measure.mjs';
import {watchPixelRatio} from '../pixel-ratio.mjs';
import {frameDraw} from '../frames/frame-draw.mjs';
import {compileDetail} from './compile.mjs';
import {sectionDepth,depthDomain} from '../sections/depth.mjs';
import {hallShader,setLights} from '../timber-notes.mjs';
import {woodFragment} from '../hall/wood.mjs';

const $=id=>document.getElementById(id), state=globalThis.__detail={ready:false,stage:4,compare:false,variant:0,picking:false,picked:-1};
const params=new URLSearchParams(location.search),native=true;
const primary=$('model'),other=$('source'),btn=$('compare'),angle=$('angle'),color=$('color');
const math=Math, rad=math.PI/180,tan=math.tan(17.5*rad);
const views={iso:[19,13],front:[0,0],side:[90,0],rear:[180,0],top:[0,90],bottom:[0,-90]};
let rawBounds,center,span,dim,table,compiled,scope=null,ranges=null,metadata;
const chooser=$('scope'),plate=$('plate');
let plateID;
const dimensions=setupDimensions(primary,schedule);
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
  if(['02-1-1','02-2','02-3','02-4','02-5'].includes(plateID))distance*=1.13;
  const offset=rows.map(r=>dot(pan,r));offset[2]+=distance;
  const near=math.max(.00055,offset[2]-maxZ-.01),far=math.max(near+.01,offset[2]+maxZ+.01);
  const camera=[1/(ratio*tan),1/tan,(far+near)/(far-near),2*far*near/(far-near)];
  const args={view:[0,1,2].flatMap(i=>rows.map(r=>r[i])),center,span,camera,offset,stage:state.stage};
  model.draw(args);
  if(!state.picking)dimensions(plateID,compiled.members,scope,rawBounds,state.compare,args);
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
  const initial=chooser.value==='ang'?[15,14]:chooser.value==='cross'?[70,15]:recipe.angle;
  [yaw,pitch]=(view==='iso'?initial:views[view]).map(x=>x*rad);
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
const named=(id,title)=>'图 '+id+' · '+(title.startsWith(id+' · ')?title.slice(id.length+3):title);

function announce(){
  const url=new URL(location.href);
  url.searchParams.set('plate',plateID);
  if(state.compare)url.searchParams.set('compare','1');else url.searchParams.delete('compare');
  if(chooser.value&&chooser.selectedIndex!==0)url.searchParams.set('scope',chooser.value);else url.searchParams.delete('scope');
  history.replaceState(null,'',url);
  if(parent!==window)parent.postMessage({type:'building-detail',plate:plateID,href:location.href},location.origin);
}
const appearance={3:'原档半柱外壁',5:'参照体',7:'横材',8:'承座',9:'斗形件',10:'栱形件',12:'斜材',13:'华栱',14:'直头昂',15:'卷杀昂',16:'板形件',17:'短接材',18:'材样',19:'端部件'};
const names={2:'散枓',7:'交互枓',34:'方櫨枓',37:'泥道栱',39:'慢栱',41:'卷杀辅助片',42:'两卷头华栱',43:'骑槽檐栱',44:'丁头栱',46:'卷杀辅助片',47:'瓜子栱',48:'令栱',49:'鸳鸯交手栱',50:'半幅方櫨枓',51:'角柱方櫨枓',52:'角柱圜櫨枓',53:'半幅交互枓',54:'顺身开口交互枓',55:'交栿枓',56:'斜开口半幅',57:'斜开口交互枓',58:'齐心枓',63:'下昂卷杀',66:'批竹昂',68:'弧顶斜件',74:'直头斜件',76:'弧顶斜件'};
const kind=m=>names[m.stock]||appearance[m.role];
function identify(m){
  const stock=table.stocks[m.stock];
  let text='第 '+m.id+' 号　'+kind(m)+' · 规格 '+m.stock;
  if(m.kind==='cross')text+=' · 十一件横组第 '+(m.slot+1)+' 位';
  if(m.kind==='end')text+=' · 横栱 '+m.parent+' 号与两端散枓';
  if(m.stock===0)text+=' · 相对最大材 '+recipe.parts[m.id][6].toFixed(4);
  const ids=Object.keys(stock.uses).filter(z=>z!==plateID);
  if(ids.length)text+=' · 同形图 '+ids.join('、');
  if(stock.links?.['001'])text+=' · 001 有 '+stock.links['001'].count+' 次同族匹配';
  text+=' · 原档记录 '+m.ranges.map(([a,b])=>a+'–'+(b-1)).join('、');
  return text;
}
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
    label.textContent=identify(m);
  }
  render();
}
const lists=new Map();
function controls(){
  lists.clear();chooser.textContent='';
  function add(k,label,ids){
    if(ids&&ids.length===0)return;
    lists.set(k,ids);chooser.add(new Option(label,k));
  }
  const aux=compiled.members.filter(m=>[41,46,61].includes(m.stock));
  if(aux.length){
    const marked=new Set(aux.map(m=>m.id));
    add('solid','只看構件 · Members',compiled.members.filter(m=>!marked.has(m.id)).map(m=>m.id));
    add('all','連輔助圖 · With guides',null);
    add('guides','只看輔助圖 · Guides',aux.map(m=>m.id));
  }else add('all','全图',null);
  add('cross','十一件横组',recipe.cross);
  const group=(key,label,fn)=>add(key,label,compiled.members.filter(fn).map(m=>m.id));
  if(recipe.arms.length)add('ang','昂身与收头',recipe.arms.map(r=>r.index));
  if(recipe.parts.some(p=>p[0]===61))group('timber','隐去参照体',m=>m.stock!==61);
  if(recipe.groups.length)group('ends','横栱与两端散枓',m=>recipe.groups.some(([j,a,b])=>m.id===j||m.id===a||m.id===b));
  const pairs=table.common.filter(r=>r.source===plateID||r.target===plateID);
  for(const x of pairs){
    const source=x.source===plateID,k=source?x.target:x.source,index=source?0:1;
    const slots=x.slots.map(row=>row[index]);
    add('same-'+k,'与 '+k+' 同组的 '+slots.length+' 件',slots);
    const others=compiled.members.filter(m=>!slots.includes(m.id)).map(m=>m.id);
    add('diff-'+k,'与 '+k+' 不同的 '+others.length+' 件',others);
  }
  for(const [j,a,b]of recipe.groups)add('end-'+j,'横栱 '+j+' 与两端散枓',[j,a,b]);
  if(compiled.members.length>1)for(const m of compiled.members)add('one-'+m.id,'单看 '+m.id+' 号 · '+kind(m),[m.id]);
  chooser.hidden=lists.size===1;
}
// Compute the bounds directly from the registered boundary rules, never
// from a generated mesh. All subsets use the same transform on both sides.
function memberBounds(){
  const lo=[Infinity,Infinity,Infinity],hi=lo.map(x=>-x);
  for(const m of compiled.members){
    if(!scope.has(m.id))continue;
    const {skin}=compiled.stocks.get(m.stock);
    const include=v=>{
      for(let i=0;i<3;i++){
        const x=m.origin[i]+v[0]*m.axes[0][i]+v[1]*m.axes[1][i]+v[2]*m.axes[2][i];
        lo[i]=Math.min(lo[i],x);hi[i]=Math.max(hi[i],x);
      }
    };
    for(const q of skin){
      if(q[0]===2){
        for(let k=0;k<q[5];k++){
          const theta=2*Math.PI*k/q[5];
          for(const j of [1,3])include([q[j+1]*Math.cos(theta),q[j+1]*Math.sin(theta),q[j]]);
        }
        continue;
      }
      if(q[0]!==0&&q[0]!==1)throw Error('边界类型超出本图范围');
      for(let j=1;j<=4;j++)include(q[0]===0?[q[j],q[j+4],q[j+8]]:[q[j+8],q[j],q[j+4]]);
    }
  }
  return [lo,hi];
}
function choose(){
  study.update();
  const selected=chooser.value;
  scope=lists.get(selected)?new Set(lists.get(selected)):null;ranges=null;
  study.selected(scope);
  if(scope){
    ranges=[];
    const s=[...scope].flatMap(id=>compiled.entries[id].ranges).sort(([a],[b])=>a-b);
    for(const [a,b]of s){
      const end=ranges.length;
      if(end>0&&ranges[end-2]+ranges[end-1]===a)ranges[end-1]+=b-a;
      else ranges.push(a,b-a);
    }
  }
  rawBounds=scope?memberBounds():recipe.bounds;
  center=rawBounds[0].map((v,i)=>(v+rawBounds[1][i])/2);
  span=math.max(...rawBounds[0].map((v,i)=>rawBounds[1][i]-v));
  dim=rawBounds[0].map((v,i)=>(rawBounds[1][i]-v)/span);
  state.picked=-1;$('selection').textContent='';
  supports=cameraLimits(recipe);model.upload(table,compiled,scope);
  $('label').textContent='靠谱装配 · '+chooser.selectedOptions[0].textContent;
  $('caption').textContent='图 '+plateID+' · GitHub 原件'+(scope?' · 同范围':'');
  Object.assign(state,{scope:selected,members:model.members,stocks:compiled.stocks.size,parameterBytes:model.bytes,summary:recipe.summary});
  if(lists.has('solid'))$('facts').textContent=named(plateID,recipe.title)+'　顯示 '+model.members+' / '+compiled.members.length+' · '+chooser.selectedOptions[0].textContent;
  if(scope?.size===1&&selected!=='solid')$('selection').textContent=identify(compiled.entries[[...scope][0]]);
  reset(angle.value||'iso');resize();
}
function describe(){
  const h=recipe.summary;
  $('facts').textContent=named(plateID,recipe.title)+'　'+h.families+' 种规格 · '+fmt(h.members)+' 处摆放';
  const notes={
    '01-1':'八等材共用一个截面。按原图横向依次取同一母体的 '+recipe.parts.slice().sort((a,b)=>a[2]-b[2]).map(p=>p[6].toFixed(4)).join('、')+' 倍。',
    '01-2':'选“十一件横组”查看方櫨枓、泥道栱、慢栱、两对短接材与四个端枓。这套相对位置也见于整殿 001 的 '+table.bridges['001'].count+' 组。',
    '02-1-1':'兩卷頭華栱。卷殺輔助片長高比 16∶9，另見「連輔助圖」。','02-2':'泥道栱。斜置卷殺輔助片長高比 14∶9，另見「連輔助圖」。',
    '02-1-3':'两根半柱只有原档外壁，端部、切面不封口。',
    '03-1-2':'方形和圜形共用肩部、十字口、耳与一对斜口。圜形沿用原档每周 24 弦。',
    '04-1':'大参照体遮住部分木件。可选“隐去参照体”在两侧同时查看里面的件。',
    '04-2':'大参照体按档内位置保留。与 04-1 同位的 37 件可单看。',
    '04-1n':'保留原图裁短的尾部。与 04-1 中的 15 件共用相对位置。',
    '04-2n':'四个配件与 04-3n 相同，斜件采用直头。','04-3n':'四个配件与 04-2n 相同，斜件采用弧顶。'
  };
  $('fact').textContent=notes[plateID]||recipe.note||'';
  $('sourceTitle').textContent=recipe.titles.length?'原题 · '+recipe.titles.join('／'):'原档 '+plateID+' 未列入仓库主页。用途和名称待证。';
  const linksText=table.common.filter(r=>r.source===plateID||r.target===plateID).map(r=>r.source+' 与 '+r.target+' 在同一平移下有 '+r.slots.length+' 件相符。');
  if(recipe.arms.length)linksText.push('斜件局部纵轴在原档 XZ 平面的倾角为 '+recipe.arms[0].slope.toFixed(4)+'°。');
  if(h.linked)linksText.push('本图有 '+h.linked+' 件与 001 已核尺寸族匹配。各图单独保留朝向、比例和位置。');
  $('axes').textContent=linksText.join('')||'各个摆放保留来源区间、独立姿态和比例。';
  const diff=recipe.contacts.filter(r=>!r.paired);
  const offsets=recipe.groups.flatMap(([j,a,b,v])=>v.map((q,n)=>Math.abs(q[0])>.00008?'散枓 '+[a,b][n]+' 相对横栱 '+j+' 的横向偏移 '+q[0].toFixed(6)+'。':''));
  $('gauges').textContent=(recipe.groups.length?recipe.groups.length+' 组横栱与两端散枓按原位装配。'+(recipe.contacts.length-diff.length)+' 组接合标高通过中心和邻近点核对。':'')
    +diff.map(r=>'散枓 '+r.upper+' 底比栱 '+r.lower+' 顶低 '+Math.abs(r.dz).toFixed(6)+'。').join('')+offsets.join('')
    +(h.unpaired?'保留 '+h.unpaired+' 处原档非成对边界，含辅助片、开边或内片。':'');
  $('check').textContent='核完 '+fmt(h.records)+' 条原件记录。双向边界抽样的最大偏差为 '+Math.max(h.metrics.maxForward,h.metrics.maxReverse).toFixed(8)+'，最大相对面积差为 '+(100*h.metrics.maxRelativeArea).toFixed(5)+'%。';
  const links=$('links');links.textContent='';
  function link(path,name,bytes){
    const a=document.createElement('a');a.href=path;a.target='_blank';a.rel='noopener';
    a.textContent=name+' · '+fmt(bytes)+' B';links.append(a,document.createTextNode('　'));
  }
  if(!native&&metadata.bytes){link('./Details.KaoPu','材与斗栱原生包',metadata.bytes);link('./Details.BUILD_REPORT.json','原生核验',metadata.test);link('./runtime-files.json','运行清单',metadata.list);links.append('本页离线文件合计 '+fmt(metadata.total)+' B。　');}
  link('./'+plateID+'.native.json','图 '+plateID+' 位姿与关系',metadata.size[plateID]);
  link('./details.native.json','共享母体参数',metadata.master);link('../NOTICES.md','授權 · Licences',2131);
}
const read=async(path)=>{const r=await fetch(path);if(!r.ok)throw Error('读取失败 '+path);return r.json();};
let loadTicket=0;
// upload() clears the framebuffer. Finish the draw before this animation frame is presented.
const study=interfaceStudy({state,redraw(data){model.upload(table,data,scope);render()}});
async function show(id,withSource){
  study.stop();
  const tag=++loadTicket;compareTicket++;state.ready=false;state.error=null;state.comparisonError=null;
  state.compare=false;state.referenceFaces=0;btn.disabled=true;
  source?.dispose();source=null;supports=null;$('reference').hidden=true;btn.textContent='原件对照';btn.setAttribute('aria-pressed','false');
  $('loading').hidden=false;
  try{
    const next=await read('./'+id+'.native.json');if(tag!==loadTicket)return;
    plateID=id;plate.value=id;recipe=next;
    if(recipe.id!==plateID||table.origin!==metadata.commit)throw Error('版本与图号不符');
    compiled=compileDetail(table,recipe);
    controls();const request=tag===1?params.get('scope'):null;
    chooser.value=lists.has(request)?request:chooser.options[0].value;angle.value='iso';study.bind(recipe,compiled);describe();choose();
    if(model.gl.getError()!==model.gl.NO_ERROR)throw Error('构件上传失败');
    $('loading').hidden=true;btn.disabled=false;Object.assign(state,{ready:true,plate:plateID});
    if(withSource&&!native)await compare();
    if(tag===loadTicket)announce();
  }catch(e){if(tag===loadTicket)fail(e);}
}
try{
  $('file').textContent=document.title;
  [table,metadata]=await Promise.all([read('./details.native.json'),read(native?'./native-files.json':'./files.json')]);
  btn.hidden=native;
  const ids=metadata.order;
  for(const id of ids)plate.add(new Option(named(id,metadata.titles[id]),id));
  const fragment=hallShader(woodFragment,true).replace('flat in float vStoneTop;','in float vHeight;flat in float vStoneTop;').replace('vWorld.y<vStoneTop','vHeight<vStoneTop');
  model=frameDraw(primary,false,{fragment:sectionDepth(fragment),setUniforms(gl,p,args){
    depthDomain(gl,p,args);setUniforms(gl,p,args);
  }});
  plate.onchange=()=>show(plate.value,state.compare);
  connect(primary);connect(other);
  $('change').onclick=()=>{state.variant++;schedule();};
  color.onchange=()=>{$('change').disabled=!color.value.startsWith('wood-');schedule();};
  btn.onclick=compare;chooser.onchange=()=>{if(state.ready){choose();announce();}};
  $('reset').onclick=()=>{if(state.ready){chooser.selectedIndex=0;angle.value='iso';choose();announce();}};
  angle.onchange=()=>{if(angle.value)reset(angle.value);};
  const obs=new ResizeObserver(resize);obs.observe(primary);obs.observe(other);
  watchPixelRatio(resize);
  await show(ids.includes(params.get('plate'))?params.get('plate'):'01-2',params.get('compare')==='1');
  window.addEventListener('pagehide',e=>{if(e.persisted)return;disposed=true;obs.disconnect();source?.dispose();model.dispose();});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule();});
}catch(e){fail(e);}
