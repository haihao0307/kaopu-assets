import {openInsetBoundary} from '../../hall-foundation/H08/mother.mjs';
import {plinthCarrierType} from '../G01-feet/plinth.mjs';

const unitFaces=[
  [[0,0,0],[0,0,1],[0,1,1],[0,1,0]],[[1,0,0],[1,1,0],[1,1,1],[1,0,1]],
  [[0,0,0],[1,0,0],[1,0,1],[0,0,1]],[[0,1,0],[0,1,1],[1,1,1],[1,1,0]],
  [[0,0,0],[0,1,0],[1,1,0],[1,0,0]],[[0,0,1],[1,0,1],[1,1,1],[0,1,1]],
];
const axes=['along-x','along-y','corner'];
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const documentPaths=[
  '../../hall-footprint/H05/footprint.native.json',
  '../../hall-foundation/H07/steps.native.json',
  '../../hall-foundation/H08/envelope.native.json',
  './course.native.json',
];

function restrictedBox(size,hiddenFaces) {
  const charts=unitFaces.filter((_,i)=>!hiddenFaces.includes(i)).map(quad=>
    quad.map(point=>point.map((x,i)=>x*size[i])));
  return {
    bounds:{min:[0,0,0],max:size},regions:null,
    position(){throw new Error('Partial foundation source boundary');},
    domains:()=>charts.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)})),
    rows:[[plinthCarrierType,0,0,0],...charts.flatMap(([a,b,c,d])=>[
      [...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d],
    ])],
  };
}

export function readFoundationCourse(footprint,steps,inset,course) {
  if(course.schema!=='kaopu.001-foundation-upper-course/1'||!(course.pitch>0&&Number.isFinite(course.pitch))) {
    throw new Error('台基上层转角形参有误');
  }
  const {W,D,upper}=openInsetBoundary(inset,footprint,steps).mother.parameters;
  const {pitch}=course,{origin}=footprint.layout;
  const b={key:'source001/foundation-upper-course',kind:'foundationUpperCourse',label:'台基上层转角',carrier:true,
    definitions:[],placements:[],sourceGroups:[],parentSourceGroups:[],instanceBounds:[],
    surfaceQuads:[],uiEntries:[],instanceRecords:[]};
  const selectors=[],rows=[];
  for(const sx of [-1,1])for(const sy of [-1,1])for(const [axis,role] of axes.entries()) {
    const size=(axis===0?[6,4,1.2]:axis===1?[4,6,1.2]:[4,4,1.6]).map(d=>d*pitch);
    const hiddenFaces=[5];
    if(axis!==0)hiddenFaces.push(sx<0?0:1);
    if(axis!==1)hiddenFaces.push(sy<0?2:3);
    const mother=restrictedBox(size,hiddenFaces);
    const key=`${sx}/${sy}/${role}`,offset=rows.length;
    const quads=mother.domains().length,count=axis<2?4:1;
    b.definitions.push({id:key,offset,rows:mother.rows,mother,quads,bounds:mother.bounds,regions:null});
    b.uiEntries.push({first:b.placements.length,key,label:role,instances:count});
    rows.push(...mother.rows);
    for(let i=0;i<count;i++){
      const dx=axis===0?(4+6*i)*pitch:0, dy=axis===1?(4+6*i)*pitch:0;
      const min=[
        origin[0]+sx*(W/2-dx)-(sx>0?size[0]:0),
        origin[1]+sy*(D/2-dy)-(sy>0?size[1]:0),
        origin[2]+upper-size[2],
      ];
      const id=`source001/165/course/${key}/${i}`;
      b.placements.push([1,0,0,0,0,1,0,0,0,0,1,0,...min,1]);
      b.sourceGroups.push(id);
      b.parentSourceGroups.push(165);
      b.instanceBounds.push(mother.bounds);
      b.surfaceQuads.push(quads);
      b.instanceRecords.push({id,sourceGroup:165,sourceComplete:false,physicalConnections:null,materialVolume:null});
      selectors.push(offset,quads);
    }
  }
  b.selectors=new Float32Array(selectors);
  b.carrierRows=new Float32Array(4096);
  b.carrierRows.set(rows.flat());
  b.usedDefinitionRows=rows.length;
  b.definitionVariableBytes=rows.length*16;
  b.vertexCapacity=6*Math.max(...b.surfaceQuads);
  return b;
}

export async function foundationCourseBatch() {
  const docs=await Promise.all(documentPaths.map(async path=>{
    const reply=await fetch(new URL(path,import.meta.url));
    if(!reply.ok)throw new Error('台基上层转角依赖不可读 '+path);
    return reply.json();
  }));
  return readFoundationCourse(...docs);
}
