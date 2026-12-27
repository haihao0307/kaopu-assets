import {packSectionDomains} from '../G13-ring-spans/mother.mjs';

const stations=[0,1.5748032,4.7244096,9.4488192,15.748032];
const mid=11.03704;
const profiles={
  lowerRim:[[3.5433,8.2677175],[2.12598,10.3378],[1.06299,11.8904],[.35433,12.92545],[0,13.44298]],
  crown:[[3.76099,8.2677175],[2.49547,11.5748],[1.54636,14.0551],[.91363,15.70866],[.59729,16.53543]],
  heel:[[3.55005,0],[1.99098,2.1834],[.99884,3.82097],[.33744,4.91280],[.00671,5.45862]],
};
function axialRim(pairs,origin,sign,index,side){
  let [x,z]=pairs[index];
  if(side>0)x=mid-x;
  if(pairs===profiles.lowerRim&&side>0)x-=.01342;
  return [x,origin+sign*stations[index],z];
}
export function roofShoulderCharts(p){
  const charts=[];
  const add=(q,sign)=>charts.push(sign>0?q:q.reverse());
  // The upper bevel retains the full span. The flank below starts and ends at later sections.
  for(const side of [-1,1]){
    const L=p.topNear,R=p.topFar,near=p.centerNear,far=p.centerFar;
    const [x,z]=profiles.lowerRim.at(-1),[u,t]=profiles.crown.at(-1);
    const sx=side<0?x:mid-x-.01342, tx=side<0?u:mid-u,hx=side<0?.00671:mid-.00671;
    add([[sx,L,z],[tx,L,t],[tx,R,t],[sx,R,z]],-side);
    add([[sx,L,z],[sx,R,z],[hx,far,5.45862],[hx,near,5.45862]],-side);
  }
  for(const [start,heel,sign] of [[p.toe1,p.toe0,1],[p.capFrom,p.capTo,-1]]){
    for(let i=1;i<stations.length;i++){
      const rim=(family,j,side)=>axialRim(profiles[family],family==='heel'?heel:start,sign,j,side);
      for(const side of [-1,1]){
        add([rim('lowerRim',i-1,side),rim('crown',i-1,side),rim('crown',i,side),rim('lowerRim',i,side)],-side*sign);
        add([rim('lowerRim',i-1,side),rim('lowerRim',i,side),rim('heel',i,side),rim('heel',i-1,side)],-side*sign);
      }
      add([rim('crown',i-1,-1),rim('crown',i-1,1),rim('crown',i,1),rim('crown',i,-1)],sign);
    }
  }
  const underside=[[3.55005,0],[2.3689,.7874],[1.4831,1.378],[.8925,1.77165],[.59729,1.96851]];
  const liner=[[.59729,1.96851],[2.23163,1.76755],[3.87302,1.63623],[5.51852,1.57483]];
  const ring=liner.concat(liner.slice(0,-1).toReversed().map(([x,z])=>[mid-x,z]));
  for(const [start,end,boundary,sign] of [[p.toe1,p.toe0,p.centerNear,1],[p.capFrom,p.capTo,p.centerFar,-1]]){
    const solid=[[3.55005,start,8.2677175],[7.48703,start,8.2677175],[7.48703,end,0],[3.55005,end,0]];
    const undersideBevel=[[3.5433,start,8.2677175],[7.4803,start,8.2677175],[7.48703,end,0],[3.55005,end,0]];
    add(solid,sign);
    add(undersideBevel,-sign);
    for(const side of [-1,1]){
      for(let i=1;i<stations.length;i++){
        const q=[axialRim(profiles.heel,end,sign,i-1,side),axialRim(profiles.heel,end,sign,i,side),
          axialRim(underside,end,sign,i,side),axialRim(underside,end,sign,i-1,side)];
        add(q,-side*sign);
      }
    }
    const halfRings=[
      [[1.4831,4.7244096,1.378],[3.0877,5.07198,1.1968],[4.7001,5.41184,1.08485],[5.51852,5.57963,1.06330]],
      [[.8925,9.4488192,1.77165],[2.5218,9.59984,1.5741],[4.1581,9.74742,1.44616],[5.51852,9.86682,1.3979]],
      [[.59729,15.748032,1.96851],[2.23163,15.78945,1.76755],[3.87302,15.82994,1.63623],[5.51852,15.87046,1.57483]],
    ];
    const station=(x,y,z)=>[x,end+sign*y,z];
    const ringAt=([x,y,z],side)=>station(side<0?x:mid-x,y,z);
    for(const side of [-1,1]){
      for(let j=1;j<halfRings.length;j++){
        const [a,b]=halfRings.slice(j-1,j+1);
        for(let i=1;i<a.length;i++)add([a[i-1],a[i],b[i],b[i-1]].map(q=>ringAt(q,side)),side*sign);
      }
      const lip=station(mid/2,3.1540,.6503);
      const annulus=halfRings[0].map(q=>ringAt(q,side));
      const tip=ringAt([3.55005,0,0],side),rim=ringAt([2.3689,1.5748032,.7874],side);
      if(side<0){
        add([tip,rim,annulus[0],lip],-side*sign);
      }else{
        const notch=station(8.4619,1.29966,.6499);
        for(const t of [[tip,notch,lip],[notch,rim,lip],[rim,annulus[0],lip]])
          add([...t,t[2]],-side*sign);
      }
      for(let i=1;i<annulus.length;i++){
        const t=[lip,annulus[i-1],annulus[i]];
        add([...t,t[2]],-side*sign);
      }
    }
    const front=[station(7.48703,0,0),station(3.55005,0,0),station(mid/2,3.154,.6503)];
    add([...front,front[2]],sign);
    for(const side of [-1,1]){
      const x=side<0?.00671:mid-.00671,a=side<0?.59729:mid-.59729;
      add([[x,boundary,5.45862],[a,boundary,1.96851],[a,boundary+sign,1.96851],
        [x,boundary+sign,5.45862]],side*sign);
    }
    const length=[0,.04143,.08193,.12243,.08193,.04143,0];
    for(let i=1;i<ring.length;i++){
      const [[a,z],[b,t]]=ring.slice(i-1,i+1);
      add([[a,boundary+sign*length[i-1],z],[b,boundary+sign*length[i],t],
        [b,boundary+sign,t],[a,boundary+sign,z]],-sign);
    }
  }
  return charts;
}

export function readRoofShoulders(stock,proof){
  if(stock.schema!=='kaopu.001.roof-long-outer/1'||proof.schema!=='kaopu.001-roof-shoulder-support/1'
    ||proof.sourceComplete!==false||proof.families.length!==2)throw Error('檐承收肩来源格式不一致');
  return stock.definitions.map(({sourcePrototype,parameters,instances})=>{
    const prior=proof.families.find(d=>d.sourcePrototype===sourcePrototype);
    if(!prior||instances.length!==6||!(prior.maximumUnsupportedWidth>=0&&prior.maximumUnsupportedWidth<.00145978516))
      throw Error('檐承收肩原位或残差不一致');
    const charts=roofShoulderCharts(parameters);
    const faces=prior.charts.map(([index,k])=>{
      const q=charts[index];
      if(!q||![0,1].includes(k))throw Error('檐承收肩边界域失效');
      return [...q.slice(k),...q.slice(0,k)];
    });
    const mother=packSectionDomains(faces,faces.flat());
    const {rows,bounds}=mother,quads=faces.length;
    const id='source001/roof-long-shoulders/'+sourcePrototype;
    const carrierRows=new Float32Array(4096),selectors=new Float32Array(instances.length*2);
    carrierRows.set(rows.flat());
    const records=instances.map(({sourceGroup},i)=>{
      if(sourceGroup!==prior.sourceGroups[i])throw Error('檐承收肩父件不一致');
      selectors.set([0,quads],i*2);
      return {id:id+'/'+sourceGroup,sourceGroup,sourcePrototype,sourceComplete:false,physicalConnections:null,materialVolume:null};
    });
    return {key:id,kind:'roofLongShoulders',label:'双端檐承共用收肩 · 局部',carrier:true,
      definitions:[{id,offset:0,rows,mother,quads,bounds,regions:null}],placements:instances.map(r=>r.transform),
      sourceGroups:records.map(r=>r.id),parentSourceGroups:records.map(r=>r.sourceGroup),instanceBounds:records.map(()=>bounds),
      surfaceQuads:records.map(()=>quads),instanceRecords:records,uiEntries:[{first:0,key:id,label:'来源同形族 '+sourcePrototype,instances:6}],
      carrierRows,selectors,usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
  });
}
export async function roofLongShoulderBatches(){
  const read=async file=>{
    const result=await fetch(new URL(file,import.meta.url));
    if(!result.ok)throw Error('檐承收肩原生数据不可读');
    return result.json();
  };
  const [stock,proof]=await Promise.all([read('../G07-257-291/roof-long-outer.native.json'),read('./COVERAGE.json')]);
  return readRoofShoulders(stock,proof);
}
