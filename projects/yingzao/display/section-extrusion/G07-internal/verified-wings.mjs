const sources={
  wings44: '../G66-44-return-closure/support.native.json',
  wings78: '../G65-78-wing-closure/VERIFICATION.json',
};
export async function verifiedWingParents(){
  async function read(path){
    const response=await fetch(new URL(path,import.meta.url));
    if(!response.ok)throw Error('檐翼来源定向证据不可读');
    return response.json();
  }
  const [a,b]=await Promise.all(Object.values(sources).map(read));
  const groups=new Map();
  if(a.schema!=='kaopu.001-northerly-return44-source/1'||!a.passed||!a.sourceComplete||
     a.strictlyCompleteSourceGroups.length!==26||a.instances.length!==26||
     a.toleranceInSourceCoordinates!==.0014597851550206542||a.sourceGroups.length!==5)
    throw Error('44 族整件定向证据不一致');
  for(const id of a.strictlyCompleteSourceGroups){
    const proof=a.instances.find(r=>r.sourceGroup===id);
    if(!proof||groups.has(id)||proof.reverseRemainingRecords!==0||proof.forwardRejectedDomains!==0)
      throw Error('44 族整件定向证据缺失 '+id);
    groups.set(id,44);
  }
  if(a.sourceGroups.some(id=>groups.get(id)!==44))throw Error('44 族回口来源身份不一致');
  const rows=new Map();
  for(const proof of b){
    const {sourceGroup,body,sourceComplete,remainingFacetOrdinals,fullyCoveredFacets,nondegenerateFacets}=proof;
    if(!sourceComplete||remainingFacetOrdinals.length||fullyCoveredFacets!==nondegenerateFacets||
       ![574,740].includes(body)||!(proof.maximumReverseAreaPerPerimeter<.00145978516))
      throw Error('78 族定向闭合证据不一致 '+sourceGroup);
    const evidence=rows.get(sourceGroup)??new Set();
    evidence.add(body);
    rows.set(sourceGroup,evidence);
  }
  if(b.length!==8||rows.size!==4||Array.from(rows.values()).some(s=>s.size!==2))
    throw Error('78 族双层交叠范围缺失');
  for(const id of rows.keys())groups.set(id,78);
  return {groups,wing44PocketGroups:a.sourceGroups};
}

