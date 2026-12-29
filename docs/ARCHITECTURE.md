# 小農場：系統與程式架構

給之後改版用的地圖：先看「系統關係」找到要動的玩法，再看「檔案職責」找到程式碼。

## 1. 發佈流程

- `main` = 正式版（`/little-farm/`），`dev` = 測試版（`/little-farm/beta/`，存檔用另一個 IndexedDB `little-farm-beta`，設定裡有開發工具）。
- 版本號、分支、改版紀錄和上線步驟的規則都在 [VERSIONING.md](VERSIONING.md)。
- 版本計畫在 [ROADMAP.md](ROADMAP.md)，每個大版本的可玩性和平衡評估在 [PLAYTEST.md](PLAYTEST.md)，數值決定在 [BALANCE.md](BALANCE.md)。
- 每一輪在 `dev`：`js/version.js` 的 `VERSION` 測試版編號 +1（6.6.0-beta.1 → 6.6.0-beta.2），`sw.js` 的 `V` +1（不加的話玩家會一直用手機裡的舊版）。
- 更新說明卡 `WHATS_NEW` 用次版號當 key；玩家看過哪張卡記在 `S.meta.seenVer`（字串，用 `cmpVer` 比大小）。
- `.github/workflows/pages.yml`（在 main）同時部署 main 根目錄與 dev 的 `/beta`，最後一步會檢查線上的 `version.js`，綠燈 = 已上線。

## 2. 遊戲系統關係

```
 畫畫(draw/editor) ──畫好一隻──▶ 動物(creatures)
      │                              │
      │ 數量                          ├─ 親密度/飽足 ◀─ 餵食、玩耍、摸摸（farm）
      ▼                              ├─ 禮物 ─▶ 小星星 + 常見材料
 解鎖(unlock.js)                      ├─ 日記、卡片（codex）
  ├─ 生態區：畫的總數 1/5/10/…         └─ 衣櫃換裝（wardrobe + acc）
  └─ 底稿樹：前一隻 + 所在生態區已開
      │
      ▼
 農場地圖(farm.js) ─ 每區：採集點(spot) ─▶ 常見材料、夜間加碼
                    ├ 林間小徑：打獵(hunt) ─▶ 稀有材料、肉、圖紙
                    ├ 荷花池塘：釣魚(fish) ─▶ 魚、專屬圖紙
                    ├ 清清河川：淘金(gold) ─▶ 砂金/金塊
                    ├ 霧霧沼澤（晚上）：抓螢火蟲(firefly) ─▶ 螢火蟲罐、金色螢火蟲，或放走加親密度
                    └ 河川＋暖沙石園：敲石頭(rock) ─▶ 礦物（沙石園出化石、台灣礦物）→ 礦物標本冊
                         （都用 15 分鐘網路時間格，不累積）
 材料 ─▶ 合成(bag, RECIPES) ─▶ 食物 / 飾品
 小星星 ⇄ 雜貨攤(bag)：買食物/相紙/拍貼機/季節飾品、以物易物、收購金子與材料（每日上限）
 拍貼機(booth) ─ 用相紙(外框) ─▶ 相簿(codex album, db p:)
 成就章(store BADGES/STAGES) ─ 各系統呼叫 award(id) ─▶ 階段獎勵(星星+相紙)
 天氣/日夜(weather.js) ─▶ 農場畫面效果、夜間採集表
 存檔(db.js) ─▶ 匯出/匯入 zip（backup.js，codex 設定；格式見 docs/save-format.md）
```

經濟原則：常見材料從採集來、稀有材料靠打獵（蜂蜜/豆子也能買）、配方 = 常見 + 1 稀有；星星的出口是飾品與相紙，收入有每日上限。15 分鐘不累積、一隻一隻點禮物是刻意的設計。

## 3. 檔案職責（js/）

| 檔案 | 負責 |
|---|---|
| `main.js` | 啟動：載入存檔、註冊頁面、單指保護（拍貼機畫布例外）、新手教學、更新通知 |
| `store.js` | 全域狀態 `S`（meta / creatures / drawings）、載入與舊存檔遷移、親密度、成就 `BADGES` `BADGE_HINT` `STAGES` `award()` `checkBadges()`、匯出匯入 |
| `db.js` | IndexedDB key-value：`meta`、`c:動物`、`d:畫`、`p:照片` |
| `sw.js`（根目錄） | 離線快取：先用手機裡的版本（秒開），`V` 變了才在背景整包換新，換好跳提示；正式版和測試版的快取分開 |
| `ui.js` | `h()` 建 DOM、`sheet` 彈出卡、toast、頁面切換、`fontReady()`（畫字到 canvas 前先載芫荽字） |
| `version.js` / `changelog.js` | 版本號、大版更新通知、改版紀錄 |
| `bases.js` | 動物底稿、`BIOMES`（由左冷到右暖）、食性、移動方式 |
| `unlock.js` | 底稿解鎖樹 `TREE`、生態區門檻 `BIOME_N`、`bRange()` 打開範圍、條件提示 |
| `draw.js` / `editor.js` / `render.js` / `flows.js` | 選底稿頁、繪圖編輯器（筆劃存成 ops）、筆劃轉圖、新建/修改動物流程 |
| `farm.js` | 農場主畫面：生態區背景、鏡頭與鎖區、動物 AI、互動選單、採集點、相機選單、地圖 |
| `hunt.js` / `fish.js` / `gold.js` / `games.js` | 打獵（含網路時間 `slot()`）、釣魚、淘金；`games.js` 是所有限時小遊戲清單（背包通知與地圖驚嘆號讀這裡） |
| `bagfly.js` | 小遊戲拿到的東西亮相後飛進右下角背包的動畫（`bagFly(W, H)` → `add(掉落, 位置)`、每格 `draw(x, dt)`、結算前等 `wait()` 毫秒），釣魚、打獵、淘金、敲石頭、抓螢火蟲共用 |
| `season.js` / `share.js` | 5.1 四季與節日（`seasonNow()`、開發者工具假裝季節）；分享與借住代碼（LF1. 壓縮 JSON） |
| `sharecard.js` | 5.3.0 寵物卡片：`makeShareCard(c, 'a'/'l'/'r', code)` 畫卡片（畫像、名字、來自誰的農場、小農場），代碼 ≤ `QR_MAX`（1200 字）才印 QR；`scanCamera` 相機掃、`scanImage` 從相簿圖讀。分享代碼 5.3.0 起是 `LF2.`（表頭 JSON＋二進位筆劃，約 LF1 的 1/3），LF0/LF1 照樣讀；`share.js` 的 `SIMPLIFY` 精簡筆劃 5.3.1 起開 1 格（只影響傳出去的那份）。卡片截圖與掃描檢查：`node tools/render-sharecard.mjs`；精簡比較圖：`node tools/render-simplify.mjs` |
| `vendor/` | 自帶的第三方小程式（離線也要能用）：`gifenc.js`（會動的相紙）、`qrcode.js`（qrcode-generator，MIT）、`jsqr.js`（jsQR，Apache 2.0，只在掃描時才載入） |
| `firefly.js` | 抓螢火蟲（只在晚上，`S.meta.firefly.slot`；測試版 `S.meta.devNight` 白天也能玩） |
| `rock.js` / `minerals.js` | 敲石頭（河川、沙石園各一堆，`S.meta.rock[biome]` 記 15 分鐘格）；20 種礦物資料（收購價、反應、飾品），`S.meta.minerals` 是標本冊 |
| `library.js` | 圖鑑的書架「國家圖書館」（名字在 `LIB_NAME`）：書單 `SHELF`，日期記在 `S.meta.lib`；碩論做好後送存蓋章；合成時由 `bag.js` 呼叫 `onMade(id)` |
| `items.js` / `loot.js` | 食物、材料、配方、商店常數、反應效果；掉落表（打獵/釣魚/淘金/採集/夜間） |
| `bag.js` | 背包、合成、雜貨攤（買、特價、特別道具、以物易物、飾品櫃、收購） |
| `acc.js` / `wardrobe.js` | 飾品圖與季節飾品、動物縮圖；衣櫃換裝與自創飾品 |
| `booth.js` | 拍貼機：選動物/相紙(外框)/背景 → 圖層編輯（拖曳、雙指、浮動選單、文字顏色）→ 存相簿 |
| `tourcard.js` | 教學小卡範本：可左右滑的多頁小卡（標題＋循環小動畫＋三個列點），看過記在 `S.meta.coach[key]`；新系統教學照檔頭註解套用。第一個用的是 `lendtour.js`（分享與借住） |
| `backup.js` | 匯出／匯入 zip、上次備份、提醒備份（間隔可調，預設一週） |
| `codex.js` / `card.js` | 圖鑑、動物詳情與日記、成就章、相簿（按本、翻頁）、設定與備份；圖鑑小卡圖 |
| `weather.js` | 日夜與天氣（2 小時一格，固定可預測） |
| `intro.js` | 取名與新手教學 |
| `coach.js` | 重點引導引擎（遮罩聚光、箭頭、手指動畫）、各系統第一次使用的 TOURS、教學小禮物 REWARD、重看 |
| `guide.js` | 新手主線 15 步（S.meta.guide，舊存檔視為完成）、上方任務紙條、成就章目標提示（2 分鐘） |
| `devtools.js` | 測試版開發工具、更新通知卡 |
| `special.js` | 內部用 |
| `opening.js` | 開場動畫（可重用）：`opening({ slides, music, note, reveal, onEnd })`，米白遮罩上兩行一組文字自動輪播、點畫面快轉，最後遮罩變透明浮現農場，再點一下結束；音樂要等玩家點過畫面才能出聲（iPhone） |
| `sound.js` | 所有聲音（Web Audio 合成，無音檔）：`blip()` 對到五聲音階的音樂盒；`chime` 成就、`fanfare` 新地圖/階段完成（小號）、`flutePhrase` 親密度/新朋友（長笛）、`band` 生日/跳舞（管樂團）、`soft` 相簿/日記（鋼琴/吉他）；`scene()` 每區環境音（`MIX` 配方）＋夜晚蟋蟀與鋼琴；第一次點擊解鎖 iOS，切背景暫停；設定 `S.meta.sound/amb/vol` |
| `art.js` | 所有手繪小圖（-20..20 座標的向量繪圖） |

## 4. 加新東西時

- **新限時小遊戲**：寫一個模組提供 `xxReady()`，加進 `games.js` 的 `GAMES`，在 `farm.js` 畫入口，`loot.js` 加掉落表，`store.js` 加一個導引成就。
- **新物品/配方**：`items.js`（必要時 `art.js` 畫圖示），來源放 `loot.js` 或商店。現有的東西怎麼拿、機率、配方查 [ITEMS.md](ITEMS.md)（`node tools/make-items-doc.mjs` 產生，不要手改）。
- **新生態區**：`bases.js` 的 `BIOMES`、`farm.js` 的背景繪製與圖示、`unlock.js` 的 `BIOME_N`。
- **新成就**：`BADGES` + `BADGE_HINT` + 放進某個 `STAGES`，在對應動作呼叫 `award(id)`（或在 `checkBadges` 用狀態判斷）。
- **存檔新欄位**：一律放在 `S.meta` 並在使用處給預設值（`??=`），舊存檔就不用遷移；匯出匯入是整個資料庫，自動包含。
- **畫字到 canvas**：先 `await fontReady(文字)`。
- **新增 js 檔**：加進 `sw.js` 的 `FILES`（離線快取清單）。
- **加了新的中文字**（介面文字、物品名…）：跑 `python3 tools/subset-font.py` 重新產生 `fonts/iansui-sub.woff2` 和 `fonts/iansui.css`。沒跑也不會壞，只是新字會改從 Google 下載。
- **拍貼/拼貼類功能**：參考技能「photo-collage-editor」的踩坑整理。
