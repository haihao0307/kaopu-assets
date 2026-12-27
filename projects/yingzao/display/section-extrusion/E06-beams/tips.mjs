/** Boundary of the repeated transverse member from the end to its first shoulder. */
const fractions = [0, .1, .3, .6, 1];
const relief = [9, 5.4, 2.7, .9, 0];
const mix = (a, b, t) => a + (b - a) * t;

export const tipCarrierType = 38;
const shaderArray = (values) => values.map(x => Number.isInteger(x) ? x.toFixed(1) : x.toString()).join(', ');

export const transverseTipGLSL = `
vec3 transverseTipSurface(int base, int face, vec2 uv) {
  vec4 p = valueAt(base);
  float halfWidth = p.y / 2.;
  float top = 15. * p.w;
  if (face == 0) return vec3(0., mix(9.*p.w, top, uv.y), (uv.x*2.-1.)*halfWidth);
  if (face == 1) return vec3(p.z*uv.y, top, (uv.x*2.-1.)*halfWidth);
  const float stations[5] = float[5](${shaderArray(fractions)});
  const float h[5] = float[5](${shaderArray(relief)});
  int segment = (face-2)/3, side = (face-2)%3;
  float run = valueAt(base+1).x;
  float a = stations[segment]*run, b = stations[segment+1]*run;
  float longCoord = mix(a, min(b, p.z), side == 1 ? 1.-uv.x : uv.x);
  float bottom = mix(h[segment], h[segment+1], (longCoord-a)/(b-a))*p.w;
  if (side < 2) return vec3(longCoord, mix(bottom, top, uv.y), side==0 ? halfWidth : -halfWidth);
  return vec3(longCoord, bottom, (uv.y*2.-1.)*halfWidth);
}`;

export function TransverseTipMother({width, flatSpan, scale, undersideRun}) {
  if (![width, flatSpan, scale, undersideRun].every(x => Number.isFinite(x) && x > 0)
      || flatSpan <= .6 * undersideRun || flatSpan >= undersideRun) {
    throw Error('The cut must lie in the final transition of the repeated underside');
  }
  const halfWidth = width / 2, top = 15 * scale, endBottom = relief[0] * scale;
  const domains = [
    {position: (u, v) => [0, mix(endBottom, top, v), (2*u-1)*halfWidth]},
    {position: (u, v) => [v*flatSpan, top, (2*u-1)*halfWidth]},
  ];
  for (let i = 0; i < fractions.length - 1; i++) {
    const a = fractions[i]*undersideRun, b = fractions[i+1]*undersideRun;
    const along = (u) => mix(a, Math.min(b, flatSpan), u);
    const bottom = (x) => mix(relief[i], relief[i+1], (x-a)/(b-a))*scale;
    domains.push(
      {position: (u, v) => [along(u), mix(bottom(along(u)), top, v), halfWidth]},
      {position: (u, v) => [along(1-u), mix(bottom(along(1-u)), top, v), -halfWidth]},
      {position: (u, v) => [along(u), bottom(along(u)), (2*v-1)*halfWidth]},
    );
  }
  return {
    id: 'E06-beams/TransverseTipMother#exterior-boundary',
    regions: null,
    domains: () => domains,
    position() { throw Error('The observed exterior alone does not define material volume'); },
    bounds: {min:[0, 0, -halfWidth], max:[flatSpan, top, halfWidth]},
    rows: [[tipCarrierType, width, flatSpan, scale], [undersideRun, 0, 0, 0]],
  };
}

export function readTransverseTipBatch(doc) {
  if (doc.schema !== 'kaopu.001-transverse-tip-boundary/1' || doc.geometryComplete !== false) {
    throw Error('Unexpected upper member tip scope');
  }
  const batch = {
    key: 'source001/transverse-tips-E06', kind: 'transverseTip', label: '横向构件外端 · 局部',
    carrier: true, definitions: [], placements: [], sourceGroups: [], parentSourceGroups: [],
    instanceBounds: [], surfaceQuads: [], uiEntries: [], instanceRecords: [],
  };
  const rows = [], selectors = [], seen = new Set();
  for (const definition of doc.definitions) {
    const {prototype, axisInPrototype, parameters, instances} = definition;
    const mother = TransverseTipMother(parameters);
    const {rows: table, bounds} = mother, quads = mother.domains().length;
    const offset = rows.length, id = `transverse-tip/${prototype}/${axisInPrototype}`;
    rows.push(...table);
    batch.definitions.push({id, offset, rows:table, quads, bounds, mother, regions:null});
    batch.uiEntries.push({first:batch.placements.length, key:id, label:`来源同形族 ${prototype} · ${axisInPrototype} 向`, instances:instances.length});
    for (const x of instances) {
      const child = `source001/${x.sourceGroup}/transverse-tip/${axisInPrototype}/${x.end}`;
      if (seen.has(child)) throw Error('Repeated transverse tip source id');
      seen.add(child);
      if (x.transform.length !== 16 || !x.transform.every(Number.isFinite) || ![-1, 1].includes(x.orientation)) {
        throw Error('Invalid transverse tip pose');
      }
      batch.placements.push(x.transform);
      batch.sourceGroups.push(child);
      batch.parentSourceGroups.push(x.sourceGroup);
      batch.instanceBounds.push(bounds);
      batch.surfaceQuads.push(quads);
      batch.instanceRecords.push({id:child, sourceGroup:x.sourceGroup, sourceComplete:false, physicalConnections:null, materialVolume:null});
      selectors.push(offset, quads);
    }
  }
  if (seen.size !== 600 || batch.definitions.length !== 4) throw Error('Transverse tip count changed');
  batch.selectors = new Float32Array(selectors);
  batch.carrierRows = new Float32Array(4096);
  batch.carrierRows.set(rows.flat());
  batch.usedDefinitionRows = rows.length;
  batch.definitionVariableBytes = rows.length * 16;
  batch.vertexCapacity = 6 * Math.max(...batch.surfaceQuads);
  return batch;
}

export async function transverseTipBatch() {
  const response = await fetch(new URL('./transverse-tips.native.json', import.meta.url));
  if (!response.ok) throw Error('Cannot read the transverse member parameters');
  return readTransverseTipBatch(await response.json());
}
