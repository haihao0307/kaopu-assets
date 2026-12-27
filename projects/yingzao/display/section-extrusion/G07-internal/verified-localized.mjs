export function verifiedLocalizedParents(proof,family){
  const complete=new Set(proof.strictLocalizedCompleteGroups);
  const verified=new Map();
  for(const row of proof.records){
    if(complete.has(row.sourceGroup)&&row.unresolved.length===0&&row.sourceSidePlaneRoundoff.length===0)
      verified.set(row.sourceGroup,family);
  }
  if(verified.size!==complete.size)throw Error('来源同形族局部定向反查证据不一致 '+family);
  return verified;
}
