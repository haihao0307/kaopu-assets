const kinds=['returnPocketArm','armEndReturns','armCrownReturns'];
const longitudinalY=[1,0,0,0,1,0,0,0,1];

export function verifiedArmParentIds(proof) {
  if(proof.schema!=='kaopu.001-arm-crown-reverse-proof/1'||proof.groups.length!==16)
    throw Error('长臂反向证据范围不一致');
  const ids=new Set(), complete=new Map();
  for(const row of proof.groups) {
    const {sourceGroup,sourcePrototype,orientedSourceFaces,unsupportedFaces,maximumUnsupportedWidth}=row;
    if(!Number.isInteger(sourceGroup)||ids.has(sourceGroup)||![152,160].includes(sourcePrototype)
      ||!Number.isInteger(orientedSourceFaces)||orientedSourceFaces<=0
      ||!Number.isInteger(unsupportedFaces)||unsupportedFaces<0||unsupportedFaces>=orientedSourceFaces
      ||!Number.isFinite(maximumUnsupportedWidth)||maximumUnsupportedWidth<0
      ||(maximumUnsupportedWidth<.00145978516)!==(unsupportedFaces===0))
      throw Error('长臂反向证据不一致 '+sourceGroup);
    ids.add(sourceGroup);
    if(unsupportedFaces===0)complete.set(sourceGroup,sourcePrototype);
  }
  return complete;
}

export function attachArmWood(batches,seed) {
  const peers=kinds.map(kind=>batches.filter(b=>b.kind===kind));
  const core=new Map(peers[0].flatMap(b=>b.instanceRecords.map(({sourceGroup},i)=>[sourceGroup,b.placements[i]])));
  if(core.size!==16||peers.some(group=>group.flatMap(b=>b.instanceRecords).length!==core.size))
    throw Error('长臂木纹载体没有完整对齐');
  for (const b of peers.flat()) {
    const ids=b.instanceRecords.map(({sourceGroup},i)=>{
      const frame=core.get(sourceGroup);
      if(!frame||!frame.every((value,k)=>value===b.placements[i][k]))
        throw Error('同一长臂的木纹参考架不一致 '+sourceGroup);
      return sourceGroup;
    });
    Object.assign(b,{hallMember:true,woodAxes:longitudinalY,woodBaseScale:15,hallTone:1.05,
      woodSeeds:Uint32Array.from(ids,id=>seed('source-001/'+id+'/role-wood'))});
  }
}
