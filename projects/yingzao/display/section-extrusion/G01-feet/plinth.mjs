import {openInsetBoundary} from '../../hall-foundation/H08/mother.mjs';

export const plinthCarrierType = 47;
export const plinthGLSL = `
vec3 plinthSurface(int base,int face,vec2 uv){
 int i=base+1+face*3;
 vec4 a=valueAt(i),b=valueAt(i+1),c=valueAt(i+2);
 return mix(mix(a.xyz,vec3(a.w,b.xy),uv.x),mix(c.yzw,vec3(b.zw,c.x),uv.x),uv.y);
}`;
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0);
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];

function boundary(faces, scale=1) {
  const charts=faces.map(([quad,normal])=>{
    const [a,b,c,d]=quad;
    const edge=sub(b,a);
    const outward=dot(cross(edge,sub(c,a)),normal)+dot(cross(sub(c,a),sub(d,a)),normal);
    if(!outward)throw Error('Degenerate plinth domain');
    return (outward>0?quad:[b,a,d,c]).map(p=>p.map(v=>v/scale));
  });
  const lo=[0,1,2].map(i=>Math.min(...charts.flatMap(chart=>chart.map(p=>p[i]))));
  const hi=[0,1,2].map(i=>Math.max(...charts.flatMap(chart=>chart.map(p=>p[i]))));
  return {
    regions:null, bounds:{min:lo,max:hi},
    domains:()=>charts.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)})),
    rows:[[plinthCarrierType,0,0,0],...charts.flatMap(([a,b,c,d])=>[
      [...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d],
    ])],
  };
}

export function plinthObjects(footprint, steps, inset) {
  const placement=footprint.layout.origin;
  const {W,D,w,d,spacing,back,low,wall,upper}=openInsetBoundary(inset,footprint,steps).mother.parameters;
  const {rise,width}=steps.parameters;
  const W2=W/2,D2=D/2;
  const rim = boundary([
    [[[-W2,-D2,wall],[-W2,D2,wall],[-W2,D2,upper],[-W2,-D2,upper]],[-1,0,0]],
    [[[W2,-D2,wall],[W2,D2,wall],[W2,D2,upper],[W2,-D2,upper]],[1,0,0]],
    [[[-W2,-D2,wall],[W2,-D2,wall],[W2,-D2,upper],[-W2,-D2,upper]],[0,-1,0]],
    [[[-W2,D2,wall],[W2,D2,wall],[W2,D2,upper],[-W2,D2,upper]],[0,1,0]],
  ],1024);
  const faces=[];
  for(const sign of [-1,1]){
    const outer=sign*w/2,inner=sign*width/2,shoulder=outer-sign*.4*rise;
    const A=[outer,-d,low], B=[outer,0,upper], C=[outer,0,upper-rise], E=[outer,2*rise-d,low];
    faces.push(
      [[A,[inner,-d,low],[inner,0,upper],B],[0,-1,2]],
      [[E,C,B,A],[sign,0,0]],
      [[[outer,-d,0],[outer,0,0],[outer,0,low],A],[sign,0,0]],
      [[[inner,-d,low],[inner,0,low],[inner,0,upper],[inner,0,upper]],[-sign,0,0]],
    );
    const [a,b,c]=[[shoulder,2*rise-d,low],[shoulder,0,low],[shoulder,0,upper-rise]];
    // Offset all three edges one rise inward. On the 1:2 slope this
    // reduces the vertical line by sqrt(5)/2 rises.
    const thickness=Math.sqrt(5)*rise/2;
    const [P,Q,R]=[
      [shoulder,a[1]+2*(rise+thickness),low+rise],
      [shoulder,-rise,low+rise],
      [shoulder,-rise,upper-1.5*rise-thickness],
    ];
    faces.push([[a,b,Q,P],[sign,0,0]],[[b,c,R,Q],[sign,0,0]],[[c,a,P,R],[sign,0,0]]);
  }
  const cheeks=boundary(faces);
  const transform=(x,y,s,k=1)=>[s*k,0,0,0,0,s*k,0,0,0,0,k,0,placement[0]+x,placement[1]+y,placement[2],1];
  return [
    {id:'rim',mother:rim,instances:[{id:'outer-rim',transform:transform(0,0,1,1024)}]},
    {id:'flight-cheeks',mother:cheeks,instances:[
      ...[-1,0,1].map(i=>({id:'front/'+(i+1),transform:transform(i*spacing,-D2,1)})),
      {id:'back/0',transform:transform(back,D2,-1)},
    ]},
  ];
}

export function readPlinthCheekBatch(footprint, steps, inset) {
  const groups=plinthObjects(footprint,steps,inset), rows=[], selectors=[];
  const b={key:'source001/plinth-cheeks-G01',kind:'plinthCheek',label:'台基上缘及四梯段侧坡',carrier:true,
    definitions:[],placements:[],sourceGroups:[],parentSourceGroups:[],instanceBounds:[],surfaceQuads:[],uiEntries:[],instanceRecords:[]};
  for(const group of groups){
    const {mother}=group,quads=mother.domains().length,offset=rows.length;
    rows.push(...mother.rows);
    b.definitions.push({id:group.id,offset,rows:mother.rows,mother,quads,bounds:mother.bounds,regions:null});
    b.uiEntries.push({first:b.placements.length,key:group.id,label:group.id==='rim'?'台基四面上缘':'梯段两侧斜边',instances:group.instances.length});
    for(const x of group.instances){
      const id='source001/165/plinth/'+x.id;
      b.placements.push(x.transform); b.sourceGroups.push(id); b.parentSourceGroups.push(165);
      b.instanceBounds.push(mother.bounds); b.surfaceQuads.push(quads);
      b.instanceRecords.push({id,sourceGroup:165,sourceComplete:false,physicalConnections:null,materialVolume:null});
      selectors.push(offset,quads);
    }
  }
  b.selectors=new Float32Array(selectors);
  b.carrierRows=new Float32Array(4096);
  b.carrierRows.set(rows.flat());
  b.usedDefinitionRows=rows.length;
  b.definitionVariableBytes=rows.length*16;
  b.vertexCapacity=6*Math.max(...b.surfaceQuads);
  return b;
}

export async function plinthCheekBatch() {
  const paths=['../../hall-footprint/H05/footprint.native.json','../../hall-foundation/H07/steps.native.json','../../hall-foundation/H08/envelope.native.json'];
  const docs=await Promise.all(paths.map(async path=>{
    const response=await fetch(new URL(path,import.meta.url));
    if(!response.ok)throw Error('Missing plinth dependency '+path);
    return response.json();
  }));
  return readPlinthCheekBatch(...docs);
}
