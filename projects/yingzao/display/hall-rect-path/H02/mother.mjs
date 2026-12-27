import {LongitudinalMother} from '../../../r90/mother.mjs';
import {MiteredPath} from '../../../r110/mother.mjs';
import {BasicDomains} from '../../../r19/basic-domains.mjs';
import {point} from '../../../r19/frame.mjs';
import {multiply} from '../../../r55/mother.mjs';

export function rectanglePathControls(rule, p) {
  const {middleRun: a, middleRise: h, headCut, tailCut} = rule;
  if(Object.keys(p).sort().join(',')!=='headLateral,headRise,headRun,tailRise,tailRun')throw Error('Unknown source path variables');
  if (![a,h,headCut,tailCut,...Object.values(p)].every(Number.isFinite) || a<=0 || h<=0 || p.headRun<=a || p.tailRun<=a) throw Error('Invalid source path controls');
  const path=[[-p.headRun,p.headRise,p.headLateral],[-a,h,0],[0,0,0],[a,h,0],[p.tailRun,p.tailRise,0]];
  const first=Math.atan2(h-p.headRise,p.headRun-a),last=Math.atan2(p.tailRise-h,p.tailRun-a);
  // Auxiliary continuation directions construct the two observed oblique end frames.
  // They are mathematical controls, not extra material spans or construction members.
  const before=2*headCut-first,after=2*tailCut-last;
  const ghost=[path[0][0]-Math.cos(before),path[0][1]-Math.sin(before)];
  const xy=[ghost,...path.map(v=>v.slice(0,2)),[path[4][0]+Math.cos(after),path[4][1]+Math.sin(after)]];
  return {path,ghost,framePath:xy.map(v=>v.map((x,k)=>x-ghost[k]))};
}

export function ProjectedRectanglePath(dimensions, rule, parameters) {
  const depth=dimensions.depth/dimensions.height;
  const base=LongitudinalMother({profile:'straight',length:1,height:1,depth});
  const controls=rectanglePathControls(rule,parameters),frame=MiteredPath({radius:1,sides:8},{path:controls.framePath,roll:0}),frameDomains=frame.domains();
  const offsets=controls.path.map((_,i)=>{
    const j=i+1,p=frameDomains[j*8+1].position(0,0);
    return p.slice(0,2).map((x,k)=>x-controls.framePath[j][k]);
  });
  function deform(q,region) {
    if (!Number.isInteger(region)||region<0||region>=4) throw RangeError('Unknown source path region');
    const v=base.position(q),t=v[0]+.5,y=v[1]-.5,a=controls.path[region],b=controls.path[region+1],A=offsets[region],B=offsets[region+1];
    return [a[0]+(b[0]-a[0])*t+y*(A[0]+(B[0]-A[0])*t),
      a[1]+(b[1]-a[1])*t+y*(A[1]+(B[1]-A[1])*t),a[2]+(b[2]-a[2])*t+v[2]];
  }
  const box=BasicDomains('box',{size:[1,1,depth]}),toQ=p=>[p[0]+.5,p[1]+.5,p[2]/depth+.5];
  const domains=()=>[...Array.from({length:16},(_,i)=>({region:Math.floor(i/4),face:2+i%4})),{region:0,face:0},{region:3,face:1}].map(d=>({...d,id:'span/'+d.region+'/face/'+d.face,kind:'closed-rectangular-path-boundary',position:(u,v)=>deform(toQ(box[d.face].position(u,v)),d.region)}));
  const bounds={min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]};
  for(let i=0;i<5;i++)for(const side of[-.5,.5])for(const w of[-depth/2,depth/2]){
    const c=controls.path[i],a=offsets[i],p=[c[0]+side*a[0],c[1]+side*a[1],c[2]+w];
    p.forEach((x,k)=>{bounds.min[k]=Math.min(bounds.min[k],x);bounds.max[k]=Math.max(bounds.max[k],x)});
  }
  return {id:'projected-rectangular-path/1',dimensions,rule,parameters,controls,offsets,bounds,
    regions:[0,1,2,3],baseMother:base,frameMother:frame.id,boundaryMother:'basic.box/1',
    position:deform,domains,units:null,physicalName:null,physicalConnections:null,
    auxiliarySpansDisplayed:false,contract:'closed constant rectangle along a projected miter frame and a measured linear lateral datum; internal span interfaces are not exterior faces'};
}

export function openRectanglePaths(doc, sectionDoc) {
  if(doc.schema!=='kaopu.source-rectangle-path/1'||doc.status!=='source faces area and winding checked')throw Error('Unverified source rectangular paths');
  const row=sectionDoc.parameterGroups.find(p=>p.id===doc.sectionBinding.parameterGroup);
  if(!row||doc.sectionBinding.document!=='display/hall-cells/H01/cells.native.json')throw Error('Retained section dimensions unavailable');
  const dimensions=row.parameters,definitions=new Map(doc.parameterGroups.map(p=>[p.id,ProjectedRectanglePath(dimensions,doc.sharedRule,p.parameters)])),instances=[];
  for(const group of doc.groups){
    if(!definitions.has(group.parameterGroup))throw Error('Unknown source path variables');
    const s=dimensions.height,o=group.prototypeOrigin,prototype=[0,s,0,0,0,0,s,0,s,0,0,0,...o,1];
    for(const x of group.instances){
      const source=[x.mirrorX?-1:1,0,0,0,0,1,0,0,0,0,1,0,x.translateX,0,0,1];
      instances.push({...x,id:'mainHall/sourceGroup/'+x.sourceGroup,parameterGroup:group.parameterGroup,
        transform:multiply(source,prototype),sourceTransform:source,prototype:group.prototype,
        boundaryWinding:x.mirrorX?-1:1,physicalName:null,physicalRole:null,physicalConnections:null,
        material:null,species:null,time:null,units:null});
    }
  }
  if(definitions.size!==5||instances.length!==10||new Set(instances.map(x=>x.id)).size!==10)throw Error('Source rectangular path scope changed');
  return {dimensions,definitions,instances,getMother:x=>definitions.get(x.parameterGroup),
    domains(x){return definitions.get(x.parameterGroup).domains().map(d=>({...d,position:(u,v)=>point(x.transform,d.position(x.boundaryWinding<0?1-u:u,v))}));},complete:false};
}

export function bindRectanglePathsToHall(base,doc,sectionDoc){
  const study=openRectanglePaths(doc,sectionDoc),missing=new Set(base.missingSourceGroups),added=new Map();
  for(const x of study.instances){if(!missing.has(x.sourceGroup))throw Error('Source rectangular path already represented');const mother=study.getMother(x);const item={...x,motherRef:mother.id,name:null,regions:mother.regions,connections:null,compositionParent:null,
    representation:'closed-rectangular-path',position:(q,r)=>point(x.transform,mother.position(q,r)),domains:()=>study.domains(x)};added.set(x.sourceGroup,item);added.set(x.id,item);}
  return{...base,ids:[...base.ids,...study.instances.map(x=>x.sourceGroup)],missingSourceGroups:base.missingSourceGroups.filter(id=>!added.has(id)),get(id){return added.get(id)||base.get(id)},rectanglePathExtension:study,complete:false};
}
