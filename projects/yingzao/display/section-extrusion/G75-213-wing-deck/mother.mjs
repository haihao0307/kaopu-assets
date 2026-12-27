import {profileExtrusion} from '../../../r48/profile-extrusion.mjs';
import {packSectionDomains} from '../G13-ring-spans/mother.mjs';
import {seat213Base} from '../G54-stepped-diagonal-213/mother.mjs';

const unit=.3937008, center=[113.11,28.9914], deck=78;
const identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1], uv=[[0,0],[1,0],[1,1],[0,1]];

export function diagonalWingDeckDomains(){
  const innerShoulder=5, outerShoulder=7, outerTip=26, halfWidth=4;
  const toeStart=-4, apronEdge=-16;
  const profiles=[
    [[outerTip-2*halfWidth,-halfWidth],[outerTip,-halfWidth],[outerTip,halfWidth]],
    [[toeStart,apronEdge],[innerShoulder,apronEdge],[innerShoulder,apronEdge+innerShoulder-toeStart]],
    [[outerShoulder-1,-halfWidth-1],[outerShoulder,-halfWidth-1],[outerShoulder,-halfWidth]],
  ];
  const domains=[];
  for(const sign of [1,-1])for(const outline of profiles){
    // Only the top cap is observable here. Its lower interface is handled by the adjoining wing.
    const cap=profileExtrusion({axis:2,range:[deck-1,deck],outline},identity)
      .find(d=>d.kind==='cap'&&d.position(0,0)[2]===deck);
    const q=uv.map(p=>{
      const [s,t,z]=cap.position(...p);
      return [(center[0]+(s+t)/Math.SQRT2)*unit,(center[1]+sign*(t-s)/Math.SQRT2)*unit,z*unit];
    });
    domains.push(sign===1?q:q.toReversed());
  }
  return domains;
}

export function readDiagonalWingDeck(stock,proof){
  const source=stock.definitions[0].instances, domains=diagonalWingDeckDomains();
  if(proof.schema!=='kaopu.001-cross-seat-213-wing-deck/1'||source.length!==8||
      proof.sourceComplete!==false||proof.maximumUnsupportedWidth>=.00145978516||
      proof.sourceGroups.some((group,i)=>source[i].sourceGroup!==group))throw Error('斜翼顶面来源证据不一致');
  const faces=proof.domains.map(([i,k])=>domains[i].slice(k).concat(domains[i].slice(0,k)));
  const key='source001/diagonal-wing-deck/213',mother=packSectionDomains(faces,faces.flat());
  const {rows,bounds}=mother,quads=faces.length,carrierRows=new Float32Array(4096);
  carrierRows.set(rows.flat());
  const instanceRecords=source.map(({sourceGroup})=>({
    id:key+'/'+sourceGroup,sourceGroup,sourcePrototype:213,sourceComplete:false,physicalConnections:null,materialVolume:null,
  }));
  return {key,kind:'diagonalWingDeck213',label:'三阶承座镜像斜翼顶面 · 局部',carrier:true,
    definitions:[{id:key,offset:0,rows,mother,quads,bounds,regions:null}],placements:source.map(r=>seat213Base(r.transform)),
    parentSourceGroups:source.map(r=>r.sourceGroup),sourceGroups:instanceRecords.map(r=>r.id),instanceRecords,
    instanceBounds:source.map(()=>bounds),surfaceQuads:source.map(()=>quads),carrierRows,
    selectors:new Float32Array(source.flatMap(()=>[0,quads])),
    uiEntries:[{first:0,key,label:'来源同形族 213',instances:source.length}],usedDefinitionRows:rows.length,
    definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
}

export async function diagonalWingDeck213Batch(){
  const read=async path=>{
    const r=await fetch(new URL(path,import.meta.url));
    if(!r.ok)throw Error('斜翼顶面数据不可读');
    return r.json();
  };
  const [stock,proof]=await Promise.all([read('../G10-diagonal-seats/seats.native.json'),read('./COVERAGE.json')]);
  return readDiagonalWingDeck(stock,proof);
}
