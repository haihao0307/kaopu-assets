import {longBeamCarrierType} from '../F01-long/mother.mjs';
const u=.35791;
const lerp=(a,b,t)=>a+(b-a)*t;
const interp=(pairs,x)=>{
 for(let i=1;i<pairs.length;i++)if(x<=pairs[i][0]){
  const [a,b]=pairs[i-1],[c,d]=pairs[i];
  return lerp(b,d,(x-a)/(c-a));
 }
 return pairs.at(-1)[1];
};
const nearRamp=[[0,9],[1/6,4.5],[.5,1.5],[1,0]];
const ramps=[[0,9],[.1,5.4],[.3,2.7],[.6,.9],[1,0]];
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);

export function CornerSeat({length,c,nearRun,farRun,cutStart,cutEnd,crossingHeight}){
 const quads=[];
 const top=15;
 const bottom=x=>x<nearRun?interp(nearRamp,x/nearRun):x>length-farRun?interp(ramps,(length-x)/farRun):0;
 const sweep=[0,1,2,3].map(i=>{
  const a=i*Math.PI/6;
  return [3*(1-Math.cos(a)),top-3*Math.sin(a)];
 });
 const topCurve=[[0,top],...sweep.map(([x,z])=>[cutStart+x,z]),
   ...sweep.toReversed().map(([x,z])=>[cutEnd-x,z]),[length,top]];
 const split=[...new Set([0,c,c+10,length,...topCurve.map(([x])=>x),
     ...nearRamp.map(([f])=>f*nearRun),...ramps.map(([f])=>length-f*farRun)])].sort((a,b)=>a-b);
 const add=(p,r,s,t,n,flip)=>{
   if(!(dot(cross(sub(r,p),sub(s,p)),n)||dot(cross(sub(t,r),sub(s,r)),n)))return;
   const orient=dot(cross(sub(r,p),sub(s,p)),n)+dot(cross(sub(t,r),sub(s,r)),n);
   const q=orient<0?[r,p,t,s]:[p,r,s,t];
   quads.push((flip?[q[1],q[0],q[3],q[2]].map(([x,y,z])=>[y,x,z]):q).map(a=>a.map(x=>x*u)));
 };
 for(const flip of [false,true]){
  for(let i=1;i<split.length;i++){
   const a=split[i-1],b=split[i];
   if(a>=c&&b<=c+10)continue;
   const za=bottom(a),zb=bottom(b),ua=interp(topCurve,a),ub=interp(topCurve,b);
   add([a,c,za],[b,c,zb],[a,c+10,za],[b,c+10,zb],[0,0,-1],flip);
   for(const [y,n] of [[c,-1],[c+10,1]]) add([a,y,za],[b,y,zb],[a,y,ua],[b,y,ub],[0,n,0],flip);
   for(const [y0,y1,p,q] of [[c,c+1,ua,ub],[c+1,c+9,top,top],[c+9,c+10,ua,ub]])
    add([a,y0,p],[b,y0,q],[a,y1,p],[b,y1,q],[0,0,1],flip);
   if(ua<top||ub<top)for(const [y,n] of [[c+1,-1],[c+9,1]])
    add([a,y,ua],[b,y,ub],[a,y,top],[b,y,top],[0,n,0],flip);
  }
  for(const [x,n] of [[0,-1],[length,1]]){
   const z=bottom(x);
   add([x,c,z],[x,c+10,z],[x,c,top],[x,c+10,top],[n,0,0],flip);
  }
  const lo=crossingHeight>0&&!flip?crossingHeight:0;
  const hi=crossingHeight>0&&flip?crossingHeight:top;
  for(const [y,n] of [[c,-1],[c+10,1]]){
    add([c,y,lo],[c+10,y,lo],[c,y,hi],[c+10,y,hi],[0,n,0],flip);
    if(crossingHeight>0)add([c,y,lo],[c+10,y,lo],[c,y,hi],[c+10,y,hi],[0,-n,0],flip);
  }
 }
 add([c,c,top],[c+10,c,top],[c,c+10,top],[c+10,c+10,top],[0,0,1],false);
 add([c,c,0],[c+10,c,0],[c,c+10,0],[c+10,c+10,0],[0,0,-1],false);
 if(crossingHeight>0)add([c,c,crossingHeight],[c+10,c,crossingHeight],[c,c+10,crossingHeight],[c+10,c+10,crossingHeight],[0,0,1],false);
 const rows=[[longBeamCarrierType,0,0,0],...quads.flatMap(([a,b,c,d])=>[
    [...a,b[0]],[b[1],b[2],d[0],d[1]],[d[2],...c],
 ])];
 return {quads,rows,bounds:{min:[0,0,0],max:[length*u,length*u,top*u]},regions:null,
    position(){throw new RangeError('No material-domain map')},
    domains:()=>quads.map(([a,b,c,d])=>({position:(u,v)=>a.map((x,i)=>lerp(lerp(x,b[i],u),lerp(c[i],d[i],u),v))})),
 };
}

export async function cornerSeatBatches(){
 const response=await fetch(new URL('./corner-seats.native.json',import.meta.url));
 if(!response.ok)throw new Error('转角交接座参数读取失败');
 const doc=await response.json();
 if(doc.schema!=='kaopu.001.corner-seats/1')throw new Error('Invalid corner seats document');
 return doc.definitions.map(def=>{
   const mother=CornerSeat(def.parameters),{rows,bounds}=mother;
   const quads=mother.quads.length,id='source001/crossed-corner-seat/'+def.sourcePrototype;
   const batch={
     key:id,kind:'crossedCornerSeat',label:'转角交接座',carrier:true,
     definitions:[{id,offset:0,rows,quads,bounds,mother,regions:null}],
     placements:[],sourceGroups:[],parentSourceGroups:[],instanceBounds:[],surfaceQuads:[],
     uiEntries:[{first:0,key:id,label:'来源同形族 '+def.sourcePrototype,instances:def.instances.length}],
     instanceRecords:[],usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,
     vertexCapacity:quads*6,carrierRows:new Float32Array(4096),selectors:new Float32Array(def.instances.length*2),
   };
   batch.carrierRows.set(rows.flat());
   for(const [i,{sourceGroup,transform,sourceFaceResidual}] of def.instances.entries()){
     if(!(sourceFaceResidual>=0&&sourceFaceResidual<=doc.tolerance))throw new Error('Crossed corner seat outside source tolerance');
     batch.placements.push(transform);
     batch.sourceGroups.push(sourceGroup);
     batch.parentSourceGroups.push(sourceGroup);
     batch.instanceBounds.push(bounds);
     batch.surfaceQuads.push(quads);
     batch.instanceRecords.push({id:'source001/'+sourceGroup,sourceGroup,sourcePrototype:def.sourcePrototype,
       sourceComplete:true,physicalConnections:null,materialVolume:null});
     batch.selectors.set([0,quads],i*2);
   }
   return batch;
 });
}
