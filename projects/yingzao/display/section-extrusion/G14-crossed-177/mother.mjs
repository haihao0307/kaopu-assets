import {profileExtrusion} from '../../../r48/profile-extrusion.mjs';
import {longBeamCarrierType} from '../F01-long/mother.mjs';
const u=.3937;
const identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const lerp=(a,b,t)=>a+(b-a)*t;
const retreat=[[0,9],[.1,5.4],[.3,2.7],[.6,.9],[1,0]];
const rise=[[0,15],[.2601,16.5122],[.94629,17.88459],[2,19],[2,21]];
const descend=[0,1,2,3].map(i=>{
 const a=i*Math.PI/6;
 return [3*(1-Math.cos(a)),15-3*Math.sin(a)];
});
function GroovedWing({length,leftToe,rightToe,endRun,farRun,stepWing}) {
 const lower=retreat.map(([t,z])=>[t*endRun,z]);
 const reflect=outline=>outline.toReversed().map(([x,z])=>[length-x,z]);
 const profile=(a,b)=>{
   const recessLow=descend.map(([x,z])=>[a+x,z]).concat(descend.toReversed().map(([x,z])=>[b-x,z]));
   const recessHigh=rise.map(([x,z])=>[a+x,z]).concat(rise.toReversed().map(([x,z])=>[b-x,z]));
   return {
     outside:[[0,15],...recessLow,...rise.slice(1).map(([x,z])=>[b-x,z])],
     inside:[[0,15],...rise.map(([x,z])=>[a+x,z])],
     recess:recessLow.concat(recessHigh.slice(1,-1).toReversed()),
   };
 };
 const left=profile(12,leftToe),right=profile(10,rightToe);
 const step=[[31,5],[41,5]];
 const bottom=lower.concat(stepWing?[[31,0],...step,[41,0]]:[],reflect(retreat.map(([t,z])=>[t*farRun,z])));
 const top=stepWing?[]:[[31,21],...step,[41,21]];
 const outerProfile=bottom.concat(left.outside.concat(top,reflect(right.outside)).toReversed());
 const innerProfile=bottom.concat(left.inside.concat(top,reflect(right.inside)).toReversed());
 const quads=[];
 function sections(outline,range,{side=false,low=false,high=false}) {
  const p=outline.map(v=>v.map(x=>x*u));
  const chart=profileExtrusion({axis:1,range:range.map(x=>x*u),outline:p},identity);
  let e=0;
  for(const f of chart){
   const wall=f.kind==='side';
   const lower=!wall&&(e++%2===0);
   if((wall&&!side)||(!wall&&(lower?!low:!high)))continue;
   const coords=(!wall&&lower)?[[0,0],[1,0],[0,1],[1,1]]:[[1,0],[0,0],[1,1],[0,1]];
   const faces=coords.map(([a,b])=>f.position(a,b));
   if (wall && stepWing && faces.every(p=>Math.abs(p[2]-5*u)<1e-8)) continue;
   quads.push(faces);
  }
 }
 sections(outerProfile,[0,1],{side:true,low:true});
 sections(innerProfile,[1,9],{side:true});
 sections(outerProfile,[9,10],{side:true,high:true});
 sections(left.recess,[1,9],{low:true,high:true});
 sections(reflect(right.recess),[1,9],{low:true,high:true});
 const rows=[[longBeamCarrierType,0,0,0],...quads.flatMap(([a,b,c,d])=>[
    [...a,b[0]],[b[1],b[2],d[0],d[1]],[d[2],...c],
 ])];
 return {quads,rows,bounds:{min:[0,0,0],max:[length*u,10*u,21*u]},regions:null,
    position(){throw new RangeError('No material-domain map')},
    domains:()=>quads.map(([a,b,c,d])=>({position:(s,t)=>a.map((x,i)=>lerp(lerp(x,b[i],s),lerp(c[i],d[i],s),t))})),
 };
}



export function CrossedBeam177(parameters){
 const dx=31*u;
 const x=GroovedWing({...parameters,stepWing:true}).quads.map(q=>q.map(([x,y,z])=>[x,y+dx,z]));
 const y=GroovedWing({...parameters,stepWing:false}).quads
   .map(q=>q.map(([x,y,z])=>[x,y+dx,z]))
   .map(q=>[q[1],q[0],q[3],q[2]].map(([x,y,z])=>[y,x,z]));
 const x0=31*u,x1=41*u,z0=5*u,z1=21*u;
 x.push([[x0,x0,z0],[x1,x0,z0],[x0,x0,z1],[x1,x0,z1]]);
 x.push([[x1,x1,z0],[x0,x1,z0],[x1,x1,z1],[x0,x1,z1]]);
 y.push([[x0,x1,0],[x0,x0,0],[x0,x1,z0],[x0,x0,z0]]);
 y.push([[x1,x0,0],[x1,x1,0],[x1,x0,z0],[x1,x1,z0]]);
 const units=[x,y];
 return {quads:units.flat(),units};
}
function carrier177(all,parameters){
 const rows=[[longBeamCarrierType,0,0,0],...all.flatMap(([a,b,c,d])=>[
   [...a,b[0]],[b[1],b[2],d[0],d[1]],[d[2],...c],
 ])];
 return {quads:all,rows,bounds:{min:[0,0,0],max:[parameters.length*u,parameters.length*u,21*u]},
   regions:null,position(){throw new RangeError('No material-domain map')},
   domains:()=>all.map(([a,b,c,d])=>({position:(s,t)=>a.map((x,i)=>lerp(lerp(x,b[i],s),lerp(c[i],d[i],s),t))})),
 };
}

export async function crossed177Batches(){
 const response=await fetch(new URL('./crossed177.native.json',import.meta.url));
 if(!response.ok)throw new Error('檐间交叉双槽承件参数读取失败');
 const doc=await response.json();
 if(doc.schema!=='kaopu.001.crossed177/1')throw new Error('Invalid grooved beam document');
 return CrossedBeam177(doc.parameters).units.map((unit,index)=>{
 const mother=carrier177(unit,doc.parameters),{rows,bounds}=mother;
 const quads=mother.quads.length,id='source001/crossed177/'+doc.sourcePrototype+'/'+index;
 const batch={
   key:id,kind:'crossed177',label:'檐间交叉双槽承件',carrier:true,
   definitions:[{id,offset:0,rows,quads,bounds,mother,regions:null}],
   placements:[],sourceGroups:[],parentSourceGroups:[],instanceBounds:[],surfaceQuads:[],
   uiEntries:[{first:0,key:id,label:'来源同形族 '+doc.sourcePrototype,instances:doc.instances.length}],
   instanceRecords:[],usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,
   vertexCapacity:quads*6,carrierRows:new Float32Array(4096),selectors:new Float32Array(doc.instances.length*2),
 };
 batch.carrierRows.set(rows.flat());
 for(const [i,{sourceGroup,transform,sourceFaceResidual}] of doc.instances.entries()){
   if(!(sourceFaceResidual>=0&&sourceFaceResidual<=doc.tolerance))throw new Error('Crossed beam outside source tolerance');
   batch.placements.push(transform);
   batch.sourceGroups.push(sourceGroup);
   batch.parentSourceGroups.push(sourceGroup);
   batch.instanceBounds.push(bounds);
   batch.surfaceQuads.push(quads);
   batch.instanceRecords.push({id:'source001/'+sourceGroup+'/arm/'+index,sourceGroup,sourcePrototype:doc.sourcePrototype,
     sourceComplete:true,physicalConnections:null,materialVolume:null});
   batch.selectors.set([0,quads],i*2);
 }
 return batch;
 });
}
