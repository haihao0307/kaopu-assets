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

export function CrossedSeat172() {
 const length=103,left=11,right=21,top=15;
 const nearStart=22,nearStop=28,midStart=51,midStop=67,farStart=77,farStop=93;
 const quads=[];
 const bottom=[[0,9],[1,4.5],[3,1.5],[6,0],[87,0],[93.4,.9],[98.2,2.7],[101.4,5.4],[103,9]];
 const sweep=[0,1,2,3].map(i=>{
  const a=i*Math.PI/6;
  return [3*(1-Math.cos(a)),top-3*Math.sin(a)];
 });
 const groove=(a,b,pts)=>pts.map(([x,z])=>[a+x,z]).concat(pts.toReversed().map(([x,z])=>[b-x,z]));
 const near=groove(nearStart,nearStop,sweep),mid=groove(midStart,midStop,sweep),far=groove(farStart,farStop,sweep);
 const centerFar=groove(farStart+1.5,farStop-1.5,[[0,15],[.20097,14.25],[.75,13.70096],[1.69073,13.44887]]);
 const topCurve=[[0,top],...near,...mid,...far,[length,top]];
 const split=[...new Set([0,left,right,length,...bottom.map(([x])=>x),...topCurve.map(([x])=>x)])].sort((a,b)=>a-b);
 const add=(p,r,s,t,n,flip)=>{
   const orient=dot(cross(sub(r,p),sub(s,p)),n)+dot(cross(sub(t,r),sub(s,r)),n);
   if(Math.abs(orient)<1e-9)return;
   const q=orient<0?[r,p,t,s]:[p,r,s,t];
   quads.push((flip?[q[1],q[0],q[3],q[2]].map(([x,y,z])=>[y,x,z]):q).map(a=>a.map(x=>x*u)));
 };
 for(const flip of [false,true]){
  for(let i=1;i<split.length;i++){
   const a=split[i-1],b=split[i],za=interp(bottom,a),zb=interp(bottom,b),ua=interp(topCurve,a),ub=interp(topCurve,b);
   if(a<left||b>right)add([a,left,za],[b,left,zb],[a,right,za],[b,right,zb],[0,0,-1],flip);
   for(const [y,n] of [[left,-1],[right,1]]) {
    const outside = y===left || a>=farStart;
    add([a,y,za],[b,y,zb],[a,y,outside?ua:top],[b,y,outside?ub:top],[0,n,0],flip);
   }
  }
  const roof=(a,b)=>add([a,left,top],[b,left,top],[a,right,top],[b,right,top],[0,0,1],flip);
  roof(0,left);roof(right,nearStart);roof(nearStop,midStart);roof(midStop,farStart);roof(farStop,length);
  // These two recesses occupy just the outside strip.
  for (const [path,start,stop] of [[near,nearStart,nearStop],[mid,midStart,midStop]]) {
    for(let i=1;i<path.length;i++){
      const [a,za]=path[i-1],[b,zb]=path[i];
      add([a,left,za],[b,left,zb],[a,left+1,za],[b,left+1,zb],[0,0,1],flip);
      add([a,left+1,za],[b,left+1,zb],[a,left+1,top],[b,left+1,top],[0,-1,0],flip);
    }
    add([start,left+1,top],[stop,left+1,top],[start,right,top],[stop,right,top],[0,0,1],flip);
  }
  // The positive groove runs across the full arm, with raised central shoulder.
  for(const [y0,y1,p,q] of [[left,16,far,centerFar],[16,right,centerFar,far]]){
   for(let i=1;i<p.length;i++){
    const [a,za]=p[i-1],[b,zb]=p[i],[c,zc]=q[i-1],[d,zd]=q[i];
    add([a,y0,za],[b,y0,zb],[c,y1,zc],[d,y1,zd],[0,0,1],flip);
   }
   add([farStart,y0,top],[farStart,y1,top],[p[0][0],y0,top],[q[0][0],y1,top],[0,0,1],flip);
   add([p.at(-1)[0],y0,top],[q.at(-1)[0],y1,top],[farStop,y0,top],[farStop,y1,top],[0,0,1],flip);
  }
  for(const [x,n] of [[0,-1],[length,1]])add([x,left,9],[x,right,9],[x,left,top],[x,right,top],[n,0,0],flip);
 }
 add([left,left,top],[right,left,top],[left,right,top],[right,right,top],[0,0,1],false);
 add([left,left,0],[right,left,0],[left,right,0],[right,right,0],[0,0,-1],false);
 const rows=[[longBeamCarrierType,0,0,0],...quads.flatMap(([a,b,c,d])=>[
    [...a,b[0]],[b[1],b[2],d[0],d[1]],[d[2],...c],
 ])];
 return {quads,rows,bounds:{min:[0,0,0],max:[length*u,length*u,top*u]},regions:null,
    position(){throw new RangeError('No material-domain map')},
    domains:()=>quads.map(([a,b,c,d])=>({position:(u,v)=>a.map((x,i)=>lerp(lerp(x,b[i],u),lerp(c[i],d[i],u),v))})),
 };
}

export async function crossed172Batches(){
 const response=await fetch(new URL('./crossed-seat.native.json',import.meta.url));
 if(!response.ok)throw new Error('转角跨中槽座参数读取失败');
 const doc=await response.json();
 if(doc.schema!=='kaopu.001.crossed-seat-172/1')throw new Error('Invalid grooved beam document');
 const mother=CrossedSeat172(doc.parameters),{rows,bounds}=mother;
 const quads=mother.quads.length,id='source001/crossed-seat-172/'+doc.sourcePrototype;
 const batch={
   key:id,kind:'crossedSeat172',label:'转角跨中槽座',carrier:true,
   definitions:[{id,offset:0,rows,quads,bounds,mother,regions:null}],
   placements:[],sourceGroups:[],parentSourceGroups:[],instanceBounds:[],surfaceQuads:[],
   uiEntries:[{first:0,key:id,label:'来源同形族 '+doc.sourcePrototype,instances:doc.instances.length}],
   instanceRecords:[],usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,
   vertexCapacity:quads*6,carrierRows:new Float32Array(4096),selectors:new Float32Array(doc.instances.length*2),
 };
 batch.carrierRows.set(rows.flat());
 for(const [i,{sourceGroup,transform,sourceFaceResidual}] of doc.instances.entries()){
   if(!(sourceFaceResidual>=0&&sourceFaceResidual<=doc.tolerance))throw new Error('Crossed seat outside source tolerance');
   batch.placements.push(transform);
   batch.sourceGroups.push(sourceGroup);
   batch.parentSourceGroups.push(sourceGroup);
   batch.instanceBounds.push(bounds);
   batch.surfaceQuads.push(quads);
   batch.instanceRecords.push({id:'source001/'+sourceGroup,sourceGroup,sourcePrototype:doc.sourcePrototype,
     sourceComplete:true,physicalConnections:null,materialVolume:null});
   batch.selectors.set([0,quads],i*2);
 }
 return [batch];
}
