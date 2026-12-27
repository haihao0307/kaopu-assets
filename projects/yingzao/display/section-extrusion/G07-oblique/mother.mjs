import {profileExtrusion} from '../../../r48/profile-extrusion.mjs';
import {longBeamCarrierType} from '../F01-long/mother.mjs';

const identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const mix=(a,b,t)=>a+(b-a)*t;
export function openObliqueSection(outline,length,openSeam) {
  if(outline.length!==9||!(length>0&&Number.isFinite(length))||
      outline.some(v=>v.length!==2||!v.every(Number.isFinite))) throw new Error('Invalid oblique source section');
  if(JSON.stringify(openSeam)!==JSON.stringify([outline[0],outline.at(-1)])||
      !(Math.hypot(...outline[0].map((x,i)=>x-outline.at(-1)[i]))<.008)){
    throw new Error('The measured longitudinal seam must remain open');
  }
  const faces=[];
  for(let i=1;i<outline.length;i++){
    const [[x,z],[a,b]]=outline.slice(i-1,i+1);
    faces.push([[x,0,z],[a,0,b],[a,length,b],[x,length,z]]);
  }
  const charts=profileExtrusion({axis:1,range:[0,length],outline},identity);
  for(const chart of charts.filter(d=>d.kind==='cap')) {
    const ring=[[0,0],[1,0],[1,1],[0,1]].map(uv=>chart.position(...uv));
    const [a,b,c,d]=ring;
    const sign=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);
    const expected=a[1]===0?-1:1;
    const oriented=Math.abs(sign)>1e-12?sign:
      (c[2]-a[2])*(d[0]-a[0])-(c[0]-a[0])*(d[2]-a[2]);
    faces.push(oriented*expected>0?ring:[b,a,d,c]);
  }
  const x=outline.map(p=>p[0]),z=outline.map(p=>p[1]);
  return {bounds:{min:[Math.min(...x),0,Math.min(...z)],max:[Math.max(...x),length,Math.max(...z)]},
    rows:[[longBeamCarrierType,0,0,0],...faces.flatMap(([a,b,c,d])=>[[...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d]])],
    domains:()=>faces.map(([a,b,c,d])=>({position:(u,v)=>a.map((x,i)=>mix(mix(x,b[i],u),mix(d[i],c[i],u),v))})),
    position(){throw new Error('An open source seam has no verified material volume');},
  };
}
export function readOblique40Batch(doc) {
  if(doc.schema!=='kaopu.001-open-oblique-section/1'||doc.definitions.length!==1) throw new Error('Invalid open oblique document');
  const [{sourcePrototype,outline,openSeam,depth,instances}]=doc.definitions;
  if(sourcePrototype!==40||instances.length!==8) throw new Error('Unexpected oblique source roster');
  const mother=openObliqueSection(outline,depth,openSeam),{bounds,rows}=mother;
  const id='openOblique40', quads=mother.domains().length;
  const carrierRows=new Float32Array(4096),selectors=new Float32Array(instances.length*2);
  carrierRows.set(rows.flat());
  const seen=new Set();
  const instanceRecords=instances.map(({sourceGroup,sourceFaceResidual,transform},i)=>{
    if(!Number.isInteger(sourceGroup)||seen.has(sourceGroup)||transform.length!==16||!transform.every(Number.isFinite)||
        !(sourceFaceResidual>=0&&sourceFaceResidual<=doc.tolerance)) throw new Error('Invalid open oblique placement');
    seen.add(sourceGroup);
    selectors.set([0,quads],2*i);
    return {id:'source001/'+sourceGroup,sourceGroup,sourceComplete:true,openSeam:true,materialVolume:null,physicalConnections:null};
  });
  return {key:id,kind:id,label:'斜向开缝挤压件',carrier:true,definitions:[{id,offset:0,rows,quads,bounds,mother,regions:null}],
    placements:instances.map(r=>r.transform),sourceGroups:instanceRecords.map(r=>r.sourceGroup),
    parentSourceGroups:instanceRecords.map(r=>r.sourceGroup),surfaceQuads:instances.map(()=>quads),
    instanceBounds:instances.map(()=>bounds),instanceRecords,uiEntries:[{first:0,key:id,label:'来源同形族 40',instances:8}],
    carrierRows,selectors,usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
}
export async function oblique40Batch() {
  const r=await fetch(new URL('./section.native.json',import.meta.url));
  if(!r.ok) throw new Error('斜向开缝构件参数读取失败');
  return readOblique40Batch(await r.json());
}
