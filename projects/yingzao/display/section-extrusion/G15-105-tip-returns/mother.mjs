import {readSections} from '../G04-roof-spans/mother.mjs';
import {longBeamCarrierType} from '../F01-long/mother.mjs';

export function readTips105Batch(doc) {
  if(doc.schema!=='kaopu.001-105-tip-returns/1'||doc.sourceComplete!==false||
     doc.profile.length!==7||doc.instances.length!==100||JSON.stringify(doc.sides)!=='[0,2,3,4]'){
    throw new Error('Invalid family 105 tip document');
  }
  const one={schema:'kaopu.001-repeated-roof-section/1',tolerance:.00145978516,
    definitions:[{sourcePrototype:105,depth:doc.width,outline:doc.profile,instances:[]}]};
  const base=readSections(one)[0].definitions[0].mother;
  const sides=new Set(doc.sides);
  const kept=base.domains().filter((_,i)=>i>=doc.profile.length||sides.has(i));
  const bounds=base.bounds;
  const rows=[[longBeamCarrierType,0,0,0],...kept.flatMap(d=>{
    const [a,b,c,z]=[[0,0],[1,0],[1,1],[0,1]].map(uv=>d.position(...uv));
    return [[...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...z]];
  })];
  const mother={rows,bounds,domains:()=>kept,position(){throw new Error('Tip inset keeps unverified joins open');}};
  const id='source001/family105-tip-returns',quads=kept.length;
  const carrierRows=new Float32Array(4096),selectors=new Float32Array(2*doc.instances.length);
  carrierRows.set(rows.flat());
  const seen=new Set();
  const records=doc.instances.map(({sourceGroup,transform,segment,maximumUnsupportedWidth},i)=>{
    const instanceId='source001/'+sourceGroup+'/tip-return/'+segment;
    if(!Number.isInteger(sourceGroup)||![0,1].includes(segment)||seen.has(instanceId)||
       transform.length!==16||!transform.every(Number.isFinite)||
       !(maximumUnsupportedWidth>=0&&maximumUnsupportedWidth<.00145978516))throw new Error('Invalid family 105 tip pose');
    seen.add(instanceId);
    selectors.set([0,quads],2*i);
    return {id:instanceId,sourceGroup,sourceComplete:false,physicalConnections:null,materialVolume:null};
  });
  const placements=doc.instances.map(r=>r.transform);
  return {key:id,kind:'tipReturn105',label:'105 族双端回脚',carrier:true,
    definitions:[{id,offset:0,rows,quads,bounds,mother,regions:null}],placements,
    sourceGroups:records.map(r=>r.id),parentSourceGroups:records.map(r=>r.sourceGroup),instanceRecords:records,
    instanceBounds:placements.map(()=>bounds),surfaceQuads:placements.map(()=>quads),
    uiEntries:[{first:0,key:id,label:'来源同形族 105',instances:100}],carrierRows,selectors,
    usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
}
export async function tips105Batch(){
  const r=await fetch(new URL('./tips.native.json',import.meta.url));
  if(!r.ok) throw new Error('105 族双端回脚参数读取失败');
  return readTips105Batch(await r.json());
}
