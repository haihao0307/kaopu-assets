import {readSections} from '../G04-roof-spans/mother.mjs';
import {packSectionDomains} from '../G13-ring-spans/mother.mjs';

const scale=8;
const uv=[[0,0],[1,0],[1,1],[0,1]];

export async function ridge342Batches(){
  const response=await fetch(new URL('./ridge.native.json',import.meta.url));
  if(!response.ok)throw Error('方截面屋顶三跨参数读取失败');
  const doc=await response.json();
  if(doc.schema!=='kaopu.001-three-ridge-spans/1'||doc.sourceComplete!==true||
    doc.sourceGroup!==4760||doc.sourcePrototype!==342||doc.definitions.length!==3)
    throw Error('方截面屋顶三跨来源不一致');
  const {sourceGroup,sourcePrototype}=doc;
  return doc.definitions.map((record,i)=>{
    const {lower,upper,width,pose,centerBearingPlanes,inwardSourceBoundaryIndices,sourceResidual}=record;
    if(pose.length!==16||!pose.every(Number.isFinite)||!(width>0)||
      !(sourceResidual>=0&&sourceResidual<doc.tolerance))throw Error('方截面屋顶三跨姿态不一致');
    const outline=[...lower,...upper.slice().reverse()].reverse().map(p=>p.map(x=>x/scale));
    const [profile]=readSections({schema:'kaopu.001-repeated-roof-section/1',tolerance:doc.tolerance,
      definitions:[{sourcePrototype,depth:width/scale,outline,instances:[{sourceGroup,transform:pose,sourceFaceResidual:sourceResidual}]}]});
    const faces=profile.definitions[0].mother.domains().map((surface,j)=>{
      const points=uv.map(([u,v])=>surface.position(u,v));
      return inwardSourceBoundaryIndices.includes(j)?[points[1],points[0],points[3],points[2]]:points;
    });
    if(centerBearingPlanes!==null){
      const [x,z0,z1]=centerBearingPlanes.map(value=>value/scale),w=width/scale;
      const q=[[x,0,z0],[x,w,z0],[x,w,z1],[x,0,z1]];
      faces.push(q,q.slice().reverse());
    }
    const mother=packSectionDomains(faces,faces.flat()),{rows,bounds}=mother;
    const quads=mother.domains().length,id='source001/'+sourceGroup+'/ridge/'+i;
    const carrierRows=new Float32Array(4096);
    carrierRows.set(rows.flat());
    return {key:id,kind:'ridge342',label:'方截面屋顶三跨',carrier:true,
      definitions:[{id,offset:0,rows,mother,quads,bounds,regions:null}],
      placements:[pose.map((value,j)=>j<12&&j%4!==3?value*scale:value)],sourceGroups:[id],parentSourceGroups:[sourceGroup],
      instanceBounds:[bounds],surfaceQuads:[quads],instanceRecords:[{id,sourceGroup,sourcePrototype,sourceComplete:true,
        physicalConnections:null,materialVolume:null}],uiEntries:[{first:0,key:id,label:'独立源跨 '+(i+1),instances:1}],
      carrierRows,selectors:Float32Array.of(0,quads),usedDefinitionRows:rows.length,
      definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
  });
}
