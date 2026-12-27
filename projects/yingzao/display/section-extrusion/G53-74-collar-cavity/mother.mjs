import {taperedSideCharts} from '../G48-74-tapered-sides/mother.mjs';

const centre=119.89008;
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const bellySections=[
  [[60.6,10.08928,3.60003],[61.60849,6.10695,2.49417],[62.57373,2.00461,1.90719],[63.01093,0,1.87884]],
  [[65.74286,10.77806,4.28574],[66.40242,6.74897,3.13336],[67.02386,2.6006,2.50052],[67.37882,0,2.43665]],
];

export function collarCavityCharts(unit=1){
  const charts=[];
  const addBoth=q=>charts.push(q,q.toReversed());
  for(const [x,dir] of [[-30,1],[-20,-1]])for(const [a,b,c,d] of [[41,51,0,2],[42,50,2,4]]){
    const wall=[[x,a,c],[x,b,c],[x,b,d],[x,a,d]];
    charts.push(dir>0?wall:wall.toReversed());
  }
  const base=taperedSideCharts();
  const [high43,low36,lower60]=base[1];
  const upper43=[high43[0],34.30358,37.80001],upper36=[low36[0],35.22194,36];
  const shoulder65=[bellySections[1][0][0],35.22194,4.28574], shoulder72=[72.6,34.30358,4.80002];
  const point=([x,half,z])=>[x,46-half,z];
  for(const sx of [-1,1])for(const sy of [-1,1]){
    const reflect=([x,y,z])=>[sx<0?x:2*centre-x,sy<0?y:92-y,z];
    for(const [a,b,c] of [[lower60,shoulder65,shoulder72],[upper43,upper36,high43]])
      addBoth([a,b,c,c].map(reflect));
    for(let i=1;i<bellySections[0].length;i++){
      const [a,b]=bellySections[0].slice(i-1,i+1),[d,c]=bellySections[1].slice(i-1,i+1);
      addBoth([a,b,c,d].map(point).map(reflect));
    }
    const mouth=sy<0?43.5:48.5;
    const lip=[[48.6,mouth,0],[48.6,46,0],[56.73223,46,1.118394],[56.73223,46,1.118394]];
    addBoth(lip.map(([x,y,z])=>[sx<0?x:2*centre-x,y,z]));
  }
  return charts.map(q=>q.map(p=>p.map(n=>n*unit)));
}

export async function collarCavity74Batch(){
  const [r,s]=await Promise.all([
    fetch(new URL('../F02-lower/lower-wings.native.json',import.meta.url)),
    fetch(new URL('./support.native.json',import.meta.url)),
  ]);
  if(!r.ok||!s.ok)throw Error('74 collar cavity requires source identity and proof');
  const d=(await r.json()).definitions.find(x=>x.sourcePrototype===74),proof=await s.json();
  if(proof.schema!=='kaopu.001-collar-cavity74-source/1'||!proof.passed)throw Error('74 collar cavity is unverified');
  const generated=collarCavityCharts(d.unit);
  const charts=proof.verifiedCharts.map(i=>generated[i]),quads=charts.length;
  const rows=[[44,0,0,0],...charts.flatMap(([a,b,c,d])=>[[...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d]])];
  const bounds={min:[0,1,2].map(i=>Math.min(...charts.flatMap(q=>q.map(p=>p[i])))),
    max:[0,1,2].map(i=>Math.max(...charts.flatMap(q=>q.map(p=>p[i]))))};
  const mother={regions:null,bounds,domains:()=>charts.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)}))};
  const key='source001/upper-wing-collar-cavity/74';
  const placements=d.instances.map(r=>r.transform),parents=d.instances.map(r=>r.sourceGroup);
  const carrierRows=new Float32Array(4096);carrierRows.set(rows.flat());
  const instanceRecords=parents.map(sourceGroup=>({id:key+'/'+sourceGroup,sourceGroup,sourceComplete:false,
    physicalConnections:null,materialVolume:null}));
  return {kind:'collarCavity74',key,label:'下檐 74 族托底凹口与端部翼裙 · 局部',carrier:true,placements,instanceRecords,
    definitions:[{id:key,offset:0,rows,mother,quads,bounds,regions:null}],sourceGroups:instanceRecords.map(r=>r.id),
    parentSourceGroups:parents,instanceBounds:parents.map(()=>bounds),surfaceQuads:parents.map(()=>quads),
    uiEntries:[{first:0,key,label:'来源 74 · 托底凹口与端部翼裙',instances:parents.length}],
    carrierRows,selectors:new Float32Array(parents.flatMap(()=>[0,quads])),usedDefinitionRows:rows.length,
    definitionVariableBytes:rows.length*16,vertexCapacity:6*quads};
}
