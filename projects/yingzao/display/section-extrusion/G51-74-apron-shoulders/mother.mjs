import {taperedSideCharts} from '../G48-74-tapered-sides/mother.mjs';

const centre=119.89008;
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const far=[77.17146,77.44352,77.6916,77.88279];
const near=[88.6,88.74965,88.88139,88.99315];
const heights=[[5.14288,3.96143,3.30061,3.18793],[5.6,4.41368,3.74822,3.61414]];
const widths=[[11.92604,7.8608,3.67785,0],[12.5,8.42863,4.23984,0]];

export function apronShoulderCharts(unit=1){
  const charts=[];
  const candidates=q=>charts.push(q,q.toReversed());
  const base=taperedSideCharts();
  const [high48,low65,low72]=base[4];
  const [upper48,upper59]=[[high48[0],34.07396,39],[59.6,33.5,40.6]];
  const shade59=[upper59[0],32,34.23486],shade62=[62.45715,32,34.50494];
  const lower77=[far[0],46-widths[0][0],heights[0][0]],shade77=[far[0],32.64285,13.79036];
  const crossSection=(i,j)=>[(i?near:far)[j],46-widths[i][j],heights[i][j]];
  for(const sx of [-1,1])for(const sy of [-1,1]){
    const convert=([x,y,z])=>[sx<0?x:2*centre-x,sy<0?y:92-y,z];
    for(const [a,b,c] of [[upper59,upper48,shade59],[upper48,high48,shade59],
      [shade62,shade59,shade77],[low72,low65,lower77]]) candidates([a,b,c,c].map(convert));
    for(let j=1;j<far.length;j++)candidates([
      crossSection(0,j-1),crossSection(0,j),crossSection(1,j),crossSection(1,j-1),
    ].map(convert));
  }
  for(const [x,rise] of [[-30,10.27684],[-20,13.924145]]){
    const portal=(y0,y1,z0,z1)=>candidates([[x,y0,z0],[x,y1,z0],[x,y1,z1],[x,y0,z1]]);
    portal(37,41,0,4);portal(51,55,0,4);
    portal(41,42,2,rise);portal(50,51,2,rise);
  }
  return charts.map(q=>q.map(p=>p.map(n=>n*unit)));
}

export async function apronShoulder74Batch(){
  const [r,s]=await Promise.all([
    fetch(new URL('../F02-lower/lower-wings.native.json',import.meta.url)),
    fetch(new URL('./support.native.json',import.meta.url)),
  ]);
  if(!r.ok||!s.ok)throw Error('74 apron shoulders require source identity and proof');
  const d=(await r.json()).definitions.find(x=>x.sourcePrototype===74),proof=await s.json();
  if(proof.schema!=='kaopu.001-apron-shoulder74-source/1'||!proof.passed)throw Error('74 apron shoulders are unverified');
  const generated=apronShoulderCharts(d.unit);
  const charts=proof.verifiedCharts.map(i=>generated[i]),quads=charts.length;
  const rows=[[44,0,0,0],...charts.flatMap(([a,b,c,d])=>[[...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d]])];
  const bounds={min:[0,1,2].map(i=>Math.min(...charts.flatMap(q=>q.map(p=>p[i])))),
    max:[0,1,2].map(i=>Math.max(...charts.flatMap(q=>q.map(p=>p[i]))))};
  const mother={regions:null,bounds,domains:()=>charts.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)}))};
  const key='source001/upper-wing-apron-shoulders/74';
  const placements=d.instances.map(r=>r.transform),parents=d.instances.map(r=>r.sourceGroup);
  const carrierRows=new Float32Array(4096);carrierRows.set(rows.flat());
  const instanceRecords=parents.map(sourceGroup=>({id:key+'/'+sourceGroup,sourceGroup,sourceComplete:false,
    physicalConnections:null,materialVolume:null}));
  return {kind:'apronShoulder74',key,label:'下檐 74 族翼肩与非平行弧腹 · 局部',carrier:true,placements,instanceRecords,
    definitions:[{id:key,offset:0,rows,mother,quads,bounds,regions:null}],sourceGroups:instanceRecords.map(r=>r.id),
    parentSourceGroups:parents,instanceBounds:parents.map(()=>bounds),surfaceQuads:parents.map(()=>quads),
    uiEntries:[{first:0,key,label:'来源 74 · 翼肩与非平行弧腹',instances:parents.length}],
    carrierRows,selectors:new Float32Array(parents.flatMap(()=>[0,quads])),usedDefinitionRows:rows.length,
    definitionVariableBytes:rows.length*16,vertexCapacity:6*quads};
}
