import {intermediateCarrierType} from '../G01-middle/mother.mjs';
import {bandWingBatch} from '../G12-bands/mother.mjs';

const unit=.3937008, shoulder=60.986756, west=-50.99157533, crown=88.886756;
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);

export function shoulderStock(){
  const stock=[];
  const add=(label,axis,direction,q)=>{
    stock.push({label,axis,direction,points:(direction>0?q:[q[1],q[0],q[3],q[2]])
      .map(p=>p.map(v=>v*unit))});
  };
  const flank=(label,y,a,b,loA,hiA,loB,hiB)=>{
    add(label,1,Math.sign(y),[[a,y,loA],[a,y,hiA],[b,y,hiB],[b,y,loB]]);
  };
  const wall=(label,x,dir,r,lo,hi)=>{
    add(label,0,dir,[[x,-r,lo],[x,r,lo],[x,r,hi],[x,-r,hi]]);
  };
  const lip=(label,dir,a,b,zA,zB,yA0,yA1,yB0,yB1)=>{
    add(label,2,dir,[[a,yA0,zA],[b,yB0,zB],[b,yB1,zB],[a,yA1,zA]]);
  };

  for(const y of [-5,5]){
    const edge=west+13,stop=-32.1206;
    flank('west raised bearing flank',y,edge,stop,shoulder,shoulder+21,shoulder,shoulder+21);
    flank('west sloped bearing sole cheek',y,edge,stop,59.2141,shoulder,shoulder-.00001,shoulder);
    flank('short lower slot cheek',y,37,49.4118,44.252276,48,47.99999,48);
    flank('short upper slot cheek',y,49.4118,57,48,48.00001,48,50.291235);
  }
  wall('upper center slot end',37,1,4,62.9774,66.1887);
  wall('high center slot end',37,-1,4,62.9774,66.1887);
  wall('east raised bearing end',134,1,5,67,69);
  wall('east raised bearing end',134,1,4,46,48);
  wall('west raised bearing end',west+13,-1,5,79.986756,81.986756);
  lip('west narrowing cap',1,west+5,west+9,crown+15,crown+15,-2,2,-1.5,1.5);
  lip('west narrowing cap',1,west+9,-25,crown+15,crown+15,-1.5,1.5,-4,4);
  lip('lateral lower tapered landing',-1,138.4,143.2,27.9,29.7,-5,5,-5,5);

  // The four sides of each bearing use the same axial shoulder run.
  // Separate half widths describe the asymmetric neighboring cut.
  const curve=[[0,0],[.26005,1.51223],[.94629,2.88462],[2,4]];
  const corners=(point,direction,label,low,high)=>{
    for(const [i,[a,z]] of curve.slice(0,-1).entries()){
      const [b,w]=curve[i+1];
      add(label,2,direction,[point(a,low(a),z),point(b,low(b),w),point(b,high(b),w),point(a,high(a),z)]);
    }
  };
  for(const [cx,z] of [[142,42],[west+5,shoulder-6]]){
    for(const hand of [-1,1]){
      corners((a,y,h)=>[cx+hand*(6+a),y,z+h],-hand,'axial radius bearing sole',a=>-7-a,a=>7+a);
      corners((a,y,h)=>[cx+hand*(6+a),y,z+h],-hand,'trimmed axial radius bearing sole',a=>-7-a,()=>7);
      corners((a,y,h)=>[cx+hand*(6+a),y,z+h],-hand,'trimmed axial radius bearing sole',()=>-7,a=>7+a);
      corners((a,x,h)=>[cx+x,hand*(6+a),z+h],hand,'transverse radius bearing sole',a=>-7-a,a=>7+a);
      corners((a,x,h)=>[cx+x,hand*(6+a),z+h],hand,'trimmed transverse radius bearing sole',a=>-7-a,()=>7);
      corners((a,x,h)=>[cx+x,hand*(6+a),z+h],hand,'trimmed transverse radius bearing sole',()=>-7,a=>7+a);
    }
  }
  return stock;
}

export function readUpper202Shoulders(prior,indices){
  const stock=shoulderStock();
  const parts=[indices];
  return parts.map((indices,index)=>{
    const charts=indices.map(i=>stock[i].points),points=charts.flat();
    const bounds={min:[0,1,2].map(i=>Math.min(...points.map(p=>p[i]))),
      max:[0,1,2].map(i=>Math.max(...points.map(p=>p[i])))};
    const rows=[[intermediateCarrierType,0,0,0],...charts.flatMap(([a,b,c,d])=>[
      [...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d],
    ])];
    const mother={bounds,rows,regions:null,position(){throw new Error('Partial upper slot and foot boundaries');},
      domains:()=>charts.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)}))};
    const quads=charts.length,id='upper-202-shoulder-'+(index+1);
    const b={key:'source001/'+id,kind:'upper202ShoulderSides',
      label:'上段承座圆肩与西端斜唇',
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

export async function upper202ShoulderBatches(prior=null){
  const response=await fetch(new URL('./SHOULDER_SUPPORT.json',import.meta.url));
  if(!response.ok)throw new Error('Upper 202 slot source verification unavailable');
  const {schema,chartIndices}=await response.json();
  if(schema!=='kaopu.001-upper-202-shoulder-support/1')throw new Error('Unexpected upper slot verification');
  return readUpper202Shoulders(prior??await bandWingBatch(),chartIndices);
}









