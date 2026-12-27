import {shoulderRise} from '../G43-longitudinal-band-cheeks/mother.mjs';

const sideDirection=[[-1,0,0],[0,1,0],[1,0,0],[0,-1,0]];
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const orient=(q,d)=>dot(cross(sub(q[1],q[0]),sub(q[2],q[0])),d)>0?q:q.toReversed();
const right=191.18016, oppositeX=right+48.6;

export function seatReturnCharts(unit=1){
  const all=[];
  const emit=(q,d)=>all.push(orient(q,d));
  const zFace=(a,b,c,d,z,normal)=>emit([[a,c,z],[b,c,z],[b,d,z],[a,d,z]],[0,0,normal]);
  const yFace=(a,b,lo,hi,y,normal)=>emit([[a,y,lo],[b,y,lo],[b,y,hi],[a,y,hi]],[0,normal,0]);
  const xFace=(c,d,lo,hi,x,normal)=>emit([[x,c,lo],[x,d,lo],[x,d,hi],[x,c,hi]],[normal,0,0]);
  for(const x of [-25,right+8]){
    const ring=(u,z)=>[[-6-u,-7-u],[-6-u,7+u],[6+u,7+u],[6+u,-7-u]].map(([a,b])=>[x+a,46+b,z]);
    const strips=shoulderRise().map(([u,h])=>ring(u,h-27));
    zFace(x-6,x+6,39,53,-6,-1);
    for(let j=1;j<strips.length;j++)for(let i=0;i<4;i++){
      const a=strips[j-1],b=strips[j], k=(i+1)%4;
      emit([a[i],a[k],b[k],b[i]],sideDirection[i]);
    }
    for(const [y0,y1] of [[37,41],[51,55]]){
      const edge=y0===37?37:55, sign=y0===37?-1:1;
      if(x<0){
        for(const side of [-1,1]){
          const [a,b]=[x+side*5,x+side*8].sort((a,b)=>a-b);
          zFace(a,b,y0,y1,4,1);
          yFace(a,b,0,4,edge,sign);
          xFace(y0,y1,0,4,x+side*8,side);
          xFace(y0,y1,0,4,x+side*5,-side);
        }
      }else{
        zFace(x-8,x+8,y0,y1,4,1);
        yFace(x-8,x+8,0,4,edge,sign);
        for(const side of [-1,1]) xFace(y0,y1,0,4,x+side*8,side);
      }
      yFace(x-8,x+8,-2,0,edge,sign);
    }
    for(const side of [-1,1]) xFace(37,55,-2,0,x+side*8,side);
  }
  zFace(-30,-20,37,55,0,1);
  zFace(-18.5,-17,41,51,0,1);
  zFace(right,right+13,41,51,0,1);
  zFace(right+14.5,right+16,41,51,0,1);
  zFace(10,48.6,41,51,0,-1);
  for(const [y,sign] of [[42,-1],[50,1]]){
    emit([[-30,y,4],[-20,y,4],[-20,y,13.924145],[-30,y,10.27684]],[0,sign,0]);
    yFace(0,10,5,15,y,sign);
    yFace(3,7,15,21,y,sign);
  }
  emit([[right,41,0],[right,51,0],[right+29,51,21],[right+29,41,21]],[1,0,-1]);

  const stations=[
    [28.17143,9.0561,32],[31.6,10.0893,33.6],[36.74286,10.7781,36],
    [43.6,11.6964,37.8],[48.17143,11.9260,39],[59.6,12.5,40.6],[62.45715,12.5,41],
  ];
  for(const side of [0,1]){
    const station=([x,width,z],sign)=>[side?oppositeX-x:x,46+sign*width,z];
    for(let i=1;i<stations.length;i++){
      const a=stations[i-1],b=stations[i];
      emit([station(a,-1),station(b,-1),station(b,1),station(a,1)],[0,0,1]);
    }
  }
  return all.map(q=>q.map(p=>p.map(x=>x*unit)));
}

export async function seatReturn74Batch(){
  const [r,s]=await Promise.all([
    fetch(new URL('../F02-lower/lower-wings.native.json',import.meta.url)),
    fetch(new URL('./support.native.json',import.meta.url)),
  ]);
  if(!r.ok||!s.ok)throw Error('74 seat return poses or source check unavailable');
  const d=(await r.json()).definitions.find(x=>x.sourcePrototype===74),proof=await s.json();
  if(proof.schema!=='kaopu.001-seat-return74-source/1'||!proof.passed)throw Error('74 seat return proof unavailable');
  const generated=seatReturnCharts(d.unit);
  const charts=proof.verifiedCharts.map(i=>generated[i]), quads=charts.length;
  const rows=[[44,0,0,0],...charts.flatMap(([a,b,c,d])=>[[...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d]])];
  const bounds={min:[0,1,2].map(i=>Math.min(...charts.flatMap(q=>q.map(p=>p[i])))),
    max:[0,1,2].map(i=>Math.max(...charts.flatMap(q=>q.map(p=>p[i]))))};
  const mother={regions:null,bounds,domains:()=>charts.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)}))};
  const key='source001/upper-wing-seat-return/74';
  const placements=d.instances.map(r=>r.transform), parents=d.instances.map(r=>r.sourceGroup);
  const carrierRows=new Float32Array(4096);carrierRows.set(rows.flat());
  const instanceRecords=parents.map(sourceGroup=>({id:key+'/'+sourceGroup,sourceGroup,sourceComplete:false,
    physicalConnections:null,materialVolume:null}));
  return {kind:'seatReturn74',key,label:'下檐 74 族上部承口与托底 · 局部',carrier:true,placements,instanceRecords,
    definitions:[{id:key,offset:0,rows,mother,quads,bounds,regions:null}],sourceGroups:instanceRecords.map(r=>r.id),
    parentSourceGroups:parents,instanceBounds:parents.map(()=>bounds),surfaceQuads:parents.map(()=>quads),
    uiEntries:[{first:0,key,label:'来源 74 · 上部承口与托底',instances:parents.length}],
    carrierRows,selectors:new Float32Array(parents.flatMap(()=>[0,quads])),usedDefinitionRows:rows.length,
    definitionVariableBytes:rows.length*16,vertexCapacity:6*quads};
}
