import {profileExtrusion} from '../../../r48/profile-extrusion.mjs';
import {packSectionDomains} from '../G13-ring-spans/mother.mjs';
import {seat213Base} from '../G54-stepped-diagonal-213/mother.mjs';
const unit=.3937008;
const poses=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const probes=[[0,0],[1,0],[1,1],[0,1]];

export function seat213ThroatDomains(){
  const x=113.11,y=28.9914,base=57,zThroat=63;
  const resolve=q=>q.map(p=>p.map(v=>v*unit));
  const pieces=[];
  const cap=[[y-9,63],[y+9,63],[y+9,67],[y+5,67],[y+5,65],[y-5,65],[y-5,67],[y-9,67]];
  for(const side of [-1,1]){
    const clip=(x+5*side)*unit;
    const faces=profileExtrusion({axis:0,range:[clip-unit,clip],
      outline:cap.map(p=>p.map(v=>unit*v))},poses);
    pieces.push(...faces.filter(d=>d.kind==='cap').map(d=>probes.map(p=>d.position(...p))).filter(q=>q[0][0]===clip));
    const edge=x+side*6.5;
    pieces.push(resolve([[edge,y-5,zThroat],[edge,y+5,zThroat],[edge,y+5,zThroat+2],[edge,y-5,zThroat+2]]));
    const [a,b]=[y+side*5,y+side*7];
    pieces.push(resolve([[x-6,a,base],[x+6,a,base],[x+6,b,base],[x-6,b,base]]));
  }
  return pieces.flatMap(q=>[q,q.slice().reverse()]);
}

export async function seat213ThroatBatch(){
  async function read(path){
    const r=await fetch(new URL(path,import.meta.url));
    if(!r.ok)throw Error('三阶承座喉口原生参数不可读');
    return r.json();
  }
  const [stock,proof]=await Promise.all([read('../G10-diagonal-seats/seats.native.json'),read('./COVERAGE.json')]);
  const source=stock.definitions[0].instances;
  if(proof.schema!=='kaopu.001-diagonal-213-throat-support/1'||source.length!==8||
     !(proof.maximumUnsupportedWidth>=0&&proof.maximumUnsupportedWidth<.00145978516))
    throw Error('三阶承座喉口来源证据不一致');
  const charts=seat213ThroatDomains();
  const faces=proof.domains.map(([i,k])=>charts[i].slice(k).concat(charts[i].slice(0,k)));
  const key='source001/cross-seat-throat/213',mother=packSectionDomains(faces,faces.flat());
  const {rows,bounds}=mother,quads=faces.length,carrierRows=new Float32Array(4096);
  carrierRows.set(rows.flat());
  const instanceRecords=source.map(({sourceGroup},i)=>{
    if(proof.sourceGroups[i]!==sourceGroup)throw Error('三阶承座喉口原位不一致');
    return {id:key+'/'+sourceGroup,sourceGroup,sourcePrototype:213,sourceComplete:false,physicalConnections:null,materialVolume:null};
  });
  return {key,kind:'seat213Throat',label:'三阶承座穿喉与弧足底面 · 局部',carrier:true,
    definitions:[{id:key,offset:0,rows,mother,quads,bounds,regions:null}],placements:source.map(r=>seat213Base(r.transform)),
    parentSourceGroups:source.map(r=>r.sourceGroup),sourceGroups:instanceRecords.map(r=>r.id),instanceRecords,
    instanceBounds:source.map(()=>bounds),surfaceQuads:source.map(()=>quads),carrierRows,selectors:new Float32Array(source.flatMap(()=>[0,quads])),
    uiEntries:[{first:0,key,label:'来源同形族 213',instances:source.length}],usedDefinitionRows:rows.length,
    definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
}
