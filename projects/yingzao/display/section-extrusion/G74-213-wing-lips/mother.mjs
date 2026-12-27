import {LowerWingBoundary} from '../F02-lower/mother.mjs';
import {profileExtrusion} from '../../../r48/profile-extrusion.mjs';
import {packSectionDomains} from '../G13-ring-spans/mother.mjs';
import {seat213Base} from '../G54-stepped-diagonal-213/mother.mjs';

const unit=.3937008, center=[113.11,28.9914];
const identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1], uv=[[0,0],[1,0],[1,1],[0,1]];
const samples=LowerWingBoundary(1,[30,31,32]).domains();
const radius=[samples[0].position(0,0),...samples.map(d=>d.position(0,1))]
  .map(([,s,z])=>[s-10,15-z]);
const from=7,to=26,deck=78;
const profile=[
  ...radius.map(([s,h])=>[from+s,deck-h]),
  ...radius.toReversed().map(([s,h])=>[to-s,deck-h]),
];
const lift=([s,t,z],sign)=>[(center[0]+(s+t)/Math.SQRT2)*unit,
  (center[1]+sign*(t-s)/Math.SQRT2)*unit,z*unit];

export function diagonalWingLipDomains(){
  const faces=[];
  const emit=q=>faces.push(q,q.toReversed());
  const body=profileExtrusion({axis:1,range:[-4,4],outline:profile},identity);
  for(const sign of [-1,1]){
    for(const d of body)emit(uv.map(p=>lift(d.position(...p),sign)));
    for(const [a,b] of [[-5,-4],[4,5]])for(let i=1;i<profile.length;i++){
      const [[s,z],[S,Z]]=profile.slice(i-1,i+1);
      emit([[s,a,z],[S,a,Z],[S,b,Z],[s,b,z]].map(p=>lift(p,sign)));
    }
    const d0=[5,5,deck],d1=[5,-5,deck],d2=[7,-5,deck],d3=[7,-4,deck];
    for(const [a,b,c] of [[d0,d1,d2],[d0,d2,d3],[[-5,-16,deck],[5,-16,deck],[5,-5,deck]]])
      emit([a,b,c,c].map(p=>lift(p,sign)));
  }
  return faces;
}

export function readDiagonalWingLips(stock,proof){
  const source=stock.definitions[0].instances;
  if(proof.schema!=='kaopu.001-cross-seat-213-wing-lips/1'||source.length!==8||
      proof.sourceGroups.length!==8||proof.sourceComplete!==false||
      proof.maximumUnsupportedWidth>=.00145978516)throw Error('斜翼收边来源证据不一致');
  const options=diagonalWingLipDomains();
  const faces=proof.domains.map(([i,k])=>options[i].slice(k).concat(options[i].slice(0,k)));
  const key='source001/diagonal-wing-lips/213',mother=packSectionDomains(faces,faces.flat());
  const {rows,bounds}=mother,quads=faces.length,carrierRows=new Float32Array(4096);
  carrierRows.set(rows.flat());
  const instanceRecords=source.map(({sourceGroup},i)=>{
    if(proof.sourceGroups[i]!==sourceGroup)throw Error('斜翼收边来源原位不一致');
    return {id:key+'/'+sourceGroup,sourceGroup,sourcePrototype:213,sourceComplete:false,physicalConnections:null,materialVolume:null};
  });
  return {key,kind:'diagonalWingLips213',label:'三阶承座镜像斜翼与圆唇 · 局部',carrier:true,
    definitions:[{id:key,offset:0,rows,mother,quads,bounds,regions:null}],placements:source.map(r=>seat213Base(r.transform)),
    parentSourceGroups:source.map(r=>r.sourceGroup),sourceGroups:instanceRecords.map(r=>r.id),instanceRecords,
    instanceBounds:source.map(()=>bounds),surfaceQuads:source.map(()=>quads),carrierRows,selectors:new Float32Array(source.flatMap(()=>[0,quads])),
    uiEntries:[{first:0,key,label:'来源同形族 213',instances:source.length}],usedDefinitionRows:rows.length,
    definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
}

export async function diagonalWingLips213Batch(){
  const read=async path=>{
    const r=await fetch(new URL(path,import.meta.url));
    if(!r.ok)throw Error('斜翼收边数据不可读');
    return r.json();
  };
  const [stock,proof]=await Promise.all([read('../G10-diagonal-seats/seats.native.json'),read('./COVERAGE.json')]);
  return readDiagonalWingLips(stock,proof);
}
