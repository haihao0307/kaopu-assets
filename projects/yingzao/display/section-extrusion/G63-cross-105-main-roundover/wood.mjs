import {longitudinalTimberId,longitudinalWoodAxes} from '../G46-cross-105-wood/mother.mjs';

export function bindMainRoundoverWood(batch,span){
  if(batch.kind!=='commonCrossingMainRoundover'||span.kind!=='commonCrossingSpan'||
     !span.hallMember||!span.woodSeeds||span.woodBaseScale!==15||
     !longitudinalWoodAxes.every((x,i)=>x===span.woodAxes?.[i])||
     batch.placements.length!==52||span.placements.length!==52) {
    throw Error('主纵材卷杀段与 G46 材料基准不一致');
  }
  const references=new Map(span.parentSourceGroups.map((g,i)=>[g,{
    id:span.materialInstanceIds[i],pose:span.placements[i],seed:span.woodSeeds[i],
  }]));
  const inherited=batch.parentSourceGroups.map((g,i)=>{
    const row=references.get(g);
    if(row?.id!==longitudinalTimberId(g)||!row.pose.every((x,j)=>x===batch.placements[i][j]))
      throw Error('主纵材卷杀段木纹原位不同');
    return row;
  });
  Object.assign(batch,{hallMember:true,woodAxes:longitudinalWoodAxes,woodBaseScale:span.woodBaseScale,
    woodSeeds:Uint32Array.from(inherited,r=>r.seed),materialInstanceIds:inherited.map(r=>r.id)});
  return batch;
}
