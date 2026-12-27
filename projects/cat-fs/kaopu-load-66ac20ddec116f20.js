// Kaopu Pack 2
(function install(pack, makeReader) {
  const root = new URL('./', document.currentScript.src);
  const native = window.fetch.bind(window);
  const byPath = new Map(pack.files.map(row =>
    [new URL(row[0].split('/').map(encodeURIComponent).join('/'), root).pathname, row]));
  let group;
  function start() {
    const host = document.createElement('div');
    host.style.cssText = 'position:fixed;z-index:2147483647;left:50%;transform:translateX(-50%);top:max(12px,env(safe-area-inset-top));max-width:94vw;pointer-events:none';
    const ui = host.attachShadow({mode:'open'});
    ui.innerHTML = '<style>section{background:#17232af5;color:white;padding:10px 16px;font:13px system-ui;border-radius:12px;box-shadow:0 3px 16px #0003}progress{display:block;accent-color:#ff9944;width:100%;height:8px;margin:5px 0}small{white-space:nowrap}button{pointer-events:auto;margin-left:8px;padding:6px 10px;border:0;border-radius:6px;background:#ff9944}</style><section id="download"><div id="phase" role="status"></div><progress id="progress" max="1"></progress><small id="bytes"></small><button id="retry" hidden>Retry</button></section>';
    if ((() => { try { return localStorage.getItem('kaopu.language') === 'zh-Hant'; } catch { return false; } })()) ui.getElementById('retry').textContent = '重試';
    document.documentElement.append(host);
    const manifest = Object.create(null);
    for (const [name, , , parts] of pack.files) manifest[name] = parts;
    const read = makeReader(ui, (url, init) => native(new URL(url.replace('./data/', './kp-data/'), root), init), manifest);
    return {host, read, active:0, pending:new Map()};
  }
  async function resource(name) {
    const transfer = group ??= start();
    transfer.active++;
    try {
      if (!transfer.pending.has(name)) transfer.pending.set(name, transfer.read(name));
      return await transfer.pending.get(name);
    } finally {
      if (--transfer.active === 0) {
        transfer.host.remove();
        group = null;
      } else transfer.pending.delete(name);
    }
  }
  window.fetch = async (input, init) => {
    const url = new URL(input instanceof Request ? input.url : input, document.baseURI);
    const file = url.origin === root.origin && byPath.get(url.pathname);
    if (!file) return native(input, init);
    const request = new Request(input, init);
    if (!['GET', 'HEAD'].includes(request.method)) return native(input, init);
    if (request.signal.aborted) throw request.signal.reason;
    const [name, type, size] = file;
    let from = 0, end = size, status = 200;
    const headers = {'Content-Type':type, 'Accept-Ranges':'bytes'};
    const range = /^bytes=(\d*)-(\d*)$/i.exec(request.headers.get('Range') || '');
    if (range && (range[1] || range[2])) {
      from = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
      if (range[1] && range[2]) end = Math.min(size, Number(range[2]) + 1);
      if (from >= end) return new Response(null, {status:416, headers:{'Content-Range':'bytes */' + size}});
      status = 206;
      headers['Content-Range'] = 'bytes ' + from + '-' + (end - 1) + '/' + size;
    }
    headers['Content-Length'] = String(end - from);
    if (request.method === 'HEAD') return new Response(null, {status, headers});
    const data = await resource(name);
    if (request.signal.aborted) throw request.signal.reason;
    if (data.length !== size) throw Error('Invalid decoded size');
    return new Response(data.subarray(from, end), {status, headers});
  };
})(
{"version":2,"id":"cat-fs","files":[["6060.bin","application/octet-stream",160231,[["e721e713a138bfb738bde6406b6226e6bad4d64d8b0a9820724c0d2dece60f35",160299]],"8398588238d32a3c1eb070a6d870bd9534112c19998601b4abeec0aa1f8dd9da"],["6090.bin","application/octet-stream",1989645,[["a932736345dbdd2b610f7a2d32a039df641dc00a5da48cc26f0237d0ac37ff72",196608],["1a4c28f219497803f2858fab8beb1a047d28cb059effbb653e75c3c839108beb",196608],["84ebceb3ac1c0157e95778cb2a885320276fb743ba7b6ee5ff851c10f725779d",196608],["05f1d5404e305a89a4a14fae034135a082acaab6f4fcf7026ebc887642582867",196608],["2bc796f7e7e7704b8b965bb4acfc0ba4dcc90af9e7bd3abed771211d0f6067d7",196608],["093a26728e4bd776d1022f38f08c1356c02e72cd1e417e1ff3abdb4e5f5487ba",196608],["5d1cb8196511542c1a9db9ced7962a48e5d28698f5f6066f6e840b41ec7312df",196608],["b0dd42401dd982af18a208a4ef7bda4f0554b66ffaa7594ea3ffe5524345aa2b",196608],["ef88bf1008530a75f05cf607a1c37d49b60305927872ecf5b6ab62910f22ca6c",196608],["1f6ec53da369b211f2e9c7ac564c22ca28eb147b8c30e3063e31b8e99521f8ca",196608],["2a868489b299851fbc97baeea3ac90921ce6120639e32a9d9dcca3b04478c7fe",11844]],"036d03991278ef8e058fabe84b64a93aa1996bc79b33b53aff1cfebdfbd02175"],["runtime.bin","application/octet-stream",524486,[["dc6a7c6117bfa01a523b1b6328f9855e5b2b095ecb1a862afc617fc1526097cd",196608],["053f72eca6dd76e2d1e317a3595d39ed9bc4599747107b99208f7a287be96be9",196608],["29447825d6bc51d50a5e6556da0d93b37542ecb909a920755576b306b502d284",130885]],"bdc62e10da485c14d6d9092886bbf47e82056ecd4cfe0ef77e283de67cb11efe"]]},
(document, fetch, manifest) => (function modelLoader(manifest) {
  const ui = document.getElementById('download');
  const label = document.getElementById('phase');
  const retry = document.getElementById('retry');
  const bar = document.getElementById('progress');
  const counter = document.getElementById('bytes');
  const zh = (() => { try { return localStorage.getItem('kaopu.language') === 'zh-Hant'; } catch { return false; } })();
  const queue = [];
  let active = 0, total = 0, received = 0, retrying = 0, paused;
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const mb = value => (value / 1e6).toFixed(2);
  function update() {
    if (!ui.isConnected) return;
    const ratio = total ? received / total : 0;
    bar.value = ratio;
    counter.textContent = Math.floor(100 * ratio) + '% · ' + mb(received) + ' / ' + mb(total) + ' MB';
    label.textContent = paused ? (zh ? '下載中斷，已保留進度' : 'Download paused')
      : retrying ? (zh ? '正在重新連線…' : 'Reconnecting…')
      : ratio === 1 ? (zh ? '正在組裝模型…' : 'Building model…')
      : zh ? '正在載入模型' : 'Loading model';
  }
  function schedule(job) {
    return new Promise((resolve, reject) => {
      const run = () => {
        active++;
        job().then(resolve, reject).finally(() => {
          active--;
          queue.shift()?.();
        });
      };
      if (active < 4) run();
      else queue.push(run);
    });
  }
  function resume() {
    if (!paused) {
      paused = new Promise(resolve => {
        retry.hidden = false;
        retry.onclick = () => {
          paused = null;
          retry.hidden = true;
          update();
          resolve();
        };
      });
      update();
    }
    return paused;
  }
  async function piece([hash, length], dest, refresh) {
    const controller = new AbortController();
    const abort = () => controller.abort();
    let idle, offset = 0;
    const deadline = setTimeout(abort, 60000);
    const reset = () => {
      clearTimeout(idle);
      idle = setTimeout(abort, 15000);
    };
    try {
      reset();
      const response = await fetch('./data/' + hash + '.bin', {
        signal: controller.signal, cache: refresh ? 'reload' : 'force-cache'
      });
      if (!response.ok) throw Error('HTTP ' + response.status);
      const reader = response.body.getReader();
      for (;;) {
        const {value, done} = await reader.read();
        if (done) break;
        reset();
        dest.set(value, offset);
        offset += value.length;
        received += value.length;
        update();
      }
      if (offset !== length) throw Error('Incomplete data');
      const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', dest));
      if (Array.from(digest, b => b.toString(16).padStart(2, '0')).join('') !== hash)
        throw Error('Checksum mismatch');
    } catch (error) {
      controller.abort();
      received -= offset;
      update();
      throw error;
    } finally {
      clearTimeout(idle);
      clearTimeout(deadline);
    }
  }
  async function reliable(part, dest) {
    for (let attempt = 0; ; attempt++) {
      if (paused) await paused;
      try {
        await piece(part, dest, attempt > 0);
        return;
      } catch (error) {
        if (attempt % 3 === 2) {
          if (!ui.isConnected) throw error;
          await resume();
        } else {
          retrying++;
          update();
          await wait(600 * (1 + attempt % 3));
          retrying--;
          update();
        }
      }
    }
  }
  return async file => {
    const parts = manifest[file];
    const length = parts.reduce((sum, part) => sum + part[1], 0);
    const data = new Uint8Array(length);
    total += length;
    update();
    let pos = 0;
    await Promise.all(parts.map(part => {
      const dest = data.subarray(pos, pos += part[1]);
      return schedule(() => reliable(part, dest));
    }));
    const stream = new Response(data).body.pipeThrough(new DecompressionStream('gzip'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  };
})(manifest));
