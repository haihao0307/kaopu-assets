import {BasicDomains} from '../../../r19/basic-domains.mjs';
import {matrix,point} from '../../../r19/frame.mjs';

export function RectanglePatch(dimensions){
 const {width,depth}=dimensions;
 if(Object.keys(dimensions).sort().join(',')!=='depth,id,width'||![width,depth].every(x=>Number.isFinite(x)&&x>0))throw Error('Invalid rectangular boundary dimensions');
 // Restrict the retained box's +Z boundary to its material midplane. No other
 // box face or invented thickness is generated or displayed.
 const face=BasicDomains('box',{size:[width,depth,1]})[5];
 const position=(u,v)=>{if(![u,v].every(x=>Number.isFinite(x)&&x>=0&&x<=1))throw RangeError('Rectangle address outside [0,1]^2');const p=face.position(u,v);return[p[0],p[1],0];};
 return{id:'basic.box-positive-Z-restriction/1',parameters:dimensions,regions:null,materialVolume:null,
  position(){throw Error('Source is a zero-thickness boundary, not a material volume');},
  boundaryPoint:position,domains:()=>[{id:'positive-Z-boundary',position}],
  bounds:{min:[-width/2,-depth/2,0],max:[width/2,depth/2,0]}};
}
export function openFootprint(doc,{allowCandidate=false}={}){
 if(doc.schema!=='kaopu.source-rectangular-footprint/1'||(!allowCandidate&&doc.status!=='source area and winding checked'))throw Error('Unverified source footprint');
 const definitions=new Map(doc.dimensionGroups.map(x=>[x.id,RectanglePatch(x)]));
 const main=definitions.get('footprint/main'),pad=definitions.get('footprint/pad'),L=doc.layout;
 if(definitions.size!==2||!main||!pad||L.frontCount!==3||!Array.isArray(L.origin)||L.origin.length!==3||!L.origin.every(Number.isFinite)||![L.frontSpacing,L.backOffsetX].every(Number.isFinite)||L.frontSpacing<=pad.parameters.width)throw Error('Invalid repeated footprint layout');
 const half=(main.parameters.depth+pad.parameters.depth)/2;
 const placements=[['main','footprint/main',[0,0,0]],...Array.from({length:L.frontCount},(_,i)=>['front/'+i,'footprint/pad',[(i-1)*L.frontSpacing,-half,0]]),['back','footprint/pad',[L.backOffsetX,half,0]]];
 const parentId='mainHall/sourceGroup/0',children=placements.map(([name,parameterGroup,offset])=>({id:parentId+'/patch/'+name,parentId,sourceGroup:0,parameterGroup,offset,
  transform:matrix(L.origin.map((v,i)=>v+offset[i])),mother:definitions.get(parameterGroup),
  physicalName:null,physicalRole:null,physicalConnections:null,materialVolume:null,units:null,time:null,material:null}));
 const childDomains=x=>x.mother.domains().map(d=>({...d,position:(u,v)=>point(x.transform,d.position(u,v))}));
 return{definitions,children,parent:{id:parentId,sourceGroup:0,physicalName:null,physicalConnections:null,materialVolume:null,units:null},childDomains,
  domains:()=>children.flatMap(childDomains),complete:false};
}
export function bindFootprintToHall(base,doc){
 if(!base.missingSourceGroups.includes(0))throw Error('Source footprint already expressed');
 const state=openFootprint(doc),added=new Map();
 const parent={...state.parent,name:null,connections:null,compositionParent:null,motherRef:'shared-rectangle-footprint-array/1',regions:null,
  position(){throw Error('Planar source has no material volume');},domains:state.domains};added.set(0,parent);added.set(parent.id,parent);
 for(const x of state.children)added.set(x.id,{...x,name:null,connections:null,compositionParent:x.parentId,motherRef:x.mother.id,regions:null,
  position(){throw Error('Planar source has no material volume');},domains:()=>state.childDomains(x)});
 return{...base,ids:[...base.ids,0],geometricChildIds:[...base.geometricChildIds,...state.children.map(x=>x.id)],missingSourceGroups:base.missingSourceGroups.filter(id=>id!==0),get:id=>added.get(id)||base.get(id),footprintExtension:state,complete:false};
}
