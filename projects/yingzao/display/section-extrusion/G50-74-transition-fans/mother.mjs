import {taperedSideCharts} from '../G48-74-tapered-sides/mother.mjs';

const symmetry=119.89008;
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const lowered=[77.17146,34.07396,5.14288];
const endRise=[88.6,33.5,5.6];

export function transitionFanCharts(unit=1){
  const base=taperedSideCharts();
  const [high43,high36,low60]=base[1];
  const [high31,low52,low57]=base[2];
  const [high48,low65,low72]=base[4];
  const [high28]=base[5];
  const [inner88,foot91]=base[6];
  const shoulder77=[lowered[0],high48[1],13.79036];
  const shoulder59=[59.6,inner88[1],34.23486];
  const joins=[
    [high48,high43,low65],[inner88,shoulder77,foot91],[shoulder59,low72,shoulder77],
    [high31,high28,low52],[high36,low57,low60],[shoulder77,lowered,endRise],
  ];
  const q=[];
  for(const sx of [-1,1])for(const sy of [-1,1]){
    const reflect=([x,y,z])=>[sx<0?x:2*symmetry-x,sy<0?y:92-y,z].map(n=>n*unit);
    for(const [a,b,c] of joins){
      const chart=[a,b,c,c].map(reflect);
      q.push(sx*sy>0?chart:chart.reverse());
    }
  }
  return q;
}

export async function transitionFan74Batch(){
  const [r,s]=await Promise.all([
    fetch(new URL('../F02-lower/lower-wings.native.json',import.meta.url)),
    fetch(new URL('./support.native.json',import.meta.url)),
  ]);
  if(!r.ok||!s.ok)throw Error('74 transition fans require source identity and proof');
  const d=(await r.json()).definitions.find(x=>x.sourcePrototype===74),proof=await s.json();
  if(proof.schema!=='kaopu.001-transition-fan74-source/1'||!proof.passed)throw Error('74 transition fans are unverified');
  const generated=transitionFanCharts(d.unit);
  const charts=proof.verifiedCharts.map(i=>generated[i]),quads=charts.length;
  const rows=[[44,0,0,0],...charts.flatMap(([a,b,c,d])=>[[...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d]])];
  const bounds={min:[0,1,2].map(i=>Math.min(...charts.flatMap(q=>q.map(p=>p[i])))),
    max:[0,1,2].map(i=>Math.max(...charts.flatMap(q=>q.map(p=>p[i]))))};
  const mother={regions:null,bounds,domains:()=>charts.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)}))};
  const key='source001/upper-wing-transition-fans/74';
  const placements=d.instances.map(r=>r.transform),parents=d.instances.map(r=>r.sourceGroup);
  const carrierRows=new Float32Array(4096);carrierRows.set(rows.flat());
  const instanceRecords=parents.map(sourceGroup=>({id:key+'/'+sourceGroup,sourceGroup,sourceComplete:false,
    physicalConnections:null,materialVolume:null}));
  return {kind:'transitionFan74',key,label:'下檐 74 族翼侧转接 · 局部',carrier:true,placements,instanceRecords,
    definitions:[{id:key,offset:0,rows,mother,quads,bounds,regions:null}],sourceGroups:instanceRecords.map(r=>r.id),
    parentSourceGroups:parents,instanceBounds:parents.map(()=>bounds),surfaceQuads:parents.map(()=>quads),
    uiEntries:[{first:0,key,label:'来源 74 · 翼侧转接',instances:parents.length}],
    carrierRows,selectors:new Float32Array(parents.flatMap(()=>[0,quads])),usedDefinitionRows:rows.length,
    definitionVariableBytes:rows.length*16,vertexCapacity:6*quads};
}
