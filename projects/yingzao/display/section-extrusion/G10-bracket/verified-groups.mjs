export async function verifiedBracketIds(rows){
  const response=await fetch(new URL('./SOURCE_GROUPS_VERIFICATION.json',import.meta.url));
  if(!response.ok)throw Error('柱头完整来源证明不可读');
  const proof=await response.json();
  if(rows.length!==150||new Set(rows.map(r=>r.sourceGroup)).size!==150)throw Error('柱头来源身份数量不符');
  for(const [prototype,count] of [[64,52],[179,98]]){
    const report=proof[prototype];
    if(!report?.complete||report.groups!==count||report.missCount!==0||
        !Number.isFinite(report.maxResidualAreaPerPerimeter)||report.maxResidualAreaPerPerimeter>0.0014597851550206542||
        rows.filter(r=>r.sourcePrototype===prototype).length!==count)throw Error('柱头定向边界证明与装配不符 '+prototype);
  }
  return rows.map(r=>r.sourceGroup);
}
