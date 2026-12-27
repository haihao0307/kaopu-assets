import {profileExtrusion} from '../../../r48/profile-extrusion.mjs';

const I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],UV=[[0,0],[1,0],[1,1],[0,1]];
const degree=Math.PI/180;

export function sloped44Outline(){
  const upper=x=>5.2631+x*Math.tan(20*degree);
  const underside=x=>-10.7+x*Math.tan(20*degree);
  const lowerCut=15.0042, shoulder=35.9774, endCap=35.965;
  const nose=Array.from({length:6},(_,i)=>{
    const a=(-66.244696+i*10.05842)*degree;
    return [-61.43572+31.654757*Math.cos(a),2.67746+31.654757*Math.sin(a)];
  });
  // The compressed small return is distinct from the rolled nose.
  const easedReturn=[[-19,-6.0226],[-18.7182,-4.4669],[-18.0537,-3.138],[-17,-2.0226]];
  return [
    ...nose,...easedReturn,[-17,upper(-17)],[0,upper(0)],[0,0],[10,0],[10,upper(10)],
    [70,upper(70)],[70,shoulder],[84.3671,shoulder],[84.3330,endCap],[91,endCap],
    [91,23.8852],[90,23.8852],[90,underside(90)],[70,underside(70)],[70,lowerCut],
    [60,lowerCut],[60,underside(60)],[40,underside(40)],[40,lowerCut],
    [30,lowerCut],[30,underside(30)],[10,underside(10)],[10,-6],[0,-6],
    [0,underside(0)],[-48,underside(-48)],
  ];
}

const dir=(a,b,c)=>[(b[1]-a[1])*(c[2]-a[2])-(b[2]-a[2])*(c[1]-a[1]),
  (b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]),(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])];
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);

export function sloped44Charts(unit,scope=null){
  const outline=sloped44Outline();
  const asc=outline.reduce((sum,p,i)=>{
    const q=outline[(i+1)%outline.length]; return sum+p[0]*q[1]-p[1]*q[0];
  },0)>0;
  if(asc)outline.reverse();
  let cap=0;
  const raw=profileExtrusion({axis:1,range:[41,51],outline},I).map(d=>{
    const coords=UV.map(q=>d.position(...q).map(x=>unit*x));
    if(d.kind==='cap'){
      const a=dir(...coords),b=dir(coords[0],coords[2],coords[3]);
      if((a[1]+b[1])*(cap%2?1:-1)<0) coords.reverse();
      cap++;
    }
    return coords;
  });
  return scope===null?raw:scope.map(i=>raw[i]);
}

export async function sloped44Batch(){
  const [r,s]=await Promise.all([
    fetch(new URL('../F02-lower/lower-wings.native.json',import.meta.url)),
    fetch(new URL('./support.native.json',import.meta.url)),
  ]);
  if(!r.ok||!s.ok)throw Error('44 slope and original poses unavailable');
  const d=(await r.json()).definitions.find(x=>x.sourcePrototype===44),proof=await s.json();
  if(proof.schema!=='kaopu.001-sloped44-source/1'||!proof.passed)throw Error('44 slope scope unverified');
  const charts=sloped44Charts(d.unit,proof.verifiedCharts),quads=charts.length;
  const rows=[[44,0,0,0],...charts.flatMap(([a,b,c,d])=>[[...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d]])];
  const bounds={min:[0,1,2].map(j=>Math.min(...charts.flatMap(q=>q.map(p=>p[j])))),
    max:[0,1,2].map(j=>Math.max(...charts.flatMap(q=>q.map(p=>p[j]))))};
  const mother={regions:null,bounds,domains:()=>charts.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)}))};
  const kind='slopedLowerWing44', key='source001/sloped-wing/44';
  const placements=d.instances.map(r=>r.transform), parents=d.instances.map(r=>r.sourceGroup);
  const carrierRows=new Float32Array(4096);
  carrierRows.set(rows.flat());
  const instanceRecords=parents.map(sourceGroup=>({id:key+'/'+sourceGroup,sourceGroup,sourceComplete:false,
    physicalConnections:null,materialVolume:null}));
  return {kind,key,label:'下檐 44 族斜长臂 · 局部',carrier:true,placements,instanceRecords,
    definitions:[{id:key,offset:0,rows,mother,quads,bounds,regions:null}],sourceGroups:instanceRecords.map(r=>r.id),
    parentSourceGroups:parents,instanceBounds:parents.map(()=>bounds),surfaceQuads:parents.map(()=>quads),
    uiEntries:[{first:0,key,label:'来源 44 · 斜长臂',instances:parents.length}],
    carrierRows,selectors:new Float32Array(parents.flatMap(()=>[0,quads])),usedDefinitionRows:rows.length,
    definitionVariableBytes:rows.length*16,vertexCapacity:6*quads};
}
