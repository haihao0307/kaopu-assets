import {LowerWingBoundary} from '../F02-lower/mother.mjs';

const symmetry=119.89008;
const uv=[[0,0],[1,0],[1,1],[0,1]];
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const outer=[ [24.04037,38.18874,28.38534],[28.17143,36.94385,32],[31.6,35.91072,33.6],
  [59.6,33.5,40.6],[62.45715,33.5,41] ];
const inner=[ [28.17143,35.85713,28.42772],[31.6,34.7,29.50813],[36.74286,33.92858,31.1287],
  [59.6,32,34.23486],[62.45715,32,34.50494] ];
const cavity=[ [48.6,41,0],[54.573135,42.0131,1.093241],[51.45715,39.08672,1.71428],
  [58.540829,40.817455,2.085143],[59.84928,44.81636,1.54392] ];

export function crownReturns74Charts(unit=1){
  const charts=[];
  const add=q=>charts.push(q,q.toReversed());
  const joins=[
    [outer[2],inner[1],inner[2]],[outer[4],outer[3],inner[4]],[outer[3],inner[4],inner[3]],
    [outer[1],outer[0],inner[0]],[outer[2],outer[1],inner[1]],
    [cavity[1],cavity[4],cavity[3]],[cavity[0],cavity[1],cavity[2]],
  ];
  for(const sx of [-1,1])for(const sy of [-1,1]){
    const reflect=([x,y,z])=>[sx<0?x:2*symmetry-x,sy<0?y:92-y,z];
    for(const [a,b,c] of joins)add([a,b,c,c].map(reflect));
  }
  const original=LowerWingBoundary(1,Array.from({length:76},(_,i)=>i));
  for(const domain of original.domains())charts.push(uv.map(p=>domain.position(...p)));
  return charts.map(q=>q.map(p=>p.map(n=>n*unit)));
}

export async function crownReturns74Batch(){
  const [r,s]=await Promise.all([
    fetch(new URL('../F02-lower/lower-wings.native.json',import.meta.url)),
    fetch(new URL('./support.native.json',import.meta.url)),
  ]);
  if(!r.ok||!s.ok)throw Error('74 crown returns require source identity and proof');
  const d=(await r.json()).definitions.find(x=>x.sourcePrototype===74),proof=await s.json();
  if(proof.schema!=='kaopu.001-crown-returns74-source/1'||!proof.passed)throw Error('74 crown returns are unverified');
  const generated=crownReturns74Charts(d.unit);
  const charts=proof.verifiedCharts.map(i=>generated[i]),quads=charts.length;
  const rows=[[44,0,0,0],...charts.flatMap(([a,b,c,d])=>[[...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d]])];
  const bounds={min:[0,1,2].map(i=>Math.min(...charts.flatMap(q=>q.map(p=>p[i])))),
    max:[0,1,2].map(i=>Math.max(...charts.flatMap(q=>q.map(p=>p[i]))))};
  const mother={regions:null,bounds,domains:()=>charts.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)}))};
  const key='source001/crown-apron-returns/74';
  const placements=d.instances.map(r=>r.transform),parents=d.instances.map(r=>r.sourceGroup);
  const carrierRows=new Float32Array(4096);carrierRows.set(rows.flat());
  const instanceRecords=parents.map(sourceGroup=>({id:key+'/'+sourceGroup,sourceGroup,sourceComplete:false,
    physicalConnections:null,materialVolume:null}));
  return {kind:'crownReturns74',key,label:'下檐 74 族顶翼转接和内腹 · 局部',carrier:true,placements,instanceRecords,
    definitions:[{id:key,offset:0,rows,mother,quads,bounds,regions:null}],sourceGroups:instanceRecords.map(r=>r.id),
    parentSourceGroups:parents,instanceBounds:parents.map(()=>bounds),surfaceQuads:parents.map(()=>quads),
    uiEntries:[{first:0,key,label:'来源 74 · 顶翼转接及内腹',instances:parents.length}],
    carrierRows,selectors:new Float32Array(placements.flatMap(()=>[0,quads])),usedDefinitionRows:rows.length,
    definitionVariableBytes:rows.length*16,vertexCapacity:6*quads};
}
