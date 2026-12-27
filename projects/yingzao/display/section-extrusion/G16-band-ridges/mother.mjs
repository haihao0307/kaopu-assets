import {intermediateCarrierType} from '../G01-middle/mother.mjs';
import {bandUndersideBatch} from '../G15-bands/mother.mjs';

const unit=.3937008;
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const stations=[0,1,2,3];
const cx=-5.24815843,cy=-.12410431,r=5.24962382;
const a0=Math.atan2(-cy,-cx),a1=Math.atan2(4-cy,-2-cx);
const profile=stations.map(i=>{
  const a=a0+(a1-a0)*i/3;
  return [-cx-r*Math.cos(a),cy+r*Math.sin(a)];
});
profile[0]=[0,0];profile[3]=[2,4];

function treadAndRidgeMother(){
  const charts=[];
  const add=(q,sign)=>charts.push((sign>0?q:[q[1],q[0],q[3],q[2]]).map(p=>p.map(v=>v*unit)));
  const xFace=(x,sign,y0,y1,z0,z1)=>add([[x,y0,z0],[x,y1,z0],[x,y1,z1],[x,y0,z1]],sign);
  const horizontal=(z,sign,x0,x1,a,b)=>add([[x0,a,z],[x1,a,z],[x1,b,z],[x0,b,z]],sign);
  for(const c of [32,90]){
    for(const sx of [-1,1]){
      const left=c+5*sx;
      for(const sy of [-1,1]){
        const a=8*sy,b=18*sy,inside=8.19072*sy,outside=17.80928*sy;
        add([[left,a,18],[left,b,18],[c,outside,19.448889],[c,inside,19.448889]],sx*sy);
      }
      horizontal(8,-1,Math.min(left,left+1.5*sx),Math.max(left,left+1.5*sx),-5,5);
    }
    for(const side of [-1,1])for(let i=0;i+1<profile.length;i++){
      const [a,z0]=profile[i],[b,z1]=profile[i+1];
      const p=c+side*(6+a),q=c+side*(6+b),u=side*(7+a),v=side*(7+b);
      add([[p,-7-a,z0],[p,7+a,z0],[q,7+b,z1],[q,-7-b,z1]],side);
      add([[c-6-a,u,z0],[c+6+a,u,z0],[c+6+b,v,z1],[c-6-b,v,z1]],-side);
    }
  }
  for(const [x,sign] of [[57,1],[67,-1]]){
    xFace(x,sign,-5,5,6,11);
    for(const [a,b] of [[-5,-4],[4,5]])xFace(x,sign,a,b,11,21);
  }
  return {
    bounds:{min:[0,-18*unit,0],max:[122*unit,18*unit,21*unit]},regions:null,
    position(){throw new Error('Verified ridge and seat-return boundaries only');},
    domains:()=>charts.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)})),
    rows:[[intermediateCarrierType,0,0,0],...charts.flatMap(([a,b,c,d])=>[
      [...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d],
    ])],
  };
}

export function readBandRidgeBatch(source){
  const mother=treadAndRidgeMother(),id='band-ridge-and-tread-returns',quads=mother.domains().length;
  const b={key:'source001/band-ridge-returns',kind:'bandRidgeReturns',label:'座底弧肩与横翼脊带内面',carrier:true,
    definitions:[{id,offset:0,rows:mother.rows,mother,quads,bounds:mother.bounds,regions:null}],
    placements:source.placements,sourceGroups:[],parentSourceGroups:source.parentSourceGroups,
    instanceBounds:[],surfaceQuads:[],uiEntries:[],instanceRecords:[]};
  for(const r of source.instanceRecords){
    const {sourcePrototype,sourceGroup}=r;
    const id=`source001/${sourceGroup}/band-ridge-returns`;
    b.sourceGroups.push(id);
    b.instanceBounds.push(mother.bounds);
    b.surfaceQuads.push(quads);
    b.instanceRecords.push({id,sourceGroup,sourcePrototype,sourceComplete:false,
      physicalConnections:null,materialVolume:null});
  }
  if(b.placements.length!==92||new Set(b.parentSourceGroups).size!==92)throw Error('Invalid transitive alignment scope');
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

export async function bandRidgeReturnBatch(){
  return readBandRidgeBatch(await bandUndersideBatch());
}
