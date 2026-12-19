# 5.1 實驗分支進度（開發日誌）

分支 `exp/ai-pm-5.1`，從 dev 4.2.4（62212ac）開出。不動 main、dev、release-*，不改 .github/workflows。合併到正式版要等 Victor 批准。

規則：功能清單在 `features.json`（只改 passes）；一次做一項、做完 commit 並推上來、更新這份日誌；驗收交給另一個評估者 agent。

## 日誌

### 12-19 14:45 開工
- 讀過：ARCHITECTURE.md、version.js、check-data.mjs、前幾輪的工作筆記（iPhone Safari 的 `Date.parse('YYYY-M-D')` 會 NaN、舊存檔缺欄位會出 undefined、兩次快速 push 讓 Pages artifact 重複）、AI agent 治理學習筆記。
- 寫好功能清單 7 項（F1～F7）。

### F1 拿掉生日彩蛋
- 做了什麼：main.js 不再呼叫生日開場，刪掉 js/special.js（連結碼、日期雜湊都在裡面），開發者工具拿掉 4 個生日按鈕；sw.js 的離線清單和 check-data 也拿掉 special.js。開場動畫元件 opening.js 和生日音樂保留（之後劇情或節日可以重用）。
- 舊存檔：vip、spSeen 欄位不刪也沒人讀，不會壞；生日飾品還在 ACC 裡，已經拿到的照樣能戴。
- 版本號改成 5.1.0，sw V105。改版紀錄先寫「（實驗中）」，彩蛋內容不寫進任何對外文字。
- 驗證：`node tools/check-data.mjs` 全部對得上；`node --check` 通過。瀏覽器實測留到集中測試。
