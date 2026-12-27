// An array operator over the retained beam/box functions, not another shape kernel.
import {LongitudinalMother} from '../../../r90/mother.mjs';
import {BasicDomains} from '../../../r19/basic-domains.mjs';
import {point} from '../../../r19/frame.mjs';
import {multiply} from '../../../r55/mother.mjs';

export function EqualCells(parameters, count = 2) {
  if (count !== 2) throw Error('Only the two-cell source observation is verified');
  if (Object.keys(parameters).some(k => !['length', 'height', 'depth'].includes(k))) throw Error('Unknown equal-cell dimension');
  const base = LongitudinalMother({profile: 'straight', ...parameters});
  const {length, height, depth} = base.parameters;
  const boundary = BasicDomains('box', {size: [length, height, depth]}, {position: [0, height / 2, 0]});
  const offset = index => {
    if (!Number.isInteger(index) || index < 0 || index >= count) throw RangeError('Unknown source cell');
    return (index - (count - 1) / 2) * length;
  };
  const shift = (p, index) => [p[0] + offset(index), p[1], p[2]];
  return {
    id: 'equal-cells-array/1', kind: 'composition-operator', baseMother: base,
    parameters: base.parameters, count, regions: [0, 1],
    boundaryMother: 'basic.box/1', physicalName: null, physicalConnections: null, units: null,
    position(q, region) { return shift(base.position(q), region); },
    domains() {
      // Both opposing interface domains are in the actual source. They are retained
      // as digital cell boundaries, never promoted to a physical construction joint.
      return [0, 1].flatMap(index => boundary.map((domain, face) => ({
        id: 'cell/' + index + '/face/' + face, cell: index, face,
        kind: 'retained-cell-boundary', position: (u, v) => shift(domain.position(u, v), index)
      })));
    },
    offset, cellBoundary: boundary
  };
}

export function openEqualCells(doc) {
  if (doc.schema !== 'kaopu.source-equal-cells/1' || doc.status !== 'source faces area and winding checked') throw Error('Unverified source cells');
  const definitions = new Map(doc.parameterGroups.map(row => [row.id, EqualCells(row.parameters, doc.count)]));
  const parents = [], children = [], seen = new Set();
  for (const group of doc.groups) {
    const operator = definitions.get(group.parameterGroup);
    if (!operator) throw Error('Unknown common beam dimensions');
    for (const source of group.instances) {
      const id = 'mainHall/sourceGroup/' + source.sourceGroup;
      if (seen.has(id)) throw Error('Repeated source identity');
      seen.add(id);
      const transform = multiply(source.transform, group.motherToSourcePrototype);
      const parent = {id, sourceGroup: source.sourceGroup, prototype: group.prototype,
        parameterGroup: group.parameterGroup, operator, transform,
        physicalName: null, physicalRole: null, physicalConnections: null, material: null,
        species: null, time: null, units: null};
      parents.push(parent);
      for (const cell of [0, 1]) {
        const childTransform = transform.slice(), origin = point(transform, [operator.offset(cell), 0, 0]);
        childTransform.splice(12, 3, ...origin);
        children.push({...parent, id: id + '/cell/' + cell, sourceParentId: id,
          cell, mother: operator.baseMother, transform: childTransform,
          poseRule: {parent: id, axis: 'local-X', multiplier: cell - .5, variable: 'length'}});
      }
    }
  }
  if (parents.length !== 7 || children.length !== 14 || definitions.size !== 2) throw Error('Source equal-cell scope changed');
  return {definitions, parents, children, sourceGroups: parents.map(x => x.sourceGroup), complete: false};
}

export function bindEqualCellsToHall(base, doc) {
  const state = openEqualCells(doc), missing = new Set(base.missingSourceGroups), added = new Map();
  for (const x of state.parents) {
    if (!missing.has(x.sourceGroup)) throw Error('Source cell parent already has a hall representation');
    const item = {...x, motherRef: 'longitudinal-envelope/1', representation: 'equal-cell-composition',
      name: null, regions: x.operator.regions, connections: null, compositionParent: null,
      position: (q, region) => point(x.transform, x.operator.position(q, region)),
      domains: () => x.operator.domains().map(d => ({...d, position: (u, v) => point(x.transform, d.position(u, v))}))};
    added.set(x.sourceGroup, item); added.set(x.id, item);
  }
  for (const x of state.children) added.set(x.id, {...x, name: null, regions: [0],
    compositionParent: x.sourceParentId, connections: null,
    position: (q, region = 0) => {
      if (region !== 0) throw Error('Unknown source-cell region');
      return point(x.transform, x.mother.position(q));
    }, domains: () => x.operator.cellBoundary.map(d => ({...d,
      position: (u, v) => point(x.transform, d.position(u, v))}))});
  return {...base, ids: [...base.ids, ...state.sourceGroups],
    geometricChildIds: [...base.geometricChildIds, ...state.children.map(x => x.id)],
    missingSourceGroups: base.missingSourceGroups.filter(id => !state.sourceGroups.includes(id)),
    get(id) { return added.get(id) || base.get(id); }, cellExtension: state, complete: false};
}
