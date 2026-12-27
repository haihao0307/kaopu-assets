import {readSections} from '../G04-roof-spans/mother.mjs';

export async function detachedLowerSpanBatch(){
  const response=await fetch(new URL('./detached-span.native.json',import.meta.url));
  if(!response.ok)throw new Error('74 族横向长段读取失败');
  const [batch]=readSections(await response.json());
  batch.kind='detachedLowerSpan';
  batch.label='下檐横架的独立长段';
  for(const row of batch.instanceRecords) row.sourceComplete=false;
  return batch;
}
