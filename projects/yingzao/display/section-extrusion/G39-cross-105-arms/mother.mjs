import {packSectionDomains} from '../G13-ring-spans/mother.mjs';

const bandWidth=3.57873;
const rise=3.22086;
const crown=5.36809;
const radius=1.07362;
const arcSubdivisions=3;

const interpolate=(stations,x)=>{
  const i=stations.findIndex(([end],n)=>n>0&&x<=end+1e-9);
  if(i<0)throw Error('横翼边界站超出截面');
  const [[a,z],[b,w]]=stations.slice(i-1,i+1);
  return z+(w-z)*(x-a)/(b-a);
};

export function crossArmWalls({left,base,edges,meander,steps}) {
  if (![left,base,...edges,meander].every(Number.isFinite)||edges.length!==4||
      !edges.every((e,i)=>i===0||e>edges[i-1])||![4,5].includes(steps)||!(meander>0)) {
    throw Error('横翼连续截面数据无效');
  }
  const faces=[];
  for(const [edge,inner,side] of [[edges[0],edges[1],1],[edges[3],edges[2],-1]]) {
    const length=Math.abs(edge-inner);
    const mid=bandWidth;
    const lower=Array.from({length:steps+1},(_,i)=>[
      meander*i*(i+1)/(steps*(steps+1)),
      base+rise*(steps-i)*(steps-i+1)/(steps*(steps+1)),
    ]);
    lower.push([length,base]);
    const arc=t=>radius*(1-Math.cos(t*Math.PI/2));
    const drop=t=>radius*Math.sin(t*Math.PI/2);
    const upper=[[0,base+crown]];
    for(let i=0;i<=arcSubdivisions;i++){
      const t=i/arcSubdivisions;
      upper.push([mid+arc(t),base+crown-drop(t)]);
    }
    for(let i=arcSubdivisions;i>=0;i--){
      const t=i/arcSubdivisions;
      upper.push([length-arc(t),base+crown-drop(t)]);
    }
    if(upper.some(([x],i)=>i&&x<=upper[i-1][0])||meander>=length)
      throw Error('横翼收分与圆弧台肩顺序无效');
    const stations=[...new Set([...lower,...upper].map(([y])=>y))].sort((a,b)=>a-b);
    for(const [x,facing] of [[left,-1],[left+bandWidth,1]]){
      for(let i=1;i<stations.length;i++){
        const u=stations[i-1],v=stations[i];
        const a=edge+side*u,b=edge+side*v;
        const quad=[[x,a,interpolate(lower,u)],[x,b,interpolate(lower,v)],
                    [x,b,interpolate(upper,v)],[x,a,interpolate(upper,u)]];
        faces.push(side===facing?quad:quad.reverse());
      }
    }
  }
  return faces;
}

export async function crossingArmBatches() {
  const read=async path=>{
    const response=await fetch(new URL(path,import.meta.url));
    if(!response.ok)throw Error('交叉横翼边界或姿态无法读取');
    return response.json();
  };
  const [doc,seats]=await Promise.all([read('./arms.native.json'),read('../G26-cross-105-beds/beds.native.json')]);
  if(doc.schema!=='kaopu.001-cross-arm-walls/1'||doc.sourceComplete!==false||doc.sections.length!==3
       ||doc.instances.length!==52||seats.schema!=='kaopu.001-common-cross-beds/1'||seats.instances.length!==52)
    throw Error('交叉横翼原生范围不一致');
  const faces=doc.sections.flatMap(crossArmWalls);
  const mother=packSectionDomains(faces,faces.flat()),{rows,bounds}=mother,quads=faces.length;
  const carrierRows=new Float32Array(4096),selectors=new Float32Array(doc.instances.length*2);
  carrierRows.set(rows.flat());
  const id='source001/common-cross-arms',seen=new Set(),poses=new Map(seats.instances.map(item=>[item.sourceGroup,item]));
  const placements=[];
  const records=doc.instances.map(({sourceGroup,sourcePrototype,sourceResidual,priorOverlap},i)=>{
    const frame=poses.get(sourceGroup);
    if(seen.has(sourceGroup)||![105,233].includes(sourcePrototype)||frame?.sourcePrototype!==sourcePrototype
       ||frame.pose.length!==16||!frame.pose.every(Number.isFinite)
       ||!(sourceResidual>=0&&sourceResidual<.00145978516)
       ||priorOverlap.length!==2||priorOverlap.some(v=>!(v>=0&&v<.0001))) {
      throw Error('交叉横翼原位或定向证据不一致');
    }
    seen.add(sourceGroup);
    placements.push(frame.pose);
    selectors.set([0,quads],i*2);
    return {id:`source001/${sourceGroup}/common-cross-arms`,sourceGroup,sourcePrototype,
      sourceComplete:false,physicalConnections:null,materialVolume:null};
  });
  return {key:id,kind:'commonCrossingArms',label:'交叉横翼圆弧侧壁 · 局部',carrier:true,
    definitions:[{id,offset:0,rows,mother,quads,bounds,regions:null}],
    placements,sourceGroups:records.map(r=>r.id),parentSourceGroups:records.map(r=>r.sourceGroup),
    instanceBounds:records.map(()=>bounds),surfaceQuads:records.map(()=>quads),instanceRecords:records,
    uiEntries:[{first:0,key:id,label:'来源同形族 105、233',instances:52}],carrierRows,selectors,
    usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
}
