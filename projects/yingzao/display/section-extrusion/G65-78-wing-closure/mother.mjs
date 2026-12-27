import {longBeamCarrierType} from '../F01-long/mother.mjs';
import {profileExtrusion} from '../../../r48/profile-extrusion.mjs';

const source=new URL('../G24-78-cross-wings/wings.native.json',import.meta.url);
const u=.3579101, z0=21*u, z1=15*u, z2=25*u;
const band=[u,9*u], width=10*u, cx=46*u-.000058, cy=5*u;
const identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const scale=x=>x*u-.000058;
const cw=([x,y,z])=>[cx+y-cy,cy-x+cx,z];
const reverse=q=>[q[1],q[0],q[3],q[2]];

export function wing78Stock(){
  const result=[];
  for(const count of [574,740]){
    const add=(label,q,sign=1,rotate=true)=>{
      result.push({count,label,points:sign>0?q:reverse(q)});
      if(rotate){
        const turn=q.map(cw);
        result.push({count,label,points:sign>0?turn:reverse(turn)});
      }
    };
    const deck=(label,x0,x1,y0,y1,z,sign=1)=>add(label,
      [[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]],sign);
    const yWall=(label,y,x0,x1,lo,hi,sign)=>add(label,
      [[x0,y,lo],[x0,y,hi],[x1,y,hi],[x1,y,lo]],sign);
    const xWall=(label,x,y0,y1,lo,hi,sign)=>add(label,
      [[x,y0,lo],[x,y1,lo],[x,y1,hi],[x,y0,hi]],sign);
    const polygonWall=(label,outline,y,sign,onX=false)=>{
      const caps=profileExtrusion({axis:1,range:[y,y+1],outline},identity).filter(d=>d.kind==='cap');
      for(const cap of caps){
        const p=[[0,0],[1,0],[1,1],[0,1]].map(uv=>cap.position(...uv));
        if(p[0][1]!==y)continue;
        if(onX)add(label,p.map(([a,b,c])=>[b,a,c]),sign,false);
        else add(label,p,-sign);
      }
    };
    const lip=(label,[x0,z0],[x1,z1],a,b,sign)=>add(label,
      [[x0,a,z0],[x1,a,z1],[x1,b,z1],[x0,b,z0]],sign);
    const offsets=[0,.09310,.33869,2*u];
    const rises=[0,.54123,1.032425,4*u];
    const returns=([a,h],sign)=>offsets.map((x,i)=>[a+sign*x,h+rises[i]]);
    const capsule=(a,b,h,ceiling)=>{
      const low=[[a,h],[a+.14386,h-.53687],[a+.53687,h-.92987],[a+3*u,h-3*u],
        [b-3*u,h-3*u],[b-.53687,h-.92987],[b-.14386,h-.53687],[b,h]];
      const east=returns([b,h],-1), west=returns([a,h],1);
      return [...low,...east.slice(1),[east.at(-1)[0],ceiling],[west.at(-1)[0],ceiling],...west.slice(1).reverse()];
    };
    const coverCapsule=(a,b,h,ceiling)=>{
      const outline=capsule(a,b,h,ceiling);
      for(const [y,sign] of [[band[0],-1],[band[1],1]])polygonWall('圆肩内缩侧框',outline,y,sign);
    };
    const crown=(a,b,h,ceiling,leftSign,rightSign)=>{
      const end=b-2*u-(b<15?.00016:0);
      deck('轴向上承面',a+2*u,end,...band,ceiling);
      for(const [x,sign] of [[a,leftSign],[b,rightSign]]){
        const slope=returns([x,h],sign);
        for(let j=0;j<slope.length-1;j++)lip('圆肩共用三段轮廓',slope[j],slope[j+1],...band,sign);
        xWall('上承短立壁',slope.at(-1)[0],...band,h+4*u,ceiling,-sign);
      }
    };
    if(count===574){
      for(const [a,b] of [[24,40],[52,70]]){
        coverCapsule(scale(a),scale(b),z1,z0);
        crown(scale(a),scale(b),z1,z0,1,-1);
      }
    }else{
      coverCapsule(scale(10),scale(40),36*u,42*u);
      crown(scale(10),scale(40),36*u,42*u,1,-1);
      for(const [a,b] of [[14,24],[70,82]])deck('下层四翼底面',scale(a),scale(b),-u,11*u,z1,-1);
      deck('长向翼底伸段',scale(70),scale(82),-2*u,12*u,z1,-1);
      for(const [a,b] of [[12,26],[68,71],[81,84]]){
        deck('下层承面',scale(a),scale(b),0,width,z0);
        for(const [y,sign] of [[0,1],[width,-1]])yWall('下层承面回壁',y,scale(a),scale(b),z0,(a===12?25:23)*u,sign);
      }
      for(const [a,b] of [[12,26],[68,71],[81,84]]){
        for(const [y0,y1] of [[-3*u,0],[width,13*u]])deck('正交接口外伸承面',scale(a),scale(b),y0,y1,z2);
      }
      deck('双端座中央承面',scale(71),scale(81),-4*u,14*u,z0);
      deck('双端座凸肩',scale(69.5),scale(71),0,width,23*u);
      deck('双端座凸肩',scale(81),scale(82.5),0,width,23*u);
      for(const [x0,x1] of [[68,69.5],[82.5,84]])deck('横承口中带底',scale(x0),scale(x1),0,width,z0);
      for(const [y0,y1] of [[-2,-1],[11,12]])deck('长向翼底外缘',scale(70),scale(82),y0*u,y1*u,z1,-1);
      for(const [y0,y1] of [[-4,-3],[13,14]])for(const n of [68,81]){
        deck('端座外托口',scale(n),scale(n+3),y0*u,y1*u,z2);
      }
      const notched=(a,b,surface,cut,y,sign)=>{
        const notchHalf=5;
        const low=46-notchHalf, high=46+notchHalf;
        const poly=[[a,surface],[b,surface],[b,25],[high,25],[high,cut],[low,cut],[low,25],[a,25]]
          .map(([x,z])=>[scale(x),z*u]);
        polygonWall('下层承槽端部截面',poly,y,sign);
      };
      for(const [d0,d1,a,b,floor,cut] of [[20,34,37,55,19,21],[35,51,37,55,19,21],[38,50,37,55,21,23]]){
        const b0=cy-d0*u,b1=cy-d1*u;
        notched(a,b,floor,cut,b0,1);
        notched(a,b,floor,cut,b1,-1);
      }
      for(const [p,q,lo,hi] of [[-6.08446,-11.81101,37,55],[-7.15819,-10.73728,37,55],[13.95847,8.94774,38,54]]){
        for(const [y,sign] of [[p,-1],[q,1]]){
          for(const [bottom,notch] of [[19,21],[21,23]])notched(lo,hi,bottom,notch,y,sign);
          for(const [bottom,notch] of [[19,21],[21,23]])notched(lo,hi,bottom,notch,y,-sign);
        }
      }
      for(const [x0,x1,side] of [[14,24,1],[70,82,2]]){
        for(const [sy,sign] of [[-1,-1],[1,1]]){
          const shoulder=returns([cy+sy*(5+side)*u,z1],sy);
          for(let j=0;j<3;j++){
            const [a,zA]=shoulder[j],[b,zB]=shoulder[j+1];
            const expand=offsets[j],next=offsets[j+1];
            add('承座底部三段圆弧',[
              [scale(x0)-expand,a,zA],[scale(x1)+expand,a,zA],
              [scale(x1)+next,b,zB],[scale(x0)-next,b,zB],
            ],-sign);
          }
        }
      }
      for(const [y,sign] of [[0,1],[width,-1]]){
        for(const [a,flip] of [[68,1],[84,-1]]){
          const profile=[[0,21],[1.5,21],[1.5,23],[3,23],[3,25],[0,25]];
          polygonWall('交叉错级侧口',profile.map(([x,z])=>[scale(a+flip*x),z*u]),y,sign);
        }
      }
      for(const [x,sign] of [[69.5,-1],[82.5,1]]){
        add('交叉短立肩',[[scale(x),0,21*u],[scale(x),width,21*u],[scale(x),width,23*u],[scale(x),0,23*u]],sign,false);
      }
      for(const [start,end,outer,base,throat] of [[12,26,3,19,21],[68,84,4,19,21],[81,71,4,21,23]]){
        const cap=[[-outer,base],[10+outer,base],[10+outer,25],[10,25],[10,throat],[0,throat],[0,25],[-outer,25]];
        for(const [x,sign] of [[start,-1],[end,1]]){
          polygonWall('交叉座端口共用梯形空槽',cap.map(([y,z])=>[y*u,z*u]),scale(x),sign,true);
        }
      }
      for(const [y,sign] of [[-4,-1],[14,1]])yWall('口内宽横承壁',y*u,scale(71),scale(81),19*u,21*u,sign);
      for(const [y,sign] of [[-31.5,-1],[-30,1],[-20,-1],[-18.5,1]]){
        const q=[[scale(41),y*u,21*u],[scale(41),y*u,23*u],[scale(51),y*u,23*u],[scale(51),y*u,21*u]];
        add('口内竖直短端',q,sign,false);
      }
      for(const [a,b,d0,d1] of [[39,53,-31,-19],[40,52,27,37]]){
        for(const [y,sign] of [[d0,-1],[d1,1]]){
          const shoulder=returns([y*u,z1],sign);
          for(let j=0;j<3;j++){
            const [q,zA]=shoulder[j],[r,zB]=shoulder[j+1];
            const lo=offsets[j],hi=offsets[j+1];
            const quad=[[scale(a)-lo,q,zA],[scale(b)+lo,q,zA],
                        [scale(b)+hi,r,zB],[scale(a)-hi,r,zB]];
            add('正交座底共用圆肩',quad,-sign,false);
            add('正交座底共用圆肩',quad.map(([x,y,z])=>[cx-y+cy,cy+x-cx,z]),-sign,false);
          }
        }
      }
      for(const [y,sign] of [[-3*u,-1],[13*u,1]])yWall('边座竖直承口',y,12*u,26*u,19*u,25*u,sign);
      for(const [y,sign] of [[-4*u,-1],[14*u,1]]){
        for(const a of [68,81]){
          const b=a+3, c=(a+b)/2;
          const outline=[[a,19],[b,19],[b,25],[a,25]].map(q=>q.map(scale));
          polygonWall('错口座端墙',outline,y,sign);
          xWall('错口座宽肩',scale(c),Math.min(y,0),Math.max(y,0),z0,23*u,sign);
        }
      }
    }
  }
  return result;
}

export async function wing78Input(){
  const r=await fetch(source);
  if(!r.ok)throw Error('Missing G24 78 original pose data');
  const doc=await r.json();
  if(doc.schema!=='kaopu.001-78-crossed-wings/1')throw Error('Unexpected 78 wing poses');
  return {stock:wing78Stock(),rows:doc.definitions[0].instances};
}

function batch(stock,indices,rows,id){
  const charts=indices.map(i=>stock[i].points),quads=charts.length,points=charts.flat();
  const bounds={min:[0,1,2].map(i=>Math.min(...points.map(p=>p[i]))),
    max:[0,1,2].map(i=>Math.max(...points.map(p=>p[i])))};
  const data=[[longBeamCarrierType,0,0,0],...charts.flatMap(([a,b,c,d])=>[
    [...a,b[0]],[b[1],b[2],c[0],c[1]],[c[2],...d],
  ])];
  const mother={bounds,rows:data,regions:null,position(){throw Error('78 uses explicit section boundaries');},
    domains:()=>charts.map(([a,b,c,d])=>({position:(u,v)=>mix(mix(a,b,u),mix(d,c,u),v)}))};
  const key='source001/'+id,label='78 交叠翼圆肩和相交承座';
  const parentSourceGroups=rows.map(row=>row.sourceGroup);
  const sourceGroups=parentSourceGroups.map(g=>'source001/'+g+'/'+id);
  const placements=rows.map(row=>row.transform);
  const carrierRows=new Float32Array(4096),selectors=new Float32Array(placements.length*2);
  carrierRows.set(data.flat());
  for(let i=0;i<placements.length;i++)selectors[2*i+1]=quads;
  return {key,kind:'wing78Shoulder',label,carrier:true,
    definitions:[{id,offset:0,rows:data,mother,quads,bounds,regions:null}],placements,parentSourceGroups,sourceGroups,carrierRows,selectors,
    instanceBounds:placements.map(()=>bounds),surfaceQuads:placements.map(()=>quads),
    instanceRecords:rows.map(({sourceGroup},i)=>({id:sourceGroups[i],sourceGroup,sourcePrototype:78,sourceComplete:false,
      physicalConnections:null,materialVolume:null})),
    uiEntries:[{first:0,key:id,label,instances:placements.length}],
    usedDefinitionRows:data.length,definitionVariableBytes:data.length*16,vertexCapacity:6*quads};
}

export async function wing78FinishBatches(){
  const [{stock,rows},response]=await Promise.all([wing78Input(),fetch(new URL('./SUPPORT.json',import.meta.url))]);
  if(!response.ok)throw Error('Missing approved 78 boundaries');
  const doc=await response.json();
  if(doc.schema!=='kaopu.001-78-wing-shoulder/1')throw Error('Unexpected 78 wing proof');
  return Object.entries(doc.accepted).map(([count,indices])=>batch(stock,indices,rows,'78-wing-shoulder-'+count));
}



