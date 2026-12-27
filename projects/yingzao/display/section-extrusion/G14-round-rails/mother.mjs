import {longBeamCarrierType} from '../F01-long/mother.mjs';

const scale=8;
const mix=(a,b,t)=>a+(b-a)*t;
function roundRail(stations){
  if(stations.length!==7||stations.some(s=>s.length!==6||!s.every(Number.isFinite)||s[3]<=0||s[5]<=0)) {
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
  for(const [idx,reverse] of [[0,true],[rings.length-1,false]]){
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

export function readRoundRailBatches(doc){
  if(doc.schema!=='kaopu.001-round-station-rail/1'||doc.sourceComplete!==true||doc.definitions.length!==4)
    throw new Error('Invalid round rail document');
  const seen=new Set();
  return doc.definitions.map(({sourcePrototype,stations,instances})=>{
    if(![85,145,171,176].includes(sourcePrototype)||instances.length!==2)throw new Error('Invalid round rail scope');
    const mother=roundRail(stations),{bounds,rows}=mother,quads=mother.domains().length;
    const id='source001/round-station-rail/'+sourcePrototype;
    const carrierRows=new Float32Array(4096),selectors=new Float32Array(2*instances.length);
    carrierRows.set(rows.flat());
    const records=instances.map(({sourceGroup,transform,sourceFaceResidual},i)=>{
      if(!Number.isInteger(sourceGroup)||seen.has(sourceGroup)||transform.length!==16||!transform.every(Number.isFinite)||
        !(sourceFaceResidual>=0&&sourceFaceResidual<.00145978516))throw new Error('Invalid round rail source pose');
      seen.add(sourceGroup);
      selectors.set([0,quads],2*i);
      return {id:'source001/'+sourceGroup,sourceGroup,sourceComplete:true,physicalConnections:null,materialVolume:null};
    });
    const placements=instances.map(({transform})=>transform.map((v,i)=>i<12&&i%4!==3?v*scale:v));
    return {key:id,kind:'roundStationRail',label:'七站圆截面长件',carrier:true,
      definitions:[{id,offset:0,rows,quads,bounds,mother,regions:null}],placements,
      sourceGroups:records.map(r=>r.id),parentSourceGroups:records.map(r=>r.sourceGroup),instanceRecords:records,
      instanceBounds:instances.map(()=>bounds),surfaceQuads:instances.map(()=>quads),
      uiEntries:[{first:0,key:id,label:'来源同形族 '+sourcePrototype,instances:2}],
      carrierRows,selectors,usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
  });
}
export async function roundRailBatches(){
  const response=await fetch(new URL('./rail-round.native.json',import.meta.url));
  if(!response.ok)throw new Error('七站圆截面长件参数读取失败');
  return readRoundRailBatches(await response.json());
}
