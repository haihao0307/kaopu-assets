import {intermediateCarrierType} from '../G01-middle/mother.mjs';
import {bandWingBatch} from '../G12-bands/mother.mjs';

const unit=.3937008, west=-50.99157533, shoulder=60.986756, crown=88.886756;
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);

export function lipStock(){
  const stock=[];
  const add=(label,axis,direction,q)=>{
    stock.push({label,axis,direction,points:(direction>0?q:[q[1],q[0],q[3],q[2]])
      .map(p=>p.map(v=>v*unit))});
  };
  const lip=(label,dir,a,b,zA,zB,yA0,yA1,yB0,yB1)=>{
    add(label,2,dir,[[a,yA0,zA],[b,yB0,zB],[b,yB1,zB],[a,yA1,zA]]);
  };
  const flank=(label,y,a,b,loA,hiA,loB,hiB,normal=Math.sign(y))=>{
    add(label,1,normal,[[a,y,loA],[a,y,hiA],[b,y,hiB],[b,y,loB]]);
  };
  const wall=(label,x,dir,a,b,z,w)=>{
    add(label,0,dir,[[x,a,z],[x,b,z],[x,b,w],[x,a,w]]);
  };
  // The long side has a raised crest beyond the otherwise common
  // eighteen-unit outer collar. Preserve the original throat clearance.
  for(const [a,b,t,u] of [[111,116,0,1],[116,121,1,0]]){
    const y=(h,r)=>-r+.19076*h;
    lip('asymmetric extended crest',1,a,b,39+1.448889*t,39+1.448889*u,
      y(t,21.9859),y(t,18),y(u,21.9859),y(u,18));
  }
  const rise=[
    [-10.59784,29.88019],[-10.37708,29.21054],[-8.65873,28.20781],[-6.7073,28.595],
    [-5.31735,27.60878],[-3.7032,27.0618],[-2,27],
  ];
  const pitch=x=>33.08020219+.30194795*x;
  for(const y of [-5,5]){
    for(const [i,[a,h]] of rise.slice(0,-1).entries()){
      const [b,j]=rise[i+1];
      flank('lower lip rises with the side section',y,a,b,h,pitch(a),j,pitch(b));
    }
    for(const [a,z] of [[west-3,shoulder],[west-1.5,shoulder+2],[west+10,shoulder+2],[west+11.5,shoulder]]){
      flank('reverse step lip',y,a,a+1.5,z,z+2,z,z+2,-Math.sign(y));
    }
    flank('reverse shoulder incline',y,-28,-25,48,48,47.46795,48,-Math.sign(y));
    flank('rounded toe to base',y,-2,-1.5,39.401924,42,39.401924,42);
    flank('rounded toe to base',y,-1.5,-.401924,39.401924,42,40.5,42);
    flank('rounded toe to base',y,-.401924,0,40.5,42,42,42);
  }
  flank('upper crescent rim gap',4,58.60844,60.27938,crown,crown+10,crown,crown+10);
  for(const y of [-4,4]){
    flank('upper narrow inlet',y,37.0368,37.4278,81.986756,crown,81.986756,crown);
    flank('east sharp seat transition',y,124,125,46,48,48,48);
  }
  wall('upper shoulder thin collar',-15,-1,4,5,51,61);
  for(const [a,b] of [[-5,-4],[4,5]])wall('east lower bearing collar',124,1,a,b,46,48);
  wall('narrow inlet threshold',27,-1,-4,4,62.9774,63.16924);
  add('lower heel change of pitch',0,-1,[
    [-10.37708,-5,29.21054],[-10.37708,5,29.21054],
    [-10.59784,5,29.88019],[-10.59784,-5,29.88019],
  ]);
  for(const [a,b] of [[-4,-3],[3,4]]){
    add('lower tongue side return',0,-1,[
      [-11.99853,a,45.12616],[-11.99853,b,45.12616],
      [-11.99031,b,51.39616],[-11.99031,a,51.39616],
    ]);
  }
  return stock;
}

export function readUpper202Lips(prior,indices){
  const stock=lipStock();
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
    const quads=charts.length,id='upper-202-slot-lip-'+(index+1);
    const b={key:'source001/'+id,kind:'upper202Lips',
      label:'上段不对称翼缘与槽缘',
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

export async function upper202LipBatches(prior=null){
  const response=await fetch(new URL('./LIP_SUPPORT.json',import.meta.url));
  if(!response.ok)throw new Error('Upper 202 slot source verification unavailable');
  const {schema,chartIndices}=await response.json();
  if(schema!=='kaopu.001-upper-202-slot-lip-support/1')throw new Error('Unexpected upper slot verification');
  return readUpper202Lips(prior??await bandWingBatch(),chartIndices);
}















