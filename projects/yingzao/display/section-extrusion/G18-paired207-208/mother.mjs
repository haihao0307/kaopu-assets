import {longBeamCarrierType} from '../F01-long/mother.mjs';
import {SeatMother} from '../G05-seats/mother.mjs';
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

function longArm(){
 const length=123,left=4,right=14,top=21;
 const slots=[[52,72],[82,113]];
 const quads=[];
 const bottom=[[0,6],[111,6],[115.8,6.9],[119.4,8.7],[121.8,11.4],[123,15]];
 const sweep=[0,1,2,3].map(i=>{const a=i*Math.PI/6;return [3*(1-Math.cos(a)),top-3*Math.sin(a)];});
 const notch=(a,b,pts)=>pts.map(([x,z])=>[a+x,z]).concat(pts.toReversed().map(([x,z])=>[b-x,z]));
 const near=notch(...slots[0],sweep),far=notch(...slots[1],sweep);
 const mid=notch(83.5,111.5,[[0,21],[.20097,20.25],[.75,19.70096],[1.69073,19.44887]]);
 const roof=[[0,top],...near,...far,[length,top]];
 const split=[...new Set([0,length,...bottom.map(([x])=>x),...roof.map(([x])=>x)])].sort((a,b)=>a-b);
 const add=(p,r,s,t,n)=>{
   const orient=dot(cross(sub(r,p),sub(s,p)),n)+dot(cross(sub(t,r),sub(s,r)),n);
   if(Math.abs(orient)<1e-9)return;
   quads.push((orient<0?[r,p,t,s]:[p,r,s,t]).map(a=>a.map(x=>x*u)));
 };
 for(let i=1;i<split.length;i++){
   const a=split[i-1],b=split[i],za=interp(bottom,a),zb=interp(bottom,b),ua=interp(roof,a),ub=interp(roof,b);
   add([left,a,za],[left,b,zb],[right,a,za],[right,b,zb],[0,0,-1]);
   for(const [x,n] of [[left,-1],[right,1]])add([x,a,za],[x,b,zb],[x,a,ua],[x,b,ub],[n,0,0]);
 }
 const roofRect=(a,b,x0,x1)=>add([x0,a,top],[x0,b,top],[x1,a,top],[x1,b,top],[0,0,1]);
 roofRect(0,52,left,right);roofRect(72,82,left,right);roofRect(113,length,left,right);
 roofRect(52,72,left+1,right-1);
 for(let i=1;i<near.length;i++){
   const [a,za]=near[i-1],[b,zb]=near[i];
   for(const [x0,x1] of [[left,left+1],[right-1,right]])
    add([x0,a,za],[x0,b,zb],[x1,a,za],[x1,b,zb],[0,0,1]);
   for(const [x,n] of [[left+1,-1],[right-1,1]])
    add([x,a,za],[x,b,zb],[x,a,top],[x,b,top],[n,0,0]);
 }
 for(const [x0,x1,p,q] of [[left,9,far,mid],[9,right,mid,far]]){
   for(let i=1;i<p.length;i++){
    const [a,za]=p[i-1],[b,zb]=p[i],[c,zc]=q[i-1],[d,zd]=q[i];
    add([x0,a,za],[x0,b,zb],[x1,c,zc],[x1,d,zd],[0,0,1]);
   }
   add([x0,82,top],[x1,82,top],[x0,p[0][0],top],[x1,q[0][0],top],[0,0,1]);
   add([x0,p.at(-1)[0],top],[x1,q.at(-1)[0],top],[x0,113,top],[x1,113,top],[0,0,1]);
 }
 // Directed internal boundaries at the attached lower saddle. The
 // facing sides remain present in the original 001 source.
 const saddleReturn=[[42,15],[43.2,11.4],[45.6,8.7],[47,8]];
 for(let i=1;i<saddleReturn.length;i++){
   const [a,za]=saddleReturn[i-1],[b,zb]=saddleReturn[i];
   for(const mirror of [false,true]){
    const y0=mirror?94-a:a,y1=mirror?94-b:b;
    add([left,y0,za],[left,y1,zb],[right,y0,za],[right,y1,zb],[0,0,-1]);
   }
 }
 for(const [y,n] of [[42,-1],[52,1]])add([left,y,15],[right,y,15],[left,y,21],[right,y,21],[0,n,0]);
 const intersect=[[40,6],[44.8,6.9],[47,8],[49.2,6.9],[54,6]];
 for(let i=1;i<intersect.length;i++){
   const [a,za]=intersect[i-1],[b,zb]=intersect[i];
   add([left,a,za],[left,b,zb],[right,a,za],[right,b,zb],[0,0,i===1||i===4?1:-1]);
 }
 for(const [y,z,n] of [[0,6,-1],[length,15,1]])add([left,y,z],[right,y,z],[left,y,top],[right,y,top],[0,n,0]);
 return quads;
}
function seat(x,y,z){
 const p=SeatMother({unit:2*u,arms:[[0,8,0,7]],slots:[[1.5,6.5,0,7]]});
 return p.quads.map(q=>q.map(([a,b,c])=>[a+x*u,b+y*u,c+z*u]));
}

export function PairedBracket207({family}){
 const mirrored=family===208;
 const main=longArm();
 const lower=seat(1,40,0);
 const upper=mirrored?seat(1,111,21):seat(0,40,21);
 const reorient=m=>mirrored?m.map(q=>q.map(([x,y,z])=>[17*u-x,123*u-y,z])):m;
 return [reorient(main),reorient(lower),upper];
}

function carrier(points){
 const quads=points;
 const rows=[[longBeamCarrierType,0,0,0],...quads.flatMap(([a,b,c,d])=>[
   [...a,b[0]],[b[1],b[2],d[0],d[1]],[d[2],...c],
 ])];
 const range=i=>quads.flat().map(p=>p[i]);
 const bounds={min:[0,1,2].map(i=>Math.min(...range(i))),max:[0,1,2].map(i=>Math.max(...range(i)))};
 return {quads,rows,bounds,regions:null,
   position(){throw new RangeError('No material-domain map')},
   domains:()=>quads.map(([a,b,c,d])=>({position:(s,t)=>a.map((x,i)=>lerp(lerp(x,b[i],s),lerp(c[i],d[i],s),t))})),
 };
}

export async function paired207Batches(){
 const response=await fetch(new URL('./paired207-208.native.json',import.meta.url));
 if(!response.ok)throw new Error('双槽长承件与收分座参数读取失败');
 const doc=await response.json();
 if(doc.schema!=='kaopu.001.paired207-208/1')throw new Error('Invalid repeated paired bracket document');
 const names=['双槽长体','下段收分座','上段收分座'];
 return doc.definitions.flatMap(def=>PairedBracket207({family:def.sourcePrototype}).map((part,segment)=>{
  const mother=carrier(part),{rows,bounds}=mother;
  const quads=mother.quads.length,id='source001/paired207-208/'+def.sourcePrototype+'/'+segment;
  const batch={
    key:id,kind:'paired207Bracket',label:names[segment],carrier:true,
    definitions:[{id,offset:0,rows,quads,bounds,mother,regions:null}],
    placements:[],sourceGroups:[],parentSourceGroups:[],instanceBounds:[],surfaceQuads:[],
    uiEntries:[{first:0,key:id,label:names[segment],instances:def.instances.length}],
    instanceRecords:[],usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,
    vertexCapacity:quads*6,carrierRows:new Float32Array(4096),selectors:new Float32Array(def.instances.length*2),
  };
  batch.carrierRows.set(rows.flat());
  for(const [i,{sourceGroup,transform,sourceFaceResidual}] of def.instances.entries()){
    if(!(sourceFaceResidual>=0&&sourceFaceResidual<=doc.tolerance))throw new Error('Paired bracket outside source tolerance');
    batch.placements.push(transform);
    batch.sourceGroups.push(sourceGroup);
    batch.parentSourceGroups.push(sourceGroup);
    batch.instanceBounds.push(bounds);
    batch.surfaceQuads.push(quads);
    batch.instanceRecords.push({id:'source001/'+sourceGroup+'/paired-part/'+segment,sourceGroup,sourcePrototype:def.sourcePrototype,
      sourceComplete:true,physicalConnections:null,materialVolume:null});
    batch.selectors.set([0,quads],i*2);
  }
  return batch;
 }));
}
