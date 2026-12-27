import {readRingSpans} from '../G13-ring-spans/mother.mjs';

export async function crownedSpanBatches(){
  const response=await fetch(new URL('./spans.native.json',import.meta.url));
  if(!response.ok)throw Error('圆截面檐架连跨原生读取失败');
  return readRingSpans(await response.json());
}
