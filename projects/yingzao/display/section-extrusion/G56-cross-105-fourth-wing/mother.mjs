import {crossArmWalls} from '../G39-cross-105-arms/mother.mjs';
import {wingBoundaryRemainders} from '../G49-cross-105-wing-closure/mother.mjs';
import {packSectionDomains} from '../G13-ring-spans/mother.mjs';

export function fourthWingFaces(section) {
  const {left,base,width,height,ends,mouth,shoulderShift,soleRun,throatHeights}=section;
  if(![left,base,width,height,...ends,...mouth,...shoulderShift,soleRun,...throatHeights].every(Number.isFinite)||
      !(width>0&&height>0&&soleRun>0)||ends.length!==4||throatHeights.length!==2||
      !ends.every((y,i)=>i===0||y>ends[i-1])||!(ends[1]<mouth[0]&&mouth[0]<mouth[1]&&mouth[1]<ends[2])) {
    throw Error('第四横翼开口截面数据无效');
  }
  const right=left+width,top=base+height;
  const [edgeLeft,slotLeft,slotRight,edgeRight]=ends;
  const qFlat=(a,b,z,side)=>{
    const q=[[left,a,z],[right,a,z],[right,b,z],[left,b,z]];
    return side>0?q:q.reverse();
  };
  const reusing=wingBoundaryRemainders({left,base}).slice(0,28).map((face,i)=>
    face.map(([x,y,z])=>[x,y+shoulderShift[Math.floor(i/7)],z+(height-5.36810)]));
  const sideWalls=crossArmWalls({left,base,edges:ends,meander:soleRun,steps:4});
  const mouths=[];
  for(const [x,n,h] of [[left,-1,throatHeights[0]],[right,1,throatHeights[1]]]){
    for(const [a,b,z] of [[slotLeft,mouth[0],base],[mouth[0],mouth[1],h],[mouth[1],slotRight,base]]){
      const q=[[x,a,z],[x,b,z],[x,b,top],[x,a,top]];
      mouths.push(n>0?q:q.reverse());
    }
  }
  return [
    ...reusing,...sideWalls,
    qFlat(edgeLeft,3.578735,top,1),qFlat(slotLeft,slotRight,top,1),qFlat(29.345673,edgeRight,top,1),
    qFlat(edgeLeft+soleRun,mouth[0],base,-1),qFlat(mouth[1],edgeRight-soleRun,base,-1),
    ...mouths,qFlat(slotLeft,mouth[0],base,-1),qFlat(mouth[1],slotRight,base,-1),
  ];
}

export async function crossingFourthWingBatches(){
  const read=async path=>{
    const response=await fetch(new URL(path,import.meta.url));
    if(!response.ok)throw Error('第四横翼参数或原位读取失败');
    return response.json();
  };
  const [doc,seats]=await Promise.all([read('./fourth.native.json'),read('../G26-cross-105-beds/beds.native.json')]);
  if(doc.schema!=='kaopu.001-fourth-wing-boundary/1'||doc.sourceComplete!==false||
      !doc.selected.length||doc.instances.length!==52||seats.schema!=='kaopu.001-common-cross-beds/1'||seats.instances.length!==52)
    throw Error('第四横翼原生范围不一致');
  const all=fourthWingFaces(doc.section), faces=doc.selected.map(i=>all[i]);
  if(faces.includes(undefined)||new Set(doc.selected).size!==faces.length)throw Error('第四横翼边界索引无效');
  const mother=packSectionDomains(faces,faces.flat()),{rows,bounds}=mother,quads=faces.length;
  const carrierRows=new Float32Array(4096),selectors=new Float32Array(doc.instances.length*2);
  carrierRows.set(rows.flat());
  const id='source001/common-cross-fourth-wing',seen=new Set(),poses=new Map(seats.instances.map(item=>[item.sourceGroup,item]));
  const placements=[];
  const records=doc.instances.map(({sourceGroup,sourcePrototype,sourceResidual,priorOverlap},i)=>{
    const frame=poses.get(sourceGroup);
    if(seen.has(sourceGroup)||![105,233].includes(sourcePrototype)||frame?.sourcePrototype!==sourcePrototype
       ||frame.pose.length!==16||!frame.pose.every(Number.isFinite)
       ||!(sourceResidual>=0&&sourceResidual<.00145978516)
       ||priorOverlap.length!==2||priorOverlap.some(v=>!(v>=0&&v<.0001))) {
      throw Error('第四横翼原位或定向证据不一致');
    }
    seen.add(sourceGroup);
    placements.push(frame.pose);
    selectors.set([0,quads],i*2);
    return {id:`source001/${sourceGroup}/common-cross-fourth-wing`,sourceGroup,sourcePrototype,
      sourceComplete:false,physicalConnections:null,materialVolume:null};
  });
  return {key:id,kind:'commonCrossingFourthWing',label:'第四横翼双坡与槽口 · 局部',carrier:true,
    definitions:[{id,offset:0,rows,mother,quads,bounds,regions:null}],
    placements,sourceGroups:records.map(r=>r.id),parentSourceGroups:records.map(r=>r.sourceGroup),
    instanceBounds:records.map(()=>bounds),surfaceQuads:records.map(()=>quads),instanceRecords:records,
    uiEntries:[{first:0,key:id,label:'来源同形族 105、233',instances:52}],carrierRows,selectors,
    usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
}
