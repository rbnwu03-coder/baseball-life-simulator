# 《在本壘板的後方》— Playtest Iteration 01

完成 **0.5-C 隔離候選的 Matchup Context 與打者歷史**。投手慣用手來自已 admission 的正式 capability；本場歷史以穩定 person ID 連結 Ledger／GameRecord。沒有改 Native、RNG、Runner／Scoring、Terminal Admission、Handoff、Save 契約或自動播報排程。

啟動方式（repository root）：

```powershell
node integration/catcher-matchup-context-iteration01-2026-12-11/playtest.cjs --check
node integration/catcher-matchup-context-iteration01-2026-12-11/playtest.cjs --participant DEV --run free-01
```

Ready 後開 Chrome：**http://127.0.0.1:4297/**。run 已存在會拒絕覆用；改用尚未用過的編號。讀回本候選既有 slot 時加 `--resume`，再按原 UI「載入」。舊 0.5-C 入口、P01／DEV／TECH 資料、0.5-D 候選均保留。正式真人完成數未變。

產品鏈：`新 launcher → 新唯讀 Presentation Adapter → 原 0.5-B → 原 0.5-A.1 Director → 原 0.5-A server／Runtime`。使用原 `fixture.initialize({seed:2})` 正常新開局；沒有 checkpoint 注入、結果替換或 UUID 覆寫。launcher 同時核對原 360 個 pins 與本候選 manifest。

資料來源與缺口分類見 [SOURCE-AUDIT.md](SOURCE-AUDIT.md)。左右手原本已有正式資料；初始能力來源仍為原 TEST_ONLY_FIXTURE，未擴大為 production 資料資格。S 顯示「左右開弓」，不推算實際站位。原 RHB 接管限制及未支援終結仍由原 Owner 決定。

最小施工為新增 `candidate/matchup.cjs` 唯讀 DTO、`public/matchup.mjs`／CSS 和 server overlay；原 app 副本只有 import／建立元件與 render 接點修改。沒有第二套 GameRecord、前端歷史快取或 UI Save 欄位。新面板包含投打姓名／側別、正式 PA／AB／H／BB／SO、先前正式打席的局數與結果，以及當前 person + paId 的已提交逐球紀錄。Compressed PA 明示「僅有結果」，沒有補造細節。

| 決策資訊驗收 | 結果與證據 |
| --- | --- |
| 首次接管正確資訊 | 正常新開局：江越／右投；TEST away P／右打；本場 0 PA。正式來源不是姓名推斷。 |
| 第二次接管能找到先前打席 | 二局上第一個可再接管窗口是尚未上場的第 5 棒，正確顯示無歷史。沿原自動流程推進至三局上，才執行第二次接管；同一 person 的一局上正式出局仍可直接展開。 |
| 不同打者隔離 | 原已完成正式九局紀錄的 22 名 binding，逐一對照 person 的 PA event IDs 與正式統計；同名與 foreign capability 負測試通過。 |
| 再上場歷史累積 | 實際三局上再上場保留一局上結果；另以既有正式九局事件前綴驗證同一打者多次累積，沒有未來事件。前綴是 detached 投影測試，未冒稱新增真人接管。 |
| 存讀一致 | 實際 UI Save／Load 後完整 state、GameRecord 與整個 Matchup DTO 全等；新 Node／新 Chrome profile 經公開 `--resume` + 原 UI Load，DTO 再次全等。 |
| 缺值保持未知 | 刪除 detached handedness、外來 capability／person 等負測試通過；瀏覽器 detached DOM 確認未知與 L／R／S 顯示，不影響正式狀態。 |
| 1280×720／1920×1080 | 實際 Chrome/158.0.8127.108、預設動畫；兩種尺寸展開紀錄後，送球按鈕仍在 viewport 且通過 hit test，無水平溢出。已視覺檢視截圖。 |
| 鍵盤／焦點／送球／自動推進 | summary Enter 可開闔；舞台與紀錄 Enter 不送球；送球按鈕持續按 Enter 只提交一次。首段合法結束、自動逐 PA 推進、合法第二接管與兩球正式累積均通過。未改原排程。 |

Chrome 詳細證據：[chrome-final.json](evidence/chrome-final.json)、[cold-restore.json](evidence/cold-restore.json)。歷史來源與 22 人隔離證據：[projection.json](evidence/projection.json)。

| Chrome 截圖 | 1280×720 | 1920×1080 |
| --- | --- | --- |
| 原 0.5-C 產品畫面 | [原畫面](evidence/before-first-1280.png) | [原畫面](evidence/before-first-1920.png) |
| 新資訊區（首次） | [新畫面](evidence/after-first-1280.png) | [新畫面](evidence/after-first-1920.png) |
| 第二次接管前（三局上） | [接管前](evidence/before-second-takeover-1280.png) | [接管前](evidence/before-second-takeover-1920.png) |
| 第二次接管後 | [接管後](evidence/after-second-takeover-1280.png) | [接管後](evidence/after-second-takeover-1920.png) |
| 歷史 + 當前兩球 | [兩球](evidence/accumulated-pitches-1280.png) | [兩球](evidence/accumulated-pitches-1920.png) |
| 讀檔後 | [讀檔](evidence/restored-context-1280.png) | [讀檔](evidence/restored-context-1920.png) |

正式結果保護：[formal-exact.json](evidence/formal-exact.json) 將 30 個實際 Chrome 變更操作的**原始正式輸入**交給未加本輪 adapter 的原 PC Owner，雙方均正常 seed-2 初始化。每一步 receipts／完整 state 全等，最終 Native events、Ledger、GameRecord、Scoring、RNG、比分、跑者與 Save bytes 全等。最終 Save SHA 為 `d9ee3df3c2d26a50f377a86e6d2ca1e5be160e1b535cd6b25129ba77b9511f08`；RNG `{seed:2,cursor:50}`。此證據範圍是本輪實際 30 操作，不宣稱重跑全部歷史比賽案例。

[safety.json](evidence/safety.json) 驗證 token／origin、未知方法、額外讀取參數、跨站新資產與 query 拒絕，並核對實際服務 app／新資產／原 Director／commentary SHA。讀取投影與被拒絕請求前後正式 state 不變；文字只以 textContent 呈現。負測試採 detached 資料，不寫正式球員資料。

[blocked-source.json](evidence/blocked-source.json) 另將原 0.5-C 真實 Source Blocked Save 唯讀恢復到原 Owner：未提交的 Single 候選沒有進入逐球紀錄；恢復未呼叫 Native 投球、Runner／Defense、RNG 或 Scoring。原 slot 與 inspection SHA 保持不變。

| Pin | SHA-256 |
| --- | --- |
| Runtime（不變） | `b2bffd98c23f434fce2f329cb06f3986e96e36204dc7346d999b1541216953f2` |
| 原 0.5-B Presentation（不變） | `f8351c2970fb2a91b0bf006fe9aaa91e28a0001ddc06f5968a54962592495ad7` |
| 本候選 Presentation／launcher manifest | `ad7e34e2e7f4fcd0aeb194c6c8395776d47ed0d83175f5c66b2f71bb3501682a` |
| 原 Director（不變） | `5103d9333f5b5bb5ccd65fcc9fe39b0818d37013187f9956a8a89e39db905841` |

Save 格式仍為 `professional-fast-match-session/0.5-A`，slot 仍為 `pc-catcher-fixed-json-slot/0.1`。manifest digest 定義為排序後 `{file,sha256}` 陣列的 JSON SHA-256，涵蓋本候選 server／projection／app／新元件與 launcher；繼承鏈另由原 pins 核對。

保護驗收見 [preservation-after.json](evidence/preservation-after.json)：施工前 32,576 個原 integration 檔案（含試玩紀錄、Save、Runtime pins、0.5-D），以及 Git HEAD／index／使用者 tracked 與 staged diff／原 status／worktree metadata 均相同。另觀測到 3 處 `refs/codex/turn-diffs/` 管理 ref 差異，已明列，不回復、不歸因；未執行 Git 寫入指令。

[delivery.json](evidence/delivery.json) 彙整交付檔案 SHA；[services-closed.json](evidence/services-closed.json) 確認本輪兩個產品服務與技術控制 port 已關閉，保留全部 run、slot 與證據。

本輪的測試修正保留於 [development-corrections.json](evidence/development-corrections.json)，第一次失敗 run 與 slot 保留，未納入正式驗收。既有完整比賽恢復效能限制仍屬 0.5-C 已知範圍，本輪未優化或宣稱達到 0.5-D 目標，也未新增第三次詳細接管。所有測試入口均新增在本候選，既有入口與測試未修改；未執行 Git commit／push／merge／reset／stash。交付到此停止，不進入下一 Sprint。
