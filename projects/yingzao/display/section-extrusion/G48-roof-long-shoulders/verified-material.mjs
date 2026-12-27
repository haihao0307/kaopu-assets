const identity=[1,0,0,0,1,0,0,0,1];

export function verifiedRoofLongIds(proof) {
  if(proof.schema!=='kaopu.001-long-roof-reverse-proof/1'||proof.groups.length!==12)
    throw Error('双端檐承来源反查范围不一致');
  const verified=new Map();
  for(const {sourceGroup,sourcePrototype,orientedSourceFaces,unsupportedFaces,largestUnsupportedWidth} of proof.groups){
    if(!Number.isInteger(sourceGroup)||verified.has(sourceGroup)||![257,291].includes(sourcePrototype)
      ||!Number.isInteger(orientedSourceFaces)||orientedSourceFaces<=0||unsupportedFaces!==0
      ||!(largestUnsupportedWidth>=0&&largestUnsupportedWidth<.00145978516))throw Error('双端檐承来源反查不一致 '+sourceGroup);
    verified.set(sourceGroup,sourcePrototype);
  }
  return verified;
}

export function bindRoofLongWood(batches,seed){
  const stock=batches.filter(b=>b.kind==='roofLongOuter');
  const newBatches=batches.filter(b=>b.kind==='roofLongShoulders');
  const poses=new Map(stock.flatMap(b=>b.parentSourceGroups.map((id,i)=>[id,b.placements[i]])));
  if(poses.size!==12||newBatches.flatMap(b=>b.parentSourceGroups).length!==12)
    throw Error('双端檐承木纹参考架没有对齐');
  for(const b of [...stock,...newBatches]){
    const ids=b.parentSourceGroups.map((id,i)=>{
      const source=poses.get(id);
      if(!source||!source.every((v,k)=>v===b.placements[i][k]))throw Error('双端檐承木纹在同件中断开 '+id);
      return id;
    });
    Object.assign(b,{hallMember:true,woodAxes:identity,woodBaseScale:15,hallTone:.96,
      materialInstanceIds:ids.map(id=>'source001/'+id+'/roof-long-timber'),
      woodSeeds:Uint32Array.from(ids,id=>seed('source-001/'+id+'/roof-long-timber'))});
  }
}
