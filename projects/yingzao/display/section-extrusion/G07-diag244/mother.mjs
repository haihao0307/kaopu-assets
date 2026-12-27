import {readSections} from '../G04-roof-spans/mother.mjs';

export function readDiagonal244Batches(doc) {
  if(doc.definitions.length!==3||doc.definitions.some((d,i)=>d.sourcePrototype!==244||d.segment!==i||d.instances.length!==4)) {
    throw new Error('Unexpected family 244 diagonal component roster');
  }
  const parents=doc.definitions[0].instances.map(row=>row.sourceGroup).join(',');
  if(doc.definitions.some(d=>d.instances.map(row=>row.sourceGroup).join(',')!==parents)){
    throw new Error('Family 244 disjoint pieces must share parent identities');
  }
  return readSections(doc).map(b=>({...b,kind:'diagonal244',label:'244 族三段斜向挤压'}));
}
export async function diagonal244Batches() {
  const r=await fetch(new URL('./family244.native.json',import.meta.url));
  if(!r.ok)throw new Error('244 族三段斜向原生参数读取失败');
  return readDiagonal244Batches(await r.json());
}
