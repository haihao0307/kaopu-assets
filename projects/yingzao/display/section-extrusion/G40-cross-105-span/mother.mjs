import {packSectionDomains} from '../G13-ring-spans/mother.mjs';

export function centralSpanWalls(width, bands) {
  const [a,b]=width;
  if(![a,b].every(Number.isFinite)||!(a<b))throw Error('中央主跨宽度无效');
  return bands.flatMap(([x0,x1,z0,z1,h,w=h])=>{
    if(![x0,x1,z0,z1,h,w].every(Number.isFinite)||!(x0<x1&&z0<h&&z1<w))
      throw Error('中央主跨截面无效');
    const side=y=>[[x0,y,z0],[x1,y,z1],[x1,y,w],[x0,y,h]];
    return [side(a),side(b).reverse()];
  });
}

export async function crossingSpanBatches() {
  const read=async path=>{
    const response=await fetch(new URL(path,import.meta.url));
    if(!response.ok)throw Error('中央主跨参数或姿态无法读取');
    return response.json();
  };
  const [doc,seats]=await Promise.all([read('./span.native.json'),read('../G26-cross-105-beds/beds.native.json')]);
  if(doc.schema!=='kaopu.001-cross-central-span/1'||doc.sourceComplete!==false||
       !doc.bands.length||doc.instances.length!==52||seats.schema!=='kaopu.001-common-cross-beds/1'||seats.instances.length!==52)
    throw Error('中央主跨原生范围不一致');
  const faces=centralSpanWalls(doc.width,doc.bands);
  const mother=packSectionDomains(faces,faces.flat()),{rows,bounds}=mother,quads=faces.length;
  const carrierRows=new Float32Array(4096),selectors=new Float32Array(doc.instances.length*2);
  carrierRows.set(rows.flat());
  const id='source001/common-cross-central-span',seen=new Set(),poses=new Map(seats.instances.map(item=>[item.sourceGroup,item]));
  const placements=[];
  const records=doc.instances.map(({sourceGroup,sourcePrototype,sourceResidual,priorOverlap},i)=>{
    const frame=poses.get(sourceGroup);
    if(seen.has(sourceGroup)||![105,233].includes(sourcePrototype)||frame?.sourcePrototype!==sourcePrototype
       ||frame.pose.length!==16||!frame.pose.every(Number.isFinite)
       ||!(sourceResidual>=0&&sourceResidual<.00145978516)
       ||priorOverlap.length!==2||priorOverlap.some(v=>!(v>=0&&v<.0001))) {
      throw Error('中央主跨原位或定向证据不一致');
    }
    seen.add(sourceGroup);
    placements.push(frame.pose);
    selectors.set([0,quads],i*2);
    return {id:`source001/${sourceGroup}/common-cross-central-span`,sourceGroup,sourcePrototype,
      sourceComplete:false,physicalConnections:null,materialVolume:null};
  });
  return {key:id,kind:'commonCrossingSpan',label:'中央主跨连续侧壁 · 局部',carrier:true,
    definitions:[{id,offset:0,rows,mother,quads,bounds,regions:null}],
    placements,sourceGroups:records.map(r=>r.id),parentSourceGroups:records.map(r=>r.sourceGroup),
    instanceBounds:records.map(()=>bounds),surfaceQuads:records.map(()=>quads),instanceRecords:records,
    uiEntries:[{first:0,key:id,label:'来源同形族 105、233',instances:52}],carrierRows,selectors,
    usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
}
