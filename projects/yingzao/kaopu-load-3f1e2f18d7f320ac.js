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
{"version":2,"id":"yingzao","files":[["building/brackets/brackets.native.json","application/json",1591774,[["ccf9264a8d9de9396beebde554fda044459fdaf0ead95ea2f6766546784040f6",196608],["af12c849cf024174bc72ab110f1b599cb9b915dd089f1f77ae21c2e6136e3896",182172]],"a57be2bf6d2cd113ab2fe0fbb0495c0bc065a4d3459be27630c53d45e3d5d555"],["building/edgework/edge.json","application/json",288659,[["8d67f8dbcbf546fa7ec63a890bed9068d0e3f6cfa22210e19191a11d1937881d",68034]],"02df396914eb0756c2196856f30df955efe28e90e2ed2761ba35a799dbc8f365"],["building/frames/31-1.native.json","application/json",1228024,[["6db4609f51d36d004d3f68d887656ebe6db77ed3bbbcc78126c5eaa968269bda",196608],["bc1fec2eb9a05f95e4ef690229ede7bf1eee508b2d23a15d2fc60776e9b7774c",113976]],"4f03ebbc273f047a647e3b6fdff67bb55666c96ba64c49c2c20ff4e588d97cef"],["building/frames/34.native.json","application/json",1218867,[["9f8181be09cbec3d9e695f7d6600a018d23d713a294c9795c7dfc278b57303a3",196608],["6800e49ccf0123578ea1f4f76eb8b6f63301a2c8a37717c7a98174253c349cbb",121055]],"52bfa8b81937c79fb7266dc3ac0cc899ae0f1a63b1a93bf85e761981e8afceae"],["building/frames/37.native.json","application/json",614627,[["c05bebbc29e89a3c1c58e94791271560d104584e159158befdb5406a7fdd5f26",160519]],"6737695f703e1081d637f9e484bae338854b72eab0fc6c77ee34b4e8b5c94942"],["building/frames/40-1.native.json","application/json",859320,[["000a94ae89e3ed8b3a3aa3a378391feb81780faba6e69d5f902614e304d70214",196608],["6ace43905ae903ac112af5b1cd656b4a688aca130115cc10606b0fce9a5ce958",19215]],"a463321624f7bb0597d62d7ad159a13c1a471bc69d8d635b87db8037491a706f"],["building/frames/bridges.native.json","application/json",1726423,[["524836fd9a0d1379c8dcfed81dd54418c0c62b981cb277aa7bf187ad16af4a91",196608],["05f1d3406617b033f07adf7354d97170e18d0dfc48ea542836bac8e15e6d5a33",196608],["629c7a5e592c256233efd836fe59e06b7c2aea9a5e56d142175d953f24e5306b",100491]],"f9954f09a5292b824422379e4b8fdf45d399f9728d37f24b33a461e84699d460"],["building/frames/masters.native.json","application/json",1530867,[["f9ac3c448a83d099c164b042a535968518cae2f3cf89f117ce10cd8d9661fe9c",196608],["82c511f5efc18949edbb6acc696ff5ad4ed295fdd0bde3ced59be4460e17788a",196608],["29a4442291e883a71c914cb304300e15763fafe2137da86f1c07f8f7023eb28b",24167]],"3881c7656bcddfe00f41f030830dcac586bbc1b1b2436f7913a924bc25e2b1be"],["building/joinery/joinery.native.json","application/json",1164163,[["240c84dabd25c7e006f1a4399a75aae8bc12a9a3c7b832807c665c10ed5082d6",196608],["a30b7597b91036dc8462fe876b3086bf86b61895879f3b5eb033ce69ba30a3f6",169879]],"e133af9b5779efe7596d2c01859c271e8c8d206a59321c946df18dc494249a13"],["building/sections/sections.native.json","application/json",2284618,[["4a4fb8c2aa5a87e1fb17da78b3da285713eb9e9d2a2540c25f2f1df2bbdad623",196608],["0436746fc0382d78398801dc534149ca621be40e67cdb2f3857d7ece0c7bc621",196608],["ea132995d26d8c3a3f2959d191c538500d324fd653d97e2750eaeec67d92304d",196608],["338725b953155606da6c24e880f92755237c3f25f87c2b142f0857b979d9d492",52019]],"56edd00d408083be337c8e1c7d560d4a156ac2edc80f386c4cb85b7dab56112d"],["building/sequence/adjacencies.json","application/json",693690,[["f460848fe3c0c7d843884d8716baf6a0de62500560d65ccb060fb9604fbea4a0",196608],["ef903ea160a3f676285455889bfb0f573cc774eae869e4b6e77e4506a67babf6",32845]],"d300170820a3588dbeb315b0b011efff92c57c32c5c659c2cba5d02036fb9efe"],["display/hall-cells/H01/Hall_Source001_Equal_Cells_H01.KaoPu","application/octet-stream",14082,[["e0d0853e85bd49db97c7abb9c9db160db5d0763be460ddad6923e56049fd2539",13966]],"da5f6fd01bfa7c31dc9a486ed8dbb810837060e9d0b82206dc7d5c7a863a5778"],["display/hall-footprint/H05/Hall_Source001_Repeated_Rectangle_Boundary_H05.KaoPu","application/octet-stream",7015,[["595909564a5e390e7ca9f38df2b4c92f586a2de8c35c329e721a99d64c32e578",6983]],"12068e15fa9eee83db6e686ae14302773513371b6d9598716f91efbd64be8876"],["display/hall-foundation/H07/Hall_Source165_Repeated_Open_Step_Boundaries_H07.KaoPu","application/octet-stream",21528,[["b46427c739b08bbf481a374efdbb1bf594c3548b432e234518c7a8ebd03e464b",21101]],"edb15648e1e7151e7f9eb74d45ce9bf4343cbe802d1af28643638526e8cab6ca"],["display/hall-foundation/H08/Hall_Source165_Inset_Layer_Boundaries_H08.KaoPu","application/octet-stream",15283,[["6e566a7c69e8b3e35decfae7dd700d48dbccf108635714a55d1644a94f7ddb41",15221]],"57f6da54d7604a9bafa3a6d717aefdffe99960240e002156132759bb434889a7"],["display/hall-half-events/H04/Hall_Source001_Cell_Entry_Halves_H04.KaoPu","application/octet-stream",20613,[["a4b0df6c188d76c28eaafcf734d16be1de6d1e9b5865e1933304a37e7d2ebd23",20471]],"69502d0042c87b2e733bbc26514e267864ce486f30f1038c64683d020dc0255f"],["display/hall-rect-path/H02/Hall_Source001_Rectangle_Paths_H02.KaoPu","application/octet-stream",17449,[["00c24e4ebc8e1bd8657080fc0ec8ffd73d006c505ad378be62180f07aed47e0d",17408]],"098bc268ea202fb09f5a639f6004f9181aa4ecb95fb89af51ddd9acee2860d1e"],["display/hall-roof-corner/C01/Hall_Arc_Wedge_Candidate_C01.KaoPu","application/octet-stream",8089,[["fea84105fc4df478d1817541130964d54f1011840c3e2056c2869af55446ee66",8059]],"e1dd3ab49d21fff06dff455e6f330bceced834c73c3efc0f28c477ce326eabdb"],["display/hall-roof-corner/C02/Hall_Shared_Arc_Wedge_C02.KaoPu","application/octet-stream",4394,[["56bf3e98dd9248cc0cadbdbc09bd99cf12adbeb5edf80aa1122b6c81354c235e",4369]],"b31a89d848a847777b622f87ec4cfc36b4cf564d871e69f0e84b4ba4689d27e7"],["display/hall-roof-corner/C04/Hall_Oblique_Affine_Reuse_C04.KaoPu","application/octet-stream",7376,[["1f71653cb8d7ad26d3f7e8b25300a392f7cde25a4727bb53d85ffd82b3902c1b",7355]],"75fe5002afa640e2e53b44038a4c6652dba7e080de2eca8c0538dc62b669702c"],["display/hall-roof-corner/C06/Hall_Oblique_Affine_Reuse_C06.KaoPu","application/octet-stream",7398,[["6ac01d2e426598c37debea926f81e17816785a1da48ae7a86a6d59f95cd1ab49",7374]],"1704713a845741d119e78088eb0fe0c1f6fcd90e5f935f26d519e3f458618636"],["display/hall-stepped-path/H03/Hall_Source001_Stepped_Halves_H03.KaoPu","application/octet-stream",24528,[["ae59e73201f79568469654ab2a7d73d3825c5e58bf6f26f9379ff542d540287c",24405]],"5454e8b38bc79f6b34ad4b680debe4671e3378051d0325791d0d95e2c8ad6ed4"],["display/hall-width-fold/H06/Hall_Source001_Beveled_Width_Fold_H06.KaoPu","application/octet-stream",13981,[["4baa92ad237d84df2f9b35838136d2d76141b08a166b82014d90dfd74756281d",13942]],"d31dd3fd96c6223dbe38e54b8b98cc2a923439fa5a2520ae2c50c79abdc62b38"],["r105/Hall_Source001_Linear_Taper_R105.KaoPu","application/octet-stream",378704,[["5ef34e15737df3d3b5bf35a25970987614e9afaf815618d10185a1ab217fb6d7",196608],["fcdc3f8a4b21530c66a7b6e6670489c06a272e8fafd1ee125b01a5cf57397006",182028]],"d8d3ce3b86787fbfa6c9b5ee14d96d84e1fb57265e16fa87e94dee747b4f6fc7"],["r68/hall.bin","application/octet-stream",1505790,[["97b26881a98065f5dbcfd5d03e702f0ad73a4382b8655148535ad64f310be4eb",196608],["3527b2a12398374c27de966a8c918d627c1932cfb07b87a3dbb8040b77e33c01",196608],["a3c6572ee31c1c3e8b00f3a3b1c2800618a75e881e039507fbc539882b3b02a5",22470]],"46f0a1800763e386a624ff6a7de4f60d58809a18e6ccde521b6231148f8f70b8"],["r83/affine.native.json","application/json",304983,[["5813bb0711f3c5ea3a6b532c8b1d513fd5f3123d1f17b7560c277dd309f7fff0",39474]],"17f321089dbe26e6603a4c3490ee781a8b887d78df3febbd0159590631fd7c5d"]]},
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
