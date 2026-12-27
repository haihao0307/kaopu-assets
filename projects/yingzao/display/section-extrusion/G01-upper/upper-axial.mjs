export async function upperAxialBatch(axialBatches) {
  const response = await fetch(new URL('./upper-axial.native.json', import.meta.url));
  if (!response.ok) throw Error('Cannot load the verified upper axial positions');
  const source = await response.json();
  if (source.schema !== 'kaopu.001-upper-axial/1' || !source.sourceComplete
      || source.radii.length !== 5 || source.crownOffsets.length !== 4) {
    throw Error('Upper axial data does not match the verified shared crown');
  }
  const groups = source.groups.map(group => ({
    ...group,
    parameters:{
      profile:source.radii.map((radius,i) => [
        radius, i ? group.shaftHeight+source.crownOffsets[i-1] : 0,
      ]),
      angularCount:8, phase:0, profileMode:'source-chord-contract',
      caps:{bottom:true,top:true},
    },
  }));
  const doc = {
    schema:'kaopu.axial-source-study/1',
    status:'independently source face and reverse-area checked',
    groups,
    parameterGroups:groups.map(group => ({
      id:group.parameterGroup,label:'上部轴向柱形 · '+group.prototype,
    })),
  };
  const assemble = axialBatches ?? (await import('../../../r68/axial-batches.mjs')).axialBatches;
  const [batch] = assemble(doc,{instances:30,parameterGroups:3});
  return Object.assign(batch,{
    kind:'upperAxial', key:'source001/upper-axial-G01', label:'上部轴向柱形',
    parentSourceGroups:batch.sourceGroups,
    instanceRecords:batch.sourceGroups.map(sourceGroup => ({
      id:'source001/'+sourceGroup, sourceGroup, sourceComplete:true,
      physicalRole:null, physicalConnections:null,
    })),
  });
}
