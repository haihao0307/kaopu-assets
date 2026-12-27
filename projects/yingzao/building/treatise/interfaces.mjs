// The CAD ordinals are local to a plate. Unspecified fit, unit and chronology remain unknown.
const ids=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
const joint=(title,parts,cut,move=[],evidence=null)=>({title,parts,cut,move,evidence,contact:null,unit:null,sequence:null});
const drop=(members,x,y,lift,clearance=0)=>[members,[x,y,clearance],[0,0,lift]];
const key=(members,z)=>[members,[0,0,z],[0,0,0]];
export const sets={
 '20-2':[
 joint('槫間縫 · Round splice',[2,3],'兩段圓材保留肩面和收頸。先看端頭上下兩層，再看中間窄口如何互讓。',[drop([2],-22.0756,0,16)],'44 組同位邊界點'),
 joint('普拍方 · Rebated splice',[0,1],'一端留上半，另一端留下面的承口。寬頭後收窄，兩側直肩限制橫移。',[drop([0],-25.291356,0,11)],'28 組同位邊界點'),
 joint('普拍方 · Hooked lap',[4,5],'兩端斜面反向，在中段折回作鉤。觀察斜肩與槽底。鉤底轉折不合，停在鉤肩上方，不強行壓入。',[drop([5],-25.42843,-1.6975,11,2.68)],'兩端肩線對位，鉤底不完全吻合'),
 joint('柱口 · Forked end',[9,10,11],'柱頭留心，橫材端分成兩頰。對照柱心與端部開口，保持頂部凸出件隨柱。',[drop([11],-9.44882,0,15)],'14 組同位邊界點'),
 joint('柱口 · Straight end',[6,7,8],'直榫兩側收肩，柱側留通向頂面的槽口。對看上一組，這一端沒有分叉。',[drop([7],-9.44882,0,15)],'6 組同位邊界點'),
 joint('梁柱對卯 · Opposed tenons',ids(12,18),'兩邊梁舌各留一半斜掌，左右相向。先對齊兩掌的方孔，再看橫銷通道。',[[[12,13],[-15.7461,0,0],[0,0,0]],[[15,16],[15.75,0,0],[0,0,0]],[[14],[0,-18.267716,0],[0,0,0],true]],'依孔心推定，非實測施工順序')
 ],
 '14-1':[
 joint('昂與端木 · Cantilever',[1,2,3,4,5,6],'沿下昂斜身看上下缺口，把挑出的昂頭與上方平材分開讀。'),
 joint('上下槽肩 · Shoulders',[7,8,9,10,11,12],'對讀兩層栱身、端部及成對小件。孔距隨各自原圖，兩列不強行重合。'),
 joint('獨立長件 · Separate member',[0],'原圖在左側另列，保留其方向和尺度，名稱未證。')],
 '14-2':[
 joint('短栱與上栔 · Short arm',ids(9,12),'栱身兩端起卷，中部留肩。上方薄材與兩短件按同一軸線下降。',[key([10,11,12],-3.937008)],'同圖系列 14-3 的 8–11 號件作對讀'),
 joint('長栱與上栔 · Long arm',ids(13,16),'長短兩檔共用短件規格，兩孔間距不同。先讓薄材貼近上皮，再核左右短件。',[key([13,15,16],-3.937008)],'同圖系列 14-3 的 54–57 號件作對讀'),
 joint('兩列凸頭 · Raised ends',ids(2,7),'兩列沿同一方向，各自帶兩件小木。核對上部凸起、底口與兩端的相對高度。'),
 joint('轉面同規 · Rotated forms',[0,1,8,18],'兩種長度各有一對同規件。比較平置和轉面後的開口，保留原圖分列。'),
 joint('單栱列 · Separate arms',[17,19,20,21],'比較中央開口、上肩和兩端卷殺。這一列是分件圖，未認定彼此相接。')],
 '14-3':[
 joint('中央鋪作 · Main cluster',ids(0,61).filter(i=>![8,9,10,11,54,55,56,57].includes(i)),'從下方承座往上看，縱橫栱交疊，下昂穿過各層。分列的兩組樣件另看。'),
 joint('短栱合樣 · Short arm',ids(8,11),'與 14-2 短栱對讀，依此圖原位核對上栔兩端和短件外露量。'),
 joint('長栱合樣 · Long arm',ids(54,57),'與 14-2 長栱對讀，核對薄材底面和栱身上皮。'),
 joint('斜身與橫材 · Inclined arm',[43,44,45,47,49,50,51,60,61],'沿中線讀上下材的錯層、斜槽和穿行空間。此項為局部篩選。')]
};
// The assembly graph is local to its plate. These are observed apertures
// and inferred mates. They do not assert load paths or construction order.
const jointPorts=[
 [[2,3,'圓材頸口',44]],[[0,1,'階肩與承口',28]],[[5,4,'鉤底錯位',null]],
 [[11,9,'雙頰與柱口',14],[10,9,'柱頂凸頭',null]],
 [[7,6,'直榫與柱口',6],[8,6,'柱頂凸頭',null]],
 [[12,13,'同移',null],[15,16,'同移',null],[13,17,'掌入柱',null],[16,17,'掌入柱',null],
  [13,16,'相向斜掌',null],[14,13,'銷穿右掌',null],[14,16,'銷穿左掌',null],[14,17,'銷穿柱',null],[18,17,'柱頂凸頭',null]]
];
for(const [i,ports] of jointPorts.entries())sets['20-2'][i].ports=ports.map(([member,mate,feature,coincident])=>({
 member,mate,feature,coincident,contact:null
}));
for(const [i,arm,strip,a,b,sample] of [[0,9,10,11,12,8],[1,14,13,15,16,54]]){
 const g=sets['14-2'][i];
 g.ports=[{member:strip,mate:arm,feature:'上栔'},...[a,b].flatMap(member=>[arm,strip].map(mate=>({member,mate,feature:'短件'})))].map(p=>({...p,contact:null}));
 g.control={plate:'14-3',pairs:g.parts.map((id,k)=>[id,sample+k])};
}
export const doctrine={
 '05-1':'單栱在一層承接兩端枓。對讀正面和轉面，核對枓口方向。',
 '05-2':'重栱上下疊置。沿兩端枓追看下栱如何托起上一層。',
 '05-3':'枓口跳向外伸出。先看枓口，再沿伸出的栱身看挑端。',
 '05-4':'把頭絞項造。由側面辨明相交的橫材和縱材，對讀正面兩端承枓。',
 '05-5':'四鋪作向外插昂。沿昂身看外端下挑和內端上收。',
 '05-6':'四鋪作裏外各一抄。比較兩側卷頭和壁內重栱的承托層次。',
 '06-1':'五鋪作外一杪一下昂，裏兩杪。沿中線看兩側各跳的橫栱。',
 '06-2':'外一杪雙下昂，裏轉五鋪作。比較兩支昂身斜率和落枓位置。',
 '07-1':'七鋪作外雙杪雙下昂。逐跳核對橫栱、端枓和裏轉三杪。',
 '07-2':'八鋪作外雙杪三下昂。沿最長一支昂身向內追到尾部，核對下層支點。',
 '08-1':'五鋪作上昂。看昂身向外上挑，逐跳找出承托橫材。',
 '08-2':'六鋪作上昂。比較偷心跳與當中騎枓栱，分清有無橫栱的位置。',
 '09-1':'七鋪作上昂。沿中軸讀偷心跳和當中橫向騎枓栱的落位。',
 '09-2':'八鋪作上昂。對讀裏外出跳，按圖核對當中騎枓栱和外端承托。',
 '10-1':'從下向上看一杪一昂。先定底枓，再看昂尾穿過的層次。',
 '10-2':'六鋪作一杪兩昂。對照下一圖，總跳數相近，挑出次序不同。',
 '10-3':'六鋪作兩杪一昂。先看兩層平出的栱，再追蹤下昂的斜向。',
 '10-4':'單栱七鋪作兩杪兩昂。對照每跳端枓，讀兩昂的前後關係。',
 '10-5':'單栱八鋪作。辨認三支下昂，依圖各看昂頭和昂尾。',
 '12-1':'平坐纏柱造。對照轉角、柱頭和補間，看四鋪作出卷頭與壁內重栱。',
 '12-2':'五鋪作纏柱造。沿角柱轉入兩側，對照出卷頭與逐跳橫栱。',
 '13-1':'六鋪作重栱。沿柱列比較柱頭與補間，向外逐跳讀卷頭。',
 '13-2':'七鋪作纏柱造。分看壁內、外跳和上層平坐的承接位置。',
 '13-3':'上昂向外斜升，留意偷心跳與當中騎枓栱。對讀上方平坐。',
 '15-1':'轉角四鋪作。由角柱看壁內重栱、插下昂及相鄰的補間鋪作。',
 '15-2':'轉角五鋪作。沿斜出方向追到角部，再比較正面單杪單下昂。',
 '16-1':'轉角六鋪作。逐跳看兩支下昂和兩向橫栱如何在角部交接。',
 '16-2':'蝦須栱。沿角部觀察兩側來向與折轉。圖版只作轉角同題對讀。',
 '17-1':'轉角七鋪作。核對雙杪雙下昂、斜出構件與角梁下方層次。',
 '18-1':'轉角八鋪作。由角柱追到三下昂，並讀柱頭、補間和轉角三處。',
 '01-1':'材分是同一套構件的比例基準，未指定材等時不換算實長。',
 '01-2':'枓開口承栱，栱再承上層枓。交叉口與順向口分開讀。',
 '02-1-1':'華栱由中心向外出跳。對照兩端卷頭、上肩和中央交接位。',
 '02-1-2':'觀察栱身騎過槽位處，辨認穿行方向和兩側留肩。',
 '02-1-3':'一端卷頭，另一端與後方木件相接。對比兩卷頭的通長形態。',
 '02-2':'泥道栱沿柱列方向安置。對讀栱心與兩端枓位，留意卷殺起點。',
 '02-3':'瓜子栱與出跳的華栱橫交，中央缺口定位，兩端承托上層。',
 '02-4':'令栱處於出跳端。留意栱背與上方承件的開口方向。',
 '02-5':'慢栱在重栱中居上，跨度較大。比較栱心與兩端的坐枓位置。',
 '02-6':'對讀中段交接與兩端留材，避免把相連的栱當成等距短栱。',
 '03-1-1':'柱頭方櫨枓上留耳，中間開交叉口。看底部枓欹如何由寬收窄。',
 '03-1-2':'方、圜兩種角柱櫨枓均須照顧轉角方向。比較枓底與斜口留耳。',
 '03-2-1':'兩道槽互相垂直，四角留耳。十字口供兩向木件相交。',
 '03-2-2':'替木下順身開槽，兩側留耳。沿替木長向看兩肩。',
 '03-2-3':'交栿枓承室內梁栿。沿梁底看承面，再看兩耳如何夾住梁側。',
 '03-2-4':'騎昂處的下口按斜身讓位。上部承口與下部斜口分兩面核對。',
 '03-3-1':'齊心枓置於栱心。對照中軸、耳間開口與下部承面。',
 '03-3-2':'原站兩條題名共址，保留原圖，不另定作法。',
 '03-4':'散枓在栱兩端橫向開口。辨認兩耳與栱頭的寬度關係。',
 '04-1':'先認斜向下昂，再辨外挑端的卷殺和耍頭，切口方向依各件本身。',
 '04-2':'從側面讀批竹昂端部的斜削，再看上下面如何接回昂身。',
 '11':'叉柱造由上層柱腳向下對準下層鋪作。核對柱腳分口與相交木件。',
 '19-0':'依跨距對讀平梁、劄牽、乳栿與長栿。月梁保留中段與兩端起伏。',
 '20-1-1':'比較額端收肩與柱頭開口，先定柱心再核對兩端。',
 '20-1-2':'看柱腳與柱頭橫向偏移，左右各自取值。額端與柱面隨位置配合。',
 '20-3':'梭柱沿高度分段收分，柱頭輪廓與柱腳的落點分開核對。',
 '21':'以當心柱列為基準，向兩端核對柱頭生起和額的標高。',
 '22-1':'比較子角梁和大角梁的疊置及伸出方向，分清端頭斜削和搭接面。',
 '22-2':'沿兩坡相交位追蹤角梁，檢查轉角與山面接續。',
 '22-3':'順四坡轉角查角梁及相鄰木件的正交與斜交。',
 '23':'蜀柱在梁上起承，叉手斜抵上部，襻間沿架間延續。分開查各自落點。',
 '24-1':'替木放在上部橫材之下，逐一查上皮、兩端和下承位。',
 '24-2':'沿山面坡向追蹤摶風版，在轉折處核對接縫及收口。',
 '24-3':'蜀柱直承，叉手和托腳各有斜向。對讀斜材上端與下端的承點。',
 '25-1':'檐椽外接飛子，沿檐口對讀大小連檐與鷰頷版。',
 '25-3':'由正身轉入角部，逐根核對布椽方向與檐端連續性。'
};
export function register(id,entries){
 const groups=sets[id]??[];
 for(const g of groups){
  if(g.parts.some(i=>entries[i]?.id!==i)||new Set(g.parts).size!==g.parts.length)throw Error('構件身份不符 '+id);
  if(g.ports?.some(p=>p.member!=null&&(!g.parts.includes(p.member)||!g.parts.includes(p.mate))))throw Error('接口不屬本組');
  if(g.move.some(([parts])=>parts.some(i=>!g.parts.includes(i))))throw Error('試合對象不符');
 }
 if(groups.length&&new Set(groups.flatMap(g=>g.parts)).size!==entries.length)throw Error('分組未齊 '+id);
 return groups;
}
const ease=t=>{const x=Math.min(1,Math.max(0,t));return x*x*(3-2*x)};
export function pose(group,t){
 const shifts=new Map();
 for(const [parts,target,rise,pin] of group.move){
  const u=pin?ease((t-.72)/.28):ease(t/(group.move.some(row=>row[3])?.72:1));
  const lift=ease(t/.25)-ease((t-.66)/.34);
  const travel=rise[2]?ease((t-.25)/.41):u;
  const delta=target.map((v,j)=>v*travel+rise[j]*lift);
  for(const id of parts)shifts.set(id,delta);
 }
 return shifts;
}

// Same mother for a transverse member and both terminal bearings. Placement
// uses native centres (including the measured residual), not display mesh bounds.
export function arrangements(doc,compiled){
 const result=[...register(doc.id,compiled.entries)];
 for(const [root,long,up,sign,gauge,ends] of doc.armSets||[]){
  if(![1,-1].includes(sign)||long===up||ends.length!==2)throw Error('承位方向未定');
  const axis=[0,0,0];axis[up]=sign;
  const width=3-long-up;
  const ports=ends.map(([id,a,b,error],i)=>{
   const m=compiled.entries[id];
   if(m.parent!==root||m.slot!==i+1||m.owner!=null)throw Error('端枓依附不符');
   const offset=doc.parts[id].slice(2,5).map((v,j)=>v-doc.parts[root][2+j]);
   const nominal=axis.map((x,j)=>j===long?(2*i-1)*(gauge[long]-gauge[width])/2:x*(gauge[up]+gauge[width])/2);
   const residual=offset.map((x,j)=>x-nominal[j]);
   if(Math.max(...residual.map(Math.abs))>.0011)throw Error('承位超差');
   return {id,root,slot:i+1,offset,nominal,residual,records:[a,b],error,contact:null};
  });
  const [l,r]=ports.map(p=>p.id);
  const pull=axis.map(v=>v*gauge[width]*1.3);
  result.push({...joint('栱 '+root+' · 枓 '+l+' / '+r,[root,l,r],
   '栱身 '+root+' 兩端各承一枓。沿承面法向提開 '+l+'、'+r+'，再按原位落回。枓心距 '+(gauge[long]-gauge[width]).toFixed(3)+'（模型值）。',
   [[[l,r],pull,[0,0,0]]],'原圖位置 · Model positions'),axis,long,ports,withdraw:true});
 }
 return result;
}
