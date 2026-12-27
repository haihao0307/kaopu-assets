import {profileExtrusion} from '../../../r48/profile-extrusion.mjs';
import {checkQ} from '../../../r73/math.mjs';
import {point} from '../../../r19/frame.mjs';

const identity = [1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const mix = (a,b,t) => a + (b-a)*t;
export const pairedSectionCarrierType = 41;

export const pairedSectionGLSL = `
vec3 pairedSectionSurface(int base,int face,vec2 uv){
  vec4 header=valueAt(base);
  int sides=int(header.z);
  if(face<sides){
    vec4 side=valueAt(base+1+face);
    vec2 section=mix(side.xy,side.zw,uv.x);
    return vec3(section.x,uv.y*header.y,section.y);
  }
  int cap=face-sides;
  int row=base+1+sides+2*(cap/2);
  vec4 ends=valueAt(row),z=valueAt(row+1);
  bool top=cap%2==1;
  float u=top?1.-uv.x:uv.x;
  return vec3(mix(mix(ends.x,ends.z,uv.y),mix(ends.y,ends.w,uv.y),u),
    top?header.y:0.,mix(z.x,z.y,uv.y));
}
vec3 pairedSectionPosition(int base,vec3 q,int region){
  vec4 header=valueAt(base);
  int row=base+1+int(header.z)+2*region;
  vec4 ends=valueAt(row),z=valueAt(row+1);
  return vec3(mix(mix(ends.x,ends.z,q.y),mix(ends.y,ends.w,q.y),q.x),
    header.y*q.z,mix(z.x,z.y,q.y));
}`;

function cubic(start,[a,b],end,t) {
  const k=1-t;
  return start.map((p,i)=>k**3*p+3*k*k*t*a[i]+3*k*t*t*b[i]+t**3*end[i]);
}

const isPoint = v => Array.isArray(v) && v.length===2 && v.every(Number.isFinite);

export function PairedShelfSection(parameters) {
  const {depth, toe, operations} = structuredClone(parameters);
  if (!Number.isFinite(depth) || depth<=0 || !isPoint(toe) || !Array.isArray(operations)) {
    throw new RangeError('Invalid paired section parameters');
  }
  const outline=[toe];
  for (const op of operations) {
    if (isPoint(op.cut)) {
      outline.push(op.cut);
      continue;
    }
    const {handles,end,stations}=op.return ?? {};
    if (!isPoint(end)||handles?.length!==2||!handles.every(isPoint)
        ||!stations?.length||stations.some((t,i)=>!Number.isFinite(t)||t<=0||t>=1||(i>0&&t<=stations[i-1]))) {
      throw new RangeError('Invalid paired profile return');
    }
    const start=outline.at(-1);
    outline.push(...stations.map(t=>cubic(start,handles,end,t)),end);
  }
  const signedArea=outline.reduce((area,a,i)=>{
    const b=outline[(i+1)%outline.length];
    return area+(a[0]*b[1]-a[1]*b[0])/2;
  },0);
  if (!(outline.length===24 && signedArea<0)) throw new RangeError('Unexpected oriented paired profile');
  const chartSource=profileExtrusion({axis:1,range:[0,depth],outline},identity);
  const sides=chartSource.filter(d=>d.kind==='side');
  const endCharts=chartSource.filter(d=>d.kind==='cap');
  const lower=endCharts.filter((_,i)=>i%2===0);
  const domains=sides.concat(endCharts.map((chart,i)=> i%2===0 ? chart : {
    kind:'cap',
    position:(u,v)=>chart.position(1-u,v),
  }));
  const rows=[[pairedSectionCarrierType,depth,sides.length,lower.length]];
  for (const side of sides) {
    const [x0,,z0]=side.position(0,0);
    const [x1,,z1]=side.position(1,0);
    rows.push([x0,z0,x1,z1]);
  }
  const regions=[];
  for (const chart of lower) {
    const [a,,z0]=chart.position(0,0);
    const [b]=chart.position(1,0);
    const [c,,z1]=chart.position(0,1);
    const [d]=chart.position(1,1);
    rows.push([a,b,c,d],[z0,z1,0,0]);
    regions.push(`section-band/${regions.length}`);
  }
  const xs=outline.map(p=>p[0]), zs=outline.map(p=>p[1]);
  return {
    id:'source001/PairedShelfSection', regions, rows, outline, depth,
    bounds:{min:[Math.min(...xs),0,Math.min(...zs)],max:[Math.max(...xs),depth,Math.max(...zs)]},
    materialVolume:-signedArea*depth,
    domains:()=>domains,
    position(q,r=0) {
      checkQ(q,3);
      const region=typeof r==='string'?regions.indexOf(r):r;
      if (!Number.isInteger(region)||!lower[region]) throw new RangeError('Unknown paired section material band');
      const [x,,z]=lower[region].position(q[0],q[1]);
      return [x,q[2]*depth,z];
    },
  };
}

function determinant(m) {
  return m[0]*(m[5]*m[10]-m[6]*m[9])-m[4]*(m[1]*m[10]-m[2]*m[9])+m[8]*(m[1]*m[6]-m[2]*m[5]);
}

export function readPairedSectionBatch(doc) {
  if (doc.schema!=='kaopu.001-paired-section-study/1'||doc.geometryCompleteForSourceGroups!==true) {
    throw new Error('Unexpected paired section datagram');
  }
  const mother=PairedShelfSection(doc.parameters);
  const quads=mother.domains().length;
  const definition={id:'paired-shelf/119-147',offset:0,rows:mother.rows,quads,bounds:mother.bounds,mother,regions:mother.regions};
  const batch={
    key:'source001/paired-shelf-E09', kind:'pairedShelf', label:'成对阶肩构件', carrier:true,
    definitions:[definition], placements:[], sourceGroups:[], parentSourceGroups:[], instanceBounds:[],
    surfaceQuads:[], uiEntries:[], instanceRecords:[], pairs:doc.pairs,
  };
  const selectors=[], seen=new Set();
  for (const family of doc.families) {
    if (![119,147].includes(family.sourcePrototype)||family.instances.length!==26) throw new Error('Unexpected paired family');
    const first=batch.placements.length;
    batch.uiEntries.push({
      first,key:definition.id,label:`来源同形族 ${family.sourcePrototype}`,instances:family.instances.length,
    });
    for (const row of family.instances) {
      const {sourceGroup,id,transform}=row;
      if (seen.has(id)||id!==`source001/${sourceGroup}`||transform.length!==16||!transform.every(Number.isFinite)
          ||Math.abs(Math.abs(determinant(transform))-1)>1e-7) throw new Error('Invalid paired source placement');
      seen.add(id);
      batch.placements.push(transform);
      batch.sourceGroups.push(sourceGroup);
      batch.parentSourceGroups.push(sourceGroup);
      batch.instanceBounds.push(mother.bounds);
      batch.surfaceQuads.push(quads);
      batch.instanceRecords.push({
        id,sourceGroup,sourceComplete:true,sourcePrototype:family.sourcePrototype,
        physicalConnections:null,materialVolume:mother.materialVolume,
      });
      selectors.push(0,quads);
    }
  }
  const related=new Set(doc.pairs.flatMap(p=>p.members));
  if (seen.size!==52||doc.pairs.length!==26||related.size!==52||[...seen].some(id=>!related.has(id))) {
    throw new Error('Paired identities do not match the source relation set');
  }
  batch.selectors=new Float32Array(selectors);
  batch.carrierRows=new Float32Array(4096);
  batch.carrierRows.set(mother.rows.flat());
  batch.usedDefinitionRows=mother.rows.length;
  batch.definitionVariableBytes=mother.rows.length*16;
  batch.vertexCapacity=6*quads;
  return batch;
}

export async function pairedSectionBatch() {
  const response=await fetch(new URL('./paired-section.native.json',import.meta.url));
  if (!response.ok) throw new Error('Cannot read the paired shelf section parameters');
  return readPairedSectionBatch(await response.json());
}

export function pairedSectionWorldDomains(batch,index) {
  const pose=batch.placements[index];
  if (!pose) throw new RangeError('Unknown paired section instance');
  const reflected=determinant(pose)<0;
  return batch.definitions[0].mother.domains().map(d=>({
    kind:d.kind, position:(u,v)=>point(pose,d.position(reflected?1-u:u,v)),
  }));
}

