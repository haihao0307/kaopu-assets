import {longBeamCarrierType} from '../F01-long/mother.mjs';
const lerp=(a,b,t)=>a+(b-a)*t;

export function RoofLongOuter({length,toe0,toe1,capFrom,capTo,topNear,topFar,centerNear,centerFar}){
  const lo=3.550049,hi=lo+3.936981, z=8.2677175;
  const end=[
    [[lo,0,0],[lo,toe0,0],[lo,0,z],[lo,toe1,z]],
    [[hi,toe0,0],[hi,0,0],[hi,toe1,z],[hi,0,z]],
    [[lo,toe0,0],[lo,0,0],[hi,toe0,0],[hi,0,0]],
    [[lo,0,z],[hi,0,z],[lo,toe1,z],[hi,toe1,z]],
    [[lo,0,0],[hi,0,0],[lo,0,z],[hi,0,z]],
  ];
  // Corresponding end construction measured independently using the source span.
  const rear=[
    [[lo,length,0],[lo,capTo,0],[lo,length,z],[lo,capFrom,z]],
    [[hi,capTo,0],[hi,length,0],[hi,capFrom,z],[hi,length,z]],
    [[lo,capTo,0],[lo,length,0],[hi,capTo,0],[hi,length,0]],
    [[lo,length,z],[hi,length,z],[lo,capFrom,z],[hi,capFrom,z]],
    [[lo,length,0],[hi,length,0],[lo,length,z],[hi,length,z]],
  ].map(([a,b,c,d])=>[b,a,d,c]);
  const profile=[[.00671,5.45862],[.59729,1.96851],[2.23163,1.76755],[3.87302,1.63623],[5.51852,1.57483]];
  const arc=profile.concat(profile.slice(0,-1).toReversed().map(([x,z])=>[11.03704-x,z]));
  const centerLining=arc.slice(1).map(([x1,z1],i)=>{
    const [x0,z0]=arc[i];
    return [[x0,centerFar-1,z0],[x1,centerFar-1,z1],[x0,centerNear+1,z0],[x1,centerNear+1,z1]];
  });
  const topCap=[[[.59729,topNear,16.53543],[10.43979,topNear,16.53543],
    [.59729,topFar,16.53543],[10.43979,topFar,16.53543]]];
  const quads=end.map(orient).concat(rear.map(orient),topCap,centerLining);
  function orient(q,i){ return i<3?[q[1],q[0],q[3],q[2]]:q; }
  const rows=[[longBeamCarrierType,0,0,0],...quads.flatMap(([a,b,c,d])=>[
    [...a,b[0]],[b[1],b[2],d[0],d[1]],[d[2],...c],
  ])];
  return {quads,rows,bounds:{min:[0,0,0],max:[11.03704,length,16.53543]},regions:null,
    position(){throw new RangeError('No material-domain map')},
    domains:()=>quads.map(([a,b,c,d])=>({position:(u,v)=>a.map((x,i)=>lerp(lerp(x,b[i],u),lerp(c[i],d[i],u),v))})),
  };
}

export async function roofLongOuterBatches(){
 const response=await fetch(new URL('./roof-long-outer.native.json',import.meta.url));
 if(!response.ok)throw new Error('双端檐承件参数读取失败');
 const doc=await response.json();
 if(doc.schema!=='kaopu.001.roof-long-outer/1')throw new Error('Invalid roof end document');
 return doc.definitions.map(def=>{
   const mother=RoofLongOuter(def.parameters),{rows,bounds}=mother;
   const quads=mother.quads.length,id='source001/roof-long-outer/'+def.sourcePrototype;
   const batch={
     key:id,kind:'roofLongOuter',label:'檐承件双端与拱腹 · 局部',carrier:true,
     definitions:[{id,offset:0,rows,quads,bounds,mother,regions:null}],
     placements:[],sourceGroups:[],parentSourceGroups:[],instanceBounds:[],surfaceQuads:[],
     uiEntries:[{first:0,key:id,label:'来源同形族 '+def.sourcePrototype,instances:def.instances.length}],
     instanceRecords:[],usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,
     vertexCapacity:quads*6,carrierRows:new Float32Array(4096),selectors:new Float32Array(def.instances.length*2),
   };
   batch.carrierRows.set(rows.flat());
   for(const [i,{sourceGroup,transform,sourceFaceResidual}] of def.instances.entries()){
     if(!(sourceFaceResidual>=0&&sourceFaceResidual<=doc.tolerance))throw new Error('Roof end outside source tolerance');
     batch.placements.push(transform);
     batch.sourceGroups.push(sourceGroup);
     batch.parentSourceGroups.push(sourceGroup);
     batch.instanceBounds.push(bounds);
     batch.surfaceQuads.push(quads);
     batch.instanceRecords.push({id:'source001/'+sourceGroup+'/ends-and-lining',sourceGroup,sourcePrototype:def.sourcePrototype,
       sourceComplete:false,physicalConnections:null,materialVolume:null});
     batch.selectors.set([0,quads],i*2);
   }
   return batch;
 });
}
