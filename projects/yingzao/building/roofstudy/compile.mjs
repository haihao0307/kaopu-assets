import {frameMother} from '../frames/mother.mjs';
import {compilePavilion} from '../pavilion27/mother.mjs';

const I=[[1,0,0],[0,1,0],[0,0,1]],check=(ok,reason)=>{if(!ok)throw Error(reason)};
const move=([x,y,z],A)=>A[0].map((a,i)=>x*a+y*A[1][i]+z*A[2][i]);
const times=(A,B)=>A.map(row=>move(row,B));
const minus=(p,v)=>p.map((x,j)=>x-v[j]);

// Inverse of the measured row-vector map into the common 27-2 source.
// The isolated double member at 27-3 had a second map before storage.
function restore(doc,member,separate=false){
  if(!doc.inverse)return member;
  let {axes,origin}=member;
  if(separate){
    const {translationAfterMirror:v,mirrorAfterRotation:m}=doc.inverse.positionedSeparately;
    const flip=row=>row.map((x,j)=>x*m[j]);
    origin=flip(minus(origin,v));axes=axes.map(flip);
  }
  const a=doc.inverse.rotationZ*Math.PI/180,s=Math.sin(a),c=Math.cos(a),M=[[c,-s,0],[s,c,0],[0,0,1]];
  return {...member,axes:times(axes,M),origin:move(minus(origin,doc.inverse.translation),M)};
}
function foldProgram(doc,table,add){
  let first=0;
  function emit(k,count,role,origin,basis=I,scale=1,group,slot){
    const s=table.stocks[k],axes=times(s.matrix||I,basis).map(a=>a.map(x=>x*scale));
    add({stock:k,role,origin,axes,group,slot,ranges:[[first,first+count]],stage:4,fiber:s.stock.fiber});
    first+=count;
  }
  check(doc.bracket.length===80&&doc.run.length===6&&doc.pitch>0,'图 26 排列的间距或项数无效');
  for(const pass of [1,-1]){
    const mirror=([x,y,z])=>[pass*x,y,z];
    doc.bracket.forEach(([k,n,r,x,y,z,...b],slot)=>{
      const A=[b.slice(0,3),b.slice(3,6),b.slice(6,9)].map(mirror);
      emit(k,n,r,[doc.mirrorX+pass*(x-doc.mirrorX),y,z],A,b[9],pass===1?'east':'west',slot);
    });
  }
  doc.run.forEach(([y,z],j)=>emit(34,92,7,[doc.mirrorX-j*doc.pitch,y,z],I,1,'round',j));
  for(const [k,n,...origin]of doc.detached)emit(k,n,k===34?7:5,origin,I,1,k===34?'detached':'diagram',k);
}
function pavilionProgram(doc,pavilion,add){
  const original=compilePavilion(pavilion);
  if(doc.sheet)add({stock:58,role:5,origin:[0,0,0],axes:I,stage:4,fiber:0,ranges:[[0,2]],group:'sheet'});
  const emit=(m,ranges,separate)=>{
    const mapped=restore(doc,m,separate);
    const group=separate?'isolated':m.role===14?'tip':m.role===17?'hips':['feet','posts','brackets','rails','top'][m.stage];
    add({...mapped,parentID:m.id,group,separate,ranges},original.stocks[m.stock]);
  };
  if(doc.parts){
    for(const [id,ranges,separate]of doc.parts)emit(original.members[id],ranges,separate);
  }else for(const [j,m]of original.members.entries()){
    const end=original.members[j+1]?.firstRecord??56112;
    emit(m,doc.ranges?.[j]||[[m.firstRecord,end]],false);
  }
}
export function compileRoof(table,pavilion,id){
  check(table.schema==='kaopu.yingzao.roof/1','举折数据版本无效');
  const doc=table.plates[id],fold=id==='26',raw=fold?table.stocks:pavilion.stocks.map(stock=>({stock}));
  if(doc.sheet)raw.push({stock:doc.sheet});
  const rank=doc.priority||table.plates[doc.use].priority,stocks=new Map(),entries=[],runs=[];
  function add(m,resolved){
    const j=entries.length,k=m.stock;
    if(!stocks.has(k))stocks.set(k,resolved||frameMother(raw[k].stock));
    check(Number.isInteger(rank[j])&&rank[j]>=0&&rank[j]<8,'着色归属无效');
    check(m.origin.every(Number.isFinite)&&m.axes.flat().every(Number.isFinite)&&[0,1,2].includes(m.fiber),'构件变换或材料方向无效');
    const grainID=m.parentID??(fold?2000+j:2500);
    // Keep the same seed on a shared member, even on the isolated 27-3.
    const seed=(Math.imul(24027+grainID,0x9e3779b1)>>>8);
    const tag=((grainID&65280)<<8)|((128+rank[j])<<8)|(grainID&255);
    entries.push({...m,id:j,seed:tag,materialSeed:seed,stone:-1e7});
    runs.push(...m.ranges);
  }
  if(fold)foldProgram(doc,table,add);else pavilionProgram(doc,pavilion,add);
  let cursor=0;
  for(const [a,b]of runs.sort(([a],[b])=>a-b)){
    check(cursor===a&&b>a,'源记录交叠或缺失');cursor=b;
  }
  check(cursor===doc.records&&rank.length===entries.length&&entries.length===doc.summary.members,'构架身份与原始记录不符');
  return {entries,stocks,members:entries,upload:{stocks:raw}};
}
export function roofSeed(shader){
  const marker='uint identity=uVariant==0u?vWoodSeed:hallMix(vWoodSeed^uVariant);';
  check(shader.includes(marker),'Wood V26 入口已变更');
  return shader.replace(marker,`uint keyID=(vWoodSeed&255u)|((vWoodSeed>>8u)&65280u);
    uint stable=((24027u+keyID)*0x9e3779b1u)>>8u;
    uint identity=uVariant==0u?stable:hallMix(stable^uVariant);`);
}
