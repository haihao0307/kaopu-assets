import {profileExtrusion} from '../../../r48/profile-extrusion.mjs';
import {packSectionDomains} from '../G13-ring-spans/mother.mjs';
import {seat213Base} from '../G54-stepped-diagonal-213/mother.mjs';

const unit=.3937008;
const center=28.9914*unit;
const depth=10*unit;
const zBase=63*unit;
const zTop=78*unit;
const right45=10*unit/Math.SQRT2;
const step45=unit/Math.SQRT2;
const transform=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const uv=[[0,0],[1,0],[1,1],[0,1]];

function flat(profile,height,normal){
  const domains=profileExtrusion({axis:2,range:[height-unit,height],outline:profile},transform);
  return domains.filter(d=>d.kind==='cap').map(d=>uv.map(p=>d.position(...p))).filter(q=>q[0][2]===height)
    .map(q=>{
      const [[x,y],[a,b],,[c,d]]=q;
      return ((a-x)*(d-y)-(b-y)*(c-x))*normal>0 ? q : q.reverse();
    });
}

export function crossingSeat213BearingDomains(){
  const rectangle=(a,b,c,d)=>[[a,c],[b,c],[b,d],[a,d]];
  const assembly=[];
  const low=center-depth/2;
  const high=center+depth/2;
  assembly.push(...flat(rectangle(42.56299,42.56299+depth,center-9*unit,center+9*unit),zBase,1));
  assembly.push(...flat(rectangle(47.09055,47.09055+1.5*unit,low,high),zBase,1));
  const inset=4*unit;
  const throat=41.74760;
  const outlet=47.31538;
  const channel=[[throat-inset,center-inset],[throat,center],[throat-inset,center+inset],
    [outlet+inset,center+inset],[outlet,center],[outlet+inset,center-inset]];
  assembly.push(...flat(channel,zBase+depth,-1));
  const lowerTip=48.70727;
  const narrow=(offset)=>throat+offset;
  const openRoot=42.60260;
  const footWing=[[openRoot,low],[narrow(8*step45),center-12*step45],
    [narrow(10*step45),center-10*step45],[lowerTip,center-25*step45],
    [lowerTip+right45,center-15*step45],[49.28438,low]];
  for(const side of [-1,1]){
    const useSide=profile=>side<0?profile:profile.map(([x,y])=>[x,2*center-y]).reverse();
    assembly.push(...flat(useSide(footWing),zBase,-1));
    const topWing=[[throat,center],[throat-11*step45,center-11*step45],
      [throat-step45,center-21*step45],[throat+10*step45,center-10*step45],
      [throat+12*step45,center-12*step45],[throat+13*step45,center-11*step45],
      [throat+32*step45,center-30*step45],[throat+40*step45,center-22*step45],
      [throat+40*step45-(low-center+22*step45),low],[42.16922,low],[42.16922,center]];
    assembly.push(...flat(useSide(topWing),zTop,1));
  }
  return assembly;
}

export function readSeat213Bearing(stock,proof){
  const source=stock.definitions[0].instances;
  if(stock.schema!=='kaopu.001-diagonal-seat-returns/1'||proof.schema!=='kaopu.001-cross-seat-213-bearing/1'||
     source.length!==8||proof.sourceGroups.length!==8||proof.sourceComplete!==false||
     !(proof.maximumUnsupportedWidth>=0&&proof.maximumUnsupportedWidth<.00145978516))
    throw Error('三阶承座平承边界证据不一致');
  const charts=crossingSeat213BearingDomains();
  const faces=proof.domains.map(([i,k])=>{
    const q=charts[i];
    return q.slice(k).concat(q.slice(0,k));
  });
  const key='source001/diagonal-cross-bearing/213';
  const mother=packSectionDomains(faces,faces.flat()),{rows,bounds}=mother;
  const quads=faces.length,carrierRows=new Float32Array(4096);
  carrierRows.set(rows.flat());
  const instanceRecords=source.map(({sourceGroup},i)=>{
    if(proof.sourceGroups[i]!==sourceGroup)throw Error('三阶承座平承原位不一致');
    return {id:key+'/'+sourceGroup,sourceGroup,sourcePrototype:213,sourceComplete:false,physicalConnections:null,materialVolume:null};
  });
  return {key,kind:'crossSeat213Bearing',label:'三阶承座交斜承面 · 局部',carrier:true,
    definitions:[{id:key,offset:0,rows,mother,quads,bounds,regions:null}],placements:source.map(r=>seat213Base(r.transform)),
    parentSourceGroups:source.map(r=>r.sourceGroup),sourceGroups:instanceRecords.map(r=>r.id),instanceRecords,
    instanceBounds:source.map(()=>bounds),surfaceQuads:source.map(()=>quads),carrierRows,
    selectors:new Float32Array(source.flatMap(()=>[0,quads])),
    uiEntries:[{first:0,key,label:'来源同形族 213',instances:source.length}],usedDefinitionRows:rows.length,
    definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
}
export async function seat213BearingBatch(){
  async function read(path){
    const r=await fetch(new URL(path,import.meta.url));
    if(!r.ok)throw Error('三阶承座平承数据不可读');
    return r.json();
  }
  const [stock,proof]=await Promise.all([read('../G10-diagonal-seats/seats.native.json'),read('./COVERAGE.json')]);
  return readSeat213Bearing(stock,proof);
}

