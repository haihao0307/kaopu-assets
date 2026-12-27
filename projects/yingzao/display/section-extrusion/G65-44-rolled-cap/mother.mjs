import {noseRoll44Charts} from '../G62-44-nose-roll/mother.mjs';
import {sloped44Outline} from '../G30-sloped44/mother.mjs';
import {shoulderRise} from '../G43-longitudinal-band-cheeks/mother.mjs';

const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const datum=-.0226;

export function rolledCap44Charts(unit=1){
  const faces=[];
  const add=q=>faces.push(q,q.toReversed());
  const roll=noseRoll44Charts();
  const lead=([,y])=>[-48.6842,y,-26.29534];
  for(let i=0;i<roll.length;i+=10){
    const [a,b]=roll[i];
    add([a,b,lead(b),lead(a)]);
  }
  const slope=(27.10643-5.2631)/60;
  const observedZ=-10.70002-48*slope;
  const adjoiningZ=-10.7-48*Math.tan(Math.PI/9);
  const adjoiningX=-48-(adjoiningZ-observedZ)*slope;
  add([[-48,41,observedZ],[-48,51,observedZ],[adjoiningX,51,adjoiningZ],[adjoiningX,41,adjoiningZ]]);
  const [r,z]=shoulderRise()[1], [x,zShort]=sloped44Outline().find(([u])=>Math.abs(u+18.7182)<1e-7);
  for(const y of [43,49]){
    const end=[x,y,zShort];
    add([[-19,y,-6+datum],[-19+r,y,z-27+datum],end,end]);
  }
  return faces.map(q=>q.map(p=>p.map(n=>n*unit)));
}

export async function rolledCap44Batch(){
  const [r,s]=await Promise.all([
    fetch(new URL('../F02-lower/lower-wings.native.json',import.meta.url)),
    fetch(new URL('./support.native.json',import.meta.url)),
  ]);
  if(!r.ok||!s.ok)throw Error('44 rolled cap requires source identity and proof');
  const d=(await r.json()).definitions.find(x=>x.sourcePrototype===44),proof=await s.json();
  if(proof.schema!=='kaopu.001-rolled-cap44-source/1'||!proof.passed)throw Error('44 rolled cap is unverified');
  const generated=rolledCap44Charts(d.unit);
  const charts=proof.verifiedCharts.map(i=>generated[i]),quads=charts.length;
  const rows=[[44,0,0,0],...charts.flatMap(([a,b,c,d])=>[[...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d]])];
  const bounds={min:[0,1,2].map(i=>Math.min(...charts.flatMap(q=>q.map(p=>p[i])))),
    max:[0,1,2].map(i=>Math.max(...charts.flatMap(q=>q.map(p=>p[i]))))};
  const mother={regions:null,bounds,domains:()=>charts.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)}))};
  const key='source001/rolled-cap/44';
  const placements=d.instances.map(r=>r.transform),parents=d.instances.map(r=>r.sourceGroup);
  const carrierRows=new Float32Array(4096);carrierRows.set(rows.flat());
  const instanceRecords=parents.map(sourceGroup=>({id:key+'/'+sourceGroup,sourceGroup,sourceComplete:false,
    physicalConnections:null,materialVolume:null}));
  return {kind:'rolledCap44',key,label:'下檐 44 族圆卷端盖及承口细边 · 局部',carrier:true,placements,instanceRecords,
    definitions:[{id:key,offset:0,rows,mother,quads,bounds,regions:null}],sourceGroups:instanceRecords.map(r=>r.id),
    parentSourceGroups:parents,instanceBounds:parents.map(()=>bounds),surfaceQuads:parents.map(()=>quads),
    uiEntries:[{first:0,key,label:'来源 44 · 圆卷端盖及承口细边',instances:parents.length}],
    carrierRows,selectors:new Float32Array(placements.flatMap(()=>[0,quads])),usedDefinitionRows:rows.length,
    definitionVariableBytes:rows.length*16,vertexCapacity:6*quads};
}
