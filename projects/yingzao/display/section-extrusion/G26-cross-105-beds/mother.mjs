import {packSectionDomains} from '../G13-ring-spans/mother.mjs';

export async function crossingBedBatches(){
  const response=await fetch(new URL('./beds.native.json',import.meta.url));
  if(!response.ok)throw Error('交叉承底原生读取失败');
  const doc=await response.json();
  if(doc.schema!=='kaopu.001-common-cross-beds/1'||doc.sourceComplete!==false||
     doc.rectangles.length!==8||doc.instances.length!==52)throw Error('交叉承底来源范围不一致');
  const faces=doc.rectangles.map(([a,b,c,d,z,side])=>{
    if(![a,b,c,d,z].every(Number.isFinite)||!(a<b&&c<d)||![-1,1].includes(side))throw Error('交叉承底尺寸无效');
    const q=[[a,c,z],[b,c,z],[b,d,z],[a,d,z]];
    return side>0?q:q.reverse();
  });
  const mother=packSectionDomains(faces,faces.flat()),{rows,bounds}=mother,quads=mother.domains().length;
  const carrierRows=new Float32Array(4096),selectors=new Float32Array(doc.instances.length*2);
  carrierRows.set(rows.flat());
  const id='source001/common-crossing-beds',seen=new Set();
  const records=doc.instances.map(({sourceGroup,sourcePrototype,pose,errors,overlaps},i)=>{
    if(seen.has(sourceGroup)||!Number.isInteger(sourceGroup)||![105,233].includes(sourcePrototype)||
      pose.length!==16||!pose.every(Number.isFinite)||errors.length!==quads||overlaps.length!==quads||
      errors.some(x=>!(x>=0&&x<.00145978516))||overlaps.some(x=>!(x>=0&&x<.0001)))
      throw Error('交叉承底来源或叠合范围不一致');
    seen.add(sourceGroup);
    selectors.set([0,quads],i*2);
    return {id:`source001/${sourceGroup}/common-crossing-beds`,sourceGroup,sourcePrototype,
      sourceComplete:false,physicalConnections:null,materialVolume:null};
  });
  return {key:id,kind:'commonCrossingBeds',label:'交叉承底与相向承面',carrier:true,
    definitions:[{id,offset:0,rows,mother,quads,bounds,regions:null}],
    placements:doc.instances.map(row=>row.pose),sourceGroups:records.map(row=>row.id),
    parentSourceGroups:records.map(row=>row.sourceGroup),instanceBounds:records.map(()=>bounds),surfaceQuads:records.map(()=>quads),
    instanceRecords:records,uiEntries:[{first:0,key:id,label:'来源同形族 105、233',instances:52}],carrierRows,selectors,
    usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
}
