import {intermediateCarrierType} from '../G01-middle/mother.mjs';
import {bandWingBatch} from '../G12-bands/mother.mjs';

const unit=.3937008, shoulder=60.986756, west=-50.99157533;
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);

export function collarStock(){
  const stock=[];
  const add=(label,axis,direction,q)=>{
    stock.push({label,axis,direction,points:(direction>0?q:[q[1],q[0],q[3],q[2]])
      .map(p=>p.map(v=>v*unit))});
  };
  const lip=(label,dir,a,b,zA,zB,yA0,yA1,yB0,yB1)=>{
    add(label,2,dir,[[a,yA0,zA],[b,yB0,zB],[b,yB1,zB],[a,yA1,zA]]);
  };
  const flank=(label,y,a,b,loA,hiA,loB,hiB)=>{
    add(label,1,Math.sign(y),[[a,y,loA],[a,y,hiA],[b,y,hiB],[b,y,loB]]);
  };
  const curve=[[0,0],[.26005,1.51223],[.94629,2.88462],[2,4]];
  for(const [cx,z] of [[142,42],[west+5,shoulder-6]]){
    for(const hand of [-1,1])for(const [i,[a,za]] of curve.slice(0,-1).entries()){
      const [b,zb]=curve[i+1], ya=hand*(7+a), yb=hand*(7+b);
      add('shared transverse collar roll',2,hand,[
        [cx-6-a,ya,z+za],[cx-6-b,yb,z+zb],[cx+6+b,yb,z+zb],[cx+6+a,ya,z+za],
      ]);
    }
  }
  for(const [cx,z] of [[-13,40],[west+12,shoulder-6]]){
    for(const [i,[a,za]] of curve.slice(0,-1).entries()){
      const [b,zb]=curve[i+1];
      lip('center opening radius hem',-1,cx-1+a,cx-1+b,z+za,z+zb,-7-a,-3,-7-b,-3);
      lip('center opening radius hem',-1,cx-1+a,cx-1+b,z+za,z+zb,3,7+a,3,7+b);
    }
  }
  const tiltedEnd=(x,z)=>{
    add('inclined tongue end around mortise',0,-1,[
      [x+.00149,-3,z],[x+.00149,3,z],[x+.00969,4,z+6.27],[x+.00969,-4,z+6.27],
    ]);
  };
  tiltedEnd(-12,45.12616);
  tiltedEnd(west+13,59.2141);
  for(const [a,b,za,zb] of [[143.2,146.4,29.7,32.4],[146.4,148,32.4,36]]){
    lip('east tapered foot run',-1,a,b,za,zb,-5,5,-5,5);
  }
  for(const [datum,sign,z] of [[147,1,48],[west,-1,shoulder]]){
    for(const side of [-1,1]){
      const p=(a,r,h)=>[datum+a*sign,r*side,z+h];
      add('outer bevel lower ramp',2,sign*side,[
        p(4.74275,5,0),p(10.54275,5,2),p(15.54275,0,2),p(9.74275,0,0),
      ]);
    }
  }
  lip('lower closed taper stop',1,-28,-25,48,47.46795,-5,5,-5,5);
  for(const [a,b] of [[-5,-4],[4,5]])lip('upper slot shoulder bed',1,-25,-15,67,67,a,b,a,b);
  for(const y of [-5,5]){
    flank('long sloping lower wall between shoulders',y,37,57,48,48.00001,48,50.29127);
    flank('long sloping lower wall between shoulders',y,37,57,44.252276,48,47.99999,48);
    flank('long sloping lower wall between shoulders',y,37,57,44.252276,48,48,50.29127);
  }
  return stock;
}

export function readUpper202Collars(prior,indices){
  const stock=collarStock();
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
    const quads=charts.length,id='upper-202-collar-'+(index+1);
    const b={key:'source001/'+id,kind:'upper202CollarSides',
      label:'上段共用横向圆肩与窄舌',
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

export async function upper202CollarBatches(prior=null){
  const response=await fetch(new URL('./COLLAR_SUPPORT.json',import.meta.url));
  if(!response.ok)throw new Error('Upper 202 slot source verification unavailable');
  const {schema,chartIndices}=await response.json();
  if(schema!=='kaopu.001-upper-202-collar-support/1')throw new Error('Unexpected upper slot verification');
  return readUpper202Collars(prior??await bandWingBatch(),chartIndices);
}










