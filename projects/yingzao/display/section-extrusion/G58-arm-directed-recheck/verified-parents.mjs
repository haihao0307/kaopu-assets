export function verifiedRecheckedArmIds(proof) {
  if(proof.schema!=='kaopu.001-arm-native-directional-recheck/1'||proof.groups.length!==16)
    throw Error('长臂原生双向核验范围不一致');
  const complete=new Map();
  for(const row of proof.groups){
    const {sourceGroup,sourcePrototype,sourceOrientedFaces,sourceRemainingFaces,maximumSourceResidual,
      generatedOrientedFaces,unsupportedGeneratedFaces,maximumGeneratedResidual}=row;
    if(!Number.isInteger(sourceGroup)||complete.has(sourceGroup)
      ||({152:263,160:225})[sourcePrototype]!==sourceOrientedFaces
      ||({152:316,160:246})[sourcePrototype]!==generatedOrientedFaces
      ||sourceRemainingFaces!==0||unsupportedGeneratedFaces!==0
      ||![maximumSourceResidual,maximumGeneratedResidual].every(r=>r>=0&&r<.00145978516))
      throw Error('长臂原生双向核验结果不一致 '+sourceGroup);
    complete.set(sourceGroup,sourcePrototype);
  }
  return complete;
}
