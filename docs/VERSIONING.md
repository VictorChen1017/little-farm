# 版本與分支規則

給人和 AI agent 讀。動 main、dev、版本號或改版紀錄之前先看這份。2026-12-26 起適用（Victor 同意）。

## 分支

| 分支 | 用途 | 網址 |
| --- | --- | --- |
| `main` | 正式版。只接受合併，不直接在上面改 | https://victorchen1017.github.io/little-farm/ |
| `dev` | 測試版。所有新功能先進這裡 | https://victorchen1017.github.io/little-farm/beta/ |
| `feature/…` | 一件新功能，從 `dev` 開，合回 `dev` 後刪掉 | 不部署 |
| `hotfix/…` | 正式版的緊急修正，從 `main` 開 | 不部署 |

- **合併到 `main` 一定要 Victor 批准。** agent 不可以自己合。
- 部署只看 `main` 和 `dev`（`.github/workflows/pages.yml`），其他分支推上去不會上線。
- 熱修流程：從 `main` 開 `hotfix/…` → 修好、Victor 批准後合回 `main` → 打 tag → 再把同樣的修正合回 `dev`。
- 舊的 `release-*` 快照分支不再新增，改用 tag（見下）。

## Tag

- 每次正式版上線，在 `main` 上的那個 commit 打 tag `vX.Y.Z`（例如 `v6.6.0`），取代以前的 `release-X.Y.Z` 分支。
- 要看某個舊版本：`git checkout v6.1.1`。

## 版本號（SemVer）

格式 `主.次.修`，例如 `6.6.0`。

- **新功能批次：** 次版號 +1、修訂號歸零（6.5.x → 6.6.0）。
- **只修錯：** 修訂號 +1（6.6.0 → 6.6.1）。
- **大改版**（例如存檔格式大改）：主版號 +1（6.x → 7.0.0）。

### 測試版

- 開始一批新工作時，先決定下一個正式版要叫什麼，例如 `6.6.0`。
- 測試版每改一輪，只加後面的預覽編號：`6.6.0-beta.1`、`6.6.0-beta.2`、`6.6.0-beta.3`…
- Victor 批准上線時拿掉尾巴，正式版就是 `6.6.0`。玩家看到的是 6.5.x → 6.6.0，中間幾輪只存在測試版。

### sw.js 的 V

- `sw.js` 裡的 `V` 是快取用的內部編號，照舊每一輪都 +1（測試版和正式版都是）。
- 它和版本號脫鉤，玩家看不到，不用對齊。
- `dev` 的 V 要一直比 `main` 大。

## 改版紀錄（js/changelog.js）與更新說明卡（WHATS_NEW）

- 玩家看得到的改版紀錄只寫正式版。測試版每一輪的細節寫在開發日誌，不進 `CHANGELOG`。
- 上線時，這一批測試版的改動合成一條，用正式版號當 key（例如 `6.6.0`）。
- **已經上線的改版紀錄一律不動。** 6.5.3 以前的條目（包括當時每一輪測試版的條目）照原樣保留。
- 寫法規則照 `js/changelog.js` 開頭的說明（不寫數值、不暴雷、不寫空話）。
- 更新說明卡 `WHATS_NEW` 照舊用次版號當 key（例如 `'6.6'`）。

## 上線前要做的事

1. Victor 批准。
2. `js/version.js` 的 `VERSION` 拿掉 `-beta.N`。
3. 改版紀錄合成一條正式版條目；需要的話寫 `WHATS_NEW`。中間有沒上過正式版的次版號時（例如 6.1.1 → 6.6.0），這張卡一定要寫：少了它，玩家也看不到中間那幾版的卡。
4. `sw.js` 的 `V` +1；有新字就重跑 `tools/subset-font.py`。
5. 跑 `node tools/make-items-doc.mjs` 更新 `docs/ITEMS.md`（道具完整文件，每個次版號至少一次）；接著跑 `node tools/items-page.mjs` 重新產生 `items/`（網頁版，在測試版網站的 `/beta/items/`，不要手改；網頁版只讀 `ITEMS.md`，兩份一定要一起更新）。最後 `node tools/make-items-doc.mjs --check` 確認兩份對得上。
6. 跑 `node tools/check-data.mjs` 和 `node tools/check-upgrade.mjs`。
7. 更新 `docs/ROADMAP.md`（版本表、時間）；計畫中途有變時也要當下更新。大版本（主版號）上線前，再更新 `docs/PLAYTEST.md`（可玩性評估，含遊戲平衡分析），次版號不用。
8. 合進 `main`，打 tag `vX.Y.Z` 並推上去。
