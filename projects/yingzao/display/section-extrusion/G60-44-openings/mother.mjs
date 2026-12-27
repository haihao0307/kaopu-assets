import {shoulderRise} from '../G43-longitudinal-band-cheeks/mother.mjs';
import {profileExtrusion} from '../../../r48/profile-extrusion.mjs';

const identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const uv=[[0,0],[1,0],[1,1],[0,1]];
const datum=-.0226;
const slope=(27.10643-5.2631)/60;
const top=x=>5.2631+x*slope;
const bottom=x=>-10.70002+x*slope;
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);

export function opening44Charts(unit=1){
  const charts=[];
  const add=q=>charts.push(q,q.toReversed());
  const zAt=(a,b,c,d,z)=>add([[a,c,z],[b,c,z],[b,d,z],[a,d,z]]);
  const xAt=(x,a,b,c,d)=>add([[x,a,c],[x,b,c],[x,b,d],[x,a,d]]);
  zAt(0,10,41,51,15);
  zAt(0,10,42,50,36+datum);
  for(const [a,b] of [[41,43],[49,51]])zAt(-31,-19,a,b,-6+datum);
  for(const [a,b] of [[41,42],[50,51]]){
    for(const [x,X] of [[30,40],[60,70]]){
      zAt(x,X,a,b,15.00417);
      for(const x0 of [x,X])xAt(x0,a,b,bottom(x0),15.00417);
    }
    for(const z of [-6,0])zAt(0,10,a,b,z);
  }
  for(const [edge,depth] of [[-31.5,2],[-18.5,2]])xAt(edge,41,51,datum,datum+depth);
  xAt(90,41,51,bottom(90),23.88524);
  zAt(0,10,12,41,0);
  zAt(0,10,51,80,0);
  const returnArc=shoulderRise().map(([x,z])=>[-19+x,z-27+datum]);
  const lowProfile=[[-31,-6+datum],...returnArc,[-17,top(-17)]]
    .map(p=>p.map(x=>Math.round(x*1e7)/1e7));
  for(const section of profileExtrusion({axis:1,range:[43,49],outline:lowProfile},identity))
    if(section.kind==='cap')add(uv.map(p=>section.position(...p)));
  return charts.map(q=>q.map(p=>p.map(n=>n*unit)));
}

export async function openings44Batch(){
  const [r,s]=await Promise.all([
    fetch(new URL('../F02-lower/lower-wings.native.json',import.meta.url)),
    fetch(new URL('./support.native.json',import.meta.url)),
  ]);
  if(!r.ok||!s.ok)throw Error('44 internal openings require source identity and proof');
  const d=(await r.json()).definitions.find(x=>x.sourcePrototype===44),proof=await s.json();
  if(proof.schema!=='kaopu.001-openings44-source/1'||!proof.passed)throw Error('44 internal openings are unverified');
  const generated=opening44Charts(d.unit);
  const charts=proof.verifiedCharts.map(i=>generated[i]),quads=charts.length;
  const rows=[[44,0,0,0],...charts.flatMap(([a,b,c,d])=>[[...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d]])];
  const bounds={min:[0,1,2].map(i=>Math.min(...charts.flatMap(q=>q.map(p=>p[i])))),
    max:[0,1,2].map(i=>Math.max(...charts.flatMap(q=>q.map(p=>p[i]))))};
  const mother={regions:null,bounds,domains:()=>charts.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)}))};
  const key='source001/openings/44';
  const placements=d.instances.map(r=>r.transform),parents=d.instances.map(r=>r.sourceGroup);
  const carrierRows=new Float32Array(4096);carrierRows.set(rows.flat());
  const instanceRecords=parents.map(sourceGroup=>({id:key+'/'+sourceGroup,sourceGroup,sourceComplete:false,
    physicalConnections:null,materialVolume:null}));
  return {kind:'openings44',key,label:'下檐 44 族净空、槽底与圆肩 · 局部',carrier:true,placements,instanceRecords,
    definitions:[{id:key,offset:0,rows,mother,quads,bounds,regions:null}],sourceGroups:instanceRecords.map(r=>r.id),
    parentSourceGroups:parents,instanceBounds:parents.map(()=>bounds),surfaceQuads:parents.map(()=>quads),
    uiEntries:[{first:0,key,label:'来源 44 · 净空、槽底与圆肩',instances:parents.length}],
    carrierRows,selectors:new Float32Array(placements.flatMap(()=>[0,quads])),usedDefinitionRows:rows.length,
    definitionVariableBytes:rows.length*16,vertexCapacity:6*quads};
}
