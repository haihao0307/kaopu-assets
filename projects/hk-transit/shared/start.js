(()=>{
const {kind,query,sub}=document.currentScript.dataset
const nav=document.querySelector('script[src="/project-nav.js"]');if(nav)nav.dataset.home='/#tools/metal/'+sub;const shared=new URL('.',document.currentScript.src); const u=new URL(location.href)
for(const [k,v] of new URLSearchParams(query))if(!u.searchParams.has(k))u.searchParams.set(k,v)
if(u.href!==location.href)history.replaceState(history.state,'',u)
window.fleetDpr=()=>Math.min(devicePixelRatio||1,innerWidth<760||navigator.maxTouchPoints>0?1.5:2,Math.max(1,Math.sqrt(3200000/Math.max(1,innerWidth*innerHeight))))
let zh=false;try{zh=localStorage.getItem('kaopu.language')==='zh-Hant'}catch{}
const style=document.createElement('style')
style.textContent='html,body{max-width:100vw}canvas{touch-action:none}#homeFleet,.hubBackBtn,.fleetTabs,.fleetNav,.ka-pack,.dockSizeHint,header>small{display:none!important}header{box-sizing:border-box;padding-left:118px!important;overflow-x:auto!important}header>*{flex-shrink:0}@media(max-width:760px){header{flex-wrap:nowrap!important;max-width:100vw}footer button,footer select{min-height:34px}.controls{overflow-x:auto;max-width:100vw}}'
style.textContent+=`
html body header#fleetBar{padding:0 6px 0 112px!important;overflow:auto!important;gap:6px!important;flex-flow:row nowrap!important;height:48px!important}
html body #fleetBar #homeFleet,html body #fleetBar .hubBackBtn,html body #fleetBar .fleetTabs,html body #fleetBar .fleetNav,html body #fleetBar .brandGroup,html body #fleetBar>img{display:none!important}
html body #fleetBar select{min-width:115px!important;max-width:calc(100vw - 134px)!important;height:36px!important}
@media(max-width:760px){html body #fleetBar #name,html body #fleetBar #fps,html body #fleetBar .topMeta{display:none!important}html body #fleetBar nav.patrolTabs{flex:1;min-width:0;overflow:auto}}
html:lang(en) button:has(>small[lang=en]){font-size:0!important}
html:lang(en) button small[lang=en]{font-size:13px!important}
html:lang(zh-Hant) button small[lang=en]{display:none!important}
`
function localize(){
 const header=document.querySelector('header')
 if(header)header.id='fleetBar'
 const split=s=>{
 if(!s||!/[一-龥]/.test(s))return s
 const pair=s.match(/^(.+?)\s+[\/|｜]\s+([A-Za-z].*)$/)
 return pair?pair[zh?1:2]:s
 }
 function visit(node){
 if(node.nodeType===3){
 const p=node.parentElement
 if(p?.matches('button,option,button span,label,button small')&&p.closest('footer,header,#bottomDock,#viewNav')){
 if(p.tagName==='OPTION'&&!p.hasAttribute('value'))p.value=p.textContent
 let v=split(node.data)
 if(v!==node.data)node.data=v
 }
 return
 }
 if(node.nodeType!==1||node.matches('style,script,canvas,svg'))return
 for(let a of ['aria-label','title'])if(node.hasAttribute(a)){const v=node.getAttribute(a),n=split(v);if(n!==v)node.setAttribute(a,n)}
 for(let child of [...node.childNodes])visit(child)
 }
 visit(document.body)
 new MutationObserver(rs=>{for(let r of rs)if(r.type==='characterData')visit(r.target);else for(let n of r.addedNodes)visit(n)}).observe(document.body,{childList:true,subtree:true,characterData:true})
}
addEventListener('DOMContentLoaded',()=>{const h=document.querySelector('header');if(h)h.id='fleetBar'},{once:true})


document.head.append(style)
window.fleetLoad=async()=>{
document.documentElement.lang=zh?'zh-Hant':'en'
const load=async f=>{let res=await fetch(new URL(f+'.bin',shared).href);if(!res.ok)throw Error(f);return res.text()}
try{
for(let code of await Promise.all(['runtime',kind].map(load))){
let s=document.createElement('script');s.textContent=code;document.head.append(s);s.remove()
}
localize();document.querySelectorAll('a[href="../index.html"],a[href="/"]').forEach(a=>a.href='/#tools/metal/'+sub)
}catch(err){let b=document.createElement('button');b.style='position:fixed;top:40%;left:35%;z-index:2147483646;padding:16px';b.textContent=zh?'重新載入':'Retry';b.onclick=()=>location.reload();document.body.append(b);throw err}
}
})()
