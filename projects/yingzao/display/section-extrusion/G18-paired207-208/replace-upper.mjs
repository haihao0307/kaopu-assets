export function remainingUpperRuns(previous,replacements) {
  const completed=new Set(replacements.flatMap(batch=>batch.parentSourceGroups));
  if(![24,30,42].includes(completed.size))throw Error('上檐改用完整形体的范围不一致');
  const keep=previous.parentSourceGroups.map((id,i)=>completed.has(id)?-1:i).filter(i=>i>=0);
  if(keep.length!==(completed.size===42?0:72-2*completed.size)||previous.placements.length!==72)throw Error('旧上檐横条与替换组对接错误');
  const cut=(list)=>keep.map(i=>list[i]);
  const roles=previous.uiEntries.filter(row=>keep.includes(row.first));
  let first=0;
  const uiEntries=roles.map(row=>{
    const item={...row,first};
    first+=row.instances;
    return item;
  });
  if(first!==keep.length)throw Error('只允许按既有上檐形体分组整组替换');
  const selectors=Float32Array.from(keep.flatMap(i=>[previous.selectors[2*i],previous.selectors[2*i+1]]));
  return {...previous,uiEntries,selectors,
    placements:cut(previous.placements),sourceGroups:cut(previous.sourceGroups),
    parentSourceGroups:cut(previous.parentSourceGroups),instanceBounds:cut(previous.instanceBounds),
    surfaceQuads:cut(previous.surfaceQuads),instanceRecords:cut(previous.instanceRecords)};
}
