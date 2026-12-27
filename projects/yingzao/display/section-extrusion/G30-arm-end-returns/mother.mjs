import {packSectionDomains} from '../G13-ring-spans/mother.mjs';

function endWalls(family,{width:w,length:l,height:h,rebates,toeElevations,inset:d}){
  const level=toeElevations[4], u=.3937;
  const a=family===152?rebates[0][1]:rebates[0][0]-w;
  const b=family===152?rebates[1][0]:rebates[0][0];
  const caps=[[0,0,-1],[a,level,-1],[b,level,1],[l,level,1]].map(([y,z,sign])=>{
    const q=[[0,y,z],[w,y,z],[w,y,h],[0,y,h]];
    return sign<0?q:q.reverse();
  });
  const stops=[[-2,0],[0,9],[1.2,5.4],[2.8,.9],[3.6,2.7],[5,2],[6.4,2.7],[7.2,.9],[8.8,5.4],[10,9],[12,0]]
    .map(([y,z])=>[a+y*u,z*u]);
  const underside=stops.slice(1).map(([v,k],i)=>{
    const [y,z]=stops[i];
    return [[w,y,z],[0,y,z],[0,v,k],[w,v,k]];
  });
  const [start,end]=rebates[0];
  return [...caps,...underside,[[d,start,h],[w-d,start,h],[w-d,end,h],[d,end,h]]];
}

export async function armEndReturnBatches(){
  const response=await fetch(new URL('./returns.native.json',import.meta.url));
  if(!response.ok)throw Error('长臂端壁和承口原生读取失败');
  const doc=await response.json();
  if(doc.schema!=='kaopu.001-arm-end-returns/1'||doc.sourceComplete!==false||doc.definitions.length!==2)
    throw Error('长臂端壁来源范围不一致');
  return doc.definitions.map(({sourcePrototype,parameters,acceptedDomains,maximumUnsupportedWidth,instances})=>{
    if(![152,160].includes(sourcePrototype)||instances.length!==8||
      !(maximumUnsupportedWidth>=0&&maximumUnsupportedWidth<.00145978516)||
      acceptedDomains.join(',')!=='0,1,2,3,5,8,9,12,14') throw Error('长臂端壁来源超出核验');
    const candidates=endWalls(sourcePrototype,parameters);
    const faces=acceptedDomains.map(i=>candidates[i]);
    const mother=packSectionDomains(faces,faces.flat()),{rows,bounds}=mother,quads=mother.domains().length;
    const id='source001/arm-end-returns/'+sourcePrototype;
    const carrierRows=new Float32Array(4096),selectors=new Float32Array(instances.length*2);
    carrierRows.set(rows.flat());
    const records=instances.map(({sourceGroup,transform},i)=>{
      if(!Number.isInteger(sourceGroup)||transform.length!==16||!transform.every(Number.isFinite))
        throw Error('长臂端壁姿态无效');
      selectors.set([0,quads],i*2);
      return {id:`source001/${sourceGroup}/arm-end-returns`,sourceGroup,sourcePrototype,sourceComplete:false,
        physicalConnections:null,materialVolume:null};
    });
    return {key:id,kind:'armEndReturns',label:'长臂端壁与承口回贴',carrier:true,
      definitions:[{id,offset:0,rows,mother,quads,bounds,regions:null}],
      placements:instances.map(r=>r.transform),sourceGroups:records.map(r=>r.id),
      parentSourceGroups:records.map(r=>r.sourceGroup),instanceBounds:records.map(()=>bounds),
      surfaceQuads:records.map(()=>quads),instanceRecords:records,
      uiEntries:[{first:0,key:id,label:'来源同形族 '+sourcePrototype,instances:8}],carrierRows,selectors,
      usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
  });
}
