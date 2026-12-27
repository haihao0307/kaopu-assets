const woodMemberAxes = {
  longitudinal: [0, 1, 0, 1, 0, 0, 0, 0, -1],
  taperedLongitudinal: [0, 1, 0, 1, 0, 0, 0, 0, -1],
  endSloped: [1, 0, 0, 0, 0, 1, 0, -1, 0],
  obliqueAxial: [1, 0, 0, 0, 0, 1, 0, -1, 0],
};
const stoneKinds = new Set(['rectFootprint', 'openStep', 'insetLayer']);

export function attachHallMaterials(batches, objectSeed) {
  const wood = {}, stone = {};
  for (const batch of batches) {
    if (Object.hasOwn(woodMemberAxes, batch.kind)) {
      const ids = batch.instanceRecords?.map(record => record.id) ?? batch.sourceGroups;
      if (ids.length !== batch.placements.length || new Set(ids).size !== ids.length) {
        throw Error('Invalid stable material identities: ' + batch.kind);
      }
      batch.hallMember = true;
      batch.woodAxes = woodMemberAxes[batch.kind];
      batch.woodBaseScale = 15;
      batch.woodSeeds = Uint32Array.from(ids, id => objectSeed('source-001/' + id + '/member'));
      wood[batch.kind] = ids.length;
    } else if (stoneKinds.has(batch.kind)) {
      batch.hallStone = true;
      stone[batch.kind] = batch.placements.length;
    }
  }
  if (Object.keys(wood).length !== 4 || Object.keys(stone).length !== 3) throw Error('Material scope changed');
  return { wood, stone, physicalSpecies: null, physicalStone: null };
}

// Brick Mother stone response study informed the separation of broad color,
// fine grains, pores and roughness. A restrained, dry blue-gray preview is
// evaluated at the existing surface. No texture or displacement is stored.
export const stoneField = `
float hallHash(vec3 p) {
  p=fract(p*0.1031);
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}
float hallNoise(vec3 p) {
  vec3 i=floor(p),t=fract(p);
  t=t*t*(3.0-2.0*t);
  return mix(mix(mix(hallHash(i),hallHash(i+vec3(1,0,0)),t.x),
                 mix(hallHash(i+vec3(0,1,0)),hallHash(i+vec3(1,1,0)),t.x),t.y),
             mix(mix(hallHash(i+vec3(0,0,1)),hallHash(i+vec3(1,0,1)),t.x),
                 mix(hallHash(i+vec3(0,1,1)),hallHash(i+vec3(1,1,1)),t.x),t.y),t.z);
}
float hallStoneNoise(vec3 p, float scale) {
  vec3 q=p*scale;
  float footprint=max(length(dFdx(q)),length(dFdy(q)));
  return mix(hallNoise(q),0.5,smoothstep(0.26,0.90,footprint));
}
vec4 hallStoneColor(vec3 p,vec3 eye,vec3 left,vec3 right) {
  float broad=hallStoneNoise(p,0.016)*0.60+hallStoneNoise(p+12.7,0.037)*0.40;
  float grain=hallStoneNoise(p+6.1,1.35), pores=smoothstep(0.57,0.91,hallStoneNoise(p+3.04,0.47));
  vec3 base=mix(vec3(0.14,0.17,0.18),vec3(0.40,0.43,0.42),broad);
  base*=0.96+0.16*grain-0.15*pores;
  vec3 dx=dFdx(p),dy=dFdy(p);
  vec3 n0=normalize(cross(dx,dy));
  if(dot(n0,eye-p)<0.0)n0=-n0;
  vec3 r1=cross(dy,n0),r2=cross(n0,dx);
  float det=dot(dx,r1),height=(grain-0.5)*0.032-pores*0.063;
  vec3 n=normalize(max(abs(det),1e-8)*n0-sign(det)*(dFdx(height)*r1+dFdy(height)*r2));
  vec3 v=normalize(eye-p),l=normalize(left-p),r=normalize(right-p);
  float light=0.26+0.65*max(dot(n,l),0.0)+0.47*max(dot(n,r),0.0);
  float gloss=0.018*pow(max(dot(n,normalize(l+v)),0.0),mix(12.0,29.0,1.0-pores));
  return vec4(pow(clamp(base*light+vec3(gloss),0.0,1.0),vec3(1.0/2.2)),1.0);
}
`;

export function stoneFragment(source) {
  const main = source.indexOf('void main(){');
  if (main < 0) throw Error('Unknown stone fragment interface');
  return source.slice(0, main) + stoneField + 'void main(){color=hallStoneColor(vWorld,uEye,uLeftLight,uRightLight);}';
}

export function stoneShaftFragment(source) {
  return source.replace('void shadeSourceGray(){', stoneField + 'void shadeSourceGray(){')
    .replace('shadeSourceGray();return;', 'if(vSourceTimber!=0u){color=hallStoneColor(vWorld,uEye,uLeftLight,uRightLight);return;}shadeSourceGray();return;');
}
