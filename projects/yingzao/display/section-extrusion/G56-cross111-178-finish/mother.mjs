import {longBeamCarrierType} from '../F01-long/mother.mjs';
import {crossingStock as firstStock,crossingInput as priorInput} from '../G54-cross111-178-closure/mother.mjs';
import {roundoverStock} from '../G55-cross111-178-roundovers/mother.mjs';
const unit=.3937008;
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);

export function closureStock(){
  const stock=[];
  const add=(label,dir,q)=>stock.push({label,points:(dir>0?q:[q[1],q[0],q[3],q[2]]).map(p=>p.map(x=>x*unit))});
  const end=(label,x,a,b,z,w,dir)=>add(label,dir,[[x,a,z],[x,b,z],[x,b,w],[x,a,w]]);
  // The axial shoe's raised plate bridges the narrower lower passage
  // across y=1..9. The return extends to the same two stopped sides.
  for(const [x,dir] of [[20,1],[30,-1]])end('上层通槽两端内墙',x,1,9,27,29,dir);
  end('上层鞋部台阶立面',20,0,10,29,31,1);
  end('上层鞋部台阶立面',17,0,10,27,31,-1);
  add('上层鞋部台阶连续顶面',1,[[17,0,31],[20,0,31],[20,10,31],[17,10,31]]);
  return stock;
}

export async function crossingInput(){
  const {poses}=await priorInput();
  return {stock:closureStock(),poses};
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
  const id='crossing-111-178-upper-return/'+proto,key='source001/'+id,label='交叉臂上层鞋座台阶';
  const parentSourceGroups=rows.map(row=>row.sourceGroup);
  const sourceGroups=parentSourceGroups.map(sourceGroup=>'source001/'+sourceGroup+'/'+id);
  const placements=rows.map(row=>row.transform);
  const carrierRows=new Float32Array(4096),selectors=new Float32Array(placements.length*2);
  carrierRows.set(data.flat());
  for(let i=0;i<placements.length;i++)selectors[2*i+1]=quads;
  return {
    key,kind:'cross111178UpperReturn',label,carrier:true,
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

export async function cross111178UpperReturnBatches(){
  const [{stock,poses},r]=await Promise.all([crossingInput(),fetch(new URL('./SUPPORT.json',import.meta.url))]);
  if(!r.ok)throw Error('Crossing seat support unavailable');
  const {schema,families}=await r.json();
  if(schema!=='kaopu.001-shared-cross-upper-return/1')throw Error('Unexpected crossing seat proof');
  return families.flatMap(({prototype,accepted})=>accepted.length?
    [pack(poses.filter(p=>!prototype||p.sourcePrototype===prototype),accepted,stock,prototype)]:[]);
}




export async function cross111178PackedBatches(){
  const {poses}=await priorInput();
  const stages=[
    ['../G54-cross111-178-closure/SUPPORT.json','kaopu.001-shared-cross-seat-finish/1',firstStock()],
    ['../G55-cross111-178-roundovers/SUPPORT.json','kaopu.001-shared-cross-roundover/1',roundoverStock()],
    ['./SUPPORT.json','kaopu.001-shared-cross-upper-return/1',closureStock()],
  ];
  const separated=await Promise.all(stages.map(async ([path,key,stock])=>{
    const response=await fetch(new URL(path,import.meta.url));
    if(!response.ok)throw Error('Missing 111/178 proof '+key);
    const {schema,families}=await response.json();
    if(schema!==key)throw Error('Wrong 111/178 proof '+key);
    return families.map(row=>({prototype:row.prototype,stock:row.accepted.map(i=>stock[i])}));
  }));
  return [0,111,178].flatMap(proto=>{
    const stock=separated.flat().filter(r=>r.prototype===proto).flatMap(r=>r.stock);
    if(!stock.length)return [];
    const batch=pack(poses.filter(p=>!proto||p.sourcePrototype===proto),stock.map((_,i)=>i),stock,'packed/'+proto);
    return [batch];
  });
}
