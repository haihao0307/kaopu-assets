const mix = (a,b,t) => a+(b-a)*t;
const delta = (a,b) => a.map((x,i)=>x-b[i]);
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot = (a,b) => a.reduce((sum,x,i)=>sum+x*b[i],0);

export const intermediateCarrierType = 48;
export const intermediateGLSL = `
vec3 intermediateSurface(int base,int face,vec2 uv){
  int k=base+1+face*3;
  vec4 p=valueAt(k),q=valueAt(k+1),r=valueAt(k+2);
  return mix(mix(p.xyz,vec3(p.w,q.xy),uv.x),mix(r.yzw,vec3(q.zw,r.x),uv.x),uv.y);
}`;

export function intermediateMother({scale:s,start,alongX,upperLayer,lead}) {
  const quads=[];
  function surface(points,outward) {
    // Stable ordering is also used by the source/GPU verification.
    const [a,b,c,d]=points;
    if (a.every((x,i)=>x===d[i])) return surface([b,c,a,a],outward);
    const normal=cross(delta(b,a),delta(d,a));
    quads.push((dot(normal,outward)>0 ? points : [a,d,c,b]).map(p=>p.map(x=>x*s)));
  }
  const xyz=([x,y],z)=>[start+x,y,z];
  const strip=(a,b,z0,z1,n)=>surface([xyz(a,z0),xyz(b,z0),xyz(b,z1),xyz(a,z1)],n);
  const lower=Array.from({length:4},(_,i)=>[3*Math.sin(i*Math.PI/6),15-3*Math.cos(i*Math.PI/6)]);
  const cx=-2.24597093,cy=14.87719273;
  const a0=Math.atan2(15-cy,3-cx),a1=Math.atan2(19-cy,1-cx);
  const radius=Math.hypot(3-cx,15-cy);
  const turn=[[3,15],...Array.from({length:2},(_,i)=>{
    const angle=mix(a0,a1,(i+1)/3);
    return [cx+radius*Math.cos(angle),cy+radius*Math.sin(angle)];
  }),[1,19],[1,21]];
  for(const side of [-1,1]){
    const inside=4*side,outside=5*side;
    for(let i=0;i<3;i++){
      const a=lower[i],b=lower[i+1];
      strip(a,b,inside,outside,[-1,1,0]);
      // A ramp that starts at zero thickness contributes a triangular chart.
      surface([xyz([a[0],12],outside),xyz([b[0],12],outside),xyz(b,outside),xyz(a,outside)],[0,0,side]);
    }
    if(alongX){
      for(let i=0;i+1<turn.length;i++)strip(turn[i],turn[i+1],inside,outside,[-1,-1,0]);
      if(!upperLayer){
        // The 64-family cap meets the continuation at the observed x=4 plane.
        for(let i=0;i+1<turn.length;i++){
          const a=xyz(turn[i],outside),b=xyz(turn[i+1],outside),tip=xyz([4,21],outside);
          surface([tip,a,b,b],[0,0,side]);
        }
      }
    } else {
      surface([xyz([3,12],outside),xyz([4,12],outside),xyz([4,15],outside),xyz([3,15],outside)],[0,0,side]);
    }
  }
  if(alongX&&lead){
    const tipLength=upperLayer?70:72;
    const left=28, right=upperLayer?34:31;
    const roof=(x0,x1,z0,z1)=>strip([x0-start,21],[x1-start,21],z0,z1,[0,1,0]);
    roof(14,tipLength-14,-4,4);
    for(const [a,b] of [[left,right],[tipLength-right,tipLength-left]]){
      roof(a,b,-5,-4);
      roof(a,b,4,5);
    }
  }
  if(!alongX&&upperLayer&&lead){
    // The crossed X crown owns the central [27,35] rectangle once.
    for(const [a,b] of [[12,27],[35,50]])strip([a-start,21],[b-start,21],-2,2,[0,1,0]);
  }
  if(!alongX)strip([3,15],[4,15],-5,5,[0,1,0]);
  return {
    id:'001/shared-intermediate-bracket-returns', regions:null,
    domains:()=>quads.map(([a,b,c,d])=>({position:(u,v)=>a.map((x,i)=>mix(mix(x,b[i],u),mix(d[i],c[i],u),v))})),
    bounds:{
      min:[Math.min(...quads.flat().map(p=>p[0])),12*s,-5*s],
      max:[Math.max(...quads.flat().map(p=>p[0])),Math.max(...quads.flat().map(p=>p[1])),5*s],
    },
    rows:[[intermediateCarrierType,0,0,0],...quads.flatMap(([a,b,c,d])=>[
      [...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d],
    ])],
    quads,
  };
}

export function intermediateBracketBatch(tip) {
  const b={key:'source001/intermediate-bracket-returns',kind:'intermediateBracket',label:'柱头上层收分 · 局部',
    carrier:true,definitions:[],placements:tip.placements,parentSourceGroups:tip.parentSourceGroups,
    sourceGroups:[],instanceBounds:[],surfaceQuads:[],uiEntries:[],instanceRecords:[]};
  const rows=[],selectors=[],defs=new Map();
  for(const [i,copy] of tip.instanceRecords.entries()) {
    const d=tip.definitions.find(d=>d.offset===tip.selectors[2*i]);
    const {rows:parameterRows}=d;
    const scale=parameterRows[0][3];
    const [,prototype,axis]=d.id.split('/');
    const alongX=axis==='X',upperLayer=prototype==='179';
    const end=Number(copy.id.split('/').at(-1));
    const start=alongX?(upperLayer&&end===1?25:27):23;
    const lead=end===0;
    const id=[prototype,axis,start,...(alongX||upperLayer?[end]:[])].join('/');
    if(!defs.has(id)){
      const mother=intermediateMother({scale,start,alongX,upperLayer,lead});
      const entry={id,offset:rows.length,rows:mother.rows,quads:mother.quads.length,bounds:mother.bounds,mother,regions:null};
      rows.push(...mother.rows);
      b.definitions.push(entry);
      b.uiEntries.push({first:i,key:id,label:`来源 ${prototype} · ${axis} 向内段`,instances:0});
      defs.set(id,entry);
    }
    const entry=defs.get(id);
    const child=copy.id.replace('/transverse-tip/','/intermediate-return/');
    b.sourceGroups.push(child);
    b.instanceRecords.push({...copy,id:child,sourceComplete:false,physicalConnections:null,materialVolume:null});
    b.instanceBounds.push(entry.bounds);
    b.surfaceQuads.push(entry.quads);
    selectors.push(entry.offset,entry.quads);
    b.uiEntries.find(r=>r.key===id).instances++;
  }
  if(b.sourceGroups.length!==600||defs.size!==7)throw Error('Unexpected intermediate source count');
  b.selectors=new Float32Array(selectors);
  b.carrierRows=new Float32Array(4096);
  b.carrierRows.set(rows.flat());
  b.usedDefinitionRows=rows.length;
  b.definitionVariableBytes=rows.length*16;
  b.vertexCapacity=Math.max(...b.surfaceQuads)*6;
  return b;
}


