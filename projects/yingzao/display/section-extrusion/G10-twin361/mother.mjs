import {readTwins,twinDocument} from '../G05-twin-beams/mother.mjs';

export async function twin361Batches(){
  const response=await fetch(new URL('./twins361.native.json', import.meta.url));
  if(!response.ok)throw new Error('361 族镜合件读取失败');
  const [basis,definition]=await Promise.all([twinDocument(),response.json()]);
  const batches=readTwins({...basis,definitions:[...basis.definitions.slice(0,3),definition]});
  const selected=batches.filter(b=>b.instanceRecords.every(x=>x.sourcePrototype===361));
  if(selected.length!==2)throw new Error('361 族镜合件身份不一致');
  return selected;
}
