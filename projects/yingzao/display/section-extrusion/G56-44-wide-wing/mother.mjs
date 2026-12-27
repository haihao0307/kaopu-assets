import {LowerWingBoundary} from '../F02-lower/mother.mjs';
import {profileExtrusion} from '../../../r48/profile-extrusion.mjs';

const I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const uv=[[0,0],[1,0],[1,1],[0,1]];
const datum=-.0226;
const toWideRadius=LowerWingBoundary(1,[30,31,32]).domains();
const arc=[toWideRadius[0].position(0,0),...toWideRadius.map(d=>d.position(0,1))]
  .map(([,y,z])=>[y-10,15-z]);
const tail=Array.from({length:6},(_,i)=>[10+2*i*(i+1)/3,.3*(5-i)*(6-i)+datum]);
const mirror=([y,z])=>[92-y,z];
const leftRise=arc.map(([y,h])=>[20+y,15+datum-h]);
const rightRise=arc.map(([y,h])=>[41-y,15+datum-h]).reverse();
const top=[ [10,15+datum],...leftRise,...rightRise,[42,15+datum],[42,5+datum],
  [50,5+datum],[50,15+datum],...rightRise.toReversed().map(mirror),...leftRise.toReversed().map(mirror),[82,15+datum]];
const profile=[...tail,...tail.toReversed().map(mirror),...top.toReversed()];
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const cross=(p,q)=>[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]];
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const oriented=(q,axis,sign)=>{
  const ab=sub(q[1],q[0]), ac=sub(q[2],q[0]), ad=sub(q[3],q[0]);
  return (cross(ab,ac)[axis]+cross(ac,ad)[axis])*sign>0?q:q.toReversed();
};

export function wide44Charts(unit=1){
  const faces=[];
  const extrusion=profileExtrusion({axis:0,range:[-30,-20],outline:profile},I);
  for(const d of extrusion){
    const q=uv.map(s=>d.position(...s));
    if(d.kind==='cap')faces.push(oriented(q,0,q[0][0]===-30?-1:1));
    else faces.push(q,q.toReversed());
  }
  const emit=(q,sign=1)=>faces.push(oriented(q,2,sign));
  const x=[-30,-25,-20],h=15+datum;
  const ridgeZ=h-1.55111, ridgeInset=.19074;
  for(const side of [0,1]){
    const map=([X,y,z])=>[X,side?92-y:y,z];
    const topAt=(kx,y,z)=>[x[kx],y,z];
    const support=([a,b],i,centreY,step)=>topAt(i,i===1?centreY+step*a:centreY+2*step*a,i===1?h-b/2:h-b);
    for(const [outer,middle,sign] of [[20,21.5,1],[41,39.5,-1]]){
      const atSide=(j,i)=>{
        if(i!==1)return topAt(i,outer+sign*arc[j][0],h-arc[j][1]);
        if(j===3)return topAt(1,middle+sign*(1.5+ridgeInset),ridgeZ);
        return support(arc[j],1,middle,.5*sign);
      };
      for(const end of [0,2])for(let j=1;j<arc.length;j++){
        const a=atSide(j-1,end),b=atSide(j,end),c=atSide(j,1),d=atSide(j-1,1);
        const q=[a,b,c,d].map(map);
        emit(q);
        for(const [u,v,w] of [[q[0],q[1],q[2]],[q[0],q[2],q[3]],[q[0],q[1],q[3]],[q[1],q[2],q[3]]])
          emit([u,v,w,w]);
      }
      const lead=topAt(0,outer,h),tip=topAt(1,middle,h),trail=topAt(2,outer,h);
      emit([lead,trail,tip,tip].map(map));
    }
    for(const end of [0,2]){
      emit([topAt(end,23,h-3),topAt(end,38,h-3),topAt(1,38-ridgeInset,ridgeZ),topAt(1,23+ridgeInset,ridgeZ)].map(map));
    }
  }
  return faces.map(q=>q.map(p=>p.map(n=>n*unit)));
}

export async function wideWing44Batch(){
  const [r,s]=await Promise.all([
    fetch(new URL('../F02-lower/lower-wings.native.json',import.meta.url)),
    fetch(new URL('./support.native.json',import.meta.url)),
  ]);
  if(!r.ok||!s.ok)throw Error('44 wide wing requires source identity and proof');
  const d=(await r.json()).definitions.find(x=>x.sourcePrototype===44),proof=await s.json();
  if(proof.schema!=='kaopu.001-wide-wing44-source/1'||!proof.passed)throw Error('44 wide wing is unverified');
  const generated=wide44Charts(d.unit);
  const charts=proof.verifiedCharts.map(i=>generated[i]),quads=charts.length;
  const rows=[[44,0,0,0],...charts.flatMap(([a,b,c,d])=>[[...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d]])];
  const bounds={min:[0,1,2].map(i=>Math.min(...charts.flatMap(q=>q.map(p=>p[i])))),
    max:[0,1,2].map(i=>Math.max(...charts.flatMap(q=>q.map(p=>p[i]))))};
  const mother={regions:null,bounds,domains:()=>charts.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)}))};
  const key='source001/wide-wing/44';
  const placements=d.instances.map(r=>r.transform),parents=d.instances.map(r=>r.sourceGroup);
  const carrierRows=new Float32Array(4096);carrierRows.set(rows.flat());
  const instanceRecords=parents.map(sourceGroup=>({id:key+'/'+sourceGroup,sourceGroup,sourceComplete:false,
    physicalConnections:null,materialVolume:null}));
  return {kind:'wideWing44',key,label:'下檐 44 族宽翼与圆肩 · 局部',carrier:true,placements,instanceRecords,
    definitions:[{id:key,offset:0,rows,mother,quads,bounds,regions:null}],sourceGroups:instanceRecords.map(r=>r.id),
    parentSourceGroups:parents,instanceBounds:parents.map(()=>bounds),surfaceQuads:parents.map(()=>quads),
    uiEntries:[{first:0,key,label:'来源 44 · 宽翼与圆肩',instances:parents.length}],
    carrierRows,selectors:new Float32Array(placements.flatMap(()=>[0,quads])),usedDefinitionRows:rows.length,
    definitionVariableBytes:rows.length*16,vertexCapacity:6*quads};
}
