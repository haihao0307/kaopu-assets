import {longBeamCarrierType} from '../F01-long/mother.mjs';
import {lobedArmFinishBatches} from '../G53-lobed-100-187-closure/mother.mjs';
import {crossingStock} from '../G54-cross111-178-closure/mother.mjs';
import {roundoverStock} from '../G55-cross111-178-roundovers/mother.mjs';

const source=new URL('../G24-156-derived-arm/arms.native.json',import.meta.url);
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);

export async function closure156Input(){
  const [r,arm]=await Promise.all([fetch(source),lobedArmFinishBatches()]);
  if(!r.ok)throw Error('Missing G24 source poses');
  const doc=await r.json();
  if(doc.schema!=='kaopu.001-derived-arm-156/1'||doc.groups[0].part!=='core')throw Error('Unexpected G24 source pose family');
  const a=arm[0].definitions[0].mother.domains().map(domain=>({
    label:'187 核心回瓣与斜床',points:[[0,0],[1,0],[1,1],[0,1]].map(uv=>domain.position(...uv)),
  }));
  const x=16.54816-17*.3937008,z=.35574;
  const foot=crossingStock().filter(r=>[
    'crossing foot floor','crossing foot crown','underlaid cross-body walls','cross-body inner throat walls',
    'steps of cross-body shoe','shoe upper return','shoe narrow shoulder','shoe narrow shoulder cap',
    'shoe toe lip','shoe notch edge','cross shoe tall face','cross shoe middle face',
  ].includes(r.label)).concat(roundoverStock().filter(r=>r.label.includes('鞋部')&&
    r.points.every(p=>p[2]<10*.3937008)));
  const b=foot.map(shape=>({label:'共用圆肩外抱座：'+shape.label,points:shape.points.map(([a,b,c])=>[a+x,b,c+z])}));
  const unit=.3937008,c=[];
  const patch=(label,dir,q)=>c.push({label,
    points:(dir>0?q:[q[1],q[0],q[3],q[2]]).map(([u,v,w])=>[u*unit+x,v*unit,w*unit+z])});
  for(const [xPlane,dir] of [[20,1],[30,-1]]){
    patch('外抱座短内壁',dir,[[xPlane,1,6],[xPlane,9,6],[xPlane,9,8],[xPlane,1,8]]);
  }
  patch('外抱座内承面',1,[[20,0,6],[30,0,6],[30,10,6],[20,10,6]]);
  return {stock:[...a,...b,...c],rows:doc.groups[0].instances};
}

export async function arm156FinishBatches(){
  const [{stock,rows},r]=await Promise.all([closure156Input(),fetch(new URL('./SUPPORT.json',import.meta.url))]);
  if(!r.ok)throw Error('Missing verified 156 closure boundaries');
  const {schema,accepted}=await r.json();
  if(schema!=='kaopu.001-derived-arm-156-finish/1')throw Error('Unexpected 156 boundary proof');
  const charts=accepted.map(i=>stock[i].points),count=charts.length,p=charts.flat();
  const bounds={min:[0,1,2].map(i=>Math.min(...p.map(q=>q[i]))),max:[0,1,2].map(i=>Math.max(...p.map(q=>q[i])))};
  const data=[[longBeamCarrierType,0,0,0],...charts.flatMap(([a,b,c,d])=>[[...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d]])];
  const mother={bounds,rows:data,regions:null,position(){throw Error('Explicit 156 outer and inner boundary domains');},
    domains:()=>charts.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)}))};
  const id='arm-156-finish',key='source001/'+id,label='156 回瓣斜床与圆肩座接续';
  const parentSourceGroups=rows.map(row=>row.sourceGroup);
  const sourceGroups=parentSourceGroups.map(g=>'source001/'+g+'/'+id);
  const placements=rows.map(row=>row.transform);
  const carrierRows=new Float32Array(4096),selectors=new Float32Array(placements.length*2);
  carrierRows.set(data.flat());
  for(let i=0;i<placements.length;i++)selectors[2*i+1]=count;
  return [{
    key,kind:'derivedArm156Finish',label,carrier:true,
    definitions:[{id,offset:0,rows:data,mother,quads:count,bounds,regions:null}],
    placements,parentSourceGroups,sourceGroups,carrierRows,selectors,
    instanceBounds:placements.map(()=>bounds),surfaceQuads:placements.map(()=>count),
    instanceRecords:parentSourceGroups.map((sourceGroup,i)=>({
      id:sourceGroups[i],sourceGroup,sourcePrototype:156,sourceComplete:false,physicalConnections:null,materialVolume:null,
    })),
    uiEntries:[{first:0,key:id,label,instances:placements.length}],
    usedDefinitionRows:data.length,definitionVariableBytes:data.length*16,vertexCapacity:6*count,
  }];
}

