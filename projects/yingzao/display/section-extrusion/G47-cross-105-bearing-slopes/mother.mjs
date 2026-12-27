import {packSectionDomains} from '../G13-ring-spans/mother.mjs';

export function longitudinalBearingFaces({pitch,profiles,bands}) {
  if(!Number.isFinite(pitch)||!(pitch>0&&pitch<1))throw Error('纵材斜承坡率无效');
  return bands.map(([profile,a,b,c,d,sign])=>{
    const frame=profiles[profile];
    if(!frame||frame.length!==2||![...frame,a,b,c,d].every(Number.isFinite)||
       !(a<b&&c<d)||![-1,1].includes(sign))throw Error('纵材斜承参数无效');
    const z=x=>frame[1]+pitch*(x-frame[0]);
    const quad=[[a,c,z(a)],[b,c,z(b)],[b,d,z(b)],[a,d,z(a)]];
    return sign>0?quad:quad.reverse();
  });
}

export async function crossingSlopeBatches() {
  const read=async path=>{
    const response=await fetch(new URL(path,import.meta.url));
    if(!response.ok)throw Error('纵材斜承参数或原位读取失败');
    return response.json();
  };
  const [doc,seats]=await Promise.all([read('./slopes.native.json'),read('../G26-cross-105-beds/beds.native.json')]);
  if(doc.schema!=='kaopu.001-cross-bearing-slopes/1'||doc.sourceComplete!==false||
      !doc.bands.length||doc.instances.length!==52||seats.schema!=='kaopu.001-common-cross-beds/1'||seats.instances.length!==52)
    throw Error('纵材斜承原生范围不一致');
  const faces=longitudinalBearingFaces(doc);
  const mother=packSectionDomains(faces,faces.flat()),{rows,bounds}=mother,quads=faces.length;
  const carrierRows=new Float32Array(4096),selectors=new Float32Array(doc.instances.length*2);
  carrierRows.set(rows.flat());
  const id='source001/common-cross-bearing-slopes',seen=new Set(),poses=new Map(seats.instances.map(item=>[item.sourceGroup,item]));
  const placements=[];
  const records=doc.instances.map(({sourceGroup,sourcePrototype,sourceResidual,priorOverlap},i)=>{
    const frame=poses.get(sourceGroup);
    if(seen.has(sourceGroup)||![105,233].includes(sourcePrototype)||frame?.sourcePrototype!==sourcePrototype
       ||frame.pose.length!==16||!frame.pose.every(Number.isFinite)
       ||!(sourceResidual>=0&&sourceResidual<.00145978516)
       ||priorOverlap.length!==2||priorOverlap.some(v=>!(v>=0&&v<.0001))) {
      throw Error('纵材斜承原位或定向证据不一致');
    }
    seen.add(sourceGroup);
    placements.push(frame.pose);
    selectors.set([0,quads],i*2);
    return {id:`source001/${sourceGroup}/common-cross-bearing-slopes`,sourceGroup,sourcePrototype,
      sourceComplete:false,physicalConnections:null,materialVolume:null};
  });
  return {key:id,kind:'commonCrossingSlopes',label:'中央纵向斜承面 · 局部',carrier:true,
    definitions:[{id,offset:0,rows,mother,quads,bounds,regions:null}],
    placements,sourceGroups:records.map(r=>r.id),parentSourceGroups:records.map(r=>r.sourceGroup),
    instanceBounds:records.map(()=>bounds),surfaceQuads:records.map(()=>quads),instanceRecords:records,
    uiEntries:[{first:0,key:id,label:'来源同形族 105、233',instances:52}],carrierRows,selectors,
    usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
}
