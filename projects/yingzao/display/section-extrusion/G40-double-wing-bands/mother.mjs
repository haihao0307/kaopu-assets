import {packSectionDomains} from '../G13-ring-spans/mother.mjs';
import {bandCrossingBatch} from '../G11-bands/mother.mjs';

const unit=.3937008;
const layouts={
  223:{crosses:[25,135],halfSpan:31,shoulderRun:16,steps:4},
  231:{crosses:[20,178],halfSpan:36,shoulderRun:20,steps:5},
};
function interpolate(stations,u) {
  const index=stations.findIndex(([end],i)=>i>0&&u<=end+1e-10);
  const [[a,h],[b,k]]=stations.slice(index-1,index+1);
  return h+(k-h)*(u-a)/(b-a);
}
export function doubleWingEnds({crosses,halfSpan,shoulderRun,steps}) {
  const lower=Array.from({length:steps+1},(_,i)=>[
    shoulderRun*i*(i+1)/(steps*(steps+1)),
    6+9*(steps-i)*(steps-i+1)/(steps*(steps+1)),
  ]);
  lower.push([halfSpan,6]);
  const arc=Array.from({length:4},(_,i)=>i*Math.PI/6);
  const inner=halfSpan-5;
  const upper=[[0,21],...arc.map(a=>[10+3*(1-Math.cos(a)),21-3*Math.sin(a)]),
    ...arc.slice().reverse().map(a=>[inner-3*(1-Math.cos(a)),21-3*Math.sin(a)]),
    [halfSpan-4,21],[halfSpan-4,11],[halfSpan,11]];
  const breaks=[...new Set([...lower,...upper].map(([u])=>u))].sort((a,b)=>a-b);
  const profile=upper.slice(0,-2);
  const limit=halfSpan-4;
  const rows=[];
  for(let i=1;i<breaks.length;i++){
    const a=breaks[i-1],b=breaks[i];
    if(a>=limit)continue;
    rows.push([a,b,interpolate(lower,a),interpolate(lower,b),interpolate(profile,a),interpolate(profile,b)]);
  }
  const center=[[-4,6],[4,6],[4,11],[-4,11]];
  const face=(x,side,list)=>list.map(([y,z])=>[x,y*side,z].map(v=>v*unit));
  const stationWalls=crosses.flatMap(x=>[[x,-1],[x+10,1]].flatMap(([x,facing])=>{
    const wings=[-1,1].flatMap(side=>rows.map(([a,b,lo,hi,topA,topB])=>{
      const q=face(x,side,[[a-halfSpan,lo],[b-halfSpan,hi],[b-halfSpan,topB],[a-halfSpan,topA]]);
      return side===facing?q:q.reverse();
    }));
    const floor=face(x,1,center);
    return [...wings,facing>0?floor:floor.reverse()];
  }));
  const crossSweep=crosses.flatMap(x=>[-1,1].flatMap(side=>{
    const sweep=(a,b,z,t)=>{
      const u=side*(a-halfSpan),v=side*(b-halfSpan);
      return [[x,u,z],[x+10,u,z],[x+10,v,t],[x,v,t]].map(p=>p.map(k=>k*unit));
    };
    const top=rows.map(([a,b,,,z,t])=>{
      const q=sweep(a,b,z,t);
      return side>0?q:q.reverse();
    });
    const underside=rows.map(([a,b,z,t])=>{
      const q=sweep(a,b,z,t);
      return side<0?q:q.reverse();
    });
    const outer=side*halfSpan;
    const toes=[[x,outer,15],[x+10,outer,15],[x+10,outer,21],[x,outer,21]].map(p=>p.map(k=>k*unit));
    return [...top,...underside,side<0?toes:toes.reverse()];
  }));
  return [...stationWalls,...crossSweep];
}

export function readDoubleWingEnds(stock,proof=null){
  return Object.entries(layouts).map(([key,layout])=>{
    const proto=Number(key),id='source001/double-wing-endwalls/'+key;
    const candidates=doubleWingEnds(layout);
    const evidence=proof?.families.find(r=>r.sourcePrototype===proto);
    if(proof&&(!evidence||!(evidence.maximumUnsupportedWidth>=0&&evidence.maximumUnsupportedWidth<.00145978516)
      ||!(evidence.maximumPriorOverlapWidth>=0&&evidence.maximumPriorOverlapWidth<.0001)))
      throw Error('双横翼来源误差超限 '+key);
    const ids=evidence?.acceptedDomains??candidates.map((_,i)=>i);
    if(ids.length===0||new Set(ids).size!==ids.length||ids.some(i=>!candidates[i]))
      throw Error('双横翼边界域不一致 '+key);
    const faces=ids.map(i=>candidates[i]);
    const mother=packSectionDomains(faces,faces.flat());
    const {rows,bounds}=mother,quads=faces.length;
    const placements=[],records=[];
    for(const [i,record] of stock.instanceRecords.entries()){
      if(record.sourcePrototype!==proto)continue;
      placements.push(stock.placements[i]);
      records.push({id:id+'/'+record.sourceGroup,sourceGroup:record.sourceGroup,sourcePrototype:proto,
        sourceComplete:false,physicalConnections:null,materialVolume:null});
    }
    if(placements.length!==24||new Set(records.map(r=>r.id)).size!==24
      ||(evidence&&records.some((r,i)=>r.sourceGroup!==evidence.sourceGroups[i])))
      throw Error('双横翼原位范围不一致 '+key);
    const carrierRows=new Float32Array(4096), selectors=new Float32Array(48);
    carrierRows.set(rows.flat());
    for(let i=0;i<24;i++) selectors.set([0,quads],i*2);
    return {key:id,kind:'doubleWingEndWalls',label:'双横翼抬肩与穿口 · 局部',carrier:true,
      definitions:[{id,offset:0,rows,mother,quads,bounds,regions:null}],placements,sourceGroups:records.map(r=>r.id),
      parentSourceGroups:records.map(r=>r.sourceGroup),instanceBounds:records.map(()=>bounds),surfaceQuads:records.map(()=>quads),
      instanceRecords:records,uiEntries:[{first:0,key:id,label:'来源同形族 '+key,instances:24}],carrierRows,selectors,
      usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
  });
}

export async function doubleWingEndBatches(stock=null){
  const proof=await fetch(new URL('./COVERAGE.json',import.meta.url));
  if(!proof.ok)throw Error('双横翼来源核验读取失败');
  const data=await proof.json();
  if(data.schema!=='kaopu.001-double-wing-wall-support/1'||data.families.length!==2)
    throw Error('双横翼来源核验范围不一致');
  return readDoubleWingEnds(stock??await bandCrossingBatch(),data);
}
