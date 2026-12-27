import {intermediateCarrierType} from '../G01-middle/mother.mjs';
import {bandWingBatch} from '../G12-bands/mother.mjs';

const unit=.3937008, pitch=.30194795;
const west=-50.99157533,westMid=west+5,westEnd=west+10;
const shoulder=60.986756,bed=shoulder+15, middle=81.986756,crown=88.886756;
const h=(s,z)=>(z-s)/pitch;
const lower=33.08020219,upper=70.68551689;
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);

export function bedStock(){
  const stock=[];
  const add=(label,axis,direction,q)=>{
    stock.push({label,axis,direction,points:(direction>0?q:[q[1],q[0],q[3],q[2]]).map(p=>p.map(v=>v*unit))});
  };
  const ledge=(label,z,dir,a,b,y00,y01,y10,y11)=>{
    add(label,2,dir,[[a,y00,z],[b,y10,z],[b,y11,z],[a,y01,z]]);
  };
  const rect=(label,z,dir,a,b,half=5)=>{
    ledge(label,z,dir,a,b,-half,half,-half,half);
  };
  const yPair=(label,z,dir,a,b,y0,y1)=>{
    ledge(label,z,dir,a,b,-y1,-y0,-y1,-y0);
    ledge(label,z,dir,a,b,y0,y1,y0,y1);
  };
  const crossCollar=(x,z,extentA,extentB,through)=>{
    const atSeat=(a,b,bevelA,bevelB,half)=>{
      const hood=(end,bevel)=>end-10-1.5*bevel;
      ledge('crosswing foot crown',z,1,a,b,hood(half,bevelA),half,
        hood(half,bevelB),half);
    };
    for(const [a,b,v0,v1] of [[x,x+5,0,1],[x+5,x+10,1,0]]){
      atSeat(a,b,v0,v1,extentA);
      ledge('crosswing foot crown',z,1,a,b,-extentB,-(extentB-10-1.5*v0),-extentB,-(extentB-10-1.5*v1));
      const inset0=5+1.5*v0,inset1=5+1.5*v1;
      if(through)ledge('crosswing center crown',z,1,a,b,-inset0,inset0,-inset1,inset1);
      else{
        ledge('crosswing upper slot shoulders',z,1,a,b,-inset0,-4,-inset1,-4);
        ledge('crosswing upper slot shoulders',z,1,a,b,4,inset0,4,inset1);
      }
    }
  };
  for(const [x,extentA,extentB] of [[1,31,31],[27,46,46],[85,46,46],[111,31,34.9859]]){
    crossCollar(x,42,extentA,extentB,false);
  }
  crossCollar(1,63,46,46,true);
  crossCollar(-25,82,46,46,true);
  crossCollar(west,bed,36,36,true);

  rect('midlevel long bed',48,1,h(lower,48),124);
  rect('midlevel long bed',48,1,124,134,4);
  rect('midlevel long bed',48,1,134,135.5);
  rect('transverse bed',48,1,137,147,9);
  rect('midlevel stepped seat',48,1,148.5,150);
  for(const a of [1,27])yPair('midlevel stepped seat',48,1,a,a+10,4,5);
  const pointedEnd=(label,z,dir,half)=>{
    ledge(label,z,dir,westMid,west+9,-2,2,-1.5,1.5);
    rect(label,z,dir,west+9,-25,half);
  };
  for(const [z,dir,half,terminal] of [[crown,-1,5,52],[crown,1,4,59.8884],[middle,-1,4,1]]){
    pointedEnd('crown lowered end tongue',z,dir,half);
    rect('crown lowered center bed',z,dir,-15,terminal,half);
  }
  rect('crown stepped underside',crown,-1,52,h(upper,crown),4);
  yPair('crown upper slot shoulders',crown,1,h(upper,crown),72,4,5);
  rect('middle upper crown',middle,1,11,h(upper,middle));
  rect('middle upper crown',middle,1,west+13,-25);
  rect('middle upper crown',middle,1,-15,1);
  rect('middle lower crown',middle,-1,11,37.0368,4);
  rect('east raised seat',63,1,136,137);
  rect('east raised seat',63,1,137,147,4);
  rect('east raised seat',63,1,147,162.74275);
  rect('west raised seat',bed,1,west-15.74275,west);
  rect('west raised seat',bed,1,westEnd,westEnd+1);
  rect('west bed underside',shoulder,-1,west,westEnd,16);
  rect('west bed underside',shoulder,-1,westEnd+1.5,h(upper,shoulder));
  rect('west bed underside',shoulder,-1,west-4.74275,west-1.5);
  ledge('west bed underside tapered tip',shoulder,-1,west-9.74275,west-4.74275,0,0,-5,5);
  for(const start of [0,110])rect('lower anchor bed',21,-1,start,start+12,7);
  for(const start of [1,27,85,111])rect('through seat base',32,1,start,start+10,4);
  for(const [a,b] of [[111,121],[137,147],[57,h(lower,53)]])rect('upper seat base',53,-1,a,b,4);
  ledge('upper asymmetric seat base',53,-1,85,95,-4,3,-4,3);

  // West wing derives from the same quarter-circle seat section and axial
  // extrusion interface as the neighboring wing, with its own bevel run.
  const lowerStations=[[0,0],[1/3,.6],[.6,1.8],[.8,3.6],[14/15,6],[1,9]]
    .map(([u,z])=>[16+20*u,shoulder+z]);
  const arc=Array.from({length:4},(_,i)=>{
    const a=i*Math.PI/6;
    return [3*Math.sin(a),3-3*Math.cos(a)];
  });
  const topStations=[[4,bed],[5,bed],...arc.slice(0,-1).map(([y,z])=>[8-y,bed-3+z]).reverse(),
    ...arc.map(([y,z])=>[23+y,bed-3+z]),[36,bed]];
  const loStations=[[4,shoulder],...lowerStations];
  const coord=(stations,y)=>{
    const i=stations.findIndex(([p])=>p>=y-1e-10);
    if(i<1)return stations[Math.max(0,i)][1];
    const [[a,b],[c,d]]=stations.slice(i-1,i+1);
    return b+(d-b)*(y-a)/(c-a);
  };
  const events=[...new Set([...loStations,...topStations].map(([y])=>y))].sort((a,b)=>a-b);
  const xSection=(x,dir,y0,y1,z00,z01,z10,z11)=>{
    add('west wing end extrusion',0,dir,[[x,y0,z00],[x,y1,z10],[x,y1,z11],[x,y0,z01]]);
  };
  for(const [x,dir] of [[west,-1],[westEnd,1]]){
    xSection(x,dir,-4,4,shoulder,shoulder+5,shoulder,shoulder+5);
    for(const [i,a] of events.slice(0,-1).entries()){
      const b=events[i+1],la=coord(loStations,a),lb=coord(loStations,b),
        ha=coord(topStations,a),hb=coord(topStations,b);
      xSection(x,dir,a,b,la,ha,lb,hb);
      xSection(x,dir,-b,-a,lb,hb,la,ha);
    }
  }
  for(const [i,[a,za]] of lowerStations.slice(0,-1).entries()){
    const [b,zb]=lowerStations[i+1];
    for(const sign of [-1,1]){
      const pa=sign*a,pb=sign*b;
      add('west wing bevel run',2,-sign,[[west,pa,za],[westEnd,pa,za],[westEnd,pb,zb],[west,pb,zb]]);
    }
  }
  for(const y of [-36,36])add('west wing foot side',1,Math.sign(y),[
    [west,y,shoulder+9],[west,y,bed],[westEnd,y,bed],[westEnd,y,shoulder+9],
  ]);
  const wingReturn=(x,z,outerA,outerB)=>{
    const narrow=.19076, rise=1.448889;
    const roll=Array.from({length:4},(_,i)=>{
      const a=i*Math.PI/6;
      return [[3*Math.sin(a),3-3*Math.cos(a)],i===0?[-narrow,rise]:[1.5*Math.sin(a),3-1.5*Math.cos(a)]];
    });
    for(const [edge,mid] of [[x,x+5],[x+10,x+5]]){
      for(const [side,end] of [[-1,outerB],[1,outerA]]){
        const sign=Math.sign(mid-edge)*side;
        const level=z-3;
        add('crosswing continuous raised bed',2,sign,[[edge,side*8,level],[mid,side*(8+narrow),level+rise],
          [mid,side*(end-narrow),level+rise],[edge,side*end,level]]);
        for(const [origin,dir] of [[8,-1],[end,1]]){
          for(let i=0;i+1<roll.length;i++){
            const [[u,za],[v,zc]]=roll[i],[[w,zb],[t,zd]]=roll[i+1];
            // All four charts retain the same circle shoulder profile
            // from the end section to the narrower section at the ridge.
            const a=[edge,side*(origin+dir*u),level+za],b=[edge,side*(origin+dir*w),level+zb],
              c=[mid,side*(origin+dir*t),level+zd],d=[mid,side*(origin+dir*v),level+zc];
            add('crosswing continuous curved return',2,-sign*dir,[a,b,c,d]);
          }
        }
      }
    }
  };
  wingReturn(west,bed,23,23);
  for(const [x,z,a,b] of [[-25,61,18,18],[-25,82,33,33],[1,42,18,18],[1,63,33,33],
    [27,42,33,33],[85,42,33,33],[111,42,18,21.9859]]){
    wingReturn(x,z,a,b);
  }
  crossCollar(-25,61,31,31,false);
  rect('west seat upper return',shoulder,1,west,westEnd,9);
  for(const x of [west-3,westEnd+1.5])rect('west seat upper return',shoulder,1,x,x+1.5);
  rect('far east lowered anchor',42,-1,136,148,7);
  yPair('through shoulder cover',42,-1,57,67,4,5);
  rect('east lower beam crown',69,1,h(lower,69),134);
  yPair('entry shoulder crown',69,1,1,11,4,5);
  rect('inner raised ridge crown',crown+10,1,52,72,4);
  rect('east lower beam sole',69,-1,121,138,4);
  ledge('east lower beam sole tapered tip',69,-1,138,142,-1.6,1.6,-2,2);
  rect('entry shoulder sole',63,-1,1,11,4);
  for(const x of [57,111])yPair('through shoulder sole',63,-1,x,x+10,4,5);
  ledge('through shoulder sole',63,-1,85,95,-5,-4,-5,-4);
  ledge('through shoulder sole',63,-1,85,95,3,5,3,5);
  ledge('east extended wing sole',27,-1,111,121,-18.9859,-15,-18.9859,-15);
  rect('midlevel outer beam sole',48,-1,h(lower,48),57);
  rect('far east stepped sole',48,-1,148.5,151.74275);
  ledge('far east stepped sole tapered tip',48,-1,151.74275,156.74275,-5,5,0,0);
  const seatEnd=(x,sign,outer,lo,hi,grooveLow,grooveHigh)=>{
    const wall=(a,b,z0,z1)=>add('cross seat axial slot wall',0,sign,[
      [x,a,z0],[x,b,z0],[x,b,z1],[x,a,z1],
    ]);
    wall(-outer,outer,lo,hi);
    if(grooveLow<grooveHigh){
      wall(-5,-4,grooveLow,grooveHigh);
      wall(4,5,grooveLow,grooveHigh);
    }
  };
  const insideAtEast=48.74908471+111*pitch;
  seatEnd(111,1,9,27,31,31,32);
  seatEnd(111,1,4,31,32,32,42);
  seatEnd(111,1,5,48,53,53,63);
  seatEnd(111,1,5,lower+111*pitch,74,74,insideAtEast);
  return stock;
}

export function readUpper202Beds(prior,indices){
  const stock=bedStock();
  const parts=[indices.filter(i=>!stock[i].label.startsWith('west wing')),indices.filter(i=>stock[i].label.startsWith('west wing'))];
  return parts.map((indices,index)=>{
    const charts=indices.map(i=>stock[i].points),points=charts.flat();
    const bounds={min:[0,1,2].map(i=>Math.min(...points.map(p=>p[i]))),
      max:[0,1,2].map(i=>Math.max(...points.map(p=>p[i])))};
    const rows=[[intermediateCarrierType,0,0,0],...charts.flatMap(([a,b,c,d])=>[
      [...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d],
    ])];
    const mother={bounds,rows,regions:null,position(){throw new Error('Partial upper seat and bed boundaries');},
      domains:()=>charts.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)}))};
    const quads=charts.length,id='upper-202-bed-'+(index+1);
    const b={key:'source001/'+id,kind:index===0?'upper202HorizontalBeds':'upper202WestWing',
      label:index===0?'上段水平承托与穿槽座':'西侧横翼两端与圆肩承底',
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

export async function upper202BedBatches(prior=null){
  const response=await fetch(new URL('./BED_SUPPORT.json',import.meta.url));
  if(!response.ok)throw new Error('Upper 202 bed source verification unavailable');
  const {schema,chartIndices}=await response.json();
  if(schema!=='kaopu.001-upper-202-bed-support/1')throw new Error('Unexpected upper bed verification');
  return readUpper202Beds(prior??await bandWingBatch(),chartIndices);
}




