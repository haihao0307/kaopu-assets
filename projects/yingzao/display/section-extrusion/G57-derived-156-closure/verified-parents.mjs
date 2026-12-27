export function verifiedArm156Parents(proof){
  if(proof.passed!==true||proof.records.length!==4||proof.strictlyCompleteGroups.length!==4)
    throw Error('156 族原生反查范围不一致');
  const complete=new Map();
  for(const row of proof.records){
    const {sourceGroup,sourcePrototype,nondegenerateFacets,fullyCoveredFacets,remainingFacetOrdinals,maximumReverseAreaPerPerimeter}=row;
    if(!Number.isInteger(sourceGroup)||complete.has(sourceGroup)||sourcePrototype!==156||row.sourceComplete!==true
      ||nondegenerateFacets!==324||fullyCoveredFacets!==324||remainingFacetOrdinals.length!==0
      ||!(maximumReverseAreaPerPerimeter>=0&&maximumReverseAreaPerPerimeter<.00145978516))
      throw Error('156 族原生反查结果不一致 '+sourceGroup);
    complete.set(sourceGroup,sourcePrototype);
  }
  if(proof.strictlyCompleteGroups.some(id=>!complete.has(id)))throw Error('156 族来源父组遗漏');
  return complete;
}
