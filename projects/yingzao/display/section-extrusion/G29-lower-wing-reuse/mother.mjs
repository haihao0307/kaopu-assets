import {composeCrossingFrame} from '../G23-233-cross-reuse/mother.mjs';

const uv=[[0,0],[1,0],[1,1],[0,1]];
const makeBounds=charts=>({
  min:[0,1,2].map(j=>Math.min(...charts.flatMap(q=>q.map(p=>p[j])))),
  max:[0,1,2].map(j=>Math.max(...charts.flatMap(q=>q.map(p=>p[j])))),
});

export function readSharedWingBatches(doc, stock){
  if(doc.schema!=='kaopu.001-lower-wing-chart-reuse/1')throw Error('Invalid lower wing reuse');
  const found=new Map();
  for(const b of stock.flat())for(const [i,g] of b.parentSourceGroups.entries()){
    if(g!==861)continue;
    const id=b.instanceRecords[i].id;
    if(found.has(id))throw Error('Duplicate source wing graph identity');
    found.set(id,{pose:b.placements[i],definition:b.definitions.find(d=>d.offset===b.selectors[2*i])});
  }
  return doc.groups.flatMap(group=>group.subsets.map(subset=>{
    const from=found.get(subset.sourceId);
    if(!from)throw Error('Proven source mother absent '+subset.sourceId);
    const raw=from.definition.mother.domains();
    const domains=subset.charts.map(i=>raw[i]);
    const charts=domains.map(d=>uv.map(q=>d.position(...q)));
    const rows=[[44,0,0,0],...charts.flatMap(([a,b,c,d])=>[[...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d]])];
    const bounds=makeBounds(charts), quads=charts.length;
    const key='source001/lower-wing-reuse/G29/'+group.sourcePrototype+'/'+subset.sourceId;
    const mother={regions:null,domains:()=>domains,bounds};
    const instanceRecords=group.instances.map(({sourceGroup})=>({
      id:key+'/'+sourceGroup,sourceGroup,sourceComplete:false,physicalConnections:null,materialVolume:null,
    }));
    const placements=group.instances.map(({frame})=>composeCrossingFrame(frame,from.pose));
    const parents=instanceRecords.map(r=>r.sourceGroup);
    const carrierRows=new Float32Array(4096);
    carrierRows.set(rows.flat());
    return {key,kind:'verifiedLowerWingReuse',label:'下檐共用横翼 · 局部',carrier:true,
      definitions:[{id:key,offset:0,rows,mother,quads,bounds,regions:null}],
      placements,sourceGroups:instanceRecords.map(r=>r.id),parentSourceGroups:parents,
      instanceBounds:parents.map(()=>bounds),surfaceQuads:parents.map(()=>quads),instanceRecords,
      uiEntries:[{first:0,key,label:'来源 '+group.sourcePrototype+' · 共用横翼',instances:parents.length}],
      carrierRows,selectors:new Float32Array(parents.flatMap(()=>[0,quads])),usedDefinitionRows:rows.length,
      definitionVariableBytes:rows.length*16,vertexCapacity:6*quads};
  }));
}
export async function sharedWingBatches(stock){
  const r=await fetch(new URL('./shared-wings.native.json',import.meta.url));
  if(!r.ok)throw Error('Verified lower wing relationship not loaded');
  return readSharedWingBatches(await r.json(),stock);
}
