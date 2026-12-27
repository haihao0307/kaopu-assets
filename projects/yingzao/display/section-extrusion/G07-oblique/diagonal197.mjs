import {readSections} from '../G04-roof-spans/mother.mjs';

export function readDiagonal197Batches(doc) {
  if(doc.definitions.length!==3||doc.definitions.some((d,i)=>d.sourcePrototype!==197||d.segment!==i||d.instances.length!==4)) {
    throw new Error('Unexpected three-part diagonal source roster');
  }
  const parents=doc.definitions[0].instances.map(row=>row.sourceGroup).join(',');
  if(doc.definitions.some(d=>d.instances.map(row=>row.sourceGroup).join(',')!==parents)){
    throw new Error('Diagonal parts require identical source parent identities');
  }
  return readSections(doc).map(b=>({...b,kind:'diagonal197',label:'197 族三段斜向挤压'}));
}
export async function diagonal197Batches() {
  const r=await fetch(new URL('./family197.native.json',import.meta.url));
  if(!r.ok)throw new Error('197 族三段斜向原生参数读取失败');
  return readDiagonal197Batches(await r.json());
}
