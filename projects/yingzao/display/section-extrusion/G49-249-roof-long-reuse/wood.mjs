import {packSectionDomains} from '../G13-ring-spans/mother.mjs';

const axes=[1,0,0,0,1,0,0,0,1];
const corners=[[0,0],[1,0],[1,1],[0,1]];
export function bind249SpanWood(batches,seed) {
  const [center]=batches.filter(b=>b.kind==='longCenter249');
  const spans=batches.filter(b=>b.kind==='sharedRoofSpan249');
  if(!center||spans.length!==2||center.placements.length!==6||spans.some(b=>b.placements.length!==6))
    throw Error('249 两跨连续木纹缺少来源参考架');
  const [near,far]=spans;
  const frames=new Map(far.parentSourceGroups.map((id,i)=>[id,far.placements[i]]));
  const ids=new Map(center.instanceRecords.map(r=>[r.sourceGroup,r.id]));
  const distances=[];
  const placements=center.parentSourceGroups.map((id,i)=>{
    const frame=frames.get(id),old=center.placements[i];
    if(!frame||frame.slice(0,12).some((v,i)=>v!==old[i]))
      throw Error('249 中跨与檐承方向不一致 '+id);
    const axis=frame.slice(4,7);
    const delta=frame.slice(12,15).map((v,k)=>old[12+k]-v);
    const along=delta.reduce((s,v,k)=>s+v*axis[k],0)/axis.reduce((s,v)=>s+v*v,0);
    if(delta.some((v,k)=>Math.abs(v-along*axis[k])>1e-8))
      throw Error('249 中跨与檐承原点不在同一轴上 '+id);
    distances.push(along);
    return frame;
  });
  const start=distances[0];
  if(distances.some(x=>Math.abs(x-start)>1e-8))throw Error('249 中跨起点不一致');
  const def=center.definitions[0];
  const faces=def.mother.domains().map(d=>corners.map(uv=>{
    const [x,y,z]=d.position(...uv);
    return [x,y+start,z];
  }));
  const mother=packSectionDomains(faces,faces.flat()),{rows,bounds}=mother;
  center.placements=placements;
  center.instanceBounds=placements.map(()=>bounds);
  center.definitions=[{...def,mother,rows,bounds}];
  center.carrierRows.set(rows.flat());
  for(const b of spans){
    Object.assign(b,{hallMember:true,woodAxes:axes,woodBaseScale:15,hallTone:.91,
      woodSeeds:Uint32Array.from(b.parentSourceGroups,id=>seed(b===far?
        'source-001/'+ids.get(id)+'/role-wood':'source-001/'+id+'/short-roof-span'))});
  }
  return {poses:placements.length,commonOriginShift:start,spans:spans.length,species:null};
}
