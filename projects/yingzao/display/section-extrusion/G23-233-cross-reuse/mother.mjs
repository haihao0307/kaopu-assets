import {point} from '../../../r19/frame.mjs';

const linear=(frame,column)=>[0,1,2].map(i=>frame[i]*column[0]+frame[i+4]*column[1]+frame[i+8]*column[2]);
export const composeCrossingFrame=(frame,pose)=>[
  ...linear(frame,pose.slice(0,3)),0,...linear(frame,pose.slice(4,7)),0,
  ...linear(frame,pose.slice(8,11)),0,...point(frame,pose.slice(12,15)),1,
];

export function rebindCrossing233(doc,stock) {
  if(doc.schema!=='kaopu.001-transferred-crossing/1'||doc.sourceComplete!==false||
      doc.referenceGroup!==861||doc.sourcePrototype!==233||doc.instances.length!==2)
    throw Error('下檐共用形体的原位范围不一致');
  const source=stock.flatMap(batch=>batch.parentSourceGroups.flatMap((group,i)=>{
    if(group!==doc.referenceGroup)return [];
    const sourceDef=batch.definitions.find(d=>d.offset===batch.selectors[i*2]);
    if(!sourceDef)throw Error('下檐共用形体缺少已核母函数');
    return [{batch,index:i,sourceDef}];
  }));
  if(source.length!==4)throw Error('下檐共用形体装配关系数不一致');
  return source.map(({batch,index,sourceDef},component)=>{
    const id='source001/crossing233/'+component,{rows,quads,bounds}=sourceDef;
    const carrierRows=new Float32Array(4096),selectors=new Float32Array(2*doc.instances.length);
    carrierRows.set(rows.flat());
    const placements=doc.instances.map(({frame,maxOrientedVertexResidual,matchingDirectedTriangles},i)=>{
      if(frame.length!==16||!frame.every(Number.isFinite)||!(maxOrientedVertexResidual<.00005)||
          matchingDirectedTriangles!==1668)throw Error('下檐共用形体原件定向匹配失败');
      selectors.set([0,quads],i*2);
      return composeCrossingFrame(frame,batch.placements[index]);
    });
    const records=doc.instances.map(({sourceGroup})=>({id:'source001/'+sourceGroup+'/lower-crossing/'+component,
      sourceGroup,sourcePrototype:233,sourceComplete:false,physicalConnections:null,materialVolume:null}));
    return {key:id,kind:'crossing233Reuse',label:'下檐共用横翼与中肩',carrier:true,
      definitions:[{...sourceDef,id,offset:0}],placements,sourceGroups:records.map(r=>r.id),
      parentSourceGroups:records.map(r=>r.sourceGroup),instanceBounds:placements.map(()=>bounds),
      surfaceQuads:placements.map(()=>quads),instanceRecords:records,
      uiEntries:[{first:0,key:id,label:batch.label,instances:placements.length}],
      carrierRows,selectors,usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:6*quads};
  });
}

export async function crossing233Batches(stock){
  const response=await fetch(new URL('./transfer.native.json',import.meta.url));
  if(!response.ok)throw Error('下檐共用形体转接参数读取失败');
  return rebindCrossing233(await response.json(),stock);
}
