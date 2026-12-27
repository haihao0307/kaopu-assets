const stations = [0,.025,.075,.15,.25];
const sweep = [1,.6,.3,.1,0];
const mix = (a,b,t) => a+(b-a)*t;
const cross = ([a,b,c],[d,e,f]) => [b*f-c*e,c*d-a*f,a*e-b*d];
const delta = (a,b) => a.map((v,i)=>v-b[i]);
const dot = (a,b) => a.reduce((s,v,i)=>s+v*b[i],0);

export const longBeamCarrierType = 44;
export const longBeamGLSL = `
vec3 longBeamSurface(int base,int face,vec2 uv){
  int row=base+1+3*face;
  vec4 a=valueAt(row),b=valueAt(row+1),c=valueAt(row+2);
  return mix(mix(a.xyz,vec3(a.w,b.xy),uv.x),mix(c.yzw,vec3(b.zw,c.x),uv.x),uv.y);
}`;

export function TabbedLongBeam(p) {
  const {length:l,width:w,height:h,endReach:r,endSweep:d,returns} = p;
  if (![l,w,h,r,d].every(v=>Number.isFinite(v)&&v>0) || 2*(r+d)>=l || returns.length!==2) {
    throw RangeError('Invalid dimensions for the tabbed long beam');
  }
  const s = stations.map(y=>y*w);
  const ends = sweep.map(v=>r+d*v);
  const charts = [];
  const add = (quad,outward) => {
    const [a,b,c,t] = quad;
    const first = cross(delta(b,a),delta(c,a)), second = cross(delta(c,a),delta(t,a));
    if (dot(first,outward)+dot(second,outward)<0) quad = [b,a,t,c];
    charts.push(quad);
  };
  const outerX = y => {
    const i = s.findIndex(bound=>bound>=y);
    return i<=0 ? ends[0] : mix(ends[i-1],ends[i],(y-s[i-1])/(s[i]-s[i-1]));
  };
  for (const side of [0,1]) {
    const ySign=2*side-1, outward=[0,ySign,0];
    const xyz=(x,y,z)=>[x,side ? w-y : y,z];
    for(let i=0;i<4;i++){
      for (const end of [0,1]) {
        const x0=end ? l-ends[i] : ends[i], x1=end ? l-ends[i+1] : ends[i+1];
        add([xyz(x0,s[i],0),xyz(x1,s[i+1],0),xyz(x1,s[i+1],h),xyz(x0,s[i],h)],[2*end-1,0,0]);
      }
    }
    for(const [a,b] of [[0,r],[l-r,l]])add([xyz(a,w/4,0),xyz(b,w/4,0),xyz(b,w/4,h),xyz(a,w/4,h)],outward);
    const ret=returns[side], start=r+d, end=l-r-d, width=.05*w;
    add([xyz(start,0,ret.low),xyz(end,0,ret.low),xyz(end,0,ret.high),xyz(start,0,ret.high)],outward);
    for(const j of [0,1]){
      const z=j? h:0, edge=j ? ret.high : ret.low;
      const [left,right]=ret.side[j], [capL,capR]=ret.cap[j], facing=[0,ySign,2*j-1];
      const a=xyz(start,0,z), b=xyz(end,0,z), c=xyz(capL,width,z), f=xyz(capR,width,z);
      add([xyz(start,0,edge),xyz(left,0,edge),a,a],outward);
      add([xyz(right,0,edge),xyz(end,0,edge),b,b],outward);
      add([xyz(left,0,edge),xyz(right,0,edge),f,c],facing);
      add([a,xyz(left,0,edge),c,c],facing);
      add([xyz(right,0,edge),b,f,f],facing);
      const ys = [...s,width].sort((a,b)=>a-b);
      for(let i=0;i<ys.length-1;i++){
        const y0=ys[i], y1=ys[i+1], x0=outerX(y0), x1=outerX(y1);
        const segments=y0<width ? [
          [x0,mix(start,capL,y0/width),x1,mix(start,capL,y1/width)],
          [mix(end,capR,y0/width),l-x0,mix(end,capR,y1/width),l-x1],
        ] : [[x0,l-x0,x1,l-x1]];
        for(const [a,b,c,d] of segments)add([xyz(a,y0,z),xyz(b,y0,z),xyz(d,y1,z),xyz(c,y1,z)],[0,0,2*j-1]);
      }
    }
  }
  for(const z of [0,h])add([[0,w/4,z],[l,w/4,z],[l,3*w/4,z],[0,3*w/4,z]],[0,0,z===0?-1:1]);
  for(const x of [0,l])add([[x,w/4,0],[x,3*w/4,0],[x,3*w/4,h],[x,w/4,h]],[x===0?-1:1,0,0]);
  return {
    bounds:{min:[0,0,0],max:[l,w,h]}, regions:null,
    domains:()=>charts.map(([a,b,c,d])=>({position:(u,v)=>a.map((x,i)=>mix(mix(x,b[i],u),mix(d[i],c[i],u),v))})),
    rows:[[longBeamCarrierType,0,0,0],...charts.flatMap(([a,b,c,d])=>[
      [...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d],
    ])],
  };
}

export function readLongBeamBatches(doc) {
  if(doc.schema!=='kaopu.001-tabbed-long-beam/1')throw Error('Invalid long beam source document');
  return doc.definitions.map((def,i)=>{
    const mother=TabbedLongBeam(def.parameters), {rows,bounds}=mother;
    const quads=mother.domains().length, id='tabbed-long-beam/'+def.sourcePrototype+'/'+i;
    const b={key:id,kind:'tabbedLongBeam',label:'双收头长形体',carrier:true,definitions:[{id,offset:0,rows,quads,bounds,mother,regions:null}],
      placements:[],sourceGroups:[],parentSourceGroups:[],instanceBounds:[],surfaceQuads:[],
      uiEntries:[{first:0,key:id,label:'来源同形族 '+def.sourcePrototype,instances:def.instances.length}],
      instanceRecords:[],usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,
      vertexCapacity:quads*6,carrierRows:new Float32Array(4096),selectors:new Float32Array(def.instances.length*2)};
    b.carrierRows.set(rows.flat());
    for(const [index,instance] of def.instances.entries()){
      const {sourceGroup,transform}=instance;
      b.placements.push(transform);
      b.sourceGroups.push(sourceGroup);
      b.parentSourceGroups.push(sourceGroup);
      b.instanceBounds.push(bounds);
      b.surfaceQuads.push(quads);
      b.instanceRecords.push({id:'source001/'+sourceGroup,sourceGroup,sourceComplete:true,physicalConnections:null,materialVolume:null});
      b.selectors.set([0,quads],index*2);
    }
    return b;
  });
}

export async function longBeamBatches() {
  const response=await fetch(new URL('./long-beams.native.json',import.meta.url));
  if(!response.ok)throw Error('Cannot load verified long beam parameters');
  return readLongBeamBatches(await response.json());
}
