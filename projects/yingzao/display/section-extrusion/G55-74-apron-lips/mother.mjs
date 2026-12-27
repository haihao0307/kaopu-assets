import {taperedSideCharts} from '../G48-74-tapered-sides/mother.mjs';

const centre=119.89008;
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const lip=[54.573135,42.0131,1.093241];
const mouth=[48.6,43.5,0];
const nose=[56.73223,46,1.118394];
const firstApron=[[52.6,38.321414,2],[57.17143,36.94385,3.14287],[60.6,35.91072,3.60003]];
const secondApron=[lip,[58.540829,40.817455,2.085143],[61.608495,39.893041,2.494165]];

export function apronLipCharts(unit=1){
  const charts=[];
  const add=q=>charts.push(q,q.toReversed());
  const base=taperedSideCharts();
  const [,outside36]=base[1], [outside31,,lip57]=base[2], [outside48]=base[4];
  const wide36=[outside36[0],35.221944,36],wide31=[outside31[0],35.910724,33.6];
  const wide43=[43.6,34.303584,37.800011],wide48=[outside48[0],34.073962,39];
  const belly65=[65.742862,35.221944,4.285736];
  const connects=[[lip57,firstApron[2],belly65],[mouth,nose,lip],
    [wide48,wide43,outside48],[wide36,wide31,outside36]];
  for(const sx of [-1,1])for(const sy of [-1,1]){
    const reflect=([x,y,z])=>[sx<0?x:2*centre-x,sy<0?y:92-y,z];
    for(const [a,b,c] of connects)add([a,b,c,c].map(reflect));
    for(let i=1;i<firstApron.length;i++){
      const [a,b]=firstApron.slice(i-1,i+1),[d,c]=secondApron.slice(i-1,i+1);
      add([a,b,c,d].map(reflect));
    }
  }
  return charts.map(q=>q.map(p=>p.map(n=>n*unit)));
}

export async function apronLip74Batch(){
  const [r,s]=await Promise.all([
    fetch(new URL('../F02-lower/lower-wings.native.json',import.meta.url)),
    fetch(new URL('./support.native.json',import.meta.url)),
  ]);
  if(!r.ok||!s.ok)throw Error('74 apron lips require source identity and proof');
  const d=(await r.json()).definitions.find(x=>x.sourcePrototype===74),proof=await s.json();
  if(proof.schema!=='kaopu.001-apron-lip74-source/1'||!proof.passed)throw Error('74 apron lips are unverified');
  const generated=apronLipCharts(d.unit);
  const charts=proof.verifiedCharts.map(i=>generated[i]),quads=charts.length;
  const rows=[[44,0,0,0],...charts.flatMap(([a,b,c,d])=>[[...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d]])];
  const bounds={min:[0,1,2].map(i=>Math.min(...charts.flatMap(q=>q.map(p=>p[i])))),
    max:[0,1,2].map(i=>Math.max(...charts.flatMap(q=>q.map(p=>p[i]))))};
  const mother={regions:null,bounds,domains:()=>charts.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)}))};
  const key='source001/upper-wing-apron-lips/74';
  const placements=d.instances.map(r=>r.transform),parents=d.instances.map(r=>r.sourceGroup);
  const carrierRows=new Float32Array(4096);carrierRows.set(rows.flat());
  const instanceRecords=parents.map(sourceGroup=>({id:key+'/'+sourceGroup,sourceGroup,sourceComplete:false,
    physicalConnections:null,materialVolume:null}));
  return {kind:'apronLip74',key,label:'下檐 74 族外翼裙与出槽口 · 局部',carrier:true,placements,instanceRecords,
    definitions:[{id:key,offset:0,rows,mother,quads,bounds,regions:null}],sourceGroups:instanceRecords.map(r=>r.id),
    parentSourceGroups:parents,instanceBounds:parents.map(()=>bounds),surfaceQuads:parents.map(()=>quads),
    uiEntries:[{first:0,key,label:'来源 74 · 外翼裙与出槽口',instances:parents.length}],
    carrierRows,selectors:new Float32Array(parents.flatMap(()=>[0,quads])),usedDefinitionRows:rows.length,
    definitionVariableBytes:rows.length*16,vertexCapacity:6*quads};
}
