import {packSectionDomains} from '../G13-ring-spans/mother.mjs';

export function centralCrownRemainders({mouth,outer,top,bottom,tongue,openings,beds}){
  if(![...mouth,...outer,top,bottom,...tongue,...openings.flat(),...beds.flat()].every(Number.isFinite)
      ||!(outer[0]<mouth[0]&&mouth[0]<mouth[1]&&mouth[1]<outer[1]&&bottom<top)
      ||openings.some(([a,b,h,k])=>!(a<b&&h<top&&k<top)))
    throw Error('中央上冠开槽参数无效');
  const faces=[];
  for(const [a,b,h,k] of openings){
    for(const [y,n] of [[mouth[0],-1],[mouth[1],1]]){
      const side=[[a,y,h],[b,y,k],[b,y,top],[a,y,top]];
      faces.push(n<0?side:side.reverse());
    }
    const [lo,hi]=mouth;
    faces.push([[a,lo,top],[b,lo,top],[b,hi,top],[a,hi,top]]);
  }
  const [x0,x1,y0,y1,d]=tongue;
  const [a,b,c,e]=[y0,y1,y0+d,y1-d];
  faces.push(
    [[x0,a,bottom],[x0,a,top],[x0,b,top],[x0,b,bottom]],
    [[x0,a,bottom],[x1,c,bottom],[x1,c,top],[x0,a,top]],
    [[x1,e,bottom],[x0,b,bottom],[x0,b,top],[x1,e,top]],
    [[x0,a,top],[x1,c,top],[x1,e,top],[x0,b,top]],
    [[x0,b,bottom],[x1,e,bottom],[x1,c,bottom],[x0,a,bottom]],
  );
  for(const [lo,hi] of [[outer[0],c],[e,outer[1]]]){
    faces.push([[x1,lo,bottom],[x1,lo,top],[x1,hi,top],[x1,hi,bottom]]);
  }
  for(const [x0,x1,y0,y1,z0,z1] of beds){
    faces.push([[x0,y1,z0],[x1,y1,z1],[x1,y0,z1],[x0,y0,z0]]);
  }
  function coreWall(x,y0,y1,z0,z1,sign){
    const face=[[x,y0,z0],[x,y1,z0],[x,y1,z1],[x,y0,z1]];
    return sign>0?face:face.reverse();
  }
  for(const [i,[a,b,lo,hi]] of openings.entries()){
    for(const [x,h,sign] of [[a,lo,1],[b,hi,-1]]){
      for(const [y0,y1] of [[outer[0],mouth[0]],[mouth[1],outer[1]]]){
        faces.push(coreWall(x,y0,y1,i===0?bottom:h,top,sign));
      }
      if(i===0)faces.push(coreWall(x,mouth[0],mouth[1],bottom,h,sign));
    }
    if(i===1){
      for(const [y0,y1] of [[outer[0],mouth[0]],[mouth[1],outer[1]]])
        faces.push([[a,y0,lo],[b,y0,lo],[b,y1,lo],[a,y1,lo]]);
    }
  }
  return faces;
}

export async function crossingCrownSlotBatches(){
  const read=async path=>{
    const response=await fetch(new URL(path,import.meta.url));
    if(!response.ok)throw Error('中央上冠参数或原位读取失败');
    return response.json();
  };
  const [doc,seats]=await Promise.all([read('./crown-slots.native.json'),read('../G26-cross-105-beds/beds.native.json')]);
  if(doc.schema!=='kaopu.001-cross-crown-slots/1'||doc.sourceComplete!==false||
      !doc.selected.length||doc.instances.length!==52||seats.schema!=='kaopu.001-common-cross-beds/1'||seats.instances.length!==52)
    throw Error('中央上冠原生范围不一致');
  const all=centralCrownRemainders(doc.section), faces=doc.selected.map(i=>all[i]);
  if(faces.includes(undefined)||new Set(doc.selected).size!==faces.length)throw Error('中央上冠槽壁索引无效');
  const mother=packSectionDomains(faces,faces.flat()),{rows,bounds}=mother,quads=faces.length;
  const carrierRows=new Float32Array(4096),selectors=new Float32Array(doc.instances.length*2);
  carrierRows.set(rows.flat());
  const id='source001/common-cross-crown-slots',seen=new Set(),poses=new Map(seats.instances.map(item=>[item.sourceGroup,item]));
  const placements=[];
  const records=doc.instances.map(({sourceGroup,sourcePrototype,sourceResidual,priorOverlap},i)=>{
    const frame=poses.get(sourceGroup);
    if(seen.has(sourceGroup)||![105,233].includes(sourcePrototype)||frame?.sourcePrototype!==sourcePrototype
       ||frame.pose.length!==16||!frame.pose.every(Number.isFinite)
       ||!(sourceResidual>=0&&sourceResidual<.00145978516)
       ||priorOverlap.length!==2||priorOverlap.some(v=>!(v>=0&&v<.0001))) {
      throw Error('中央上冠原位或定向证据不一致');
    }
    seen.add(sourceGroup);
    placements.push(frame.pose);
    selectors.set([0,quads],i*2);
    return {id:`source001/${sourceGroup}/common-cross-crown-slots`,sourceGroup,sourcePrototype,
      sourceComplete:false,physicalConnections:null,materialVolume:null};
  });
  return {key:id,kind:'commonCrossingCrownSlots',label:'中央上冠开槽及渐收端 · 局部',carrier:true,
    definitions:[{id,offset:0,rows,mother,quads,bounds,regions:null}],
    placements,sourceGroups:records.map(r=>r.id),parentSourceGroups:records.map(r=>r.sourceGroup),
    instanceBounds:records.map(()=>bounds),surfaceQuads:records.map(()=>quads),instanceRecords:records,
    uiEntries:[{first:0,key:id,label:'来源同形族 105、233',instances:52}],carrierRows,selectors,
    usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
}
