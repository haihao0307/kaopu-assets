// Regenerate public documentation from catalog.json after reviewing a release.
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const items=JSON.parse(readFileSync('catalog.json'));
const repo='https://github.com/haihao0307/kaopu-assets';
const groups=Object.groupBy(items,i=>i.path.split('/')[2]);
const links='[License · 授權](LICENSE.md)  ·  [Third-party credits · 第三方聲明](NOTICES.md)';
let readme=`# Kaopu Workshop · 造物工坊

[Explore on kaopu.to](https://kaopu.to/#tools@world)  ·  ${links}

**${items.length} entries in ${Object.keys(groups).length} collections.** Pick a model below for a live preview, files, local instructions and attribution. Original Kaopu work is free for commercial use, modification and redistribution with credit. Third-party material retains its own terms, including [measured assemblies in Yingzao Fashi](NOTICES.md#yingzao-fashi--營造法式).

選擇下方作品可查看預覽、檔案、執行方法與署名。Kaopu 原創內容可免費商用、修改及再分發，請保留署名。第三方內容按各自條款使用。

## Run locally · 本機執行

Use **Code → Download ZIP** and extract the archive, or clone this repository. In the extracted folder, run the commands below with Node.js 22 or newer. No installation of dependencies is needed.

下載並解壓後，在資料夾內使用 Node.js 22 或更新版本執行。啟動後開啟 [127.0.0.1:8179](http://127.0.0.1:8179/)。

\`\`\`sh
node serve.mjs
\`\`\`

These are runnable browser editions. Presets share the runtime and data in their collection. The HTML entry selects the preset. The loaders restore files on demand. To reuse the data directly, run e.g. \`node unpack.mjs bmw\`. The tool verifies blocks and restores the original packaged files into a new \`unpacked/bmw/\` directory. File formats vary by project. Keep accompanying licenses with any copies.

這裡提供網頁運行版，同系列共用資源。若要取用分塊前的資料，可按作品頁的指令解包，各項目格式不同。複製時請保留隨附的授權條款。

`;
mkdirSync('items',{recursive:true});
assert.equal(new Set(items.map(i=>i.id)).size,items.length);
for(const [group,rows] of Object.entries(groups)) {
  assert(/^[a-z0-9-]+$/.test(group));
  readme+='## ['+group+'](projects/'+group+')\n\n';
  for(const {id,title,titleZh,path} of rows) {
    assert(/^[a-z0-9-]+$/.test(id) && /^\/games\/[a-z0-9-]+\/[\w-]*$/.test(path));
    const entry='projects/'+group+'/'+(path.split('/')[3]||'index')+'.html';
    assert(existsSync(entry)&&existsSync('covers/'+id+'.webp'),id);
    const heading=title+' · '+titleZh;
    const note=group==='yingzao'?`
### Split column · 合柱鼓卯

Export a two-, three- or four-part column from Kaopu's original code. Replace 3 with 2 or 4 to change the number of sectors. Import the OBJ into Blender with Z up. This example uses no third-party measured assemblies.

可用以下指令匯出 Kaopu 原創的合柱鼓卯。把 3 改為 2 或 4 即可改變分瓣數。完整工作台另含第三方量測構件，該部分採用 [CC BY-NC-SA 4.0](../projects/yingzao/building/NOTICES.md)，商用須另獲授權。

\`\`\`sh
node column.mjs 3 > column.obj
\`\`\`
`:'';
    readme+='- ['+heading+'](items/'+id+'.md)\n';
    const url=repo+'/blob/main/items/'+id+'.md';
    writeFileSync('items/'+id+'.md',`# ${heading}

[![${title}](../covers/${id}.webp)](https://kaopu.to${path})

[Live preview · 線上預覽](https://kaopu.to${path})  ·  [Entry · 入口](../${entry})  ·  [Files · 共用檔案](../projects/${group})  ·  [All assets · 全部資產](../README.md)
${note}
## Use · 使用

[Download the repository](${repo}/archive/refs/heads/main.zip) or fetch just this collection with Git. Use Node.js 22+ in the repository folder.

下載並解壓整個倉庫，或用 Git 只取本系列。進入倉庫資料夾後，使用 Node.js 22 或更新版本執行。

\`\`\`sh
git clone --depth 1 --filter=blob:none --sparse ${repo}.git
cd kaopu-assets
git sparse-checkout set projects/${group} covers notices
node serve.mjs
\`\`\`

[Open locally · 本機開啟](http://127.0.0.1:8179${path})

To restore the packaged data separately, run \`node unpack.mjs ${group}\` in another terminal. Keep the whole project folder together for preview.

如需還原分塊資料，另開終端機執行上述解包指令。網頁預覽需要保留整個系列的檔案。

## Credit · 署名

[${title}](${url}) by [Kaopu](https://kaopu.to/) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · Indicate changes / 請註明修改

Kaopu originals may be used commercially, modified and redistributed with credit. Keep [software licenses](../LICENSE.md) and [third-party notices](../NOTICES.md). Kaopu 原創內容可署名商用、修改及再分發，請保留程式授權及第三方聲明。
`);
  }
  readme+='\n';
}
writeFileSync('README.md',readme.trimEnd()+'\n');
