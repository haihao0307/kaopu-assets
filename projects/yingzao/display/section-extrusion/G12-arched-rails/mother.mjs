import {readSections} from '../G04-roof-spans/mother.mjs';

export async function archedRailBatches() {
  const response=await fetch(new URL('./arched-rails.native.json',import.meta.url));
  if(!response.ok) throw new Error('圆冠长条原生参数读取失败');
  const document=await response.json();
  const definitions=document.definitions.map(({arcEvidence, ...definition})=>{
    const {center:[x,z],radius,angles,clippedEndAndUnderside}=arcEvidence;
    if(!(radius>0)||angles.length!==11||clippedEndAndUnderside.length!==3) {
      throw new Error('圆冠与截断下缘参数不一致');
    }
    const crown=angles.map(angle=>[x+radius*Math.cos(angle),z+radius*Math.sin(angle)]);
    return {...definition,outline:[...crown,...clippedEndAndUnderside]};
  });
  return readSections({...document,definitions}).map(batch=>({...batch,kind:'archedRail',label:'圆冠截断长条'}));
}
