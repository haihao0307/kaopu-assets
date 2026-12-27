const requiredKinds=[
  'bandCore','bandCrossings','bandWingReturns','bandShoulderReturns',
  'bandUnderside','bandRidgeReturns','bandCrownCollars',
];

const actualCounts=(batches,ids)=>{
  const wanted=new Set(ids),totals=new Map();
  for(const batch of batches){
    if(!requiredKinds.includes(batch.kind))continue;
    for(const [i,group] of batch.parentSourceGroups.entries()){
      if(!wanted.has(group))continue;
      const q=batch.surfaceQuads[i];
      if(!Number.isInteger(q)||q<1||batch.instanceRecords[i].sourceGroup!==group)
        throw Error('222 rendered source identity changed');
      const key=`${group}/${batch.kind}`;
      totals.set(key,(totals.get(key)??0)+q);
    }
  }
  return totals;
};

export function verified222Ids(proof,batches=null){
  if(proof.schema!=='kaopu.001-common-1220-lower-boundary-closure/1'
      ||proof.required222Kinds.join('/')!==requiredKinds.join('/')
      ||proof.sourceTolerance!==.0014597851550206542||proof.families['222'].parents!==36
      ||proof.families['222'].wholeCompleteParents!==36||proof.verified222Ids.length!==36
      ||new Set(proof.verified222Ids).size!==36) throw Error('Unexpected 222 source closure record');
  const ids=new Set(proof.verified222Ids),seen=new Set();
  const drawn=batches?actualCounts(batches,ids):null;
  for(const row of proof.records){
    if(row.sourcePrototype!==222)continue;
    const g=row.sourceGroup;
    if(!Number.isInteger(g)||!ids.has(g)||seen.has(g)||!row.wholeParentComplete||!row.lowerComplete
        ||row.parentSourceRecords!==1220||row.lowerSourceRecords!==1220||row.coveredNondegenerateFaces!==1208
        ||row.lowerNondegenerateFaces!==1208||row.lowerDegenerateRecords!==12
        ||row.remainingLowerFacetIndices.length!==0||!(row.maximumUncoveredAreaPerPerimeter<proof.sourceTolerance)
        ||!requiredKinds.every(kind=>Number.isInteger(row.domainsByKind[kind])&&row.domainsByKind[kind]>0)
        ||requiredKinds.reduce((n,kind)=>n+row.domainsByKind[kind],0)!==row.lowerDomainCount
        ||drawn&&requiredKinds.some(kind=>drawn.get(`${g}/${kind}`)!==row.domainsByKind[kind])) {
      throw Error('222 boundary closure and displayed dependencies disagree');
    }
    seen.add(g);
  }
  if(seen.size!==36)throw Error('Incomplete 222 source closure record');
  return ids;
}

export async function readVerified222Ids(batches=null){
  const response=await fetch(new URL('./CLOSURE_222.json',import.meta.url));
  if(!response.ok)throw Error('222 source closure proof unavailable');
  return verified222Ids(await response.json(),batches);
}
