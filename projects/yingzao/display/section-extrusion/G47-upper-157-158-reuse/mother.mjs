import {intermediateCarrierType} from '../G01-middle/mother.mjs';
import {bandWingBatch} from '../G12-bands/mother.mjs';
import {upper202Batches} from '../G19-upper-202/mother.mjs';
import {upper202AxisBatch} from '../G20-upper-202-axes/mother.mjs';
import {upper202WingBatch} from '../G21-upper-202-wings/mother.mjs';
import {upper202SideBatches} from '../G22-upper-202-sides/mother.mjs';
import {upper202BedBatches} from '../G23-upper-202-beds/mother.mjs';
import {upper202PackedHeelBatches} from '../G46-upper-202-crown-heel/packed.mjs';

const referenceGroup=1782;
const capacity=341;
const frames=new URL('../G14-lower-reuse/lower-reuse.native.json',import.meta.url);
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const corners=[[0,0],[1,0],[1,1],[0,1]];
const rowPoint=(m,p)=>p.map((_,i)=>m[i]*p[0]+m[4+i]*p[1]+m[8+i]*p[2]+m[12+i]);

export async function upperReuseInputs(prior=null){
  const canonical=prior??await bandWingBatch();
  const sourceIndex=canonical.parentSourceGroups.indexOf(referenceGroup);
  const ref=canonical.placements[sourceIndex];
  if(!ref)throw Error('202 reference pose is unavailable');
  const [catalog,frameResponse]=await Promise.all([
    Promise.all([upper202Batches(),upper202AxisBatch(),upper202WingBatch(),upper202SideBatches(canonical),
      upper202BedBatches(canonical),upper202PackedHeelBatches(canonical)]),
    fetch(frames),
  ]);
  if(!frameResponse.ok)throw Error('G14 shared lower poses are unavailable');
  const frame=await frameResponse.json();
  if(frame.schema!=='kaopu.001-reuse-1220-lower-body/1'||frame.referenceGroup!==referenceGroup){
    throw Error('G14 shared lower poses changed identity');
  }
  const poses=frame.groups.flatMap(g=>g.instances.map(meta=>({...meta,sourcePrototype:g.sourcePrototype})));
  const expressed=catalog.flat();
  const chartGroups=expressed.map(batch=>{
    const i=batch.parentSourceGroups.indexOf(referenceGroup);
    const d=batch.definitions.find(definition=>definition.offset===batch.selectors[2*i]);
    if(i<0||!d)throw Error('A reference chart definition could not be mapped');
    const m=batch.placements[i];
    const toReference=p=>{
      const v=rowPoint(m,p).map((x,k)=>x-ref[12+k]);
      return [0,4,8].map(a=>ref[a]*v[0]+ref[a+1]*v[1]+ref[a+2]*v[2]);
    };
    const key=batch.key;
    const rows=d.mother.domains().map((domain,index)=>({
      key, index, points:corners.map(uv=>toReference(domain.position(...uv))),
    }));
    return [key,rows];
  });
  return {poses,stock:chartGroups.flatMap(([,rows])=>rows)};
}

function pack(poses,charts,part,proto){
  const quads=charts.length,id='upper-shared-157-158/'+proto+'/'+(part+1);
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
  const label=proto===0?'157／158 共用上段中体':'来源 '+proto+' 已核验上段中体';
  return {key:'source001/'+id,kind:'upper157158SharedBoundaries',label,carrier:true,
    definitions:[{id,offset:0,rows,mother,quads,bounds,regions:null}],
    placements,parentSourceGroups,sourceGroups,carrierRows,selectors,
    instanceBounds:poses.map(()=>bounds),surfaceQuads:poses.map(()=>quads),
    instanceRecords:poses.map((r,i)=>({id:sourceGroups[i],sourceGroup:r.sourceGroup,sourcePrototype:r.sourcePrototype,
      referenceGroup,sourceComplete:false,physicalConnections:null,materialVolume:null})),
    uiEntries:[{first:0,key:id,label,instances:placements.length}],
    usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:6*quads,
  };
}

export async function upper157158SharedBatches(prior=null){
  const [{poses,stock},response]=await Promise.all([
    upperReuseInputs(prior),fetch(new URL('./SUPPORT.json',import.meta.url)),
  ]);
  if(!response.ok)throw Error('Upper reuse source support is unavailable');
  const {schema,families,sourceChartKeys}=await response.json();
  if(schema!=='kaopu.001-upper-157-158-exact-reuse/1'||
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

