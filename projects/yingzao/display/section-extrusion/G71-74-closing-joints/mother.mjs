import {wingEdge74Charts} from '../G70-74-wing-edge-closure/mother.mjs';

const symmetry=119.89008;
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);

export function closingJoint74Charts(unit=1){
  const stock=wingEdge74Charts();
  const [,edge]=stock[0],[rim,lead]=stock[2],[toe,,seat]=stock[4],[,,tip]=stock[6];
  const joins=[[edge,toe,seat],[lead,rim,tip]];
  const charts=[];
  for(const sx of [-1,1])for(const sy of [-1,1]){
    const posed=([x,y,z])=>[sx<0?x:2*symmetry-x,sy<0?y:92-y,z].map(n=>n*unit);
    for(const [a,b,c] of joins){
      const q=[a,b,c,c].map(posed);
      charts.push(q,q.toReversed());
    }
  }
  return charts;
}

export async function closingJoints74Batch(){
  const [r,s]=await Promise.all([
    fetch(new URL('../F02-lower/lower-wings.native.json',import.meta.url)),
    fetch(new URL('./support.native.json',import.meta.url)),
  ]);
  if(!r.ok||!s.ok)throw Error('74 closing joints require source identity and proof');
  const d=(await r.json()).definitions.find(x=>x.sourcePrototype===74),proof=await s.json();
  if(proof.schema!=='kaopu.001-closing-joints74-source/1'||!proof.passed)throw Error('74 closing joints are unverified');
  const generated=closingJoint74Charts(d.unit);
  const charts=proof.verifiedCharts.map(i=>generated[i]),quads=charts.length;
  const rows=[[44,0,0,0],...charts.flatMap(([a,b,c,d])=>[[...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d]])];
  const bounds={min:[0,1,2].map(i=>Math.min(...charts.flatMap(q=>q.map(p=>p[i])))),
    max:[0,1,2].map(i=>Math.max(...charts.flatMap(q=>q.map(p=>p[i]))))};
  const mother={regions:null,bounds,domains:()=>charts.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)}))};
  const key='source001/upper-closing-joints/74';
  const placements=d.instances.map(r=>r.transform),parents=d.instances.map(r=>r.sourceGroup);
  const carrierRows=new Float32Array(4096);carrierRows.set(rows.flat());
  const instanceRecords=parents.map(sourceGroup=>({id:key+'/'+sourceGroup,sourceGroup,sourceComplete:false,
    physicalConnections:null,materialVolume:null}));
  return {kind:'closingJoints74',key,label:'下檐 74 族翼端收口 · 局部',carrier:true,placements,instanceRecords,
    definitions:[{id:key,offset:0,rows,mother,quads,bounds,regions:null}],sourceGroups:instanceRecords.map(r=>r.id),
    parentSourceGroups:parents,instanceBounds:parents.map(()=>bounds),surfaceQuads:parents.map(()=>quads),
    uiEntries:[{first:0,key,label:'来源 74 · 翼端收口',instances:parents.length}],
    carrierRows,selectors:new Float32Array(placements.flatMap(()=>[0,quads])),usedDefinitionRows:rows.length,
    definitionVariableBytes:rows.length*16,vertexCapacity:6*quads};
}
