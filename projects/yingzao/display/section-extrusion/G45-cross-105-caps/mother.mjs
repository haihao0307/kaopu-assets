import {crossArmWalls} from '../G39-cross-105-arms/mother.mjs';
import {packSectionDomains} from '../G13-ring-spans/mother.mjs';

const stripWidth=0.357873;

function horizontal(x0,x1,y0,y1,z,sign) {
  const q=[[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]];
  return sign>0?q:q.reverse();
}

export function crossingCapCandidates(arms, seats) {
  const candidates=[];
  for (const arm of arms) {
    const walls=crossArmWalls(arm);
    const [a,,,b]=arm.edges;
    const x0=arm.left,x1=Math.max(...walls.flat().map(q=>q[0]));
    const rails=[[x0,x0+stripWidth],[x1-stripWidth,x1]];
    // Follow the actual top edge of the shared G39 cheek. Do not extend it
    // into the central interval where the two longitudinal walls intersect.
    for (const q of walls.filter(q=>q[0][0]===x0)) {
      const ys=[...new Set(q.map(p=>p[1]))].sort((u,v)=>u-v);
      const [y0,y1]=ys;
      const top=y=>Math.max(...q.filter(p=>p[1]===y).map(p=>p[2]));
      const z0=top(y0),z1=top(y1);
      const stub=(y1<=a+3.57873+1e-7||y0>=b-3.57873-1e-7);
      const spans=stub?[[x0,x1]]:rails;
      for (const [l,r] of spans) candidates.push([[l,y0,z0],[r,y0,z0],[r,y1,z1],[l,y1,z1]]);
    }
    for (const [y,s] of [[a,-1],[b,1]]) {
      const zs=walls.flat().filter(p=>p[1]===y).map(p=>p[2]);
      const z0=Math.min(...zs),z1=Math.max(...zs);
      const cap=[[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1]];
      candidates.push(s<0?cap:cap.reverse());
    }
  }
  candidates.push(...seats.map(s=>horizontal(...s)));
  return candidates;
}

export async function crossingCapBatches() {
  const read=async path=>{
    const response=await fetch(new URL(path,import.meta.url));
    if(!response.ok)throw Error('横翼端、顶或承面参数无法读取');
    return response.json();
  };
  const [doc,arms,seats]=await Promise.all([
    read('./caps.native.json'),read('../G39-cross-105-arms/arms.native.json'),read('../G26-cross-105-beds/beds.native.json'),
  ]);
  if(doc.schema!=='kaopu.001-cross-caps/1'||doc.sourceComplete!==false||
      !doc.selected.length||doc.instances.length!==52||arms.schema!=='kaopu.001-cross-arm-walls/1'||
      seats.schema!=='kaopu.001-common-cross-beds/1'||seats.instances.length!==52)
    throw Error('交叉端顶原生范围不一致');
  const candidates=crossingCapCandidates(arms.sections,doc.seats);
  const faces=doc.selected.map(i=>candidates[i]);
  if(faces.includes(undefined)||new Set(doc.selected).size!==faces.length)throw Error('端顶槽位无效');
  const mother=packSectionDomains(faces,faces.flat()),{rows,bounds}=mother,quads=faces.length;
  const carrierRows=new Float32Array(4096),selectors=new Float32Array(doc.instances.length*2);
  carrierRows.set(rows.flat());
  const id='source001/common-cross-caps',seen=new Set(),poses=new Map(seats.instances.map(item=>[item.sourceGroup,item]));
  const placements=[];
  const records=doc.instances.map(({sourceGroup,sourcePrototype,sourceResidual,priorOverlap},i)=>{
    const frame=poses.get(sourceGroup);
    if(seen.has(sourceGroup)||![105,233].includes(sourcePrototype)||frame?.sourcePrototype!==sourcePrototype
       ||frame.pose.length!==16||!frame.pose.every(Number.isFinite)
       ||!(sourceResidual>=0&&sourceResidual<.00145978516)
       ||priorOverlap.length!==2||priorOverlap.some(v=>!(v>=0&&v<.0001))) {
      throw Error('交叉端顶原位或定向证据不一致');
    }
    seen.add(sourceGroup);
    placements.push(frame.pose);
    selectors.set([0,quads],i*2);
    return {id:`source001/${sourceGroup}/common-cross-caps`,sourceGroup,sourcePrototype,
      sourceComplete:false,physicalConnections:null,materialVolume:null};
  });
  return {key:id,kind:'commonCrossingCaps',label:'交叉横翼端顶及中央承面 · 局部',carrier:true,
    definitions:[{id,offset:0,rows,mother,quads,bounds,regions:null}],
    placements,sourceGroups:records.map(r=>r.id),parentSourceGroups:records.map(r=>r.sourceGroup),
    instanceBounds:records.map(()=>bounds),surfaceQuads:records.map(()=>quads),instanceRecords:records,
    uiEntries:[{first:0,key:id,label:'来源同形族 105、233',instances:52}],carrierRows,selectors,
    usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
}
