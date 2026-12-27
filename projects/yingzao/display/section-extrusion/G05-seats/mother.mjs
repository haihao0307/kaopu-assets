import {longBeamCarrierType} from '../F01-long/mother.mjs';

const lerp=(a,b,t)=>a+(b-a)*t;
const inRect=(r,x,y)=>x>r[0]&&x<r[1]&&y>r[2]&&y<r[3];

function grid(rects, slots) {
  const lines=axis=>[...new Set([...rects,...slots].flatMap(r=>r.slice(axis*2,axis*2+2)))].sort((a,b)=>a-b);
  return [lines(0),lines(1)];
}

function reliefDomains({unit,arms,relief}) {
  const [,width,,length]=arms[0], {runStart,rise}=relief;
  const y0=2, y1=7, faces=[];
  const add=(a,b,c,d)=>faces.push([a,b,c,d]);
  const stations=[[0,1],[.756,.870],[1.44234,.52688],[2,0]];
  for(let i=0;i<3;i++){
    const [z,d]=stations[i], [h,e]=stations[i+1];
    add([d,d,z],[d,length-d,z],[e,e,h],[e,length-e,h]);
    add([width-d,d,z],[d,d,z],[width-e,e,h],[e,e,h]);
    add([d,length-d,z],[width-d,length-d,z],[e,length-e,h],[width-e,length-e,h]);
    for(const [a,b,c,k] of [[d,y0,e,y0],[y1,length-d,y1,length-e]])
      add([width-d,b,z],[width-d,a,z],[width-e,k,h],[width-e,c,h]);
  }
  add([0,0,2],[0,length,2],[0,0,3],[0,length,3]);
  add([width,0,2],[0,0,2],[width,0,3],[0,0,3]);
  add([0,length,2],[width,length,2],[0,length,3],[width,length,3]);
  for(const [a,b,z] of [[0,y0,2],[y0,y1,rise],[y1,length,2]])
    add([width,b,z],[width,a,z],[width,b,3],[width,a,3]);
  for(const [a,b,x] of [[1,y0,width-1],[y0,y1,runStart],[y1,length-1,width-1]])
    add([1,a,0],[x,a,0],[1,b,0],[x,b,0]);
  add([width,0,3],[0,0,3],[width,length,3],[0,length,3]);
  add([runStart,y0,0],[width,y0,rise],[runStart,y1,0],[width,y1,rise]);
  const rim=[[width-1,0],[width-.87,.756],[width-.52688,1.44234],[width,2],[width,rise]];
  for(const [j,k] of [[y0,0],[y1,1]])for(let i=0;i<rim.length-1;i++){
    const a=[runStart,j,0], b=[rim[i][0],j,rim[i][1]], c=[rim[i+1][0],j,rim[i+1][1]];
    if(k)add(a,c,b,b);else add(a,b,c,c);
  }
  return faces.map(([a,b,c,d])=>[b,a,d,c].map(v=>v.map(x=>x*unit)));
}

function armDomains(p) {
  const {unit,arms,slots,height=5}=p;
  const faces=[];
  const add=(a,b,c,d)=>faces.push([a,b,c,d]);
  const inside=(rects,x,y)=>rects.some(r=>inRect(r,x,y));
  const footprint=(x,y)=>inside(arms,x,y);
  const recess=(x,y)=>inside(slots,x,y);
  const ring=inset=>arms.map(r=>r.map((v,i)=>v+(i%2?-inset:inset)));
  // The source has three planar intervals along a single rounded seat shoulder.
  const stations=[[0,1],[.756,.870],[1.44234,.52688],[2,0]];
  for(let i=0;i<stations.length-1;i++){
    const [z0,t0]=stations[i], [z1,t1]=stations[i+1];
    const mid=(t0+t1)/2, at=ring(mid);
    const [xs,ys]=grid(at,[]);
    const trace=(v,k)=> {
      const q=at.flatMap((r,i)=>[2*k,2*k+1].map(j=>[r[j],arms[i][j],j%2?-1:1])).find(a=>a[0]===v);
      return z=>q[1]+q[2]*(z?t1:t0);
    };
    for(const [k,aa,bb] of [[0,xs,ys],[1,ys,xs]]) for(let a=0;a<aa.length;a++){
      const s=aa[a], x0=trace(s,k);
      const left=(s+(aa[a-1]??s-2))/2,right=(s+(aa[a+1]??s+2))/2;
      for(let b=0;b<bb.length-1;b++){
        const v=(bb[b]+bb[b+1])/2;
        const hit=w=>k?inside(at,v,w):inside(at,w,v);
        if(hit(left)===hit(right))continue;
        const lo=trace(bb[b],1-k), hi=trace(bb[b+1],1-k);
        const q=(w,z)=>k?[w(z),x0(z),z?z1:z0]:[x0(z),w(z),z?z1:z0];
        const vertices=[q(lo,0),q(hi,0),q(lo,1),q(hi,1)];
        if(hit(left)!==Boolean(k))add(...vertices);else add(vertices[1],vertices[0],vertices[3],vertices[2]);
      }
    }
  }
  const bottom=ring(1);
  const [xs,ys]=grid(arms,slots);
  for(const [z0,z1,cover] of (slots.length ? [[2,3,footprint],[3,height,(x,y)=>footprint(x,y)&&!recess(x,y)]] : [[2,height,footprint]]))
    for(const [k,aa,bb] of [[0,xs,ys],[1,ys,xs]])for(let a=0;a<aa.length;a++)for(let b=0;b<bb.length-1;b++){
      const s=aa[a],v=(bb[b]+bb[b+1])/2;
      const left=(s+(aa[a-1]??s-2))/2,right=(s+(aa[a+1]??s+2))/2;
      const hit=w=>k?cover(v,w):cover(w,v);
      if(hit(left)===hit(right))continue;
      const q=(w,z)=>k?[w,s,z]:[s,w,z];
      if(hit(left)!==Boolean(k))add(q(bb[b],z0),q(bb[b+1],z0),q(bb[b],z1),q(bb[b+1],z1));
      else add(q(bb[b+1],z0),q(bb[b],z0),q(bb[b+1],z1),q(bb[b],z1));
    }
  const cap=(z,axes,predicate,up)=>{
    const [xx,yy]=axes;
    for(let i=0;i<xx.length-1;i++)for(let j=0;j<yy.length-1;j++){
      const a=xx[i],b=xx[i+1],c=yy[j],d=yy[j+1];
      if(!predicate((a+b)/2,(c+d)/2))continue;
      if(up)add([a,c,z],[b,c,z],[a,d,z],[b,d,z]);
      else add([b,c,z],[a,c,z],[b,d,z],[a,d,z]);
    }
  };
  cap(0,grid(bottom,[]),(x,y)=>inside(bottom,x,y),false);
  if(slots.length)cap(3,[xs,ys],(x,y)=>footprint(x,y)&&recess(x,y),true);
  cap(height,[xs,ys],(x,y)=>footprint(x,y)&&!recess(x,y),true);
  return faces.map(q=>q.map(v=>v.map(x=>x*unit)));
}

export function SeatMother(p) {
  const {unit,arms,slots,height=5}=p;
  const quads=p.relief?reliefDomains(p):arms.flatMap((arm,i)=>armDomains({unit,arms:[arm],slots:slots[i]?[slots[i]]:[],height}));
  const xs=arms.flatMap(r=>r.slice(0,2)).sort((a,b)=>a-b);
  const ys=arms.flatMap(r=>r.slice(2,4)).sort((a,b)=>a-b);
  const rows=[[longBeamCarrierType,0,0,0],...quads.flatMap(([a,b,c,d])=>[
    [...a,b[0]],[b[1],b[2],d[0],d[1]],[d[2],...c],
  ])];
  return {quads,rows,regions:null,bounds:{min:[0,0,0],max:[xs.at(-1)*unit,ys.at(-1)*unit,height*unit]},
    position(){throw new RangeError('No material-domain map')},
    domains:()=>quads.map(([a,b,c,d])=>({position:(u,v)=>a.map((x,i)=>lerp(lerp(x,b[i],u),lerp(c[i],d[i],u),v))})),
  };
}

export function readSeatBatches(doc) {
  if(doc.schema!=='kaopu.001.tapered-seat/1')throw new Error('Invalid two-arm seat document');
  const seen=new Set();
  return doc.definitions.map((def)=>{
    const mother=SeatMother(def.parameters),{rows,bounds}=mother;
    const quads=mother.quads.length,id='source001/tapered-seat/'+def.sourcePrototype;
    if(rows.length>1024)throw new Error('Seat definitions exceed carrier capacity');
    const batch={
      key:id,kind:'taperedSeat',label:'双臂收分与矩形座',carrier:true,
      definitions:[{id,offset:0,rows,quads,bounds,mother,regions:null}],
      placements:[],sourceGroups:[],parentSourceGroups:[],instanceBounds:[],surfaceQuads:[],
      uiEntries:[{first:0,key:id,label:'来源同形族 '+def.sourcePrototype,instances:def.instances.length}],
      instanceRecords:[],usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,
      vertexCapacity:quads*6,carrierRows:new Float32Array(4096),selectors:new Float32Array(def.instances.length*2),
    };
    batch.carrierRows.set(rows.flat());
    for(const [i,{sourceGroup,transform,sourceFaceResidual}] of def.instances.entries()){
      if(seen.has(sourceGroup)||!Number.isInteger(sourceGroup)||!(sourceFaceResidual>=0&&sourceFaceResidual<=doc.tolerance)
          ||transform.length!==16||!transform.every(Number.isFinite))throw new Error('Invalid tapered seat instance');
      seen.add(sourceGroup);
      batch.placements.push(transform);
      batch.sourceGroups.push(sourceGroup);
      batch.parentSourceGroups.push(sourceGroup);
      batch.instanceBounds.push(bounds);
      batch.surfaceQuads.push(quads);
      batch.instanceRecords.push({id:'source001/'+sourceGroup,sourceGroup,sourcePrototype:def.sourcePrototype,
        sourceComplete:true,physicalConnections:null,materialVolume:null});
      batch.selectors.set([0,quads],i*2);
    }
    return batch;
  });
}

export async function seatBatches(){
  const response=await fetch(new URL('./seats.native.json',import.meta.url));
  if(!response.ok)throw new Error('双臂座截面读取失败');
  return readSeatBatches(await response.json());
}

export async function singleSeatBatches(){
  const response=await fetch(new URL('./single-seats.native.json',import.meta.url));
  if(!response.ok)throw new Error('单臂座截面读取失败');
  return readSeatBatches(await response.json());
}

export async function reliefSeatBatches(){
  const response=await fetch(new URL('./relief-seats.native.json',import.meta.url));
  if(!response.ok)throw new Error('斜底退口截面读取失败');
  return readSeatBatches(await response.json());
}
