import {readHipSpans} from '../G15-hip-spans/mother.mjs';

export async function hipPairBatches(){
  const response=await fetch(new URL('./pair.native.json',import.meta.url));
  if(!response.ok)throw Error('檐角斜材双跨姿态读取失败');
  return readHipSpans(await response.json());
}
