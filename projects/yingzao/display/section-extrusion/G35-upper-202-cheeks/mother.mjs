import {intermediateCarrierType} from '../G01-middle/mother.mjs';
import {bandWingBatch} from '../G12-bands/mother.mjs';

const unit=.3937008, shoulder=60.986756, west=-50.99157533, crown=88.886756, pitch=.30194795;
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);

export function cheekStock(){
  const stock=[];
  const add=(label,axis,direction,q)=>{
    stock.push({label,axis,direction,points:(direction>0?q:[q[1],q[0],q[3],q[2]])
      .map(p=>p.map(v=>v*unit))});
  };
  const flank=(label,y,a,b,loA,hiA,loB,hiB,normal=Math.sign(y))=>{
    add(label,1,normal,[[a,y,loA],[a,y,hiA],[b,y,hiB],[b,y,loB]]);
  };
  const xFace=(label,x,dir,a,b,loA,hiA,loB,hiB)=>{
    add(label,0,dir,[[x,a,loA],[x,b,loB],[x,b,hiB],[x,a,hiA]]);
  };
  const lip=(label,dir,a,b,zA,zB,yA0,yA1,yB0,yB1)=>{
    add(label,2,dir,[[a,yA0,zA],[b,yB0,zB],[b,yB1,zB],[a,yA1,zA]]);
  };
  const stations=(label,ys,trace,directions=[1])=>{
    for(const y of ys)for(const direction of directions){
      for(const [i,[a,lo,hi]] of trace.slice(0,-1).entries()){
        const [b,endLo,endHi]=trace[i+1];
        if(b>a)flank(label,y,a,b,lo,hi,endLo,endHi,Math.sign(y)*direction);
      }
    }
  };
  const capBase=-32.1206, capLevel=shoulder+21, step=shoulder+15;
  const capUnderside=x=>59.2141+(x-(west+13))*pitch;
  const roundStep=[[0,0],[.26005,1.51223],[.94629,2.88462],[2,4]];
  const westSteps=roundStep.slice(1,-1).map(([dx,z])=>[west+11+dx,shoulder,step+z]);
  for(const y of [-5,5]){
    flank('west bearing step',y,west+10,west+11,shoulder+2,step,shoulder+2,step);
    flank('west bearing step',y,west+11,west+11.5,shoulder+2,step,shoulder+2,step);
    flank('west bearing step',y,west+11.5,west+13,shoulder,step,shoulder,step);
    flank('west raised lip above underside',y,west+13,capBase,shoulder,capLevel,shoulder,capLevel);
    flank('west raised lip above underside',y,west+13,capBase,shoulder,capLevel-3,shoulder,capLevel-3);
    flank('west raised lip above underside',y,west+13,capBase,capLevel-3,capLevel,capLevel-3,capLevel);
    flank('west pitched lip',y,west+13,capBase,capUnderside(west+13),shoulder,shoulder,shoulder);
    flank('west pitched lip',y,capBase,-25,shoulder,shoulder,shoulder,capUnderside(-25));
    flank('east lowered bearing foot',y,134,135.5,48,50,48,50);
    flank('midlevel shallow crossover',y,37,49.4118,48,48,48,49.4118*pitch+33.08020219);
    flank('midlevel shallow crossover',y,37,57,48,48,48,57*pitch+33.08020219);
    flank('midlevel shallow crossover',y,37,57,37*pitch+33.08020219,48,48,48);
  }
  stations('west rising step cheek',[-5,5],[[west+11,step,step],...westSteps.map(([x,,z])=>[x,step,z]),[west+13,step,step+4]]);
  // Internal inclined tongues use the same shoulder curve as the foot.
  // The opposing skins have independent orientation in the reference.
  for(const [x,z,run,end] of [[-26,40,14,45.1262],[west-1,shoulder-6,14,59.2141]]){
    const join=x+run-2;
    const ridge=anchor=>z+(end-z)*(anchor-x)/run;
    const middle=[[join,z,ridge(join)],...roundStep.slice(1).map(([dx,h])=>[join+dx,z+h,ridge(join+dx)])];
    const trace=[[x,z,z],...middle];
    stations('rising inner tongue cheeks',[-3,3],trace,[-1,1]);
  }
  // The projection on the negative cross wing is longer. The through
  // joint is still formed by the same shared taper and quarter return.
  const extension=34.9859-31;
  const base=[
    [15,27],[15+extension,27],[21.4+extension,27.9],[26.2+extension,29.7],
    [29.4+extension,32.4],[31+extension,36],
  ];
  const top=[
    [18,39],[18+extension,39],[19.5+extension,39.401924],
    [20.598076+extension,40.5],[21+extension,42],[26.2,42],
    [26.2,29.7],[29.4,32.4],[31,36],[31,42],[31+extension,42],
  ];
  const section=(label,lo,hi)=>{
    const at=(points,x)=>{
      const index=points.findIndex(([u])=>u>=x-1e-9);
      if(index<=0)return points[Math.max(0,index)][1];
      const [[a,b],[c,d]]=points.slice(index-1,index+1);
      return b+(d-b)*(x-a)/(c-a);
    };
    const axis=[...new Set([...lo,...hi].map(([x])=>x))].sort((a,b)=>a-b);
    for(const [i,a] of axis.slice(0,-1).entries()){
      const b=axis[i+1];
      for(const [x,dir] of [[111,-1],[121,1]])xFace(label,x,dir,-b,-a,at(lo,b),at(hi,b),at(lo,a),at(hi,a));
    }
  };
  for(const hi of [top.slice(0,6),top.slice(6,9),top.slice(9)]){
    const a=hi[0][0],b=hi.at(-1)[0];
    const z=x=>{
      const i=base.findIndex(([p])=>p>=x);
      const [[c,d],[e,f]]=base.slice(i-1,i+1);
      return d+(f-d)*(x-c)/(e-c);
    };
    section('asymmetric crosswing shoulders',[[a,z(a)],...base.filter(([x])=>x>a&&x<b),[b,z(b)]],hi);
  }
  for(const [i,[a,za]] of base.slice(0,-1).entries()){
    const [b,zb]=base[i+1];
    if(i>0)add('asymmetric crosswing underside',2,1,[[111,-a,za],[121,-a,za],[121,-b,zb],[111,-b,zb]]);
  }
  for(const side of [-1,1]){
    const x=side<0?60.27938:58.60844;
    flank('high roof slot cheek',4*side,52,x,crown,crown+10,crown,crown+10);
    flank('high roof slot cheek',4*side,x,72,crown,crown+10,crown+3.538994,side<0?crown+10:crown+3.538994);
    const yA=side>0?4:-5,yB=side>0?5:-4;
    lip('east slot undercut',-1,116.745,121,84,84,yA,yB,yA,yB);
    lip('east slot undercut',-1,137,138,84,84,yA,yB,yA,yB);
    lip('east seat receiver underside',-1,138,142,84,84,side<0?-5:1.6,side<0?-1.6:5,side<0?-5:2,side<0?-2:5);
  }
  return stock;
}

export function readUpper202Cheeks(prior,indices){
  const stock=cheekStock();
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
    const quads=charts.length,id='upper-202-cheek-'+(index+1);
    const b={key:'source001/'+id,kind:'upper202CheekSides',
      label:'上段翼部错肩与内舌斜帮',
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

export async function upper202CheekBatches(prior=null){
  const response=await fetch(new URL('./CHEEK_SUPPORT.json',import.meta.url));
  if(!response.ok)throw new Error('Upper 202 slot source verification unavailable');
  const {schema,chartIndices}=await response.json();
  if(schema!=='kaopu.001-upper-202-cheek-support/1')throw new Error('Unexpected upper slot verification');
  return readUpper202Cheeks(prior??await bandWingBatch(),chartIndices);
}








