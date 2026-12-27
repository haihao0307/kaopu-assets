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
{"version":2,"id":"unimog","files":[["0.bin","application/octet-stream",189829,[["8b81923d37c57809564f55c3d2923c77ae26a602ad5802c17cce059291a58764",156403]],"c832a0f46c84f09bdb45e52dc02bd2838d333d45711f8d5a6bd89158f257d816"],["1.bin","application/octet-stream",27322,[["ae66720fd3c734d60f7cc9ca466e8d576c19fdbc7bbba4d5a4a080cba15820f1",22515]],"06c68f58e104014cf0313694e0612c9cd4676f8adcf66ecdf45977e1aa404efa"],["2.bin","application/octet-stream",757165,[["9b167bacd8334c2d791a45a88064afdf5c556a75e0167b2248d8bebe35812005",196608],["f2db7602ff7e1accdc85a0537268d9a400567f4545db227d71c2c7866ec4d358",196608],["20792c53c3dd9c442ac4f2123bd82800a3c68251f864ce6645a0e347f1a8caf0",196608],["72ed05decfbe112a071c47c1b2b0da2b7800ed7eeaac5639929d7506d4c19d27",33998]],"8a2ea51d2c8dcba37f9f4c766ce94574420cdad7041e6a7eca4b92be96ef5f96"],["3.bin","application/octet-stream",157653,[["d1ae0ede365fd21aeaac289d1ae22d8877fbd835b0318b60a2468f8bf42708bf",129984]],"6d353b70cba7f2eea9ff3fda12eeafe9e681c12ac1def03fdfc2eb75310fcb70"],["4.bin","application/octet-stream",115310,[["66a4007ecd5316f57ed934b119099735f5ad2e519907d90e98576ee506dfaf79",95019]],"da832f2f78e33cfea98909a1709901185c217b7f3c235ef099516f8959f9e64f"]]},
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
