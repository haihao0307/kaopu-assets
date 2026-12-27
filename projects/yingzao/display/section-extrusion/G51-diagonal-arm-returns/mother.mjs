import {packSectionDomains} from '../G13-ring-spans/mother.mjs';
import {profileExtrusion} from '../../../r48/profile-extrusion.mjs';

const I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const uv=[[0,0],[1,0],[1,1],[0,1]];
const pitch=Math.PI*14/180;
const shift=.57625;
const move=([x,z])=>[x+shift*Math.cos(pitch),z+shift*Math.sin(pitch)];

export function section22Candidates({profiles}){
  const [body,pocket,pin]=profiles;
  const near=body.profile;
  const far=near.slice(0,6).concat(near.slice(5,10).map(move),near.slice(10));
  const slotRise=.71580;
  const relieved=near.slice(0,6).concat(near.slice(10,20),[[near[23][0],near[23][1]+slotRise]],near.slice(24));
  const results=[];
  function cap(profile,y,direction){
    const faces=profileExtrusion({axis:1,range:[y-1,y],outline:profile},I).filter(d=>d.kind==='cap');
    for(const f of faces){
      const q=uv.map(p=>f.position(...p));
      if(q[0][1]!==y)continue;
      const n=(q[1][2]-q[0][2])*(q[2][0]-q[0][0])-(q[1][0]-q[0][0])*(q[2][2]-q[0][2]);
      results.push(n*direction>0?q:q.reverse());
    }
  }
  cap(far,body.end,1);
  const [heelX,heelZ]=near[13], [shoulderX,shoulderZ]=near[14], [slopeX,slopeZ]=near[12];
  const bevelX=heelX+(slopeX-heelX)*(shoulderZ-heelZ)/(slopeZ-heelZ);
  const tipSeal=[[shoulderX,body.end,shoulderZ],[bevelX,body.end,shoulderZ],[heelX,body.end,heelZ]];
  results.push([...tipSeal,tipSeal[2]]);
  cap(pocket.profile.filter((p,i,a)=>!i||Math.hypot(p[0]-a[i-1][0],p[1]-a[i-1][1])>1e-7).map(move),pocket.end,1);
  const edges=(profile,a,b,filter=()=>true)=>profile.forEach(([x,z],i)=>{
    const [u,v]=profile[(i+1)%profile.length];
    const tipPlanes=[[near[25],near[0]],[near[13],near[14]]];
    const straightTip=tipPlanes.some(([p,q])=>{
      const onPlane=(x,z)=>Math.abs((x-p[0])*(q[1]-p[1])-(z-p[1])*(q[0]-p[0]))<1e-6;
      return onPlane(x,z)&&onPlane(u,v);
    });
    if(straightTip||!filter(i)||Math.hypot(x-u,z-v)<1e-7)return;
    const q=[[x,a,z],[u,a,v],[u,b,v],[x,b,z]];
    results.push(q,q.slice().reverse());
  });
  edges(near,body.start,pocket.start);
  edges(relieved,pocket.start,pocket.end);
  edges(far,pocket.end,body.end);
  edges(pocket.profile,pocket.start,pocket.end,i=>i>=2);
  edges(pin.profile,pin.start,pin.end,i=>i>=2);
  const ridge=[76.61634,near[10][1]];
  for(const [from,to,direction] of [[near[24],ridge,-1],[near[24],ridge,1]]){
    const [x,z]=from,[u,v]=to;
    const q=[[x,body.start,z],[u,body.start,v],[u,body.end,v],[x,body.end,z]];
    results.push(direction>0?q:q.reverse());
  }
  const inwardLower=[[15.169245,1.02791],[17.41655,1.87071],[19.53682,3.02789],
    [21.47372,4.47118],[23.18891,6.17198],[24.30053,7.63788]];
  const inwardUpper=[[0,5.00031],[2.11175,6.02271],[4.16430,7.26830],
    [6.09008,8.70215],[7.87186,10.31142],[9.162,11.71964]];
  for(const [outer,inner,tip] of [[near.slice(14,20),inwardLower,near[13]],[near.slice(0,6),inwardUpper,near[25]]]){
    const rails=[[0,0],[.6977,.66387],[1.4226,1],[2.1565,1],[2.8814,.66387],[body.end,0]]
      .map(([y,f])=>outer.map(([x,z],i)=>[x+f*(inner[i][0]-x),y,z+f*(inner[i][1]-z)]));
    for(let j=1;j<rails.length;j++){
      const [a,b]=rails.slice(j-1,j+1);
      for(let i=1;i<a.length;i++){
        const q=[a[i-1],a[i],b[i],b[i-1]];
        results.push(q,q.slice().reverse());
      }
    }
    const [tx,tz]=tip;
    const origin=[tx,0,tz];
    const rim=rails.map(row=>row[0]).concat([[tx,body.end,tz]]);
    for(let i=1;i<rim.length;i++){
      const q=[origin,rim[i-1],rim[i],rim[i]];
      results.push(q,q.slice().reverse());
    }
    const i=outer.length-1,[x,z]=outer[i];
    const border=[[x,0,z],[x,body.end,z]];
    const lines=[border,[rails[1][i],rails[4][i]],[rails[2][i],rails[3][i]]];
    for(let j=1;j<lines.length;j++){
      const [[a,b],[c,d]]=lines.slice(j-1,j+1);
      const q=[a,b,d,c];
      results.push(q,q.slice().reverse());
    }
  }
  return results;
}

export function readDiagonalReturns22(stock,proof){
  const doc=stock.definitions.find(d=>d.sourcePrototype===22);
  if(!doc||doc.instances.length!==4||proof.schema!=='kaopu.001-diagonal-arm-22-returns/1'||proof.sourceComplete!==false)
    throw Error('斜臂端面与原位范围不一致');
  const candidates=section22Candidates(doc);
  const faces=proof.domains.map(([i,k])=>{
    const q=candidates[i];
    if(!q||![0,1].includes(k))throw Error('斜臂端面域选择不一致');
    return [...q.slice(k),...q.slice(0,k)];
  });
  const mother=packSectionDomains(faces,faces.flat()),{rows,bounds}=mother,quads=faces.length;
  const id='source001/diagonal-returns/22';
  const carrierRows=new Float32Array(4096),selectors=new Float32Array(8);
  carrierRows.set(rows.flat());
  const instances=doc.instances.map(({sourceGroup},i)=>{
    if(sourceGroup!==proof.sourceGroups[i])throw Error('斜臂端面来源原位不一致');
    selectors.set([0,quads],2*i);
    return {id:id+'/'+sourceGroup,sourceGroup,sourcePrototype:22,sourceComplete:false,physicalConnections:null,materialVolume:null};
  });
  return {key:id,kind:'diagonalReturns22',label:'斜臂端部与回口 · 局部',carrier:true,
    definitions:[{id,offset:0,rows,mother,quads,bounds,regions:null}],
    placements:doc.instances.map(r=>r.transform),sourceGroups:instances.map(r=>r.id),parentSourceGroups:instances.map(r=>r.sourceGroup),
    instanceBounds:instances.map(()=>bounds),surfaceQuads:instances.map(()=>quads),instanceRecords:instances,
    uiEntries:[{first:0,key:id,label:'来源同形族 22',instances:4}],carrierRows,selectors,
    usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
}

export async function diagonalReturns22Batch(){
  const read=async path=>{
    const r=await fetch(new URL(path,import.meta.url));
    if(!r.ok)throw Error('斜臂端面原生数据不可读');
    return r.json();
  };
  const [stock,proof]=await Promise.all([read('../G17-diagonal-lobes/arms.native.json'),read('./COVERAGE.json')]);
  return readDiagonalReturns22(stock,proof);
}
