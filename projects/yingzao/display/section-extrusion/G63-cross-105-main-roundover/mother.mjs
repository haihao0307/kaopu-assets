import {packSectionDomains} from '../G13-ring-spans/mother.mjs';

export function mainRoundoverBoundary({circle,trim,transverse,lowerTip,noseReturn,flanges,bedStrips,sideWedges,sideBands,topMate}){
  const {center,radius,start,step,chords}=circle;
  if(![...center,radius,start,step,...trim.flat(),...transverse.flat(),...lowerTip,...noseReturn.flat(),
       ...flanges.flat(),...bedStrips.flat(),...sideWedges.flat(2),...sideBands.flat(),...topMate.flat()].every(Number.isFinite)||
       chords!==5||transverse.length!==6||!(radius>0&&step>0))throw Error('纵材卷杀参数或范围无效');
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const direction=(q,k,sign)=>{
    const p=q[1].map((v,i)=>v-q[0][i]),r=q[2].map((v,i)=>v-q[0][i]);
    return cross(p,r)[k]*sign>=0?q:q.reverse();
  };
  const point=(u,v)=>{
    const [y,inset,near,far]=transverse[v];
    const theta=start+step*u;
    const r=radius-inset;
    const [low,high]=trim;
    const pt=(x,z)=>[x,y,z];
    if(u===0)return pt(low[0]+near*low[2],low[1]+near*low[3]);
    if(u===chords)return pt(high[0]+far*high[2],high[1]+far*high[3]);
    return pt(center[0]+r*Math.cos(theta),center[1]+r*Math.sin(theta));
  };
  const faces=[];
  for(let v=1;v<transverse.length;v++){
    for(let u=1;u<=chords;u++)faces.push([point(u-1,v-1),point(u,v-1),point(u,v),point(u-1,v)]);
    const a=point(0,v-1),b=point(0,v);
    const [x,z]=lowerTip;
    faces.push([[x,a[1],z],a,b,[x,b[1],z]]);
    const end=trim[1],c=point(chords,v-1),d=point(chords,v);
    if(transverse[v-1][3]>0||transverse[v][3]>0)faces.push([c,[end[0],c[1],end[1]],[end[0],d[1],end[1]],d]);
  }
  for(const [x0,x1,z0,z1,y0,y1] of noseReturn)
    faces.push([[x0,y0,z0],[x1,y0,z1],[x1,y1,z1],[x0,y1,z0]]);
  for(const [x,a,b,z,h,sign] of flanges)
    faces.push(direction([[x,a,z],[x,b,z],[x,b,h],[x,a,h]],0,sign));
  for(const [a,b,c,d,z,sign] of bedStrips)
    faces.push(direction([[a,c,z],[b,c,z],[b,d,z],[a,d,z]],2,sign));
  for(const [y,sign,a,b,c] of sideWedges){
    const q=direction([[a[0],y,a[1]],[b[0],y,b[1]],[c[0],y,c[1]]],1,sign);
    faces.push([...q,q[2]]);
  }
  for(const [y,sign,a,b,z,w,h] of sideBands)
    faces.push(direction([[a,y,z],[b,y,w],[b,y,h],[a,y,h]],1,sign));
  for(const [a,b,y0,y1,z] of topMate)faces.push([[a,y0,z],[b,y0,z],[b,y1,z],[a,y1,z]]);
  return faces;
}
export async function crossingMainRoundoverBatches(){
  const read=async path=>{
    const response=await fetch(new URL(path,import.meta.url));
    if(!response.ok)throw Error('中央下部纵材端部或原位读取失败');
    return response.json();
  };
  const [doc,seats]=await Promise.all([read('./roundover.native.json'),read('../G26-cross-105-beds/beds.native.json')]);
  if(doc.schema!=='kaopu.001-cross-main-roundover/1'||doc.sourceComplete!==false||
      !doc.selected.length||doc.instances.length!==52||seats.schema!=='kaopu.001-common-cross-beds/1'||seats.instances.length!==52)
    throw Error('中央下部纵材原生范围不一致');
  const all=mainRoundoverBoundary(doc.section);
  const faces=doc.selected.map(([i,turn])=>{
    if(!all[i]||![0,1,2,3].includes(turn))throw Error('纵材端部图域索引无效');
    return all[i].slice(turn).concat(all[i].slice(0,turn));
  });
  const mother=packSectionDomains(faces,faces.flat()),{rows,bounds}=mother,quads=faces.length;
  const carrierRows=new Float32Array(4096),selectors=new Float32Array(doc.instances.length*2);
  carrierRows.set(rows.flat());
  const id='source001/common-cross-main-roundover',seen=new Set(),poses=new Map(seats.instances.map(item=>[item.sourceGroup,item]));
  const placements=[];
  const records=doc.instances.map(({sourceGroup,sourcePrototype,sourceResidual,priorOverlap},i)=>{
    const frame=poses.get(sourceGroup);
    if(seen.has(sourceGroup)||![105,233].includes(sourcePrototype)||frame?.sourcePrototype!==sourcePrototype
       ||frame.pose.length!==16||!frame.pose.every(Number.isFinite)
       ||!(sourceResidual>=0&&sourceResidual<.00145978516)
       ||priorOverlap.length!==2||priorOverlap.some(v=>!(v>=0&&v<.0001))) {
      throw Error('中央下部纵材原位或定向证据不一致');
    }
    seen.add(sourceGroup);
    placements.push(frame.pose);
    selectors.set([0,quads],i*2);
    return {id:`source001/${sourceGroup}/common-cross-main-roundover`,sourceGroup,sourcePrototype,
      sourceComplete:false,physicalConnections:null,materialVolume:null};
  });
  return {key:id,kind:'commonCrossingMainRoundover',label:'主纵材卷杀与槽口端界 · 局部',carrier:true,
    definitions:[{id,offset:0,rows,mother,quads,bounds,regions:null}],
    placements,sourceGroups:records.map(r=>r.id),parentSourceGroups:records.map(r=>r.sourceGroup),
    instanceBounds:records.map(()=>bounds),surfaceQuads:records.map(()=>quads),instanceRecords:records,
    uiEntries:[{first:0,key:id,label:'来源同形族 105、233',instances:52}],carrierRows,selectors,
    usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
}
