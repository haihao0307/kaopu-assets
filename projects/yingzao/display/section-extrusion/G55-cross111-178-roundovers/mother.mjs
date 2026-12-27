import {longBeamCarrierType} from '../F01-long/mother.mjs';
import {crossingStock,crossingInput as priorInput} from '../G54-cross111-178-closure/mother.mjs';

const unit=.3937008;
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);

export function roundoverStock(){
  const stock=[];
  const add=(label,dir,q)=>stock.push({label,points:(dir>0?q:[q[1],q[0],q[3],q[2]]).map(p=>p.map(x=>x*unit))});
  const top=(label,x0,x1,y0,y1,z,dir)=>add(label,dir,[[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]]);
  const shoulder=[[0,0],[.26005,1.51223],[.94629,2.88462],[2,4]];
  // A continuous edge sweep uses the same radius stations on four sides.
  // Partial right-side support was split at the recorded end plane.
  for(const z0 of [0,21]){
    for(const sign of [-1,1]){
      for(const [i,[a,z]] of shoulder.slice(0,-1).entries()){
        const [b,w]=shoulder[i+1];
        const ya=5+sign*(7+a),yb=5+sign*(7+b);
        add('鞋部横向圆肩',sign,[[19-a,ya,z0+z],[19-b,yb,z0+w],[31+b,yb,z0+w],[31+a,ya,z0+z]]);
        const xa=25+sign*(6+a),xb=25+sign*(6+b);
        add('鞋部轴向圆肩',-sign,[[xa,-2-a,z0+z],[xb,-2-b,z0+w],[xb,12+b,z0+w],[xa,12+a,z0+z]]);
        add('鞋部轴向内侧圆肩',-sign,[[xa,-2-a,z0+z],[xb,-2-b,z0+w],[xb,12,z0+w],[xa,12,z0+z]]);
        if(a>0)add('鞋部轴向外缘圆肩',-sign,[[xa,12,z0+z],[xb,12,z0+w],[xb,12+b,z0+w],[xa,12+a,z0+z]]);
        else add('鞋部轴向外缘圆肩',-sign,[[xa,12,z0+z],[xb,12,z0+w],[xb,12+b,z0+w],[xa,12,z0+z]]);
      }
    }
  }

  for(const item of crossingStock().filter(r=>[
    'crossing foot floor','crossing foot crown','underlaid cross-body walls','cross-body inner throat walls',
    'steps of cross-body shoe','shoe upper return','shoe narrow shoulder','shoe narrow shoulder cap',
    'shoe toe lip','shoe notch edge','cross shoe tall face','cross shoe middle face',
  ].includes(r.label))){
    stock.push({label:'上层鞋部共用截面',points:item.points.map(([x,y,z])=>[x,y,z+21*unit])});
  }
  add('左斜臂向中脊收顶',1,[[0,5,19.143],[4.2572,0,21],[4.2572,10,21],[0,5,19.143]]);
  for(const sign of [-1,1]){
    const y=5+sign*5;
    add('左斜臂向中脊收底',-sign,[[10.2572,5,6],[15.2572,y,6],[9.4572,y,8],[4.4572,5,8]]);
  }
  top('上层鞋部南北托底',20,30,-4,14,27,1);
  return stock;
}

export async function crossingInput(){
  const {poses}=await priorInput();
  return {stock:roundoverStock(),poses};
}

function pack(rows,indices,stock,proto){
  const charts=indices.map(i=>stock[i].points),quads=charts.length,points=charts.flat();
  const bounds={min:[0,1,2].map(i=>Math.min(...points.map(p=>p[i]))),
    max:[0,1,2].map(i=>Math.max(...points.map(p=>p[i])))};
  const data=[[longBeamCarrierType,0,0,0],...charts.flatMap(([a,b,c,d])=>[
    [...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d],
  ])];
  const mother={bounds,rows:data,regions:null,position(){throw Error('Explicit crossing boundary domains');},
    domains:()=>charts.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)}))};
  const id='crossing-111-178-roundover/'+proto,key='source001/'+id,label='交叉臂鞋部圆肩与上层座';
  const parentSourceGroups=rows.map(row=>row.sourceGroup);
  const sourceGroups=parentSourceGroups.map(sourceGroup=>'source001/'+sourceGroup+'/'+id);
  const placements=rows.map(row=>row.transform);
  const carrierRows=new Float32Array(4096),selectors=new Float32Array(placements.length*2);
  carrierRows.set(data.flat());
  for(let i=0;i<placements.length;i++)selectors[2*i+1]=quads;
  return {
    key,kind:'cross111178Roundover',label,carrier:true,
    definitions:[{id,offset:0,rows:data,mother,quads,bounds,regions:null}],
    placements,parentSourceGroups,sourceGroups,carrierRows,selectors,
    instanceBounds:placements.map(()=>bounds),surfaceQuads:placements.map(()=>quads),
    instanceRecords:rows.map(({sourceGroup,sourcePrototype},i)=>({
      id:sourceGroups[i],sourceGroup,sourcePrototype,sourceComplete:false,physicalConnections:null,materialVolume:null,
    })),
    uiEntries:[{first:0,key:id,label,instances:placements.length}],
    usedDefinitionRows:data.length,definitionVariableBytes:data.length*16,vertexCapacity:6*quads,
  };
}

export async function cross111178RoundoverBatches(){
  const [{stock,poses},r]=await Promise.all([crossingInput(),fetch(new URL('./SUPPORT.json',import.meta.url))]);
  if(!r.ok)throw Error('Crossing seat support unavailable');
  const {schema,families}=await r.json();
  if(schema!=='kaopu.001-shared-cross-roundover/1')throw Error('Unexpected crossing seat proof');
  return families.flatMap(({prototype,accepted})=>accepted.length?
    [pack(poses.filter(p=>!prototype||p.sourcePrototype===prototype),accepted,stock,prototype)]:[]);
}


