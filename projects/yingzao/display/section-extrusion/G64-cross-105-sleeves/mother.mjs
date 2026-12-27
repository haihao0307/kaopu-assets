import {packSectionDomains} from '../G13-ring-spans/mother.mjs';

const arcCenter=[11.24853337,-.12427506], radius=5.24999390;
const angle=178.64359796*Math.PI/180, step=-16.80577*Math.PI/180;
const shoulder=[[6,0],...[1,2].map(i=>[
  arcCenter[0]+radius*Math.cos(angle+i*step),arcCenter[1]+radius*Math.sin(angle+i*step),
]),[8,4]];

function oriented(q,axis,sign){
  const [a,b,c]=q,x=b.map((v,i)=>v-a[i]),y=c.map((v,i)=>v-a[i]);
  const i=(axis+1)%3,j=(axis+2)%3;
  return (x[i]*y[j]-x[j]*y[i])*sign>=0?q:q.reverse();
}

export function sleeveCandidateFaces({unit,origin,type,ramp}){
  if(![unit,...origin,...(ramp??[])].every(Number.isFinite)||unit<=0||!['near','far','upper'].includes(type))
    throw Error('套体参考架及尺寸无效');
  const limits=type==='near'?[[-7,-5],[-5,-3],[3,5],[5,7]]:[[-7,7]];
  const faces=[];
  for(const [a,b] of limits)faces.push([[-6,b,0],[6,b,0],[6,a,0],[-6,a,0]]);
  for(let i=1;i<shoulder.length;i++){
    const [x,z]=shoulder[i-1], [X,Z]=shoulder[i];
    for(const sign of [-1,1]){
      const y=x+1,Y=X+1;
      faces.push(oriented([[-x,sign*y,z],[x,sign*y,z],[X,sign*Y,Z],[-X,sign*Y,Z]],1,sign));
      const bands=type==='near'&&sign>0?[
        [-y,-5,-Y,-5],[-5,-3,-5,-3],[3,5,3,5],[5,y,5,Y],
      ]:type==='upper'&&sign<0?[[-y,-5,-Y,-5],[-5,5,-5,5],[5,y,5,Y]]:[[-y,y,-Y,Y]];
      for (const [a,b,c,d] of bands)
        faces.push(oriented([[sign*x,a,z],[sign*x,b,z],[sign*X,d,Z],[sign*X,c,Z]],0,sign));
    }
  }

  if(type==='near'){
    const slope=5.09678/14;
    const events=[[-6,0],...shoulder];
    for(const sign of [-1,1])for(let i=1;i<events.length;i++){
      const Y=sign*3,[x,z]=events[i-1],[X,Z]=events[i];
      const q=[[x,Y,z],[X,Y,Z],[X,Y,slope*(X+6)],[x,Y,slope*(x+6)]];
      faces.push(oriented(q,1,-sign));
    }
  }
  const x=type==='upper'?[-8,-5,5,8]:[-8,-6.5,-5,5,6.5,8];
  const y=[-9,-5,5,9];
  const get=(i,j)=>{
    if(i<0||i>=x.length-1||j<0||j>=3)return ()=>4;
    const center=(type==='upper'?1:2);
    if(i===center)return ()=>6;
    if(j!==1)return ()=>10;
    if(type==='upper'){
      if(i===2)return ()=>10;
      return X=>ramp[0]+(ramp[1]-ramp[0])*(X+8)/3;
    }
    return ()=>i===1||i===3?8:6;
  };
  for(let i=0;i<x.length-1;i++)for(let j=0;j<3;j++){
    const a=x[i],b=x[i+1],c=y[j],d=y[j+1],z=get(i,j);
    const h=z(a),k=z(b);
    faces.push(oriented([[a,c,h],[b,c,k],[b,d,k],[a,d,h]],2,1));
    for(const sign of [-1,1]){
      const X=x[i+(sign+1)/2], other=get(i+sign,j)(X), H=z(X);
      if(H>other){
        const openings=type==='near'&&X===8&&c===-5&&d===5
          ?[[c,-3,other],[c,-3,5.09678],[-3,3,5.09678],[3,d,other],[3,d,5.09678]]:[[c,d,other]];
        for(const [u,v,z0] of openings)faces.push(oriented([[X,u,z0],[X,v,z0],[X,v,H],[X,u,H]],0,sign));
      }
      const Y=y[j+(sign+1)/2], adjacent=get(i,j+sign);
      const baseL=adjacent(a),baseR=adjacent(b);
      if(h>=baseL&&k>=baseR && (h>baseL||k>baseR)){
        faces.push(oriented([[a,Y,baseL],[b,Y,baseR],[b,Y,k],[a,Y,h]],1,sign));
      }
    }
  }
  if(type==='near'){
    const [x,z]=shoulder[1],[X,Z]=shoulder[2];
    const join=(8.484375-origin[2])/unit;
    const next=x+(X-x)*(join-z)/(Z-z);
    for(const [a,b] of [[-5,-3],[3,5]]){
      faces.push(oriented([[x,a,z],[x,b,z],[next,b,join],[next,a,join]],0,1));
    }
  }
  return faces.map(q=>q.map(p=>p.map((x,i)=>origin[i]+unit*x)));
}

export async function crossingSleeveBatches() {
  const read=async path=>{
    const response=await fetch(new URL(path,import.meta.url));
    if(!response.ok)throw Error('套体参数或原位读取失败');
    return response.json();
  };
  const [doc,seats]=await Promise.all([read('./sleeves.native.json'),read('../G26-cross-105-beds/beds.native.json')]);
  if(doc.schema!=='kaopu.001-cross-sleeves/1'||doc.sourceComplete!==false||doc.sleeves.length!==3||
      doc.instances.length!==52||seats.schema!=='kaopu.001-common-cross-beds/1'||seats.instances.length!==52)
    throw Error('套体原生范围不一致');
  const all=doc.sleeves.flatMap(sleeveCandidateFaces);
  const faces=doc.selected.map(([i,turn])=>{
    if(!all[i]||![0,1].includes(turn))throw Error('套体槽界索引无效');
    return all[i].slice(turn).concat(all[i].slice(0,turn));
  });
  const mother=packSectionDomains(faces,faces.flat()),{rows,bounds}=mother,quads=faces.length;
  const carrierRows=new Float32Array(4096),selectors=new Float32Array(doc.instances.length*2);
  carrierRows.set(rows.flat());
  const id='source001/common-cross-sleeves',seen=new Set(),poses=new Map(seats.instances.map(item=>[item.sourceGroup,item]));
  const placements=[];
  const records=doc.instances.map(({sourceGroup,sourcePrototype,sourceResidual,priorOverlap},i)=>{
    const frame=poses.get(sourceGroup);
    if(seen.has(sourceGroup)||![105,233].includes(sourcePrototype)||frame?.sourcePrototype!==sourcePrototype
       ||frame.pose.length!==16||!frame.pose.every(Number.isFinite)
       ||!(sourceResidual>=0&&sourceResidual<.00145978516)
       ||priorOverlap.length!==2||priorOverlap.some(v=>!(v>=0&&v<.0001))) {
      throw Error('套体原位或定向证据不一致');
    }
    seen.add(sourceGroup);
    placements.push(frame.pose);
    selectors.set([0,quads],i*2);
    return {id:`source001/${sourceGroup}/common-cross-sleeves`,sourceGroup,sourcePrototype,
      sourceComplete:false,physicalConnections:null,materialVolume:null};
  });
  return {key:id,kind:'commonCrossingSleeves',label:'套体圆弧收分与阶槽 · 局部',carrier:true,
    definitions:[{id,offset:0,rows,mother,quads,bounds,regions:null}],
    placements,sourceGroups:records.map(r=>r.id),parentSourceGroups:records.map(r=>r.sourceGroup),
    instanceBounds:records.map(()=>bounds),surfaceQuads:records.map(()=>quads),instanceRecords:records,
    uiEntries:[{first:0,key:id,label:'来源同形族 105、233',instances:52}],carrierRows,selectors,
    usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
}
