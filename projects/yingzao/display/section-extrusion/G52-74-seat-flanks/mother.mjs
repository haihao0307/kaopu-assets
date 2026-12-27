import {taperedSideCharts} from '../G48-74-tapered-sides/mother.mjs';

const centre=119.89008;
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const sections=[
  [[65.74286,10.77806,4.28574],[66.40242,6.74897,3.13336],[67.02386,2.6006,2.50052],[67.37882,0,2.43665]],
  [[72.6,11.69642,4.80002],[73.06037,7.64069,3.63268],[73.49252,3.46695,2.98568],[73.81836,0,2.89014]],
];

export function seatFlankCharts(unit=1){
  const charts=[];
  const both=q=>charts.push(q,q.toReversed());
  const xAt=(x,a,b,c,d,dir)=>{
    const q=[[x,a,c],[x,b,c],[x,b,d],[x,a,d]];
    charts.push(dir<0?q.toReversed():q);
  };
  for(const [x,top,side] of [[-30,10.27684,1],[-20,13.924145,-1]]){
    xAt(x,41,51,0,4,side);
    xAt(x,41,42,4,top,side);
    xAt(x,50,51,4,top,side);
  }
  for(const [x,side] of [[204.18016,-1],[205.68016,1]])xAt(x,41,51,0,2,side);
  const base=taperedSideCharts();
  const [endOuter,,endLower]=base[0], [incline28,incline23,lip51]=base[5];
  const [,lip52]=base[2];
  const [,lower65,lower72]=base[4];
  const outer77=[77.17146,34.07396,5.14288];
  const point=([x,w,z])=>[x,46-w,z];
  const lower60=base[1][2], point72=point(sections[1][0]);
  const triangles=[[lower65,lower60,point72],[incline23,endOuter,endLower],[incline28,lip51,lip52],
    [[outer77[0],32.64285,13.79036],lower72,outer77]];
  for(const sx of [-1,1])for(const sy of [-1,1]){
    const reflect=([x,y,z])=>[sx<0?x:2*centre-x,sy<0?y:92-y,z];
    for(const [a,b,c] of triangles)both([a,b,c,c].map(reflect));
    for(let i=1;i<sections[0].length;i++){
      const [a,b]=sections[0].slice(i-1,i+1),[d,c]=sections[1].slice(i-1,i+1);
      both([a,b,c,d].map(point).map(reflect));
    }
    if(sy===-1) both([[48.6,43.5,0],[56.732,43.5,1.118],[56.732,48.5,1.118],[48.6,48.5,0]].map(reflect));
  }
  return charts.map(q=>q.map(p=>p.map(n=>n*unit)));
}

export async function seatFlank74Batch(){
  const [r,s]=await Promise.all([
    fetch(new URL('../F02-lower/lower-wings.native.json',import.meta.url)),
    fetch(new URL('./support.native.json',import.meta.url)),
  ]);
  if(!r.ok||!s.ok)throw Error('74 seat flanks require source identity and proof');
  const d=(await r.json()).definitions.find(x=>x.sourcePrototype===74),proof=await s.json();
  if(proof.schema!=='kaopu.001-seat-flank74-source/1'||!proof.passed)throw Error('74 seat flanks are unverified');
  const generated=seatFlankCharts(d.unit);
  const charts=proof.verifiedCharts.map(i=>generated[i]),quads=charts.length;
  const rows=[[44,0,0,0],...charts.flatMap(([a,b,c,d])=>[[...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d]])];
  const bounds={min:[0,1,2].map(i=>Math.min(...charts.flatMap(q=>q.map(p=>p[i])))),
    max:[0,1,2].map(i=>Math.max(...charts.flatMap(q=>q.map(p=>p[i]))))};
  const mother={regions:null,bounds,domains:()=>charts.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)}))};
  const key='source001/upper-wing-seat-flanks/74';
  const placements=d.instances.map(r=>r.transform),parents=d.instances.map(r=>r.sourceGroup);
  const carrierRows=new Float32Array(4096);carrierRows.set(rows.flat());
  const instanceRecords=parents.map(sourceGroup=>({id:key+'/'+sourceGroup,sourceGroup,sourceComplete:false,
    physicalConnections:null,materialVolume:null}));
  return {kind:'seatFlank74',key,label:'下檐 74 族承口内侧和翼裙 · 局部',carrier:true,placements,instanceRecords,
    definitions:[{id:key,offset:0,rows,mother,quads,bounds,regions:null}],sourceGroups:instanceRecords.map(r=>r.id),
    parentSourceGroups:parents,instanceBounds:parents.map(()=>bounds),surfaceQuads:parents.map(()=>quads),
    uiEntries:[{first:0,key,label:'来源 74 · 承口内侧和翼裙',instances:parents.length}],
    carrierRows,selectors:new Float32Array(parents.flatMap(()=>[0,quads])),usedDefinitionRows:rows.length,
    definitionVariableBytes:rows.length*16,vertexCapacity:6*quads};
}
