import {roofShoulderCharts} from '../../display/section-extrusion/G48-roof-long-shoulders/mother.mjs';
import {RoofLongOuter} from '../../display/section-extrusion/G07-257-291/mother.mjs';
// Only the measured half at this eave is needed. Reference 34 has a shortened
// upper lip, a 0.001 displaced lining and the open edge on one cheek.
export function shaped({run,extra}){
  const pars={length:run+145,topNear:15.748032,topFar:run,centerNear:27.16535,centerFar:run,
    toe1:0,toe0:11.41732,capFrom:run+145-11.41732,capTo:run+145};
  const lines=roofShoulderCharts(pars);
  if(lines.length!==126)throw Error('收肩母体接口变化');
  // Upper, heel, crown and transition. End extrusion is a separate member.
  const profiles=lines.slice(0,24).concat(lines.slice(45,85));
  const trim=profiles.filter((_,i)=>extra||i!==1).map(q=>q.map(([x,y,z])=>{
    if(y===0&&x>7.15&&x<7.4)x=7.48031;
    if(y>27.28&&y<27.29&&Math.abs(x-5.51852)<.001)y=27.28673;
    if(Math.abs(y-28.16535)<.0001)y=run;
    return [x,y,z];
  }));
  const top=RoofLongOuter(pars).quads[10];trim.push([top[0],top[1],top[3],top[2]]);
  if(extra){
    const x=.00671;
    trim.push([[0,run,13.44298],[0,run+extra,13.44298],[x,run+extra-11.41732,5.45862],[x,run,5.45862]]);
  }
  return trim;
}

