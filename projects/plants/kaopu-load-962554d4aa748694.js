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
{"version":2,"id":"plants","files":[["abies-fraseri-immature-420021/dict_christmas_trim.f4fed230834c.vgf10","application/octet-stream",231882,[["ca513ff6faf46edc2c9b562e747b8814ca0502abaceef79ac52b8270ffa1558e",196608],["f6b1d49698af85a57e7db4ebfd78ec61a9d79e5bb4928b120c5c244b11a393ec",5422]],"f4fed230834c414457cf9a8fdd86937dc8b30fcfa51144b187d2ddf52dda9cd9"],["abies-fraseri-immature-420021/dict_fraser_sprays.aebca89e9ec1.vgf10","application/octet-stream",1431505,[["530a67fa05eddfcaa75993b7ca62918f51a5fc78d67d70e9528846e036cac4c9",196608],["8a1fc5992a9deb35efedaafcd02a6e959d7ceb20e71513cd1b31a1a98dbef769",196608],["3c82112bd82b5ad023e4450d7f2409b8c2411f24f04f7c267c0be7aecb45c475",196608],["e11b6adf36257b99152c515ca06e664c93aec993831c8aafd7803fba30f57665",196608],["0c342622252f2629436b172f40a9c0d6427b1351dcda215202b1d1004e69a1a2",196608],["9930de430fed3fcf807f40370596aba5cf557d105e75ffb1fe2665332a72586b",196608],["d322aa87d21dd960394ac93d1f618dc5275492e2aa9769842081fb02de19003a",196608],["702cda1bae046e74875eb142e83d82ec7b2aae99b44b50286e9a09cb4221d1a4",32112]],"aebca89e9ec1583281b14d2e500972deb26664930982a06a769493b42ba1ae85"],["abies-fraseri-immature-420021/mesh_adaptive_twig_sweep.d6111b1fa3de.vgf10","application/octet-stream",1877785,[["81b83504e13cfd644a004f49b04e8745bba5f3e95af8a18bb14578e215411cfe",196608],["c8fc960be37c65db70eb54fc5743f8e51c0364085228b6bbdf3597e62942d045",196608],["e329eea0ed1d36d3702bbbb0edd36b07851c53da772b867c477365f100091e98",196608],["de8f07ceed326500ecf96c431579aceeb56001974f22f023f80107761a643538",196608],["9c0604bd019dbddbf9230b0f42e2aa4bf2ca102407b77d548c65d26f5ba6ae17",196608],["e759fda55883f620371304428175b26e74e051f67b800cad7b7e9f44a4c1afdb",196608],["5daae35cf3f0324190b0996851fab681925227bf34985b819918810ff2cdb9b9",196608],["8039bdaf36c9721cfd9c6093ab6420f4efd152370446f1c15782de00cf659863",196608],["e56cce3b310682cb00c91230e392621c62bea28f277253dbb2d574b9fd70f038",196608],["8fb502f3a6ae5c478352d8b5d49c6c47ef5b6bceb5aecc4d339e0072c2c40947",50340]],"d6111b1fa3ded1766a4597aa0b4941da70781ad6ae84d0e731350bebe36a8e3e"],["abies-fraseri-immature-420021/mesh_micro_ecosystem_detritus.3900cd2d4eef.vgf10","application/octet-stream",218770,[["22fe9f0c50848763f0ae90f084734f13fa7e225016d4cb4f4027e340c95c3152",196608],["28b6993bcf0437e70a69f3656b5e9db7185e5870cb9d1971e3f2ec25b4fd7ee6",14695]],"3900cd2d4eeffd3c5c200522b883d47dd079e26ad40165ae4841f838e57b14d5"],["abies-fraseri-immature-420021/mesh_micro_ecosystem_terrain.c670c9a1b50c.vgf10","application/octet-stream",210733,[["498673a6c371aec763a6cb63cea4eadbcb9d2b648970309629281e10f2a6e7da",185046]],"c670c9a1b50c9bcb63b90cd361e7c540387fc4a4bd0b6799bac76e2c8b834179"],["abies-fraseri-immature-420021/mesh_sdf_manifold_wood.932e6d923a69.vgf10","application/octet-stream",221158,[["e2fc0c27164752328ac872058035ec7910b41f8d746be8457a3dcfedbc6b0de3",196608],["990d4e7a9665717bb5a6802e7436d6217ac3982b1cdf87af6a6334ffb15d9789",23778]],"932e6d923a699b70466a43c24bc8bf9ebc5462ec543872e36fcf4ab7c53d7c5e"],["abies-fraseri-immature-420021/plant.v10.json","application/json",7138,[["93f8a75e084113d20788457146ae2614264525d6d1cf1ab772b2a36b13c1bf0e",2315]],"32ee3322567068421bb4c31c62339cf4063c5121c18c7836aa763bda1805d7e0"],["abies-fraseri-immature-420021/tex_bark-albedo-roughness.65dc44745b4d.vgf10","application/octet-stream",1544199,[["2ff0d3d6268b2b519051bdf564c2c704e404e8c78bdae2880c4d967f85302ec8",196608],["1ff9c3de3fad68526e580d55568e94463d735a1984ec197df922e3b84da2897f",196608],["dbd127726690d01256403a7d9afc6024d6d7429e485f5893b5608da8a16b0b75",196608],["170a9d381cedf74c1ffcfdd20293ac89d2bfa72f8b1b8a81c2975583547138ee",196608],["1f57f461c2c90eee051a74ca7ae5773a3594b12bed45d3f3c365ff7e9b92d19b",196608],["d3922b6a90e995a5d2904f44ba37cbfe586f9d130d825dd1b396b794474899d6",196608],["4e29c0a79db27015aed829d9068d2a61302b6c0d422b2dccce9d78bb4f38a786",196608],["77fc3542372cd6e054063ca06af99f5b783b5e85a6e0876b46487ec6346de43a",157661]],"65dc44745b4dac5ce724576d6f28141fec8b7a9bed33ca6f02a03387c80d04af"],["abies-fraseri-immature-420021/tex_bark-normal-cavity.819e8f1fcffd.vgf10","application/octet-stream",1955698,[["b468a7de3723ccd4b53b032766a8f82543a0d899def1627ede683532f0cb577b",196608],["26ebb8833815438884b6811ccd7597a457cac2cc0662e1de44549546649e93e8",196608],["2b8ae8c72e4bfee79b61674d7162a8b27f0e2852d4b847ec6c8275bd3f305b77",196608],["55ed6205638a0b5ae17df0c8a0002def73f2a68c50d2f814efa33929ad0cfd61",196608],["36ada1199521f51700370a8a0991248e9e204048891a0ccff966deaa3a0a71aa",196608],["b015d3330a3fe7ac4f36cc554114f9974abff8e51a6d7f1e74587e0c2a8d1b90",196608],["23c1c371e927eb4edea001915e413a33fe420676f513d028bd1023896e374d63",196608],["9d16017f60405db58d15084767672f5043363167300d34a773fb04f0913d2452",196608],["3fcf4ebcc4e42cec55a132cc47ef5827b16d38edf140e7952594a9b3f83de568",196608],["e178a051318b3cee28f4ddfcc6008392095d66588cfd7c31769f4864e55af4ae",181315]],"819e8f1fcffd2f33a4aabd803d3c4ffc32cdf1f9fb13639fb30d600febb4f1a9"],["abies-fraseri-immature-420021/tex_leaf-abaxial-albedo-thickness.85dd27db3fb1.vgf10","application/octet-stream",1923687,[["ca6da12b95d42baf99bf108170850ad0a25a43d673654afcb3fd7bd2b57af6a7",196608],["be93944fa4f43a23f23e1ba6d6f4de8e44121661e2710aa0138462be1e04015a",196608],["779eff484ac41092b4dcd1babed835649074998820c12385bbb285a06a42b8de",196608],["8772b59e8a190b88e02eedb3561a84d8b28ac95db626291d9123e2f74f9fc871",196608],["922a8a22f3a3da94ce0e2d4c7d37668abe1aebab7edc65423cf504af87d68168",196608],["1d69ce01d8afc9d11cf6738e610ccc84132921b73b0e3eee7a6bd9f587d7da09",196608],["963839e3a8d057830a1e574054453f9ee0e3588cfd743cda95a93287c1682443",196608],["a2457962bf859d5384d6bb3620ce61e751a5b0800570b3438875c8d1afe1d208",196608],["bd68df056926a7bd9b9e321b75882c73a46958ba0eca5ae393083dc5a2f4b3b2",196608],["ad0f2a4617068040f1cecc953b38eab53da17e55583544b9dfba95badddb03d9",145831]],"85dd27db3fb1f983476cf79310ae13e1f9cc191013321092b8b487cc71e4aedf"],["abies-fraseri-immature-420021/tex_leaf-adaxial-albedo-roughness.abad6d926325.vgf10","application/octet-stream",1681161,[["05a7b4cb6b0528cf024289244a7fd090a72887d1fc7a486f72488cf9885e514a",196608],["197eb4954df09e45bc792d40e4cdd2182707f93b1b9f35d2731ace2a58dd9781",196608],["575f149c35ab8dc292775ccd50cf40b9c505dc299d9d08efb95d9e422bdcd353",196608],["266e9cbb5506a4a4b1f5e544fa38afccec25cd5772fafc2305e283fb9afb5c20",196608],["38e52abffb71cdabee33493c83687f859cfb46041aa412ce3b3f1a04ec228914",196608],["8ecdfe65f76b8882e4c09c7c7e2e186938771c5f88a2711fd893c8ed423f029e",196608],["b59dd1e2ba0f28d033103327faee441dbc3ba760b63122abb962f631a77f8cfc",196608],["2f745d653e19a5599f8fa574a918fd222493c28fc3105215f3cabc750f0a6bd3",196608],["82365a83dbc1377798f6c6596971e27073b93b277810e9308b3ed26dda7f2de8",103731]],"abad6d926325859d60e83a5a54e6417d98fc4133a8f05e301e7c97b010e30eb2"],["abies-fraseri-immature-420021/tex_leaf-normal-cavity.35066584479d.vgf10","application/octet-stream",1559900,[["103b2e373d16cbc27ec61ac7ea78dbfb4954912ca29aecac23ea208da8b42ccd",196608],["879f990cdfe5a6da785fc282d3adc5247e1a61a562047e9d32951ddece93b7e5",196608],["5e006a02869c90c6ab97828b41ce854c0ebc6f1c196153afb654e1109aa0a6dd",196608],["2bf18c0169892afdef9cf6bf8872c0257f4335bf5ccbc4893629cd325962d9b0",196608],["30c1eb581534b4b1a784dd3e51c23274826a8d899f750ab532bfedec78116d3e",196608],["c58a788e0ef50cff5fc7f29a96ed4f30ca8a155a571842901405ddacde30ad39",196608],["56a25e6d604b8b43806cf707ce91b6f7def5f0be598092eeb309c4f80df01215",196608],["b3be3d2461e580751bbb12bf04d10fc7162408a53a94092a818ffcc823d47647",180294]],"35066584479dd642c110cac9008546900f87420b9b958c438f2f91bb9d737824"],["abies-fraseri-immature-420021/tex_soil-albedo-roughness.ddd774236898.vgf10","application/octet-stream",509311,[["066c6c7095b6618c3fb44babee7e09929d96b39bec1d256dbc9f476c76742c15",196608],["0542dcff0e62556329f639bf7403fef13ff8dbb3120f9e9246d8a784c3042930",196608],["3fbc6569b7b319fa3fe8d763c7688350a25f791957829e45257374f8880d01d3",93822]],"ddd7742368988bc79e52f0a9ea556b9d43ac306877c991ba9fba8a95f2512894"],["abies-fraseri-immature-420021/tex_soil-normal-cavity.964cc3d3ff5b.vgf10","application/octet-stream",2937347,[["7a5a471967728aa785a79e9c8816158ee7e35333c2e7eafa86c8fddfb4b85301",196608],["e943c70e9b6eea86e3fb2cdddb7f678fa213afbbe331822a753cd3bcdb609db0",196608],["1e3f407e552b5c47c38b2af1c6c7c99fed849e3d5edfe03579cd7bdc819d15de",196608],["b9f43246d372addfc295205c71242659e752534720d3c4be7b9cf310ac8e440a",196608],["4930404f146b5de14ea195c1e507664a4bdb4f3812caa0c771473faee849ea15",196608],["410985959eb1242ce9e290ec0643952fab17d7add170e62e90efd99cc9ab358e",196608],["5ff4a24554623f6613d7cc89bcdc64e438c6675f59fc4d491eba7cbb6fd1cf4b",196608],["040fd8b8b9d4feeadcd3393adcf744d225c2bbf0d2b07c516e8a04f94b15c0a4",196608],["3c87dc6104770d9e419f98937fd037a441afbaa5484c18704311289a6970a78d",196608],["d24921d2f7278adab1eb58e8b8bbc6cabc3860eab58a2df3e7174cd9e6ae7204",196608],["67b24d7ae5d5bcc1da67df7ad52d3ef297825a2cce2ce41b99a9632987ac33c0",196608],["e4341e908bb028faf285cb47486bafc52b799b03f582a94a5fa7a9dd82b91c60",196608],["d2e9774f56d306887a6894a036249c4d57f112cf0019b004397e2519622dd40e",196608],["76da627ceb6cfec12f86542130234ecfc9d55f97c18f966b8d5761c0a109d520",196608],["d7fbaa3887d0fc99bc1ceb6d459d45b9db6f466bd8bcf66e1b0f57dfd6e9ef6c",184681]],"964cc3d3ff5b95787ae8a75d1dd84d9f3ffcb282527a254dd8c8258b9380152c"],["abies-fraseri-mature-420021/dict_christmas_trim.2d765355003f.vgf10","application/octet-stream",239404,[["571bd536d74c34572f2d824d9b375d999fb5b4d21fcecdece55277b9cecc039f",196608],["58194506274966749bb149862ba815db4b42615792632035e94098e45bedbfdf",12945]],"2d765355003f30efd44642dd48a3243e83ecff2b54ef22cd63d0c2259ed7d5c9"],["abies-fraseri-mature-420021/dict_fraser_sprays.a13572550cc8.vgf10","application/octet-stream",1626437,[["196cd6e2bc1463e1acbe6a3227aaca567c45dd6d30b0b53cb350fd4f6e7fdc9a",196608],["9e3e824f7938a43f8e20ea97684881978e8089e0a8a8e6c782548a94af30ff08",196608],["5598b0661971bbe929510e6cd60037ab7f6cd06f8ecaf1f3daa440dc2d5d5c90",196608],["79f8a16cf1db3c768728aec9093486e3db8db0d53c8a6dad0a080426e1bdce30",196608],["bb29459dd92fe162b16e16eb9e070a4de051695f995b782c388f530cf91abe51",196608],["357d65f5a33b6c4eb30466b7f555d3239ab4cc0763dfc1012ca320170ce69122",196608],["9f7746774d1dbefffb05ff46dfeec7f9a755fef4d24057ea5b06b9e6bc9df261",196608],["5c4596b7bfb8980ffa32b2925051c3471e9ec7491bcf19c1f3b560c000a1c22c",196608],["89663a8c7b4d0292ec2b6631cfae396f3392ee6c688770562db0927ec3beef9a",29267]],"a13572550cc8e47b98517abe098f5b53d3b9f1ca949df3d6724caad2f352a64d"],["abies-fraseri-mature-420021/mesh_adaptive_twig_sweep.afd3842dd9cf.vgf10","application/octet-stream",7261149,[["0acea4fe2769f69eee7c149aaf13ea89ef3c523a39d0eb6b235492fdf824ca19",196608],["bd3c597f54fe1ee9e6ac9a0a4c256b839328571f3361cb6371bbe8a21934c06c",196608],["133edf7f591a090e6770a2f1671a426f316556d68184c98382ef6be723f884df",196608],["a696d34b663e3facf814b8fbbb07751c543f9e206385c4cd91096708b7833429",196608],["295ad4efb097246c956d10114a34588803ff7e4e7b709d2457d3b58872290afa",196608],["082e98038874b18df117fe40e6fdb3753efc72a964ff547c62d15ce3ac8f9441",196608],["ce8412d4deb2d051d2339c9cb06c85ba0b54687ad4f77af7b4033382c6027442",196608],["9f8fe2cd5b436aca4cd9926f760c3fb80a199cb2d01db4142f12513cf60ade35",196608],["b9276c0067ffa35eb43ddd0c276e0f16a2fc4a265b4efe8a52c4a0330cd4ed54",196608],["7d0f41be3665a2ebedd146322b8f30843f7beb0e01458c84220832a5ba774966",196608],["f0af72815d5cd93169371f575e60a27420dc7ac93280f1a465045bb6cb9caeff",196608],["a08e4f9c5e6271137c5139513915a04ad82407da7179a6f07a89f6f3737eef06",196608],["f31ccf8c8ec36f096c09785b66a77fcd4a9a21e4a3469311244ab65ce511d2ed",196608],["b5985e971bdd4bd7126b4180417cd19a9e19ac719316c4e27ce6a0a0d1b4b821",196608],["14c4689ab96b359753569150d3118cafa38d30919a1a282c3e70d1024bf63535",196608],["28f82e1e0c2408fdeba15d535df4c0efa5d1c7c856dd6baef286ef72ddb84efe",196608],["37eb2a6f5aa50e1eb203af667a515fca6a51cb2acdbe65af6c9ecb5fce3d0420",196608],["e624073d67dd00cc8a9aeb3265bc608aaad1c3aa4feb3c23e136adfaa930e6ad",196608],["6c0247300b8972398fcc4fe7b2c6f7605a2e90be2443034ffa771fc6f7c0c642",196608],["70bc5998af8ea1ee328bad44d99e7b849802ca43784998d9866fa1c49c4e428e",196608],["10a5ec8724e3268e50be9ffd640b3db5faa0072d089a21fe3765a8ea187cd359",196608],["6208f98cfa93cf018cf68e10797a8cec202d541d6a1fcfffc1ba678c7581ca0a",196608],["fc70c9c5d7a9550f868dc6e3a747d88b6e614d3ee58c7fc234c013c489dac80e",196608],["e933555cd9b3bec799f7d11580f52158d26dccefc6d242503a591e7044c904fd",196608],["6e8fa105e5229b4b2f6c8cfec89e527209e48b2af34cc02129c73f8fbb13ebf2",196608],["b4b73609f6afbca83569ad08aa8e3fcdf0e35322451dfac819c18e67613d1d8d",196608],["b1a5db1bfbe80b4bb21a8e8d85bc5bd48d8c8c2ce2c07045b9a79c7d3104c868",196608],["83e240cec70e4848b247a9eb04253d8b27a0f06dea56f985c7ecbfcace3237a4",196608],["f8faa2a854fb8a88540d3296b4f2d4f5bdfc70eadaa7d7a81b61567747a61963",196608],["98b199ef12eda711dbc1b135a5b4667fc148f658e080440dc766481c3f327cf8",196608],["603f262f8d762444a447971e9547e0a3bed382e1e786ae24a7b86a07d2c29d5a",196608],["ed5d19c1adae993da9fe58580db3614d2be495347004e923ddd500da625412c2",196608],["395efcd1bc2bbcf9f671e13ac060a392676ae0d3d3cf51ed502a166e3f1bb396",196608],["ea3b6ecf2bf139e16c083f2c51ccd9a6ebb10ea4887162560a9dc0db4441e49a",196608],["6ce68027a492f2435fd696473f29cf6d1a8fd4b71aa88951e198aa1b5295488d",196608],["86669adfc2caf435fd8b335445507948ffd4f1f714f1fc47e9b1c88d268249c5",114407]],"afd3842dd9cfc260f8a04bd922e27e102bea51e7bf533c03b1d35819c68817d2"],["abies-fraseri-mature-420021/mesh_micro_ecosystem_detritus.19b471515eb4.vgf10","application/octet-stream",375994,[["5d5b71fb02901a8d82d2f042b53eda1a01cc699a230931d11b8fe575b7d8d392",196608],["d7b11e5c4e910c85e2c8ef112e0fd3b40bfd9fb69d251b81a0dac3b3316cc9e1",165381]],"19b471515eb43d610085fc1304059e990b0dfc1a8e90f2f2570d25990af2a1cd"],["abies-fraseri-mature-420021/mesh_micro_ecosystem_terrain.2412f89f1b04.vgf10","application/octet-stream",207372,[["2f795dac772e4b36f75b7ec1d1cf64e78136c199bcfa9766b08bad4a4219dcd4",180989]],"2412f89f1b04369bf212f36a4724833c3407a28c1ebadc9e94dc469edc47c41c"],["abies-fraseri-mature-420021/mesh_sdf_manifold_wood.ed3de8e557f9.vgf10","application/octet-stream",698909,[["02ac693c512f223facf5afd1d91bca664a3970c29c3a0f369a09f5e6d88e4744",196608],["e5a77a43dc8984f043440aa7f73547b8c7e36674c0461cd419846719261d8d08",196608],["f9e446ddb45dac4a9b3eb212209608bcf92b5559a46c49ad78b3f990f987b60d",196608],["d8288050ef2161c105fd7828bf556224919d6c49ddc7032be64746ab7ee94470",106280]],"ed3de8e557f91fdadde378cda5ce21780b557014cedfa946a0f9ca56cb935764"],["abies-fraseri-mature-420021/plant.v10.json","application/json",7143,[["e677a2d1417143bba2475797f24fe424b614b4b40a1511b11b6260ba587c5790",2339]],"3b1f3510c028b2feced951cd3d153b2fe314cf777e5fba6ac84c072489a0cf98"],["abies-fraseri-mature-420021/tex_bark-albedo-roughness.65dc44745b4d.vgf10","application/octet-stream",1544199,[["2ff0d3d6268b2b519051bdf564c2c704e404e8c78bdae2880c4d967f85302ec8",196608],["1ff9c3de3fad68526e580d55568e94463d735a1984ec197df922e3b84da2897f",196608],["dbd127726690d01256403a7d9afc6024d6d7429e485f5893b5608da8a16b0b75",196608],["170a9d381cedf74c1ffcfdd20293ac89d2bfa72f8b1b8a81c2975583547138ee",196608],["1f57f461c2c90eee051a74ca7ae5773a3594b12bed45d3f3c365ff7e9b92d19b",196608],["d3922b6a90e995a5d2904f44ba37cbfe586f9d130d825dd1b396b794474899d6",196608],["4e29c0a79db27015aed829d9068d2a61302b6c0d422b2dccce9d78bb4f38a786",196608],["77fc3542372cd6e054063ca06af99f5b783b5e85a6e0876b46487ec6346de43a",157661]],"65dc44745b4dac5ce724576d6f28141fec8b7a9bed33ca6f02a03387c80d04af"],["abies-fraseri-mature-420021/tex_bark-normal-cavity.819e8f1fcffd.vgf10","application/octet-stream",1955698,[["b468a7de3723ccd4b53b032766a8f82543a0d899def1627ede683532f0cb577b",196608],["26ebb8833815438884b6811ccd7597a457cac2cc0662e1de44549546649e93e8",196608],["2b8ae8c72e4bfee79b61674d7162a8b27f0e2852d4b847ec6c8275bd3f305b77",196608],["55ed6205638a0b5ae17df0c8a0002def73f2a68c50d2f814efa33929ad0cfd61",196608],["36ada1199521f51700370a8a0991248e9e204048891a0ccff966deaa3a0a71aa",196608],["b015d3330a3fe7ac4f36cc554114f9974abff8e51a6d7f1e74587e0c2a8d1b90",196608],["23c1c371e927eb4edea001915e413a33fe420676f513d028bd1023896e374d63",196608],["9d16017f60405db58d15084767672f5043363167300d34a773fb04f0913d2452",196608],["3fcf4ebcc4e42cec55a132cc47ef5827b16d38edf140e7952594a9b3f83de568",196608],["e178a051318b3cee28f4ddfcc6008392095d66588cfd7c31769f4864e55af4ae",181315]],"819e8f1fcffd2f33a4aabd803d3c4ffc32cdf1f9fb13639fb30d600febb4f1a9"],["abies-fraseri-mature-420021/tex_leaf-abaxial-albedo-thickness.85dd27db3fb1.vgf10","application/octet-stream",1923687,[["ca6da12b95d42baf99bf108170850ad0a25a43d673654afcb3fd7bd2b57af6a7",196608],["be93944fa4f43a23f23e1ba6d6f4de8e44121661e2710aa0138462be1e04015a",196608],["779eff484ac41092b4dcd1babed835649074998820c12385bbb285a06a42b8de",196608],["8772b59e8a190b88e02eedb3561a84d8b28ac95db626291d9123e2f74f9fc871",196608],["922a8a22f3a3da94ce0e2d4c7d37668abe1aebab7edc65423cf504af87d68168",196608],["1d69ce01d8afc9d11cf6738e610ccc84132921b73b0e3eee7a6bd9f587d7da09",196608],["963839e3a8d057830a1e574054453f9ee0e3588cfd743cda95a93287c1682443",196608],["a2457962bf859d5384d6bb3620ce61e751a5b0800570b3438875c8d1afe1d208",196608],["bd68df056926a7bd9b9e321b75882c73a46958ba0eca5ae393083dc5a2f4b3b2",196608],["ad0f2a4617068040f1cecc953b38eab53da17e55583544b9dfba95badddb03d9",145831]],"85dd27db3fb1f983476cf79310ae13e1f9cc191013321092b8b487cc71e4aedf"],["abies-fraseri-mature-420021/tex_leaf-adaxial-albedo-roughness.abad6d926325.vgf10","application/octet-stream",1681161,[["05a7b4cb6b0528cf024289244a7fd090a72887d1fc7a486f72488cf9885e514a",196608],["197eb4954df09e45bc792d40e4cdd2182707f93b1b9f35d2731ace2a58dd9781",196608],["575f149c35ab8dc292775ccd50cf40b9c505dc299d9d08efb95d9e422bdcd353",196608],["266e9cbb5506a4a4b1f5e544fa38afccec25cd5772fafc2305e283fb9afb5c20",196608],["38e52abffb71cdabee33493c83687f859cfb46041aa412ce3b3f1a04ec228914",196608],["8ecdfe65f76b8882e4c09c7c7e2e186938771c5f88a2711fd893c8ed423f029e",196608],["b59dd1e2ba0f28d033103327faee441dbc3ba760b63122abb962f631a77f8cfc",196608],["2f745d653e19a5599f8fa574a918fd222493c28fc3105215f3cabc750f0a6bd3",196608],["82365a83dbc1377798f6c6596971e27073b93b277810e9308b3ed26dda7f2de8",103731]],"abad6d926325859d60e83a5a54e6417d98fc4133a8f05e301e7c97b010e30eb2"],["abies-fraseri-mature-420021/tex_leaf-normal-cavity.35066584479d.vgf10","application/octet-stream",1559900,[["103b2e373d16cbc27ec61ac7ea78dbfb4954912ca29aecac23ea208da8b42ccd",196608],["879f990cdfe5a6da785fc282d3adc5247e1a61a562047e9d32951ddece93b7e5",196608],["5e006a02869c90c6ab97828b41ce854c0ebc6f1c196153afb654e1109aa0a6dd",196608],["2bf18c0169892afdef9cf6bf8872c0257f4335bf5ccbc4893629cd325962d9b0",196608],["30c1eb581534b4b1a784dd3e51c23274826a8d899f750ab532bfedec78116d3e",196608],["c58a788e0ef50cff5fc7f29a96ed4f30ca8a155a571842901405ddacde30ad39",196608],["56a25e6d604b8b43806cf707ce91b6f7def5f0be598092eeb309c4f80df01215",196608],["b3be3d2461e580751bbb12bf04d10fc7162408a53a94092a818ffcc823d47647",180294]],"35066584479dd642c110cac9008546900f87420b9b958c438f2f91bb9d737824"],["abies-fraseri-mature-420021/tex_soil-albedo-roughness.ddd774236898.vgf10","application/octet-stream",509311,[["066c6c7095b6618c3fb44babee7e09929d96b39bec1d256dbc9f476c76742c15",196608],["0542dcff0e62556329f639bf7403fef13ff8dbb3120f9e9246d8a784c3042930",196608],["3fbc6569b7b319fa3fe8d763c7688350a25f791957829e45257374f8880d01d3",93822]],"ddd7742368988bc79e52f0a9ea556b9d43ac306877c991ba9fba8a95f2512894"],["abies-fraseri-mature-420021/tex_soil-normal-cavity.964cc3d3ff5b.vgf10","application/octet-stream",2937347,[["7a5a471967728aa785a79e9c8816158ee7e35333c2e7eafa86c8fddfb4b85301",196608],["e943c70e9b6eea86e3fb2cdddb7f678fa213afbbe331822a753cd3bcdb609db0",196608],["1e3f407e552b5c47c38b2af1c6c7c99fed849e3d5edfe03579cd7bdc819d15de",196608],["b9f43246d372addfc295205c71242659e752534720d3c4be7b9cf310ac8e440a",196608],["4930404f146b5de14ea195c1e507664a4bdb4f3812caa0c771473faee849ea15",196608],["410985959eb1242ce9e290ec0643952fab17d7add170e62e90efd99cc9ab358e",196608],["5ff4a24554623f6613d7cc89bcdc64e438c6675f59fc4d491eba7cbb6fd1cf4b",196608],["040fd8b8b9d4feeadcd3393adcf744d225c2bbf0d2b07c516e8a04f94b15c0a4",196608],["3c87dc6104770d9e419f98937fd037a441afbaa5484c18704311289a6970a78d",196608],["d24921d2f7278adab1eb58e8b8bbc6cabc3860eab58a2df3e7174cd9e6ae7204",196608],["67b24d7ae5d5bcc1da67df7ad52d3ef297825a2cce2ce41b99a9632987ac33c0",196608],["e4341e908bb028faf285cb47486bafc52b799b03f582a94a5fa7a9dd82b91c60",196608],["d2e9774f56d306887a6894a036249c4d57f112cf0019b004397e2519622dd40e",196608],["76da627ceb6cfec12f86542130234ecfc9d55f97c18f966b8d5761c0a109d520",196608],["d7fbaa3887d0fc99bc1ceb6d459d45b9db6f466bd8bcf66e1b0f57dfd6e9ef6c",184681]],"964cc3d3ff5b95787ae8a75d1dd84d9f3ffcb282527a254dd8c8258b9380152c"],["fir-studio.bin","application/octet-stream",1222288,[["8d50f808eb708ebdaeac1fb953b858bee3201ac143014ff5b0443d5ca7d22177",196608],["f1c0f6375efa668cf91a0c3287f31d996320743dcbe0f1c2f03850389bc020e9",152612]],"34cb8b78e6dd0f80b72eab0e53b822fec72e636abcf2fa127d556ab3ff27a812"]]},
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
