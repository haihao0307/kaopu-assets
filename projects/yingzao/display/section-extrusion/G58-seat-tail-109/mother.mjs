import {longBeamCarrierType} from '../F01-long/mother.mjs';

const origin=new URL('../G20-109-seat-tail/parts.native.json',import.meta.url);
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);

export function tail109Stock(){
  const stock=[];
  const add=(label,dir,q)=>stock.push({label,points:dir>0?q:[q[1],q[0],q[3],q[2]]});
  const width=3.9370079,inset=.3937008;
  const pitch=Math.tan(Math.PI/12);
  const levels=[[29.24644,0],[14.77401,4.68149],[.301565,9.36298],[16.24645,20.97202]];
  const grade=(key,x)=>levels[key][1]+(x-levels[key][0])*pitch;
  const lip=(label,a,b,zA,zB,y0,y1,dir)=>add(label,dir,[[a,y0,zA],[b,y0,zB],[b,y1,zB],[a,y1,zA]]);
  const flank=(label,y,a,b,lo,hi,normal)=>add(label,normal,[[a,y,lo(a)],[a,y,hi(a)],[b,y,hi(b)],[b,y,lo(b)]]);
  const end=(label,x,y0,y1,z0,z1,dir)=>add(label,dir,[[x,y0,z0],[x,y1,z0],[x,y1,z1],[x,y0,z1]]);
  const fixed=z=>()=>z;
  const line=([a,c],[b,d])=>x=>c+(d-c)*(x-a)/(b-a);
  const run=[
    [0,-1,29.24644,45.192],
    [1,-1,14.77401,122.33373],[1,1,45.19133,122.33373],
    [2,-1,.301565,90.38971],[2,1,30.71889,90.38971],
    [3,1,16.24645,45.192],
  ];
  for(const [tier,dir,a,b] of run){
    lip('共享十五度轴向斜床',a,b,grade(tier,a),grade(tier,b),0,width,dir);
  }

  // Three return heads share the measured bent shoulder and its depth
  // stations. The middle head has its own survey-specific rise.
  const shape=[
    [[.09777,10.12357],[2.63280,11.07578],[5.00898,12.37457],[7.17920,13.99420],
      [9.10044,15.90259],[10.73464,18.06186]],
    [[14.57021,5.44208],[17.124375,6.50458],[19.508265,7.90808],[21.67664,9.62589],
      [23.58834,11.62543],[25.20708,13.86871]],
    [[29.042655,.76059],[31.577685,1.7128],[33.95386,3.0116],[36.12408,4.63123],
      [38.04532,6.53961],[39.67952,8.69888]],
  ];
  const terminal=[16.24645,30.71889,45.19133];
  const firstTop=[20.97202,17.51328,12.83179];
  const lowerTier=[2,1,0],reach=45.192;
  const heel=(a,z)=>{
    const cx=2.06638322,cy=-.04893823,r=Math.hypot(cx,cy);
    const angle0=Math.atan2(-cy,-cx),angle1=Math.atan2(1.57480-cy,.78740-cx);
    return Array.from({length:4},(_,k)=>{
      const t=angle0+(angle1-angle0)*k/3;
      return [a+cx+r*Math.cos(t),z+cy+r*Math.sin(t)];
    });
  };
  const shoulderEnds=(i)=>{
    const end=terminal[i],base=shape[i].at(-1)[1];
    return [...heel(end-.7874,base),[end,firstTop[i]]];
  };
  const outline=(i)=>[...shape[i],...shoulderEnds(i)];
  const braced=(i,y,normal)=>{
    const lo=x=>grade(lowerTier[i],x),trace=outline(i),start=levels[lowerTier[i]][0];
    for(const [j,a] of trace.slice(0,-1).entries()){
      const b=trace[j+1],l=Math.max(a[0],start),r=b[0];
      if(r>l+1e-7)flank('斜床侧向弧头边界',y,l,r,lo,line(a,b),normal);
    }
  };
  for(const [y,normal] of [[0,-1],[width,1]]){
    for(const i of [0,1,2]){
      braced(i,y,normal);
      const [start,z]=levels[lowerTier[i]],a=shape[i][0],b=shape[i][1];
      flank('弧头斜切外侧边',y,a[0],start,line(a,[start,z]),line(a,b),normal);
    }
    flank('上层斜床侧伸段',y,terminal[0],reach,x=>grade(2,x),x=>grade(3,x),normal);
    flank('中层斜床侧伸段',y,terminal[1],reach,x=>grade(1,x),x=>grade(2,x),normal);
    flank('中层斜床上侧绕行',y,terminal[1],reach,x=>grade(1,x),x=>grade(2,x),normal);
    // Where a paired head rises above the lower sloped plate, its
    // profile remains a continuous opening boundary.
    for(const [i,shapeRow] of [[0,shape[0]],[1,shape[1]],[2,shape[2]]]){
      const target=i===2?2:3;
      const a=outline(i).slice(0,-1);
      for(const [j,c] of a.slice(0,-1).entries()){
        const b=a[j+1],lo=line(c,b);
        if(b[0]>c[0]+1e-7)flank('弧头上侧连贯回边',y,c[0],b[0],lo,x=>grade(target,x),normal);
      }
    }
  }

  for(const [i,shapeRow] of shape.entries()){
    const [a,z]=shapeRow.at(-1),b=terminal[i],rim=shoulderEnds(i),zEnd=rim.at(-2)[1];
    for(const [p,q] of [[0,inset],[width-inset,width]])lip('回瓣短承肩上沿',a,b-.7874,z,z,p,q,1);
    const slope=Math.tan(Math.PI/180*23.2);
    const zEndIncline=z+(b-a)*slope;
    lip('短承肩槽顶',a,b,z,zEndIncline,inset,width-inset,1);
    for(const [p,q] of [[0,inset],[width-inset,width]])end('短承肩轴端回边',b,p,q,zEnd,firstTop[i],-1);
    end('短承肩轴端回边',b,inset,width-inset,zEndIncline,firstTop[i],-1);
    for(const [p,q] of [[0,inset],[width-inset,width]]){
      for(let j=0;j<3;j++){
        const [x0,z0]=rim[j], [x1,z1]=rim[j+1];
        lip('弧形承肩露面',x0,x1,z0,z1,p,q,1);
      }
    }
    const trace=[[a,z],...rim.slice(0,-1)];
    for(const [y,sign] of [[inset,-1],[width-inset,1]]){
      for(const [j,c] of trace.slice(0,-1).entries()){
        const e=trace[j+1];
        if(e[0]>c[0]+1e-7)flank('短承肩开口侧壁',y,c[0],e[0],line(c,e),x=>z+(x-a)*slope,sign);
      }
    }
  }
  // The three rounded heads share two concentric offsets through the
  // stock thickness. The terminal endpoint follows the sloping shoulder.
  const centers=[[-5.38120,28.56063],[8.15527,24.46644],[23.56369,19.19765]];
  const positions=[0,.767463,1.564808,width-1.564808,width-.767463,width];
  const crossRound=[0,.250756,.377741,.377741,.250756,0];
  const headAt=(i,j,yIndex)=>{
    const p=shape[i][j], r=crossRound[yIndex],y=positions[yIndex];
    if(j===0)return [p[0]-r*Math.sin(Math.PI/12),y,p[1]+r*Math.cos(Math.PI/12)];
    if(j===shape[i].length-1){
      const xDelta=r*[1.56570,1.76967,1.56570][i];
      return [p[0]-xDelta,y,p[1]-xDelta*(i===1?.428574:pitch)];
    }
    const [cx,cz]=centers[i], rad=Math.hypot(p[0]-cx,p[1]-cz);
    const radialScale=i===1?.375348/.377741:1;
    return [p[0]+radialScale*r*(cx-p[0])/rad,y,p[1]+radialScale*r*(cz-p[1])/rad];
  };
  for(const i of [0,1,2]){
    for(let y=0;y<positions.length-1;y++){
      for(let j=0;j<shape[i].length-1;j++){
        add('空域边界圆弧同心滚肩',1,[headAt(i,j,y),headAt(i,j+1,y),headAt(i,j+1,y+1),headAt(i,j,y+1)]);
      }
      const [x,z]=levels[lowerTier[i]],a=headAt(i,0,y),b=headAt(i,0,y+1);
      add('斜向轴端连续封边',-1,[[x,positions[y],z],[x,positions[y+1],z],b,a]);
    }
  }
  for(const i of [0,1,2]){
    const j=shape[i].length-1,[x,z]=shape[i][j];
    for(let y=0;y<positions.length-1;y++){
      const a=headAt(i,j,y),b=headAt(i,j,y+1);
      const y0=Math.max(a[1],inset),y1=Math.min(b[1],width-inset);
      add('斜向圆肩接续面',1,[a,[x,y0,z],[x,y1,z],b]);
    }
  }
  return stock;
}

export async function tail109Input(){
  const response=await fetch(origin);
  if(!response.ok)throw Error('Missing G20 109 original pose data');
  const doc=await response.json();
  if(doc.schema!=='kaopu.001-109-bearing-tail/1')throw Error('Unexpected G20 109 source');
  return {stock:tail109Stock(),rows:doc.definitions.find(row=>row.part==='tail').instances};
}

function pack(stock,indices,rows,id){
  const charts=indices.map(i=>stock[i].points),quads=charts.length,points=charts.flat();
  const bounds={min:[0,1,2].map(i=>Math.min(...points.map(p=>p[i]))),
    max:[0,1,2].map(i=>Math.max(...points.map(p=>p[i])))};
  const data=[[longBeamCarrierType,0,0,0],...charts.flatMap(([a,b,c,d])=>[
    [...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d],
  ])];
  const mother={bounds,rows:data,regions:null,position(){throw Error('Explicit 109 tail boundary domains');},
    domains:()=>charts.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)}))};
  const key='source001/'+id,label='109 多坡同轴斜床与短承肩';
  const parentSourceGroups=rows.map(row=>row.sourceGroup);
  const sourceGroups=parentSourceGroups.map(g=>'source001/'+g+'/'+id);
  const placements=rows.map(row=>row.transform);
  const carrierRows=new Float32Array(4096),selectors=new Float32Array(placements.length*2);
  carrierRows.set(data.flat());
  for(let i=0;i<placements.length;i++)selectors[2*i+1]=quads;
  return {key,kind:'seatTail109Finish',label,carrier:true,
    definitions:[{id,offset:0,rows:data,mother,quads,bounds,regions:null}],placements,parentSourceGroups,sourceGroups,carrierRows,selectors,
    instanceBounds:placements.map(()=>bounds),surfaceQuads:placements.map(()=>quads),
    instanceRecords:rows.map(({sourceGroup},i)=>({id:sourceGroups[i],sourceGroup,sourcePrototype:109,sourceComplete:false,
      physicalConnections:null,materialVolume:null})),
    uiEntries:[{first:0,key:id,label,instances:placements.length}],
    usedDefinitionRows:data.length,definitionVariableBytes:data.length*16,vertexCapacity:6*quads};
}

export async function seatTail109FinishBatches(){
  const [{stock,rows},r]=await Promise.all([tail109Input(),fetch(new URL('./SUPPORT.json',import.meta.url))]);
  if(!r.ok)throw Error('Missing approved 109 directed boundaries');
  const {schema,accepted}=await r.json();
  if(schema!=='kaopu.001-109-shared-tail-finish/1')throw Error('Unexpected 109 directed proof');
  return [pack(stock,accepted,rows,'109-tail-finish')];
}




