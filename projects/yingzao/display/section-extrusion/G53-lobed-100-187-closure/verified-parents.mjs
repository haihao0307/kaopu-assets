export function verifiedLobedParentIds(proof){
  if(proof.passed!==true||proof.records.length!==8||proof.strictCompleteGroups.length!==6)
    throw Error('回瓣长臂反查范围不一致');
  const verified=new Map();
  for(const row of proof.records){
    if(row.sourceComplete!==true)continue;
    const {sourceGroup,sourcePrototype,nondegenerateFacets,fullyCoveredFacets,maximumReverseAreaPerPerimeter,remainingFacetOrdinals,addedDomains}=row;
    if(!Number.isInteger(sourceGroup)||verified.has(sourceGroup)||![100,187].includes(sourcePrototype)
      ||!Number.isInteger(nondegenerateFacets)||nondegenerateFacets<=0||nondegenerateFacets!==fullyCoveredFacets
      ||remainingFacetOrdinals.length!==0||!(maximumReverseAreaPerPerimeter>=0&&maximumReverseAreaPerPerimeter<.00145978516)
      ||addedDomains!==(sourcePrototype===187?38:0))throw Error('回瓣臂定向反查不一致 '+sourceGroup);
    verified.set(sourceGroup,sourcePrototype);
  }
  if(verified.size!==6||proof.strictCompleteGroups.some(id=>!verified.has(id)))throw Error('回瓣长臂完整原位不一致');
  return verified;
}
