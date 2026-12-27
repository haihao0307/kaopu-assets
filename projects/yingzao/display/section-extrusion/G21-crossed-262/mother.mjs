import {longBeamCarrierType} from '../F01-long/mother.mjs';
const u=.3937;
const lerp=(a,b,t)=>a+(b-a)*t;
const interp=(pairs,x)=>{
 for(let i=1;i<pairs.length;i++)if(x<=pairs[i][0]){
  const [a,b]=pairs[i-1],[c,d]=pairs[i];
  return lerp(b,d,(x-a)/(c-a));
 }
 return pairs.at(-1)[1];
};
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
function charts(){
 const quads=[];
 const add=(p,r,s,t,n)=>{
   const orient=dot(cross(sub(r,p),sub(s,p)),n)+dot(cross(sub(t,r),sub(s,r)),n);
   if(Math.abs(orient)<1e-9)return;
   quads.push((orient<0?[r,p,t,s]:[p,r,s,t]).map(a=>a.map(x=>x*u)));
 };
 return {quads,add};
}
function crossArm(y,far,farTopReturn){
 const {quads,add}=charts(),len=92,top=15,cut0=42,cut1=50;
 const bottom=[[0,9],[1.2,5.4],[3.6,2.7],[7.2,.9],[12,0],[80,0],[84.8,.9],[88.4,2.7],[90.8,5.4],[92,9]];
 const sweep=[0,1,2,3].map(i=>{const a=i*Math.PI/6;return [3*(1-Math.cos(a)),top-3*Math.sin(a)];});
 const middle=[[0,15],[.20097,14.25],[.75,13.70096],[1.69073,13.44887]];
 const notch=(a,b,pts)=>pts.map(([x,z])=>[a+x,z]).concat(pts.toReversed().map(([x,z])=>[b-x,z]));
 const near=notch(10,41,sweep),farSlot=notch(51,82,sweep);
 const innerNear=notch(11.5,39.5,middle),innerFar=notch(52.5,80.5,middle);
 const roof=[[0,top],...near,...farSlot,[len,top]];
 const split=[...new Set([0,len,cut0,cut1,...bottom.map(([x])=>x),...roof.map(([x])=>x)])].sort((a,b)=>a-b);
 const y0=y,y1=y+10;
 const rect=(a,b,y0,y1,z,n)=>add([a,y0,z],[b,y0,z],[a,y1,z],[b,y1,z],[0,0,n]);
 for(let i=1;i<split.length;i++){
   const a=split[i-1],b=split[i],inside=a>=cut0&&b<=cut1;
   const za=interp(bottom,a),zb=interp(bottom,b),ua=interp(roof,a),ub=interp(roof,b);
   if(far||!inside)add([a,y0,za],[b,y0,zb],[a,y1,za],[b,y1,zb],[0,0,-1]);
   for(const [depth,n] of [[y0,-1],[y1,1]]) {
    const low=inside&&!far?(depth===y0?7.31856:10):za;
    const end=inside&&!far?low:zb;
    add([a,depth,low],[b,depth,end],[a,depth,inside&&far?5:ua],[b,depth,inside&&far?5:ub],[0,n,0]);
   }
 }
 const roofRect=(a,b,z=top)=>rect(a,b,y0,y1,z,1);
 roofRect(0,10);roofRect(82,len);
 if(far){roofRect(41,42);roofRect(42,50,5);roofRect(50,51);}else roofRect(41,51);
 for(const [path,center] of [[near,innerNear],[farSlot,innerFar]])for(const [j,k,p,q] of [[y0,y+5,path,center],[y+5,y1,center,path]]){
  for(let i=1;i<p.length;i++){
    const [a,za]=p[i-1],[b,zb]=p[i],[c,zc]=q[i-1],[d,zd]=q[i];
    add([a,j,za],[b,j,zb],[c,k,zc],[d,k,zd],[0,0,1]);
  }
  const a=path[0][0],b=path.at(-1)[0];
  add([a,j,top],[a,k,top],[p[0][0],j,top],[q[0][0],k,top],[0,0,1]);
  if(farTopReturn||!far||path!==farSlot)
   add([p.at(-1)[0],j,top],[q.at(-1)[0],k,top],[b,j,top],[b,k,top],[0,0,1]);
 }
 if(far&&!farTopReturn)add([82,y0,15],[80.5,y+5,15],[82,y1,15],[82,y1,15],[0,0,1]);
 for(const [x,n] of [[0,-1],[len,1]])add([x,y0,9],[x,y1,9],[x,y0,15],[x,y1,15],[n,0,0]);
 for(const [x,n] of [[cut0,1],[cut1,-1]]) {
  if(far)add([x,y0,5],[x,y1,5],[x,y0,15],[x,y1,15],[n,0,0]);
  else{
   const end=28.88050;
   add([x,y0,0],[x,end,0],[x,y0,7.31856],[x,end,10],[n,0,0]);
   add([x,end,0],[x,y1,0],[x,end,10],[x,y1,10],[n,0,0]);
  }
 }
 if(!far){
  const end=28.88050;
  add([cut0,y0,7.31856],[cut1,y0,7.31856],[cut0,end,10],[cut1,end,10],[0,0,-1]);
  rect(cut0,cut1,end,y1,10,-1);
 }
 return quads;
}

function axialCore(){
 const {quads,add}=charts();
 const x0=41,x1=51,lo=42,hi=50,turn=33,full=127;
 const strip=(a,b,z,n,x0=41,x1=51)=>add([x0,a,z],[x0,b,z],[x1,a,z],[x1,b,z],[0,0,n]);
 const band=(x,y0,y1,z0,z1,h0,h1,n)=>add([x,y0,z0],[x,y1,z1],[x,y0,h0],[x,y1,h1],[n,0,0]);
 const cap=(y,z0,z1,n,x0=41,x1=51)=>add([x0,y,z0],[x1,y,z0],[x0,y,z1],[x1,y,z1],[0,n,0]);
 const outer=[[15.2572,0,15],[18.5,0,15],[18.5,2,15],[20,2,15],
   [30,2,15],[31,2,15],[31.2601,2,16.5122],[31.5,0,16.99],[31.9464,0,17.88459],[33,0,19],
   [33,0,21],[127,0,21],[127,0,19],[128.05371,0,17.88459],[128.5,2,16.99],
   [128.7399,2,16.5122],[129,2,15],[130,2,15],[140,2,15],[141.5,2,15],[141.5,0,15],[144.7428,0,15]];
 const shoulder=[[31,15],[31.2601,16.5122],[31.9464,17.88459],[33,19]];
 const xz=(a,b)=>a+(b-a)*(31.5-31.2601)/(31.9464-31.2601);
 outer[7][2]=xz(16.5122,17.88459);
 outer[14][2]=outer[7][2];
 outer.splice(14,0,[128.5,0,outer[7][2]]);
 outer.splice(7,0,[31.5,2,outer[7][2]]);
 for(let i=1;i<outer.length;i++){
  const [y0,z0,h0]=outer[i-1],[y1,z1,h1]=outer[i];
  if(y1===y0||(y0>=20&&y1<=30)||(y0>=130&&y1<=140))continue;
  for(const [x,n] of [[x0,-1],[x1,1]])band(x,y0,y1,z0,z1,h0,h1,n);
 }
 for(const [y,n] of [[18.5,1],[31.5,-1],[128.5,1],[141.5,-1]])cap(y,0,2,n);
 for(const [a,b] of [[15.2572,18.5],[31.5,128.5],[141.5,144.7428]])strip(a,b,0,-1);
 for(const [a,b] of [[18.5,20],[30,31.5],[128.5,130],[140,141.5]])strip(a,b,2,-1);
 for(const [a,b] of [[20,30],[130,140]]){
  for(const [y,n] of [[a,1],[b,-1]]){
   cap(y,2,15,n,41,42);cap(y,2,5,n,42,50);cap(y,2,15,n,50,51);
  }
  for(const [x,n] of [[lo,-1],[hi,1]])band(x,a,b,5,5,15,15,n);
  strip(a,b,5,-1,lo,hi);
 }
 // Rectangular projection of upper/lower layered axial contact.
 for(let i=1;i<shoulder.length;i++){
  const [y0,z0]=shoulder[i-1],[y1,z1]=shoulder[i];
  for(const mirror of [false,true]){
   const a=mirror?160-y0:y0,b=mirror?160-y1:y1;
   add([x0,a,z0],[x0,b,z1],[x1,a,z0],[x1,b,z1],[0,0,1]);
  }
 }
 cap(turn,19,21,-1);cap(full,19,21,1);
 strip(130,140,15,1,lo,hi);
 strip(30,31,15,1);strip(129,130,15,1);
 strip(turn,full,21,1,41,42);strip(turn,full,21,1,50,51);
 strip(45.99166,full,21,1,42,50);
 const up=27.90005;
 strip(turn,full,up,1,lo,hi);
 cap(turn,21,up,-1,lo,hi);cap(full,21,up,1,lo,hi);
 const centers=[[turn,21],[45.99166,21],[45.99166,21.01326],[55.99162,21.01326],[55.99162,21],[82.02853,21],[82.06124,20.89187],[82.41951,21],[full,21]];
 for(let i=1;i<centers.length;i++){
  const [a,z0]=centers[i-1],[b,z1]=centers[i];
  if(a!==b){
   for(const [x,n] of [[lo,-1],[hi,1]])band(x,a,b,z0,z1,up,up,n);
   if(b<=55.992||z0!==z1) add([lo,a,z0],[hi,a,z0],[lo,b,z1],[hi,b,z1],[0,0,-1]);
  }else cap(a,Math.min(z0,z1),Math.max(z0,z1),z0<z1?1:-1,lo,hi);
 }
 const toe0=[[15.2572,0],[9.45723,2],[4.25723,15]];
 const toe1=[[10.25719,0],[4.45722,2],[0,13.14310]];
 for(const mirror of [false,true]){
  const y=v=>mirror?160.0003-v:v;
  for(const [x,m] of [[x0,-1],[x1,1]])for(let i=1;i<toe0.length;i++){
    const [a,z0]=toe0[i-1],[b,z1]=toe0[i];
    band(x,y(a),y(b),z0,z1,15,15,m);
  }
  for(const x of [x0,x1])for(let i=1;i<toe0.length;i++){
    const [a,z0]=toe0[i-1],[b,z1]=toe0[i];
    const [c,z2]=toe1[i-1],[d,z3]=toe1[i];
    add([x,y(a),z0],[x,y(b),z1],[46,y(c),z2],[46,y(d),z3],[x<46?-1:1,mirror?1:-1,-1]);
  }
  add([x0,y(toe0[0][0]),0],[46,y(toe1[0][0]),0],[x1,y(toe0[0][0]),0],[x1,y(toe0[0][0]),0],[0,0,-1]);
  add([x0,y(toe0[2][0]),15],[46,y(toe1[2][0]),toe1[2][1]],[x1,y(toe0[2][0]),15],[x1,y(toe0[2][0]),15],[0,0,1]);
  const a=y(toe0[2][0]),b=y(20);
  strip(a,b,15,1);
 }
 return quads;
}

export function crossed262Parts(farTopReturn=true){
 return [crossArm(20,false,true),crossArm(130,true,farTopReturn),axialCore()];
}

function carrier(points){
 const quads=points;
 const rows=[[longBeamCarrierType,0,0,0],...quads.flatMap(([a,b,c,d])=>[
   [...a,b[0]],[b[1],b[2],d[0],d[1]],[d[2],...c],
 ])];
 const range=(i)=>quads.flat().map(p=>p[i]);
 const bounds={min:[0,1,2].map(i=>Math.min(...range(i))),max:[0,1,2].map(i=>Math.max(...range(i)))};
 return {quads,rows,bounds,regions:null,
   position(){throw new RangeError('No material-domain map')},
   domains:()=>quads.map(([a,b,c,d])=>({position:(s,t)=>a.map((x,i)=>lerp(lerp(x,b[i],s),lerp(c[i],d[i],s),t))})),
 };
}

export async function crossed262Batches(){
 const response=await fetch(new URL('./crossed262.native.json',import.meta.url));
 if(!response.ok)throw new Error('十字双槽承件参数读取失败');
 const doc=await response.json();
 if(doc.schema!=='kaopu.001.crossed262/1')throw new Error('Invalid compound corner document');
 const names=['前横向槽臂','后横向槽臂','纵向层叠承件'];
 const common=crossed262Parts(true);
 const alternate=crossed262Parts(false);
 const variantPlans=[
  {segment:0,part:common[0],instances:doc.instances},
  {segment:1,part:common[1],instances:doc.instances.filter(x=>x.farTopReturn===true)},
  {segment:1,part:alternate[1],instances:doc.instances.filter(x=>x.farTopReturn===false)},
  {segment:2,part:common[2],instances:doc.instances},
 ];
 return variantPlans.map(({segment,part,instances})=>{
  const mother=carrier(part),{rows,bounds}=mother;
  const quads=mother.quads.length,id='source001/crossed262/'+doc.sourcePrototype+'/'+segment+'/'+Number(instances[0].farTopReturn);
  const batch={
    key:id,kind:'crossed262',label:names[segment],carrier:true,
    definitions:[{id,offset:0,rows,quads,bounds,mother,regions:null}],
    placements:[],sourceGroups:[],parentSourceGroups:[],instanceBounds:[],surfaceQuads:[],
    uiEntries:[{first:0,key:id,label:names[segment],instances:instances.length}],
    instanceRecords:[],usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,
    vertexCapacity:quads*6,carrierRows:new Float32Array(4096),selectors:new Float32Array(instances.length*2),
  };
  batch.carrierRows.set(rows.flat());
  for(const [i,{sourceGroup,transform,sourceFaceResidual}] of instances.entries()){
    if(!(sourceFaceResidual>=0&&sourceFaceResidual<=doc.tolerance))throw new Error('Crossed bracket outside source tolerance');
    batch.placements.push(transform);
    batch.sourceGroups.push(sourceGroup);
    batch.parentSourceGroups.push(sourceGroup);
    batch.instanceBounds.push(bounds);
    batch.surfaceQuads.push(quads);
    batch.instanceRecords.push({id:'source001/'+sourceGroup+'/part/'+segment,sourceGroup,sourcePrototype:doc.sourcePrototype,
      sourceComplete:true,physicalConnections:null,materialVolume:null});
    batch.selectors.set([0,quads],i*2);
  }
  return batch;
 });
}
