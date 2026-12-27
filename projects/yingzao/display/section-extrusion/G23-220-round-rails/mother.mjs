import {longBeamCarrierType} from '../F01-long/mother.mjs';

const scale=8;
const mix=(a,b,t)=>a+(b-a)*t;
function roundRail(stations){
  if(stations.length!==5||stations.some(s=>s.length!==6||!s.every(Number.isFinite)||s[3]<=0||s[5]<=0)) {
    throw new Error('Invalid round rail stations');
  }
  const rings=stations.map(([x,y,z,r,dy,dz])=>Array.from({length:12},(_,i)=>{
    const a=-i*Math.PI/6,s=Math.sin(a);
    return [(x+r*Math.cos(a))/scale,(y+dy*s)/scale,(z+dz*s)/scale];
  }));
  const faces=[];
  for(let k=1;k<rings.length;k++) for(let i=0;i<12;i++){
    const j=(i+1)%12;
    faces.push([rings[k-1][i],rings[k-1][j],rings[k][j],rings[k][i]]);
  }
  for(const [idx,reverse] of [[0,true],[rings.length-1,true]]){
    const r=rings[idx],center=stations[idx].slice(0,3).map(x=>x/scale);
    for(let i=0;i<12;i++){
      const j=(i+1)%12;
      const [a,b]=reverse?[r[j],r[i]]:[r[i],r[j]];
      faces.push([center,a,b,b]);
    }
  }
  const points=faces.flat();
  const bounds={min:[0,1,2].map(i=>Math.min(...points.map(p=>p[i]))),max:[0,1,2].map(i=>Math.max(...points.map(p=>p[i])))};
  return {bounds,rows:[[longBeamCarrierType,0,0,0],...faces.flatMap(([a,b,c,d])=>[[...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d]])],
    domains:()=>faces.map(([a,b,c,d])=>({position:(u,v)=>a.map((x,i)=>mix(mix(x,b[i],u),mix(d[i],c[i],u),v))})),
    position(){throw new Error('Physical material volume is not registered');}};
}

export function readRail220Batch(doc){
  if(doc.schema!=='kaopu.001-round-station-rail220/1'||doc.sourceComplete!==true||doc.farCapDirection!==-1||
     doc.instances.length!==2)throw new Error('Invalid round rail 220 manifest');
  const mother=roundRail(doc.stations),{bounds,rows}=mother,quads=mother.domains().length;
  const id='source001/round-station-rail/220';
  const carrierRows=new Float32Array(4096),selectors=new Float32Array(4);
  carrierRows.set(rows.flat());
  const seen=new Set();
  const records=doc.instances.map(({sourceGroup,transform,sourceFaceResidual},i)=>{
    if(![2062,8428].includes(sourceGroup)||seen.has(sourceGroup)||transform.length!==16||
      !transform.every(Number.isFinite)||!(sourceFaceResidual>=0&&sourceFaceResidual<.00145978516)){
      throw new Error('Invalid round rail 220 source placement');
    }
    seen.add(sourceGroup);
    selectors.set([0,quads],2*i);
    return {id:'source001/'+sourceGroup,sourceGroup,sourceComplete:true,physicalConnections:null,
      materialVolume:null,sourceFarCapDirection:-1};
  });
  const placements=doc.instances.map(({transform})=>transform.map((v,i)=>i<12&&i%4!==3?v*scale:v));
  return {key:id,kind:'roundRail220',label:'220 族五站圆截面长件',carrier:true,
    definitions:[{id,offset:0,rows,quads,bounds,mother,regions:null}],placements,
    sourceGroups:records.map(r=>r.id),parentSourceGroups:records.map(r=>r.sourceGroup),instanceRecords:records,
    instanceBounds:placements.map(()=>bounds),surfaceQuads:placements.map(()=>quads),
    uiEntries:[{first:0,key:id,label:'来源同形族 220',instances:2}],carrierRows,selectors,
    usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
}
export async function rail220Batch(){
  const response=await fetch(new URL('./rail.native.json',import.meta.url));
  if(!response.ok)throw new Error('220 族五站圆截面长件读取失败');
  return readRail220Batch(await response.json());
}
