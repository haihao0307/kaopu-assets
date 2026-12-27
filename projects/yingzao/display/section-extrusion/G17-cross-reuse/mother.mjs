import {point} from '../../../r19/frame.mjs';
import {intermediateCarrierType} from '../G01-middle/mother.mjs';
import {bandCrossingBatch} from '../G11-bands/mother.mjs';
import {bandUndersideBatch} from '../G15-bands/mother.mjs';
import {bandRidgeReturnBatch} from '../G16-band-ridges/mother.mjs';

const unit=.3937008;
const uv=[[0,0],[1,0],[1,1],[0,1]];
function seatMother(doc,templates){
  const domains=doc.charts.map(r=>{
    const d=templates.get(r.template)?.[r.chart];
    if(!d)throw Error('Missing bound seat chart');
    return d;
  });
  const charts=domains.map(d=>uv.map(q=>d.position(...q)));
  const min=[0,1,2].map(i=>Math.min(...charts.flat().map(p=>p[i])));
  const max=[0,1,2].map(i=>Math.max(...charts.flat().map(p=>p[i])));
  return {bounds:{min,max},regions:null,domains:()=>domains,
    position(){throw new Error('Partial seat transfer scope');},
    rows:[[intermediateCarrierType,0,0,0],...charts.flatMap(([a,b,c,d])=>[
      [...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d],
    ])]};
}
export function readBandSeatReuseBatch(doc,prior,templates){
  if(doc.schema!=='kaopu.001-band-seat-transfer/1'||doc.sourceComplete!==false||doc.groups.length!==4) {
    throw new Error('Unexpected band seat transfer scope');
  }
  const b={key:'source001/reused-band-seats',kind:'bandSeatReuse',label:'223/231 共用交叉座口',carrier:true,
    definitions:[],placements:[],sourceGroups:[],parentSourceGroups:[],instanceBounds:[],surfaceQuads:[],
    uiEntries:[],instanceRecords:[]};
  const rows=[],selectors=[];
  for(const g of doc.groups){
    const id=`reused-band-seats/${g.prototype}/${g.seat}`;
    const mother=seatMother(g,templates),offset=rows.length,quads=mother.domains().length;
    b.definitions.push({id,offset,rows:mother.rows,mother,quads,bounds:mother.bounds,regions:null});
    b.uiEntries.push({first:b.placements.length,key:id,label:`来源族 ${g.prototype} · 交叉座 ${g.seat+1}`,
      instances:g.expectedParents});
    rows.push(...mother.rows);
    const before=b.placements.length;
    for(const [i,r] of prior.instanceRecords.entries()){
      if(r.sourcePrototype!==g.prototype)continue;
      const p=prior.placements[i],shift=[(g.station-doc.referenceStation)*unit,0,0];
      const id=`source001/${r.sourceGroup}/reused-band-seat/${g.seat}`;
      b.placements.push([...p.slice(0,12),...point(p,shift),1]);
      b.sourceGroups.push(id);
      b.parentSourceGroups.push(r.sourceGroup);
      b.instanceBounds.push(mother.bounds);
      b.surfaceQuads.push(quads);
      b.instanceRecords.push({id,sourceGroup:r.sourceGroup,sourcePrototype:g.prototype,seat:g.seat,
        sourceComplete:false,physicalConnections:null,materialVolume:null});
      selectors.push(offset,quads);
    }
    if(b.placements.length-before!==g.expectedParents)throw Error('Band seat identity changed');
  }
  if(b.placements.length!==96||new Set(b.sourceGroups).size!==96||new Set(b.parentSourceGroups).size!==48)throw Error('Wrong band seat identity scope');
  b.selectors=new Float32Array(selectors);
  b.carrierRows=new Float32Array(4096);
  b.carrierRows.set(rows.flat());
  b.usedDefinitionRows=rows.length;
  b.definitionVariableBytes=rows.length*16;
  b.vertexCapacity=6*Math.max(...b.surfaceQuads);
  return b;
}
export async function bandSeatReuseBatch(){
  const response=await fetch(new URL('./selection.native.json',import.meta.url));
  if(!response.ok)throw new Error('Verified band seat transfer table unavailable');
  const [prior,under,ridge]=await Promise.all([bandCrossingBatch(),bandUndersideBatch(),bandRidgeReturnBatch()]);
  const templates=new Map([under,ridge].map(b=>[b.kind,b.definitions[0].mother.domains()]));
  return readBandSeatReuseBatch(await response.json(),prior,templates);
}
