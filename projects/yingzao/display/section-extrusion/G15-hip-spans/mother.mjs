import {makeSectionSweep} from '../G13-ring-spans/mother.mjs';

const unit=8;
const hipId='source001/eave-hip';
const sideCount=4;

function HipSpan({shortSide,fullSide},{frames,rulingDiagonal}){
  const profile=[[shortSide,fullSide],[0,fullSide],[0,0],[fullSide,0]];
  const centroid=[0,1].map(axis=>profile.reduce((sum,p)=>sum+p[axis],0)/sideCount);
  const centers=frames.map(row=>row.slice(0,3).map(value=>value/unit));
  const rings=frames.map((frame,i)=>profile.map(([side,up])=>{
    const u=(side-centroid[0])/unit,v=(up-centroid[1])/unit;
    return centers[i].map((coordinate,j)=>coordinate+u*frame[3+j]+v*frame[6+j]);
  }));
  return makeSectionSweep(rings,centers,rulingDiagonal,[[0,-1],[rings.length-1,1]]);
}

export function readHipSpans(doc){
  const pair=doc.schema==='kaopu.001-hip-trapezoid-pair/1';
  if((!pair&&doc.schema!=='kaopu.001-hip-trapezoid-span/1')||doc.sourceComplete!==true||
    !(doc.fullSide>doc.shortSide&&doc.shortSide>0)||doc.definitions.length!==2)
    throw Error('檐角斜材原生格式不一致');
  return doc.definitions.map((item,segment)=>{
    const {sourceGroup,sourcePrototype,pose,sourceResidual,frames,rulingDiagonal}=item;
    if((pair?(sourceGroup!==1256||item.segment!==segment):![1255,9239].includes(sourceGroup))||pose.length!==16||!pose.every(Number.isFinite)||
      !(sourceResidual>=0&&sourceResidual<doc.tolerance)||frames.length!==31||
      frames.some(row=>row.length!==9||!row.every(Number.isFinite))||
      rulingDiagonal.length!==frames.length-1||rulingDiagonal.some(b=>!Number.isInteger(b)||b<0||b>=1<<sideCount))
      throw Error('檐角斜材来源或参考架不一致');
    const mother=HipSpan(doc,item),{rows,bounds}=mother,quads=mother.domains().length;
    const id=hipId+'/'+sourcePrototype+(pair?'/'+segment:'');
    const carrierRows=new Float32Array(4096);
    carrierRows.set(rows.flat());
    return {key:id,kind:'hipTrapezoidSpan',label:'檐角梯形截面斜材',carrier:true,
      definitions:[{id,offset:0,rows,mother,quads,bounds,regions:null}],
      placements:[pose.map((v,i)=>i<12&&i%4!==3?v*unit:v)],sourceGroups:[sourceGroup],
      parentSourceGroups:[sourceGroup],instanceBounds:[bounds],surfaceQuads:[quads],
      instanceRecords:[{id:'source001/'+sourceGroup+(pair?'/hip/'+segment:''),sourceGroup,sourcePrototype,sourceComplete:true,physicalConnections:null,materialVolume:null}],
      uiEntries:[{first:0,key:id,label:'来源同形族 '+sourcePrototype,instances:1}],
      carrierRows,selectors:Float32Array.of(0,quads),usedDefinitionRows:rows.length,
      definitionVariableBytes:16*rows.length,vertexCapacity:6*quads};
  });
}

export async function hipSpanBatches(){
  const response=await fetch(new URL('./spans.native.json',import.meta.url));
  if(!response.ok)throw Error('檐角斜材原生读取失败');
  return readHipSpans(await response.json());
}
