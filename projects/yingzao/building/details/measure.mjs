import {face as penFace,heading,lettering} from '../treatise/clear.mjs';
// Printed plate 9 of SSID-11326651. All coordinates in plate fen relative
// to the centre of the stock at its bottom. No physical length is inferred.
const rules={
 '02-1-1':[42,0,72,21,20,5,'華栱 · 兩卷頭',[.116,.236,.149,.038]],
 '02-2':[37,0,62,15,8,10,'泥道栱',[.117,.711,.109,.033]],
 '02-3':[47,1,62,15,8,10,'瓜子栱',[.537,.134,.092,.031]],
 '02-4':[48,1,72,15,8,10,'令栱',[.536,.285,.097,.032]],
 '02-5':[39,1,92,15,8,10,'慢栱',[.536,.58,.196,.037]]
};
const svgNS='http://www.w3.org/2000/svg';
function svg(p,tag,attrs){
 const e=document.createElementNS(svgNS,tag);p.append(e);
 for(const [key,v] of Object.entries(attrs))e.setAttribute(key,v);
 return e;
}
export function setupDimensions(canvas,refresh){
 lettering();document.addEventListener('plate-writing',refresh);
 const layer=svg(canvas.parentElement,'svg',{'aria-hidden':'true',id:'fen-lines'});
 layer.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:hidden';
 const toggle=document.createElement('button');
 document.querySelector('#reset').after(toggle);toggle.textContent='尺寸 · Dimensions';
 layer.addEventListener('click',e=>{
  if(e.target.localName==='text')document.querySelector('#woodNotes .ink-field')?.click();
 });
 layer.style.cursor='zoom-in';
 let show=true;
 const sync=()=>toggle.setAttribute('aria-pressed',String(show));sync();
 toggle.onclick=()=>{show=!show;sync();refresh()};
 const style=document.createElement('style');
 style.textContent='#fen-lines text{font:600 15px system-ui;fill:#fff;paint-order:stroke;stroke:#25272a;stroke-width:5px;stroke-linejoin:round}#fen-lines path{stroke:#ebcd96;stroke-width:1.15;fill:none}#fen-lines circle{fill:#ffe1a4;stroke:#513d26}#fen-lines image{filter:invert(1)}nav button[aria-pressed=true]{border-color:#dfb56e;color:#f7d397}';document.head.append(style);
 const src=null;
 let key,ink,g;
 return (id,members,scope,bounds,compare,{view,center,span,camera,offset})=>{
  const rule=rules[id],valid=rule&&!compare&&members.filter(m=>!scope||scope.has(m.id)).length===1&&members.some(m=>m.stock===rule[0]&&(!scope||scope.has(m.id)));
  toggle.hidden=!valid;layer.style.display=valid&&show?'block':'none';
  if(!valid||!show)return;
  const [stock,axis,length,height,width,depth,title,box]=rule;
  const [lo,hi]=bounds,unit=(hi[axis]-lo[axis])/length;
  if(Math.abs((hi[2]-lo[2])/unit-height)>.002)throw Error('圖注與構件高度不符 '+id);
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  const tick=Math.min(34,Math.max(19,h*.062));
  const clear=true;
  const fontSize=Math.min(35,Math.max(20,w*.023),w/(heading(id).length+1));
  if(key!==id+clear){

   key=id+clear;layer.replaceChildren();const [x,y,b,d]=box;
   if(clear){
    ink=svg(layer,'text',{x:16,y:36});
    ink.style.cssText='pointer-events:auto;font-family:'+penFace+';font-weight:400;letter-spacing:.035em;fill:#fffdf7;stroke:#25272a;stroke-width:3px';
    ink.textContent=heading(id);
   }else{
   ink=svg(layer,'svg',{viewBox:[2880*x,2146*y,2880*b,2146*d].join(' '),preserveAspectRatio:'xMinYMin meet',overflow:'hidden'});
   svg(ink,'image',{href:src,width:2880,height:2146});}
   g=svg(layer,'g',{});layer.setAttribute('aria-label',title+' · '+length+' 分');
  }
  if(clear){ink.style.fontSize=fontSize+'px';ink.setAttribute('y',fontSize+10)}else{ink.setAttribute('x',12);ink.setAttribute('y',12);const titleWidth=Math.min(290,w*.40,40*2880*box[2]/(2146*box[3]));
  ink.setAttribute('width',titleWidth);ink.setAttribute('height',titleWidth*2146*box[3]/(2880*box[2]));ink.style.mixBlendMode='screen';}
  g.replaceChildren();
  // Same view basis and perspective denominator as frame-draw.mjs.
  const side=1-axis,face=view[side*3+2]>0?hi[side]:lo[side];
  function at(x,z){
   const p=[0,0,lo[2]+unit*z];p[axis]=(hi[axis]+lo[axis])/2+unit*x;p[side]=face;
   const v=offset.map((o,i)=>p.reduce((t,a,j)=>t+(a-center[j])*view[3*j+i]/span,-o));
   return [(1-camera[0]*v[0]/v[2])*w/2,(1+camera[1]*v[1]/v[2])*h/2,-v[2]];
  }
  // Preserve the printed numerals, including the sideways depth on the cut.
  const lengths={'02-1-1':[328,472,78,19],'02-2':[304,1007,83,17],'02-3':[965,314,84,19],'02-4':[983,494,85,19],'02-5':[1077,853,84,19]};
  const marks=[lengths[id],stock===42?[413,440,58,16]:[1105,187,28,15],stock===42?[315,439,45,16]:[1032,242,16,30]];
  const used=[];
  function dim(a,b,out,text,space){
   if(a[2]<=.001||b[2]<=.001)return;
   const dx=b[0]-a[0],dy=b[1]-a[1],size=Math.hypot(dx,dy);
   if(size<15)return;
   const sign=dx*(out[1]-a[1])-dy*(out[0]-a[0])>0?1:-1;
   const nx=-dy/size*sign,ny=dx/size*sign;
   if(text.startsWith('通長')){
    space=Math.max(...[-length/2,0,length/2].map(x=>at(x,0)).map(q=>(q[0]-a[0])*nx+(q[1]-a[1])*ny))+tick*(stock===42?1.9:1);
   }
   const u=[a[0]+space*nx,a[1]+space*ny],v=[b[0]+space*nx,b[1]+space*ny];
   const sizePx=Math.min(27,Math.max(16,w*.017));
   const value=text.replace('通長','其長').replace('口寬','廣');
   const tw=(value.startsWith('其')?4.92:3.86)*sizePx;
   const gap=clear?(.5*tw*Math.abs(nx)+.56*sizePx*Math.abs(ny)+7):stock===42&&text.startsWith('深')?36:19;
   let x=(u[0]+v[0])/2+nx*gap,y=(u[1]+v[1])/2+ny*gap;
   if(clear){
    if(x<0||x>w||y<0||y>h)return;
    x=Math.max(tw/2+4,Math.min(w-tw/2-4,x));
    y=Math.max(fontSize+sizePx,Math.min(h-sizePx*.65,y));
    if(used.some(([i,j,bw])=>Math.abs(x-i)<(tw+bw)/2&&Math.abs(y-j)<sizePx*1.18))return;
   }else if(x<36||x>w-36||y<14||y>h-14||used.some(([i,j])=>Math.abs(x-i)<80&&Math.abs(y-j)<27))return;
   used.push([x,y,tw]);
   svg(g,'path',{d:'M'+a.slice(0,2)+'L'+u+'L'+v+'L'+b.slice(0,2)});
   for(const q of [u,v])svg(g,'path',{d:'M'+(q[0]-nx*4)+','+(q[1]-ny*4)+'l'+nx*8+','+ny*8});
   for(const q of [a,b])svg(g,'circle',{cx:q[0],cy:q[1],r:2.2});
   if(clear){
    const label=svg(g,'text',{x,y:y+.34*sizePx,'text-anchor':'middle'});
    label.style.cssText='pointer-events:auto;font:400 '+sizePx+'px '+penFace+';letter-spacing:.018em;stroke-width:3.5px;fill:white';
    label.textContent=value;return;
   }
   const [sx,sy,sw,sh]=marks[text.startsWith('通長')?0:text.startsWith('口')?1:2];
   const scale=Math.min(1.22,w/625),bw=sw*scale,bh=sh*scale;
   const tag=svg(g,'g',{transform:'translate('+x+' '+y+')'});
   svg(tag,'title',{}).textContent=text;
   tag.style.mixBlendMode='screen';
   const crop=svg(tag,'svg',{x:-bw/2,y:-bh/2,width:bw,height:bh,viewBox:[sx,sy,sw,sh].join(' '),overflow:'hidden'});
   svg(crop,'image',{href:src,width:1620,height:1620*2146/2880});
  }
  const end=length/2,low=stock===42,lip=low?0:height,floor=low?depth:height-depth;
  dim(at(-end,9),at(end,9),at(0,-20),'通長 '+length+' 分',tick);
  dim(at(-width/2,lip),at(width/2,lip),at(0,low?-8:height+8),'口寬 '+width+' 分',tick*.58);
  dim(at(width/2,lip),at(width/2,floor),at(end,lip),'深 '+depth+' 分',tick*.7);
 };
}