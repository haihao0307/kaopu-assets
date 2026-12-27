import {longBeamCarrierType} from '../F01-long/mother.mjs';

const reference=new URL('../G12-lobed-arms/arms.native.json',import.meta.url);
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);

export function lobedArmStock(definition){
  const {inset,thickness,body}=definition;
  const stock=[];
  const add=(label,dir,q)=>stock.push({
    label,points:dir>0?q:[q[1],q[0],q[3],q[2]],
  });
  const span=(label,a,b,zA,zB,dir)=>add(label,dir,[
    [a,0,zA],[b,0,zB],[b,thickness,zB],[a,thickness,zA],
  ]);
  const a=body[31][0], heel=body[13][0], westBed=30.5744;
  const grade=(body[12][1]-body[31][1])/(body[12][0]-a),rise=x=>body[31][1]+(x-a)*grade;
  span('同一斜床背向边界',a,heel,rise(a),rise(heel),-1);
  span('同一斜床顺向边界',a,westBed,rise(a),10.98569,1);
  span('斜床交界窄沿',westBed,heel,rise(westBed),rise(heel),-1);
  const end=body[10][0],e=body[10][1],step=definition.insert[1][1];
  add('回瓣肩部缩进',-1,[[end,inset,step],[end,thickness-inset,step],[end,thickness-inset,e],[end,inset,e]]);

  // The five interior lobe marks lie on radial offsets from the original
  // section. The first and last marks have independent seat constraints.
  const stats={center:[-4.89121,12.14663],width:.37477};
  const last=body[5];
  const inner=body.slice(0,6).map(([x,z],i)=>{
    if(i===0)return [0,1.09488];
    if(i===5)return [last[0]-.46472,last[1]-.16919];
    const dx=x-stats.center[0],dz=z-stats.center[1],r=Math.hypot(dx,dz);
    return [x-dx*stats.width/r,z-dz*stats.width/r];
  });
  const stations=[
    [0,0],[.76746,.66385],[1.5648,1],[thickness-1.5648,1],[thickness-.76746,.66385],[thickness,0],
  ];
  const section=(station,mark)=>{
    const [y,t]=stations[station];
    const [x,z]=mix(body[mark],inner[mark],t);
    return [x,y,z];
  };
  for(let s=0;s+1<stations.length;s++){
    for(let i=0;i+1<inner.length;i++)add('回瓣尖端圆肩跨厚度',1,[
      section(s,i),section(s,i+1),section(s+1,i+1),section(s+1,i),
    ]);
  }
  // Seat the two end-wall returns against the same radial stations.
  // The tangent heel and the tangent upper rim each share the original
  // flat section boundary at the outside of the rounded profile.
  for(let i=0;i+1<stations.length;i++){
    for(const [marker,dir,label] of [[0,-1,'尖端下沿封口'],[5,1,'尖端上槽封口']]){
      const [x,z]=body[marker],y0=stations[i][0],y1=stations[i+1][0];
      add(label,dir,[[x,y0,z],[x,y1,z],section(i+1,marker),section(i,marker)]);
    }
  }
  return stock;
}

export async function lobedArmInput(){
  const response=await fetch(reference);
  if(!response.ok)throw Error('Missing G12 lobed arm original frames');
  const doc=await response.json();
  if(doc.schema!=='kaopu.001-lobed-arm-boundary/1')throw Error('Unexpected G12 lobed arm schema');
  const def=doc.definitions.find(r=>r.sourcePrototype===187);
  if(!def||def.instances.length!==4)throw Error('Unexpected 187 original frame count');
  return {stock:lobedArmStock(def),rows:def.instances,reference:doc};
}

export async function lobedArmFinishBatches(){
  const [{stock,rows},response]=await Promise.all([
    lobedArmInput(),fetch(new URL('./SUPPORT.json',import.meta.url)),
  ]);
  if(!response.ok)throw Error('Missing source 187 finishing proof');
  const {schema,accepted}=await response.json();
  if(schema!=='kaopu.001-lobed-arm-finish/1')throw Error('Invalid source proof');
  const charts=accepted.map(i=>stock[i].points),quads=charts.length,points=charts.flat();
  const bounds={min:[0,1,2].map(i=>Math.min(...points.map(p=>p[i]))),
    max:[0,1,2].map(i=>Math.max(...points.map(p=>p[i])))};
  const data=[[longBeamCarrierType,0,0,0],...charts.flatMap(([a,b,c,d])=>[
    [...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d],
  ])];
  const mother={bounds,rows:data,regions:null,position(){throw Error('Explicit lobed arm finishing domains');},
    domains:()=>charts.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)}))};
  const id='lobed-arm-187-finish',key='source001/'+id,label='187 共用回瓣圆肩与斜床';
  const parentSourceGroups=rows.map(row=>row.sourceGroup);
  const sourceGroups=parentSourceGroups.map(sourceGroup=>'source001/'+sourceGroup+'/'+id);
  const placements=rows.map(row=>row.transform);
  const carrierRows=new Float32Array(4096),selectors=new Float32Array(placements.length*2);
  carrierRows.set(data.flat());
  for(let i=0;i<placements.length;i++)selectors[2*i+1]=quads;
  return [{
    key,kind:'lobedArmFinish',label,carrier:true,
    definitions:[{id,offset:0,rows:data,mother,quads,bounds,regions:null}],
    placements,parentSourceGroups,sourceGroups,carrierRows,selectors,
    instanceBounds:placements.map(()=>bounds),surfaceQuads:placements.map(()=>quads),
    instanceRecords:parentSourceGroups.map((sourceGroup,i)=>({
      id:sourceGroups[i],sourceGroup,sourcePrototype:187,sourceComplete:false,physicalConnections:null,materialVolume:null,
    })),
    uiEntries:[{first:0,key:id,label,instances:placements.length}],
    usedDefinitionRows:data.length,definitionVariableBytes:data.length*16,vertexCapacity:6*quads,
  }];
}


