export const coreCarrierType = 43;
export const coreGLSL = `
vec3 coreSurface(int base,int face,vec2 uv){
  vec4 row=valueAt(base);
  float x=(face==1||face==2?1.-uv.x:uv.x)*row.y;
  if(face<2)return vec3(x,face==0?0.:row.z,uv.y*row.w);
  return vec3(x,uv.y*row.z,face==2?0.:row.w);
}`;

export function bandCoreMother(length,width,height) {
  if ([length,width,height].some(n => !Number.isFinite(n) || n <= 0)) {
    throw new RangeError('Invalid longitudinal core span or cross-section');
  }
  const domains = [
    {position:(u,v) => [u*length,0,v*height]},
    {position:(u,v) => [(1-u)*length,width,v*height]},
    {position:(u,v) => [(1-u)*length,v*width,0]},
    {position:(u,v) => [u*length,v*width,height]},
  ];
  return {
    id:'001/shared-axial-band-core#exposed-boundary',
    regions:null,
    bounds:{min:[0,0,0],max:[length,width,height]},
    domains:() => domains,
    rows:[[coreCarrierType,length,width,height]],
    position() { throw Error('Current source intervals do not define closing end planes'); },
  };
}

export function readBandCoreBatch(doc) {
  if (doc.schema !== 'kaopu.001-axial-band-core/1' || doc.sourceComplete !== false) {
    throw Error('Unexpected 001 band scope');
  }
  const batch = {
    kind:'bandCore', key:'source001/axial-band-core-F01', label:'两檐间矩形主条 · 连续区段',
    carrier:true, definitions:[], placements:[], sourceGroups:[], parentSourceGroups:[],
    instanceBounds:[], surfaceQuads:[], uiEntries:[], instanceRecords:[],
  };
  const definitions = new Map();
  const rows = [];
  const selectors = [];
  const parents = new Set();
  const children = new Set();
  for (const {id,length} of doc.definitions) {
    if (definitions.has(id)) throw Error('Duplicate longitudinal length');
    const mother = bandCoreMother(length,doc.width,doc.height);
    const offset = rows.length;
    const definition = {id:'band-core/'+id, offset, rows:mother.rows, mother, quads:4, bounds:mother.bounds, regions:null};
    definitions.set(id,definition);
    batch.definitions.push(definition);
    rows.push(...mother.rows);
  }
  for (const {prototype,definition,instances} of doc.groups) {
    const value = definitions.get(definition);
    if (!value) throw Error('Missing longitudinal section definition');
    batch.uiEntries.push({
      first:batch.placements.length, key:`band-core/${prototype}/${definition}`,
      label:`来源 ${prototype} · 连续跨段`, instances:instances.length,
    });
    for (const {sourceGroup,transform} of instances) {
      const id = `source001/${sourceGroup}/band-core/${definition}`;
      if (children.has(id) || transform.length !== 16 || !transform.every(Number.isFinite)) {
        throw Error('Invalid longitudinal core instance');
      }
      children.add(id);
      parents.add(sourceGroup);
      batch.placements.push(transform);
      batch.sourceGroups.push(id);
      batch.parentSourceGroups.push(sourceGroup);
      batch.surfaceQuads.push(value.quads);
      batch.instanceBounds.push(value.bounds);
      batch.instanceRecords.push({id,sourceGroup,sourceComplete:false,physicalName:null,physicalConnections:null,materialVolume:null});
      selectors.push(value.offset,value.quads);
    }
  }
  if (parents.size !== 128 || children.size !== 208 || definitions.size !== 4) {
    throw Error('001 band source scope changed');
  }
  batch.selectors = new Float32Array(selectors);
  batch.carrierRows = new Float32Array(4096);
  batch.carrierRows.set(rows.flat());
  batch.usedDefinitionRows = rows.length;
  batch.definitionVariableBytes = rows.length*16;
  batch.vertexCapacity = 24;
  return batch;
}

export async function bandCoreBatch() {
  const response = await fetch(new URL('./band-core.native.json', import.meta.url));
  if (!response.ok) throw Error('Cannot load the verified 001 axial runs');
  return readBandCoreBatch(await response.json());
}
