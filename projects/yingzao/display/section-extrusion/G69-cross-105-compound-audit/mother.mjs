import {packSectionDomains} from '../G13-ring-spans/mother.mjs';

export function wingThroatWall({left,base,width,mouth,throatHeights}) {
  const right=left+width, y=mouth[1], [low,high]=throatHeights;
  if(![left,right,base,y,low,high].every(Number.isFinite)||!(left<right&&base<low&&low<high))
    throw Error('横翼槽壁截面无效');
  return [[left,y,base],[left,y,low],[right,y,high],[right,y,base]];
}

export async function crossingThroatWallBatches(){
  const read=async path=>{
    const response=await fetch(new URL(path,import.meta.url));
    if(!response.ok)throw Error('横翼槽壁参数读取失败');
    return response.json();
  };
  const [wing,seats]=await Promise.all([read('../G56-cross-105-fourth-wing/fourth.native.json'),
    read('../G26-cross-105-beds/beds.native.json')]);
  if(wing.schema!=='kaopu.001-fourth-wing-boundary/1'||wing.instances.length!==52||
      seats.schema!=='kaopu.001-common-cross-beds/1'||seats.instances.length!==52)
    throw Error('横翼槽壁引用范围不一致');
  const face=wingThroatWall(wing.section);
  const mother=packSectionDomains([face],face),{rows,bounds}=mother;
  const id='source001/common-cross-wing-throat-wall';
  const carrierRows=new Float32Array(4096),selectors=new Float32Array(seats.instances.length*2);
  carrierRows.set(rows.flat());
  const poses=new Map(seats.instances.map(item=>[item.sourceGroup,item]));
  const seen=new Set(),placements=[];
  const records=wing.instances.map(({sourceGroup,sourcePrototype},i)=>{
    const frame=poses.get(sourceGroup);
    if(seen.has(sourceGroup)||![105,233].includes(sourcePrototype)||frame?.sourcePrototype!==sourcePrototype||
      frame.pose.length!==16||!frame.pose.every(Number.isFinite))
      throw Error('横翼槽壁原位不一致');
    seen.add(sourceGroup);
    placements.push(frame.pose);
    selectors.set([0,1],i*2);
    return {id:`source001/${sourceGroup}/common-cross-wing-throat-wall`,sourceGroup,sourcePrototype,
      sourceComplete:false,physicalConnections:null,materialVolume:null};
  });
  return {key:id,kind:'commonCrossingThroatWall',label:'第四横翼斜槽侧壁',carrier:true,
    definitions:[{id,offset:0,rows,mother,quads:1,bounds,regions:null}],
    placements,sourceGroups:records.map(r=>r.id),parentSourceGroups:records.map(r=>r.sourceGroup),
    instanceBounds:records.map(()=>bounds),surfaceQuads:records.map(()=>1),instanceRecords:records,
    uiEntries:[{first:0,key:id,label:'来源同形族 105、233',instances:52}],carrierRows,selectors,
    usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:6};
}
