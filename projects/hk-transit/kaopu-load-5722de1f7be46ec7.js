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
{"version":2,"id":"hk-transit","files":[["shared/bus.bin","application/octet-stream",447363,[["01a551b27ba31d2d2e02c18e4339d808efe996b7081e47aab840f301551fef33",151603]],"0457c260aeefe520cc971111191023d0971f34b3a4e47d00030876ad15ca5b79"],["shared/minibus.bin","application/octet-stream",405006,[["46a09b78c40116db09626517317d832edd0a7e0cac9fa0e1eb82b2d61623039a",130240]],"a7e9d25b31384fcfd63561f021af2412e26a37b57c49429d070d0210ad3b7e88"],["shared/police.bin","application/octet-stream",487673,[["d40e928f89167a8b60908056ca302fe373b98c229cf2a38698bb8decbcde7e9c",168064]],"8eb849a8bda6b1cd95b3501e8a1f51807f72fa016ba568de625d3479e0e7b6e4"],["shared/road.bin","application/octet-stream",911265,[["8c4ce2896000b336d3081a5a586680b9ecab537a4d9255ed821378f16d550156",196608],["ed74ada7e9a8e3d9c1dd3f2033b1b3f3cabe6be82251a6abb9dca6e0825b10f2",196608],["2467f15b0410afdecee43688a048825819abde98b86ad0eac30e6d0deb0c5f27",17602]],"b0abd7cec3c643356c1bdb9fd49ce3f4fd2616e1b510b389facb9a3df7008119"],["shared/runtime.bin","application/octet-stream",762588,[["6206bfb4dcc3fb3c4e6702cd6bd646a89fe1cf6bd1d4a8c05bdee58aad108922",195162]],"35639e33c8ad0b284ce704506937fbeec29e384b45397c46ead1729e08c2c2f5"],["shared/taxi.bin","application/octet-stream",667889,[["c1be836c02bd1977a6834c5a9568342eb79b401e99cf1cf6eb8eea439dff3a7f",196608],["b28e8583e40230b6ef7fe347bb6107112a20376798769e6460cd685d3f4e1ff4",35776]],"5d225564c5b8b5c0534b8b72280446e8c4af90c44f1687657473f959c87ee8e8"]]},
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
