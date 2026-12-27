export function verifiedCross111178Parents(proof){
  if(proof.passed!==true||proof.records.length!==8||proof.strictCompleteGroups.length!==8)
    throw Error('交叉臂反查范围不一致');
  const ids=new Map();
  for(const row of proof.records) {
    const {sourceGroup,sourcePrototype,nondegenerateFacets,fullyCoveredFacets,remainingFacetOrdinals,maximumReverseAreaPerPerimeter}=row;
    if(!Number.isInteger(sourceGroup)||ids.has(sourceGroup)||row.sourceComplete!==true
       ||({111:444,178:362})[sourcePrototype]!==nondegenerateFacets||nondegenerateFacets!==fullyCoveredFacets
       ||remainingFacetOrdinals.length||!(maximumReverseAreaPerPerimeter>=0&&maximumReverseAreaPerPerimeter<.00145978516))
      throw Error('交叉臂定向反查不一致 '+sourceGroup);
    ids.set(sourceGroup,sourcePrototype);
  }
  if(proof.strictCompleteGroups.some(id=>!ids.has(id)))throw Error('交叉臂来源父件遗漏');
  return ids;
}
