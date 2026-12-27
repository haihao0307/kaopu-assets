import {intermediateCarrierType} from '../G01-middle/mother.mjs';
import {upperReuseInputs} from '../G47-upper-157-158-reuse/mother.mjs';

const unit=.3937008,pitch=.30194795;
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);

export function seatStock(){
  const stock=[];
  const add=(key,dir,q)=>stock.push({key,index:stock.length,
    points:(dir>0?q:[q[1],q[0],q[3],q[2]]).map(p=>p.map(x=>x*unit))});
  const lower=x=>33.08020219+pitch*x;
  const x0=85,x1=95;
  // The earlier 202 variant's through-seat cheeks begin at a lower
  // stop. This side keeps the same 3 / 4 half-width asymmetry while
  // its longitudinal lower edge rises to the source bay seat.
  for(const [x,dir] of [[x0,1],[x1,-1]])for(const [a,b] of [[-5,-4],[3,5]]){
    add('raised asymmetric slot end',dir,[[x,a,lower(x)],[x,b,lower(x)],[x,b,63],[x,a,63]]);
  }
  for(const y of [-4,3]){
    add('raised asymmetric slot cheek',Math.sign(y),[
      [x0,y,lower(x0)],[x0,y,63],[x1,y,63],[x1,y,lower(x1)],
    ]);
  }
  return stock;
}

export async function seatInputs(prior=null){
  const {poses}=await upperReuseInputs(prior);
  return {poses,stock:seatStock()};
}

const capacity=341;
function pack(poses,charts,part,proto){
  const referenceGroup=null; const quads=charts.length,id='upper-seat-157-158/'+proto+'/'+(part+1);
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
  const label=proto===0?'157／158 已核高侧槽座口':'来源 '+proto+' 已核高侧槽座口';
  return {key:'source001/'+id,kind:'upper157158SeatBoundaries',label,carrier:true,
    definitions:[{id,offset:0,rows,mother,quads,bounds,regions:null}],
    placements,parentSourceGroups,sourceGroups,carrierRows,selectors,
    instanceBounds:poses.map(()=>bounds),surfaceQuads:poses.map(()=>quads),
    instanceRecords:poses.map((r,i)=>({id:sourceGroups[i],sourceGroup:r.sourceGroup,sourcePrototype:r.sourcePrototype,
      referenceGroup,sourceComplete:false,physicalConnections:null,materialVolume:null})),
    uiEntries:[{first:0,key:id,label,instances:placements.length}],
    usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:6*quads,
  };
}

export async function upper157158SeatBatches(prior=null){
  const [{poses,stock},response]=await Promise.all([
    seatInputs(prior),fetch(new URL('./SUPPORT.json',import.meta.url)),
  ]);
  if(!response.ok)throw Error('Upper reuse source support is unavailable');
  const {schema,families,sourceChartKeys}=await response.json();
  if(schema!=='kaopu.001-upper-157-158-shared-seat/1'||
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





