import {packSectionDomains} from '../G13-ring-spans/mother.mjs';

export function returnCheeks({width,cheeks,seats,flanges}){
  const [lo,hi]=width;
  if(![lo,hi,...cheeks.flat(),...seats.flat(),...flanges.flat()].every(Number.isFinite)||!(lo<hi))
    throw Error('纵材回脚侧界参数无效');
  const faces=[];
  for(const [x0,x1,z0,z1,bottom] of cheeks){
    for(const [y,sign] of [[lo,-1],[hi,1]]){
      const q=[[x0,y,bottom],[x1,y,bottom],[x1,y,z1],[x0,y,z0]];
      faces.push(sign<0?q:q.reverse());
    }
  }
  for(const [a,b,c,d,z,sign] of seats){
    const q=[[a,c,z],[b,c,z],[b,d,z],[a,d,z]];
    faces.push(sign>0?q:q.reverse());
  }
  for(const [x,a,b,z,h,sign] of flanges){
    const q=[[x,a,z],[x,b,z],[x,b,h],[x,a,h]];
    faces.push(sign>0?q:q.reverse());
  }
  return faces;
}
export async function crossingReturnCheekBatches(){
  const read=async path=>{
    const response=await fetch(new URL(path,import.meta.url));
    if(!response.ok)throw Error('中央下部纵材端部或原位读取失败');
    return response.json();
  };
  const [doc,seats]=await Promise.all([read('./return-cheeks.native.json'),read('../G26-cross-105-beds/beds.native.json')]);
  if(doc.schema!=='kaopu.001-cross-return-cheeks/1'||doc.sourceComplete!==false||
      !doc.selected.length||doc.instances.length!==52||seats.schema!=='kaopu.001-common-cross-beds/1'||seats.instances.length!==52)
    throw Error('中央下部纵材原生范围不一致');
  const all=returnCheeks(doc.section);
  const faces=doc.selected.map(([i,turn])=>{
    if(!all[i]||![0,1,2,3].includes(turn))throw Error('纵材端部图域索引无效');
    return all[i].slice(turn).concat(all[i].slice(0,turn));
  });
  const mother=packSectionDomains(faces,faces.flat()),{rows,bounds}=mother,quads=faces.length;
  const carrierRows=new Float32Array(4096),selectors=new Float32Array(doc.instances.length*2);
  carrierRows.set(rows.flat());
  const id='source001/common-cross-return-cheeks',seen=new Set(),poses=new Map(seats.instances.map(item=>[item.sourceGroup,item]));
  const placements=[];
  const records=doc.instances.map(({sourceGroup,sourcePrototype,sourceResidual,priorOverlap},i)=>{
    const frame=poses.get(sourceGroup);
    if(seen.has(sourceGroup)||![105,233].includes(sourcePrototype)||frame?.sourcePrototype!==sourcePrototype
       ||frame.pose.length!==16||!frame.pose.every(Number.isFinite)
       ||!(sourceResidual>=0&&sourceResidual<.00145978516)
       ||priorOverlap.length!==2||priorOverlap.some(v=>!(v>=0&&v<.0001))) {
      throw Error('中央下部纵材原位或定向证据不一致');
    }
    seen.add(sourceGroup);
    placements.push(frame.pose);
    selectors.set([0,quads],i*2);
    return {id:`source001/${sourceGroup}/common-cross-return-cheeks`,sourceGroup,sourcePrototype,
      sourceComplete:false,physicalConnections:null,materialVolume:null};
  });
  return {key:id,kind:'commonCrossingReturnCheeks',label:'中央下部回脚侧界 · 局部',carrier:true,
    definitions:[{id,offset:0,rows,mother,quads,bounds,regions:null}],
    placements,sourceGroups:records.map(r=>r.id),parentSourceGroups:records.map(r=>r.sourceGroup),
    instanceBounds:records.map(()=>bounds),surfaceQuads:records.map(()=>quads),instanceRecords:records,
    uiEntries:[{first:0,key:id,label:'来源同形族 105、233',instances:52}],carrierRows,selectors,
    usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
}
