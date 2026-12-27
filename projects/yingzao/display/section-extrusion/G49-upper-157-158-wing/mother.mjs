import {intermediateCarrierType} from '../G01-middle/mother.mjs';
import {upperReuseInputs} from '../G47-upper-157-158-reuse/mother.mjs';

const unit=.3937008, pitch=.30194795;
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);

export function wingStock(){
  const stock=[];
  const add=(key,dir,q)=>stock.push({key,index:stock.length,
    points:(dir>0?q:[q[1],q[0],q[3],q[2]]).map(p=>p.map(x=>x*unit))});
  const cross=(key,a,b,zA,zB,c,d,e,f,dir)=>add(key,dir,[
    [a,c,zA],[b,e,zB],[b,f,zB],[a,d,zA],
  ]);
  const lip=(key,a,b,c,d,z,dir)=>cross(key,a,b,z,z,c,d,c,d,dir);
  const wall=(key,x,a,b,loA,hiA,loB,hiB,dir)=>add(key,dir,[
    [x,a,loA],[x,b,loB],[x,b,hiB],[x,a,hiA],
  ]);
  const flank=(key,y,a,b,loA,hiA,loB,hiB,normal=Math.sign(y))=>add(key,normal,[
    [a,y,loA],[a,y,hiA],[b,y,hiB],[b,y,loB],
  ]);
  const at=(pts,x)=>{
    const i=pts.findIndex(([u])=>u>=x-1e-9);
    if(i<1)return pts[Math.max(0,i)][1];
    const [[a,b],[c,d]]=pts.slice(i-1,i+1);
    return b+(d-b)*(x-a)/(c-a);
  };
  const arc=Array.from({length:4},(_,i)=>{
    const a=i*Math.PI/6;
    return [3*Math.sin(a),3-3*Math.cos(a)];
  });
  const below=[[0,48],[34,48],[38.8,48.9],[42.4,50.7],[44.8,53.4],[46,57]];
  const above=[[4,63],[5,63],...arc.slice(0,-1).map(([r,z])=>[8-r,60+z]).reverse(),
    ...arc.map(([r,z])=>[33+r,60+z]),[46,63]];
  const events=[...new Set([...below.slice(1),...above].map(([p])=>p))].sort((a,b)=>a-b);
  for(const [x,dir] of [[111,-1],[121,1]]){
    wall('east crossing center bed line',x,-4,4,48,53,48,53,dir);
    for(const sign of [-1,1]){
      for(const [i,a] of events.slice(0,-1).entries()){
        const b=events[i+1],pa=sign*a,pb=sign*b;
        if(sign>0)wall('east crossing shoulders',x,pa,pb,at(below,a),at(above,a),at(below,b),at(above,b),dir);
        else wall('east crossing shoulders',x,pb,pa,at(below,b),at(above,b),at(below,a),at(above,a),dir);
      }
    }
  }
  lip('east crossing central underside',111,121,-34,34,48,-1);
  lip('east crossing center slot floor',111,121,-4,4,53,1);
  for(const sign of [-1,1]){
    flank('east outer wing return',46*sign,111,121,57,63,57,63);
    flank('east crossing slot return',4*sign,111,121,53,63,53,63,-sign);
    for(const [i,[a,za]] of below.slice(1,-1).entries()){
      const [b,zb]=below[i+2],ya=a*sign,yb=b*sign;
      add('east crossing tapered soffit',-sign,[[111,ya,za],[121,ya,za],[121,yb,zb],[111,yb,zb]]);
    }
    for(const [a,b,ta,tb] of [[111,116,0,1],[116,121,1,0]]){
      for(const [near,far] of [[4,5],[36,46]]){
        const edge=(t)=>near===4?far+1.5*t:near-1.5*t;
        const ya=near===4?near:edge(ta),yb=near===4?edge(ta):far;
        const yc=near===4?near:edge(tb),yd=near===4?edge(tb):far;
        cross('east crossing raised collar level',a,b,63,63,...[sign*ya,sign*yb].sort((p,q)=>p-q),
          ...[sign*yc,sign*yd].sort((p,q)=>p-q),1);
      }
      const inset=.19076,offset=t=>1.448889*t;
      const band=(t)=>[sign*(8+inset*t),sign*(33-inset*t)].sort((p,q)=>p-q);
      cross('east crossing rise under rounded collar',a,b,60+offset(ta),60+offset(tb),...band(ta),...band(tb),1);
      for(const [u,d] of [[8,-1],[33,1]]){
        const radii=Array.from({length:4},(_,i)=>{
          const p=i*Math.PI/6;
          return [[3*Math.sin(p),3-3*Math.cos(p)],i===0?[-inset,1.448889]:[1.5*Math.sin(p),3-1.5*Math.cos(p)]];
        });
        for(const [i,r] of radii.slice(0,-1).entries()){
          const s=radii[i+1];
          const at=(frac,p,zs)=>p.map((x,k)=>x+(zs[k]-x)*frac);
          const [h0,z0]=at(ta,...r),[h1,z1]=at(tb,...r),[h2,z2]=at(ta,...s),[h3,z3]=at(tb,...s);
          add('east crossing round step return',d*sign,[
            [a,sign*(u+d*h0),60+z0],[b,sign*(u+d*h1),60+z1],
            [b,sign*(u+d*h3),60+z3],[a,sign*(u+d*h2),60+z2],
          ]);
        }
      }
    }
  }

  // Both western footholds share the outer radius curve of 202. The
  // 157/158 archive shows a straight extrusion across the section here.
  const circles=[
    {c:[-52.56787678,48.37833619],r:27.857633,a:[-71.17345,-17.5029753],end:[-26,40]},
    {c:[-80.16376739,63.59580454],r:29.45820158,a:[-69.1578686,-16.99239],end:[-51.99157533,54.986756]},
  ];
  for(const {c,r,a,end} of circles){
    const curve=Array.from({length:6},(_,i)=>{
      const t=(a[0]+(a[1]-a[0])*i/5)*Math.PI/180;
      return i===5?end:[c[0]+r*Math.cos(t),c[1]+r*Math.sin(t)];
    });
    for(const [i,[x,z]] of curve.slice(0,-1).entries()){
      const [b,w]=curve[i+1],half=i===4?3:5;
      cross('outer radius across full section',x,b,z,w,-5,5,-half,half,-1);
      if(i===4){
        cross('remaining radius outer cheek',x,b,z,w,-5,-3,-3,-3,-1);
        cross('remaining radius outer cheek',x,b,z,w,3,5,3,3,-1);
      }
    }
  }
  const roll=[[0,0],[.26005,1.51223],[.94629,2.88462],[2,4]];
  for(const center of [-41,41]){
    for(const sign of [-1,1]){
      for(const [i,[a,z]] of roll.slice(0,-1).entries()){
        const [b,w]=roll[i+1],ya=center+sign*(5+a),yb=center+sign*(5+b);
        add('wide wing lower transverse roundover',sign,[
          [62-6-a,ya,21+z],[62-6-b,yb,21+w],[62+6+b,yb,21+w],[62+6+a,ya,21+z],
        ]);
        const xa=62+sign*(6+a),xb=62+sign*(6+b);
        cross('wide wing lower axial roundover',xa,xb,21+z,21+w,center-5-a,center+5+a,center-5-b,center+5+b,-sign);
        cross('wide wing lower trimmed axial roundover',xa,xb,21+z,21+w,center-5-a,center+5,center-5-b,center+5,-sign);
        cross('wide wing lower trimmed axial roundover',xa,xb,21+z,21+w,center-5,center+5+a,center-5,center+5+b,-sign);
      }
    }
  }
  return stock;
}

export async function wingInputs(prior=null){
  const {poses}=await upperReuseInputs(prior);
  return {poses,stock:wingStock()};
}

const capacity=341;
function pack(poses,charts,part,proto){
  const referenceGroup=null; const quads=charts.length,id='upper-wing-157-158/'+proto+'/'+(part+1);
  const bounds={
    min:[0,1,2].map(i=>Math.min(...charts.flatMap(q=>q.map(p=>p[i])))),
    max:[0,1,2].map(i=>Math.max(...charts.flatMap(q=>q.map(p=>p[i])))),
  };
  const rows=[[intermediateCarrierType,0,0,0],...charts.flatMap(([a,b,c,d])=>[
    [...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d],
  ])];
  const mother={bounds,rows,regions:null,position(){throw Error('Explicit boundary domains');},
    domains:()=>charts.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)}))};
  const carrierRows=new Float32Array(4096);
  carrierRows.set(rows.flat());
  const parentSourceGroups=poses.map(row=>row.sourceGroup);
  const sourceGroups=poses.map(row=>'source001/'+row.sourceGroup+'/'+id);
  const placements=poses.map(row=>row.pose);
  const selectors=new Float32Array(placements.length*2);
  for(let i=0;i<placements.length;i++)selectors[i*2+1]=quads;
  const label=proto===0?'157／158 已核圆脚、圆肩与东横翼':'来源 '+proto+' 已核圆脚、圆肩与东横翼';
  return {key:'source001/'+id,kind:'upper157158WingBoundaries',label,carrier:true,
    definitions:[{id,offset:0,rows,mother,quads,bounds,regions:null}],
    placements,parentSourceGroups,sourceGroups,carrierRows,selectors,
    instanceBounds:poses.map(()=>bounds),surfaceQuads:poses.map(()=>quads),
    instanceRecords:poses.map((r,i)=>({id:sourceGroups[i],sourceGroup:r.sourceGroup,sourcePrototype:r.sourcePrototype,
      referenceGroup,sourceComplete:false,physicalConnections:null,materialVolume:null})),
    uiEntries:[{first:0,key:id,label,instances:placements.length}],
    usedDefinitionRows:rows.length,definitionVariableBytes:rows.length*16,vertexCapacity:6*quads,
  };
}

export async function upper157158WingBatches(prior=null){
  const [{poses,stock},response]=await Promise.all([
    wingInputs(prior),fetch(new URL('./SUPPORT.json',import.meta.url)),
  ]);
  if(!response.ok)throw Error('Upper reuse source support is unavailable');
  const {schema,families,sourceChartKeys}=await response.json();
  if(schema!=='kaopu.001-upper-157-158-shared-wing/1'||
     sourceChartKeys.some((key,i)=>key!==stock[i].key+'/'+stock[i].index)||
     sourceChartKeys.length!==stock.length)throw Error('Upper reuse source support changed identity');
  return families.flatMap(({prototype,sourceGroups,accepted})=>{
    const sourcePoses=poses.filter(r=>sourceGroups.includes(r.sourceGroup));
    if(sourcePoses.length!==sourceGroups.length)throw Error('Missing supported upper reuse pose');
    const charts=accepted.map(i=>stock[i].points);
    if(!charts.length)return [];
    const batches=Math.ceil(charts.length/capacity),span=Math.ceil(charts.length/batches);
    return Array.from({length:batches},(_,i)=>pack(sourcePoses,charts.slice(i*span,(i+1)*span),i,prototype));
  });
}



