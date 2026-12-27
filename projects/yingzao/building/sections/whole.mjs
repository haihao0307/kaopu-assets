import {compileFrame} from '../frames/compile.mjs';
import {compilePlan} from '../plans/compile.mjs';
import {grainPath} from './grain.mjs';

// Keep the figure's section rings and its closed ends. Shorten only the
// terminal interval along the measured pitch, in local station coordinates.
function shorten(skin,from,limit){
 const stations=grainPath(skin,{role:16,fiber:1}).path;
 const at=y=>stations.reduce((a,b)=>Math.abs(y-a[0])<Math.abs(y-b[0])?a:b);
 const order=from?[...stations].reverse():stations;
 const cut=order.findIndex(a=>from?a[0]<=limit:a[0]>=limit);
 if(cut<0)return skin;
 if(!cut)return [];
 const [y,z]=order[cut], [u,v]=order[cut-1];
 const end=Math.abs(limit-u)<6?u+Math.sign(y-u)*6:limit;
 const dy=end-y,dz=dy*(v-z)/(u-y);
 const out=[];
 for(const r of skin){
  const nodes=r.slice(5,9).map(x=>order.indexOf(at(x)));
  if(Math.max(...nodes)>cut)continue;
  const q=r.slice();
  nodes.forEach((n,i)=>{if(n===cut){q[5+i]+=dy;q[9+i]+=dz}});
  out.push(q);
 }
 return out;
}
export async function whole(section,doc,read,table){
 const [ft,fd,pt,pd]=await Promise.all(['frames/masters','frames/31-1','plans/masters','plans/30'].map(k=>read('../'+k+'.native.json')));
 if(!fd.sha256.startsWith('831a1070f429dd7a')||!pd.sha256.startsWith('e122b2ce7bc6417c'))throw Error('地盘或剖架版本变化');
 const frame=compileFrame(ft,fd),plan=compilePlan(pt,pd);
 const placed=new Map(),members=[],stocks=new Map(),defs=[],keys=new Map();
 const pitch=doc.postRows[0].pitch[1],hip=1.5*pitch,mid=doc.postRows[0].mid;
 const x0=(pd.grid.x[1]+pd.grid.x[8])/2,y0=pd.grid.y[3],z0=pd.datum-doc.posts[0].foot[2];
 const fx=156.2202,fy=226.80585,fz=fd.bounds[0][2]-doc.posts[0].foot[2];
 const add=(src,m,origin,axes,stage,reveal,variant='',skin=null,stone=-1e7)=>{
  const [name,c,t]=src,key=name+'/'+m.stock+'/'+variant;
  if(!keys.has(key)){
   const k=keys.size;keys.set(key,k);defs.push(t.stocks[m.stock]);
   stocks.set(k,skin?{skin}:c.stocks.get(m.stock));
  }
  const id=members.length,tag=Math.imul(id+345,0x79b1)&65535;
  members.push({...m,origin,axes,id,stock:keys.get(key),stage,reveal,stone,seed:((tag&65280)<<8)|((128+(m.stock%8))<<8)|(tag&255),
   sourceId:m.id,ref:name+' · '+m.id,parent:null,slot:null});
 };
 const base=['30',plan,pt],lower=['31-1',frame,ft],roof=['32',section,table];
 for(const type of ['plinth','step','flank','rim'])for(const i of pd.byFamily[type]){
  const m=plan.entries[i],[x,y,z]=m.origin;
  const cue=type==='plinth'?0:type==='rim'?.025:type==='flank'?.055:.06+.13*pd.byFamily.step.indexOf(i)/pd.byFamily.step.length;
  add(base,m,[x-x0,y-y0,z-z0],m.axes,0,cue);
 }
 // The drawing cuts away the west aisle. Reflect the east half about
 // the centre of the central bay. Retain single members on the axis.
 for(const m of frame.members){
  if(m.role===5)continue;
  const [x,y,z]=m.origin.map((v,i)=>v-[fx,fy,fz][i]);
  if(x<-.01)continue;
  const stage=m.role<=4?0:m.role===17?3:z<210?1:2;
  for(const s of x<.01?[1]:[1,-1]){
   const r=stage===0?.02+.96*(s*x+540)/1080:stage===1?(z-106)/100:stage===2?(z-237)/170:.82;
   placed.set(s+"/"+m.id,members.length);
   add(lower,m,[s*x,y,z],m.axes.map(([a,b,c])=>[s*a,b,c]),stage,Math.max(.01,Math.min(.99,r)), '',null,m.stone-fz);
  }
 }
 for(const p of fd.posts)for(const sign of [-1,1]){
  const lookup=i=>placed.get(sign+'/'+(frame.entries[i].owner??i));
  const post=members[lookup(p.member)];
  if(!post)continue;
  // p.seat is a source record, not a compiled instance number.
  post.seat=p.over.map(lookup).find(i=>members[i]?.role===8);
  post.over=p.over.map(lookup).filter(i=>i!==post.seat);
  post.joint=null;post.headDelta=p.delta;
  if(post.seat==null||post.over.some(i=>i==null))throw Error('柱顶关系待查 '+post.ref);
 }
 const turn=([x,y,z])=>[y,x,z];
 for(const m of section.members){
  const [x,y,z]=m.origin;
  if(z<304||m.role===16)continue;
  if(m.stock===75){
   const r=Math.abs(x-mid);
   for(const end of r<2?[false]:[false,true]){
    const length=2*(end?r:r+hip);
    const skin=section.stocks.get(75).skin.map(row=>row.map((v,i)=>i>=1&&i<=4?v*length/153.717274:v));
    add(roof,m,end?[Math.sign(x-mid)*(hip+r),0,z]:[0,x-mid,z],end?m.axes:m.axes.map(turn),3,(z-304)/239,'p'+length,skin);
   }
  }else for(const i of [-1.5,-.5,.5,1.5])add(roof,m,[i*pitch+y,x-mid,z],m.axes.map(turn),3,(z-304)/239);
 }
 // Each roof face stops at its own diagonal. Build the two transverse
 // returns with the same stock, without mirroring the whole building twice.
 for(const j of [0,2,3,4]){
  const ids=doc.courses[j][0],m=section.entries[ids[0]],k=m.stock;
  const spacing=(doc.parts[ids.at(-1)][3]-doc.parts[ids[0]][3])/(ids.length-1);
  const stock=section.stocks.get(k).skin;
  const radial=m.origin[0]-mid;
  for(const end of [false,true])for(const sign of [-1,1]){
   const orient=([x,y,z])=>end?[sign*x,y,z]:[y,sign*x,z];
   const n=Math.floor(((j<3?337:397)+(end?0:hip)-2)/spacing);
   for(let i=-n;i<=n;i++){
    const along=i*spacing,cut=Math.abs(along)-(end?0:hip);
    const origin=orient([radial+(end?hip:0),along,m.origin[2]]);
    let skin=stock,variant='';
    if(k===2||k===38){
     if(k===2&&cut<=0){
      if(sign<0)continue;
     }else{
      const edge=cut-radial;
      if(edge>(k===2?330:62))continue;
      if(edge>(k===2?0:-69)){skin=shorten(stock,true,edge);variant='r'+edge}
     }
    }else{
     const axis=m.axes[0][0],half=k===3?25.053:19.183,extent=half*Math.abs(axis);
     if(cut>radial+extent-4)continue;
     if(cut>radial-extent){
      const ratio=(radial+extent-cut)/(2*extent);
      skin=stock.map(row=>row.map((v,l)=>l>=1&&l<=4?v*ratio+Math.sign(axis)*half*(1-ratio):v));variant='f'+ratio;
     }
    }
    if(skin.length)add(roof,m,origin,m.axes.map(orient),4,.02+.93*(i+n)/(2*n),variant,skin);
   }
  }
 }
 const posts=members.filter(m=>m.role===3||m.role===4);
 // Reveal each column once, first the low perimeter then the inner frame.
 posts.sort((a,b)=>a.role-b.role||Math.atan2(a.origin[1],a.origin[0])-Math.atan2(b.origin[1],b.origin[0]));
 posts.forEach((m,i)=>m.reveal=.2+.79*Math.pow(i/posts.length,.61));
 if(new Set(posts.map(p=>p.seat)).size!==64||posts.length!==64||members.length>65534)throw Error('整架柱网或身份超限 '+posts.length);
 return {members,entries:members,stocks,table:{stocks:defs},bounds:[[-730,-560,-55],[730,560,535]]};
}
