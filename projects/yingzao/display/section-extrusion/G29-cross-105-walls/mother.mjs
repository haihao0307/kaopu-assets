import {packSectionDomains} from '../G13-ring-spans/mother.mjs';

function slotWall([axis,station,sign,start,end,lowerStart,lowerEnd,upperStart,upperEnd=upperStart]) {
  if (![0,1,2].includes(axis) || ![-1,1].includes(sign)
      || ![station,start,end,lowerStart,lowerEnd,upperStart,upperEnd].every(Number.isFinite)
      || !(start<end&&lowerStart<upperStart&&lowerEnd<upperEnd)) {
    throw Error('交叉穿口截面无效');
  }
  const section=[[start,lowerStart],[end,lowerEnd],[end,upperEnd],[start,upperStart]];
  const boundary=section.map(point=>{
    const point3=[...point];
    point3.splice(axis,0,station);
    return point3;
  });
  return sign*(axis===1?-1:1)>0?boundary:boundary.reverse();
}

export async function crossingSlotBatches() {
  const fetchJSON=async path=>{
    const response=await fetch(new URL(path,import.meta.url));
    if (!response.ok) throw Error('无法读取交叉穿口参数或安装位');
    return response.json();
  };
  const [doc,seat]=await Promise.all([fetchJSON('./walls.native.json'),fetchJSON('../G26-cross-105-beds/beds.native.json')]);
  if (doc.schema!=='kaopu.001-crossing-slot-walls/1' || doc.sourceComplete!==false
      || doc.instances.length!==52 || seat.schema!=='kaopu.001-common-cross-beds/1'
      || seat.instances.length!==52 || doc.sections.length!==23) {
    throw Error('穿口数据范围不一致');
  }
  const faces=doc.sections.map(slotWall);
  const mother=packSectionDomains(faces,faces.flat());
  const {rows,bounds}=mother;
  const quads=faces.length;
  const carrierRows=new Float32Array(4096),selectors=new Float32Array(doc.instances.length*2);
  carrierRows.set(rows.flat());
  const seatByGroup=new Map(seat.instances.map(item=>[item.sourceGroup,item]));
  const id='source001/common-crossing-slots', seen=new Set();
  const placements=[];
  const records=doc.instances.map(({sourceGroup,sourcePrototype,sourceResidual,priorOverlap},i)=>{
    const pose=seatByGroup.get(sourceGroup);
    if (seen.has(sourceGroup)||![105,233].includes(sourcePrototype)||pose?.sourcePrototype!==sourcePrototype
        ||pose.pose.length!==16||!pose.pose.every(Number.isFinite)||!(sourceResidual>=0&&sourceResidual<.00145978516)
        ||priorOverlap.length!==2||priorOverlap.some(x=>!(x>=0&&x<.0001))) {
      throw Error('穿口定向核验或原位不一致');
    }
    seen.add(sourceGroup);
    placements.push(pose.pose);
    selectors.set([0,quads],i*2);
    return {id:`source001/${sourceGroup}/common-crossing-slots`,sourceGroup,sourcePrototype,
      sourceComplete:false,physicalConnections:null,materialVolume:null};
  });
  return {key:id,kind:'commonCrossingSlots',label:'交叉穿口及槽壁 · 局部',carrier:true,
    definitions:[{id,offset:0,rows,mother,quads,bounds,regions:null}],
    placements,sourceGroups:records.map(row=>row.id),
    parentSourceGroups:records.map(row=>row.sourceGroup),instanceBounds:records.map(()=>bounds),surfaceQuads:records.map(()=>quads),
    instanceRecords:records,uiEntries:[{first:0,key:id,label:'来源同形族 105、233',instances:52}],carrierRows,selectors,
    usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
}
