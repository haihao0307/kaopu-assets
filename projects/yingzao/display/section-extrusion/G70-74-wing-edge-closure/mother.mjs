import {LowerWingBoundary} from '../F02-lower/mother.mjs';

const symmetry=119.89008;
const uv=[[0,0],[1,0],[1,1],[0,1]];
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const edge=[[52.6,37.4,5.362947],[51.457145,38.257123,4.596788],[57.171432,36.943853,3.142871]];
const tip=[[22.457142,38.428551,25.051473],[22.457142,38.665804,27.00002],[19.6,41,21]];
const pocket=[[51.457145,39.086721,1.714278],[54.573135,42.0131,1.093241],[52.6,38.321414,2]];
const upper=[[24.040365,38.18874,28.38534],tip[1],[23.6,37.4,25.726739]];
const post=[[54.573135,42.0131,1.093241],[60.206846,46,1.539226],[59.849282,44.816356,1.543916]];

export function wingEdge74Charts(unit=1){
  const charts=[];
  const add=q=>charts.push(q,q.toReversed());
  for(const sx of [-1,1])for(const sy of [-1,1]){
    const reflect=([x,y,z])=>[sx<0?x:2*symmetry-x,sy<0?y:92-y,z];
    for(const [a,b,c] of [edge,tip,pocket,upper,post])add([a,b,c,c].map(reflect));
  }
  const near=[30,31,32,34,35,36],both=[...near,...near.map(i=>i+38)];
  const wing=LowerWingBoundary(1,both);
  for(const domain of wing.domains())for(const x0 of [0,9]){
    const strip=uv.map(p=>domain.position(...p)).map(([x,y,z])=>[x0+x/10,y,z]);
    add(strip);
  }
  return charts.map(q=>q.map(p=>p.map(n=>n*unit)));
}

export async function wingEdges74Batch(){
  const [r,s]=await Promise.all([
    fetch(new URL('../F02-lower/lower-wings.native.json',import.meta.url)),
    fetch(new URL('./support.native.json',import.meta.url)),
  ]);
  if(!r.ok||!s.ok)throw Error('74 wing edges require source identity and proof');
  const d=(await r.json()).definitions.find(x=>x.sourcePrototype===74),proof=await s.json();
  if(proof.schema!=='kaopu.001-wing-edges74-source/1'||!proof.passed)throw Error('74 wing edges are unverified');
  const generated=wingEdge74Charts(d.unit);
  const charts=proof.verifiedCharts.map(i=>generated[i]),quads=charts.length;
  const rows=[[44,0,0,0],...charts.flatMap(([a,b,c,d])=>[[...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d]])];
  const bounds={min:[0,1,2].map(i=>Math.min(...charts.flatMap(q=>q.map(p=>p[i])))),
    max:[0,1,2].map(i=>Math.max(...charts.flatMap(q=>q.map(p=>p[i]))))};
  const mother={regions:null,bounds,domains:()=>charts.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)}))};
  const key='source001/upper-wing-edges/74';
  const placements=d.instances.map(r=>r.transform),parents=d.instances.map(r=>r.sourceGroup);
  const carrierRows=new Float32Array(4096);carrierRows.set(rows.flat());
  const instanceRecords=parents.map(sourceGroup=>({id:key+'/'+sourceGroup,sourceGroup,sourceComplete:false,
    physicalConnections:null,materialVolume:null}));
  return {kind:'wingEdges74',key,label:'下檐 74 族两侧翼缘及转角 · 局部',carrier:true,placements,instanceRecords,
    definitions:[{id:key,offset:0,rows,mother,quads,bounds,regions:null}],sourceGroups:instanceRecords.map(r=>r.id),
    parentSourceGroups:parents,instanceBounds:parents.map(()=>bounds),surfaceQuads:parents.map(()=>quads),
    uiEntries:[{first:0,key,label:'来源 74 · 两侧翼缘及转角',instances:parents.length}],
    carrierRows,selectors:new Float32Array(placements.flatMap(()=>[0,quads])),usedDefinitionRows:rows.length,
    definitionVariableBytes:rows.length*16,vertexCapacity:6*quads};
}
