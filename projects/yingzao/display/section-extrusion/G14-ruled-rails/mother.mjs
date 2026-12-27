import {RuledRail} from '../G07-broken-slope/mother.mjs';

const scale=4;
export function readRuled121Batch(doc){
  if(doc.schema!=='kaopu.001-ruled-full-rail/1'||doc.sourceComplete!==true||doc.instances.length!==2) {
    throw new Error('Invalid 121 source rail');
  }
  const mother=RuledRail(doc),{bounds,rows}=mother,quads=mother.domains().length;
  const id='source001/ruled-full-rail121';
  const carrierRows=new Float32Array(4096),selectors=new Float32Array(4);
  carrierRows.set(rows.flat());
  const seen=new Set();
  const records=doc.instances.map(({sourceGroup,transform,sourceFaceResidual},i)=>{
    if(![967,9528].includes(sourceGroup)||seen.has(sourceGroup)||transform.length!==16||
      !transform.every(Number.isFinite)||!(sourceFaceResidual>=0&&sourceFaceResidual<.00145978516)){
      throw new Error('Invalid ruled rail source pose');
    }
    seen.add(sourceGroup);
    selectors.set([0,quads],2*i);
    return {id:'source001/'+sourceGroup,sourceGroup,sourceComplete:true,physicalConnections:null,materialVolume:null};
  });
  const placements=doc.instances.map(({transform})=>transform.map((v,i)=>i<12&&i%4!==3?v*scale:v));
  return {key:id,kind:'ruledRail121',label:'七站折坡长件',carrier:true,
    definitions:[{id,offset:0,rows,quads,bounds,mother,regions:null}],placements,
    sourceGroups:records.map(r=>r.id),parentSourceGroups:records.map(r=>r.sourceGroup),instanceRecords:records,
    instanceBounds:placements.map(()=>bounds),surfaceQuads:placements.map(()=>quads),
    uiEntries:[{first:0,key:id,label:'来源同形族 121',instances:2}],carrierRows,selectors,
    usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
}

export async function ruled121Batch(){
  const r=await fetch(new URL('./rail121.native.json',import.meta.url));
  if(!r.ok)throw new Error('七站折坡长件参数读取失败');
  return readRuled121Batch(await r.json());
}
