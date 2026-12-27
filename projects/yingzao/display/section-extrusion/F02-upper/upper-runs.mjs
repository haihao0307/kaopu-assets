import {bandCoreMother} from '../F01-bands/band-core.mjs';

export function readUpperRunsBatch(doc) {
  if (doc.schema !== 'kaopu.001-more-axial-runs/1' || doc.sourceComplete !== false) {
    throw Error('Unexpected 001 upper run scope');
  }
  const b = {
    kind:'upperRuns', key:'source001/axial-upper-runs-F02', label:'上檐矩形主条 · 连续跨段',
    carrier:true, definitions:[], placements:[], sourceGroups:[], parentSourceGroups:[],
    instanceBounds:[], surfaceQuads:[], uiEntries:[], instanceRecords:[],
  };
  const rows = [], selectors = [], definitions = new Map(), parents = new Set(), children = new Set();
  for (const {prototype,start,length,height,instances} of doc.groups) {
    const profile = [length,height].map(value => Number(value.toFixed(8)));
    const key = profile.join('/');
    if (!definitions.has(key)) {
      const mother = bandCoreMother(profile[0],doc.width,profile[1]);
      const definition = {id:'upper-run/'+key,offset:rows.length,rows:mother.rows,quads:4,bounds:mother.bounds,mother,regions:null};
      definitions.set(key,definition);
      b.definitions.push(definition);
      rows.push(...mother.rows);
    }
    const d = definitions.get(key);
    b.uiEntries.push({first:b.placements.length,key:`upper-run/${prototype}/${start}`,
      label:`来源 ${prototype} · 长 ${profile[0].toFixed(2)}`,instances:instances.length});
    for (const {sourceGroup,transform} of instances) {
      const id = `source001/${sourceGroup}/upper-run/${start}`;
      if (children.has(id) || transform.length !== 16 || !transform.every(Number.isFinite)) {
        throw Error('Invalid upper run source placement');
      }
      children.add(id);
      parents.add(sourceGroup);
      b.placements.push(transform);
      b.sourceGroups.push(id);
      b.parentSourceGroups.push(sourceGroup);
      b.instanceBounds.push(d.bounds);
      b.surfaceQuads.push(d.quads);
      b.instanceRecords.push({id,sourceGroup,sourceComplete:false,physicalName:null,physicalConnections:null,materialVolume:null});
      selectors.push(d.offset,d.quads);
    }
  }
  if (parents.size !== 42 || children.size !== 72 || definitions.size !== 5) {
    throw Error('Upper run source scope changed');
  }
  b.selectors = new Float32Array(selectors);
  b.carrierRows = new Float32Array(4096);
  b.carrierRows.set(rows.flat());
  b.usedDefinitionRows = rows.length;
  b.definitionVariableBytes = rows.length*16;
  b.vertexCapacity = 24;
  return b;
}

export async function upperRunsBatch() {
  const response = await fetch(new URL('./upper-runs.native.json',import.meta.url));
  if (!response.ok) throw Error('Cannot load the verified 001 upper runs');
  return readUpperRunsBatch(await response.json());
}
