import {intermediateCarrierType} from '../G01-middle/mother.mjs';
import {bandWingBatch} from '../G12-bands/mother.mjs';

const unit=.3937008, pitch=.30194795, west=-50.99157533, shoulder=60.986756, crown=88.886756;
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);

export function fineReturnStock(){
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

  for(const [a,z,run] of [[-26,40,.78565],[west-1,shoulder-6,.77457]]){
    lip('inner crown narrow tapered passage',1,a-run,a,z-run*pitch,z,-3.05065,3.05065,-5,-3);
  }
  for(const side of [-1,1]){
    const y=side*5;
    flank('west lower radial toe skirt',y,-43.57813,-43,22.01106,22.01106,20.09645,22.27078);
    flank('west upper radial toe skirt',y,-69.6827,-69.10462,36.06524,36.06524,34.15063,36.34794);
    flank('small lip over eastern ramp',y,111,118.96024,69,69.02264,69,69);
    flank('round seat lowered return',y,122,122.401924,39.401924,42,39.401924,40.5);
    flank('round seat lowered return',y,122.401924,122.5,39.401924,40.5,39.401924,40.401924);
    // At the lower entry the tilted plane returns to the side of the
    // widened seat. Its width is two at the foot and one at the tongue.
    const p=(x,y,z)=>[x,side*y,z];
    add('lower tilted entry cheek',0,-side,[
      p(-12,3,44),p(-12,5,44),p(-11.99853,4,45.12616),p(-11.99853,3,45.12616),
    ]);
    add('outer tilted entry toe',0,-side,[
      p(-12,5,44),p(-12,5,45.12569),p(-11.99853,4,45.12616),p(-11.99853,4,45.12616),
    ]);
    add('opposing side of lower west tongue',0,-side,[
      [west+13,side*3,shoulder-2],[west+13,side*5,shoulder-2],
      [west+13,side*5,59.2141],[west+13,side*3,59.2141],
    ]);
  }
  const cutDepth=.108186;
  for(const [a,z,dir] of [[37.0368,81.986756,-1],[59.88844,crown,1]]){
    lip('Narrow cut wall at structural web',dir,a,a+cutDepth*pitch,z,z-cutDepth,-4,4,-4,4);
  }
  const endA=37, edge=37.06948, cap=37.42779;
  const low=x=>81.986756+(x-cap)*pitch;
  const lower=x=>-5+(x-endA)*1.625/(edge-endA);
  const upper=x=>5*(x-endA)/(cap-endA)-5;
  lip('sloping rim at structural web',-1,endA,edge,low(endA),low(edge),-5,-5,-5,lower(edge));
  lip('sloping rim at structural web',-1,edge,cap,low(edge),low(cap),-5,-4,-5,-4);
  lip('sloping rim at structural web',-1,edge,cap,low(edge),low(cap),-4,lower(edge),-4,5);
  lip('sloping rim at structural web',-1,edge,cap,low(edge),low(cap),-4,upper(edge),-4,upper(cap));
  for(const [x,dir] of [[111,-1],[121,1]]){
    const a=[x,-18,27],b=[x,-15,27],c=[x,-18,27.4219];
    add('short asymmetric underwing return',0,dir,[a,b,c,c]);
  }
  return stock;
}

export function readUpper202FineReturns(prior,indices){
  const stock=fineReturnStock();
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
    const quads=charts.length,id='upper-202-fine-return-'+(index+1);
    const b={key:'source001/'+id,kind:'upper202FineReturns',
      label:'上段窄口转折与圆端余边',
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

export async function upper202FineReturnBatches(prior=null){
  const response=await fetch(new URL('./FINE_RETURN_SUPPORT.json',import.meta.url));
  if(!response.ok)throw new Error('Upper 202 slot source verification unavailable');
  const {schema,chartIndices}=await response.json();
  if(schema!=='kaopu.001-upper-202-fine-return-support/1')throw new Error('Unexpected upper slot verification');
  return readUpper202FineReturns(prior??await bandWingBatch(),chartIndices);
}

















