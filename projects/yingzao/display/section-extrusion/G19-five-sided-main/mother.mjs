import {packSectionDomains} from '../G13-ring-spans/mother.mjs';

const localScale=8;
const endCap=[[0,1,2],[0,2,4],[2,3,4]];
const coupledCap=[[0,1,4],[1,2,4],[2,3,4]];

export function PentagonalSpine(profile,{frames,rulingDiagonal,spanFirstAtSecondEdges,pairedCapStations=[],coupled=false}){
  const rings=frames.map(frame=>profile.map(([side,up])=>[0,1,2].map(axis=>
    (frame[axis]+side*frame[3+axis]+up*frame[6+axis])/localScale)));
  const extendedEdges=new Set(spanFirstAtSecondEdges);
  const domains=[];
  for(let station=0;station<rings.length-1;station++){
    const near=rings[station];
    near.forEach((a,edge)=>{
      if(station===1&&extendedEdges.has(edge))return;
      const far=rings[station===0&&extendedEdges.has(edge)?station+2:station+1];
      const j=(edge+1)%near.length;
      const b=near[j],c=far[j],d=far[edge];
      domains.push(rulingDiagonal[station]&(1<<edge)?[a,b,c,d]:[b,c,d,a]);
    });
  }
  for(const [ring,sign] of [[rings[0],-1],...pairedCapStations.flatMap(i=>[[rings[i],-1],[rings[i],1]]),[rings.at(-1),1]]){
    for(const [i,j,k] of coupled?coupledCap:endCap){
      const a=ring[i],b=ring[j],c=ring[k];
      domains.push(sign>0?[a,b,c,a]:[a,c,b,a]);
    }
  }
  return packSectionDomains(domains,rings.flat());
}

export function readSpineBatches(doc){
  const doubleSpan=doc.schema==='kaopu.001-five-sided-eave-span/1';
  const coupled=doc.schema==='kaopu.001-five-sided-coupled-rail/1';
  if((!doubleSpan&&!coupled&&doc.schema!=='kaopu.001-five-sided-eave-spine/1')||doc.definitions.length!==(doubleSpan?2:4)||doc.profile.length!==5||
      doc.profile.some(p=>p.length!==2||!p.every(Number.isFinite)))throw Error('五边檐缘长件来源范围不一致');
  return doc.definitions.map(item=>{
    const {sourceGroup,sourcePrototype,pose,sourceResidual,frames,rulingDiagonal,spanFirstAtSecondEdges,pairedCapStations=[]}=item;
    if(!(coupled?[209,210].includes(sourcePrototype):(doubleSpan?[1265,1266]:[1,2,10474,10487]).includes(sourceGroup))||pose.length!==16||!pose.every(Number.isFinite)||
      !(sourceResidual>=0&&sourceResidual<=doc.tolerance)||frames.length!==(doubleSpan?49:24)||pairedCapStations.length!==(doubleSpan?1:0)||
      pairedCapStations.some(i=>i!==24)||
       frames.some(row=>row.length!==9||!row.every(Number.isFinite))||rulingDiagonal.length!==frames.length-1||
       rulingDiagonal.some(mask=>!Number.isInteger(mask)||mask<0||mask>=1<<5)||
       spanFirstAtSecondEdges.some(i=>i!==1&&i!==4))throw Error('五边檐缘长件来源超出核验');
    const mother=PentagonalSpine(doc.profile,{...item,coupled}),id='source001/five-sided-spine/'+sourceGroup;
    const {rows,bounds}=mother,quads=mother.domains().length,carrierRows=new Float32Array(4096);
    carrierRows.set(rows.flat());
    return {key:id,kind:coupled?'coupledSpine':sourcePrototype===1?'fiveSidedSpine':'fiveSidedSpineBranch',label:'五边截面檐缘长件',carrier:true,
      definitions:[{id,offset:0,rows,mother,quads,bounds,regions:null}],
      placements:[pose.map((value,i)=>i<12&&i%4!==3?value*localScale:value)],sourceGroups:[id],parentSourceGroups:[sourceGroup],
      instanceBounds:[bounds],surfaceQuads:[quads],instanceRecords:[{id,sourceGroup,sourcePrototype,sourceComplete:sourcePrototype===1,
        physicalConnections:null,materialVolume:null}],uiEntries:[{first:0,key:id,label:'来源同形族 '+sourcePrototype,instances:1}],
      carrierRows,selectors:Float32Array.of(0,quads),usedDefinitionRows:rows.length,
      definitionVariableBytes:rows.length*16,vertexCapacity:6*quads};
  });
}

export async function spineBatches(){
  const response=await fetch(new URL('./spine.native.json',import.meta.url));
  if(!response.ok)throw Error('五边檐缘长件原生读取失败');
  const doc=await response.json();
  return readSpineBatches(doc);
}
