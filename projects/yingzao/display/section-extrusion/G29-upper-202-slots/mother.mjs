import {intermediateCarrierType} from '../G01-middle/mother.mjs';
import {bandWingBatch} from '../G12-bands/mother.mjs';

const unit=.3937008, pitch=.30194795;
const west=-50.99157533, shoulder=60.986756, crown=88.886756, top=81.986756;
const stem=x=>33.08020219+x*pitch;
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);

export function slotStock(){
  const stock=[];
  const add=(label,axis,direction,q)=>{
    stock.push({label,axis,direction,points:(direction>0?q:[q[1],q[0],q[3],q[2]])
      .map(p=>p.map(v=>v*unit))});
  };
  const wall=(x,dir,a,b,z0,z1,label='slot end')=>{
    add(label,0,dir,[[x,a,z0],[x,b,z0],[x,b,z1],[x,a,z1]]);
  };
  const solid=(x,dir,r,z0,z1,label)=>wall(x,dir,-r,r,z0,z1,label);
  const cheeks=(x,dir,inner,outer,z0,z1,label='slot cheeks')=>{
    wall(x,dir,-outer,-inner,z0,z1,label);
    wall(x,dir,inner,outer,z0,z1,label);
  };
  const seat=(x,dir,z)=>{
    solid(x,dir,9,z,z+4,'seat broad stem');
    solid(x,dir,5,z+4,z+5,'seat narrow shoulder');
    cheeks(x,dir,4,5,z+5,z+15);
  };
  const cap=(z,dir,a,b,y0,y1,label='slot roof and floor')=>{
    add(label,2,dir,[[a,y0,z],[b,y0,z],[b,y1,z],[a,y1,z]]);
  };
  const pad=(z,dir,a,b,r=4,label)=>cap(z,dir,a,b,-r,r,label);
  const flank=(y,a,b,zA,zB,roofA,roofB,label)=>{
    add(label,1,Math.sign(y),[[a,y,zA],[a,y,roofA],[b,y,roofB],[b,y,zB]]);
  };

  for(const [x,dir] of [[1,1],[11,-1],[27,1],[37,-1],[57,1],[67,-1],[85,1],[95,-1],[121,-1]]){
    seat(x,dir,27);
  }
  seat(-25,1,46);
  solid(-15,-1,9,46,50,'seat broad stem');
  solid(-15,-1,5,50.4874,51,'seat narrow shoulder');
  cheeks(-15,-1,4,5,50.4874,61);
  for(const [x,dir] of [[137,1],[147,-1]])seat(x,dir,48);
  for(const [x,dir] of [[west,1],[west+10,-1]])seat(x,dir,shoulder);
  for(const [x,dir] of [[57,1],[67,-1],[85,1],[95,-1],[121,-1]]){
    solid(x,dir,5,48,53,'through seat shoulder');
    wall(x,dir,-5,-4,x===67?53.3107:53,63,'through seat cheeks');
    wall(x,dir,x===85||x===95?3:4,5,x===67?53.3107:53,63,'through seat cheeks');
  }
  for(const [x,dir] of [[-25,1],[-15,-1]]){
    cheeks(x,dir,4,5,67,77);
    solid(x,dir,5,77,top,'upper bridge');
    solid(x,-dir,4,77,82,'upper inner bridge');
    solid(x,dir,4,88,92.9774,'crown bridge');
    cheeks(x,dir,4,5,crown,102.9774);
  }
  for(const [x,dir] of [[1,1],[11,-1]]){
    cheeks(x,dir,4,5,69,80.7469);
    solid(x,dir,5,80.7469,top,'entry bridge');
    solid(x,dir,4,top,84,'entry crown lip');
  }
  cheeks(1,1,4,5,48,49.051);
  cheeks(11,-1,4,5,48,52.0705);
  solid(1,1,5,55.3186,63,'entry shoulder wall');
  solid(1,-1,4,55.3186,63,'entry inner wall');
  solid(11,-1,4,58,63,'entry shoulder wall');
  cheeks(11,-1,4,5,58.3381,63);
  solid(11,1,4,58,63,'entry inner wall');
  cheeks(27,1,4,5,48,56.9016);
  solid(27,1,4,58,63.1692,'midlevel shoulder wall');
  cheeks(37,-1,4,5,48,59.9211);
  solid(37,-1,4,58,66.1887,'midlevel shoulder wall');
  solid(121,-1,4,69,74,'east lower shoulder wall');
  cheeks(121,-1,4,5,stem(121),84);
  cheeks(137,1,4,5,stem(137),84);
  cheeks(138,1,1.6,4,69,84,'east taper shoulder');
  solid(142,1,2,69,84,'east stepped receiver');
  solid(142,1,5,84,91.6257,'east stepped receiver');
  solid(142,1,4,91.6257,97.8932,'east stepped receiver');
  cheeks(west+9,-1,1.5,4,top,crown,'west tongue');
  cheeks(west+9,-1,1.5,5,crown,crown+15,'west tongue');
  solid(west+5,-1,2,top,crown+15,'west tongue return');

  for(const [a,b,z] of [[-2,14,27],[108,124,27],[134,150,48],[west-3,west+13,shoulder]]){
    for(const [x,dir] of [[a,-1],[b,1]]){
      if(x===west+13){
        cheeks(x,dir,3,9,z-2,z,'foot end');
        solid(x,dir,3,z-1.77265,z,'foot trimmed end');
      }else solid(x,dir,9,z-2,z,'foot end');
      cheeks(x,dir,5,9,z,z+4,'foot notched end');
    }
    for(const x of [a+1.5,b-1.5])for(const dir of [-1,1])solid(x,dir,5,z,z+2,'foot internal socket');
  }
  solid(-28,-1,9,44,48,'head return');
  cheeks(-28,-1,5,9,48,50,'head return');
  cheeks(52,1,4,5,crown,crown+10,'roof slot side');
  solid(52,1,5,crown+10,crown+15,'roof slot crown');
  solid(72,-1,5,crown+10,crown+15,'roof slot crown');
  cheeks(72,-1,4,5,92.4258,crown+10,'roof slot side');

  for(const [z,dir,a,b] of [
    [84,-1,1,11],[80.7469,1,1,11],[92.9774,-1,-25,-15],[88,1,-25,-15],
    [82,-1,-25,-15],[77,-1,-25,-15],[77,1,-25,-15],[51,-1,-25,-15],
    [51,1,-25,-15],[74,-1,111,121],[shoulder+5,-1,west,west+10],
    [shoulder+5,1,west,west+10],[62.9774,-1,27,37],[58,1,27,37],
    [58,-1,9.8804,11],[58,1,9.8804,11],
  ])pad(z,dir,a,b);
  for(const [a,b,z] of [[-26,-14,40],[west-1,west+11,shoulder-6]]){
    for(const [c,d] of [[-7,-3],[3,7]])cap(z,-1,a,b,c,d,'inner plate seat');
    for(const [c,d] of [[-5,-3],[3,5]])cap(z,1,a,b,c,d,'inner plate seat');
  }
  pad(50,1,-15,-12,5,'entry foot top');
  for(const [a,b,z] of [[134,150,48],[west-3,west+13,shoulder]]){
    for(const [c,d] of [[a+1.5,a+3],[b-3,b-1.5]]){
      for(const dir of [-1,1])pad(z+2,dir,c,d,5,'stepped foot socket');
    }
    for(const [c,d] of [[a,a+3],[b-3,b]]){
      for(const [p,q] of [[-9,-5],[5,9]])cap(z+4,1,c,d,p,q,'stepped foot cheek crown');
    }
    for(const side of [-1,1])for(const [c,d,h] of [[a,a+3,4],[a+3,b-3,0],[b-3,b,4]]){
      flank(9*side,c,d,z-2,z-2,z+h,z+h,'stepped foot exterior');
    }
  }
  for(const side of [-1,1]){
    flank(side*4,52,60.2794,crown,crown,crown+10,crown+10,'crown groove cheek');
    flank(side*4,121,137,69,69,stem(121),stem(137),'diagonal lower shoulder');
  }
  return stock;
}

export function readUpper202Slots(prior,indices){
  const stock=slotStock();
  const parts=[indices.filter(i=>stock[i].axis===0),indices.filter(i=>stock[i].axis!==0)];
  return parts.map((indices,index)=>{
    const charts=indices.map(i=>stock[i].points),points=charts.flat();
    const bounds={min:[0,1,2].map(i=>Math.min(...points.map(p=>p[i]))),
      max:[0,1,2].map(i=>Math.max(...points.map(p=>p[i])))};
    const rows=[[intermediateCarrierType,0,0,0],...charts.flatMap(([a,b,c,d])=>[
      [...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d],
    ])];
    const mother={bounds,rows,regions:null,position(){throw new Error('Partial upper slot and foot boundaries');},
      domains:()=>charts.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)}))};
    const quads=charts.length,id='upper-202-slot-'+(index+1);
    const b={key:'source001/'+id,kind:index===0?'upper202SlotEndWalls':'upper202SlotLedges',
      label:index===0?'上段共用穿槽与足部端壁':'上段穿槽内檐与足部台阶',
      carrier:true,definitions:[{id,offset:0,rows,mother,quads,bounds,regions:null}],placements:[],sourceGroups:[],
      parentSourceGroups:[],instanceBounds:[],surfaceQuads:[],uiEntries:[],instanceRecords:[]};
    for(const [i,{sourceGroup,sourcePrototype}] of prior.instanceRecords.entries()){
      if(sourcePrototype!==202)continue;
      const physicalId='source001/'+sourceGroup+'/'+id;
      b.placements.push(prior.placements[i]);
      b.sourceGroups.push(physicalId);
      b.parentSourceGroups.push(sourceGroup);
      b.instanceBounds.push(bounds);
      b.surfaceQuads.push(quads);
      b.instanceRecords.push({id:physicalId,sourceGroup,sourcePrototype,sourceComplete:false,physicalConnections:null,materialVolume:null});
    }
    b.uiEntries.push({first:0,key:id,label:b.label,instances:b.placements.length});
    b.selectors=new Float32Array(b.placements.length*2);
    for(let i=0;i<b.placements.length;i++)b.selectors[2*i+1]=quads;
    b.carrierRows=new Float32Array(4096);
    b.carrierRows.set(rows.flat());
    b.usedDefinitionRows=rows.length;
    b.definitionVariableBytes=rows.length*16;
    b.vertexCapacity=6*quads;
    return b;
  });
}

export async function upper202SlotBatches(prior=null){
  const response=await fetch(new URL('./SLOT_SUPPORT.json',import.meta.url));
  if(!response.ok)throw new Error('Upper 202 slot source verification unavailable');
  const {schema,chartIndices}=await response.json();
  if(schema!=='kaopu.001-upper-202-slot-support/1')throw new Error('Unexpected upper slot verification');
  return readUpper202Slots(prior??await bandWingBatch(),chartIndices);
}





