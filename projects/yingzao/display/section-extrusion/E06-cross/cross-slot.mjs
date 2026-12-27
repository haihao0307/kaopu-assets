import {SlottedShoulderMother} from '../../../r55/mother.mjs';

// Local Y continues the R55 shoulder extrusion. The intersecting empty bands are
// expressed by a piecewise-constant top profile over the longitudinal section.
export function CrossSlotBoundary(parameters) {
  const {width, depth, shoulderHeight, slotFloor, slotWidth, height} =
    SlottedShoulderMother(parameters).parameters;
  const padEndX = width / 4;
  const padHeight = (slotFloor + height) / 2;
  const x = [-width/2, -padEndX, -slotWidth/2, slotWidth/2, padEndX, width/2];
  const z = [-depth/2, -slotWidth/2, slotWidth/2, depth/2];
  const roof = (i, j) => {
    if (i < 0 || i >= 5 || j < 0 || j >= 3) return shoulderHeight;
    if (i === 2) return slotFloor;
    if (j !== 1) return height;
    return i === 1 || i === 3 ? padHeight : slotFloor;
  };
  const faces = [];
  const ports = [];
  const emit = (axis, sign, origin, extents, boundary) => {
    const axes = [0, 1, 2].filter(i => i !== axis);
    const rectangle = {axis, sign, origin, axes, extents};
    (boundary ? faces : ports).push(rectangle);
  };

  for (let i = 0; i < 5; i++) {
    for (let j = 0; j < 3; j++) {
      const y = roof(i,j);
      const dx = x[i+1] - x[i];
      const dz = z[j+1] - z[j];
      emit(1, 1, [x[i],y,z[j]], [dx,dz], y !== padHeight);
      for (const sign of [-1,1]) {
        const acrossX = roof(i+sign,j);
        if (y > acrossX) {
          emit(0, sign, [x[i+(sign+1)/2],acrossX,z[j]], [y-acrossX,dz],
            !(y === padHeight && acrossX === slotFloor && (i+sign !== 2)));
        }
        const acrossZ = roof(i,j+sign);
        if (y > acrossZ) {
          emit(2, sign, [x[i],acrossZ,z[j+(sign+1)/2]], [dx,y-acrossZ], true);
        }
      }
    }
  }

  const domains = faces.map(({origin,axes,axis,sign,extents}) => ({
    kind: 'parametric-patch',
    position(u,v) {
      const point = origin.slice();
      point[axes[0]] += (sign === (axis === 1 ? -1 : 1) ? u : 1-u) * extents[0];
      point[axes[1]] += v * extents[1];
      return point;
    },
  }));
  return {
    id: '001/shouldered-cross-slot-boundary/1',
    bounds: {min:[-width/2,shoulderHeight,-depth/2],max:[width/2,height,depth/2]},
    faces, ports, regions:null,
    domains: () => domains,
    position() { throw Error('Source base interfaces are open; material volume is unverified'); },
  };
}

// Evaluates the same shared rectangular charts directly in the existing carrier.
export const crossSlotCarrierType = 36;
export const crossSlotGLSL = `
vec3 crossSlotSurface(int base,int f,vec2 uv){
 vec4 d=valueAt(base+1+f*2);vec3 e=valueAt(base+2+f*2).xyz;
 int axis=int(d.w);
 if(e.z<0.)uv.x=1.-uv.x;
 if(axis==0)return d.xyz+vec3(0.,uv.x*e.x,uv.y*e.y);
 if(axis==1)return d.xyz+vec3(uv.x*e.x,0.,uv.y*e.y);
 return d.xyz+vec3(uv.x*e.x,uv.y*e.y,0.);
}`;

export async function crossSlotBatch(doc = null) {
  if (!doc) {
    const response = await fetch(new URL('../E05/lower-shoulders.native.json', import.meta.url));
    if (!response.ok) throw Error('Cannot load checked shoulder parameters and placement frames');
    doc = await response.json();
  }
  if (doc.schema !== 'kaopu.001-lower-shoulder/1' || doc.geometryComplete !== false) {
    throw Error('Unexpected shoulder placement scope');
  }
  const b = {
    key: 'source001/cross-slots-E06', kind:'crossSlot', label:'柱头交叉槽 · 已核验局部',
    carrier:true, definitions:[], placements:[], sourceGroups:[], parentSourceGroups:[],
    instanceBounds:[], surfaceQuads:[], uiEntries:[], instanceRecords:[],
  };
  const rows = [];
  const selectors = [];
  const seen = new Set();
  for (const group of doc.groups) {
    const mother = CrossSlotBoundary(group.parameters);
    const {bounds, faces} = mother;
    const quads = faces.length;
    const offset = rows.length;
    const id = 'cross-slot/' + group.prototype;
    const params = [[crossSlotCarrierType,0,0,0], ...faces.flatMap(
      ({origin,axis,sign,extents}) => [[...origin,axis],[...extents,sign*(axis===1?-1:1),0]],
    )];
    rows.push(...params);
    b.definitions.push({id,offset,rows:params,quads,bounds,mother,regions:null});
    b.uiEntries.push({first:b.placements.length,key:id,label:'来源同形族 '+group.prototype,instances:group.instances.length});
    for (const instance of group.instances) {
      const {sourceGroup,transform} = instance;
      if (seen.has(sourceGroup)) throw Error('Repeated cross-slot source identity');
      seen.add(sourceGroup);
      const child = 'source001/' + sourceGroup + '/cross-slot-boundary';
      b.placements.push(transform);
      b.sourceGroups.push(child);
      b.parentSourceGroups.push(sourceGroup);
      b.instanceRecords.push({
        id:child, sourceGroup, sourceComplete:false,
        boundaryContinuation:'source001/' + sourceGroup + '/lower-shoulder',
        physicalConnections:null, materialVolume:null,
      });
      b.instanceBounds.push(bounds);
      b.surfaceQuads.push(quads);
      selectors.push(offset,quads);
    }
  }
  if (seen.size !== 150 || b.definitions.length !== 2) throw Error('Cross-slot placement scope changed');
  b.selectors = new Float32Array(selectors);
  b.carrierRows = new Float32Array(4096);
  b.carrierRows.set(rows.flat());
  b.usedDefinitionRows = rows.length;
  b.definitionVariableBytes = rows.length * 16;
  b.vertexCapacity = Math.max(...b.surfaceQuads) * 6;
  return b;
}
