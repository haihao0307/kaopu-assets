# Yingzao Fashi · 營造法式

[![Yingzao Fashi](../covers/yingzao-studio.webp)](https://kaopu.to/games/yingzao/)

[Live preview · 線上預覽](https://kaopu.to/games/yingzao/)  ·  [Entry · 入口](../projects/yingzao/index.html)  ·  [Files · 共用檔案](../projects/yingzao)  ·  [All assets · 全部資產](../README.md)

### Split column · 合柱鼓卯

Export a two-, three- or four-part column from Kaopu's original code. Replace 3 with 2 or 4 to change the number of sectors. Import the OBJ into Blender with Z up. This example uses no third-party measured assemblies.

可用以下指令匯出 Kaopu 原創的合柱鼓卯。把 3 改為 2 或 4 即可改變分瓣數。完整工作台另含第三方量測構件，該部分採用 [CC BY-NC-SA 4.0](../projects/yingzao/building/NOTICES.md)，商用須另獲授權。

```sh
node column.mjs 3 > column.obj
```

## Use · 使用

[Download the repository](https://github.com/haihao0307/kaopu-assets/archive/refs/heads/main.zip) or fetch just this collection with Git. Use Node.js 22+ in the repository folder.

下載並解壓整個倉庫，或用 Git 只取本系列。進入倉庫資料夾後，使用 Node.js 22 或更新版本執行。

```sh
git clone --depth 1 --filter=blob:none --sparse https://github.com/haihao0307/kaopu-assets.git
cd kaopu-assets
git sparse-checkout set projects/yingzao covers notices
node serve.mjs
```

[Open locally · 本機開啟](http://127.0.0.1:8179/games/yingzao/)

To restore the packaged data separately, run `node unpack.mjs yingzao` in another terminal. Keep the whole project folder together for preview.

如需還原分塊資料，另開終端機執行上述解包指令。網頁預覽需要保留整個系列的檔案。

## Credit · 署名

[Yingzao Fashi](https://github.com/haihao0307/kaopu-assets/blob/main/items/yingzao-studio.md) by [Kaopu](https://kaopu.to/) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · Indicate changes / 請註明修改

Kaopu originals may be used commercially, modified and redistributed with credit. Keep [software licenses](../LICENSE.md) and [third-party notices](../NOTICES.md). Kaopu 原創內容可署名商用、修改及再分發，請保留程式授權及第三方聲明。
