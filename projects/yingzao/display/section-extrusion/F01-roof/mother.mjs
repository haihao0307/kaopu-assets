export const roofBandCarrierType = 42;
const widths = [.6,.811765,.82297,.937255,.94734,1,1,1,1,.6,.811765,.937255,1,1];
const lower = Array.from({length:9}, (_,i)=>i);
const top = [9,10,11,12,13,8];
const rim = [...lower,...top.slice(0,-1).reverse()];
const side = [[0,10,9],[10,0,1]];
for(let i=1;i<=2;i++){
  const [previous,cut,next] = lower.slice(2*i-1,2*i+2);
  side.push([top[i+1],cut,next],[cut,top[i+1],previous],[previous,top[i+1],top[i]]);
}
side.push([5,8,12],[8,5,6],[8,6,7],[12,8,13]);
const charts=[
  ...side.map(([a,b,c])=>[2*a,2*b,2*c,2*c]),
  ...side.map(([a,b,c])=>[2*a+1,2*c+1,2*b+1,2*b+1]),
  ...rim.map((a,i)=>{
    const b=rim[(i+1)%rim.length];
    return [2*a,2*a+1,2*b+1,2*b];
  }),
];
const glslCharts=charts.map(chart=>`ivec4(${chart.join(',')})`).join(',');
export const roofBandGLSL=`
vec3 roofBandPoint(int base,int code){
  vec4 p=valueAt(base+1+code/2);
  return vec3(p.x, p.y*(code%2==1?1.:-1.),p.z);
}
vec3 roofBandSurface(int base,int face,vec2 uv){
  const ivec4 charts[${charts.length}]=ivec4[${charts.length}](${glslCharts});
  ivec4 d=charts[face];
  vec3 a=roofBandPoint(base,d.x), b=roofBandPoint(base,d.y);
  vec3 c=roofBandPoint(base,d.z), e=roofBandPoint(base,d.w);
  return mix(mix(a,b,uv.x),mix(e,c,uv.x),uv.y);
}`;

const mix=(a,b,t)=>t===0?a.slice():t===1?b.slice():a.map((x,i)=>x+(b[i]-x)*t);
function cubic(segment,t){
  const [a,b,c,d]=segment.control, k=1-t;
  return a.map((x,i)=>k**3*x+3*k*k*t*b[i]+3*k*t*t*c[i]+t**3*d[i]);
}
function returnStations(curves){
  return [...curves.flatMap(curve=>[0,...curve.stations].map(t=>cubic(curve,t))),cubic(curves.at(-1),1)];
}
export function TaperedRoofBand(parameters){
  const {width,lowerReturns,upperReturn,heel,upperSpan}=parameters;
  const bottom=[...returnStations(lowerReturns),...heel];
  const upper=[...returnStations(upperReturn),...upperSpan];
  if (!(width>0&&bottom.length===9&&upper.length===6&&
    Math.hypot(...bottom.at(-1).map((x,i)=>x-upper.at(-1)[i]))<1e-9)) {
    throw Error('Invalid tapered roof member station data');
  }
  const rows=[[roofBandCarrierType,0,0,0],...[...bottom,...upper.slice(0,-1)]
    .map(([x,z],i)=>[x,width*widths[i]/2,z,0])];
  const points=rows.slice(1).flatMap(([x,half,z])=>[[x,-half,z],[x,half,z]]);
  const domains=charts.map(([a,b,c,d])=>({
    position(u,v){return mix(mix(points[a],points[b],u),mix(points[d],points[c],u),v);},
  }));
  const bounds={
    min:[0,1,2].map(i=>Math.min(...points.map(p=>p[i]))),
    max:[0,1,2].map(i=>Math.max(...points.map(p=>p[i]))),
  };
  return {id:'source001/TaperedRoofBand#outer-boundary',rows,domains:()=>domains,bounds,regions:null};
}

export function readRoofBandBatch(doc){
  if(doc.schema!=='kaopu.001-tapered-roof-member/1'||doc.wholeNumericGroups!==true) {
    throw Error('Unexpected tapered roof member data');
  }
  const batch={
    key:'source001/roof-band-F01',kind:'roofBand',label:'檐角变宽收尾长构件',carrier:true,
    definitions:[],placements:[],sourceGroups:[],parentSourceGroups:[],instanceBounds:[],
    surfaceQuads:[],uiEntries:[],instanceRecords:[],
  };
  const rows=[], selectors=[], seen=new Set(), quads=charts.length;
  for(const group of doc.groups){
    const mother=TaperedRoofBand(group.parameters), offset=rows.length;
    const id=`roof-band/${group.family}`;
    rows.push(...mother.rows);
    batch.definitions.push({id,offset,rows:mother.rows,quads,bounds:mother.bounds,mother,regions:null});
    batch.uiEntries.push({first:batch.placements.length,key:id,label:`来源同形族 ${group.family}`,instances:group.instances.length});
    for(const record of group.instances){
      const {sourceGroup,transform}=record;
      if(seen.has(sourceGroup)||transform.length!==16||!transform.every(Number.isFinite)){
        throw Error('Invalid tapered roof pose');
      }
      seen.add(sourceGroup);
      batch.placements.push(transform);
      batch.sourceGroups.push(sourceGroup);
      batch.parentSourceGroups.push(sourceGroup);
      batch.instanceBounds.push(mother.bounds);
      batch.surfaceQuads.push(quads);
      batch.instanceRecords.push({id:`source001/${sourceGroup}`,sourceGroup,sourceComplete:true,
        physicalConnections:null,physicalRole:null,materialVolume:null});
      selectors.push(offset,quads);
    }
  }
  if(seen.size!==168||batch.definitions.length!==23) throw Error('Tapered roof batch scope changed');
  batch.carrierRows=new Float32Array(4096);
  batch.carrierRows.set(rows.flat());
  batch.selectors=new Float32Array(selectors);
  batch.usedDefinitionRows=rows.length;
  batch.definitionVariableBytes=16*rows.length;
  batch.vertexCapacity=quads*6;
  return batch;
}

export async function roofBandBatch(){
  const response=await fetch(new URL('./roof-band.native.json',import.meta.url));
  if(!response.ok) throw Error('Cannot load tapered roof member parameters');
  return readRoofBandBatch(await response.json());
}
