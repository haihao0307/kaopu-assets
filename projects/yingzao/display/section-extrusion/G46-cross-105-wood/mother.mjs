import {packSectionDomains} from '../G13-ring-spans/mother.mjs';

export const longitudinalWoodAxes=[0,1,0,1,0,0,0,0,-1];
const crownOrigin=[0,14.67283,0];
const uvCorners=[[0,0],[1,0],[1,1],[0,1]];
const toCommon=p=>p.map((x,i)=>x+crownOrigin[i]);
export const longitudinalTimberId=group=>`source001/${group}/longitudinal`;

function prepareCrown(batch, poses) {
  if(batch.definitions.length!==1||batch.definitions[0].offset!==0||!batch.carrier)
    throw Error('纵材上冠批次结构已变');
  const def=batch.definitions[0];
  const surfaces=def.mother.domains();
  const quads=surfaces.map(d=>uvCorners.map(uv=>toCommon(d.position(...uv))));
  const pack=packSectionDomains(quads,quads.flat());
  // Preserve the original evaluator and carrier type. Only origin changes.
  const rows=[def.rows[0],...pack.rows.slice(1)];
  const mother={...def.mother,bounds:pack.bounds,rows,
    domains:()=>surfaces.map(d=>({position:(u,v)=>toCommon(d.position(u,v))}))};
  const placements=batch.parentSourceGroups.map((group,i)=>{
    const frame=poses.get(group);
    if(!frame)throw Error('纵材上冠缺少共同安装位');
    const prior=batch.placements[i];
    const shifted=frame.slice();
    for(let j=0;j<3;j++)shifted[12+j]+=frame[j+4]*crownOrigin[1];
    if(prior.length!==16||prior.some((x,j)=>Math.abs(x-shifted[j])>1e-8))
      throw Error('纵材共同原点与原上冠原位数据不一致');
    return frame;
  });
  const carrierRows=new Float32Array(batch.carrierRows.length);
  carrierRows.set(rows.flat());
  return {placements, carrierRows,definitions:[{...def,mother,rows,bounds:pack.bounds}],
    instanceBounds:placements.map(()=>pack.bounds)};
}

export function bindCrossingSpanWood(batches, objectSeed) {
  const one=kind=>{
    const matches=batches.filter(b=>b.kind===kind);
    if(matches.length!==1)throw Error('纵材显示批次不一致 '+kind);
    return matches[0];
  };
  const span=one('commonCrossingSpan'), crown=one('steppedCrown105');
  const originalCrown=crown.definitions[0].mother;
  const transfers=batches.filter(b=>b.kind==='crossing233Reuse'&&b.definitions[0].mother===originalCrown);
  if(transfers.length!==1||span.placements.length!==52||crown.placements.length!==50||transfers[0].placements.length!==2)
    throw Error('纵材 105、233 的实际安装组不一致');
  const poses=new Map(span.parentSourceGroups.map((id,i)=>[id,span.placements[i]]));
  const parents=[...crown.parentSourceGroups,...transfers[0].parentSourceGroups];
  if(poses.size!==52||new Set(parents).size!==52)throw Error('重复纵材父件身份');
  const targets=[span,crown,transfers[0]];
  const replacements=[{},prepareCrown(crown,poses),prepareCrown(transfers[0],poses)];
  const seeds=new Map(parents.map(id=>[id,objectSeed(longitudinalTimberId(id))>>>0]));
  targets.forEach((batch,i)=>{
    Object.assign(batch,replacements[i],{
      hallMember:true,woodAxes:longitudinalWoodAxes,woodBaseScale:15,
      woodSeeds:Uint32Array.from(batch.parentSourceGroups,id=>seeds.get(id)),
      materialInstanceIds:batch.parentSourceGroups.map(longitudinalTimberId),
    });
  });
  return {instances:poses.size,draws:104,scope:'G16/G40 longitudinal boundaries, source families 105 and 233',
    species:null,historicalCoating:null};
}
