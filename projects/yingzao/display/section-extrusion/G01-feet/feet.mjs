export function feetDocument(axial, data){
  const profile=axial.profileTemplates.find(x=>x.id===data.profileTemplateRef)?.profile;
  if(!profile||data.schema!=='kaopu.001-separated-base/1'||data.placements.length!==3)
    throw Error('Unrecognized isolated base parameters');
  const id='G01/separated-24-sector-base';
  const parameters={profile,angularCount:24,phase:0,caps:{bottom:true,top:false},profileMode:'source-chord-contract'};
  const identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
  return {schema:'kaopu.axial-source-study/1',status:'independently source face and reverse-area checked',
    parameterGroups:[{id,label:'独立柱脚 · 24 等分轮廓'}],
    groups:[{prototype:380,parameterGroup:id,parameters,motherToSourcePrototype:identity,instances:
      data.placements.map(({sourceGroup,origin:[x,y]})=>({
        sourceGroup,transform:[...identity.slice(0,12),x,y,data.originZ,1],
      }))}]};
}

export async function separateFootBatch(axialBatches, axial){
  const response=await fetch(new URL('./feet.native.json',import.meta.url));
  if(!response.ok)throw Error('Cannot read verified separated bases');
  const [b]=axialBatches(feetDocument(axial,await response.json()),{instances:3,parameterGroups:1});
  return Object.assign(b,{key:'source001/feet-G01',kind:'separateFoot',label:'原位独立柱脚',
    parentSourceGroups:b.sourceGroups,
    instanceRecords:b.sourceGroups.map(id=>({id:'source001/'+id,sourceGroup:id,sourceComplete:true,materialVolume:null,physicalConnections:null}))});
}
