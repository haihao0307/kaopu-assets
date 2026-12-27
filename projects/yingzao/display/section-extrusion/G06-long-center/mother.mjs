import {longBeamCarrierType} from '../F01-long/mother.mjs';

const mix=(a,b,t)=>a+(b-a)*t;
export function readLongCenterBatch(doc) {
  if(doc.schema!=='kaopu.001-f249-main-run/1'||doc.sourceComplete!==false||
      !Number.isFinite(doc.start)||!Number.isFinite(doc.end)||doc.end<=doc.start||doc.section.length!==13||
      doc.section.some(p=>p.length!==2||!p.every(Number.isFinite))||doc.instances.length!==6) {
    throw new Error('Invalid family 249 center run');
  }
  const {start,end,section,instances}=doc;
  const length=end-start;
  const range=d=>section.map(p=>p[d]);
  const faces=section.map(([x,z],i)=>{
    const [u,w]=section[(i+1)%section.length];
    return [[x,0,z],[x,length,z],[u,length,w],[u,0,w]];
  });
  const rows=[[longBeamCarrierType,0,0,0],...faces.flatMap(([a,b,c,d])=>[[...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d]])];
  const bounds={min:[Math.min(...range(0)),0,Math.min(...range(1))],max:[Math.max(...range(0)),length,Math.max(...range(1))]};
  const mother={domains:()=>faces.map(([a,b,c,d])=>({position:(u,v)=>a.map((x,i)=>mix(mix(x,b[i],u),mix(d[i],c[i],u),v))})),
    position(){throw new Error('Only the verified exterior of this interval is registered');}};
  const carrierRows=new Float32Array(4096);
  carrierRows.set(rows.flat());
  const selectors=new Float32Array(instances.length*2);
  const quads=faces.length;
  const id='source001/f249-center-run';
  const seen=new Set();
  const placements=instances.map(({sourceGroup,transform,maximumUnsupportedWidth},i)=>{
    if(!Number.isInteger(sourceGroup)||seen.has(sourceGroup)||transform.length!==16||
        !transform.every(Number.isFinite)||!(maximumUnsupportedWidth>=0&&maximumUnsupportedWidth<.00145978516)){
      throw new Error('Invalid family 249 instance');
    }
    seen.add(sourceGroup);
    selectors.set([0,quads],i*2);
    const m=transform.slice();
    for(let k=0;k<3;k++)m[12+k]+=start*m[4+k];
    return m;
  });
  const instanceRecords=instances.map(({sourceGroup})=>({id:'source001/'+sourceGroup+'/f249-center',
    sourceGroup,sourceComplete:false,physicalConnections:null,materialVolume:null}));
  return {key:id,kind:'longCenter249',label:'249 族梁架中段',carrier:true,
    definitions:[{id,offset:0,rows,quads,bounds,mother,regions:null}],
    placements,sourceGroups:instanceRecords.map(r=>r.id),parentSourceGroups:instanceRecords.map(r=>r.sourceGroup),
    instanceBounds:instances.map(()=>bounds),surfaceQuads:instances.map(()=>quads),instanceRecords,
    uiEntries:[{first:0,key:id,label:'来源同形族 249',instances:instances.length}],
    carrierRows,selectors,usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6,
  };
}
export async function longCenterBatch() {
 const r=await fetch(new URL('./run.native.json',import.meta.url));
 if(!r.ok)throw new Error('249 族中段原生参数读取失败');
 return readLongCenterBatch(await r.json());
}
