import {intermediateCarrierType} from '../G01-middle/mother.mjs';
import {bandWingBatch} from '../G12-bands/mother.mjs';

const unit=.3937008, shoulder=60.986756, west=-50.99157533, crown=88.886756;
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);

export function slopeStock(){
  const stock=[];
  const add=(label,axis,direction,q)=>{
    stock.push({label,axis,direction,points:(direction>0?q:[q[1],q[0],q[3],q[2]])
      .map(p=>p.map(v=>v*unit))});
  };
  const crossSection=(label,a,b,widthA,widthB,loA,hiA,loB,hiB)=>{
    for(const sign of [-1,1])add(label,1,sign,[
      [a,sign*widthA,loA],[a,sign*widthA,hiA],[b,sign*widthB,hiB],[b,sign*widthB,loB],
    ]);
  };
  const lip=(label,dir,a,b,zA,zB,r=5)=>{
    add(label,2,dir,[[a,-r,zA],[b,-r,zB],[b,r,zB],[a,r,zA]]);
  };

  crossSection('west tapered roof tongue',west+5,west+9,2,1.5,crown,crown+15,crown,crown+15);
  crossSection('west tapered roof tongue',west+5,west+9,2,1.5,81.986756,crown,81.986756,crown);
  crossSection('east tapered receiver',138,142,1.6,2,69,84,69,84);
  lip('shallow stepped crown',1,111,118.96024,69.02264,69);
  lip('lower sloped contact',-1,132,138.4,27,27.9);
  for(const [a,b,start,end] of [[-26,-12,40,45.1262],[west-1,west+13,shoulder-6,shoulder-1.77265]]){
    for(const dir of [-1,1])lip('rising internal tongue',dir,a,b,start,end,3);
  }
  // Both ends taper by the same axial offset and sectional widths.
  // This is the bevel joining the narrow flat rim and the outer crest.
  for(const [origin,sign,z] of [[147,1,48],[west,-1,shoulder]]){
    for(const side of [-1,1]){
      const p=(a,r,h)=>[origin+a*sign,r*side,z+h];
      add('outer tapered end bevel',1,sign*side,[
        p(10.54275,5,2),p(15.74275,5,15),p(20,0,13.143056),p(15.54275,0,2),
      ]);
    }
  }
  const asymmetricExtension=34.9859-31;
  const rise=[0,.9,2.7,5.4,9];
  const bevelWidths=[0,6.4,11.2,14.4,16];
  for(const [i,d] of bevelWidths.slice(0,-1).entries()){
    const next=bevelWidths[i+1];
    add('asymmetric cross wing soffit',2,-1,[
      [111,-(15+asymmetricExtension+d),27+rise[i]],
      [121,-(15+asymmetricExtension+d),27+rise[i]],
      [121,-(15+asymmetricExtension+next),27+rise[i+1]],
      [111,-(15+asymmetricExtension+next),27+rise[i+1]],
    ]);
  }
  return stock;
}

export function readUpper202Slopes(prior,indices){
  const stock=slopeStock();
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
    const quads=charts.length,id='upper-202-slope-'+(index+1);
    const b={key:'source001/'+id,kind:'upper202SlopeSides',
      label:'上段贯通斜舌与端部斜切',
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

export async function upper202SlopeBatches(prior=null){
  const response=await fetch(new URL('./SLOPE_SUPPORT.json',import.meta.url));
  if(!response.ok)throw new Error('Upper 202 slot source verification unavailable');
  const {schema,chartIndices}=await response.json();
  if(schema!=='kaopu.001-upper-202-slope-support/1')throw new Error('Unexpected upper slot verification');
  return readUpper202Slopes(prior??await bandWingBatch(),chartIndices);
}







