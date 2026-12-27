import {packSectionDomains} from '../G13-ring-spans/mother.mjs';

export function interlayerEndInsert({interval,section}){
  const [lo,hi]=interval;
  if(![lo,hi,...section.flat()].every(Number.isFinite)||!(lo<hi)||section.length!==4||
     section.some(([x,z],i)=>i>0&&(x<=section[i-1][0]||z<=section[i-1][1])))
    throw Error('纵材夹层插片截面无效');
  return section.slice(0,-1).map(([a,z],i)=>{
    const [b,h]=section[i+1];
    return [[a,lo,z],[b,lo,h],[b,hi,h],[a,hi,z]];
  });
}

export async function crossingInsertBatches(){
  const read=async path=>{
    const response=await fetch(new URL(path,import.meta.url));
    if(!response.ok)throw Error('夹层插片参数或原位读取失败');
    return response.json();
  };
  const [doc,seats]=await Promise.all([read('./insert.native.json'),read('../G26-cross-105-beds/beds.native.json')]);
  if(doc.schema!=='kaopu.001-cross-interlayer-insert/1'||doc.sourceComplete!==false||
      doc.instances.length!==52||seats.schema!=='kaopu.001-common-cross-beds/1'||seats.instances.length!==52)
    throw Error('夹层插片原生范围不一致');
  const faces=interlayerEndInsert(doc);
  const mother=packSectionDomains(faces,faces.flat()),{rows,bounds}=mother,quads=faces.length;
  const carrierRows=new Float32Array(4096),selectors=new Float32Array(doc.instances.length*2);
  carrierRows.set(rows.flat());
  const id='source001/common-cross-interlayer-insert',seen=new Set(),poses=new Map(seats.instances.map(item=>[item.sourceGroup,item]));
  const placements=[];
  const records=doc.instances.map(({sourceGroup,sourcePrototype,sourceResidual,priorOverlap},i)=>{
    const frame=poses.get(sourceGroup);
    if(seen.has(sourceGroup)||![105,233].includes(sourcePrototype)||frame?.sourcePrototype!==sourcePrototype
       ||frame.pose.length!==16||!frame.pose.every(Number.isFinite)
       ||!(sourceResidual>=0&&sourceResidual<.00145978516)
       ||priorOverlap.length!==2||priorOverlap.some(v=>!(v>=0&&v<.0001))) {
      throw Error('夹层插片原位或定向证据不一致');
    }
    seen.add(sourceGroup);
    placements.push(frame.pose);
    selectors.set([0,quads],i*2);
    return {id:`source001/${sourceGroup}/common-cross-interlayer-insert`,sourceGroup,sourcePrototype,
      sourceComplete:false,physicalConnections:null,materialVolume:null};
  });
  return {key:id,kind:'commonCrossingInterlayerInsert',label:'纵材夹层插片 · 开放边界',carrier:true,
    definitions:[{id,offset:0,rows,mother,quads,bounds,regions:null}],
    placements,sourceGroups:records.map(r=>r.id),parentSourceGroups:records.map(r=>r.sourceGroup),
    instanceBounds:records.map(()=>bounds),surfaceQuads:records.map(()=>quads),instanceRecords:records,
    uiEntries:[{first:0,key:id,label:'来源同形族 105、233',instances:52}],carrierRows,selectors,
    usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
}
