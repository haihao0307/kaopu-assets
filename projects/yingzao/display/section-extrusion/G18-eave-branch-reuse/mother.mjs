import {TaperedRoofBand} from '../F01-roof/mother.mjs';

export function readRoofBranches(doc,roofBands){
  const coupled=doc.schema==='kaopu.001-coupled-eave-branches/1';
  if((!coupled&&doc.schema!=='kaopu.001-eave-branch-reuse/1')||doc.sourceComplete!==false||doc.instances.length!==(coupled?4:49))
    throw Error('檐缘小跨来源数据不一致');
  const b={key:coupled?'source001/coupled-branch':'source001/eave-branch',kind:coupled?'coupledEaveBranch':'eaveBranchReuse',label:'檐缘共用收尾小跨',carrier:true,
    definitions:[],placements:[],sourceGroups:[],parentSourceGroups:[],instanceBounds:[],
    surfaceQuads:[],uiEntries:[],instanceRecords:[]};
  const known=new Map(roofBands.definitions.map(d=>[d.id,d]));
  const lookedUp=new Map(),carrierRows=new Float32Array(4096),selectors=new Float32Array(2*doc.instances.length);
  let offset=0;
  for(const {profile,reusedF01Family,parameters} of doc.definitions){
    const original=reusedF01Family===null?null:known.get('roof-band/'+reusedF01Family);
    if(lookedUp.has(profile)||(!parameters&&!original))throw Error('无法读取檐缘小跨共用母函数');
    const mother=original?.mother??TaperedRoofBand(parameters);
    const {rows,bounds}=mother,quads=mother.domains().length;
    const definition={id:'eave-branch/'+profile,offset,rows,quads,bounds,mother,regions:null};
    lookedUp.set(profile,definition);
    b.definitions.push(definition);
    carrierRows.set(rows.flat(),offset*4);
    offset+=rows.length;
  }
  const seen=new Set();
  for(const [i,row] of doc.instances.entries()){
    const {parentSourceGroup,sourcePrototype,branch,family,transform,sourceFaceResidual}=row;
    const d=lookedUp.get(family),id='source001/'+parentSourceGroup+'/eave-branch/'+branch;
    if(!d||!Number.isInteger(parentSourceGroup)||!Number.isInteger(branch)||seen.has(id)||
      transform.length!==16||!transform.every(Number.isFinite)||!(sourceFaceResidual>=0&&sourceFaceResidual<.00145978516))
      throw Error('檐缘小跨姿态越过来源核验范围');
    seen.add(id);
    b.placements.push(transform);
    b.sourceGroups.push(id);
    b.parentSourceGroups.push(parentSourceGroup);
    b.instanceBounds.push(d.bounds);
    b.surfaceQuads.push(d.quads);
    b.instanceRecords.push({id,sourceGroup:parentSourceGroup,sourcePrototype,branch,sourceComplete:false,
      physicalConnections:null,materialVolume:null});
    selectors.set([d.offset,d.quads],i*2);
  }
  b.uiEntries.push({first:0,key:b.key,label:b.label,instances:b.placements.length});
  return {...b,carrierRows,selectors,usedDefinitionRows:offset,definitionVariableBytes:16*offset,
    vertexCapacity:6*Math.max(...b.surfaceQuads)};
}

export async function eaveBranchBatch(roofBands){
  const response=await fetch(new URL('./branches.native.json',import.meta.url));
  if(!response.ok)throw Error('檐缘小跨原生参数读取失败');
  return readRoofBranches(await response.json(),roofBands);
}
