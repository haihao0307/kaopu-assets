import {packSectionDomains} from '../G13-ring-spans/mother.mjs';
import {RoofLongOuter} from '../G07-257-291/mother.mjs';
import {roofShoulderCharts} from '../G48-roof-long-shoulders/mother.mjs';

const sectionShift=[12.59171,0,10.62991];
const profiles=[
  {begin:57.542633,end:181.200607,topNear:81.676483,topFar:151.532684,centerNear:93.093811,centerFar:140.115372},
  {begin:181.200607,end:433.254166,topNear:209.983566,topFar:409.120316,centerNear:221.400894,centerFar:397.702957},
];
const change=15.748032;
const clipSpan=(q,a,b)=>q.every(v=>v[1]<a+1e-8)?[q]:q.every(v=>v[1]>b-1e-8)?[q]:
  [q.map(([x,y,z])=>[x,Math.min(y,a),z]),q.map(([x,y,z])=>[x,Math.max(y,b),z])]
    .filter(face=>Math.max(...face.map(v=>v[1]))-Math.min(...face.map(v=>v[1]))>1e-8);

export function source249RoofSpans(start,end){
  return profiles.map(({begin,end:finish,topNear,topFar,centerNear,centerFar},i)=>{
    const params={length:finish-begin,topNear:topNear-begin,topFar:topFar-begin,
      centerNear:centerNear-begin,centerFar:centerFar-begin,toe0:centerNear-begin-change,toe1:topNear-begin-change,
      capFrom:topFar-begin+change,capTo:centerFar-begin+change};
    const outer=RoofLongOuter(params).quads.map(([a,b,c,d])=>[a,b,d,c]);
    const faces=[...outer,...roofShoulderCharts(params)].map(q=>q.map(([x,y,z])=>[x+sectionShift[0],y+begin,z+sectionShift[2]]));
    return i===0?faces:faces.flatMap(q=>clipSpan(q,start,end));
  });
}

export function readSource249RoofSpans(stock,proof){
  if(stock.schema!=='kaopu.001-f249-main-run/1'||stock.instances.length!==6
    ||proof.schema!=='kaopu.001-f249-roof-span-reuse/1'||proof.sourceComplete!==false||proof.spans.length!==2)
    throw Error('249 共用檐承读取失败');
  return source249RoofSpans(stock.start,stock.end).map((generated,k)=>{
    const report=proof.spans[k],id='source001/249-shared-roof-span/'+(k+1);
    if(report.index!==k||!(report.maximumUnsupportedWidth>=0&&report.maximumUnsupportedWidth<.00145978516)
      ||!(report.maximumPriorOverlapWidth>=0&&report.maximumPriorOverlapWidth<.0001)
      ||report.accepted.length===0)throw Error('249 共用檐承范围不一致');
    const faces=report.accepted.map(([i,d])=>{
      const q=generated[i];
      if(!q||![0,1].includes(d))throw Error('249 共用檐承域索引失效');
      return [...q.slice(d),...q.slice(0,d)];
    });
    const mother=packSectionDomains(faces,faces.flat()),{rows,bounds}=mother,quads=faces.length;
    const carrierRows=new Float32Array(4096),selectors=new Float32Array(12);
    carrierRows.set(rows.flat());
    const instanceRecords=stock.instances.map(({sourceGroup},i)=>{
      if(sourceGroup!==proof.sourceGroups[i])throw Error('249 共用檐承原位身份不一致');
      selectors.set([0,quads],2*i);
      return {id:id+'/'+sourceGroup,sourceGroup,sourcePrototype:249,sourceComplete:false,physicalConnections:null,materialVolume:null};
    });
    return {key:id,kind:'sharedRoofSpan249',label:'249 复用两跨收肩檐承 · 局部',carrier:true,
      definitions:[{id,offset:0,rows,mother,quads,bounds,regions:null}],placements:stock.instances.map(r=>r.transform),
      sourceGroups:instanceRecords.map(r=>r.id),parentSourceGroups:instanceRecords.map(r=>r.sourceGroup),
      instanceBounds:instanceRecords.map(()=>bounds),surfaceQuads:instanceRecords.map(()=>quads),instanceRecords,
      uiEntries:[{first:0,key:id,label:'来源 249 · 檐承第 '+(k+1)+' 跨',instances:6}],carrierRows,selectors,
      usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
  });
}

export async function sharedRoofSpan249Batches(){
  const read=async path=>{
    const response=await fetch(new URL(path,import.meta.url));
    if(!response.ok)throw Error('249 共用檐承参数不可读');
    return response.json();
  };
  const [stock,proof]=await Promise.all([read('../G06-long-center/run.native.json'),read('./COVERAGE.json')]);
  return readSource249RoofSpans(stock,proof);
}
