import {intermediateCarrierType} from '../G01-middle/mother.mjs';

const baseProfile=Array.from({length:12},(_,i)=>[Math.cos(i*Math.PI/6),Math.sin(i*Math.PI/6)]);
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);

export function RingSpan({radius,split,frames,rulingDiagonal,endDisks=[]}) {
  if(!(radius>0&&split>0&&split<1)||frames.length<2||rulingDiagonal.length!==frames.length-1||
      frames.some((frame,i)=>frame.length!==4||!frame.every(Number.isFinite)||(i&&frame[0]<=frames[i-1][0]))||
      rulingDiagonal.some(bits=>!Number.isInteger(bits)||bits<0||bits>=1<<14)) throw Error('圆截面长跨参数无效');
  const profile=baseProfile.flatMap((point,i)=>{
    if(i===0)return [point,mix(point,baseProfile[1],split)];
    if(i===5)return [point,mix(point,baseProfile[6],1-split)];
    return [point];
  });
  const rings=frames.map(([x,y,z,tilt])=>profile.map(([side,up])=>
    [x+radius*up*Math.sin(tilt),y+radius*side,z+radius*up*Math.cos(tilt)]));
  return makeSectionSweep(rings,frames.map(row=>row.slice(0,3)),rulingDiagonal,endDisks);
}

export function makeSectionSweep(rings,centers,rulingDiagonal,endDisks) {
  const stations=rings.slice(0,-1).flatMap((left,i)=>left.map((a,j)=>{
    const next=(j+1)%left.length, far=rings[i+1];
    const patch=[a,left[next],far[next],far[j]];
    // The direct raster carrier uses the 1–3 diagonal of its four corners.
    return rulingDiagonal[i]&(1<<j)?patch:[patch[1],patch[2],patch[3],patch[0]];
  }));
  for(const [index,winding] of endDisks){
    if(!Number.isInteger(index)||!rings[index]||Math.abs(winding)!==1)throw Error('圆截面端盘参数无效');
    const center=centers[index],ring=rings[index];
    ring.forEach((a,j)=>{
      const b=ring[(j+1)%ring.length];
      stations.push(winding>0?[center,a,b,center]:[center,b,a,center]);
    });
  }
  return packSectionDomains(stations,rings.flat());
}

export function packSectionDomains(stations,points) {
  const bounds={
    min:[0,1,2].map(axis=>Math.min(...points.map(p=>p[axis]))),
    max:[0,1,2].map(axis=>Math.max(...points.map(p=>p[axis]))),
  };
  const rows=[[intermediateCarrierType,0,0,0],...stations.flatMap(([a,b,c,d])=>
    [[...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d]])];
  return {rows,bounds,domains:()=>stations.map(([a,b,c,d])=>({
    position:(u,v)=>u+v<=1 ? a.map((x,k)=>x+(b[k]-x)*u+(d[k]-x)*v)
      : c.map((x,k)=>x+(d[k]-x)*(1-u)+(b[k]-x)*(1-v)),
  }))};
}

export function readRingSpans(doc) {
  const complete=doc.schema==='kaopu.001-crowned-round-span/1'&&doc.sourceComplete===true;
  if(!complete&&!(doc.schema==='kaopu.001-arched-ring-span/1'&&doc.sourceComplete===false))
    throw Error('圆截面长跨原生格式不一致');
  const batchSize=complete?2:6;
  const kind=complete?'ringCrownedSpan':'ringMiddleSpan';
  const ids=new Set();
  const batches=[];
  for(let start=0;start<doc.definitions.length;start+=batchSize){
    const definitions=[],placements=[],idsForBatch=[],instanceRecords=[],instanceBounds=[],surfaceQuads=[],uiEntries=[];
    const carrierRows=new Float32Array(4096);
    const section=doc.definitions.slice(start,start+batchSize), selectors=new Float32Array(2*section.length);
    let usedDefinitionRows=0;
    section.forEach((item,i)=>{
      const {sourceGroup,pose,sourceResidual}=item;
      const family=item.sourcePrototype??item.family;
      if(!Number.isInteger(sourceGroup)||ids.has(sourceGroup)||pose.length!==16||
        !pose.every(Number.isFinite)||!(sourceResidual>=0&&sourceResidual<doc.tolerance)) throw Error('圆截面长跨身份或求值不一致');
      ids.add(sourceGroup);
      const unit=complete?8:1;
      const local={...item,radius:item.radius/unit,
        frames:item.frames.map(([x,y,z,tilt])=>[x/unit,y/unit,z/unit,tilt])};
      const mother=RingSpan(local),quads=mother.domains().length,id='source001/'+sourceGroup+(complete?'':'/middle-ring-span');
      definitions.push({id,offset:usedDefinitionRows,rows:mother.rows,mother,quads,bounds:mother.bounds,regions:null});
      carrierRows.set(mother.rows.flat(),4*usedDefinitionRows);
      selectors.set([usedDefinitionRows,quads],2*i);
      usedDefinitionRows+=mother.rows.length;
      placements.push(pose.map((value,k)=>k<12&&k%4!==3?value*unit:value));
      idsForBatch.push(complete?sourceGroup:id);
      instanceRecords.push({id,sourceGroup,sourcePrototype:family,sourceComplete:complete,physicalConnections:null,materialVolume:null});
      instanceBounds.push(mother.bounds);
      surfaceQuads.push(quads);
      uiEntries.push({first:i,key:id,label:'来源同形族 '+family,instances:1});
    });
    batches.push({key:'source001/ring-span/'+start,kind,label:complete?'圆截面檐架连跨':'圆截面檐架中跨',carrier:true,
      definitions,placements,sourceGroups:idsForBatch,parentSourceGroups:instanceRecords.map(row=>row.sourceGroup),
      instanceRecords,instanceBounds,surfaceQuads,uiEntries,carrierRows,selectors,usedDefinitionRows,
      definitionVariableBytes:usedDefinitionRows*16,vertexCapacity:6*Math.max(...surfaceQuads)});
  }
  return batches;
}

export async function ringSpanBatches(){
  const response=await fetch(new URL('./spans.native.json',import.meta.url));
  if(!response.ok)throw Error('圆截面长跨原生读取失败');
  return readRingSpans(await response.json());
}
