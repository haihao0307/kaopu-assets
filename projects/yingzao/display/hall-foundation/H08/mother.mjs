import {RectanglePatch} from '../../hall-footprint/H05/mother.mjs';import {point,matrix} from '../../../r19/frame.mjs';
// Orthogonal attachment intervals are generated from the retained shared layout.
// They do not describe physical stone members or infer a closed material volume.
export function openInsetBoundary(doc,footprint,stepDoc,{allowCandidate=false,closeNotches=false}={}){
 if(doc.schema!=='kaopu.source-inset-layer-boundary/1'||(!allowCandidate&&doc.status!=='source subset area and winding checked'))throw Error('Unverified inset boundary');
 if(footprint.schema!=='kaopu.source-rectangular-footprint/1'||stepDoc.schema!=='kaopu.source-repeated-open-steps/1')throw Error('Boundary dependency schema changed');
 const a=doc.parameters,S=stepDoc.parameters,F=footprint.dimensionGroups.find(x=>x.id==='footprint/main'),P=footprint.dimensionGroups.find(x=>x.id==='footprint/pad'),L=footprint.layout,rise=S.rise;
 if(!Object.values(a).every(x=>Number.isFinite(x)&&x>0)||L.frontCount!==3)throw Error('Invalid inset layer ratios');
 const inset=a.insetRise*rise,W=F.width-2*inset,D=F.depth-2*inset,w=P.width-2*inset,d=P.depth,spacing=L.frontSpacing,back=L.backOffsetX,low=a.lowerLayerRise*rise,upper=S.bottomAboveFootprint+(S.count+a.landingExtraRise)*rise,wall=upper-a.upperBandRise*rise;
 if(!(W>2*spacing+w&&D>0&&w>0&&low>0&&wall>low&&upper>wall))throw Error('Invalid orthogonal boundary order');
 const parameters={W,D,w,d,spacing,back,low,wall,upper},caps=[{key:'main',x:0,y:0,width:W,depth:D},...Array.from({length:3},(_,i)=>({key:'front/'+i,x:(i-1)*spacing,y:-(D+d)/2,width:w,depth:d})),{key:'back',x:back,y:(D+d)/2,width:w,depth:d}];
 const domains=[],specs=[],rect=(key,width,depth,base,U,V)=>{const m=RectanglePatch({id:key,width,depth}),q=m.domains()[0];specs.push({key,width,depth,base,U,V});domains.push({id:key,position:(u,v)=>{const p=q.position(u,v);return base.map((x,k)=>x+U[k]*(p[0]+width/2)+V[k]*(p[1]+depth/2));}});};
 for(const c of caps)rect('lower-interface/'+c.key,c.width,c.depth,[c.x-c.width/2,c.y-c.depth/2,low],[1,0,0],[0,1,0]);
 const edge=(key,A,B,z0,z1)=>{const dx=B[0]-A[0],dy=B[1]-A[1],length=Math.hypot(dx,dy);rect(key,length,z1-z0,[A[0],A[1],z0],[dx/length,dy/length,0],[0,0,1]);};
 const xmin=-W/2,xmax=W/2,ymin=-D/2,ymax=D/2;
 edge('lower-wall/left',[xmin,ymax],[xmin,ymin],0,low);edge('lower-wall/right',[xmax,ymin],[xmax,ymax],0,low);
 const front=caps.filter(x=>x.key.startsWith('front/')).map(x=>[x.x-w/2,x.x+w/2]),rear=[back-w/2,back+w/2];
 const gaps=(intervals)=>{let at=xmin;const out=[];for(const[a,b]of intervals){out.push([at,a]);at=b;}out.push([at,xmax]);return out;};
 for(const[a,b]of closeNotches?[[xmin,xmax]]:gaps(front))edge('lower-wall/front-gap/'+a,[a,ymin],[b,ymin],0,low);
 for(const[a,b]of closeNotches?[[xmin,xmax]]:gaps([rear]))edge('lower-wall/back-gap/'+a,[b,ymax],[a,ymax],0,low);
 for(const c of caps.slice(1)){const a=c.x-w/2,b=c.x+w/2;if(c.y<0){edge('lower-wall/'+c.key+'/outer',[a,ymin-d],[b,ymin-d],0,low);edge('lower-wall/'+c.key+'/left',[a,ymin],[a,ymin-d],0,low);edge('lower-wall/'+c.key+'/right',[b,ymin-d],[b,ymin],0,low);}else{edge('lower-wall/back/outer',[b,ymax+d],[a,ymax+d],0,low);edge('lower-wall/back/left',[a,ymax+d],[a,ymax],0,low);edge('lower-wall/back/right',[b,ymax],[b,ymax+d],0,low);}}
 for(const[key,A,B]of[['left',[xmin,ymax],[xmin,ymin]],['right',[xmax,ymin],[xmax,ymax]],['front',[xmin,ymin],[xmax,ymin]],['back',[xmax,ymax],[xmin,ymax]]])edge('middle-wall/'+key,A,B,low,wall);
 rect('upper-plane',W,D,[xmin,ymin,upper],[1,0,0],[0,1,0]);
 const id='mainHall/sourceGroup/165/inset-layer-boundary',transform=matrix(L.origin),mother={id:'basic.rectangular-layer-boundary-with-attachment-intervals/1',parameters,regions:null,materialVolume:null,position(){throw Error('Source subset only; material volume unasserted');},domains:()=>domains,bounds:{min:[xmin,ymin-d,0],max:[xmax,ymax+d,upper]}};
 const instance={id,parentId:'mainHall/sourceGroup/165',sourceGroup:165,sourceComplete:false,mother,parameterGroup:'source165/inset-layer-boundary',transform,physicalName:null,physicalRole:null,physicalConnections:null,materialVolume:null,material:null,time:null,units:null};
 return{mother,instance,caps,specs,sourceDomains:()=>domains.map(d=>({...d,position:(u,v)=>point(transform,d.position(u,v))})),complete:false};
}
