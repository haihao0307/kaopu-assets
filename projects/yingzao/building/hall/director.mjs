// Camera cues and visibility sets only. Original positions and member IDs stay fixed.
export function director({camera,orbit,Vector3,Box3,clip,state,data,members,fit,schedule,update,restoreKinds,start,inspect,stop}){
 const el=id=>document.getElementById(id),bar=el('timeline'),title=el('cine'),[clock,seek,rate,exit]=bar.children;
 const {seq,graph,structure,stacks,duplicate}=data;
 const canonical=i=>duplicate.get(i)??i;
 const groups=seq.stage.map((_,i)=>i).filter(i=>canonical(i)===i);
 const upto=n=>groups.filter(i=>seq.stage[i]<=n);
 const stage=n=>groups.filter(i=>seq.stage[i]===n);
 const axes=graph.axes.slice().sort((a,b)=>a.tier.localeCompare(b.tier)||a.xy[1]-b.xy[1]||a.xy[0]-b.xy[0]);
 const columnSteps=axes.map(a=>[...a.below.filter(i=>i!==165),...a.columns].map(canonical));
 const seat=i=>stacks.items.find(s=>s.seat===i).layers;
 const upper=structure.upper[0];
 const layerSteps=n=>{
   const layers=[],used=new Set();
   for(const s of stacks.items.filter(s=>s.stage===n))s.layers.forEach((row,k)=>{
     for(const id of row){(layers[k]??=[]).push(id);used.add(id)}
   });
   return [...layers,stage(n).filter(id=>!used.has(id))].filter(l=>l.length)
 };
 const courses=(n,...sets)=>sets.map(set=>stage(n).filter(i=>set.includes(seq.role[i])));
 const shots=[];let duration=0;
 function shot(n,seconds,name,line,from,to,base=upto(n),steps=[],type=''){
   shots.push({n,seconds,name,line,from,to,base,steps,type,time:duration});
   duration+=seconds;
 }
 // azimuth, elevation and relative distance. Detail cuts keep a single frame for the whole assembly.
 shot(0,8,'殿七副五','七间正面 · 从重檐下看内外两圈柱网',[30,18,1.17],[10,10,1.04],upto(9),[],'opening');
 shot(0,9,'定基 · 台面与踏道','正面三道踏道，背面一道。台面给出立柱基准。',[-28,55,1.12],[0,20,1.02]);
 shot(1,7,'柱脚 · 看第一跨','先看相邻的两根外柱。脚下同一台面，上端标高随位置变化。',[-37,18,1.2],[-5,8,1.07],[],columnSteps.slice(0,2),'first');
 shot(1,23,'立柱 · 由疏至密','',[-12,19,1.07],[28,34,1.03],upto(0),columnSteps,'columns');
 shot(2,10,'横向联系','从低位横材移到柱头。两侧围合保留当心开口。',[28,34,1.03],[-12,12,1.04],upto(1),courses(2,[6],[7],[5]));
 shot(3,7,'承座 · 低柱 654','柱头与 581 号承座底面同高。沿柱轴看横向挑出。',[-65,18,1.08],[-22,24,1.02],[654],[[581]]);
 shot(3,10,'开槽 · 374 号斗形件','通槽宽 10，两侧留耳。槽底从高 10 降到 6。',[-50,32,1.13],[32,45,1.06],[374],[],'cut');
 shot(3,9,'槽口 · 对读邻件','374 与 407、261 在原档相邻。依次显出原位，配合松紧与刀路待证。',[32,45,1.08],[78,22,1.04],[374],[[407],[261]]);
 shot(3,9,'单侧缺口 · 295','一侧保留整耳，另一侧从中间再开宽 10 的缺口。',[40,48,1.13],[-43,28,1.08],[295],[],'cut');
 shot(3,9,'交叉槽 · 323','两个方向各宽 10。四角留耳，槽底另留两道高 2 的矮台。',[-43,28,1.08],[39,62,1.12],[323],[],'cut');
 shot(3,8,'交叉槽 · 原位复看','先显出 397，再看 430。按原档相对位置复看，未推定实际榫入顺序。',[39,62,1.12],[112,21,1.04],[323],[[397],[430]]);
 shot(3,11,'柱头铺作 · 由下及上','按邻接关系展开五层。看小斗、横臂和出挑件如何叠置。',[-42,14,1.12],[-115,32,1.03],[],seat(581));
 shot(3,10,'转角 · 两面相交','650 号转角沿两个檐面展开，保留角部专用件。',[-95,29,1.1],[-33,16,1.04],[],seat(650));
 shot(3,9,'副阶 · 连成一周','退到全殿。先读承座，再看柱头、补间与四角。',[-33,16,1.04],[-5,26,1.03],upto(2),layerSteps(3));
 shot(4,10,'下架 · 内外相联','由低柱向高柱看横架，转角斜材把相邻两坡联系起来。',[-5,26,1.03],[41,40,1.05],upto(3),courses(4,[9,13,15],[16],[17]));
 shot(5,10,'下檐 · 椽列转向','先看正身平行的椽列，再看四角和挑出的短材。',[41,40,1.05],[69,23,1.02],upto(4),courses(5,[18],[20],[21]));
 shot(6,12,'殿身 · 高柱上的铺作','从侧面绕回正面。上层承座、横臂和通长横材共同形成第二道檐下结构。',[69,23,1.02],[5,12,1.02],upto(5),layerSteps(6));
 shot(7,9,'梁间短柱 · 2663','分别读 2803、2663 和上侧邻件。邻接说明位置，不能单凭模型判定受力。',[108,24,1.13],[61,13,1.03],[2803],[[2663],[2712,2714,2779]]);
 shot(7,10,'正身一榀 · 从侧面读','同一榀的梁、短柱、斜撑和承垫。随高度上升，梁跨逐层收短。',[60,16,1.05],[102,8,1.02],upper.groups);
 shot(7,10,'梁架 · 由一榀到六榀','正身六榀复用同组关系，跨榀长材连接至脊部。',[100,34,1.07],[43,30,1.04],upto(6),[...structure.upper.map(x=>x.groups),stage(7)]);
 shot(8,11,'上檐 · 厦两头造','沿正脊看前后坡和两山转向。原档两山各 19 段留缝，位置保留。',[43,30,1.04],[-8,38,1.05],upto(7),courses(8,[17],[19]));
 shot(9,9,'收檐 · 挑出与收口','檐前短材接续长椽，收边连成檐线。原大样止于木构。',[-8,38,1.05],[-29,19,1.04],upto(8),courses(9,[20],[21]));
 shot(9,12,'整殿 · 殿七副五','回看台基、柱网、两层铺作和屋架。演示按空间关系编排。',[-29,19,1.04],[12,12,1.02]);
 const writeNote=inscription(title,shots);
 const stamp=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
 const chapters=document.createElement('select');
 chapters.setAttribute('aria-label','跳到镜头');
 shots.forEach((s,i)=>chapters.add(new Option(String(i+1).padStart(2,'0')+'　'+s.name,s.time)));
 bar.insertBefore(chapters,seek);
 chapters.onchange=()=>{render(+chapters.value);last=performance.now()};
 seek.max=duration;
 let active=false,running=false,raf=0,pos=0,last=0,key='',scene=null;
 function bounds(s){
   if(s.bounds)return s.bounds;
   const box=new Box3();
   for(const id of new Set([...s.base,...s.steps.flat()]))for(const {b,i} of members.byGroup.get(id)){
     const a=b.instanceBounds?.[i]||b.bounds;
     box.union(new Box3(new Vector3(...a.min),new Vector3(...a.max)).applyMatrix4(b.placements[i]));
   }
   const center=box.getCenter(new Vector3()),half=box.getSize(new Vector3()).multiplyScalar(.5);
   return s.bounds={center,half,r:half.length()*1.08};
 }
 function pose(s,t){
   const {center,half,r}=bounds(s),f=t*t*(3-2*t),[a,e,z]=s.from.map((v,i)=>v+(s.to[i]-v)*f);
   const d=new Vector3().setFromSphericalCoords(1,(90-e)*Math.PI/180,a*Math.PI/180);
   const side=camera.up.clone().cross(d).normalize(),up=d.clone().cross(side);
   const tan=Math.tan(camera.fov*Math.PI/360),aspect=el('view').clientWidth/Math.max(1,el('view').clientHeight);
   const extent=v=>Math.abs(v.x)*half.x+Math.abs(v.y)*half.y+Math.abs(v.z)*half.z;
   const support=(v,k)=>[-1,1].map(sign=>extent(d.clone().addScaledVector(v,sign/k)));
   const [l,h]=support(side,tan*aspect),[b,u]=support(up,tan);
   const target=center.clone().addScaledVector(side,(h-l)*tan*aspect/2).addScaledVector(up,(u-b)*tan/2);
   const distance=Math.max((l+h)/2,(b+u)/2)*z;
   target.addScaledVector(up,distance*tan*.052);
   orbit.minDistance=r*.015;orbit.maxDistance=distance*30;
   camera.position.copy(target).addScaledVector(d,distance*1.08);orbit.target.copy(target);
   clip(center,r);orbit.update();schedule();
 }
 function render(time){
   pos=Math.min(duration,Math.max(0,time));seek.value=pos;clock.value=stamp(pos)+' / '+stamp(duration);
   const s=shots.find(x=>pos<x.time+x.seconds)??shots.at(-1),t=(pos-s.time)/s.seconds;
   const count=s.type==='columns'?Math.min(64,2+Math.floor(62*Math.pow(Math.min(1,t/.94),2.15))):
      Math.min(s.steps.length,Math.floor(t*(s.steps.length+1.3)+(!s.base.length ? 1 : .16)));
   const cut=s.type==='cut'?Math.min(1,Math.max(.001,(t-.17)/.60)):null;
   const next=s.time+'/'+count+'/'+cut;
   if(next!==key){
     const ids=new Set([...s.base,...s.steps.slice(0,count).flat()].map(canonical));
     if(!ids.size)ids.add(s.steps[0][0]);
     state.cluster=ids;state.scope='movie/'+next;state.cut=cut;state.toolId=cut==null?null:s.base[0];
     if(cut!=null){
       const p=members.byGroup.get(state.toolId)[0].b.parameters;
       if(!p||p.slotWidth!==10||p.height!==10||p.slotFloor!==6)throw Error('开槽件参数版本不符');
     }
     if(scene!==s){
       state.stage=s.n;chapters.value=s.time;update();scene=s;
       el('stage-note').textContent=s.type==='cut'?'槽深变化是母函数演示，原件只记录终形。':s.line;
     }
     if(cut!=null)el('stage-note').textContent='当前槽深 '+(cut*4).toFixed(2)+' / 4　·　母函数局部量。中间态说明留材，非实物刀路。';
     if(s.type==='columns')el('stage-note').textContent='外圈低柱 '+Math.min(count,30)+' / 30　内侧高柱 '+Math.max(0,count-30)+' / 34';
     key=next;
   }
   writeNote(s,t);
   pose(s,t);
 }
 function frame(now){
   if(!running)return;
   const dt=Math.min(.15,Math.max(0,(now-last)/1000));last=now;
   render(pos+dt*parseFloat(rate.value));
   if(pos>=duration){pause();start.textContent='重新演示';return}
   raf=requestAnimationFrame(frame);
 }
 function pause(){
   if(!active)return;
   running=false;cancelAnimationFrame(raf);start.textContent='继续演示';start.setAttribute('aria-pressed','false');
 }
 function toggle(){
   if(running){pause();return}
   if(active&&pos>=duration)render(0);
   if(!active){
     if(!el('source').hidden)el('compare').click();
     const first=state.stage===9?0:shots.find(s=>s.n===state.stage).time;
     restoreKinds();inspect.value='orbit';state.single=false;state.role=-1;
     active=true;bar.hidden=title.hidden=false;document.body.classList.add('showtime');
     render(first);
   }
   running=true;last=performance.now();start.textContent='暂停';start.setAttribute('aria-pressed','true');
   raf=requestAnimationFrame(frame);
 }
 function close(){
   if(!active)return;
   pause();active=false;key='';scene=null;state.cluster=null;state.cut=null;state.toolId=null;state.scope='';
   bar.hidden=title.hidden=true;document.body.classList.remove('showtime');update();fit();schedule();
 }
 seek.oninput=()=>{render(+seek.value);last=performance.now()};
 exit.onclick=stop;
 orbit.addEventListener('start',pause);
 window.addEventListener('keydown',e=>{if(active&&e.key==='Escape')stop()});
 const cue=new URLSearchParams(location.search).get('film');
 if(['start','374','295','323','columns'].includes(cue)){
   const begin=()=>{
     if(!window.__materialView?.ready){if(el('status').classList.contains('error'))return;requestAnimationFrame(begin);return}
     const at=shots.find(s=>s.type===cue||s.type==='cut'&&String(s.base[0])===cue);
     if(!active){toggle();if(at)render(at.time)}
   };
   requestAnimationFrame(begin);
 }
 return {toggle,close,pause,active:()=>active,shots,duration};
}
// Original viewing notes, not quotations. Each cue is tied to film time, including scrubbing.
const notes=[
 ['殿七副五','正面七间，檐分上下','殿身七铺作，副阶五铺作'],
 ['台基','正面三道踏道，背面一道','以台面为准，定下柱脚'],
 ['立柱','先立一柱，再立邻柱','两柱之间，便是一间'],
 ['布柱','外圈三十根低柱围合副阶','内圈三十四根高柱立起殿身'],
 ['联柱','低处先用横材联结柱身','再在柱头连成一排'],
 ['柱头承座','沿低柱向上看承座','座底与柱顶恰好同高'],
 ['开通槽','从顶面向下开一道通槽','中间去材，两边留下斗耳'],
 ['辨槽口','先看斗口朝向哪一边','再看两旁的构件如何相邻'],
 ['单侧开口','一侧的斗耳保持完整','另一侧从中间开缺口'],
 ['十字槽','纵横两道槽在中央交会','四角留耳，槽底留两道矮台'],
 ['对合','先看十字槽的两个方向','再看相邻木件各从哪边来'],
 ['柱头铺作','小斗坐在栱上，层层叠起','栱臂向外挑出，托起屋檐'],
 ['转角铺作','两面檐下的栱在角上相会','斜向挑出的木件指向檐角'],
 ['副阶铺作','柱头之间再添补间铺作','横材把四面铺作连成一周'],
 ['下架','横架从外圈低柱伸向高柱','四角的斜材定出转折方向'],
 ['下檐','椽子顺坡并排铺下','到了檐角，椽列随之转向'],
 ['殿身铺作','高柱顶上再起一层铺作','长横材连起上檐各座'],
 ['梁间短柱','先看下梁，再看梁上短柱','短柱上方又接一层横材'],
 ['一榀梁架','从侧面看梁与短柱相叠','越往上，梁跨越短'],
 ['并架','正身六榀梁架依次排开','以长材跨榀相联，直到屋脊'],
 ['厦两头造','先沿正脊看前后两坡','再看两端的椽列如何转折'],
 ['收檐','短材向椽头外再挑一段','沿檐口收边，接成一线'],
 ['整殿','从台基、柱网到上下铺作','梁架承椽，重檐合成全殿']
];
function inscription(panel,shots){
 if(notes.length!==shots.length)throw Error('题注与镜头数不符');
 // A separate grid track keeps the text clear of the subject at every camera angle.
 panel.parentElement.after(panel);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let previous=null,rows=[];
 return (s,t)=>{
   if(previous!==s){
     previous=s;
     const copy=notes[shots.indexOf(s)];
     panel.replaceChildren();
     panel.setAttribute('aria-label',copy.join('。'));
     rows=copy.map((str,k)=>{
       const row=document.createElement(k===0?'b':'span');
       row.setAttribute('aria-hidden','true');
       panel.append(row);
       return [...str].map(c=>{
         const glyph=document.createElement('i');glyph.textContent=c;row.append(glyph);return glyph;
       });
     });
   }
   // The first high post follows the 30th low one. Follow the same accelerating clock.
   const second=s.type==='columns' ? .94*Math.pow(29/62,1/2.15)
     :s.type==='first' ? 1/3.3
     :s.steps.length===2&&s.base.length ? 1.84/3.3 : .445;
   const delays=[0,Math.min(.075,.65/s.seconds),second];
   rows.forEach((row,k)=>{
     const seconds=(t-delays[k])*s.seconds;
     row.forEach((glyph,j)=>{
       const phase=(seconds+.12-j*(k ? .094:.11))/.28;
       const value=reduced.matches?1:Math.max(0,Math.min(1,phase));
       const a=(value*value*(3-2*value)).toFixed(2);
       if(glyph.style.getPropertyValue('--ink-alpha')!==a)glyph.style.setProperty('--ink-alpha',a);
     });
   });
 };
}
