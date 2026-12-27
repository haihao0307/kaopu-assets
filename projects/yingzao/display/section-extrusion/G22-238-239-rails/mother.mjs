import {longBeamCarrierType} from '../F01-long/mother.mjs';

const scale=8;
const mix=(a,b,t)=>a+(b-a)*t;
const sub=(a,b)=>a.map((n,i)=>n-b[i]);
const normalY=(a,b,c)=>{const u=sub(b,a),v=sub(c,a);return u[2]*v[0]-u[0]*v[2];};
function SweptRail(profile,centers,axes){
  if(profile.length!==4||profile.some(x=>x.length!==2||!x.every(Number.isFinite))||
    centers.length!==66||centers.some(x=>x.length!==3||!x.every(Number.isFinite))||
    axes.length!==centers.length||axes.some(m=>m.length!==2||m.some(x=>x.length!==3||!x.every(Number.isFinite)))){
    throw new Error('Invalid 238/239 affine sweep stations');
  }
  const station=centers.map((center,i)=>profile.map(([r,s])=>
    center.map((n,k)=>(n+r*axes[i][0][k]+s*axes[i][1][k])/scale)));
  const faces=[];
  for(let k=1;k<station.length;k++)for(let i=0;i<4;i++){
    const j=(i+1)%4,low=station[k-1],high=station[k];
    faces.push([low[i],low[j],high[j],high[i]]);
  }
  for(const [q,sign] of [[station[0],-1],[station.at(-1),1]]){
    const [a,b,c,d]=q;
    faces.push(normalY(a,b,c)*sign>0?q:[b,a,d,c]);
  }
  const points=faces.flat();
  const bounds={min:[0,1,2].map(i=>Math.min(...points.map(p=>p[i]))),max:[0,1,2].map(i=>Math.max(...points.map(p=>p[i])))};
  const rows=[[longBeamCarrierType,0,0,0],...faces.flatMap(([a,b,c,d])=>[[...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d]])];
  return {bounds,rows,domains:()=>faces.map(([a,b,c,d])=>({position:(u,v)=>a.map((x,i)=>mix(mix(x,b[i],u),mix(d[i],c[i],u),v))})),
    position(){throw new Error('Historical material volume is not registered');}};
}

export function readRails238239Batches(doc){
  if(doc.schema!=='kaopu.001-238-239-affine-rails/1'||doc.sourceComplete!==true||doc.definitions.length!==2)
    throw new Error('Invalid full mirrored rail proof');
  const seen=new Set();
  return doc.definitions.map(({sourcePrototype,profile,centers,axes,instances})=>{
    if(![238,239].includes(sourcePrototype)||instances.length!==2)throw new Error('Invalid mirrored rail source family');
    const mother=SweptRail(profile,centers,axes),{bounds,rows}=mother,quads=mother.domains().length;
    const id='source001/full-mirrored-rail/'+sourcePrototype;
    const carrierRows=new Float32Array(4096),selectors=new Float32Array(2*instances.length);
    carrierRows.set(rows.flat());
    const records=instances.map(({sourceGroup,transform,sourceFaceResidual},i)=>{
      if(![2428,2429,8061,8062].includes(sourceGroup)||seen.has(sourceGroup)||transform.length!==16||
         !transform.every(Number.isFinite)||!(sourceFaceResidual>=0&&sourceFaceResidual<.00145978516)){
        throw new Error('Invalid mirrored rail source pose');
      }
      seen.add(sourceGroup);
      selectors.set([0,quads],2*i);
      return {id:'source001/'+sourceGroup,sourceGroup,sourceComplete:true,physicalConnections:null,materialVolume:null};
    });
    const placements=instances.map(({transform})=>transform.map((v,i)=>i<12&&i%4!==3?v*scale:v));
    return {key:id,kind:'affineRails238239',label:'238、239 族长曲线成对构件',carrier:true,
      definitions:[{id,offset:0,rows,quads,bounds,mother,regions:null}],placements,
      sourceGroups:records.map(r=>r.id),parentSourceGroups:records.map(r=>r.sourceGroup),instanceRecords:records,
      instanceBounds:placements.map(()=>bounds),surfaceQuads:placements.map(()=>quads),
      uiEntries:[{first:0,key:id,label:'来源同形族 '+sourcePrototype,instances:2}],carrierRows,selectors,
      usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
  });
}
export async function rails238239Batches(){
  const response=await fetch(new URL('./rails.native.json',import.meta.url));
  if(!response.ok)throw new Error('成对长曲线构件参数读取失败');
  return readRails238239Batches(await response.json());
}
