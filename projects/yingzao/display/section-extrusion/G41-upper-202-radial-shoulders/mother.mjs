import {intermediateCarrierType} from '../G01-middle/mother.mjs';
import {bandWingBatch} from '../G12-bands/mother.mjs';

const unit=.3937008;
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);

export function radialStock(){
  const stock=[];
  const add=(label,axis,direction,q)=>{
    stock.push({label,axis,direction,points:(direction>0?q:[q[1],q[0],q[3],q[2]])
      .map(p=>p.map(v=>v*unit))});
  };
  // Radial sections use the same angular intervals and three transverse
  // offsets. Each collar retains measured center, radius and limits.
  const collars=[
    {center:[-52.56787678,48.37833619],radius:27.857633,offset:[0,.63451,.95570],angles:[-71.17345,-17.5029753],
      endA:[[-43.57813,22.01106],[-43.76227,22.62087],[-43.85548,22.92961]],
      endB:[[-26,40],[-26.78567,39.76277],[-27.1839,39.64245]]},
    {center:[-80.16376739,63.59580454],radius:29.45820158,offset:[0,.63131,.95095],angles:[-69.1578686,-16.9923900],
      endA:[[-69.68272,36.06524],[-69.86686,36.67505],[-69.96007,36.98379]],
      endB:[[-51.99157533,54.986756],[-52.76614,54.75286],[-53.15828,54.63449]]},
  ];
  const cross=[5,3.05065,1.02538];

  for(const {center,radius,offset,angles,endA,endB} of collars){
    const chart=(station,ring,sign)=>{
      const a=(angles[0]+(angles[1]-angles[0])*station/5)*Math.PI/180,
        r=radius-offset[ring];
      const [x,z]=station===0?endA[ring]:station===5?endB[ring]:[
        center[0]+r*Math.cos(a),center[1]+r*Math.sin(a),
      ];
      return [x,sign*cross[ring],z];
    };
    for(const sign of [-1,1])for(const i of [0,1]){
      for(let s=0;s<5;s++)add('radius shoulder across grain',2,-sign,[
        chart(s,i,sign),chart(s+1,i,sign),chart(s+1,i+1,sign),chart(s,i+1,sign),
      ]);
    }
    for(let s=0;s<5;s++)add('radius shoulder central crest',2,1,[
      chart(s,2,-1),chart(s+1,2,-1),chart(s+1,2,1),chart(s,2,1),
    ]);
  }
  return stock;
}

export function readUpper202RadialShoulders(prior,indices){
  const stock=radialStock();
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
    const quads=charts.length,id='upper-202-radial-shoulder-'+(index+1);
    const b={key:'source001/'+id,kind:'upper202RadialShoulders',
      label:'上段两档内收圆肩',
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

export async function upper202RadialShoulderBatches(prior=null){
  const response=await fetch(new URL('./RADIAL_SUPPORT.json',import.meta.url));
  if(!response.ok)throw new Error('Upper 202 slot source verification unavailable');
  const {schema,chartIndices}=await response.json();
  if(schema!=='kaopu.001-upper-202-radial-shoulder-support/1')throw new Error('Unexpected upper slot verification');
  return readUpper202RadialShoulders(prior??await bandWingBatch(),chartIndices);
}














