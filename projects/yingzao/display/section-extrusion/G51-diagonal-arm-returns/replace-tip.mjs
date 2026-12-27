const removed=[8,15,20,22,26,33];

// Replace the six earlier partial strips with the complete flared returns.
export function replace22TipPatches(stock) {
  const batch=stock.find(b=>b.key==='source001/diagonal-lobe/22');
  if(!batch||batch.definitions.length!==1||batch.placements.length!==4)
    throw Error('斜臂旧回口原位范围不一致');
  const def=batch.definitions[0],old=def.mother.domains();
  if(old.length!==def.quads||def.rows.length!==1+3*old.length||removed.some(i=>!old[i]))
    throw Error('斜臂旧回口边界索引不一致');
  const keep=old.flatMap((d,i)=>removed.includes(i)?[]:[i]);
  const domains=keep.map(i=>old[i]);
  const rows=[def.rows[0],...keep.flatMap(i=>def.rows.slice(1+3*i,4+3*i))];
  const quads=domains.length;
  batch.carrierRows.fill(0);
  batch.carrierRows.set(rows.flat());
  batch.definitions=[{...def,rows,quads,mother:{...def.mother,rows,domains:()=>domains}}];
  for(let i=0;i<batch.placements.length;i++){
    batch.selectors[2*i+1]=quads;
    batch.surfaceQuads[i]=quads;
  }
  batch.usedDefinitionRows=rows.length;
  batch.definitionVariableBytes=16*rows.length;
  batch.vertexCapacity=6*quads;
}

export function verifiedDiagonal22Parents(proof) {
  if(proof.schema!=='kaopu.001-diagonal-22-reverse-proof/1'||proof.groups.length!==4)
    throw Error('斜臂端部来源反查范围不一致');
  const ids=new Set();
  const complete=new Map();
  for(const {sourceGroup,sourcePrototype,orientedFaces,unsupportedFaces,maximumUnsupportedWidth} of proof.groups) {
    if(!Number.isInteger(sourceGroup)||ids.has(sourceGroup)||sourcePrototype!==22
      ||!Number.isInteger(orientedFaces)||orientedFaces<=0||!Number.isInteger(unsupportedFaces)||unsupportedFaces<0
      ||unsupportedFaces>=orientedFaces||!Number.isFinite(maximumUnsupportedWidth)||maximumUnsupportedWidth<0
      ||(unsupportedFaces===0)!==(maximumUnsupportedWidth<.00145978516))
      throw Error('斜臂端部来源反查结果不一致 '+sourceGroup);
    ids.add(sourceGroup);
    if(unsupportedFaces===0)complete.set(sourceGroup,sourcePrototype);
  }
  return complete;
}
