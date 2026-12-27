import {packSectionDomains} from '../G13-ring-spans/mother.mjs';

function crownSections({width,height,radius,rebates},family) {
  const crown=rebates.slice(1).flatMap(([start,end])=>{
    const angles=[0,Math.PI/6,Math.PI/3];
    function stations(x,center) {
      const scale=center?.5:1;
      const entry=angles.map(t=>[x,start+radius*(1-scale*Math.cos(t)),height-radius*scale*Math.sin(t)]);
      entry.push([x,start+radius+(center?.07508:0),height-radius*scale-(center?.02012:0)]);
      return [...entry,...entry.slice().reverse().map(([x,y,z])=>[x,start+end-y,z])];
    }
    const left=stations(0,false),middle=stations(width/2,true),right=stations(width,false);
    const returns=[[left,middle],[middle,right]].flatMap(([a,b])=>a.slice(1).map((_,i)=>[a[i],b[i],b[i+1],a[i+1]]));
    const lips=[0,7].flatMap(i=>{
      const mid=[width/2,left[i][1],height];
      return [[left[i],mid,middle[i]],[mid,right[i],middle[i]]].map(t=>{
        if(i===7)t.reverse();
        return [...t,t[2]];
      });
    });
    return [...returns,...lips];
  });
  const datum=family===152?rebates[0][1]:rebates[0][0]-width;
  const edgePairs=[[[-2,0],[2.8,.9]],[[2.8,.9],[5,2]],[[1.2,5.4],[3.6,2.7]]];
  const mirrored=edgePairs.map(([[a,z],[b,t]])=>[[10-b,t],[10-a,z]]);
  const unit=.3937;
  const underside=[...edgePairs,...mirrored].map(([[a,z],[b,t]],i)=>{
    const y=datum+a*unit,v=datum+b*unit;
    const q=[[width,y,z*unit],[0,y,z*unit],[0,v,t*unit],[width,v,t*unit]];
    return i===3||(i===0&&family===160)?q.reverse():q;
  });
  return [...crown,...underside];
}

export function readArmCrownBatches(doc) {
  if(doc.schema!=='kaopu.001-arm-crown/1'||doc.sourceComplete!==false||doc.definitions.length!==2)
    throw Error('长臂弧口原生范围不一致');
  const ids=new Set();
  return doc.definitions.map(({sourcePrototype,parameters,acceptedDomains,maximumUnsupportedWidth,instances})=>{
    const sections=crownSections(parameters,sourcePrototype);
    if(![152,160].includes(sourcePrototype)||instances.length!==8||acceptedDomains.length!==sections.length||
      !(maximumUnsupportedWidth>=0&&maximumUnsupportedWidth<.00145978516)) throw Error('长臂弧口范围超出核验');
    const faces=acceptedDomains.map(([index,rotation],i)=>{
      if(index!==i||![0,1].includes(rotation))throw Error('长臂弧口图域次序无效');
      const q=sections[index];
      return [...q.slice(rotation),...q.slice(0,rotation)];
    });
    const mother=packSectionDomains(faces,faces.flat());
    const {rows,bounds}=mother,quads=faces.length;
    const id='source001/arm-crown/'+sourcePrototype;
    const carrierRows=new Float32Array(4096),selectors=new Float32Array(instances.length*2);
    carrierRows.set(rows.flat());
    const records=instances.map(({sourceGroup,transform},i)=>{
      if(!Number.isInteger(sourceGroup)||ids.has(sourceGroup)||transform.length!==16||!transform.every(Number.isFinite))
        throw Error('长臂弧口原位无效');
      ids.add(sourceGroup);
      selectors.set([0,quads],i*2);
      return {id:`source001/${sourceGroup}/arm-crown`,sourceGroup,sourcePrototype,sourceComplete:false,
        physicalConnections:null,materialVolume:null};
    });
    return {key:id,kind:'armCrownReturns',label:'长臂成对弧口',carrier:true,
      definitions:[{id,offset:0,rows,mother,quads,bounds,regions:null}],
      placements:instances.map(r=>r.transform),sourceGroups:records.map(r=>r.id),
      parentSourceGroups:records.map(r=>r.sourceGroup),instanceBounds:records.map(()=>bounds),
      surfaceQuads:records.map(()=>quads),instanceRecords:records,
      uiEntries:[{first:0,key:id,label:'来源同形族 '+sourcePrototype,instances:instances.length}],carrierRows,selectors,
      usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
  });
}

export async function armCrownBatches(){
  const response=await fetch(new URL('./crown.native.json',import.meta.url));
  if(!response.ok)throw Error('长臂成对弧口原生读取失败');
  return readArmCrownBatches(await response.json());
}
