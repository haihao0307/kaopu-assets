import {intermediateCarrierType} from '../G01-middle/mother.mjs';
import {upperReuseInputs} from '../G47-upper-157-158-reuse/mother.mjs';

const unit=.3937008, pitch=.30194795;
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);

export function mainStock(){
  const stock=[];
  const add=(key,dir,q)=>{
    stock.push({key,index:stock.length,points:(dir>0?q:[q[1],q[0],q[3],q[2]])
      .map(p=>p.map(x=>x*unit))});
  };
  const grade=[33.08020219,48.74908471,55.01663373,70.68551689];
  const h=(i,x)=>grade[i]+pitch*x;
  const x=(i,z)=>(z-grade[i])/pitch;
  const cross=(key,a,b,zA,zB,yA0,yA1,yB0,yB1,dir)=>add(key,dir,[
    [a,yA0,zA],[b,yB0,zB],[b,yB1,zB],[a,yA1,zA],
  ]);
  const top=(key,a,b,c,d,z,dir)=>cross(key,a,b,z,z,c,d,c,d,dir);
  const wall=(key,x,a,b,lo,hi,dir)=>add(key,dir,[
    [x,a,lo],[x,b,lo],[x,b,hi],[x,a,hi],
  ]);
  const flank=(key,y,a,b,loA,hiA,loB,hiB,normal=Math.sign(y))=>add(key,normal,[
    [a,y,loA],[a,y,hiA],[b,y,hiB],[b,y,loB],
  ]);

  const rise=44.09533,fall=95.98798;
  const mid=37.42779,foot=x(2,69),end80=80.6631;
  const toe=209.03355,eastStep=204.69765,crest=202.9633;
  const tip=(station)=>96.19746+(station-toe)*(110.55712-96.19746)/(eastStep-toe);
  for(const sign of [-1,1]){
    const outer=5*sign,inner=4*sign;
    flank('entry raised collar',outer,1,11,h(3,1),81.986756,h(3,11),81.986756);
    flank('plateau rising side',outer,11,mid,h(2,11),h(3,11),h(2,mid),h(3,mid));
    flank('plateau rising side',outer,mid,rise,h(2,mid),h(3,mid),h(2,rise),84);
    flank('plateau flat side',outer,rise,fall,h(2,rise),84,84,84);
    flank('lower wide socket web',outer,67,end80,27,48,27,48);
    flank('east run below receiver',outer,121,137,h(0,121),h(0,121),h(0,137),h(0,137));
    for(const [a,b,loA,hiA,loB,hiB] of [
      [137,142,h(0,137),84,h(0,142),84],[142,eastStep,h(0,142),h(1,142),h(0,eastStep),h(1,eastStep)],
      [eastStep,toe,h(0,eastStep),h(1,eastStep),h(0,toe),h(0,toe)],
    ])flank('east pointed wide web',outer,a,b,loA,hiA,loB,hiB);
    flank('east narrow receiver web',inner,142,crest,h(1,142),h(2,142),h(1,crest),h(2,crest));
    flank('east narrow receiver web',inner,crest,eastStep,h(1,crest),h(2,crest),h(1,eastStep),h(1,eastStep));
    flank('east narrow receiver web',inner,x(1,84),142,84,h(2,x(1,84)),h(1,142),h(2,142));
    flank('east narrow receiver web',inner,113.62954,x(1,84),h(2,113.62954),h(2,113.62954),84,h(2,x(1,84)));
    flank('entry inner riser',inner,1,11,69,h(3,1),69,h(3,11));
  }
  flank('side slot return',-4,85,95,h(1,85),63,h(1,95),63);
  top('wide plateau cap',rise,fall,-5,5,84,1);
  top('entry raised collar cap',1,11,-5,5,81.986756,1);
  top('lower wide socket seat',x(0,48),end80,-5,5,48,1);
  top('lower wide socket sole',67,end80,-5,5,27,-1);
  wall('lower wide socket end',end80,-5,5,27,48,1);
  cross('plateau lower grade',11,fall,h(2,11),84,-5,5,-5,5,-1);
  cross('plateau higher grade',11,rise,h(3,11),84,-5,5,-5,5,1);
  cross('east high roof shoulder',37,crest,h(2,37),h(2,crest),-4,4,-4,4,1);
  cross('east lower roof shoulder',142,crest,h(2,142),h(2,crest),-4,4,-4,4,1);
  cross('east wide roof shoulder',142,eastStep,h(1,142),h(1,eastStep),-5,5,-5,5,1);
  cross('east wide roof shoulder',142,eastStep,h(1,142),h(1,eastStep),-5,-4,-5,-4,1);
  cross('east wide roof shoulder',142,eastStep,h(1,142),h(1,eastStep),4,5,4,5,1);
  cross('east descending end base',121,toe,h(0,121),h(0,toe),-5,5,-5,5,-1);
  cross('east descending end base',137,toe,h(0,137),h(0,toe),-5,5,-5,5,-1);
  for(const [y0,y1] of [[-5,-4],[4,5],[-4,4]]){
    for(const [a,b] of [[crest,eastStep],[eastStep,toe]]){
      cross('inclined exit stop',a,b,tip(a),tip(b),y0,y1,y0,y1,1);
    }
  }
  wall('through seat lower step',121,-4,4,h(0,121),74,-1);

  // The two wings retain their own feet and inner clearance. The
  // same section, seat height and stations produce both left and right.
  const start=57,finish=67,z=27,shoulder=41.97744;
  top('wide crossing sole',start,finish,-48,48,z,-1);
  top('wide crossing center seat',start,finish,-4,4,32,1);
  for(const [a,b] of [[-48,-4],[4,48]])top('wide crossing crown',start,finish,a,b,shoulder,1);
  for(const [s,dir] of [[start,-1],[finish,1]]){
    wall('wide crossing center path',s,-4,4,z,32,dir);
    for(const [a,b] of [[-48,-4],[4,48]])wall('wide crossing axial cheeks',s,a,b,z,shoulder,dir);
  }
  for(const sign of [-1,1]){
    const [a,b]=[34*sign,48*sign].sort((u,v)=>u-v);
    const [c,d]=[36*sign,46*sign].sort((u,v)=>u-v);
    top('wide crossing foot crown',start,finish,a,b,z,1);
    top('wide crossing foot sole',56,68,c,d,21,-1);
    flank('wide crossing slot wall',4*sign,start,finish,32,shoulder,32,shoulder,-sign);
    flank('outer wing cap',48*sign,54,70,25,31,25,31);
    flank('outer wing cap',48*sign,start,finish,31,shoulder,31,shoulder);
    flank('inner foot returning strip',34*sign,54,57,25,31,25,31,-sign);
    flank('inner foot returning strip',34*sign,67,70,25,31,25,31,-sign);
    flank('inner foot returning strip',34*sign,start,finish,25,27,25,27,-sign);
    for(const [u,v,dir] of [[54,57,-1],[67,70,1]]){
      top('crossing foot top returns',u,v,a,b,31,1);
      wall('crossing foot outer return',dir<0?u:v,a,b,25,31,dir);
      wall('crossing foot inner return',dir<0?v:u,a,b,27,31,-dir);
    }
  }
  top('narrow return inner seat',-26,-14,-3,3,40,1);
  return stock;
}

export async function mainInputs(prior=null){
  const {poses}=await upperReuseInputs(prior);
  return {poses,stock:mainStock()};
}

const capacity=341;
function pack(poses,charts,part,proto){
  const referenceGroup=null; const quads=charts.length,id='upper-main-157-158/'+proto+'/'+(part+1);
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
  const label=proto===0?'157／158 共用上段斜贯材与横翼':'来源 '+proto+' 已核验上段斜贯材与横翼';
  return {key:'source001/'+id,kind:'upper157158MainBoundaries',label,carrier:true,
    definitions:[{id,offset:0,rows,mother,quads,bounds,regions:null}],
    placements,parentSourceGroups,sourceGroups,carrierRows,selectors,
    instanceBounds:poses.map(()=>bounds),surfaceQuads:poses.map(()=>quads),
    instanceRecords:poses.map((r,i)=>({id:sourceGroups[i],sourceGroup:r.sourceGroup,sourcePrototype:r.sourcePrototype,
      referenceGroup,sourceComplete:false,physicalConnections:null,materialVolume:null})),
    uiEntries:[{first:0,key:id,label,instances:placements.length}],
    usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:6*quads,
  };
}

export async function upper157158MainBatches(prior=null){
  const [{poses,stock},response]=await Promise.all([
    mainInputs(prior),fetch(new URL('./SUPPORT.json',import.meta.url)),
  ]);
  if(!response.ok)throw Error('Upper reuse source support is unavailable');
  const {schema,families,sourceChartKeys}=await response.json();
  if(schema!=='kaopu.001-upper-157-158-shared-main/1'||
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


