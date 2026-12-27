import {extendedUpper44Batch} from '../G59-44-skewed-ends/combined.mjs';
import {openings44Batch} from '../G60-44-openings/mother.mjs';
import {beveledNose44Batch} from './mother.mjs';

export async function latestUpper44Batch(){
  const [base,openings,nose]=await Promise.all([extendedUpper44Batch(),openings44Batch(),beveledNose44Batch()]);
  return [openings,nose].reduce(append,base);
}

function append(assembly,extension){
  const {parentSourceGroups,placements}=assembly;
  if(extension.parentSourceGroups.length!==parentSourceGroups.length||
      extension.parentSourceGroups.some((id,i)=>id!==parentSourceGroups[i])||
      extension.placements.some((pose,i)=>pose.some((value,j)=>value!==placements[i][j])))
    throw Error('44 opening or nose do not share the existing source identities and poses');
  const [existing]=assembly.definitions, [next]=extension.definitions;
  const domains=[...existing.mother.domains(),...next.mother.domains()];
  const bounds={min:existing.bounds.min.map((u,i)=>Math.min(u,next.bounds.min[i])),
    max:existing.bounds.max.map((u,i)=>Math.max(u,next.bounds.max[i]))};
  const rows=[...existing.rows,...next.rows.slice(1)],quads=domains.length;
  const carrierRows=new Float32Array(4096);
  carrierRows.set(rows.flat());
  const def={...existing,rows,quads,bounds,mother:{regions:null,bounds,domains:()=>domains},
    domainSources:[...existing.domainSources,{key:extension.key,first:existing.quads,count:next.quads}]};
  return {...assembly,definitions:[def],instanceBounds:placements.map(()=>bounds),surfaceQuads:placements.map(()=>quads),
    carrierRows,selectors:new Float32Array(placements.flatMap(()=>[0,quads])),usedDefinitionRows:rows.length,
    definitionVariableBytes:rows.length*16,vertexCapacity:6*quads};
}
