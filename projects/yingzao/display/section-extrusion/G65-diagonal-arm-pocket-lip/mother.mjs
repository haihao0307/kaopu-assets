import {packSectionDomains} from '../G13-ring-spans/mother.mjs';

export function pocketLip22(stock){
  const [body,pocket]=stock.profiles;
  const [x,z]=body.profile[9];
  const pitch=14*Math.PI/180;
  const offset=.57625;
  const corner=[x+offset*Math.cos(pitch),pocket.end,z+offset*Math.sin(pitch)];
  const closedEdge=[x,pocket.start,z];
  return [[x,body.start,z],corner,closedEdge,closedEdge];
}

export function readPocketLip22(doc,proof){
  if(proof.schema!=='kaopu.001-diagonal-22-reverse-proof/1'||proof.lipGroups.length!==2)
    throw Error('斜臂穿口原位证据不一致');
  const stock=doc.definitions.find(d=>d.sourcePrototype===22);
  const sourceIds=new Set(proof.lipGroups);
  const source=stock.instances.filter(r=>sourceIds.has(r.sourceGroup));
  if(source.length!==sourceIds.size)throw Error('斜臂穿口缺少原位');
  const profile=pocketLip22(stock);
  const mother=packSectionDomains([profile],profile);
  const {rows,bounds}=mother;
  const carrierRows=new Float32Array(4096);
  carrierRows.set(rows.flat());
  const key='source001/diagonal-pocket-lip/22';
  const instanceRecords=source.map(({sourceGroup})=>({id:key+'/'+sourceGroup,sourceGroup,sourcePrototype:22,
    sourceComplete:false,physicalConnections:null,materialVolume:null}));
  return {key,kind:'diagonalPocketLip22',label:'斜臂穿口收边',carrier:true,
    definitions:[{id:key,offset:0,rows,mother,quads:1,bounds,regions:null}],
    placements:source.map(r=>r.transform),parentSourceGroups:source.map(r=>r.sourceGroup),
    sourceGroups:instanceRecords.map(r=>r.id),instanceRecords,
    instanceBounds:source.map(()=>bounds),surfaceQuads:source.map(()=>1),
    carrierRows,selectors:new Float32Array(source.flatMap(()=>[0,1])),
    uiEntries:[{first:0,key,label:'斜臂穿口收边',instances:source.length}],
    usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:6};
}

export async function pocketLip22Batches(){
  async function read(path){
    const r=await fetch(new URL(path,import.meta.url));
    if(!r.ok)throw Error('斜臂穿口来源数据不可读');
    return r.json();
  }
  const [stock,proof]=await Promise.all([read('../G17-diagonal-lobes/arms.native.json'),read('./REVERSE.json')]);
  return [readPocketLip22(stock,proof)];
}
