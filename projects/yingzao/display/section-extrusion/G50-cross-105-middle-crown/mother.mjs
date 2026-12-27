import {packSectionDomains} from '../G13-ring-spans/mother.mjs';

export function middleWingCrown(section) {
  const {left,width,base,height,rail,recess,intervals,mouth}=section;
  if(![left,width,base,height,rail,recess,...mouth,...intervals.flat()].every(Number.isFinite)||
      !(width>2*rail&&height>recess&&mouth[0]<mouth[1])||intervals.length!==2||
      intervals.some(([a,b])=>b-a<=2*recess))throw Error('中间横翼内冠截面无效');
  const right=left+width, up=base+height;
  const near=left+rail, far=right-rail;
  const faces=[];
  const flat=(a,b,x0,x1)=>[[x0,a,up],[x1,a,up],[x1,b,up],[x0,b,up]];
  const profile=(a,b)=>{
    const rim=(edge,sign)=>Array.from({length:4},(_,i)=>{
      const t=i*Math.PI/6;
      return [edge+sign*recess*(1-Math.cos(t)),up-recess*Math.sin(t)];
    });
    return [...rim(a,1),...rim(b,-1).reverse()];
  };
  for(const [a,b] of intervals){
    faces.push(flat(a,b,near,far));
    const curve=profile(a,b);
    for(const [x,sign] of [[near,-1],[far,1]]){
      for(let i=1;i<curve.length;i++){
        const [a0,z0]=curve[i-1],[b0,z1]=curve[i];
        const p=[x,a0,z0], q=[x,b0,z1], r=[x,b0,up], s=[x,a0,up];
        const face=sign>0?[p,q,r,s]:[q,p,s,r];
        // Each recess transition pinches to one point where it meets the crest.
        faces.push(face);
      }
    }
  }
  faces.push(flat(intervals[0][1],mouth[0],left,right),flat(mouth[1],intervals[1][0],left,right));
  for(const [x,sign] of [[left,-1],[right,1]]){
    const [a,b]=mouth, h=base+width/2;
    const q=[[x,a,base],[x,b,base],[x,b,h],[x,a,h]];
    faces.push(sign>0?q:q.reverse());
  }
  return faces;
}

export async function crossingMiddleWingBatches(){
  const read=async path=>{
    const response=await fetch(new URL(path,import.meta.url));
    if(!response.ok)throw Error('中间横翼内冠参数或原位读取失败');
    return response.json();
  };
  const [doc,seats]=await Promise.all([read('./middle.native.json'),read('../G26-cross-105-beds/beds.native.json')]);
  if(doc.schema!=='kaopu.001-middle-wing-crown/1'||doc.sourceComplete!==false||
      !doc.selected.length||doc.instances.length!==52||seats.schema!=='kaopu.001-common-cross-beds/1'||seats.instances.length!==52)
    throw Error('中间横翼内冠原生范围不一致');
  const all=middleWingCrown(doc.section), faces=doc.selected.map(i=>all[i]);
  if(faces.includes(undefined)||new Set(doc.selected).size!==faces.length)throw Error('中间横翼内冠边界索引无效');
  const mother=packSectionDomains(faces,faces.flat()),{rows,bounds}=mother,quads=faces.length;
  const carrierRows=new Float32Array(4096),selectors=new Float32Array(doc.instances.length*2);
  carrierRows.set(rows.flat());
  const id='source001/common-cross-middle-wing-crown',seen=new Set(),poses=new Map(seats.instances.map(item=>[item.sourceGroup,item]));
  const placements=[];
  const records=doc.instances.map(({sourceGroup,sourcePrototype,sourceResidual,priorOverlap},i)=>{
    const frame=poses.get(sourceGroup);
    if(seen.has(sourceGroup)||![105,233].includes(sourcePrototype)||frame?.sourcePrototype!==sourcePrototype
       ||frame.pose.length!==16||!frame.pose.every(Number.isFinite)
       ||!(sourceResidual>=0&&sourceResidual<.00145978516)
       ||priorOverlap.length!==2||priorOverlap.some(v=>!(v>=0&&v<.0001))) {
      throw Error('中间横翼内冠原位或定向证据不一致');
    }
    seen.add(sourceGroup);
    placements.push(frame.pose);
    selectors.set([0,quads],i*2);
    return {id:`source001/${sourceGroup}/common-cross-middle-wing-crown`,sourceGroup,sourcePrototype,
      sourceComplete:false,physicalConnections:null,materialVolume:null};
  });
  return {key:id,kind:'commonCrossingMiddleWing',label:'中间横翼内冠与槽下边界 · 局部',carrier:true,
    definitions:[{id,offset:0,rows,mother,quads,bounds,regions:null}],
    placements,sourceGroups:records.map(r=>r.id),parentSourceGroups:records.map(r=>r.sourceGroup),
    instanceBounds:records.map(()=>bounds),surfaceQuads:records.map(()=>quads),instanceRecords:records,
    uiEntries:[{first:0,key:id,label:'来源同形族 105、233',instances:52}],carrierRows,selectors,
    usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
}
