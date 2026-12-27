import {intermediateCarrierType} from '../G01-middle/mother.mjs';
import {bandWingBatch} from '../G12-bands/mother.mjs';

const unit=.3937008, pitch=.30194795;
const at=(intercept,x)=>intercept+pitch*x;
const inverse=(intercept,z)=>(z-intercept)/pitch;
const [grade0,grade1,grade2,grade3]=[33.08020219,48.74908471,55.01663373,70.68551689];
const grades=[grade0,grade1,grade2,grade3];
const h=grades.map(intercept=>x=>at(intercept,x));
const xAt=(tier,z)=>inverse(grades[tier],z);
const cap=103.886756, midTop=cap-15, midFloor=81.986756;
const westernWing=-50.99157533,midLength=10;
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);

const angleProfile=(cx,cz,r,a0,a1,count)=>{
  return Array.from({length:count+1},(_,i)=>{
    const angle=(a0+(a1-a0)*i/count)*Math.PI/180;
    return [cx+r*Math.cos(angle),cz+r*Math.sin(angle)];
  }).sort((a,b)=>a[0]-b[0]);
};
const line=([[x0,z0],[x1,z1]])=>x=>z0+(z1-z0)*(x-x0)/(x1-x0);
const segments=(stations)=>stations.slice(1).map((s,i)=>[stations[i],s]);

export function longitudinalSectionStock(){
  const charts=[];
  const add=(label,width,side,winding,x0,x1,lo,hi)=>{
    const level=x=>typeof x==='function'?x:()=>x;
    const a=level(lo),b=level(hi),y=width*side;
    if(x1-x0<1e-7||b(x0)-a(x0)<-.0001||b(x1)-a(x1)<-.0001)return;
    const q=[[x0,y,a(x0)],[x0,y,b(x0)],[x1,y,b(x1)],[x1,y,a(x1)]];
    charts.push({label,winding:winding*side,width,points:(winding*side>0?q:[q[1],q[0],q[3],q[2]])
      .map(p=>p.map(x=>x*unit))});
  };
  for(const side of [-1,1]){
    const side5=(label,a,b,lo,hi,face=1)=>add(label,5,side,face,a,b,lo,hi);
    const side4=(label,a,b,lo,hi,face=1)=>add(label,4,side,face,a,b,lo,hi);
    const profileSide=(draw,label,lower,upper,start=-Infinity,end=Infinity)=>{
      for(const section of segments(upper)){
        const [a,b]=section.map(p=>p[0]);
        draw(label,Math.max(a,start),Math.min(b,end),lower,line(section));
      }
    };
    const seatBack=[[1,32],[27,32],[85,32],[111,32],[-25,51],[-25,67],[westernWing,65.986756]];
    for(const [x,z] of seatBack){
      side4('through-seat outer',x,x+midLength,z,z+midLength);
      side4('through-seat inner',x,x+midLength,z,z+midLength,-1);
    }
    for(const [x,z] of [[57,32],[111,53],[137,53],[-25,92.9774],[1,69]]){
      side4('secondary seat',x,x+midLength,z,z+(x===1?11.7469:10));
    }
    if(side===-1)side4('far-side upper seat',85,95,53,63);
    side4('sloped center seat',57,xAt(0,53),53,63);
    side4('sloped center seat',xAt(0,53),67,h[0],63);
    for(const direction of [-1,1]){
      side4('entry seat below incline',1,xAt(2,58),48,h[2],direction);
      side4('entry seat below incline',xAt(2,58),11,48,58,direction);
    }
    // Each through seat at the wider offset turns inward with the same step.
    for(const [x,z,turn] of [[134,48,1],[147,48,-1],[westernWing-3,60.986756,-1],
      [westernWing+10,60.986756,1]]){
      side5('stepped reverse seat',x,x+1.5,z+(turn<0?2:0),z+4,-1);
      side5('stepped reverse seat',x+1.5,x+3,z+(turn>0?2:0),z+4,-1);
    }
    for(const [a,b,bottom,top] of [[-11.9903,1,h[1],h[2]],[11,27,h[1],h[2]],[27,37,48,58],
      [27,37,62.9774,h[2]],[37,111,h[1],h[2]],[111,xAt(1,84),74,h[2]],
      [xAt(1,84),121,74,84],[xAt(1,84),142,h[1],h[2]],
      [121,137,69,h[1]],[137,138,69,84]]){
      side4('inner sloped web',a,b,bottom,top);
    }
    for(const [a,b,bottom,top] of [[westernWing+9,-25,midFloor,midTop],[-25,-15,82,88],[-15,1,midFloor,midTop],
      [1,11,84,midTop],[11,37.0368,midFloor,midTop],[37.4278,52,h[3],midTop],
      [52,xAt(3,midTop),h[3],cap-5],[xAt(3,midTop),72,midTop,cap-5]]){
      side4('stepped crown inner',a,b,bottom,top);
    }
    if(side===-1)side4('far-side crown inner',72,xAt(3,cap),h[3],cap);
    // Positive material at width five stops at the ten-unit deep top seat.
    for(const [a,b,z] of [[westernWing+9,-25,midTop],[-25,-15,102.9774],[-15,52,midTop]]){
      side5('crown wall',a,b,z,cap);
    }
    if(side===-1)side5('far-side sloped crown',72,xAt(3,cap),h[2],h[3]);

    const commonLowRound=angleProfile(-52.56787678,48.37833619,27.857633,-71.17345,-17.5029753,5);
    const commonHighRound=angleProfile(-80.16376739,63.59580454,29.45820158,-69.1578686,-16.9923900,5);
    profileSide(side5,'lower shoulder return',h[0],commonLowRound,-43);
    profileSide(side5,'upper shoulder return',h[2],commonHighRound,-69.1046);
    side5('lower straight shoulder',-26,-14,h[0],40);
    side5('upper straight shoulder',westernWing-1,westernWing+11,h[2],54.986756);
    const shoulderArc=(x,z)=>angleProfile(x+5.24816,z-.124104,5.249624,178.646,128.227,3);
    profileSide(side5,'lower fitted shoulder',h[0],shoulderArc(-14,40));
    profileSide(side5,'upper fitted shoulder',h[2],shoulderArc(westernWing+11,54.986756));
    // Cut at each distinct cross-seat event instead of bridging the slots.
    for(const [a,b,bottom,top] of [[-12,xAt(1,48),h[0],h[1]],[xAt(1,48),-2,h[0],48],[-2,1,h[0],39.401924],
      [11,12.5,h[0],39],[12.5,27,h[0],42],[27,xAt(0,42),42,48],[xAt(0,42),37,h[0],48],
      [37,xAt(0,48),h[0],48],[xAt(0,48),57,h[0],48],
      [57,67,63,h[1]],[67,85,48,h[0]],[85,95,63,h[1]],[95,111,48,h[0]],
      [111,121,42,48],[111,xAt(0,69),63,h[0]],[xAt(0,69),121,63,69],
      [11,xAt(3,midFloor),h[3],midFloor],[xAt(3,60.986756),-25,h[3],midFloor],
      [xAt(1,84),121,84,h[1]],[121,137,h[0],h[1]],[137,xAt(1,84)+25.255,84,h[1]]]){
      side5('shouldered slot span',a,b,bottom,top);
    }
    side5('east middle solid shoulder',121,122,39.401924,69);
    side5('east middle solid shoulder',122,124,48,69);
    side5('east middle solid shoulder',124,134,48,69);
    side5('east middle shoulder return',136,137,50,63);
    // East reliefs use the same radius as the lower stock, with a four-station run.
    const tailRun=16,tailStart=132;
    const runStation=[[0,0],[.4,.9],[.7,2.7],[.9,5.4],[1,9]];
    const tail=runStation.map(([s,z])=>[tailStart+s*tailRun,27+z]);
    for(const edge of segments(tail))side5('eastern underside bevel',edge[0][0],edge[1][0],line(edge),39);
    side5('east lower level',122.5,132,27,39);
    side5('east end strip',136,148,39,42);
    const lowerCircle=(center,sign)=>angleProfile(center,42,3,-90,sign===1?0:-180,3);
    profileSide(side5,'eastern lower concave edge',39,lowerCircle(125,-1),122.5,125);
    profileSide(side5,'eastern lower concave edge',39,lowerCircle(133,1),133,136);
    // End crosspieces carry the same stepped shoulder dimensions in reflected axial poses.
    const cornerShoulder=(label,start,z,dir)=>{
      const stops=[[0,2,48],[2,3.5,50],[3.5,13,50],[13,15.74275,50]];
      for(const [a,b,bottom] of stops){
        const ax=start+dir*a,bx=start+dir*b;
        side5(label,Math.min(ax,bx),Math.max(ax,bx),bottom+(z-63),z);
      }
    };
    cornerShoulder('end shoulder blank',147,63,1);
    cornerShoulder('end shoulder blank',westernWing,75.986756,-1);
  }
  return charts;
}

export function readUpper202Sides(prior,indices){
  const stock=longitudinalSectionStock();
  const parts=[indices.filter(i=>stock[i].width===5),indices.filter(i=>stock[i].width===4)];
  return parts.map((indices,index)=>{
    const charts=indices.map(i=>stock[i].points),points=charts.flat();
    const bounds={min:[0,1,2].map(i=>Math.min(...points.map(p=>p[i]))),
      max:[0,1,2].map(i=>Math.max(...points.map(p=>p[i])))};
    const rows=[[intermediateCarrierType,0,0,0],...charts.flatMap(([a,b,c,d])=>[
      [...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d],
    ])];
    const mother={bounds,rows,regions:null,position(){throw new Error('Partial upper longitudinal side boundaries');},
      domains:()=>charts.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)}))};
    const quads=charts.length,id='upper-202-side-'+(index+1);
    const b={key:'source001/'+id,kind:index===0?'upper202OuterSides':'upper202InnerSides',
      label:index===0?'上段纵向侧身与柱座':'上段内侧斜材与贯槽背壁',carrier:true,
      definitions:[{id,offset:0,rows,mother,quads,bounds,regions:null}],placements:[],sourceGroups:[],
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

export async function upper202SideBatches(prior=null){
  const response=await fetch(new URL('./SIDE_SUPPORT.json',import.meta.url));
  if(!response.ok)throw new Error('Upper 202 longitudinal side verification unavailable');
  const {schema,chartIndices}=await response.json();
  if(schema!=='kaopu.001-upper-202-side-support/1')throw new Error('Unexpected upper side verification');
  return readUpper202Sides(prior??await bandWingBatch(),chartIndices);
}
