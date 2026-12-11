# GitHub Backup — 2026-12-11

備份基底為 GitHub checkpoint/narrative-feedback-2026-10-28，commit 33abdcb151d0a6becef640aab778a87ce3cbec68；只在獨立 clone 的 backup/catcher-playtest-iteration01-2026-12-11 分支施工。原來源工作區、既有 WIP、index 與 32 個 worktree 不作 Git 寫入。

[dependency-whitelist.json](dependency-whitelist.json) 逐檔列出來源相對路徑、bytes、SHA-256 與納入理由。它由未修改 Iteration 01 的 verify() 實際 require／檔案讀取、360 個 pins，以及遞迴 Runtime／source-manifest 驗證產生，再審查後複製；沒有遞迴複製整個 integration 或候選目錄。動態相容來源透過原 Runtime 的 baseline／previous／compat／compat-g／compat-h 與 manifest 路徑連結，保留原相對位置。

來源複製檔案共 1,827 個、28,061,538 bytes，包含來源稽核文件。新建可攜式測試與本備份說明另列於 Commit。相同的 Runtime 源碼可能在既有 immutable 相容根下重複；每份都被原 manifest 或相對 require 引用，不能在不改 digest／契約下任意去重。與原 checkpoint 已追蹤的 RPG 源碼直接沿用；沒有把原工作區的 5 個 WIP 帶入。

兩份必要小型 evidence（合計 3,492 bytes）為 0.5-B acceptance.json／changes.json，已全文審查：它們是 0.5-C pins 必須核對的功能摘要與檔案 SHA 清單，不含 participant 紀錄、Save、憑證或機器路徑。歷史 opaque ref ID 僅是稽核參考，沒有包含 .git metadata 檔。

所有 .local、participant／DEV／TECH 場次、Save slots、CPU／Chrome profile、cache、repository.bundle、歷史 replay、壓縮 evidence 和截圖都留在原機器。0.5-D 僅保留原本機版本。公開分支沒有 API key、密碼或 token 設定；正常 session token 由原服務每次啟動隨機產生。原 checkpoint 追蹤內容另作憑證模式掃描。

.gitattributes 對 integration 使用 -text，確保原 manifest 的 raw bytes 在 Windows 或其他平台 checkout 後仍相同。這不改任何 source bytes、pin 或 Native 算法。.gitignore 精確排除本機資料，不忽略 integration 或全部 JSON／PNG。

重跑最小 smoke：

~~~powershell
node integration/catcher-matchup-context-iteration01-2026-12-11/playtest.cjs --check
node tests/catcher-backup-smoke.cjs --run free-01
~~~

smoke 使用此 checkout 新建的 DEV 場次，驗證全部 360 pins、Runtime／Presentation digest、模組載入、HTTP 資產、0B／0S／零投球、正式左右手與空白當前歷史。它檢查同步應用檔案讀取及 CJS 載入不越出本 checkout；不載入舊 slot 或原來源工作區。若 run 已存在，換新編號。加 --serve --port 4297 可開 Chrome 檢視，Ctrl+C 結束；不加 --serve 時驗證後關閉服務。

Chrome smoke 使用新的 DEV 場次及新的 Chrome profile，確認 1280×720／1920×1080 的配球控制、右投／右打、先前打席與當前逐球入口可用。新開局的歷史為 0，沒有為驗證而補造比賽事件。原遊戲與公式未改，不重跑全部九局或歷史 Sprint。

公開摘要：[validation.json](validation.json)。本機完整保護 SHA、staging 清單、容量與排除紀錄保留於施工 audit，未公開玩家資料。此分支不更新 main 或原 checkpoint，不自動 Merge。
