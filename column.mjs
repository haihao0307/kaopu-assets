// Export a single split-column study from book 30, plate 7. Unitless, Z up.
import {profile,surfaces} from './projects/yingzao/building/treatise/keyed-column.mjs';
const n = Number(process.argv[2] || 3);
const skins = surfaces(profile(n));
let obj = '# Split column by Kaopu · https://github.com/haihao0307/kaopu-assets · CC BY 4.0\n';
let next = 1;
for (let i=0;i<n;i++) for (const [k,patches] of skins.entries()) {
  const a=(2*i+(k?0:1))*Math.PI/n, c=Math.cos(a), s=Math.sin(a);
  obj+='o '+(k?'key':'sector')+'_'+i+'\n';
  const vertices = new Map();
  for (const patch of patches) {
    const face = [0,1,3,2].map(j=>{
      const x=patch[j+1], y=patch[j+5], z=patch[j+9];
      const xyz=[x*c-y*s,x*s+y*c,z].map(v=>+v.toFixed(7)).join(' ');
      if (!vertices.has(xyz)) {
        vertices.set(xyz,next++);
        obj+='v '+xyz+'\n';
      }
      return vertices.get(xyz);
    });
    const ids=[...new Set(face)];
    if (ids.length>=3) obj+='f '+ids.join(' ')+'\n';
  }
}
process.stdout.write(obj);
