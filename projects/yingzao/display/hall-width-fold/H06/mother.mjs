import {LongitudinalMother} from '../../../r90/mother.mjs';
import {multiply} from '../../../r55/mother.mjs';
import {point} from '../../../r19/frame.mjs';

const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
function checked(q,n){if(!Array.isArray(q)||q.length!==n||q.some(x=>!Number.isFinite(x)||x<0||x>1))throw RangeError('Address outside unit material domain');}

// A rectangular longitudinal material object, a four-event width envelope and
// an explicit bevel activation. No source vertices, face indices or ring frames
// are serialized. The lower positive-side event is NOT silently symmetrized.
export function BeveledWidthFoldMother(parameters){
 const p=structuredClone(parameters),{length:L,width:W,height:H,headStraight:A,foldRun:F,transitionRun:T,lowerBevel:B,lowerPositiveEventLag:J}=p;
 if(![L,W,H,A,F,T,B].every(x=>Number.isFinite(x)&&x>0)||!Number.isFinite(J)||J<0||A+F+T+J>=L||B>=H-W/4||Math.abs(H-1.5*W)>1e-12)throw RangeError('Unsupported width-fold variables');
 const base=LongitudinalMother({profile:'straight',length:L,height:H,depth:W});
 const stations=[0,A,...Array.from({length:4},(_,i)=>A+F*(i+1)*(i+2)/20),A+F+T,L];
 function corner(station,edge){
  if(!Number.isInteger(station)||station<0||station>=8||!Number.isInteger(edge)||edge<0||edge>=8)throw RangeError('Unknown generated event');
  const s=stations[station],k=Math.max(0,Math.min(4,station-1)),width=station<=5?W-W/2*(4-k)*(5-k)/20:W;
  const a=(W-width)/2,I=station>=6?W/20:0,top=H-W/4;
  const ys=[a+I,W-a-I,W-a,W-a,W-a-I,a+I,a,a],zs=[0,0,B,top,H,H,top,B];
  return[s+(station===6&&edge===2?J:0),ys[edge],zs[edge]];
 }
 // The diagonal event is part of the boundary rule, not a cached triangle.
 // Every query evaluates the same scalar event law, including on the GPU.
 function wall(span,edge,u,v){
  const a=corner(span,edge),b=corner(span+1,edge),c=corner(span+1,(edge+1)%8),d=corner(span,(edge+1)%8);
  // Each newly activated bevel is split from the entering top/bottom corner
  // toward the outgoing side-contact point, on both lateral sides.
  if(edge%4===3)return u+v<=1?a.map((x,i)=>x+u*(b[i]-x)+v*(d[i]-x)):c.map((x,i)=>x+(1-u)*(d[i]-x)+(1-v)*(b[i]-x));
  return u>=v?a.map((x,i)=>x+u*(b[i]-x)+v*(c[i]-b[i])):a.map((x,i)=>x+v*(d[i]-x)+u*(c[i]-d[i]));
 }
 const regions=Array.from({length:56},(_,i)=>i);
 function position(q,region=0){
  checked(q,3);if(!Number.isInteger(region)||region<0||region>=56)throw RangeError('Unknown material sector');
  const span=Math.floor(region/8),edge=region%8,[u,r,v]=q,s=stations[span]+(stations[span+1]-stations[span])*u;
  const axis=base.position([s/L,.5,.5]),centre=[axis[0]+L/2,W/2,axis[1]];
  return mix(centre,wall(span,edge,u,v),r);
 }
 const sideDomains=regions.map(r=>({kind:'analytic-event-wall',descriptor:[0,Math.floor(r/8),r%8,0],position:(u,v)=>position([u,1,1-v],r)}));
 const capDomains=[];
 for(const end of[0,1])for(let edge=0;edge<8;edge++)capDomains.push({kind:'analytic-sector-end',descriptor:[1,end,edge,0],position:(u,v)=>position([end,u,end?v:1-v],(end?6:0)*8+edge)});
 return{id:'beveled-width-fold-longitudinal/1',parameters:p,baseMother:base.id,stations,regions,corner,wall,position,domains:()=>[...sideDomains,...capDomains],
  physicalName:null,physicalRole:null,physicalConnections:null,units:null,material:null,
  contract:'one longitudinal object, four width-fold events, explicit bevel transition and retained asymmetric lower-side event; physical construction unknown'};
}
export function openWidthFold(doc,{allowCandidate=false}={}){
 if(doc.schema!=='kaopu.beveled-width-fold/1'||(!allowCandidate&&doc.status!=='source boundary and winding checked'))throw Error('Unverified width fold');
 if(JSON.stringify(doc.sharedRules)!==JSON.stringify({foldCount:4,tipWidthRatio:.5,bevelInsetRatio:.05,upperBevelRatio:.25,heightWidthRatio:1.5}))throw Error('Unsupported width-fold shared rules');
 const mother=BeveledWidthFoldMother(doc.parameters),instances=[];
 for(const b of doc.layout.bases)for(let side=0;side<2;side++){
  const t=[b.reflectX?-1:1,0,0,0,0,1,0,0,0,0,1,0,b.origin[0],b.origin[1]+side*doc.layout.repeatY,b.origin[2],1],sourceGroup=b.sourceGroups[side];
  if(allowCandidate||doc.acceptedSourceGroups?.includes(sourceGroup))instances.push({id:'mainHall/sourceGroup/'+sourceGroup,sourceGroup,mother,parameterGroup:'width-fold/182',transform:multiply(t,doc.prototypeFrame),physicalName:null,physicalRole:null,physicalConnections:null,material:null,units:null,time:null});
 }
 if(instances.length!==(allowCandidate?12:doc.acceptedSourceGroups.length)||new Set(instances.map(x=>x.sourceGroup)).size!==instances.length)throw Error('Invalid width-fold identities');
 return{mother,instances,domains:x=>mother.domains().map(d=>({...d,position:(u,v)=>point(x.transform,d.position(u,x.transform[0]<0?1-v:v))})),complete:false};
}
