import {profileExtrusion} from '../../../r48/profile-extrusion.mjs';
import {pairedSectionCarrierType} from '../E09-paired/mother.mjs';

const identity = [1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];

function makeSection(outline, depth) {
  if (!(depth>0 && Number.isFinite(depth)) || outline.length<3
      || outline.some(p=>p.length!==2 || !p.every(Number.isFinite))) throw new Error('Invalid roof section');
  const charts = profileExtrusion({axis:1,range:[0,depth],outline},identity);
  const sides = charts.filter(chart=>chart.kind==='side');
  const ends = charts.filter(chart=>chart.kind==='cap');
  const floors = ends.filter((_,i)=>i%2===0);
  const domains = sides.concat(ends.map((chart,i)=>i%2===0?chart:{
    kind:'cap', position:(u,v)=>chart.position(1-u,v),
  }));
  const rows = [[pairedSectionCarrierType,depth,sides.length,floors.length]];
  for (const side of sides) {
    const [a,,b]=side.position(0,0);
    const [c,,d]=side.position(1,0);
    rows.push([a,b,c,d]);
  }
  for (const floor of floors) {
    const [a,,lo]=floor.position(0,0);
    const [b]=floor.position(1,0);
    const [c,,hi]=floor.position(0,1);
    const [d]=floor.position(1,1);
    rows.push([a,b,c,d],[lo,hi,0,0]);
  }
  const regions=floors.map((_,i)=>`section-band/${i}`);
  const x=outline.map(p=>p[0]), z=outline.map(p=>p[1]);
  const bounds={min:[Math.min(...x),0,Math.min(...z)],max:[Math.max(...x),depth,Math.max(...z)]};
  return {rows,regions,bounds,domains:()=>domains,position(q,i=0) {
    const region=typeof i==='string'?regions.indexOf(i):i;
    const [x,,z]=floors[region].position(q[0],q[1]);
    return [x,q[2]*depth,z];
  }};
}

export function readSections(doc) {
  if (doc.schema!=='kaopu.001-repeated-roof-section/1') throw new Error('Invalid repeated section document');
  const seen=new Set();
  return doc.definitions.map(({sourcePrototype,segment,depth,outline,instances})=>{
    const mother=makeSection(outline,depth);
    const {rows,regions,bounds}=mother;
    const quads=mother.domains().length;
    const suffix=segment===undefined?'':`/segment/${segment}`;
    const id=`source001/roof-section/${sourcePrototype}${suffix}`;
    const carrierRows=new Float32Array(4096);
    carrierRows.set(rows.flat());
    const selectors=new Float32Array(instances.length*2);
    const instanceRecords=instances.map(({sourceGroup,transform,sourceFaceResidual},i)=>{
      const instanceId=`source001/${sourceGroup}${suffix}`;
      if (seen.has(instanceId)||!Number.isInteger(sourceGroup)||transform.length!==16
          ||!transform.every(Number.isFinite)||!(sourceFaceResidual>=0 && sourceFaceResidual<=doc.tolerance)) {
        throw new Error('Invalid repeated roof section instance');
      }
      seen.add(instanceId);
      selectors.set([0,quads],i*2);
      return {id:instanceId,sourceGroup,sourcePrototype,segment:segment??null,sourceComplete:true,physicalConnections:null};
    });
    const sourceGroups=instanceRecords.map(r=>r.sourceGroup);
    return {key:id,kind:'repeatedRoofSection',label:'檐架共用截面',carrier:true,
      definitions:[{id,offset:0,rows,quads,bounds,mother,regions}],
      placements:instances.map(r=>r.transform),sourceGroups,parentSourceGroups:sourceGroups,
      instanceBounds:instances.map(()=>bounds),surfaceQuads:instances.map(()=>quads),instanceRecords,
      uiEntries:[{first:0,key:id,label:`来源同形族 ${sourcePrototype}`,instances:instances.length}],
      carrierRows,selectors,usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6,
    };
  });
}

export async function sectionDocument() {
  const response=await fetch(new URL('./sections.native.json',import.meta.url));
  if(!response.ok) throw new Error('檐架截面参数读取失败');
  return response.json();
}
export async function sectionBatches() {
  return readSections(await sectionDocument());
}
