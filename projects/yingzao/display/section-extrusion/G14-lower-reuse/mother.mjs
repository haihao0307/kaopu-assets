import {point} from '../../../r19/frame.mjs';
import {bandCoreBatch} from '../F01-bands/band-core.mjs';
import {bandCrossingBatch} from '../G11-bands/mother.mjs';
import {bandWingBatch} from '../G12-bands/mother.mjs';
import {bandCenterReturnBatch} from '../G13-bands/center.mjs';

const count=12;
function sourceDefinition(reference,i){
  const offset=reference.selectors[2*i];
  const d=reference.definitions.find(row=>row.offset===offset);
  if(!d || d.quads!==reference.surfaceQuads[i])throw Error('Unresolved shared lower boundary definition');
  return d;
}

function templateOffset(base,template){
  if(base.slice(0,12).some((v,i)=>Math.abs(v-template[i])>1e-9))throw Error('Lower body relatives changed linear frames');
  const d=template.slice(12,15).map((x,i)=>x-base[i+12]);
  return [0,4,8].map(i=>{
    const axis=base.slice(i,i+3);
    const magnitude=axis.reduce((a,x)=>a+x*x,0);
    return axis.reduce((sum,x,j)=>sum+x*d[j],0)/magnitude;
  });
}

export function rebindLowerBatches(doc,reference){
  if(doc.schema!=='kaopu.001-reuse-1220-lower-body/1'||doc.referenceGroup!==1782||
     doc.sourceComplete!==false||doc.groups.length!==2||reference.length!==4)throw Error('Unexpected lower body reuse scope');
  const parents=doc.groups.flatMap(g=>g.instances.map(r=>({...r,prototype:g.sourcePrototype})));
  if(parents.length!==count||new Set(parents.map(r=>r.sourceGroup)).size!==count)throw Error('Unexpected lower body placements');
  const first=reference[1].parentSourceGroups.indexOf(doc.referenceGroup);
  const canonical=reference[1].placements[first];
  const output=[];
  for(const source of reference){
    const indices=source.parentSourceGroups.flatMap((group,i)=>group===doc.referenceGroup?[i]:[]);
    if(indices.length!==(source.kind==='bandCore'?2:1))throw Error('Existing shared lower batch has wrong arity');
    for(const [part,i] of indices.entries()){
      const d=sourceDefinition(source,i),shift=templateOffset(canonical,source.placements[i]);
      const id=`lower-reuse/${source.kind}/${part}`;
      const definition={...d,id,offset:0};
      const carrierRows=new Float32Array(4096);
      carrierRows.set(d.rows.flat());
      const placements=parents.map(row=>{
        if(row.pose.length!==16||!row.pose.every(Number.isFinite))throw Error('Non-finite lower frame');
        return [...row.pose.slice(0,12),...point(row.pose,shift),1];
      });
      const sourceGroups=parents.map(r=>`source001/${r.sourceGroup}/${id}`);
      const selectors=new Float32Array(2*count);
      for(let i=0;i<count;i++)selectors[2*i+1]=d.quads;
      output.push({
        key:id,kind:'lowerBandReuse',label:'157 / 158 共用下部横翼',carrier:true,definitions:[definition],
        placements,sourceGroups,parentSourceGroups:parents.map(r=>r.sourceGroup),
        instanceBounds:parents.map(()=>d.bounds),surfaceQuads:parents.map(()=>d.quads),
        uiEntries:[{first:0,key:id,label:source.label,instances:count}],
        instanceRecords:parents.map((r,i)=>({id:sourceGroups[i],sourceGroup:r.sourceGroup,sourcePrototype:r.prototype,
          sourceComplete:false,referenceGroup:doc.referenceGroup,physicalConnections:null,materialVolume:null})),
        carrierRows,selectors,usedDefinitionRows:d.rows.length,definitionVariableBytes:d.rows.length*16,
        vertexCapacity:6*d.quads,
      });
    }
  }
  return output;
}

export async function lowerBandReuseBatches(){
  const data=await fetch(new URL('./lower-reuse.native.json',import.meta.url));
  if(!data.ok)throw new Error('157 和 158 原位参考架读取失败');
  const doc=await data.json();
  return rebindLowerBatches(doc,await Promise.all([
    bandCoreBatch(),bandCrossingBatch(),bandWingBatch(),bandCenterReturnBatch(),
  ]));
}
