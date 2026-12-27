export function verifiedDoubleWingIds(proof){
  if(proof.schema!=='kaopu.001-double-wing-reverse-proof/1'||proof.groups.length!==48)
    throw Error('双横翼来源反查范围不一致');
  const completed=new Map();
  const counts=new Map([[223,0],[231,0]]);
  for(const row of proof.groups){
    const {sourceGroup,sourcePrototype,orientedSourceFaces,unsupportedFaces,largestUnsupportedWidth}=row;
    if(!Number.isInteger(sourceGroup)||completed.has(sourceGroup)||!counts.has(sourcePrototype)
      ||!Number.isInteger(orientedSourceFaces)||orientedSourceFaces<=0||unsupportedFaces!==0
      ||!(largestUnsupportedWidth>=0&&largestUnsupportedWidth<.00145978516))
      throw Error('双横翼定向来源未闭合 '+sourceGroup);
    completed.set(sourceGroup,sourcePrototype);
    counts.set(sourcePrototype,counts.get(sourcePrototype)+1);
  }
  if([...counts.values()].some(n=>n!==24))throw Error('双横翼原位数量不一致');
  return completed;
}
