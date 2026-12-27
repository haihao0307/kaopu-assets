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
export function GroovedRoof211({length,roofRun}) {
 const arc=(center,radius,start,end,count)=>Array.from({length:count+1},(_,i)=>{
  const angle=lerp(start,end,i/count);
  return [center[0]+radius*Math.cos(angle),center[1]+radius*Math.sin(angle)];
 });
 const front=[[0,6.10530],
  ...arc([3.53413,6.79985],3.57892,-2.657499,-1.389497,4),
  ...arc([8.69448,4.73395],4.74350,-2.829970,-1.507332,6).slice(1)];
 const back=retreat.map(([t,z])=>[t*16,z]).toReversed().map(([x,z])=>[length-x,z]);
 const bottom=front.concat(back);
 const reflect=outline=>outline.toReversed().map(([x,z])=>[length-x,z]);
 const low=descend.map(([x,z])=>[12+x,z]).concat(descend.toReversed().map(([x,z])=>[30-x,z]));
 const high=rise.map(([x,z])=>[12+x,z]).concat(rise.toReversed().map(([x,z])=>[30-x,z]));
 const outerTail=[[0,15],...low,...rise.slice(1).map(([x,z])=>[30-x,z])];
 const innerTail=[[0,15],...rise.map(([x,z])=>[12+x,z])];
 const recess=low.concat(high.slice(1,-1).toReversed());
 const prefix=[[0,6.10530],[roofRun,21]];
 const outerProfile=bottom.concat(prefix.concat(reflect(outerTail)).toReversed()).slice(0,-1);
 const innerProfile=bottom.concat(prefix.concat(reflect(innerTail)).toReversed()).slice(0,-1);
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
   quads.push(coords.map(([a,b])=>f.position(a,b)));
  }
 }
 sections(outerProfile,[0,1],{side:true,low:true});
 sections(innerProfile,[1,9],{side:true});
 sections(outerProfile,[9,10],{side:true,high:true});
 sections(reflect(recess),[1,9],{low:true,high:true});
 const rows=[[longBeamCarrierType,0,0,0],...quads.flatMap(([a,b,c,d])=>[
    [...a,b[0]],[b[1],b[2],d[0],d[1]],[d[2],...c],
 ])];
 return {quads,rows,bounds:{min:[0,0,0],max:[length*u,10*u,21*u]},regions:null,
    position(){throw new RangeError('No material-domain map')},
    domains:()=>quads.map(([a,b,c,d])=>({position:(s,t)=>a.map((x,i)=>lerp(lerp(x,b[i],s),lerp(c[i],d[i],s),t))})),
 };
}


export async function grooved211Batches(){
 const response=await fetch(new URL('./grooved211.native.json',import.meta.url));
 if(!response.ok)throw new Error('斜向单槽曲趾檐件参数读取失败');
 const doc=await response.json();
 if(doc.schema!=='kaopu.001.grooved211/1')throw new Error('Invalid grooved beam document');
 return doc.definitions.map(def=>{
   const mother=GroovedRoof211(def.parameters),{rows,bounds}=mother;
   const quads=mother.quads.length,id='source001/grooved-211/'+def.sourcePrototype;
   const batch={
     key:id,kind:'groovedRoof211',label:'斜向单槽曲趾檐件',carrier:true,
     definitions:[{id,offset:0,rows,quads,bounds,mother,regions:null}],
     placements:[],sourceGroups:[],parentSourceGroups:[],instanceBounds:[],surfaceQuads:[],
     uiEntries:[{first:0,key:id,label:'来源同形族 '+def.sourcePrototype,instances:def.instances.length}],
     instanceRecords:[],usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,
     vertexCapacity:quads*6,carrierRows:new Float32Array(4096),selectors:new Float32Array(def.instances.length*2),
   };
   batch.carrierRows.set(rows.flat());
   for(const [i,{sourceGroup,transform,sourceFaceResidual}] of def.instances.entries()){
     if(!(sourceFaceResidual>=0&&sourceFaceResidual<=doc.tolerance))throw new Error('Grooved roof beam outside source tolerance');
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
