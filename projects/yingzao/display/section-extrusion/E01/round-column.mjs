// Reuses the verified axial profile, source placement, and cap contract.
export function roundColumn(source, sectors) {
  const { profile, phase, caps } = source.parameters;
  const spans = profile.slice(0, -1).flatMap((a, i) => profile[i + 1][1] > a[1] ? [i] : []);
  const point = (radius, height, sector, u) => {
    const angle = phase + 2 * Math.PI * ((sector + u) % sectors) / sectors;
    return [radius * Math.cos(angle), radius * Math.sin(angle), height];
  };
  const toward = (a, b, t) => a + (b - a) * t;
  const sectorsFor = (kind, position) => Array.from({ length: sectors }, (_, sector) => ({
    kind,
    position: (u, v) => position(sector, u, v),
  }));
  const closed = caps.bottom && caps.top;
  return {
    id: 'axial-profile/round-section',
    parameters: source.parameters,
    regions: closed ? spans.flatMap((_, i) => Array.from({ length: sectors }, (_, k) => i * sectors + k)) : null,
    position(q, region) {
      if (!closed) throw Error('Observed open end has no material volume');
      const i = spans[Math.floor(region / sectors)];
      if (!Number.isInteger(region) || region < 0 || i === undefined || q.length !== 3 ||
          q.some(x => !Number.isFinite(x) || x < 0 || x > 1)) throw RangeError('Invalid axial material query');
      const [a, b] = profile.slice(i, i + 2);
      return point(toward(a[0], b[0], q[2]) * q[0], toward(a[1], b[1], q[2]), region % sectors, q[1]);
    },
    domains() {
      const sides = profile.slice(0, -1).flatMap((a, i) => {
        const b = profile[i + 1];
        return sectorsFor('axial-profile-side', (k, u, v) => point(toward(a[0], b[0], v), toward(a[1], b[1], v), k, u));
      });
      for (const [enabled, [radius, height]] of [[caps.bottom, profile[0]], [caps.top, profile.at(-1)]]) {
        if (enabled) sides.push(...sectorsFor('end-disk-sector', (k, u, v) => point(radius * u, height, k, v)));
      }
      return sides;
    },
  };
}

export function useRoundColumns(batches) {
  const batch = batches.find(item => item.key === 'source-hall/axial');
  const byOffset = new Map();
  for (const definition of batch.definitions) {
    if (!/^axial-parameters\/\d+$/.test(definition.id)) continue;
    const count = definition.sourceShape.angularCount;
    if (count !== 16 && count !== 24) throw Error('Unexpected circular source family');
    const sectors = count * 4;
    definition.quads *= 4;
    definition.rows[0][2] = sectors;
    definition.rows[1][3] = 1;
    batch.carrierRows.set(definition.rows[0], 4 * definition.offset);
    batch.carrierRows.set(definition.rows[1], 4 * (definition.offset + 1));
    definition.mother = roundColumn(definition.mother, sectors);
    definition.regions = definition.mother.regions;
    byOffset.set(definition.offset, definition);
  }
  const sourceGroups = [];
  for (const [index, id] of batch.sourceGroups.entries()) {
    const definition = byOffset.get(batch.selectors[2 * index]);
    if (!definition) continue;
    batch.surfaceQuads[index] = definition.quads;
    batch.selectors[2 * index + 1] = definition.quads;
    sourceGroups.push(id);
  }
  batch.vertexCapacity = Math.max(...batch.surfaceQuads) * 6;
  if (sourceGroups.length !== 96 || byOffset.size !== 10 || new Set(sourceGroups).size !== 96) {
    throw Error('Round-section scope changed');
  }
  return { sourceGroups, parameterGroups: byOffset.size, batch };
}
