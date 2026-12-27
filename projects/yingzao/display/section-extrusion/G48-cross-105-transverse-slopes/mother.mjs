import {packSectionDomains} from '../G13-ring-spans/mother.mjs';

const width=3.578737;
const bottomRise=3.22087;
const crownRise=.518524;
const ridgeInset=.068268;

export function transverseSlopeCandidates(underProfiles,crownProfiles) {
  const profiles=[];
  for(const [left,near,far,base,run,steps] of underProfiles) {
    if(![left,near,far,base,run].every(Number.isFinite)||far-near<=2*run||![4,5].includes(steps))
      throw Error('横向斜承底缘无效');
    const right=left+width;
    const stations=Array.from({length:steps+1},(_,i)=>[
      run*i*(i+1)/(steps*(steps+1)),
      base+bottomRise*(steps-i)*(steps-i+1)/(steps*(steps+1)),
    ]);
    for(const [edge,sign] of [[near,1],[far,-1]]) {
      for(let i=1;i<stations.length;i++) {
        const [a,z0]=stations[i-1], [b,z1]=stations[i];
        const q=[[left,edge+sign*a,z0],[right,edge+sign*a,z0],
                 [right,edge+sign*b,z1],[left,edge+sign*b,z1]];
        profiles.push(sign<0?q:q.reverse());
      }
    }
  }
  for(const [left,base,bands] of crownProfiles) {
    if(![left,base].every(Number.isFinite)||bands.length!==2||bands.some(([lo,hi])=>!(hi-lo>2*ridgeInset)))
      throw Error('横材双坡顶部开段无效');
    const ridge=left+width/2;
    for(const [lo,hi] of bands) {
      const r0=[ridge,lo+ridgeInset,base+crownRise];
      const r1=[ridge,hi-ridgeInset,base+crownRise];
      profiles.push([[left,lo,base],r0,r1,[left,hi,base]],
                    [r0,[left+width,lo,base],[left+width,hi,base],r1]);
    }
  }
  return profiles;
}

export async function crossingTransverseSlopeBatches() {
  const read=async path=>{
    const response=await fetch(new URL(path,import.meta.url));
    if(!response.ok)throw Error('横向坡面参数或原位读取失败');
    return response.json();
  };
  const [doc,seats]=await Promise.all([read('./transverse.native.json'),read('../G26-cross-105-beds/beds.native.json')]);
  if(doc.schema!=='kaopu.001-cross-transverse-slopes/1'||doc.sourceComplete!==false||
      !doc.selected.length||doc.instances.length!==52||seats.schema!=='kaopu.001-common-cross-beds/1'||seats.instances.length!==52)
    throw Error('交叉横向坡面原生范围不一致');
  const all=transverseSlopeCandidates(doc.underProfiles,doc.crownProfiles);
  const faces=doc.selected.map(i=>all[i]);
  if(faces.includes(undefined)||new Set(doc.selected).size!==faces.length)throw Error('横向坡面索引无效');
  const mother=packSectionDomains(faces,faces.flat()),{rows,bounds}=mother,quads=faces.length;
  const carrierRows=new Float32Array(4096),selectors=new Float32Array(doc.instances.length*2);
  carrierRows.set(rows.flat());
  const id='source001/common-cross-transverse-slopes',seen=new Set(),poses=new Map(seats.instances.map(item=>[item.sourceGroup,item]));
  const placements=[];
  const records=doc.instances.map(({sourceGroup,sourcePrototype,sourceResidual,priorOverlap},i)=>{
    const frame=poses.get(sourceGroup);
    if(seen.has(sourceGroup)||![105,233].includes(sourcePrototype)||frame?.sourcePrototype!==sourcePrototype
       ||frame.pose.length!==16||!frame.pose.every(Number.isFinite)
       ||!(sourceResidual>=0&&sourceResidual<.00145978516)
       ||priorOverlap.length!==2||priorOverlap.some(v=>!(v>=0&&v<.0001))) {
      throw Error('横向坡面原位或定向证据不一致');
    }
    seen.add(sourceGroup);
    placements.push(frame.pose);
    selectors.set([0,quads],i*2);
    return {id:`source001/${sourceGroup}/common-cross-transverse-slopes`,sourceGroup,sourcePrototype,
      sourceComplete:false,physicalConnections:null,materialVolume:null};
  });
  return {key:id,kind:'commonCrossingTransverseSlopes',label:'横翼双坡及斜收底缘 · 局部',carrier:true,
    definitions:[{id,offset:0,rows,mother,quads,bounds,regions:null}],
    placements,sourceGroups:records.map(r=>r.id),parentSourceGroups:records.map(r=>r.sourceGroup),
    instanceBounds:records.map(()=>bounds),surfaceQuads:records.map(()=>quads),instanceRecords:records,
    uiEntries:[{first:0,key:id,label:'来源同形族 105、233',instances:52}],carrierRows,selectors,
    usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
}
