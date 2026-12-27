import {composeCrossingFrame} from '../G23-233-cross-reuse/mother.mjs';

const supported=new Set([
  'lowerShoulder','crossSlot','transverseTip','transverseRecess',
  'transverseCenter','intermediateBracket','bracketCoreReturn','bracketSideWeb',
]);
export function readLower74ReuseBatch(doc,stock){
  if(doc.schema!=='kaopu.001-lower-74-complete-subassembly/1'||doc.referenceGroup!==430||doc.instances.length!==26)
    throw Error('Invalid 74 lower bracket positions');
  const output=new Map(),seen=new Set();
  for(const source of stock){
    if(!supported.has(source.kind))continue;
    for(const [index,group] of source.parentSourceGroups.entries()){
      if(group!==doc.referenceGroup)continue;
      const original=source.definitions.find(d=>d.offset===source.selectors[index*2]);
      if(!original)throw Error('Missing retained 64 lower bracket definition');
      const key=source.kind+'/'+original.id;
      if(!output.has(key)){
        const id='source001/lower74-complete-child/'+key;
        output.set(key,{kind:'lower74Reuse',key:id,label:'74 族共用柱头下总成',carrier:true,
          definitions:[{...original,id,offset:0}],placements:[],sourceGroups:[],parentSourceGroups:[],
          instanceBounds:[],surfaceQuads:[],uiEntries:[],instanceRecords:[]});
      }
      const b=output.get(key);
      const slot=source.instanceRecords[index].id;
      b.uiEntries.push({first:b.placements.length,key:slot,label:source.label,instances:26});
      for(const item of doc.instances){
        const id='source001/'+item.sourceGroup+'/lower-bracket/'+slot;
        if(seen.has(id))throw Error('Duplicate 74 lower bracket child');
        seen.add(id);
        b.placements.push(composeCrossingFrame(item.frame,source.placements[index]));
        b.sourceGroups.push(id);
        b.parentSourceGroups.push(item.sourceGroup);
        b.instanceBounds.push(original.bounds);
        b.surfaceQuads.push(original.quads);
        b.instanceRecords.push({id,sourceGroup:item.sourceGroup,sourceComplete:false,
          sourceLowerComponentComplete:true,physicalConnections:null,materialVolume:null});
      }
    }
  }
  if(new Set([...output.values()].flatMap(b=>b.parentSourceGroups)).size!==26)throw Error('74 lower bracket scope mismatch');
  return [...output.values()].map(b=>{
    const {rows,quads}=b.definitions[0];
    if(rows.length>1024)throw Error('74 lower bracket carrier out of range');
    b.selectors=new Float32Array(b.placements.flatMap(()=>[0,quads]));
    b.carrierRows=new Float32Array(4096);
    b.carrierRows.set(rows.flat());
    b.usedDefinitionRows=rows.length;
    b.definitionVariableBytes=rows.length*16;
    b.vertexCapacity=6*quads;
    return b;
  });
}

export async function lower74ReuseBatches(stock){
  const r=await fetch(new URL('./transfer.native.json',import.meta.url));
  if(!r.ok)throw Error('74 lower bracket validated frames unavailable');
  return readLower74ReuseBatch(await r.json(),stock);
}
