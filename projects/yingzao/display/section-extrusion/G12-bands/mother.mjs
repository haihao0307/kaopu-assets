import {profileExtrusion} from '../../../r48/profile-extrusion.mjs';
import {intermediateCarrierType} from '../G01-middle/mother.mjs';
import {bandCrossingBatch} from '../G11-bands/mother.mjs';

const unit=.3937008;
const identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const lerp=(a,b,t)=>a+(b-a)*t;
const at=(stations,x)=>{
  if(x<=stations[0][0])return stations[0][1];
  const i=stations.findIndex(p=>p[0]>=x);
  if(i<0)return stations.at(-1)[1];
  const [x0,z0]=stations[i-1],[x1,z1]=stations[i];
  return lerp(z0,z1,(x-x0)/(x1-x0));
};

function bandWingMother(){
  const charts=[];
  const oriented=(q,side)=>charts.push((side>0?q:[q[1],q[0],q[3],q[2]]).map(p=>p.map(x=>x*unit)));
  const horizontal=(z,sign,x0,x1,y0,y1)=>oriented([[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]],sign);
  const onWing=(x,side,half)=>{
    // Four linear lower bevel stations, followed by the verified level underside.
    const run=half===46?12:16;
    const lower=[[half-run,6],[half-.6*run,6.9],[half-.3*run,8.7],[half-.1*run,11.4],[half,15]];
    // The recess stops at a 3-unit chorded quarter circle at each end.
    const arc=Array.from({length:4},(_,i)=>[3*Math.sin(i*Math.PI/6),21-3*Math.cos(i*Math.PI/6)]);
    const outer=arc.map(([p,y])=>[half-13+p,y]);
    const inner=arc.slice().reverse().map(([p,y])=>[8-p,y]);
    const top=inner.concat(outer,[[half,21]]);
    for(const signY of [-1,1]) {
      const strip=(y0,y1,high0,high1)=>oriented([
        [x,signY*y0,at(lower,y0)],[x,signY*y1,at(lower,y1)],
        [x,signY*y1,high1],[x,signY*y0,high0],
      ],side*signY);
      strip(0,4,11,11);
      strip(4,5,21,21);
      const events=[...new Set([...top.map(q=>q[0]),...lower.map(q=>q[0])])].sort((a,b)=>a-b);
      for(let i=0;i+1<events.length;i++){
        const a=events[i],b=events[i+1];
        if(a>=5)strip(a,b,at(top,a),at(top,b));
      }
    }
  };
  for(const start of [27,57,85]){
    const main=start===57,half=main?46:31;
    onWing(start,-1,half);
    onWing(start+10,1,half);
    const floor=main?34:15;
    horizontal(6,-1,start,start+10,-floor,floor);
    for(const [a,b] of [[-5,-4],[4,5]])horizontal(21,-1,start,start+10,a,b);
    if(!main)horizontal(6,1,start,start+10,-9,9);
    else for(const [a,b] of [[-36,-5],[5,36]])horizontal(21,-1,60,64,a,b);
  }
  const quarter=Array.from({length:4},(_,i)=>{
    const a=i*Math.PI/6;
    return [3*Math.sin(a),21-3*Math.cos(a)];
  });
  const cx=-5.24815843,cy=20.87589569,r=5.24962382;
  const a0=Math.atan2(21-cy,-cx),a1=Math.atan2(25-cy,-2-cx);
  const lobes=[[0,21],...[1,2].map(i=>{
    const a=a0+(a1-a0)*i/3;
    return [cx+r*Math.cos(a),cy+r*Math.sin(a)];
  }),[-2,25]];
  const span=[[0,15],[1.6,11.4],[4.8,8.7],[9.6,6.9],[16,6],
              [25.5,6],[25.5,8],[27,8],[27,21],[37,21],[37,8],[38.5,8],
              [38.5,27],[24,27],...lobes.slice().reverse().map(([x,z])=>[26+x,z]),
              ...quarter.slice().reverse().slice(1).map(([x,z])=>[23+x,z]),
              ...quarter.map(([x,z])=>[15-x,z]),[0,21]];
  const lobe=[...quarter.slice().reverse().map(([x,z])=>[15-x,z]),
              ...quarter.map(([x,z])=>[23+x,z]),
              ...lobes.slice(1).map(([x,z])=>[26+x,z]),[24,27],[14,27],
              ...lobes.slice().reverse().map(([x,z])=>[12-x,z])];
  const profilePlane=(outline,y,sign,flip)=>{
    const contour=outline.map(([x,z])=>[flip?122-x:x,z]);
    const domains=profileExtrusion({axis:1,range:[y,y+1],outline:contour},identity)
      .filter(d=>d.kind==='cap');
    for(let i=0;i<domains.length;i+=2){
      const d=domains[i];
      const q=[[0,0],[1,0],[1,1],[0,1]].map(uv=>d.position(...uv));
      // The projected chart axes are X then Z and hence face -Y.
      oriented(q,-sign);
    }
  };
  for(const side of [-1,1]){
    for(const flip of [false,true]){
      profilePlane(span,5*side,side,flip);
      profilePlane(lobe,4*side,side,flip);
    }
    for(const [a,b] of [[57,60],[64,67]]){
      const y=5*side;
      oriented([[a,y,21],[a,y,27],[b,y,27],[b,y,21]],side);
    }
  }
  for(const [a,b] of [[16,25.5],[96.5,106]])horizontal(6,-1,a,b,-5,5);
  for(const [a,b] of [[24,25.5],[38.5,40],[82,83.5],[96.5,98]])horizontal(6,1,a,b,-5,5);
  const min=[0,1,2].map(i=>Math.min(...charts.flat().map(p=>p[i])));
  const max=[0,1,2].map(i=>Math.max(...charts.flat().map(p=>p[i])));
  return {bounds:{min,max},regions:null,
    position(){throw new Error('Partial cruciform band boundaries');},
    domains:()=>charts.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)})),
    rows:[[intermediateCarrierType,0,0,0],...charts.flatMap(([a,b,c,d])=>[
      [...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d],
    ])]};
}

export function readBandWingBatch(prior){
  const mother=bandWingMother(),id='band-wing-returns/202-222',quads=mother.domains().length;
  const b={key:'source001/band-wings',kind:'bandWingReturns',label:'横条交接横翼及三层承底',carrier:true,
    definitions:[{id,offset:0,rows:mother.rows,mother,quads,bounds:mother.bounds,regions:null}],
    placements:[],sourceGroups:[],parentSourceGroups:[],instanceBounds:[],surfaceQuads:[],
    uiEntries:[],instanceRecords:[]};
  for(const [i,r] of prior.instanceRecords.entries()){
    const {sourcePrototype,sourceGroup}=r;
    if(![202,222].includes(sourcePrototype))continue;
    const id=`source001/${sourceGroup}/band-wings`;
    b.placements.push(prior.placements[i]);
    b.sourceGroups.push(id);
    b.parentSourceGroups.push(sourceGroup);
    b.instanceBounds.push(mother.bounds);
    b.surfaceQuads.push(quads);
    b.instanceRecords.push({id,sourceGroup,sourcePrototype,sourceComplete:false,
      physicalConnections:null,materialVolume:null});
  }
  b.uiEntries.push({first:0,key:id,label:b.label,instances:b.placements.length});
  b.selectors=new Float32Array(b.placements.length*2);
  for(let i=0;i<b.placements.length;i++)b.selectors[2*i+1]=quads;
  b.carrierRows=new Float32Array(4096);
  b.carrierRows.set(mother.rows.flat());
  b.usedDefinitionRows=mother.rows.length;
  b.definitionVariableBytes=mother.rows.length*16;
  b.vertexCapacity=6*quads;
  return b;
}

export async function bandWingBatch(){
  return readBandWingBatch(await bandCrossingBatch());
}
