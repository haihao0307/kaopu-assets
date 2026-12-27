// Plate 9, SSID-11326651. New lettering is separate from the scanned facsimile.
// The printed commentary and the base text differ in the direction of division.
const common=[
 '凡栱之廣厚並如材。栱頭上留六分，下殺九分。其九分勻分為四（或五）大分，又從栱頭順身量為四（或五）瓣。',
 '各以逐瓣之首，自上而至下，與逐瓣之末，自內而至外，以真尺對斜畫定，然後斫造。',
 '栱兩頭及中心各留坐枓處，餘並為栱眼，深三分。如造足材栱，則更加一栔，隱出心枓及栱眼。'
];
const headings={
 '02-1-1':'一曰 華栱（足材栱也。）',
 '02-1-2':'騎槽擔栱',
 '02-1-3':'丁頭栱',
 '02-2':'二曰 泥道栱',
 '02-3':'三曰 瓜子栱',
 '02-4':'四曰 令栱',
 '02-5':'五曰 慢栱（騎栿及至角則用足材）',
 '02-6':'附　鴛鴦交手栱'
};
const tails={
 '02-1-1':['其長 72 分，以四瓣卷殺，每瓣長 4 分。','4　4　4　4'],
 '02-1-2':['其長隨所出之跳，加之。'],
 '02-1-3':['其長 33 分。','入柱者用雙卯，長 6 分至 7 分。'],
 '02-2':['其長 62 分，以四瓣卷殺，每瓣長 3½ 分。','3½　3½　3½　3½'],
 '02-3':['其長 62 分，以四瓣卷殺，每瓣長 4 分。','4　4　4　4'],
 '02-4':['其長 72 分，以五瓣卷殺，每瓣長 4 分。','4　4　4　4　4','若裏跳騎栿，則用足材。'],
 '02-5':['其長 92 分，以四瓣卷殺，每瓣長 3 分。','3　3　3　3'],
 '02-6':['凡栱至角相連長兩跳者，則當心施枓，枓底兩面相交隱出栱頭，謂之鴛鴦交手栱。']
};

// Each entry is a selected caption, not a transcription of the whole folio.
// v records vertical columns in their original reading order.
const v=(...columns)=>({columns});
const order='總鋪作次序',corner='殿閣亭榭等鋪作轉角正樣',cornerNames='轉角鋪作　補間鋪作　柱頭鋪作';
const mortises='絞割鋪作栱昂枓等所用卯口',platform='造平坐之制之二',keyName='合柱鼓卯第七';
const joints=['槫間縫　螳螂頭口','普拍方間縫　螳螂頭口','普拍方間縫　勾頭搭掌','梁柱鑷口鼓卯','梁柱鼓卯','梁柱對卯'];
const dimensions={
 '02-1-1':'兩卷頭　其長 72 分　廣 20 分　深 5 分。子廕　廣 10 分　深 1 分。栱眼　深 3 分。',
 '02-2':'廣 8 分　深 10 分　栱眼深 3 分。',
 '02-3':'廣 8 分　深 10 分　栱眼深 3 分。',
 '02-4':'廣 8 分　深 10 分　栱眼深 3 分。',
 '02-5':'廣 8 分　深 10 分　栱眼深 3 分。'
};
const excerpts={
 '01-1':['大木作制度圖樣一','材','第一等　第二等　第三等　第四等','第五等　第六等　第七等　第八等','材　栔'],
 '01-2':['材栱部分名稱圖','替木　令栱　散枓　交互枓','耍頭　慢栱　瓜子栱　泥道栱　櫨枓'],
 '03-1-1':['一曰 櫨枓',v('柱頭用方櫨枓'),'長 32 分　高 20 分','上 8 分為耳　中 4 分為平　下 8 分為欹'],
 '03-1-2':['一曰 櫨枓','角柱上圜櫨枓','底徑 28 分　面徑 36 分','角柱上方櫨枓'],
 '03-2-1':['二曰 交互枓','華栱出跳上用　十字開口四耳','長 18 分　廣 16 分　高 10 分'],
 '03-2-2':['二曰 交互枓','施於替木下者　順身開口兩耳','高 10 分'],
 '03-2-3':['二曰 交互枓','屋內梁栿下用者，謂之交栿枓。','24 分　18 分　高 12 分'],
 '03-2-4':['二曰 交互枓','騎昂交互枓','背面　斷面'],
 '03-3-1':['三曰 齊心枓','栱心上用　順身開口兩耳','高 10 分　方 16 分'],
 '03-4':['四曰 散枓','栱兩頭用　橫開口兩耳','長 16 分　廣 14 分　高 10 分'],
 '04-1':['下昂尖卷殺之制','造耍頭之制','華頭子'],
 '04-2':['下昂尖卷殺之制','批竹昂'],
 '05-1':['單栱','替木　令栱'],
 '05-2':['重栱','替木　慢栱　瓜子栱'],
 '05-3':['枓口跳','正面　剖面','泥道栱　櫨枓'],
 '05-4':['把頭絞項造','剖面　正面','泥道栱　華栱'],
 '05-5':['下昂出跳分數','四鋪作外插昂','裏跳　外跳'],
 '05-6':['下昂出跳分數','四鋪作裏外並一抄','卷頭，壁內用重栱。','裏跳　外跳'],
 '06-1':['下昂出跳分數之二','五鋪作重栱出單抄單下昂','裏轉五鋪作重栱出兩抄　並計心'],
 '06-2':['下昂出跳分數之二','六鋪作重栱出單抄雙下昂','裏轉五鋪作重栱出兩抄　並計心'],
 '07-1':['下昂出跳分數之三',v('七鋪作重栱出雙抄雙下昂','裏轉六鋪作重栱出三抄','並計心')],
 '07-2':['下昂出跳分數之三',v('八鋪作重栱出雙抄三下昂','裏轉六鋪作重栱出三抄','並計心')],
 '08-1':['上昂出跳分數之一','五鋪作重栱出上昂並計心'],
 '08-2':['上昂出跳分數之一','六鋪作重栱出上昂偷心跳內當中施騎枓栱'],
 '09-1':['上昂出跳分數之二','七鋪作重栱出上昂偷心跳內當中施騎枓栱'],
 '09-2':['上昂出跳分數之二','八鋪作重栱出上昂偷心跳內當中施騎枓栱'],
 '10-1':[order,'五鋪作一抄一昂','令栱　泥道栱'],
 '10-2':[order,'六鋪作一抄兩昂','令栱　慢栱　泥道栱'],
 '10-3':[order,'六鋪作','兩抄一昂','令栱　慢栱　泥道栱'],
 '10-4':[order,'單栱七鋪作兩抄兩昂','令栱　兩抄'],
 '10-5':[order,'單栱八鋪作兩抄三昂','兩抄　三昂'],
 '11':['造平坐之制之一','叉柱造',cornerNames],
 '12-1':[platform,'纏柱造之一',v('四鋪作出卷頭內重栱')],
 '12-2':[platform,'纏柱造之一',v('五鋪作重栱出卷頭計心')],
 '13-1':[platform,'纏柱造之二','六鋪作重栱　出卷頭並計心'],
 '13-2':[platform,'纏柱造之二','七鋪作重栱　出卷頭並計心'],
 '13-3':[platform,'纏柱造之二','七鋪作重栱出上昂偷心跳內當中施騎枓栱'],
 '14-1':[mortises,v('補間並柱頭鋪作栱昂'),'耍頭　下昂　華頭子'],
 '14-2':[mortises,'以五鋪作名件卯口為法','令栱　慢栱　瓜子栱　華栱'],
 '14-3':[mortises,'以五鋪作名件卯口為法','華栱　兩卷頭'],
 '15-1':[corner,'四鋪作壁內重栱插下昂',cornerNames],
 '15-2':[corner,'五鋪作重栱出單抄單下昂逐跳計心',cornerNames],
 '16-1':[corner,'六鋪作重栱出單抄雙下昂逐跳計心',cornerNames],
 '16-2':[corner,cornerNames,'角昂　由昂'],
 '17-1':[corner,'七鋪作重栱出雙抄雙下昂逐跳計心',cornerNames],
 '18-1':[corner,'八鋪作重栱出雙抄三下昂逐跳計心',cornerNames],
 '19-0':['造月梁之制',v('平梁','劄牽','乳栿','四椽栿','六椽栿')],
 '20-1-1':['造闌額之制','角柱正面　平柱側面','闌額　地栿'],
 '20-1-2':['柱側腳之制','角柱正面　平柱側面','柱中線　垂直線'],
 '20-2':['梁額等卯口',...joints],
 '20-3':['殺梭柱之制','平柱正面','柱徑','殿閣　42–45 分','廳堂　36 分','餘屋　21–30 分'],
 '21':['用柱之制','角柱生起之制'],
 '22-1':['造角梁之制','大角梁　子角梁'],
 '22-2':['造角梁之制','廈兩頭造','大角梁　子角梁'],
 '22-3':['造角梁之制','四阿殿閣','大角梁　子角梁'],
 '23':['造蜀柱之制','造叉手之制','槫縫襻間之制'],
 '24-1':['造替木之制','替木'],
 '24-2':['造摶風版之制','摶風版'],
 '24-3':['造蜀柱叉手托腳之制','蜀柱　叉手　托腳'],
 '25-1':['造檐之制',v('飛子卷殺'),'中平槫　下平槫'],
 '25-3':['用椽之制','用椽之制表','出際之制表','兩架　2.00–2.50 尺','四架　3.00–3.50 尺','六架　3.50–4.00 尺','八至十架　4.50–5.00 尺'],
 'key-2':[keyName,v('兩段合','暗鼓卯','正樣','蓋鞠明鼓卯')],
 'key-3':[keyName,v('三段合','四段同','暗鼓卯','正樣','蓋鞠明鼓卯')],
 'key-4':[keyName,v('三段合','四段同','暗鼓卯','正樣','蓋鞠明鼓卯')]
};
export const heading=id=>headings[id]||excerpts[id]?.[0];
export const face='var(--yz-pen,PlateReading), DFKai-SB, KaiTi, serif';
export function lettering(){
 if(document.getElementById('redrawn-notes'))return;
 const css=document.createElement('style');css.id='redrawn-notes';
 css.textContent=`
 ${['Reading','Grid','Letter','Appendix'].map(k=>`@font-face{font-family:Plate${k};src:url("${new URL('./plate-'+k.toLowerCase()+'.woff',import.meta.url)}") format("woff");font-display:swap}`).join(' ')}

 .ink-field:has(.clean-reading){mix-blend-mode:normal}
 #woodNotes:has(.clean-reading){flex-basis:clamp(302px,27vw,540px);padding-inline:clamp(12px,1.3vw,30px);container-type:inline-size}
 .clean-reading{color:#fcfaf4;font:normal clamp(17px,5.65cqw,27px)/1.66 ${face};letter-spacing:.023em;text-wrap:pretty;text-align:justify;font-synthesis:none;-webkit-text-stroke:.014em currentColor;line-break:strict}
 #woodNotes .clean-reading div,.clean-reading div{margin:.64em 0}
 @media(min-width:721px) and (max-height:560px){#woodNotes:has(.clean-reading){flex-basis:clamp(318px,29vw,585px)} #woodNotes .clean-reading:not(.excerpt){font-size:clamp(16.5px,5.18cqw,22px);line-height:1.51} #woodNotes .clean-reading div{margin:.48em 0}}
 @media(min-width:721px) and (max-height:490px){
  body>nav:has(.ink-choice) :is(select,button){font-size:12px;padding:4px}
  #woodNotes:has(.clean-reading){flex-basis:clamp(322px,30.8vw,510px);padding-inline:12px}
  #woodNotes .clean-reading:not(.excerpt){font-size:16.5px;line-height:1.46}
  #woodNotes .clean-reading div{margin:.32em 0}
  #woodNotes .clean-reading .steps{margin:.25em 0 .25em auto}
  #woodNotes .clean-reading .columns{font-size:clamp(17px,4vh,23px)}
 }
 .clean-reading .rule-line{font-size:1.06em;text-align:left;text-wrap:balance}
 #woodNotes .clean-reading .steps,.clean-reading .steps{width:max-content;max-width:100%;letter-spacing:.04em;margin:-.4em 0 .55em auto;padding:.08em .4em;border-block:1px solid #c4ab80aa}
 .clean-reading.excerpt{text-align:center;text-wrap:balance;font-size:clamp(20px,6.85cqw,34px);line-height:1.58}
 .clean-reading .topic{font-size:1.22em;letter-spacing:.045em}
 .clean-reading .columns{writing-mode:vertical-rl;margin:1em auto;font-size:clamp(18px,min(7.6cqw,5vh),40px);letter-spacing:.09em;line-height:1.82}
 #woodNotes .clean-reading .columns p,.clean-reading .columns p{font:inherit;display:block;color:inherit;margin:0;text-align:left;white-space:nowrap}
 .yz-sheet .clean-reading.excerpt,.yz-sheet .clean-reading .columns{font-size:clamp(28px,5.6cqw,130px)}
 .clean-reading .variant{font:14px/1.7 system-ui;color:#cbd3d6;letter-spacing:.01em;-webkit-text-stroke:0}
 .yz-sheet .clean-reading{font-size:clamp(22px,4.1cqw,84px);cursor:text;user-select:text}
 @media(max-width:720px){#woodNotes:has(.clean-reading){flex-basis:31vh;align-content:start}}
 `;
 document.head.append(css);
}
export function reading(host,id,zoom,selected=-1){
 const article=document.createElement('article');article.className='clean-reading';article.lang='zh-Hant';
 const row=(s,c='')=>{const e=document.createElement('div');e.textContent=s;e.className=c;article.append(e)};
 host.style.containerType=zoom?'inline-size':'normal';
 if(excerpts[id]){
  article.classList.add('excerpt');
  const key=id.startsWith('key-'),rows=excerpts[id];
  const parts=id==='20-2'&&joints[selected]?[rows[0],joints[selected]]:key?[v(rows[0],...rows[1].columns)]:rows;
  for(const [i,part] of parts.entries()){
   if(typeof part==='string'){row(part,i?'sub':'topic');continue}
   const block=document.createElement('section');block.className='columns';
   if(id.startsWith('07-'))block.style.writingMode='vertical-lr';
   for(const col of part.columns){
    const line=document.createElement('p');line.textContent=col;block.append(line);
   }
   article.append(block);
  }
  if(id==='20-2'&&(selected===5||selected===-1))row('藕批搭掌　簫眼穿串','sub');
  if(zoom&&id==='20-2')row('對讀 · Cross-reading　圖中小字參照卷三十「梁額等卯口第六」各圖題釋讀。','variant');
  if(zoom&&id==='07-1')row('異文 · Variant　原站索引作「裏轉五鋪作」，清華翻印圖版十四作「裏轉六鋪作」。此處按圖版重寫。','variant');
  if(zoom&&id==='16-2')row('轉角同題對讀，圖上未專署「蝦須栱」。 · Related corner detail','variant');
  host.replaceChildren(article);return;
 }
 if(zoom)row('造栱之制有五','rule-line');
 if(zoom||!dimensions[id])row(headings[id],'rule-line');
 if(id!=='02-6')for(const line of common)row(line);
 for(const s of tails[id])row(s,/^[0-9]/.test(s)?'steps':'rule-line');
 if(zoom&&dimensions[id]){
  row(dimensions[id],'rule-line');
  if(id==='02-1-1')row('隱出心枓　栱眼　栔　材','rule-line');
  row('上留 6 分　下殺 9 分　'+(id==='02-4'?'勻作五分':'勻分為四分'),'rule-line');
 }
 if(zoom&&id!=='02-6')row('異文 · Variants　清華翻印圖版作「自上而至下」。四庫本卷四作「逐分之首」「自下而至上」「直尺」。卷殺尺寸依圖版列示，標點及分行經重排。','variant');
 if(zoom&&id==='02-1-2')row('異文 · Variant　「擔」據四庫本卷四。另本及原站題作「檐」。','variant');
 host.replaceChildren(article);
}
