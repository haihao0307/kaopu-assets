const identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];

export function readDiagonalRoofBatch(doc, affineAxialBatches){
  if(doc.schema!=='kaopu.001-roof-affine-octagon/1'||doc.wholeNumericGroups!==true) {
    throw Error('Unexpected diagonal roof source data');
  }
  const parameterGroups=doc.groups.map(group=>({
    id:`diagonal-roof/${group.family}`,
    parameters:{...group.parameters,angularCount:8,phase:0,caps:{bottom:true,top:true},
      profileMode:'source-chord-contract'},
  }));
  const groups=doc.groups.map((group,i)=>({
    prototype:group.family,parameterGroup:parameterGroups[i].id,motherToSourcePrototype:identity,
    instances:group.instances,
  }));
  const [batch]=affineAxialBatches({
    schema:'kaopu.affine-axial-source-study/1',status:'independently source face and reverse-area checked',
    parameterGroups,groups,
  },{instances:32,parameterGroups:4});
  Object.assign(batch,{key:'source001/diagonal-roof-F02',kind:'diagonalRoof',label:'屋角斜向八面长构件'});
  batch.uiEntries.forEach((entry,i)=>{entry.label=`来源同形族 ${doc.groups[i].family}`;});
  batch.instanceRecords=batch.instanceRecords.map(record=>({...record,sourceComplete:true}));
  return batch;
}

export async function diagonalRoofBatch(affineAxialBatches){
  const response=await fetch(new URL('./diagonal-roof.native.json',import.meta.url));
  if(!response.ok) throw Error('Cannot load diagonal roof parameters');
  const build=affineAxialBatches ?? (await import('../../../r82/affine-batches.mjs')).affineAxialBatches;
  return readDiagonalRoofBatch(await response.json(),build);
}
