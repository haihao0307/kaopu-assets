import {longBeamCarrierType} from '../F01-long/mother.mjs';
const mix=(a,b,t)=>a+(b-a)*t;
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0);

function Shape(part,p){
  const faces=[];
  const add=(q,n)=>{
    const [a,b,c,d]=q;
    faces.push(dot(cross(sub(b,a),sub(c,a)),n)>0?q:[b,a,d,c]);
  };
  if(part==='seat'){
    const [x,y]=p.size;
    if(![x,y].every(v=>v>0&&Number.isFinite(v))||
      p.stations.some(([z,w],i)=>!Number.isFinite(z)||!Number.isFinite(w)||w<0||2*w>=Math.min(x,y)||
          (i>0&&z<=p.stations[i-1][0]))) throw new Error('Invalid chamfered bearing');
    const rings=p.stations.map(([z,a])=>[[a,a,z],[x-a,a,z],[x-a,y-a,z],[a,y-a,z]]);
    for(let k=1;k<rings.length;k++)for(let i=0;i<4;i++){
      const j=(i+1)%4;
      const low=rings[k-1],high=rings[k];
      faces.push([low[i],low[j],high[j],high[i]]);
    }
    add(rings[0],[0,0,-1]);
    add(rings.at(-1),[0,0,1]);
  }else{
    const {start:a,end:b,shoulder:c,height:h,width:w,loOrigin:L,hiOrigin:S}=p;
    if(![a,b,c,h,w,...L,...S].every(Number.isFinite)||!(a<c&&c<b&&w>0&&h>0))throw new Error('Invalid diagonal tail');
    const l=(a-L[0])*(h-L[1])/(b-L[0])+L[1];
    const u=(a-S[0])*(h-S[1])/(c-S[0])+S[1];
    for(const [y,n] of [[0,-1],[w,1]])add([[a,y,l],[a,y,u],[c,y,h],[b,y,h]],[0,n,0]);
    for(const [x,z,y,H,n] of [[a,u,c,h,1],[c,h,b,h,1],[a,l,b,h,-1]])add([[x,0,z],[y,0,H],[y,w,H],[x,w,z]],[0,0,n]);
  }
  const pts=faces.flat();
  const bounds={min:[0,1,2].map(i=>Math.min(...pts.map(p=>p[i]))),max:[0,1,2].map(i=>Math.max(...pts.map(p=>p[i])))};
  const rows=[[longBeamCarrierType,0,0,0],...faces.flatMap(([a,b,c,d])=>[[...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d]])];
  return {bounds,rows,domains:()=>faces.map(([a,b,c,d])=>({position:(u,v)=>a.map((x,i)=>mix(mix(x,b[i],u),mix(d[i],c[i],u),v))})),
    position(){throw new Error('Historical material volume is not registered');}};
}
export function readSeatTail109Batches(doc){
  if(doc.schema!=='kaopu.001-109-bearing-tail/1'||doc.sourceComplete!==false||doc.definitions.length!==2)throw new Error('Invalid 109 source document');
  const seen=new Set();
  return doc.definitions.map(({part,parameters,constituentComplete,instances})=>{
    if(!['seat','tail'].includes(part)||constituentComplete!==(part==='seat')||instances.length!==4)throw new Error('Invalid 109 source component');
    const mother=Shape(part,parameters),{bounds,rows}=mother,quads=mother.domains().length;
    const id='source001/109-bearing-tail/'+part;
    const carrierRows=new Float32Array(4096),selectors=new Float32Array(instances.length*2);
    carrierRows.set(rows.flat());
    const records=instances.map(({sourceGroup,transform,sourceFaceResidual},i)=>{
      const instanceId='source001/'+sourceGroup+'/bearing-tail/'+part;
      if(![897,898,9597,9598].includes(sourceGroup)||seen.has(instanceId)||transform.length!==16||
        !transform.every(Number.isFinite)||!(sourceFaceResidual>=0&&sourceFaceResidual<.00145978516)){
        throw new Error('Invalid 109 source pose');
      }
      seen.add(instanceId);
      selectors.set([0,quads],2*i);
      return {id:instanceId,sourceGroup,sourceComplete:false,constituentComplete,physicalConnections:null,materialVolume:null};
    });
    const placements=instances.map(r=>r.transform);
    return {key:id,kind:'seatTail109',label:'109 族削肩承座与斜向尾跨',carrier:true,
      definitions:[{id,offset:0,rows,quads,bounds,mother,regions:null}],placements,
      sourceGroups:records.map(r=>r.id),parentSourceGroups:records.map(r=>r.sourceGroup),instanceRecords:records,
      instanceBounds:placements.map(()=>bounds),surfaceQuads:placements.map(()=>quads),
      uiEntries:[{first:0,key:id,label:'来源同形族 109',instances:4}],carrierRows,selectors,
      usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
  });
}
export async function seatTail109Batches(){
  const r=await fetch(new URL('./parts.native.json',import.meta.url));
  if(!r.ok)throw new Error('109 族削肩承座与斜向尾跨参数读取失败');
  return readSeatTail109Batches(await r.json());
}
