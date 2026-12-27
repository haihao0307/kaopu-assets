import {transverseTipBatch} from '../E06-beams/tips.mjs';

export const centerCarrierType = 40;
export const transverseCenterGLSL = `
vec3 transverseCenterSurface(int base,int face,vec2 uv){
  vec4 section=valueAt(base);
  vec4 run=valueAt(base+1);
  float outer=section.y, unit=section.z, first=section.w, last=run.x, knee=run.y, seat=run.z;
  if(face<2){
    float side=face==0?1.:-1.;
    return vec3(mix(last,first,uv.x),12.*unit,side*(outer-unit*(face==0?1.-uv.y:uv.y)));
  }
  if(face>=8)return vec3(mix(seat,last,face==8?uv.x:1.-uv.x),mix(8.,12.,uv.y)*unit,face==8?outer:-outer);
  int part=(face-2)/3, side=(face-2)%3;
  float x=mix(part==0?first:knee,part==0?knee:seat,side==1?1.-uv.x:uv.x);
  float y0=.9*max(0.,1.-(x-.6*knee)/(.4*knee))*unit;
  if(side<2)return vec3(x,mix(y0,12.*unit,uv.y),side==0?outer:-outer);
  return vec3(x,y0,(2.*uv.y-1.)*outer);
}`;

const mix = (a,b,t) => a+(b-a)*t;

export function TransverseCenterBoundary({width, flatSpan, scale, undersideRun, runUnits, seatUnits}) {
  const first = flatSpan + 3*scale;
  const last = first + runUnits*scale;
  const outer = width/2;
  const seat = seatUnits*scale;
  if (!(outer>scale&&scale>0&&first<undersideRun&&undersideRun<seat&&seat<last&&first>.6*undersideRun)) {
    throw RangeError('Invalid transverse neck profile');
  }
  const top = 12*scale;
  const bottom = x => .9*Math.max(0,1-(x-.6*undersideRun)/(.4*undersideRun))*scale;
  const domains = [1,-1].map(sign => ({
    position(u,v) { return [mix(last,first,u),top,sign*(outer-scale*(sign>0?1-v:v))]; },
  }));
  // The outside cheeks and underside share the same continuous profile through
  // the last slope break. The high center and inner ends have their own seams.
  for (const [a,b] of [[first,undersideRun],[undersideRun,seat]]) {
    domains.push(
      {position(u,v) { const x=mix(a,b,u); return [x,mix(bottom(x),top,v),outer]; }},
      {position(u,v) { const x=mix(b,a,u); return [x,mix(bottom(x),top,v),-outer]; }},
      {position(u,v) { const x=mix(a,b,u); return [x,bottom(x),(2*v-1)*outer]; }},
    );
  }
  for (const sign of [1,-1]) {
    domains.push({position(u,v) { return [mix(seat,last,sign>0?u:1-u),mix(8,12,v)*scale,sign*outer]; }});
  }
  return {
    id:'001/TransverseCenterBoundary#observed-boundary', regions:null,
    domains:() => domains,
    position() { throw Error('The raised center and inner end do not yet define material volume'); },
    bounds:{min:[first,0,-outer],max:[last,top,outer]},
    rows:[[centerCarrierType,outer,scale,first],[last,undersideRun,seat,0]],
  };
}

export function readTransverseCenterBatch(tip) {
  const {placements,parentSourceGroups} = tip;
  const b = {
    key:'source001/transverse-center-E08', kind:'transverseCenter', label:'横向构件槽后平直段 · 局部',
    carrier:true, definitions:[], placements, sourceGroups:[], parentSourceGroups,
    instanceBounds:[], surfaceQuads:[], uiEntries:[], instanceRecords:[],
  };
  const rows=[];
  const selectors=[];
  for (const entry of tip.definitions) {
    const [,width,flatSpan,scale] = entry.rows[0];
    const [undersideRun] = entry.rows[1];
    const [,prototype,axis] = entry.id.split('/');
    const baseUI = tip.uiEntries.find(e=>e.key===entry.id);
    const first = baseUI.first;
    const last = first + baseUI.instances;
    let previousEnd;
    let definition;
    for (let i=first;i<last;i++) {
      const tipId = tip.sourceGroups[i];
      const end = Number(tipId.split('/').at(-1));
      if (end!==0&&end!==1) throw Error('Unknown arm role in transverse tip');
      const shorter = axis==='Y' || prototype==='179' && end===1;
      const runUnits = shorter ? 10 : 12;
      const seatUnits = axis==='Y' ? 15 : shorter ? 18 : 20;
      if (!definition || shorter!==previousEnd) {
        const id = `transverse-center/${prototype}/${axis}/${runUnits}`;
        const mother = TransverseCenterBoundary({width,flatSpan,scale,undersideRun,runUnits,seatUnits});
        const offset=rows.length;
        const quads=mother.domains().length;
        definition={id,offset,rows:mother.rows,quads,bounds:mother.bounds,mother,regions:null};
        rows.push(...mother.rows);
        b.definitions.push(definition);
        b.uiEntries.push({first:i,key:id,label:`${baseUI.label} · 长度 ${runUnits}`,instances:0});
        previousEnd=shorter;
      }
      const id=tipId.replace('/transverse-tip/','/transverse-center/');
      b.sourceGroups.push(id);
      b.instanceRecords.push({
        ...tip.instanceRecords[i], id,
        boundaryContinuation:tipId.replace('/transverse-tip/','/transverse-recess/'),
      });
      b.uiEntries.at(-1).instances++;
      b.instanceBounds.push(definition.bounds);
      b.surfaceQuads.push(definition.quads);
      selectors.push(definition.offset,definition.quads);
    }
  }
  if (b.sourceGroups.length!==600 || b.definitions.length!==5) throw Error('Unexpected transverse center scope');
  b.selectors = new Float32Array(selectors);
  b.carrierRows = new Float32Array(4096);
  b.carrierRows.set(rows.flat());
  b.usedDefinitionRows = rows.length;
  b.definitionVariableBytes = rows.length*16;
  b.vertexCapacity = 6*Math.max(...b.surfaceQuads);
  return b;
}

export async function transverseCenterBatch() {
  return readTransverseCenterBatch(await transverseTipBatch());
}
