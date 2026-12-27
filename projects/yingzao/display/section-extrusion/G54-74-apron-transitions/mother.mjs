import {taperedSideCharts} from '../G48-74-tapered-sides/mother.mjs';

const centre=119.89008;
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const rowsOfRadius=[
  [[72.6,11.69642,4.80002],[73.06037,7.64069,3.63268],[73.49252,3.46695,2.98568],[73.81836,0,2.89014]],
  [[77.17146,11.92604,5.14288],[77.44352,7.8608,3.96143],[77.6916,3.67785,3.30061],[77.88279,0,3.18793]],
];

export function apronTransitionCharts(unit=1){
  const charts=[];
  const emit=q=>charts.push(q,q.toReversed());
  const base=taperedSideCharts();
  const [station43,station36]=base[1];
  const [,lip52,lip57]=base[2];
  const [,foot91,foot108]=base[3];
  const [,low65]=base[4];
  const [apron88]=base[6];
  const vertex=([x,w,z])=>[x,46-w,z];
  const joins=[[[station36[0],35.22194,36],station36,station43],
    [low65,vertex(rowsOfRadius[0][0]),vertex(rowsOfRadius[1][0])],
    [lip57,lip52,[60.6,35.910724,3.600025]],
    [foot91,apron88,foot108],
    [[48.6,41,0],[48.6,43.5,0],[54.573135,42.0131,1.093241]]];
  for(const sx of [-1,1])for(const sy of [-1,1]){
    const reflect=([x,y,z])=>[sx<0?x:2*centre-x,sy<0?y:92-y,z];
    for(const [a,b,c] of joins)emit([a,b,c,c].map(reflect));
    for(let j=1;j<rowsOfRadius[0].length;j++){
      const [a,b]=rowsOfRadius[0].slice(j-1,j+1),[d,c]=rowsOfRadius[1].slice(j-1,j+1);
      emit([a,b,c,d].map(vertex).map(reflect));
    }
  }
  const slot=204.18016;
  emit([[slot,41,2],[slot+1.5,41,2],[slot+1.5,51,2],[slot,51,2]]);
  return charts.map(q=>q.map(p=>p.map(n=>n*unit)));
}

export async function apronTransition74Batch(){
  const [r,s]=await Promise.all([
    fetch(new URL('../F02-lower/lower-wings.native.json',import.meta.url)),
    fetch(new URL('./support.native.json',import.meta.url)),
  ]);
  if(!r.ok||!s.ok)throw Error('74 apron transitions require source identity and proof');
  const d=(await r.json()).definitions.find(x=>x.sourcePrototype===74),proof=await s.json();
  if(proof.schema!=='kaopu.001-apron-transition74-source/1'||!proof.passed)throw Error('74 apron transitions are unverified');
  const generated=apronTransitionCharts(d.unit);
  const charts=proof.verifiedCharts.map(i=>generated[i]),quads=charts.length;
  const rows=[[44,0,0,0],...charts.flatMap(([a,b,c,d])=>[[...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d]])];
  const bounds={min:[0,1,2].map(i=>Math.min(...charts.flatMap(q=>q.map(p=>p[i])))),
    max:[0,1,2].map(i=>Math.max(...charts.flatMap(q=>q.map(p=>p[i]))))};
  const mother={regions:null,bounds,domains:()=>charts.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)}))};
  const key='source001/upper-wing-apron-transitions/74';
  const placements=d.instances.map(r=>r.transform),parents=d.instances.map(r=>r.sourceGroup);
  const carrierRows=new Float32Array(4096);carrierRows.set(rows.flat());
  const instanceRecords=parents.map(sourceGroup=>({id:key+'/'+sourceGroup,sourceGroup,sourceComplete:false,
    physicalConnections:null,materialVolume:null}));
  return {kind:'apronTransition74',key,label:'下檐 74 族外翼裙与槽底 · 局部',carrier:true,placements,instanceRecords,
    definitions:[{id:key,offset:0,rows,mother,quads,bounds,regions:null}],sourceGroups:instanceRecords.map(r=>r.id),
    parentSourceGroups:parents,instanceBounds:parents.map(()=>bounds),surfaceQuads:parents.map(()=>quads),
    uiEntries:[{first:0,key,label:'来源 74 · 外翼裙与槽底',instances:parents.length}],
    carrierRows,selectors:new Float32Array(placements.flatMap(()=>[0,quads])),usedDefinitionRows:rows.length,
    definitionVariableBytes:rows.length*16,vertexCapacity:6*quads};
}
