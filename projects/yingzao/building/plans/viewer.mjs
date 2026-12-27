import {watchPixelRatio} from '../pixel-ratio.mjs';
import {frameDraw} from './draw.mjs';
import {compilePlan} from './compile.mjs';
import {hallShader,setLights} from '../hall/shading.mjs';
import {woodFragment} from '../hall/wood.mjs';

const $=id=>document.getElementById(id), state=globalThis.__plan={ready:false,stage:4,compare:false,variant:0,picking:false,picked:-1};
const params=new URLSearchParams(location.search),native=true;
const primary=$('model'),other=$('source'),btn=$('compare'),angle=$('angle'),color=$('color');
const math=Math, rad=math.PI/180,tan=math.tan(17.5*rad);
const views={iso:[17,28],oblique:[-149,19],front:[0,0],side:[90,0],rear:[180,0],top:[0,90],bottom:[0,-90]};
let rawBounds,center,span,dim,table,compiled,scope=null,ranges=null,metadata;
const chooser=$('scope'),plate=$('plate');
const plateID=['30','33','36','39','28-2','29-2','28-1','29-1'].includes(params.get('plate'))?params.get('plate'):'30';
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
    source.draw({...args,view:v,center:c,orange:true,ranges,markRanges:state.markRanges});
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
    const {family}=record,post=recipe.posts.find(p=>p.member===id||p.seat===id);
    const labels={post:'立柱',seat:'柱脚方片',step:'踏步',rim:'台角石件',flank:'踏道斜边',wall:'围护',bar:'地盘内横长件',plinth:'台身',symbol:'圆记',stroke:'细线',board:'底板'};
    const notes=[labels[family]+' '+id,'规格 '+stock];
    const cell=recipe.grid.nodes.find(([a])=>a===(post?.member??id));
    if(cell)notes.push('第 '+(cell[2]+1)+' 排，第 '+(cell[1]+1)+' 轴');
    if(post){
      notes.push('柱 '+post.member+' 配方片 '+post.seat);
      if(Math.abs(post.delta[2])>.001)notes.push('柱底比台面低 '+(-post.delta[2]).toFixed(4));
      const getId=r=>r.pairs.find(([a])=>a===post.member)?.[1];
      const frame=getId(recipe.withFrame),axis=getId(recipe.with001);
      notes.push(frame===undefined?'对应剖架未画此柱':'图 '+recipe.withFrame.id+' 柱 '+frame);
      if(axis!==undefined)notes.push('001 柱组 '+table.evidence001.aliases[axis].join('、'));
      else if(recipe.with001.missing?.includes(post.member))notes.push('001 此位无柱');
      if(record.fromFrames!==undefined)notes.push('共用剖架规格 '+record.fromFrames);
    }else if(member.relation?.kind==='flight'){
      const {group,slot}=member.relation;notes.push('第 '+(group+1)+' 座踏道',slot<12?'第 '+(slot+1)+' 级':slot===12?'左斜边':'右斜边');
    }else if(member.relation?.kind==='corner')notes.push('第 '+(member.relation.group+1)+' 组台角');
    else if(family==='symbol'){
      const match=recipe.related.pairs.find(([,b])=>b===id);
      notes.push(match?'对应图 '+recipe.plan+' 柱 '+match[0]:'图 '+recipe.plan+' 此位无柱');
    }
    notes.push('原记录 '+first+'–'+(first+count-1));
    label.textContent=notes.join(' · ');
  }
  render();
}
function choose(){
  const selected=chooser.value,H=new Set(),all=compiled.entries,by=recipe.byFamily;
  const add=list=>list?.forEach(id=>{H.add(id);H.add(all[id].owner??id);});
  const addPosts=ids=>{for(const p of recipe.posts)if(ids.includes(p.member))add([p.member,p.seat]);};
  if(selected==='posts')addPosts(by.post);
  if(selected==='exterior'||selected==='interior')addPosts(by.post.filter(j=>all[j].role===(selected==='exterior'?3:4)));
  if(selected==='walls'){add(by.wall);add(by.bar);}
  if(selected==='foundation')for(const name of ['plinth','flank','rim','step'])add(by[name]);
  if(selected==='stairs'){add(by.step);add(by.flank);}
  if(selected==='flight'){
    const f=recipe.flights.find(t=>t.sign>0);add(f.steps);add(f.flanks);
  }
  if(selected==='corner')add(recipe.corners[0].members);
  if(selected==='foot'){
    const p=recipe.posts.find(p=>all[p.member].role===4);add([p.member,p.seat]);
  }
  if(selected==='shared')addPosts(by.post.filter(j=>table.stocks[all[j].stock].fromFrames!==undefined));
  if(selected==='missing')addPosts(recipe.withFrame.missing);
  if(selected==='difference')addPosts(recipe.with001.missing);
  if(selected==='marks'){add(by.stroke);add(by.symbol);}
  if(selected==='symbols')add(by.symbol);
  if(selected==='extra')add(recipe.related.extra);
  if(selected==='strokes')add(by.stroke);
  scope=selected==='all'?null:H;
  if(scope&&!H.size)throw Error('所选范围没有有效构件');
  ranges=scope?[]:null;
  if(scope)for(const r of all)if(H.has(r.id)){
    const end=ranges.length;
    if(end>0&&ranges[end-2]+ranges[end-1]===r.first)ranges[end-1]+=r.count;
    else ranges.push(r.first,r.count);
  }
  rawBounds=recipe.bounds;
  center=rawBounds[0].map((v,i)=>(v+rawBounds[1][i])/2);
  span=math.max(...rawBounds[0].map((v,i)=>rawBounds[1][i]-v));
  if(scope){
    const hi=[-Infinity,-Infinity,-Infinity],lo=hi.map(x=>-x);
    for(const b of cameraLimits(recipe))for(let j=0;j<3;j++){
      const project=chooseEnd=>center[j]+span*(b.origin[j]+b.edges.reduce((v,e)=>v+chooseEnd(e.a*e.axis[j],e.b*e.axis[j]),0));
      lo[j]=Math.min(lo[j],project(Math.min));hi[j]=Math.max(hi[j],project(Math.max));
    }
    rawBounds=[lo,hi];center=lo.map((x,k)=>(x+hi[k])/2);span=Math.max(...hi.map((x,k)=>x-lo[k]));
  }
  dim=rawBounds[0].map((v,i)=>(rawBounds[1][i]-v)/span);
  state.picked=-1;$('selection').textContent='';
  supports=cameraLimits(recipe);model.upload(table,compiled,scope);
  $('label').textContent='靠谱函数 · '+chooser.selectedOptions[0].textContent+(scope?' · '+fmt(model.members)+' 处':'');
  $('caption').textContent='图 '+plateID+' · 原件'+(recipe.chart?' · 按标记分色':'')+(scope?' · 同范围':'');
  Object.assign(state,{scope:selected,members:model.members,stocks:compiled.stocks.size,parameterBytes:model.bytes,summary:recipe.summary});
  reset(angle.value||'iso');resize();
}
function link(target,url,name,size){
  if(!(size>0))throw Error('文件大小缺失 '+name);
  const a=document.createElement('a');a.href=url;a.textContent=name+' · '+fmt(size)+' B';
  if(target==='links'){a.target='_blank';a.rel='noopener';}
  $(target).append(a,document.createTextNode('　'));
}
function related(id,name){
  const u=new URL(location.href);u.searchParams.set('plate',id);u.searchParams.delete('scope');
  const s=metadata.entry;link('linked',u,name+' · 图 '+id,s);
}
function describe(){
  const h=recipe.summary,F=recipe.withFrame,H=recipe.with001,chart=recipe.chart;
  $('sourceTitle').textContent='图 '+recipe.id+'　'+recipe.sourceTitle+'。原件的 X、Y、Z 轴分别沿开间、进深与竖向。行从原件 Y 较小端起计，列从 X 较小端起计。';
  const name='图 '+recipe.id+' · '+recipe.title+'　';
  const rows=recipe.grid.rows.join(' / ');
  $('facts').textContent=name+(chart?recipe.grid.nodes.length+' 处圆记':'立柱 '+recipe.posts.length+' 根 · 踏道 '+recipe.flights.length+' 座');
  if(chart){
    const n=recipe.related.extra.length;
    $('fact').textContent='由近至远各排圆记数为 '+rows+'。'+(n?'比图 '+recipe.plan+' 的柱列多 '+n+' 处。':'与图 '+recipe.plan+' 的逐排柱数相同。')+' 点圆记可查对应柱位。';
    $('assembly').textContent='原图有 '+h.members.symbol+' 个圆记，按原位合并后为 '+recipe.grid.nodes.length+' 处。'+
      (h.members.stroke?'线条由 '+h.members.stroke+' 段同规格宽带按原始朝向摆出。':'原件没有独立分槽线条。')+
      '底板保持原厚度，圆记与线条在同一平面，零厚度。';
    $('crosscheck').textContent='图 '+recipe.plan+' 按 X 列与 Y 排对应 '+recipe.related.pairs.length+' 处。地盘柱列为 '+recipe.related.rows.join(' / ')+
      '。两件的开间尺度各自保留，只按行列认位。'+(n?'额外圆记在第 2 和第 4 排各两处，未据此增柱。':'');
    $('material').textContent='两窗仅用底色、墨线与朱色区分原图标记。各图保持归档坐标，颜色只供识读。';
    related(recipe.plan,'立体地盘');
  }else{
    $('fact').textContent='各排柱数为 '+rows+'。图 '+F.id+' 可对应 '+F.pairs.length+' 个轴位，'+
      (F.missing.length?'开敞剖架未画其余 '+F.missing.length+' 个轴位。':'柱数和轴位相符。')+' 点柱可查对应剖架与 001。';
    const delta=recipe.id==='39'?'图 39 有四处最上踏低于台面 3.01175，另两处低 3.57909。':'最上踏低于台面约一级。';
    $('assembly').textContent='各座踏道共用两道斜边与十二级踏步，逐级升高 '+table.flights.rise.toFixed(6)+'，进深为升高的两倍，001 所画四座踏道也符合此节距。'+delta+
      ' 每角有一件长立石、一件方盖石、沿两侧各四件。柱脚方片按原位保留，与柱轴中心最大水平偏差 '+h.seatDrift.toFixed(5)+'。'+
      (recipe.id==='33'?'四处柱底低于台面 0.03。前列内有一件横长件，名称、用途和材质待证。':
       recipe.id==='36'?'一侧围护从台面以下 0.60786 起。':'');
    $('crosscheck').textContent='图 '+F.id+(F.flipY?' 反向对齐 Y 轴后':'')+' 仅按平面平移配准，柱位最大偏差 '+F.maxDistance.toFixed(7)+'。'+
      (h.reusedPosts?'本图 '+h.reusedPosts+' 根柱直接复用剖架的形体规格。':'本图的柱形同属回转轮廓母函数，规格按本图量取。')+
      (H.pairs.length?'001 有 '+H.pairs.length+' 个可对应轴位，最大水平偏差 '+H.maxDistance.toFixed(6)+'。'+(H.missing.length?'中排比 001 多两柱。':'中排柱数相同。'):'001 的进深排数不同，未强配。')+
      ' 对应位置不证明同一栋建筑，也不据此扩充剖架。';
    $('material').textContent='立柱以 Wood Mother V26 按规格及身份试配木色，柱脚分界随回转轮廓的最低长直段。台身、踏道与柱础试配矿物纹理。围护保留中性色。';
    related(recipe.withChart.id,'分槽原式');
    if(!native)link('linked','../frames/index.html?plate='+F.id,'相应剖架 · 图 '+F.id,metadata.frames);
  }
  $('check').textContent='按 '+h.families+' 种形体重建 '+fmt(h.intervals)+' 个原件记录区间。已核对 '+fmt(h.original)+' 条来源记录，双向取样偏差最大 '+
    Math.max(h.test[0],h.test[1]).toFixed(7)+'，相对面积差最大 '+(h.test[2]*100).toFixed(5)+'%。'+
    (h.copied?'原件同位复写的 '+h.copied+' 个区间保留身份，显示时合并。':'');
  if(!native){
    link('links','../atlas/index.html?plate='+recipe.id,'原站图册',metadata.atlas);
    if(metadata.bytes)link('links','./Plans.KaoPu','地盘原生包',metadata.bytes);
    if(metadata.test)link('links','./Plans.BUILD_REPORT.json','读回核验',metadata.test);
    link('links','./runtime-files.json','运行清单',metadata.list);
  }
  link('links','./'+recipe.id+'.native.json','图 '+recipe.id+' 位置与关系',metadata.size[recipe.id]);
  link('links','./masters.native.json','母函数参数',metadata.table);
  link('links','../NOTICES.md','授權 · Licences',2131);
}

try{
  $('file').textContent=document.title;
  const read=async(path)=>{const r=await fetch(path);if(!r.ok)throw Error('读取失败 '+path);return r.json();};
  [table,recipe,metadata]=await Promise.all([read('./masters.native.json'),read('./'+plateID+'.native.json'),read(native?'./native-files.json':'./files.json')]);
  if(recipe.id!==plateID||table.origin!==metadata.commit)throw Error('版本与图号不符');
  btn.hidden=native;
  const add=(value,text)=>chooser.add(new Option(text,value));
  if(recipe.chart){
    add('marks','圆记与线条');add('symbols','柱位圆记');
    if(recipe.byFamily.stroke)add('strokes','分槽线条');
    if(recipe.related.extra.length)add('extra','地盘未画的圆记');
    $('change').hidden=color.hidden=true;views.iso=[0,70];
  }else{
    add('posts','柱网与方片');
    if(recipe.byFamily.post.some(i=>recipe.parts[i][7]===3)){add('exterior','外围矮柱');add('interior','内圈高柱');}
    add('foot','一柱与柱脚');add('walls','围护与开口');add('foundation','台基与踏道');
    add('stairs','所有踏道');add('flight','单座踏道');add('corner','一组台角');
    if(recipe.summary.reusedPosts)add('shared','共用剖架规格的柱');
    if(recipe.withFrame.missing.length)add('missing','剖架未画的轴位');
    if(recipe.with001.missing?.length)add('difference','与 001 相差的柱');
  }
  if([...chooser.options].some(o=>o.value===params.get('scope')))chooser.value=params.get('scope');
  for(const id of ['30','33','36','39','28-2','29-2','28-1','29-1']){
    const label=metadata.titles[id];
    plate.add(new Option('图 '+id+' · '+label,id));
  }
  plate.value=plateID;plate.onchange=()=>{
    const url=new URL(location.href);url.searchParams.set('plate',plate.value);url.searchParams.delete('scope');
    if(state.compare)url.searchParams.set('compare','1');else url.searchParams.delete('compare');
    location.href=url;
  };
  if(parent!==window)parent.postMessage({type:'building-plan',plate:plateID,href:location.href},location.origin);
  let fragment=hallShader(woodFragment,true).replace('flat in float vStoneTop;','in float vHeight;flat in float vStoneTop;').replace('vWorld.y<vStoneTop','vHeight<vStoneTop');
  if(recipe.chart){
    const cut=fragment.indexOf('  vec4 tone=uPalettes[role];');
    if(cut===-1)throw Error('图样分色接入点缺失');
    fragment=fragment.slice(0,cut)+
     '  vec3 ink=role==8?vec3(.59,.54,.44):(role==9?vec3(.058,.066,.078):vec3(.66,.10,.032));\n'+
     '  color=vec4(pow(ink*light,vec3(1./2.2)),1.);\n'+
     '  if(uPicked==int(id))color.rgb=mix(color.rgb,vec3(1.,.8,.2),.65);\n}';
  }
  compiled=compilePlan(table,recipe);
  if(recipe.chart){
    const {stroke,symbol}=recipe.byFamily;
    state.markRanges=[compiled.entries[(stroke||symbol)[0]].first,compiled.entries[symbol[0]].first];
  }
  model=frameDraw(primary,false,{fragment,setUniforms});
  connect(primary);connect(other);
  $('change').onclick=()=>{state.variant++;schedule();};
  color.onchange=()=>{$('change').disabled=!color.value.startsWith('wood-');schedule();};
  btn.onclick=compare;chooser.onchange=choose;
  $('reset').onclick=()=>{chooser.value='all';angle.value='iso';choose();};
  angle.onchange=()=>{if(angle.value)reset(angle.value);};
  const obs=new ResizeObserver(resize);obs.observe(primary);obs.observe(other);
  describe();choose();watchPixelRatio(resize);
  if(model.gl.getError()!==model.gl.NO_ERROR)throw Error('地盘上传失败');
  $('loading').hidden=true;Object.assign(state,{ready:true,plate:plateID});
  if(!native&&params.get('compare')==='1')await compare();
  window.addEventListener('pagehide',e=>{if(e.persisted)return;disposed=true;obs.disconnect();source?.dispose();model.dispose();});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule();});
}catch(e){fail(e);}
