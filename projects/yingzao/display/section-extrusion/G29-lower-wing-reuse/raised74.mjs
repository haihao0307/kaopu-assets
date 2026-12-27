import {profileExtrusion} from '../../../r48/profile-extrusion.mjs';

const I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],UV=[[0,0],[1,0],[1,1],[0,1]];
const dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0);
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);

export function raisedWing74(unit){
  const center=119.89008, end=62.45715, knee=79.60001;
  const top=42, endTop=41, deck=35.18021, endDeck=34.50494;
  const sideQ=[32,60],topQ=[33.5,58.5];
  const coords=[], mirror=x=>2*center-x;
  const emit=(q,direction)=>{
    const [a,b,c,d]=q;
    const n=dot(cross(sub(b,a),sub(c,a)),direction)+dot(cross(sub(c,a),sub(d,a)),direction);
    coords.push(n>0?q:[b,a,d,c]);
  };
  for(const [x,a,X,b] of [[end,endTop,knee,top],[knee,top,mirror(knee),top],[mirror(knee),top,mirror(end),endTop]])
    emit([[x,topQ[0],a],[X,topQ[0],b],[X,topQ[1],b],[x,topQ[1],a]],[0,0,1]);
  for(const [i,sign] of [[0,-1],[1,1]]){
    const y=sideQ[i],Y=topQ[i];
    emit([[knee,y,deck],[mirror(knee),y,deck],[mirror(knee),Y,top],[knee,Y,top]],[0,sign,1]);
    for(const side of [0,1]){
      const convert=side?mirror:x=>x;
      const x=convert(end),k=convert(knee);
      const a=[x,y,endDeck],b=[k,y,deck],c=[k,Y,top],d=[x,Y,endTop];
      emit([a,b,d,d],[0,sign,1]);
      emit([b,c,d,d],[0,sign,1]);
    }
  }
  const short=[[end,endDeck],[knee,deck]];
  const under=[[88.6000,15.0162],[91.4572,15.3226],[108.6000,16.0888]];
  const outline=[...short,...[...short].reverse().map(([x,z])=>[mirror(x),z]),
    ...under.map(([x,z])=>[mirror(x),z]),...[...under].reverse()];
  const caps=profileExtrusion({axis:1,range:sideQ,outline},I).filter(x=>x.kind==='cap');
  for(const [i,cap] of caps.entries())emit(UV.map(p=>cap.position(...p)),[0,i%2?1:-1,0]);
  const charts=coords.map(q=>q.map(p=>p.map(x=>x*unit)));
  const quads=charts.length,bounds={min:[end*unit,32*unit,15.0162*unit],max:[mirror(end)*unit,60*unit,42*unit]};
  const domains=()=>charts.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)}));
  const rows=[[44,0,0,0],...charts.flatMap(([a,b,c,d])=>[[...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d]])];
  return {quads,bounds,rows,domains,regions:null};
}
export async function raised74Batch(){
  const r=await fetch(new URL('../F02-lower/lower-wings.native.json',import.meta.url));
  if(!r.ok)throw Error('Shared 74 placement source is unavailable');
  const d=(await r.json()).definitions.find(d=>d.sourcePrototype===74);
  const m=raisedWing74(d.unit),{quads,rows,bounds}=m,kind='raisedLowerWing74',key='source001/raised-wing/74';
  const placements=d.instances.map(r=>r.transform);
  const parents=d.instances.map(r=>r.sourceGroup);
  const carrierRows=new Float32Array(4096);
  carrierRows.set(rows.flat());
  const instanceRecords=parents.map(sourceGroup=>({id:key+'/'+sourceGroup,sourceGroup,sourceComplete:false,
    physicalConnections:null,materialVolume:null}));
  return {kind,key,label:'下檐收肩横翼 · 局部',carrier:true,placements,instanceRecords,
    definitions:[{id:key,offset:0,rows,mother:m,quads,bounds,regions:null}],sourceGroups:instanceRecords.map(r=>r.id),
    parentSourceGroups:parents,instanceBounds:parents.map(()=>bounds),surfaceQuads:parents.map(()=>quads),
    uiEntries:[{first:0,key,label:'来源 74 · 收肩横翼',instances:parents.length}],
    carrierRows,selectors:new Float32Array(parents.flatMap(()=>[0,quads])),usedDefinitionRows:rows.length,
    definitionVariableBytes:rows.length*16,vertexCapacity:6*quads};
}
