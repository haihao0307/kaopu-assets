import {BasicDomains} from '../../../r19/basic-domains.mjs';import {point} from '../../../r19/frame.mjs';

export function OpenStepBoundary(parameters){
 const {width,rise}=parameters;if(![width,rise].every(x=>Number.isFinite(x)&&x>0))throw RangeError('Invalid step dimensions');
 const dims={width,going:2*rise,rise},box=BasicDomains('box',{size:[width,dims.going,rise]}),faces=[0,1,2,4,5];
 return{id:'basic.box-five-face-restriction/1',parameters:dims,regions:null,materialVolume:null,omittedFace:3,
  position(){throw Error('Source uphill face is absent; material volume is not asserted');},
  domains:()=>faces.map(face=>({...box[face],id:'box-face/'+face,sourceBoxFace:face})),
  bounds:{min:[-width/2,-rise,-rise/2],max:[width/2,rise,rise/2]},physicalName:null,physicalRole:null,physicalConnections:null};
}
export function openRepeatedSteps(doc,footprint,{allowCandidate=false}={}){
 if(doc.schema!=='kaopu.source-repeated-open-steps/1'||(!allowCandidate&&doc.status!=='source subset area and winding checked'))throw Error('Unverified repeated source steps');
 if(footprint.schema!=='kaopu.source-rectangular-footprint/1'||footprint.layout.frontCount!==3||doc.sharedRules.goingRiseRatio!==2||doc.sharedRules.omittedBoxFace!==3)throw Error('Unsupported shared step dependencies');
 const p=doc.parameters,L=footprint.layout;if(!Number.isInteger(p.count)||p.count<1||p.count>64||![p.outsideOffset,p.bottomAboveFootprint].every(Number.isFinite))throw Error('Invalid repeated step layout');
 const mother=OpenStepBoundary(p),parentId='mainHall/sourceGroup/165',flights=[...Array.from({length:L.frontCount},(_,i)=>({slot:'source-negativeY/'+i,x:L.origin[0]+(i-1)*L.frontSpacing,y:L.origin[1]-p.outsideOffset,sign:1})),{slot:'source-positiveY/0',x:L.origin[0]+L.backOffsetX,y:L.origin[1]+p.outsideOffset,sign:-1}],children=[];
 for(const f of flights)for(let k=0;k<p.count;k++){
  const transform=[f.sign,0,0,0,0,f.sign,0,0,0,0,1,0,f.x,f.y+f.sign*(k+.5)*mother.parameters.going,L.origin[2]+p.bottomAboveFootprint+(k+.5)*p.rise,1];
  children.push({id:parentId+'/flight/'+f.slot+'/step/'+k,parentId,sourceGroup:165,flight:f.slot,step:k,parameterGroup:'source165/open-step',mother,transform,
   physicalName:null,physicalRole:null,physicalConnections:null,materialVolume:null,material:null,units:null,time:null});
 }
 const childDomains=x=>mother.domains().map(d=>({...d,position:(u,v)=>point(x.transform,d.position(u,v))}));
 return{mother,flights,children,childDomains,parent:{id:parentId,sourceGroup:165,sourceComplete:false,physicalName:null,physicalConnections:null,materialVolume:null},complete:false};
}
