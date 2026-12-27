import {shaped25Charts} from '../G22-shaped25/mother.mjs';
import {packSectionDomains} from '../G13-ring-spans/mother.mjs';

export async function shaped115Batch(){
  const response=await fetch(new URL('./shaped115.native.json',import.meta.url));
  if(!response.ok)throw Error('浅槽承件原生读取失败');
  const doc=await response.json();
  const {sourcePrototype,parameters,alternateRulings,instances}=doc;
  if(doc.schema!=='kaopu.001.shaped-seat/1'||sourcePrototype!==115||instances.length!==8||
    !(parameters.unit>0&&parameters.tail>0&&parameters.length>parameters.tail)||
    alternateRulings.length!==1||alternateRulings[0]!==36)throw Error('浅槽承件参数范围不一致');
  const rulings=new Set(alternateRulings);
  const stations=shaped25Charts(parameters).map(([a,b,c,d],i)=>rulings.has(i)?[b,d,c,a]:[a,b,d,c]);
  const mother=packSectionDomains(stations,stations.flat()),{rows,bounds}=mother,quads=mother.domains().length;
  const carrierRows=new Float32Array(4096),selectors=new Float32Array(instances.length*2);
  carrierRows.set(rows.flat());
  const id='source001/shapedSeat115';
  const records=instances.map(({sourceGroup,sourceFaceResidual,transform},i)=>{
    if(!Number.isInteger(sourceGroup)||!(sourceFaceResidual>=0&&sourceFaceResidual<doc.tolerance)||
      transform.length!==16||!transform.every(Number.isFinite))throw Error('浅槽承件来源姿态不一致');
    selectors.set([0,quads],i*2);
    return {id:'source001/'+sourceGroup,sourceGroup,sourcePrototype,sourceComplete:true,physicalConnections:null,materialVolume:null};
  });
  const ids=records.map(row=>row.sourceGroup);
  return {key:id,kind:'shaped115',label:'长尾浅槽承件',carrier:true,
    definitions:[{id,offset:0,rows,quads,bounds,mother,regions:null}],placements:instances.map(item=>item.transform),
    sourceGroups:ids,parentSourceGroups:ids,instanceBounds:instances.map(()=>bounds),surfaceQuads:instances.map(()=>quads),
    instanceRecords:records,uiEntries:[{first:0,key:id,label:'来源同形族 115',instances:instances.length}],
    carrierRows,selectors,usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
}
