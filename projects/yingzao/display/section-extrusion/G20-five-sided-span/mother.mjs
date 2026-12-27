import {readSpineBatches} from '../G19-five-sided-main/mother.mjs';

export async function twinSpineSpanBatches(){
  const response=await fetch(new URL('./spans.native.json',import.meta.url));
  if(!response.ok)throw Error('五边檐缘双转角原生读取失败');
  return readSpineBatches(await response.json());
}
