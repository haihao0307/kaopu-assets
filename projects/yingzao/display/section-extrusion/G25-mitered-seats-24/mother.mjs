import {packSectionDomains} from '../G13-ring-spans/mother.mjs';

function miteredSeats({width:w,top,underside,turnX}){
  const [x,y,z,l]=top;
  const [a,b,c,run,rise]=underside;
  const bands=[
    [[x,y,z],[x+l,y,z],[x+l-w,y+w,z],[x,y+w,z]],
    [[a,b+w,c],[a+run,b+w,c+rise],[a+run,b,c+rise],[a,b,c]],
  ];
  const sections=bands.flatMap(q=>[q,q.map(([X,Y,Z])=>[turnX-Y,turnX-X,Z]).reverse()]);
  return packSectionDomains(sections,sections.flat());
}

export async function miteredSeats24Batch(){
  const response=await fetch(new URL('./seats.native.json',import.meta.url));
  if(!response.ok)throw Error('斜接承带原生参数读取失败');
  const doc=await response.json();
  if(doc.schema!=='kaopu.001-paired-mitered-seat/1'||doc.sourceComplete!==false||doc.instances.length!==4)
    throw Error('斜接承带来源范围不一致');
  const mother=miteredSeats(doc.parameters),{rows,bounds}=mother,quads=mother.domains().length;
  const carrierRows=new Float32Array(4096),selectors=new Float32Array(doc.instances.length*2);
  carrierRows.set(rows.flat());
  const key='source001/mitered-seats/24';
  const records=doc.instances.map(({sourceGroup,sourcePrototype,pose,residual},i)=>{
    if(sourcePrototype!==24||pose.length!==16||!pose.every(Number.isFinite)||!(residual>=0&&residual<doc.tolerance))
      throw Error('斜接承带超出已核验范围');
    selectors.set([0,quads],i*2);
    return {id:`source001/${sourceGroup}/mitered-seats`,sourceGroup,sourcePrototype,sourceComplete:false,
      physicalConnections:null,materialVolume:null};
  });
  return {key,kind:'miteredSeats24',label:'正交斜接承带局部',carrier:true,
    definitions:[{id:key,offset:0,rows,mother,quads,bounds,regions:null}],placements:doc.instances.map(r=>r.pose),
    sourceGroups:records.map(r=>r.id),parentSourceGroups:records.map(r=>r.sourceGroup),
    instanceBounds:records.map(()=>bounds),surfaceQuads:records.map(()=>quads),instanceRecords:records,
    uiEntries:[{first:0,key,label:'来源同形族 24',instances:4}],carrierRows,selectors,
    usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
}
