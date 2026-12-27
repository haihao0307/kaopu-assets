import {transverseTipBatch} from '../E06-beams/tips.mjs';

export const recessCarrierType = 39;
const RECESS = 3;
const chartSamples = 3;
const mix = (a,b,t) => a+(b-a)*t;
const arcStations = Array.from({length:chartSamples + 1}, (_,i) => {
  const angle = Math.PI*i/(2*chartSamples);
  return [RECESS*(1-Math.cos(angle)), 15-RECESS*Math.sin(angle)];
});

const floatLiteral = n => Number.isInteger(n) ? n.toFixed(1) : n.toString();
const arcGLSL = arcStations.map(q => `vec2(${q.map(floatLiteral).join(',')})`).join(',');
export const transverseRecessGLSL = `
vec3 transverseRecessSurface(int base,int face,vec2 uv){
  const vec2 arc[4]=vec2[4](${arcGLSL});
  vec4 p=valueAt(base);
  float width=p.y, span=p.z, scale=p.w, run=valueAt(base+1).x;
  int segment=face/5,k=face%5;
  float u=k==1||k==2?1.-uv.x:uv.x;
  vec2 q=mix(arc[segment],arc[segment+1],u)*scale;
  float x=q.x+span;
  float low=.9*max(0.,1.-(x-.6*run)/(.4*run))*scale;
  float outer=.5*width;
  if(k<2)return vec3(x,mix(low,q.y,uv.y),k==0?outer:-outer);
  if(k<4)return vec3(x,q.y,(k==2?1.:-1.)*(outer-scale*(1.-uv.y)));
  return vec3(x,low,(2.*uv.y-1.)*outer);
}`;

export function TransverseRecessMother({width, flatSpan, scale, undersideRun}) {
  if (![width,flatSpan,scale,undersideRun].every(x => Number.isFinite(x) && x>0)
      || width<=2*scale || flatSpan<.6*undersideRun || flatSpan+RECESS*scale>undersideRun) {
    throw Error('The arc must remain inside the last section of the common underside');
  }
  const outer = width/2;
  const bottom = x => .9*Math.max(0,1-(x-.6*undersideRun)/(.4*undersideRun))*scale;
  const domains = [];
  for (let i=0; i<chartSamples; i++) {
    const at = u => [
      flatSpan+scale*mix(arcStations[i][0],arcStations[i+1][0],u),
      scale*mix(arcStations[i][1],arcStations[i+1][1],u),
    ];
    const side = sign => (u,v) => {
      const [x,y] = at(sign===1 ? u : 1-u);
      return [x,mix(bottom(x),y,v),sign*outer];
    };
    const shoulder = sign => (u,v) => {
      const [x,y] = at(sign===1 ? 1-u : u);
      return [x,y,sign*(outer-scale*(1-v))];
    };
    domains.push(
      {position:side(1)},
      {position:side(-1)},
      {position:shoulder(1)},
      {position:shoulder(-1)},
      {position(u,v) { const [x]=at(u); return [x,bottom(x),(2*v-1)*outer]; }},
    );
  }
  return {
    id:'E07-recess/TransverseRecessMother#observed-boundary', regions:null,
    domains:() => domains,
    position() { throw Error('An open shoulder boundary cannot determine material volume'); },
    bounds:{min:[flatSpan,bottom(flatSpan+RECESS*scale),-outer],max:[flatSpan+RECESS*scale,15*scale,outer]},
    rows:[[recessCarrierType,width,flatSpan,scale],[undersideRun,0,0,0]],
  };
}

export function readTransverseRecessBatch(tip) {
  const batch = {
    ...tip, key:'source001/transverse-recess-E07', kind:'transverseRecess', label:'横向构件圆弧侧收分 · 局部',
    definitions:[], instanceBounds:[], instanceRecords:[], surfaceQuads:[],
    selectors:new Float32Array(tip.selectors), carrierRows:new Float32Array(tip.carrierRows),
    sourceGroups:tip.sourceGroups.map(id=>id.replace('/transverse-tip/','/transverse-recess/')),
    uiEntries:tip.uiEntries.map(x=>({...x,key:x.key.replace('transverse-tip/','transverse-recess/')})),
  };
  const byOffset = new Map();
  for (const entry of tip.definitions) {
    const [,width,flatSpan,scale]=entry.rows[0], [undersideRun]=entry.rows[1];
    const mother = TransverseRecessMother({width,flatSpan,scale,undersideRun});
    const quads=mother.domains().length;
    batch.carrierRows[entry.offset*4]=recessCarrierType;
    byOffset.set(entry.offset,{mother,quads});
    batch.definitions.push({...entry,id:entry.id.replace('transverse-tip/','transverse-recess/'),
      mother,quads,rows:mother.rows,bounds:mother.bounds});
  }
  for (let i=0; i<batch.placements.length; i++) {
    const {mother,quads}=byOffset.get(batch.selectors[2*i]);
    batch.selectors[2*i+1]=quads;
    batch.instanceBounds.push(mother.bounds);
    batch.surfaceQuads.push(quads);
    batch.instanceRecords.push({...tip.instanceRecords[i],id:batch.sourceGroups[i]});
  }
  batch.vertexCapacity=6*Math.max(...batch.surfaceQuads);
  return batch;
}

export async function transverseRecessBatch() {
  return readTransverseRecessBatch(await transverseTipBatch());
}

