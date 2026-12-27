import {profileExtrusion} from '../../../r48/profile-extrusion.mjs';

const identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const uv=[[0,0],[1,0],[1,1],[0,1]];
const radians=Math.PI/180;
const arc=(x,z,r,start,step,count)=>Array.from({length:count},(_,i)=>{
  const angle=(start+step*i)*radians;
  return [x+r*Math.cos(angle),z+r*Math.sin(angle)];
});
const bearingSlope=(21-13.924145)/19.4;

function profiles(){
  const broadReturn=arc(-33.69765,4.45150,4.50583,-81.09289,-24.56372,4);
  const tightReturn=arc(-38.83776,5.53249,3.18357,-109.19812,-38.71528,3);
  return [
    [...broadReturn,...tightReturn,[-30,5.9+12*bearingSlope],[-30,2],[-31.5,2],[-31.5,0]],
    [[-20,2],[-20,21-19.4*bearingSlope],[-.6,21],[3,21],[3,15],[0,15],[0,0],[-18.5,0],[-18.5,2]],
    [[10,0],[10,15],[7,15],[7,21],[19.6,21],[48.6,0]],
  ];
}

const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
function sectionCharts(axis,range,outline){
  let cap=0;
  const [first,second]=[0,1,2].filter(i=>i!==axis);
  return profileExtrusion({axis,range,outline},identity).flatMap(domain=>{
    const chart=uv.map(point=>domain.position(...point));
    if(domain.kind!=='cap') return [chart,chart.toReversed()];
    const normalArea=chart.reduce((sum,p,i)=>{
      const next=chart[(i+1)%chart.length];
      return sum+(p[first]*next[second]-p[second]*next[first])*(axis===1?-1:1);
    },0);
    if(normalArea*(cap%2?1:-1)<0) chart.reverse();
    cap++;
    return [chart];
  });
}

function longitudinalSections(){
  const upperShoulder=[[10,15],...arc(15.24859,14.87571,5.25006,161.83776,-16.80564,2),[12,19],[12,21],[42,21],[42,15]];
  const diag=3*Math.sqrt(3)/2;
  const roundedBed=[[10,15],[13-diag,13.5],[11.5,15-diag],[13,12],
    [38,12],[39.5,15-diag],[38+diag,13.5],[41,15]];
  const reflected=(edge,outline)=>outline.map(([y,z])=>[edge-y,z]).toReversed();
  return [
    [[3,7],upperShoulder], [[3,7],reflected(92,upperShoulder)],
    [[1,9],roundedBed],[[1,9],roundedBed.map(([y,z])=>[y+41,z])],
  ].flatMap(([range,outline])=>sectionCharts(0,range,outline));
}

function bedCharts(){
  const plane=(x0,x1,y0,y1,z)=>[[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]];
  return [
    ...[ [10,41],[51,82] ].flatMap(([a,b])=>[plane(1,9,a,b,15),plane(3,7,a,b,15).reverse()]),
    plane(0,10,41,42,15).reverse(),plane(0,10,50,51,15).reverse(),
    plane(0,10,41,42,15),plane(0,10,50,51,15),
    plane(0,10,12,41,0).reverse(),plane(0,10,51,80,0).reverse(),plane(0,10,41,51,0).reverse(),
    plane(3,7,42,50,21),
  ];
}

export function upper74Charts(unit=1){
  const charts=[
    ...profiles().flatMap(outline=>sectionCharts(1,[41,51],outline.toReversed())),
    ...longitudinalSections(),...bedCharts(),
  ];
  return charts.map(q=>q.map(p=>p.map(x=>x*unit)));
}

export async function upper74WingBatch(){
  const [r,s]=await Promise.all([
    fetch(new URL('../F02-lower/lower-wings.native.json',import.meta.url)),
    fetch(new URL('./support.native.json',import.meta.url)),
  ]);
  if(!r.ok||!s.ok) throw Error('74 upper wing parameters or source verification unavailable');
  const d=(await r.json()).definitions.find(x=>x.sourcePrototype===74), proof=await s.json();
  if(proof.schema!=='kaopu.001-upper74-source/1'||!proof.passed) throw Error('74 upper wing verification unavailable');
  const generated=upper74Charts(d.unit);
  const charts=proof.verifiedCharts.map(i=>generated[i]), quads=charts.length;
  const rows=[[44,0,0,0], ...charts.flatMap(([a,b,c,d])=>[[...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d]])];
  const bounds={min:[0,1,2].map(i=>Math.min(...charts.flatMap(q=>q.map(p=>p[i])))),
    max:[0,1,2].map(i=>Math.max(...charts.flatMap(q=>q.map(p=>p[i]))))};
  const mother={regions:null,bounds,domains:()=>charts.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)}))};
  const key='source001/upper-wing/74';
  const placements=d.instances.map(r=>r.transform), parents=d.instances.map(r=>r.sourceGroup);
  const carrierRows=new Float32Array(4096);
  carrierRows.set(rows.flat());
  const instanceRecords=parents.map(sourceGroup=>({id:key+'/'+sourceGroup,sourceGroup,sourceComplete:false,
    physicalConnections:null,materialVolume:null}));
  return {kind:'upper74Wing',key,label:'下檐 74 族上部接合 · 局部',carrier:true,placements,instanceRecords,
    definitions:[{id:key,offset:0,rows,mother,quads,bounds,regions:null}],sourceGroups:instanceRecords.map(r=>r.id),
    parentSourceGroups:parents,instanceBounds:parents.map(()=>bounds),surfaceQuads:parents.map(()=>quads),
    uiEntries:[{first:0,key,label:'来源 74 · 上部接合',instances:parents.length}],
    carrierRows,selectors:new Float32Array(parents.flatMap(()=>[0,quads])),usedDefinitionRows:rows.length,
    definitionVariableBytes:rows.length*16,vertexCapacity:6*quads};
}
