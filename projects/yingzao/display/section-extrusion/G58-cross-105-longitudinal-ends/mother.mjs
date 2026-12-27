import {centralCrownRemainders} from '../G57-cross-105-crown-slots/mother.mjs';
import {packSectionDomains} from '../G13-ring-spans/mother.mjs';

function triangle(a,b,c){return [a,b,c,c];}
const mirrors=[-1,1];
const arc=[[0,0],[.093105,.541214],[.338696,1.03231],[.715747,1.43146]];

export function endTransitionCandidates({ends,y,farTongue,seats}){
  const [lo,mid,hi]=y;
  if(![lo,mid,hi,...ends.flat(),...farTongue,...seats.flat()].every(Number.isFinite)||!(lo<mid&&mid<hi))
    throw Error('中央下部纵材收头参数无效');
  const faces=[];
  for(const [origin,base,arcX,arcHead,hand] of ends){
    if(![-1,1].includes(hand)||arcHead<=0)throw Error('纵材收头参考架无效');
    const point=(d,y,z)=>[origin+hand*d,y,z+base];
    const centerTip=point(0,mid,4.703552);
    const leftTop=point(1.523548,lo,5.368103);
    const rightTop=point(1.523548,hi,5.368103);
    const raw=[triangle(leftTop,rightTop,centerTip),
      triangle(point(5.460164,lo,0),point(3.670792,mid,0),point(5.460164,hi,0))];
    for(const side of mirrors){
      const edge=side<0?lo:hi;
      const tip=point(1.523548,edge,5.368103);
      const crease=point(3.384495,edge,.715752);
      const inside=point(1.595123,mid,.715752);
      const sole=point(5.460164,edge,0);
      const foot=point(3.670792,mid,0);
      const orient=face=>side<0?face:face.reverse();

      // Keep the observed planar corner cycle: edge high, center high, center low, edge low.
      raw.push(orient([tip,centerTip,inside,crease]));
      raw.push(orient([crease,inside,foot,sole]));
    }
    for(let i=1;i<arc.length;i++){
      const [a,z]=arc[i-1],[b,t]=arc[i];
      raw.push([point(arcX+a,lo,5.368103+z),point(arcX+b,lo,5.368103+t),
                point(arcX+b,hi,5.368103+t),point(arcX+a,hi,5.368103+z)]);
    }
    const [d,h]=arc.at(-1);
    raw.push([point(arcX+d,lo,5.368103+h),point(arcX+d,lo,arcHead),
              point(arcX+d,hi,arcHead),point(arcX+d,hi,5.368103+h)]);
    faces.push(...raw.map(q=>hand>0?q:q.reverse()));
  }

  const [cap,wall,base,top]=farTongue;
  const gap=cap-wall;
  const middle=(lo+hi)/2;
  const outline=centralCrownRemainders({
    mouth:[lo+.35787,hi-.35787],outer:[lo,hi],top,bottom:base,
    tongue:[0,gap,middle-.715748,middle+.715748,.178937],
    openings:[],beds:[],
  });
  faces.push(...outline.map(q=>q.map(([x,y,z])=>[cap-x,y,z]).reverse()));
  for (const [a,b,c,d,z,sign] of seats) {
    const q=[[a,c,z],[b,c,z],[b,d,z],[a,d,z]];
    faces.push(sign>0?q:q.reverse());
  }
  return faces;
}

export async function crossingLongitudinalEndBatches(){
  const read=async path=>{
    const response=await fetch(new URL(path,import.meta.url));
    if(!response.ok)throw Error('中央下部纵材端部或原位读取失败');
    return response.json();
  };
  const [doc,seats]=await Promise.all([read('./ends.native.json'),read('../G26-cross-105-beds/beds.native.json')]);
  if(doc.schema!=='kaopu.001-cross-longitudinal-ends/1'||doc.sourceComplete!==false||
      !doc.selected.length||doc.instances.length!==52||seats.schema!=='kaopu.001-common-cross-beds/1'||seats.instances.length!==52)
    throw Error('中央下部纵材原生范围不一致');
  const all=endTransitionCandidates(doc.section);
  const faces=doc.selected.map(([i,turn])=>{
    if(!all[i]||![0,1,2,3].includes(turn))throw Error('纵材端部图域索引无效');
    return all[i].slice(turn).concat(all[i].slice(0,turn));
  });
  const mother=packSectionDomains(faces,faces.flat()),{rows,bounds}=mother,quads=faces.length;
  const carrierRows=new Float32Array(4096),selectors=new Float32Array(doc.instances.length*2);
  carrierRows.set(rows.flat());
  const id='source001/common-cross-longitudinal-ends',seen=new Set(),poses=new Map(seats.instances.map(item=>[item.sourceGroup,item]));
  const placements=[];
  const records=doc.instances.map(({sourceGroup,sourcePrototype,sourceResidual,priorOverlap},i)=>{
    const frame=poses.get(sourceGroup);
    if(seen.has(sourceGroup)||![105,233].includes(sourcePrototype)||frame?.sourcePrototype!==sourcePrototype
       ||frame.pose.length!==16||!frame.pose.every(Number.isFinite)
       ||!(sourceResidual>=0&&sourceResidual<.00145978516)
       ||priorOverlap.length!==2||priorOverlap.some(v=>!(v>=0&&v<.0001))) {
      throw Error('中央下部纵材原位或定向证据不一致');
    }
    seen.add(sourceGroup);
    placements.push(frame.pose);
    selectors.set([0,quads],i*2);
    return {id:`source001/${sourceGroup}/common-cross-longitudinal-ends`,sourceGroup,sourcePrototype,
      sourceComplete:false,physicalConnections:null,materialVolume:null};
  });
  return {key:id,kind:'commonCrossingLongitudinalEnds',label:'中央下部纵材收头与承面 · 局部',carrier:true,
    definitions:[{id,offset:0,rows,mother,quads,bounds,regions:null}],
    placements,sourceGroups:records.map(r=>r.id),parentSourceGroups:records.map(r=>r.sourceGroup),
    instanceBounds:records.map(()=>bounds),surfaceQuads:records.map(()=>quads),instanceRecords:records,
    uiEntries:[{first:0,key:id,label:'来源同形族 105、233',instances:52}],carrierRows,selectors,
    usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:quads*6};
}
