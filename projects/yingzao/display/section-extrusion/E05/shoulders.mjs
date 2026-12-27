import {SlottedShoulderMother} from '../../../r55/mother.mjs';

export async function lowerShoulderBatch() {
  const response = await fetch(new URL('./lower-shoulders.native.json', import.meta.url));
  if (!response.ok) throw Error('Cannot load the checked lower-shoulder parameters');
  const doc = await response.json();
  if (doc.schema !== 'kaopu.001-lower-shoulder/1' || doc.geometryComplete !== false) throw Error('Unexpected shoulder scope');
  const b = {
    key: 'source001/lower-shoulders-E05', kind: 'lowerShoulder', label: '柱头圆弧底座 · 局部',
    carrier: true, definitions: [], placements: [], sourceGroups: [], parentSourceGroups: [],
    instanceBounds: [], surfaceQuads: [], uiEntries: [], instanceRecords: [],
  };
  const rows = [], selectors = [], seen = new Set();
  for (const group of doc.groups) {
    const core = SlottedShoulderMother(group.parameters);
    const profile = core.profile;
    const coreBoundary = core.boundaries();
    const domains = coreBoundary.slice(0, (profile.length - 1) * 4);
    domains.push(coreBoundary[profile.length * 4]);
    const quads = domains.length, offset = rows.length, id = 'lower-shoulder/' + group.prototype;
    const {width, depth, shoulderHeight} = core.parameters;
    rows.push([35, (depth - width)/2, profile.length, 0], ...profile.map(([x,y]) => [x,y,0,0]));
    const bounds = {min:[-width/2,0,-depth/2], max:[width/2,shoulderHeight,depth/2]};
    const mother = {
      id:'r55/SlottedShoulderMother#lower-boundary', regions:null,
      domains: () => domains,
      position() { throw Error('The unclosed lower boundary has no material volume'); },
    };
    b.definitions.push({id, offset, rows:rows.slice(offset), quads, bounds, mother, regions:null});
    b.uiEntries.push({first:b.placements.length, key:id, label:'来源同形族 '+group.prototype, instances:group.instances.length});
    for (const x of group.instances) {
      if (seen.has(x.sourceGroup)) throw Error('Repeated lower-shoulder source id');
      seen.add(x.sourceGroup);
      const child = 'source001/' + x.sourceGroup + '/lower-shoulder';
      b.placements.push(x.transform);
      b.sourceGroups.push(child);
      b.parentSourceGroups.push(x.sourceGroup);
      b.instanceRecords.push({id:child, sourceGroup:x.sourceGroup, sourceComplete:false, physicalConnections:null, materialVolume:null});
      b.instanceBounds.push(bounds);
      b.surfaceQuads.push(quads);
      selectors.push(offset, quads);
    }
  }
  if (seen.size !== 150 || b.definitions.length !== 2) throw Error('Lower shoulder count changed');
  b.selectors = new Float32Array(selectors);
  b.carrierRows = new Float32Array(4096);
  b.carrierRows.set(rows.flat());
  b.usedDefinitionRows = rows.length;
  b.definitionVariableBytes = rows.length * 16;
  b.vertexCapacity = 6 * Math.max(...b.surfaceQuads);
  return b;
}
