import {longitudinalBearingFaces} from '../G47-cross-105-bearing-slopes/mother.mjs';
import {packSectionDomains} from '../G13-ring-spans/mother.mjs';

export function lowerLongitudinalCandidates({rise,inner,outer,cheeks,approach,flanges,beds}){
  if(![...inner,...outer,...cheeks.flat(),...approach.flat(),...flanges.flat(),...beds.flat()].every(Number.isFinite)
      ||!(outer[0]<inner[0]&&inner[0]<inner[1]&&inner[1]<outer[1]))throw Error('中央下部截面参数无效');
  const faces=longitudinalBearingFaces(rise);
  function band([a,b,z,w,h,k],width){
    for(const [i,y] of width.entries()){
      const q=[[a,y,z],[b,y,w],[b,y,k],[a,y,h]];
      faces.push(i===0?q:q.reverse());
    }
  }
  for(const row of cheeks)band(row,inner);

  const zAt=x=>(x-.715748)*.3640549;
  for(let i=1;i<approach.length;i++){
    const [x,h]=approach[i-1], [y,k]=approach[i];
    band([x,y,zAt(x),zAt(y),h,k],outer);
  }
  for(const [x,z,top,sign] of flanges)for(const [a,b] of [[outer[0],inner[0]],[inner[1],outer[1]]]){
    const q=[[x,a,z],[x,b,z],[x,b,top],[x,a,top]];
    faces.push(sign>0?q:q.reverse());
  }
  for(const [x0,x1,y0,y1,z,sign] of beds){
    const q=[[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]];
    faces.push(sign>0?q:q.reverse());
  }
  return faces;
}
export async function crossingLowerLongitudinalBatches(){
  const read=async path=>{
    const response=await fetch(new URL(path,import.meta.url));
    if(!response.ok)throw Error('中央下部纵材端部或原位读取失败');
    return response.json();
  };
  const [doc,seats]=await Promise.all([read('./middle-slopes.native.json'),read('../G26-cross-105-beds/beds.native.json')]);
  if(doc.schema!=='kaopu.001-cross-longitudinal-slopes/1'||doc.sourceComplete!==false||
      !doc.selected.length||doc.instances.length!==52||seats.schema!=='kaopu.001-common-cross-beds/1'||seats.instances.length!==52)
    throw Error('中央下部纵材原生范围不一致');
  const all=lowerLongitudinalCandidates(doc.section);
  const faces=doc.selected.map(([i,turn])=>{
    if(!all[i]||![0,1,2,3].includes(turn))throw Error('纵材端部图域索引无效');
    return all[i].slice(turn).concat(all[i].slice(0,turn));
  });
  const mother=packSectionDomains(faces,faces.flat()),{rows,bounds}=mother,quads=faces.length;
  const carrierRows=new Float32Array(4096),selectors=new Float32Array(doc.instances.length*2);
  carrierRows.set(rows.flat());
  const id='source001/common-cross-longitudinal-slopes',seen=new Set(),poses=new Map(seats.instances.map(item=>[item.sourceGroup,item]));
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
    return {id:`source001/${sourceGroup}/common-cross-longitudinal-slopes`,sourceGroup,sourcePrototype,
      sourceComplete:false,physicalConnections:null,materialVolume:null};
  });
  return {key:id,kind:'commonCrossingLongitudinalSlopes',label:'中央下部纵材斜轴与槽壁 · 局部',carrier:true,
    definitions:[{id,offset:0,rows,mother,quads,bounds,regions:null}],
    placements,sourceGroups:records.map(r=>r.id),parentSourceGroups:records.map(r=>r.sourceGroup),
    instanceBounds:records.map(()=>bounds),surfaceQuads:records.map(()=>quads),instanceRecords:records,
    uiEntries:[{first:0,key:id,label:'来源同形族 105、233',instances:52}],carrierRows,selectors,
    usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
}
