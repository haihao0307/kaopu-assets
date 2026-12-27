import {packSectionDomains} from '../G13-ring-spans/mother.mjs';

const scale=4;

function fullSpan({profile,frames,rulingDiagonal,endCap}){
  const rings=frames.map(f=>profile.map(([y,z])=>[0,1,2].map(i=>(f[i]+y*f[i+3]+z*f[i+6])/scale)));
  const charts=[];
  for(let k=0;k<rings.length-1;k++){
    const start=rings[k],end=rings[k+1];
    start.forEach((a,i)=>{
      const j=(i+1)%start.length,b=start[j],c=end[j],d=end[i];
      charts.push(rulingDiagonal[k]&(1<<i)?[a,b,c,d]:[b,c,d,a]);
    });
  }
  for(const [q,direction] of [[rings[0],-1],[rings.at(-1),1]]){
    for(const [a,b,c] of endCap)charts.push(direction>0?[q[a],q[b],q[c],q[a]]:[q[a],q[c],q[b],q[a]]);
  }
  return packSectionDomains(charts,rings.flat());
}

export async function fullTailSpanBatches(){
  const response=await fetch(new URL('./spans.native.json',import.meta.url));
  if(!response.ok)throw Error('连续斜向长跨原生读取失败');
  const doc=await response.json();
  if(doc.schema!=='kaopu.001-finished-tail-spans/1'||doc.sourceComplete!==true||doc.definitions.length!==2)
    throw Error('连续斜向长跨来源范围不一致');
  return doc.definitions.map(d=>{
    const {sourcePrototype,instances,frames,profile,rulingDiagonal,endCap}=d;
    const expected=sourcePrototype===16?4:5;
    if(![16,63].includes(sourcePrototype)||profile.length!==expected||instances.length!==4||
      profile.some(p=>p.length!==2||!p.every(Number.isFinite))||frames.some(f=>f.length!==9||!f.every(Number.isFinite))||
      rulingDiagonal.length!==frames.length-1||endCap.some(t=>t.length!==3||t.some(i=>!Number.isInteger(i)||i<0||i>=expected)))
      throw Error('连续斜向长跨参数超出来源核验');
    const mother=fullSpan(d),{rows,bounds}=mother,quads=mother.domains().length,id='source001/fullTailSpan/'+sourcePrototype;
    const carrierRows=new Float32Array(4096),selectors=new Float32Array(instances.length*2);
    carrierRows.set(rows.flat());
    const records=instances.map(({sourceGroup,sourceFaceResidual,transform},i)=>{
      if(!Number.isInteger(sourceGroup)||!(sourceFaceResidual>=0&&sourceFaceResidual<doc.tolerance)||
        transform.length!==16||!transform.every(Number.isFinite))throw Error('连续斜向长跨实例无效');
      selectors.set([0,quads],i*2);
      return {id:'source001/'+sourceGroup,sourceGroup,sourcePrototype,sourceComplete:true,physicalConnections:null,materialVolume:null};
    });
    const ids=records.map(r=>r.sourceGroup);
    return {key:id,kind:'fullTailSpan',label:'连续斜向长跨',carrier:true,
      definitions:[{id,offset:0,rows,mother,quads,bounds,regions:null}],
      placements:instances.map(({transform})=>transform.map((v,i)=>i<12&&i%4!==3?v*scale:v)),
      sourceGroups:ids,parentSourceGroups:ids,instanceBounds:ids.map(()=>bounds),surfaceQuads:ids.map(()=>quads),
      instanceRecords:records,uiEntries:[{first:0,key:id,label:'来源同形族 '+sourcePrototype,instances:4}],
      carrierRows,selectors,usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
  });
}
