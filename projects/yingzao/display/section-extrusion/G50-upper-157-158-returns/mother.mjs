import {intermediateCarrierType} from '../G01-middle/mother.mjs';
import {upperReuseInputs} from '../G47-upper-157-158-reuse/mother.mjs';

const unit=.3937008,pitch=.30194795;
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);

export function returnStock(){
  const stock=[];
  const add=(key,dir,q)=>stock.push({key,index:stock.length,
    points:(dir>0?q:[q[1],q[0],q[3],q[2]]).map(p=>p.map(x=>x*unit))});
  const cross=(key,a,b,zA,zB,c,d,e,f,dir)=>add(key,dir,[
    [a,c,zA],[b,e,zB],[b,f,zB],[a,d,zA],
  ]);
  const wall=(key,x,a,b,loA,hiA,loB,hiB,dir)=>add(key,dir,[
    [x,a,loA],[x,b,loB],[x,b,hiB],[x,a,hiA],
  ]);
  const flank=(key,y,a,b,loA,hiA,loB,hiB,normal=Math.sign(y))=>add(key,normal,[
    [a,y,loA],[a,y,hiA],[b,y,hiB],[b,y,loB],
  ]);
  const h=(offset,x)=>offset+pitch*x;
  for(const [a,b,c,d,z] of [
    [121,137,-4,4,33.08020219],[95,111,-5,5,33.08020219],[1,11,-5,-4,70.68551689],[1,11,4,5,70.68551689],
  ])cross('shaft ledge underside',a,b,h(z,a),h(z,b),c,d,c,d,-1);
  for(const [a,b,dir] of [[85,95,1],[95,85,-1]]){
    wall('asymmetric seat collar wall',a,3,5,h(48.74908471,a),63,h(48.74908471,a),63,dir);
    wall('asymmetric seat collar wall',a,-5,-4,h(48.74908471,a),63,h(48.74908471,a),63,dir);
  }
  flank('asymmetric seat collar jamb',3,85,95,h(48.74908471,85),63,h(48.74908471,95),63);
  flank('asymmetric seat collar jamb',-4,85,95,h(48.74908471,85),63,h(48.74908471,95),63);
  for(const [a,dir] of [[1,1],[11,-1]])for(const [c,d] of [[-5,-4],[4,5]]){
    wall('upper entry side seat',a,c,d,69,h(70.68551689,a),69,h(70.68551689,a),dir);
  }
  for(const [x,z,a,b] of [[-28.02538,35.19832,-26,40],[-54.01633,50.02749,-51.99157533,54.986756]]){
    cross('wide western rounded return left edge',x,a,z,b,-5,-5,-5,-3,-1);
    cross('wide western rounded return right edge',x,a,z,b,5,5,3,5,-1);
  }

  const stages=[[15,27],[21.4,27.9],[26.2,29.7],[29.4,32.4],[31,36]];
  for(const [i,[a,za]] of stages.slice(0,-1).entries()){
    const [b,zb]=stages[i+1];
    add('short wing tapered floor',1,[[111,-a,za],[121,-a,za],[121,-b,zb],[111,-b,zb]]);
  }
  flank('short wing outer return',-31,111,121,36,42,36,42);
  const ring=Array.from({length:4},(_,i)=>{
    const t=i*Math.PI/6;
    return [[3*Math.sin(t),3-3*Math.cos(t)],i===0?[-.19076,1.448889]:[1.5*Math.sin(t),3-1.5*Math.cos(t)]];
  });
  for(const [a,b,t,u] of [[111,116,0,1],[116,121,1,0]]){
    const offset=h=>-(21-1.5*h);
    cross('short wing seated crown',a,b,42,42,-31,offset(t),-31,offset(u),1);
    for(const [i,start] of ring.slice(0,-1).entries()){
      const end=ring[i+1];
      const [r0,z0]=mix(...start,t),[r1,z1]=mix(...start,u),[r2,z2]=mix(...end,t),[r3,z3]=mix(...end,u);
      add('short wing radius crown return',-1,[
        [a,-18-r0,39+z0],[b,-18-r1,39+z1],[b,-18-r3,39+z3],[a,-18-r2,39+z2],
      ]);
    }
  }
  const endCap=[[18,27.421875,39],[19.5,27.6328125,39.401924],[20.598076,27.78723,40.5],
    [21,27.84375,42],[21.4,27.9,42],[26.2,29.7,42]];
  for(const [x,dir] of [[111,-1],[121,1]]){
    for(const [i,[a,lo,hi]] of endCap.slice(0,-1).entries()){
      const [b,loB,hiB]=endCap[i+1];
      wall('short wing axial exposed cheek',x,-b,-a,loB,hiB,lo,hi,dir);
    }
  }
  return stock;
}

export async function returnInputs(prior=null){
  const {poses}=await upperReuseInputs(prior);
  return {poses,stock:returnStock()};
}

const capacity=341;
function pack(poses,charts,part,proto){
  const referenceGroup=null; const quads=charts.length,id='upper-return-157-158/'+proto+'/'+(part+1);
  const bounds={
    min:[0,1,2].map(i=>Math.min(...charts.flatMap(q=>q.map(p=>p[i])))),
    max:[0,1,2].map(i=>Math.max(...charts.flatMap(q=>q.map(p=>p[i])))),
  };
  const rows=[[intermediateCarrierType,0,0,0],...charts.flatMap(([a,b,c,d])=>[
    [...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d],
  ])];
  const mother={bounds,rows,regions:null,position(){throw Error('Explicit boundary domains');},
    domains:()=>charts.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)}))};
  const carrierRows=new Float32Array(4096);
  carrierRows.set(rows.flat());
  const parentSourceGroups=poses.map(row=>row.sourceGroup);
  const sourceGroups=poses.map(row=>'source001/'+row.sourceGroup+'/'+id);
  const placements=poses.map(row=>row.pose);
  const selectors=new Float32Array(placements.length*2);
  for(let i=0;i<placements.length;i++)selectors[i*2+1]=quads;
  const label=proto===0?'157／158 已核座口内壁与短翼折返':'来源 '+proto+' 已核座口内壁与短翼折返';
  return {key:'source001/'+id,kind:'upper157158ReturnBoundaries',label,carrier:true,
    definitions:[{id,offset:0,rows,mother,quads,bounds,regions:null}],
    placements,parentSourceGroups,sourceGroups,carrierRows,selectors,
    instanceBounds:poses.map(()=>bounds),surfaceQuads:poses.map(()=>quads),
    instanceRecords:poses.map((r,i)=>({id:sourceGroups[i],sourceGroup:r.sourceGroup,sourcePrototype:r.sourcePrototype,
      referenceGroup,sourceComplete:false,physicalConnections:null,materialVolume:null})),
    uiEntries:[{first:0,key:id,label,instances:placements.length}],
    usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:6*quads,
  };
}

export async function upper157158ReturnBatches(prior=null){
  const [{poses,stock},response]=await Promise.all([
    returnInputs(prior),fetch(new URL('./SUPPORT.json',import.meta.url)),
  ]);
  if(!response.ok)throw Error('Upper reuse source support is unavailable');
  const {schema,families,sourceChartKeys}=await response.json();
  if(schema!=='kaopu.001-upper-157-158-shared-return/1'||
     sourceChartKeys.some((key,i)=>key!==stock[i].key+'/'+stock[i].index)||
     sourceChartKeys.length!==stock.length)throw Error('Upper reuse source support changed identity');
  return families.flatMap(({prototype,sourceGroups,accepted})=>{
    const sourcePoses=poses.filter(r=>sourceGroups.includes(r.sourceGroup));
    if(sourcePoses.length!==sourceGroups.length)throw Error('Missing supported upper reuse pose');
    const charts=accepted.map(i=>stock[i].points);
    if(!charts.length)return [];
    const batches=Math.ceil(charts.length/capacity),span=Math.ceil(charts.length/batches);
    return Array.from({length:batches},(_,i)=>pack(sourcePoses,charts.slice(i*span,(i+1)*span),i,prototype));
  });
}




