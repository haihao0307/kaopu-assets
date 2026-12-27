import {multiply} from '../../../r55/mother.mjs';
import {readTransverseTipBatch} from '../E06-beams/tips.mjs';

async function readNative(path) {
  const response = await fetch(new URL(path, import.meta.url));
  if (!response.ok) throw Error('Cannot load the verified 001 interface parameters: ' + path);
  return response.json();
}

export async function loadTransverseFrames() {
  const [shoulders, doc] = await Promise.all([
    readNative('../E05/lower-shoulders.native.json'),
    readNative('./transverse-frames.native.json'),
  ]);
  if (shoulders.schema !== 'kaopu.001-lower-shoulder/1'
      || doc.schema !== 'kaopu.001-transverse-relative-frames/1') {
    throw Error('Unexpected parent or transverse frame schema');
  }
  const parents = new Map(shoulders.groups.map(group => [group.prototype, group.instances]));
  const definitions = doc.definitions.map(({prototype, axisInPrototype, parameters, endFrames}) => {
    const children = parents.get(prototype);
    if (!children || endFrames.length !== 2) throw Error('Missing transverse parent or end frame');
    const instances = endFrames.flatMap((frame, end) => children.map(parent => {
      const transform = multiply(parent.transform, frame);
      const [a,b,c,,d,e,f,,g,h,i] = transform;
      const orientation = Math.sign(a*(e*i-f*h)-b*(d*i-f*g)+c*(d*h-e*g));
      return {sourceGroup:parent.sourceGroup, end, transform, orientation};
    }));
    return {prototype, axisInPrototype, parameters, instances};
  });
  return {
    shoulders,
    transverseTips: readTransverseTipBatch({
      schema:'kaopu.001-transverse-tip-boundary/1', geometryComplete:false, definitions,
    }),
  };
}
