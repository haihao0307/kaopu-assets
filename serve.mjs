// Local preview of the public packages. No dependencies or account needed.
import {createServer} from 'node:http';
import {createReadStream,statSync,readFileSync,realpathSync,existsSync} from 'node:fs';
import {dirname,resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=dirname(fileURLToPath(import.meta.url));
const catalog=JSON.parse(readFileSync(resolve(root,'catalog.json'))).filter(({path})=>{
  const [,type,group,page]=path.split('/');
  return type==='games' && /^[a-z0-9-]+$/.test(group) && /^[\w-]*$/.test(page)
    && existsSync(resolve(root,'projects',group,(page||'index')+'.html'));
});
const valid=new Set(catalog.map(i=>i.path.split('/')[2]));
const mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json','.woff':'font/woff','.txt':'text/plain','.md':'text/plain',
  '.htm':'text/html; charset=utf-8','.wasm':'application/wasm','.woff2':'font/woff2','.ttf':'font/ttf','.otf':'font/otf',
  '.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.avif':'image/avif','.gif':'image/gif','.ico':'image/x-icon',
  '.glb':'model/gltf-binary','.gltf':'model/gltf+json','.mp4':'video/mp4','.webm':'video/webm','.ogg':'audio/ogg',
  '.mp3':'audio/mpeg','.wav':'audio/wav','.m4a':'audio/mp4','.aac':'audio/aac','.flac':'audio/flac'};
const nav='window.kaopuMountHome=a=>{a.href="/";a.textContent="‹ Workshop"};document.querySelectorAll("[data-kaopu-home]").forEach(window.kaopuMountHome);';
const port=Number(process.env.PORT || 8179);
const server=createServer((request,response)=>{
  const send=(status,mime,body)=>{response.writeHead(status,{'Content-Type':mime});response.end(body)};
  try {
    if (!['HEAD','GET'].includes(request.method)) return send(405,'text/plain','GET or HEAD only');
    let path=decodeURIComponent(new URL(request.url,'http://localhost').pathname);
    if (path==='/') return send(200,'text/html; charset=utf-8','<!doctype html><meta name="viewport" content="width=device-width"><title>Kaopu Workshop</title><style>body{font:16px/2 system-ui;margin:5%}a{display:block}</style><h1>Kaopu Workshop</h1>'+catalog.map(i=>'<a href="'+encodeURI(i.path)+'">'+(i.title+' · '+i.titleZh).replaceAll('&','&amp;').replaceAll('<','&lt;')+'</a>').join(''));
    if (path==='/project-nav.js') return send(200,'text/javascript',nav);
    if (/[\\:\0]/.test(path) || path.split('/').some(v=>v.startsWith('.'))) throw Error();
    let base;
    if (path.startsWith('/assets/workshop/')) {
      base=resolve(root,'covers');
      path=path.slice('/assets/workshop/'.length);
    } else {
      const [,type,group,...rest]=path.split('/');
      if (type!=='games'||!valid.has(group)) throw Error();
      base=resolve(root,'projects',group);
      path=rest.join('/');
      if (!path || path.endsWith('/')) path+='index.html';
      if (!extname(path)) path+='.html';
    }
    const file=realpathSync(resolve(base,path));
    if (!file.startsWith(base+sep)) throw Error();
    const {size}=statSync(file);
    const headers={'Content-Type':mime[extname(file)]||'application/octet-stream','Accept-Ranges':'bytes'};
    const range=request.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
    const start=range?+range[1]:0,end=range?.[2]?Math.min(+range[2],size-1):size-1;
    if (range && (end<start || start>=size)) {
      response.writeHead(416,{'Content-Range':'bytes */'+size});
      return response.end();
    }
    if (range) headers['Content-Range']='bytes '+start+'-'+end+'/'+size;
    response.writeHead(range?206:200,{...headers,'Content-Length':end-start+1});
    if (request.method==='HEAD'||!size) return response.end();
    createReadStream(file,{start,end}).on('error',()=>response.destroy()).pipe(response);
  } catch { send(404,'text/plain','Not found'); }
});
server.listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port+'/'));
