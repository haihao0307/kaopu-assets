import {readSections} from '../G04-roof-spans/mother.mjs';

export function readDiagonal219Batch(doc) {
  if(doc.schema!=='kaopu.001-diagonal-array-219/1'||doc.sourceComplete!==true||
     doc.profile.length!==8||doc.length!==1||doc.instances.length!==96) {
    throw new Error('Invalid 219 octagonal array document');
  }
  const seed={schema:'kaopu.001-repeated-roof-section/1',tolerance:.00145978516,
    definitions:[{sourcePrototype:219,outline:doc.profile,depth:doc.length,instances:[]}]};
  const [model]=readSections(seed);
  const [{mother,quads,bounds}]=model.definitions;
  const id='source001/diagonal-array-219';
  const selectors=new Float32Array(2*doc.instances.length);
  const seen=new Set();
  const records=doc.instances.map(({sourceGroup,segment,transform,sourceFaceResidual},i)=>{
    const instanceId='source001/'+sourceGroup+'/diagonal-array/'+segment;
    if(![2058,2059,8431,8432].includes(sourceGroup)||!Number.isInteger(segment)||segment<0||segment>=24||
        seen.has(instanceId)||transform.length!==16||!transform.every(Number.isFinite)||
        !(sourceFaceResidual>=0&&sourceFaceResidual<.00145978516)){
      throw new Error('Invalid family 219 source pose');
    }
    seen.add(instanceId);
    selectors.set([0,quads],2*i);
    return {id:instanceId,sourceGroup,sourceComplete:true,physicalConnections:null,materialVolume:null};
  });
  const placements=doc.instances.map(p=>p.transform);
  return {...model,key:id,kind:'diagonalArray219',label:'219 族斜向成排八边构件',
    definitions:[{id,offset:0,rows:mother.rows,quads,bounds,mother,regions:mother.regions}],placements,
    sourceGroups:records.map(r=>r.id),parentSourceGroups:records.map(r=>r.sourceGroup),instanceRecords:records,
    instanceBounds:placements.map(()=>bounds),surfaceQuads:placements.map(()=>quads),
    uiEntries:[{first:0,key:id,label:'来源同形族 219',instances:96}],selectors};
}

export async function diagonal219Batch() {
  const response=await fetch(new URL('./array.native.json',import.meta.url));
  if(!response.ok)throw new Error('219 族斜向成排八边构件读取失败');
  return readDiagonal219Batch(await response.json());
}
