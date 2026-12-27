import {composeCrossingFrame} from '../G23-233-cross-reuse/mother.mjs';

export async function lower249Batches(stock,verifiedLowerParents){
  const response=await fetch(new URL('./lower.native.json',import.meta.url));
  if(!response.ok)throw Error('249 族共用承架原位读取失败');
  const doc=await response.json();
  if(doc.schema!=='kaopu.001-249-lower-reuse/1'||doc.sourceComplete!==false||
    doc.referenceGroup!==2149||!verifiedLowerParents.has(doc.referenceGroup)||doc.instances.length!==6)
    throw Error('249 族承架来源范围不一致');
  const known=stock.flatMap(b=>b.parentSourceGroups.flatMap((g,i)=>{
    if(g!==doc.referenceGroup)return [];
    const d=b.definitions.find(row=>row.offset===b.selectors[i*2]);
    if(!d)throw Error('249 族承架缺少已核母函数');
    return [{b,i,d}];
  }));
  if(known.length!==8)throw Error('249 族共用承架必须有八个生成子件');
  return known.map(({b,i,d},part)=>{
    const {rows,quads,bounds}=d,id='source001/lower249-reuse/'+part;
    const carrierRows=new Float32Array(4096),selectors=new Float32Array(doc.instances.length*2);
    carrierRows.set(rows.flat());
    const records=[],placements=[];
    for(const [j,proof] of doc.instances.entries()){
      const {sourceGroup,frame,lowerSourceRecords,matchingNondegenerate,maximumRegisteredError}=proof;
      if(!Number.isInteger(sourceGroup)||proof.sourcePrototype!==249||lowerSourceRecords!==1220||matchingNondegenerate!==1208||
        !(maximumRegisteredError>=0&&maximumRegisteredError<.0001)||frame.length!==16||!frame.every(Number.isFinite))
        throw Error('249 族承架原位越过来源核验范围');
      placements.push(composeCrossingFrame(frame,b.placements[i]));
      records.push({id:`source001/${sourceGroup}/lower249-stock/${part}`,sourceGroup,sourcePrototype:249,
         sourceComplete:false,physicalConnections:null,materialVolume:null});
      selectors.set([0,quads],j*2);
    }
    return {key:id,kind:'lower249Reuse',label:'249 族共用下部承架',carrier:true,
      definitions:[{...d,id,offset:0}],placements,sourceGroups:records.map(r=>r.id),parentSourceGroups:records.map(r=>r.sourceGroup),
      instanceBounds:records.map(()=>bounds),surfaceQuads:records.map(()=>quads),instanceRecords:records,
      uiEntries:[{first:0,key:id,label:b.label,instances:placements.length}],carrierRows,selectors,
      usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:6*quads};
  });
}
