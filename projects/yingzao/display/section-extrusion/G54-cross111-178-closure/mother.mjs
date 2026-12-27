import {longBeamCarrierType} from '../F01-long/mother.mjs';
import {bedStock} from '../G23-upper-202-beds/mother.mjs';

const input=new URL('../G23-cross111-178/arms.native.json',import.meta.url);
const unit=.3937008;
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);

export function crossingStock(){
  const stock=[];
  const add=(label,dir,q)=>stock.push({label,points:(dir>0?q:[q[1],q[0],q[3],q[2]]).map(p=>p.map(x=>x*unit))});
  const top=(label,x0,x1,y0,y1,z,dir)=>add(label,dir,[
    [x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z],
  ]);
  const flank=(label,y,x0,x1,z0,z1,dir)=>add(label,dir,[
    [x0,y,z0],[x0,y,z1],[x1,y,z1],[x1,y,z0],
  ]);
  const end=(label,x,y0,y1,z0,z1,dir)=>add(label,dir,[
    [x,y0,z0],[x,y1,z0],[x,y1,z1],[x,y0,z1],
  ]);
  const x=20,y=5,z=6;
  const oldX=-50.99157533,oldZ=60.986756;
  const reuse=bedStock().filter(r=>r.label.startsWith('west wing')||
    ((r.label.startsWith('crosswing')||r.label.startsWith('west bed'))&&
     r.points.every(([p])=>p/unit>=oldX-.0001&&p/unit<=oldX+10+.0001)));
  for(const item of reuse){
    stock.push({label:'共用翼片：'+item.label,points:item.points.map(p=>p.map((v,i)=>v+[x-oldX,y,z-oldZ][i]*unit))});
  }

  top('crossing through bed',20,30,-11,21,6,-1);
  top('crossing foot floor',19,31,-2,12,0,-1);
  top('crossing foot crown',20,30,-4,14,6,1);
  top('crossing central hole floor',20,30,1,9,11,1);
  top('crossing central hole floor',20,30,1,9,11,-1);
  for(const [y,dir] of [[1,1],[9,-1]]){
    for(const v of [dir,-dir])flank('crossing central hole end',y,20,30,11,21,v);
    flank('crossing low seat side',y,20,30,8,11,-dir);
  }
  for(const [x,dir] of [[20,1],[30,-1]]){
    end('underlaid cross-body walls',x,-4,0,6,10,dir);
    end('underlaid cross-body walls',x,10,14,6,10,dir);
    end('cross-body inner throat walls',x,0,1,6,8,dir);
    end('cross-body inner throat walls',x,9,10,6,8,dir);
    end('cross-body inner throat walls',x,1,9,6,11,dir);
  }
  for(const [x,dir] of [[17,-1],[33,1]]){
    end('steps of cross-body shoe',x,-4,0,4,10,dir);
    end('steps of cross-body shoe',x,10,14,4,10,dir);
    end('steps of cross-body shoe',x,0,10,4,6,dir);
  }
  for(const [a,b,x,dir] of [[17,20,18.5,-1],[30,33,31.5,1]]){
    top('shoe upper return',a,b,-4,0,10,1);
    top('shoe upper return',a,b,10,14,10,1);
    end('shoe narrow shoulder',x,0,10,6,8,dir);
    const [c,d]=dir<0?[x,b]:[a,x];
    top('shoe narrow shoulder cap',c,d,0,10,8,1);
    const [e,f]=dir<0?[a,x]:[x,b];
    top('shoe toe lip',e,f,0,10,6,1);
    for(const [y,side] of [[0,1],[10,-1]]){
      flank('shoe notch edge',y,e,f,6,10,side);
      flank('shoe notch edge',y,c,d,8,10,side);
    }
  }
  for(const [y,dir] of [[-4,-1],[14,1]]){
    flank('cross shoe tall face',y,17,20,4,10,dir);
    flank('cross shoe tall face',y,30,33,4,10,dir);
    flank('cross shoe middle face',y,20,30,4,6,dir);
  }
  top('east cabinet roof lower bevel',10.2572,15.2572,0,10,6,-1);
  add('outer cabinet heel lower bevel',-1,[
    [10.2572,5,6],[15.2572,0,6],[15.2572,10,6],[10.2572,5,6],
  ]);
  for(const [y,dir] of [[0,-1],[10,1]]){
    const ring=dir<0?[[4.2572,y,21],[0,5,19.1431],[4.4572,5,8],[9.4572,y,8]]:
      [[0,5,19.1431],[4.2572,y,21],[9.4572,y,8],[4.4572,5,8]];
    add('tapered front lower arm return',1,ring);
  }
  return stock;
}

export async function crossingInput(){
  const r=await fetch(input);
  if(!r.ok)throw Error('Missing G23 crossing profiles');
  const doc=await r.json();
  if(doc.schema!=='kaopu.001-shared-111-178-cross-arm/1'||doc.instances.length!==8)throw Error('Unexpected G23 pose family');
  return {stock:crossingStock(),poses:doc.instances};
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
  const id='crossing-111-178-finish/'+proto,key='source001/'+id,label='交叉臂共享横翼与中心座';
  const parentSourceGroups=rows.map(row=>row.sourceGroup);
  const sourceGroups=parentSourceGroups.map(sourceGroup=>'source001/'+sourceGroup+'/'+id);
  const placements=rows.map(row=>row.transform);
  const carrierRows=new Float32Array(4096),selectors=new Float32Array(placements.length*2);
  carrierRows.set(data.flat());
  for(let i=0;i<placements.length;i++)selectors[2*i+1]=quads;
  return {
    key,kind:'cross111178Finish',label,carrier:true,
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

export async function cross111178FinishBatches(){
  const [{stock,poses},r]=await Promise.all([crossingInput(),fetch(new URL('./SUPPORT.json',import.meta.url))]);
  if(!r.ok)throw Error('Crossing seat support unavailable');
  const {schema,families}=await r.json();
  if(schema!=='kaopu.001-shared-cross-seat-finish/1')throw Error('Unexpected crossing seat proof');
  return families.flatMap(({prototype,accepted})=>accepted.length?
    [pack(poses.filter(p=>!prototype||p.sourcePrototype===prototype),accepted,stock,prototype)]:[]);
}
