import {axialBatches} from '../../../r68/axial-batches.mjs';

const identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
export function readTurned(doc){
  if(doc.schema!=='kaopu.001-turned-profile/1'||doc.angularCount!==24||doc.definitions.length!==2) {
    throw new Error('Invalid turned profile');
  }
  const groups=doc.definitions.map(({sourcePrototype,scale,phase,caps,instances})=>({
    prototype:sourcePrototype,parameterGroup:'turned/'+sourcePrototype,
    parameters:{profile:doc.profile.map(pair=>pair.map(x=>x*scale)),angularCount:24,phase,caps,
      profileMode:'source-chord-contract'},
    motherToSourcePrototype:identity,instances,
  }));
  const [b]=axialBatches({schema:'kaopu.axial-source-study/1',
    status:'independently source face and reverse-area checked',
    parameterGroups:groups.map(({parameterGroup})=>({id:parameterGroup,label:'24 等分轴向轮廓'})),groups,
  },{instances:8,parameterGroups:2});
  return Object.assign(b,{key:'source001/turned-axial',kind:'turnedAxial',label:'轴向收腰构件',
    parentSourceGroups:b.sourceGroups,instanceRecords:b.sourceGroups.map(sourceGroup=>({
      id:'source001/'+sourceGroup,sourceGroup,sourceComplete:true,physicalConnections:null,materialVolume:null,
    }))});
}

export async function turnedBatch(){
  const response=await fetch(new URL('./turned.native.json',import.meta.url));
  if(!response.ok) throw new Error('轴向收腰构件参数读取失败');
  return readTurned(await response.json());
}
