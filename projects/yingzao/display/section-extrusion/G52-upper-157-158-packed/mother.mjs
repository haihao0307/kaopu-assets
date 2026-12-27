import {intermediateCarrierType} from '../G01-middle/mother.mjs';
import {upperReuseInputs} from '../G47-upper-157-158-reuse/mother.mjs';
import {mainStock} from '../G48-upper-157-158-main/mother.mjs';
import {wingStock} from '../G49-upper-157-158-wing/mother.mjs';
import {returnStock} from '../G50-upper-157-158-returns/mother.mjs';
import {seatStock} from '../G51-upper-157-158-seats/mother.mjs';

const referenceGroup=1782;
const capacity=341;
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const stages=[
  ['G47-upper-157-158-reuse','exact-reuse',null],
  ['G48-upper-157-158-main','shared-main',mainStock],
  ['G49-upper-157-158-wing','shared-wing',wingStock],
  ['G50-upper-157-158-returns','shared-return',returnStock],
  ['G51-upper-157-158-seats','shared-seat',seatStock],
];

async function verifiedStages(poses,reused){
  return Promise.all(stages.map(async ([path,key,make])=>{
    const response=await fetch(new URL('../'+path+'/SUPPORT.json',import.meta.url));
    if(!response.ok)throw Error('Missing 157/158 source support for '+key);
    const {schema,sourceChartKeys,families}=await response.json(),stock=make?make():reused;
    if(schema!=='kaopu.001-upper-157-158-'+key+'/1'||
      sourceChartKeys.length!==stock.length||sourceChartKeys.some((name,i)=>name!==stock[i].key+'/'+stock[i].index)){
      throw Error('157/158 stage source support identities changed for '+key);
    }
    for(const row of families){
      const ids=poses.filter(p=>row.prototype===0||p.sourcePrototype===row.prototype).map(r=>r.sourceGroup);
      if(ids.length!==row.sourceGroups.length||ids.some((id,i)=>id!==row.sourceGroups[i])){
        throw Error('157/158 stage pose identities changed for '+key);
      }
    }
    return families.map(f=>({prototype:f.prototype,charts:f.accepted.map(i=>stock[i].points)}));
  }));
}

function pack(poses,charts,part,proto){
  const quads=charts.length,id='upper-packed-157-158/'+proto+'/'+(part+1);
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
  const label=proto===0?'157／158 共用上段主体':'来源 '+proto+' 已核来源变体上段';
  return {key:'source001/'+id,kind:'upper157158PackedBoundaries',label,carrier:true,
    definitions:[{id,offset:0,rows,mother,quads,bounds,regions:null}],
    placements,parentSourceGroups,sourceGroups,carrierRows,selectors,
    instanceBounds:poses.map(()=>bounds),surfaceQuads:poses.map(()=>quads),
    instanceRecords:poses.map((r,i)=>({id:sourceGroups[i],sourceGroup:r.sourceGroup,sourcePrototype:r.sourcePrototype,
      referenceGroup,sourceComplete:false,physicalConnections:null,materialVolume:null})),
    uiEntries:[{first:0,key:id,label,instances:placements.length}],
    usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:6*quads,
  };
}


export async function upper157158PackedBatches(prior=null){
  const {poses,stock}=await upperReuseInputs(prior);
  const groups=(await verifiedStages(poses,stock)).flat();
  const take=(prototype)=>groups.filter(group=>group.prototype===prototype).flatMap(group=>group.charts);
  const fit=(charts,instances,prototype)=>{
    const total=Math.ceil(charts.length/capacity),size=Math.ceil(charts.length/total);
    return Array.from({length:total},(_,i)=>pack(instances,charts.slice(i*size,(i+1)*size),i,prototype));
  };
  return [0,157,158].flatMap(proto=>fit(take(proto),poses.filter(row=>proto===0||proto===row.sourcePrototype),proto));
}
