import {longBeamCarrierType} from '../F01-long/mother.mjs';
const u=.354331;
const lerp=(a,b,t)=>a+(b-a)*t;
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
export function BeveledAxial182({length,curve,turn,offset,lowerCut}) {
 const height=30,width=20,topCut=25;
 const quads=[];
 const add=(p,r,s,t,n)=>{
   const orient=dot(cross(sub(r,p),sub(s,p)),n)+dot(cross(sub(t,r),sub(s,r)),n);
   if(Math.abs(orient)<1e-9)return;
   quads.push((orient<0?[r,p,t,s]:[p,r,s,t]).map(a=>a.map(x=>x*u)));
 };
 const triangle=(a,b,c,n)=>add(a,b,c,c,n);
 for(let i=1;i<curve.length;i++){
   const [a,w0]=curve[i-1],[b,w1]=curve[i];
   const [v0,v1]=[width-w0,width-w1];
   for(const [z,n] of [[0,-1],[height,1]])add([a,w0,z],[b,w1,z],[a,v0,z],[b,v1,z],[0,0,n]);
   add([a,w0,0],[b,w1,0],[a,w0,height],[b,w1,height],[0,-1,0]);
   add([a,v0,0],[b,v1,0],[a,v0,height],[b,v1,height],[0,1,0]);
 }
 const [start]=curve.at(-1);
 for(const [z,n] of [[0,-1],[height,1]]){
   add([start,0,z],[turn,1,z],[start,width,z],[turn,width-1,z],[0,0,n]);
   add([turn,1,z],[length,1,z],[turn,width-1,z],[length,width-1,z],[0,0,n]);
 }
 for(const [y,n,shift] of [[0,-1,0],[width,1,offset]]){
   const inner=y-n;
   triangle([start,y,height],[turn,y,topCut],[turn,inner,height],[0,n,1]);
   triangle([start,y,0],[turn+shift,y,lowerCut],[turn,inner,0],[0,n,-1]);
   add([turn,y,topCut],[length,y,topCut],[turn,inner,height],[length,inner,height],[0,n,1]);
   add([turn+shift,y,lowerCut],[length,y,lowerCut],[turn,inner,0],[length,inner,0],[0,n,-1]);
   const provisional=[start,y,0], basePoint=[turn+shift,y,lowerCut], knuckle=[turn,y,topCut], above=[start,y,height];
   add(provisional,basePoint,above,knuckle,[0,n,0]);
   add(basePoint,[length,y,lowerCut],knuckle,[length,y,topCut],[0,n,0]);
 }
 const [,inset]=curve[0];
 add([0,inset,0],[0,width-inset,0],[0,inset,height],[0,width-inset,height],[-1,0,0]);
 add([length,0,lowerCut],[length,width,lowerCut],[length,0,topCut],[length,width,topCut],[1,0,0]);
 add([length,0,topCut],[length,width,topCut],[length,1,height],[length,width-1,height],[1,0,0]);
 add([length,1,0],[length,width-1,0],[length,0,lowerCut],[length,width,lowerCut],[1,0,0]);
 const rows=[[longBeamCarrierType,0,0,0],...quads.flatMap(([a,b,c,d])=>[
    [...a,b[0]],[b[1],b[2],d[0],d[1]],[d[2],...c],
 ])];
 return {quads,rows,bounds:{min:[0,0,0],max:[length*u,width*u,height*u]},regions:null,
    position(){throw new RangeError('No material-domain map')},
    domains:()=>quads.map(([a,b,c,d])=>({position:(s,t)=>a.map((x,i)=>lerp(lerp(x,b[i],s),lerp(c[i],d[i],s),t))})),
 };
}

export async function beveled182Batches(){
 const response=await fetch(new URL('./beveled-axial.native.json',import.meta.url));
 if(!response.ok)throw new Error('四面倒斜长形构件参数读取失败');
 const doc=await response.json();
 if(doc.schema!=='kaopu.001.beveled-axial/1')throw new Error('Invalid grooved beam document');
 const mother=BeveledAxial182(doc.parameters),{rows,bounds}=mother;
 const quads=mother.quads.length,id='source001/beveled-axial/'+doc.sourcePrototype;
 const batch={
   key:id,kind:'beveledAxial182',label:'四面倒斜长形构件',carrier:true,
   definitions:[{id,offset:0,rows,quads,bounds,mother,regions:null}],
   placements:[],sourceGroups:[],parentSourceGroups:[],instanceBounds:[],surfaceQuads:[],
   uiEntries:[{first:0,key:id,label:'来源同形族 '+doc.sourcePrototype,instances:doc.instances.length}],
   instanceRecords:[],usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,
   vertexCapacity:quads*6,carrierRows:new Float32Array(4096),selectors:new Float32Array(doc.instances.length*2),
 };
 batch.carrierRows.set(rows.flat());
 for(const [i,{sourceGroup,transform,sourceFaceResidual}] of doc.instances.entries()){
   if(!(sourceFaceResidual>=0&&sourceFaceResidual<=doc.tolerance))throw new Error('Beveled axial instance outside source tolerance');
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
