import{LongitudinalMother}from'../../../r90/mother.mjs';
import{MiteredPath}from'../../../r110/mother.mjs';
import{BasicDomains}from'../../../r19/basic-domains.mjs';
import{point}from'../../../r19/frame.mjs';
import{multiply}from'../../../r55/mother.mjs';
export function SymmetricSteppedRectangle(dimensions,rule,parameters){
 const H=dimensions.height,D=dimensions.depth/H,{flatHalfRun,endHalfRun}=parameters,{innerRun,innerRise,outerRun,outerRise}=rule;
 if(Object.keys(parameters).sort().join(',')!=='endHalfRun,flatHalfRun'||![flatHalfRun,endHalfRun,innerRun,innerRise,outerRun,outerRise].every(Number.isFinite)||flatHalfRun<=0||endHalfRun<=flatHalfRun+innerRun+outerRun||[innerRun,innerRise,outerRun,outerRise].some(x=>x<=0))throw Error('Invalid shared stepped path controls');
 const half=[[0,0],[flatHalfRun,0],[flatHalfRun+innerRun,innerRise],[flatHalfRun+innerRun+outerRun,innerRise+outerRise],[endHalfRun,innerRise+outerRise+(endHalfRun-flatHalfRun-innerRun-outerRun)*outerRise/outerRun]];
 // A five-station half-path stays inside the retained miter mother's contract.
 // Its start is flat, so reflecting two halves keeps the central frame continuous.
 const frame=MiteredPath({radius:1,sides:8},{path:half,roll:0}),surfaces=frame.domains(),offsets=half.map((p,i)=>surfaces[(i===4?3:i)*8+1].position(0,i===4?1:0).slice(0,2).map((x,k)=>x-p[k]));
 const path=[...half.slice(1).reverse().map(p=>[-p[0],p[1]]),...half],frames=[...offsets.slice(1).reverse().map(a=>[-a[0],a[1]]),...offsets],base=LongitudinalMother({profile:'straight',length:1,height:1,depth:D});
 function position(q,region){if(!Number.isInteger(region)||region<0||region>=8)throw RangeError('Unknown stepped path region');const v=base.position(q),t=v[0]+.5,y=v[1]-.5,a=path[region],b=path[region+1],A=frames[region],B=frames[region+1];return[a[0]+(b[0]-a[0])*t+y*(A[0]+(B[0]-A[0])*t),a[1]+(b[1]-a[1])*t+y*(A[1]+(B[1]-A[1])*t),v[2]];}
 const box=BasicDomains('box',{size:[1,1,D]}),q=p=>[p[0]+.5,p[1]+.5,p[2]/D+.5];
 const domains=()=>[...Array.from({length:32},(_,i)=>({region:Math.floor(i/4),face:2+i%4})),{region:0,face:0},{region:7,face:1},{region:3,face:1},{region:4,face:0}].map(d=>({...d,id:'region/'+d.region+'/face/'+d.face,kind:'closed-symmetric-stepped-rectangle',position:(u,v)=>position(q(box[d.face].position(u,v)),d.region)}));
 const bounds={min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]};for(let i=0;i<9;i++)for(const side of[-.5,.5])for(const z of[-D/2,D/2]){const p=[path[i][0]+side*frames[i][0],path[i][1]+side*frames[i][1],z];p.forEach((x,k)=>{bounds.min[k]=Math.min(bounds.min[k],x);bounds.max[k]=Math.max(bounds.max[k],x);});}
 const halfDomains=()=>[...Array.from({length:16},(_,i)=>({region:Math.floor(i/4),face:2+i%4})),{region:0,face:0},{region:3,face:1}].map(d=>({...d,id:'half-region/'+d.region+'/face/'+d.face,position:(u,v)=>position(q(box[d.face].position(u,v)),d.region+4)}));
 const halfBounds={min:[0,bounds.min[1],bounds.min[2]],max:[bounds.max[0],bounds.max[1],bounds.max[2]]},last=half[4],before=half[3],length=Math.hypot(last[0]-before[0],last[1]-before[1]),ghost=[-1,0],framePath=[ghost,...half,[last[0]+(last[0]-before[0])/length,last[1]+(last[1]-before[1])/length]].map(p=>[p[0]+1,p[1]]);
 const halfMother={id:'stepped-rectangle-half/1',dimensions,rule,parameters,position:(q,r)=>{if(!Number.isInteger(r)||r<0||r>3)throw RangeError('Unknown half region');return position(q,r+4);},domains:halfDomains,bounds:halfBounds,controls:{ghost,framePath},regions:[0,1,2,3],physicalName:null,physicalConnections:null};
 return{halfMother,id:'symmetric-stepped-rectangle/1',dimensions,rule,parameters,half,path,frames,bounds,position,domains,regions:[0,1,2,3,4,5,6,7],baseMother:base.id,frameMother:frame.id,internalInterfacesDisplayed:true,physicalName:null,physicalConnections:null};
}
export function openSteppedRectangles(doc,sectionDoc){
 if(doc.schema!=='kaopu.source-symmetric-stepped-rectangle/1'||doc.status!=='source faces area and winding checked')throw Error('Unverified stepped source');
 const dimensions=sectionDoc.parameterGroups.find(x=>x.id===doc.sectionBinding.parameterGroup)?.parameters;if(!dimensions)throw Error('Retained section unavailable');
 const definitions=new Map(doc.parameterGroups.map(p=>[p.id,SymmetricSteppedRectangle(dimensions,doc.sharedRule,p.parameters)])),instances=[];
 for(const group of doc.groups){if(!definitions.has(group.parameterGroup))throw Error('Unknown stepped configuration');const h=dimensions.height,prototype=[h,0,0,0,0,0,h,0,0,-h,0,0,...group.prototypeOrigin,1];for(const x of group.instances){const sign=x.halfTurn?-1:1,source=[sign,0,0,0,0,sign,0,0,0,0,1,0,...x.translation,0,1];instances.push({...x,id:'mainHall/sourceGroup/'+x.sourceGroup,prototype:group.prototype,parameterGroup:group.parameterGroup,transform:multiply(source,prototype),physicalName:null,physicalRole:null,physicalConnections:null,units:null,material:null,species:null,time:null});}}
 if(definitions.size!==8||instances.length!==16||new Set(instances.map(x=>x.id)).size!==16)throw Error('Stepped source scope changed');
 const children=instances.flatMap(parent=>[-1,1].map(sign=>({...parent,id:parent.id+'/half/'+(sign<0?'negative':'positive'),parentId:parent.id,sign,transform:multiply(parent.transform,[sign,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),physicalName:null,physicalConnections:null})));
 return{dimensions,definitions,instances,children,getMother:x=>definitions.get(x.parameterGroup),halfDomains(x){return definitions.get(x.parameterGroup).halfMother.domains().map(d=>({...d,position:(u,v)=>point(x.transform,d.position(x.sign<0?1-u:u,v))}));},domains(x){return definitions.get(x.parameterGroup).domains().map(d=>({...d,position:(u,v)=>point(x.transform,d.position(u,v))}));},complete:false};
}
export function bindSteppedRectanglesToHall(base,doc,sectionDoc){
 const study=openSteppedRectangles(doc,sectionDoc),missing=new Set(base.missingSourceGroups),added=new Map();
 for(const x of study.instances){if(!missing.has(x.sourceGroup))throw Error('Stepped source already represented');const mother=study.getMother(x),item={...x,name:null,motherRef:mother.id,regions:mother.regions,connections:null,compositionParent:null,representation:'two-reflected-stepped-halves',position:(q,r)=>point(x.transform,mother.position(q,r)),domains:()=>study.domains(x)};added.set(x.id,item);added.set(x.sourceGroup,item);}
 for(const x of study.children){const mother=study.getMother(x).halfMother;added.set(x.id,{...x,name:null,motherRef:mother.id,regions:mother.regions,compositionParent:x.parentId,connections:null,position:(q,r)=>point(x.transform,mother.position(q,r)),domains:()=>study.halfDomains(x)});}
 return{...base,ids:[...base.ids,...study.instances.map(x=>x.sourceGroup)],geometricChildIds:[...base.geometricChildIds,...study.children.map(x=>x.id)],missingSourceGroups:base.missingSourceGroups.filter(id=>!added.has(id)),get:id=>added.get(id)||base.get(id),steppedRectangleExtension:study,complete:false};
}
