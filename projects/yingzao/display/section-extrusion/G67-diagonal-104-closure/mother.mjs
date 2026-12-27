import {crossedDiagonal104Batch} from '../G52-crossed-diagonal-104/mother.mjs';
import {doubleShoulderSection} from '../G59-diagonal-cross-213/section.mjs';
import {packSectionDomains} from '../G13-ring-spans/mother.mjs';
import {profileExtrusion} from '../../../r48/profile-extrusion.mjs';

const unit=.3579097, u0=8.0376, v0=39.7119/Math.SQRT2;
const identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const samples=[[0,0],[1,0],[1,1],[0,1]];
const reflect=([u,v,z])=>[v+15,u-15,z];
const seatReflect=([u,v,z])=>[v+14.929,u-14.929,z];
const toHost=([a,b,c])=>{
  const u=a*unit+u0,v=b*unit+v0;
  return [(u+v)/Math.SQRT2,(v-u)/Math.SQRT2,c*unit];
};

export function diagonal104Stock(){
  const stock=[];
  function add(label,q,sign=1,both=true){
    stock.push({label,points:(sign>0?q:q.slice().reverse()).map(toHost)});
    if(both)stock.push({label,points:(sign<0?q:q.slice().reverse()).map(both==='seat'?seatReflect:reflect).map(toHost)});
  }
  function cap(label,axis,place,outline,sign,both=true){
    const candidate=profileExtrusion({axis,range:[place,place+1],outline},identity).filter(d=>d.kind==='cap');
    for(const d of candidate){
      const q=samples.map(p=>d.position(...p));
      if(q[0][axis]!==place)continue;
      const u=q[1].map((x,i)=>x-q[0][i]),v=q[3].map((x,i)=>x-q[0][i]);
      const normal=u[(axis+1)%3]*v[(axis+2)%3]-u[(axis+2)%3]*v[(axis+1)%3];
      if(Math.abs(normal)>1e-8)add(label,q,sign*normal>0?1:-1,both);
    }
  }
  const outline=doubleShoulderSection({first:0,last:56,recessStart:32,recessEnd:46,radius:3,
    crest:15,footRise:9,firstRun:9,lastRun:16,firstSteps:3,lastSteps:4});
  cap('交斜臂完整朝外截面',1,10,outline,1);
  const shoulder=outline.slice(1,9);
  for(const [v,sign] of [[1,-1],[9,1]])cap('内缩承槽的共用圆肩侧界',1,v,shoulder,sign);
  const rt=Math.SQRT2;
  const offset=14.92899;
  const returnA=[[offset-5*rt,0],[offset-5*rt,15],[offset-4*rt,15],[offset-4*rt,10],[offset,10],[offset,0]];
  const returnB=[[25-.05*rt,0],[25-.05*rt,10],[32-rt,10],[32-rt,15],[32,15],[32,0]];
  cap('斜接榫座短壁',1,0,returnA,1);
  cap('斜接榫座短壁',1,10,returnB,-1);
  const flat=(label,z,a,b,c,d,sign,both)=>cap(label,2,z,[[a,c],[b,c],[b,d],[a,d]],sign,both);
  for(const [a,b] of [[0,1],[9,10]])flat('承槽凹底',12,35,43,a,b,1);
  for(const [v,sign] of [[0,1],[9,-1]]){
    for(const [j,a] of shoulder.slice(0,-1).entries()){
      const b=shoulder[j+1];
      if(!b||b[0]<=a[0])continue;
      const q=[[a[0],v,a[1]],[b[0],v,b[1]],[b[0],v+1,b[1]],[a[0],v+1,a[1]]];
      add('边带狭槽圆肩',q,sign);
      add('边带狭槽圆肩',q,-sign);
    }
  }

  const connectors=[
    {z:10,sign:-1,outline:[[9.2721,0],[24.929,15.65685],[24.929,10],[30.5858,10],[14.929,-5.65685],[14.929,0]],both:false},
    {z:15,sign:-1,outline:[[14.929,-5.65685],[18.5148,-2.0711],[19.2218,-2.7782],[14.929,-7.0711]],both:true},
    {z:15,sign:-1,outline:[[7.8579,0],[12.1508,4.2929],[12.8579,3.5858],[9.2721,0]],both:true},
  ];
  for(const {z,sign,outline,both} of connectors)cap('交斜榫座承面',2,z,outline,sign,both);
  const uA=offset-5*rt,uC=offset;
  flat('承口前端下承',0,15,25,-6,0,-1,false);
  cap('斜榫前趾底面',2,0,[[uA,0],[uC,0],[uC,-5*rt]],-1,false);
  cap('斜榫后趾底面',2,0,[[30.3537,22.4958],[37.4247,22.4958],[37.4247,15.4247]],-1,false);
  cap('交斜承槽底面',2,0,[[15,25],[25,25],[25,17.1426],[24.929,17.0711],[32,10],[15,10]],-1,false);
  cap('斜榫前趾内承',2,10,[[uC,-4*rt],[uC,0],[uC+4*rt,0]],-1,false);
  cap('斜榫前趾内承',2,15,[[uC,-5*rt],[uC,-4*rt],[uC+rt,-4*rt]],-1,false);
  cap('交斜邻向承口短壁',0,uC,[[-5*rt,0],[-5*rt,15],[-4*rt,15],[-4*rt,10],[0,10],[0,0]],1,false);
  cap('交斜邻向承口短壁',0,25-.05*rt,[[10,0],[10,10],[10+4*rt,10],[10+4*rt,15],[10+5*rt,15],[10+5*rt,0]],-1,false);
  flat('交叉主材顶承',15,15,25,-15,0,1,false);
  flat('交叉主材顶承',15,32,46,1,9,1,false);
  cap('交斜相扣主材顶承',2,15,[[15,17],[16,17],[16,31],[24,31],[24,17],[24.929,17],[24.929,17.0711],[32,10],[15,10]],1,false);
  // The inboard key is centred between the two shoulder rails. Its
  // lower rise and sloped crown share the same reflecting reference.
  const between=10.394275, half=5*unit;
  const keyStart=38.91455, keyTongue=42.77997, keyTip=44.37525, keyShoulder=42.85155;
  const lowRise=2*unit, topRise=15*unit, tipRise=4.70403;
  function keySurface(label,q,dir){
    const points=dir>0?q:q.slice().reverse();
    stock.push({label,points});
  }
  const triangle=([a,b,c])=>[a,b,c,c];
  for(const side of [-1,1]){
    const y=between+side*half;
    keySurface('上端咬合榫斜颊',[[keyTongue-half,y,lowRise],[keyTongue,between,lowRise],
      [keyTip,between,tipRise],[keyShoulder,y,topRise]],-side);
    keySurface('上端咬合榫底坡',[[keyStart,y,0],[keyStart+half,between,0],
      [keyTongue,between,lowRise],[keyTongue-half,y,lowRise]],-side);
  }
  keySurface('上端咬合榫斜冠',triangle([[keyShoulder,between-half,topRise],
    [keyTip,between,tipRise],[keyShoulder,between+half,topRise]]),1);
  for(const [x,dir] of [[27.52807,-1],[keyStart,-1]]){
    keySurface('榫槽底部三角承口',triangle([[x,between-half,0],[x+half,between,0],[x,between+half,0]]),dir);
  }
  const step=4*unit,x=27.88598;
  keySurface('中承空槽边界',triangle([[x,between-step,10*unit],[x+2*step,between-step,10*unit],
    [x+step,between,10*unit]]),-1);
  const small=unit;
  keySurface('侧道端部小承口',triangle([[x-small,between-half,15*unit],
    [x+small,between-half,15*unit],[x,between-half+small,15*unit]]),-1);
  return stock;
}

export async function diagonal104Input(){
  const existing=await crossedDiagonal104Batch();
  return {stock:diagonal104Stock(),rows:existing.placements.map((transform,i)=>({transform,sourceGroup:existing.parentSourceGroups[i]}))};
}

export async function diagonal104FinishBatches(){
  const [{stock,rows},response]=await Promise.all([diagonal104Input(),fetch(new URL('./SUPPORT.json',import.meta.url))]);
  if(!response.ok)throw Error('Missing approved 104 boundaries');
  const {schema,accepted}=await response.json();
  if(schema!=='kaopu.001-104-diagonal-finish/1')throw Error('Unexpected 104 directed proof');
  const charts=accepted.map(i=>stock[i].points),quads=charts.length;
  const mother=packSectionDomains(charts,charts.flat()),{rows:data,bounds}=mother;
  const id='104-diagonal-arm-closure',key='source001/'+id,label='104 双斜臂共用承槽';
  const parentSourceGroups=rows.map(row=>row.sourceGroup);
  const sourceGroups=parentSourceGroups.map(g=>'source001/'+g+'/'+id);
  const placements=rows.map(row=>row.transform);
  const carrierRows=new Float32Array(4096),selectors=new Float32Array(placements.length*2);
  carrierRows.set(data.flat());
  for(let i=0;i<placements.length;i++)selectors[2*i+1]=quads;
  return [{key,kind:'diagonal104Closure',label,carrier:true,
    definitions:[{id,offset:0,rows:data,mother,quads,bounds,regions:null}],placements,parentSourceGroups,sourceGroups,carrierRows,selectors,
    instanceBounds:placements.map(()=>bounds),surfaceQuads:placements.map(()=>quads),
    instanceRecords:rows.map(({sourceGroup},i)=>({id:sourceGroups[i],sourceGroup,sourcePrototype:104,sourceComplete:false,
      physicalConnections:null,materialVolume:null})),
    uiEntries:[{first:0,key:id,label,instances:placements.length}],
    usedDefinitionRows:data.length,definitionVariableBytes:data.length*16,vertexCapacity:6*quads}];
}


