const x=[0,1,0,1,0,0,0,0,-1], y=[1,0,0,0,1,0,0,0,1], z=[1,0,0,0,0,1,0,-1,0];
const timberRoles={
  upperAxial:[z,0.97,'upper-post'],
  crownedRoofPost:[z,0.97,'upper-post'],
  twinTabbed:[x,0.91,'axial-beam'],
  repeatedRoofSection:[null,0.91,'axial-beam'],
  brokenSlopeComplete:[y,0.91,'axial-beam'],
  exactRail204:[y,0.91,'axial-beam'],
  detachedLowerSpan:[y,0.91,'axial-beam'],
  longCenter249:[y,0.91,'axial-beam'],
  armTail:[x,1.05,'bracket-arm'],
  returnPocketArm:[x,1.05,'bracket-arm'],
  roofBand:[x,1.02,'roof-timber'],
  eaveBranchReuse:[x,1.02,'roof-timber'],
  ringCrownedSpan:[x,0.96,'roof-timber',8],
  hipTrapezoidSpan:[x,0.94,'roof-timber',8],
  fiveSidedSpine:[x,0.96,'roof-timber',8],
  fiveSidedSpineBranch:[x,0.96,'roof-timber',8],
  archedRail:[x,0.93,'roof-timber'],
  ruledRail121:[y,0.93,'roof-timber',4],
  affineRail91:[y,0.96,'roof-timber',4],
  affineRails238239:[y,0.96,'roof-timber',8],
  roundRail220:[y,0.96,'roof-timber',8],
  ridge342:[x,0.94,'roof-timber',8],
  coupledSpine:[x,0.97,'roof-timber',8],
  coupledEaveBranch:[x,1.02,'roof-timber'],
  fullTailSpan:[x,0.94,'roof-timber',4],
};
export const extraStoneKinds=['foundationReturns','foundationCheekReturns','foundationCornerSeats'];

export function attachHallRoleAppearance(batches,seats,seed){
  const columns=batches.find(b=>b.hallTimber);
  const byId=new Map(seats.records.map(row=>[row.sourceGroup,row]));
  const count={lower:0,higher:0,unclassified:0};
  const columnIds=[];
  if(!columns?.sourceTimberMask) throw Error('Source column material roster missing');
  for(const [i,group] of columns.sourceGroups.entries()){
    if(!columns.sourceTimberMask[i])continue;
    const seat=byId.get(group);
    if(!seat)throw Error('Column missing from structural roster '+group);
    const tier=seat.headTier==='upper-head'?'higher':seat.headTier==='lower-head'?'lower':'unclassified';
    columns.sourceTimberMask[i]=tier==='higher'?2:tier==='lower'?3:1;
    count[tier]++;
    columnIds.push({group,tier,seed:columns.woodSeeds[i]});
  }
  const extra={};
  for(const b of batches) {
    if(extraStoneKinds.includes(b.kind))b.hallStone=true;
    const entry=timberRoles[b.kind];
    if(!entry)continue;
    const [specified,tone,role,coordinateScale=1]=entry;
    const bounds=b.instanceBounds[0];
    const lengths=bounds.max.map((max,i)=>max-bounds.min[i]);
    const axes=specified??[x,y,z][lengths.indexOf(Math.max(...lengths))];
    const ids=b.instanceRecords?.map(r=>r.id)??b.sourceGroups;
    if(ids.length!==b.placements.length||new Set(ids).size!==ids.length)throw Error('Invalid timber preview roster '+b.kind);
    Object.assign(b,{hallMember:true,woodAxes:axes,woodBaseScale:(role==='upper-post'?25:15)/coordinateScale,hallTone:tone,
      woodSeeds:Uint32Array.from(ids,id=>seed('source-001/'+id+'/role-wood'))});
    extra[b.kind]=(extra[b.kind]??0)+ids.length;
  }
  return {columns:count,columnIds,carriers:extra,species:null,originalFinish:null,
    timberRoles:Object.keys(timberRoles)};
}

export function roleWoodShader(shader,columns=false) {
  const marker='base=m.base;';
  if(shader.split(marker).length!==2)throw Error('Wood color interface changed');
  return shader.replace('void main(){','uniform float uHallTone;\nvoid main(){')
    .replace(marker,marker+`
  uint h=vWoodSeed*747796405u+2891336453u;
  h=((h>>((h>>28u)+4u))^h)*277803737u;
  float spread=float((h^(h>>22u))&65535u)/65535.0;
  float familyTone=${columns?'(vSourceTimber==2u?0.94:vSourceTimber==3u?1.045:1.0)':'uHallTone'};
  base*=familyTone*mix(0.965,1.035,spread);
`);
}
export async function mountColumnContacts(document,seats){
  const response=await fetch(new URL('../G01-upper/SOURCE_VERIFICATION.json',import.meta.url));
  if(!response.ok)throw Error('Upper post contact evidence missing');
  const proof=await response.json();
  if(proof.placements!==30||proof.capRelations.length!==60)throw Error('Invalid upper post contact records');
  const upper=new Map();
  for(const end of proof.capRelations){
    const row=upper.get(end.sourceGroup)??{sourceGroup:end.sourceGroup,headTier:'upper-roof-post'};
    row[end.end==='top'?'head':'foot']={targets:end.opposingGroups,height:end.sourceZ};
    upper.set(end.sourceGroup,row);
  }
  const records=[...seats.records,...upper.values()];
  const root=document.querySelector('#column-contacts');
  if(!root)throw Error('Column contact panel missing');
  const select=root.querySelector('select'), output=root.querySelector('pre');
  for(const row of records){
    const tier=row.headTier==='upper-head'?'高位柱头':row.headTier==='lower-head'?'低位柱头':row.headTier==='upper-roof-post'?'上部柱形':'柱头标高待定';
    select.add(new Option(`来源组 ${row.sourceGroup} · ${tier}`,String(row.sourceGroup)));
  }
  const show=()=>{
    const row=records.find(r=>r.sourceGroup===Number(select.value));
    if(!row)return;
    const describe=(end,key)=>{
      const targets=end.targets.map(t=>`来源组 ${t.sourceGroup}`).join('、');
      return `${key}  ${targets||'承接对象待核'}${Number.isFinite(end.height)?` · 标高 ${end.height.toFixed(3)}（来源坐标）`:''}`;
    };
    output.textContent=[
      describe(row.head,'柱顶上方'),describe(row.foot,'柱底下方'),
      '依据为原件相向端面、轴位与标高。具体榫接、构件正式名称和实际传力仍有待证项。',
    ].join('\n');
  };
  select.addEventListener('change',show);
  show();
}
