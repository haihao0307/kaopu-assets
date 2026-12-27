import {wideWing44Batch} from '../G56-44-wide-wing/mother.mjs';
import {raisedCross44Batch} from '../G57-44-raised-crossing/mother.mjs';
import {inclineCollar44Batch} from './mother.mjs';

export async function combinedUpper44Batch(){
  const batches=await Promise.all([wideWing44Batch(),raisedCross44Batch(),inclineCollar44Batch()]);
  const first=batches[0], parentSourceGroups=first.parentSourceGroups;
  const placements=first.placements;
  for(const b of batches){
    if(b.definitions.length!==1||b.parentSourceGroups.length!==parentSourceGroups.length||
        b.definitions[0].rows[0][0]!==44||b.parentSourceGroups.some((id,i)=>id!==parentSourceGroups[i])||
        b.placements.some((pose,i)=>pose.some((value,j)=>value!==placements[i][j])))
      throw Error('44 branch parent, definition or pose disagreement');
  }
  const charts=batches.map(b=>b.definitions[0]);
  const domains=charts.flatMap(d=>d.mother.domains());
  const bounds={min:[0,1,2].map(i=>Math.min(...charts.map(d=>d.bounds.min[i]))),
    max:[0,1,2].map(i=>Math.max(...charts.map(d=>d.bounds.max[i])))};
  const rows=[[44,0,0,0],...charts.flatMap(d=>d.rows.slice(1))];
  const carrierRows=new Float32Array(4096);
  carrierRows.set(rows.flat());
  const key='source001/wide-wing/44',quads=domains.length;
  const instanceRecords=parentSourceGroups.map(sourceGroup=>({id:key+'/'+sourceGroup,sourceGroup,sourceComplete:false,
    physicalConnections:null,materialVolume:null}));
  const mother={regions:null,bounds,domains:()=>domains};
  let start=0;
  const domainSources=batches.map(b=>{
    const range={key:b.key,first:start,count:b.definitions[0].quads};
    start+=range.count;
    return range;
  });
  return {kind:'wideWing44',key,label:'下檐 44 族宽翼、贯通斜跨与共用托底 · 局部',carrier:true,placements,instanceRecords,
    definitions:[{id:key,offset:0,rows,mother,quads,bounds,regions:null,domainSources}],
    sourceGroups:instanceRecords.map(r=>r.id),parentSourceGroups,
    instanceBounds:parentSourceGroups.map(()=>bounds),surfaceQuads:parentSourceGroups.map(()=>quads),
    uiEntries:[{first:0,key,label:'来源 44 · 宽翼、斜跨、托底',instances:placements.length}],
    carrierRows,selectors:new Float32Array(placements.flatMap(()=>[0,quads])),usedDefinitionRows:rows.length,
    definitionVariableBytes:rows.length*16,vertexCapacity:6*quads};
}
