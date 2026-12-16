# 《在本壘板的後方》— Save Restoration Performance Closeout 0.5-D

**獨立候選與安全驗收完成；效能目標 FAIL。沒有取代 0.5-C 真人測試入口。** 完整比賽等待已由本輪基線約一百秒降至四十多秒，仍未達 15 秒；一般中途也未達 5 秒。本輪依停止條件交付最小候選、全部樣本與下一步架構依據，停止施工，不自動開始下一 Sprint。

## 入口與身分

`node integration/catcher-save-restore-v0-5d-2026-12-06/playtest.cjs --check`

`node integration/catcher-save-restore-v0-5d-2026-12-06/playtest.cjs --participant DEV --run free-01`

網址為 http://127.0.0.1:4297/；新 run 拒絕覆寫既有目錄。關閉以 Ctrl+C；既有 D run 用相同 participant/run 加 `--resume`，啟動後仍要按原 UI「載入」。這是開發候選，真人完成數仍為 0。原 0.5-C、P01、DEV／TECH 路徑均未改寫。

產品鏈為隔離 D Runtime → 原 A.1 Director 資產 → 原 B app／commentary 資產；只改 server 路徑與 Runtime pin，未改播報、美術或操作設計。正常新開局仍使用原 fixture.initialize({seed:2})，沒有結果或 UUID 替換。新 Runtime digest：`9383dbfa7acc39f4802f55d3a9a99a8cd4d9ed4782425e7f2d274dbaedc81b1b`。

新外層 Save：`professional-save-restoration-session/0.5-D`；新 flow Snapshot：`professional-save-restoration-runtime-snapshot/0.5-D`；新首段 Source：`professional-save-restoration-first-source/0.5-D`；新接管 Source：`professional-current-frame-detailed-source/0.5-D`。first-session 沿用 A 的資料 schema 名稱，但 D 新建 bytes 的 implementationDigest 是 D；這不等於宣稱原 A 身分。歷史 A bytes 與 Source 保持原版本、digest，必須經明確 importAJSON 接納。原 A digest 為 `b2bffd98c23f434fce2f329cb06f3986e96e36204dc7346d999b1541216953f2`。H／G／F 維持各自匯入契約。[版本與 pin](../catcher-save-restore-v0-5d-2026-12-06/entry-manifest.json)、[修改檔 SHA](evidence/changes.json)。沒有建立 Git commit。

## Phase A：精確定位

一般 Save 使用 C 保存的第二次接管前原 slot：SHA `8181aa33772538a1a5254b0c73c8282869dd06db60cb57f0ce739c4f09d67ebf`、11,458,500 bytes，outer ledger 18 events。完整 Save 使用 B 原 4：2、17 半局 Save：SHA `21a1efe33e9775a5bd270c0a8a5061efb494b63ed378f98e263a751cacfbfa12`、16,510,462 bytes，outer ledger 135 events。兩者 inner flow／first detailed prefix 都是 4 events；兩個 Snapshot.validateMatch 並非兩次同範圍完整比賽，不能刪掉其中一份。

原診斷 UI 路徑的 GameRecord normalization 與 Provenance normalization 都是每次 Load 各 2 次。一般 Save 內部 validateRecord／lifecycle.fold／完整 scoringView 次數為 34／20／20；完整 Save 為 312／161／161。主要浪費在單次 normalization 的逐事件 append：每個累積前綴又驗證相同來源、handoff、完整 ledger，並反覆複製 provenance、建立 actor→person 投影。較長 Save 的相同規則驗證被前綴長度重複放大。

同份 JSON 也被 format dispatch、正式 body parse 與 receipts 讀取重複解析；本輪 test.* spans 記錄次數與總 wall time，但它不是分鐘級成本。所有原／新 CPU profiles、函式 CPU self／inclusive、wall self／inclusive、次數與輸入 Source／event 範圍保留於 [profiles.json](evidence/profiles.json)。process.cpuUsage 的 user+system 是 Node 程序 CPU 歸屬（含 profiler 與 GC 成本）；self 指已包裝呼叫樹內的 exclusive 部分，仍包含未包裝的子函式。V8 samples 另列，含 startup／idle／native blocking 的採樣歸屬不能當作純 CPU stopwatch。祖先 inclusive 子樹重疊，不相加。以下診斷數字單位為秒，與無 profile 冷讀分開：

| 診斷案例 | 函式 | 次數 | CPU self | CPU inclusive | Wall self | Wall inclusive |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| before-mid-accounted | provenance.normalize | 2 | 0.109 | 4.860 | 0.110 | 4.325 |
| before-mid-accounted | snapshot.validateMatch | 2 | 0.297 | 5.235 | 0.320 | 4.720 |
| after-mid-accounted | provenance.normalize | 2 | 0.124 | 1.062 | 0.142 | 0.934 |
| after-mid-accounted | snapshot.validateMatch | 2 | 0.297 | 1.437 | 0.307 | 1.311 |
| before-nine-accounted | provenance.normalize | 2 | 0.219 | 69.437 | 0.173 | 69.284 |
| before-nine-accounted | snapshot.validateMatch | 2 | 0.502 | 70.016 | 0.437 | 69.795 |
| after-nine-accounted | provenance.normalize | 2 | 0.220 | 10.814 | 0.198 | 13.849 |
| after-nine-accounted | snapshot.validateMatch | 2 | 0.562 | 11.454 | 0.434 | 14.354 |

相同診斷 hooks 的完整案例中，validateRecord 312→49、lifecycle.fold 161→29、實際 statEvent identity 投影 10,743→1,311。一般案例為 34→6、20→6、279→108。GameRecord／Provenance normalize 都維持 2 次且分別驗證 4 與 18／135 events；完整案例的 detached canonical Scoring.apply 仍為 151 次。scoringView 與新的輕量 replayView 應一起看，不能把函式改名當成少做 scorer 驗證。[逐函式 CPU／wall 與資料範圍](evidence/cost-closeout.json)。

## Phase B：最小修復與安全邊界

1. normalize 先凍結私有 detached input，仍完整 validateRecord、完整 lifecycle.fold。之後才發出不可序列化、同步且限本次 replay 的 capability，精確綁定該 replay record、相同 immutable Source、逐一 immutable event 身分。只有這個已驗證前綴的相同 append 才省略等價 fold／來源再驗證。普通 append 不適用。
2. 同一 capability 內重用 immutable event 的 identity/stat 投影；mutable Native 統計與 receipt 仍 detached。複製只略過已凍結的 provenance，保留精確物件身分。原 pinned scorer 照常重建每個必要前綴的 canonical receipt；沒有把 final receipt 當成重播統計的替代品。
3. replay 結束仍執行完整 scorer validate、verifyRecord、全 Record 等值比較；Snapshot 保留驗證前後 hash 相等。所有結果只用於驗證，不把重算的 detached Record 安裝成正式紀錄。capability 在 finally 撤銷，外部 JSON 的 trusted／validated／certificate 都不能建立它。
4. Restore Transaction 內只重用已成功的 Runtime 完整磁碟稽核。每次新 attempt 重新完整稽核；其後同一已載入 code image 仍核對 resident seal，lazy CJS／JSON 與 VM source 仍驗 SHA。這不是 Save 信任證明，不省略任何 Save semantic admission。

外部 Save 依然不可信。checksum 只檢查完整性；Source、Runtime、事件前綴與世界／Session binding 照正式契約驗證。沒有新增跨 Load 的 Record／Provenance 快取。歷史 Source 不升級為 D Source；歷史 active segment 的投影使用正確 Source scope。Native、RNG、Runner、Scoring 公式與其權威 source 全部 SHA 未變，共 179 個 runtime/ 檔案及上述 Native consumers 已比對。

## Phase C：一致性、安全與回歸

[safety.json](evidence/safety.json)：三類 Save（一般、完整、Source Blocked）全狀態相同，D Save cold owner 往返 bytes 相同，重複 Load 不追加事件；兩個安裝前故障注入均保持原正式狀態。Native 新投球／PA／Runner settlement／新 RNG／正式 Scoring applications 計數均為 0。保留原 transcript 純驗證，不重新執行正式比賽或 compressed PA。

14 類重算 outer 與適用 inner／flow checksum 的篡改均拒絕：Record 統計、scorer provenance、event ref、重封 Source、Source Runtime、重封 handoff、事件 sequence／duplicate／RNG、狀態與 expectation、command receipt、trusted、certificate、active state。scorer 自身 receipt 使用原 FNV-8 digest；最終複核已使用正確原演算法重封，仍因 HANDOFF_RECORD_REPLAY_MISMATCH 拒絕，並保存原先誤用 SHA-256 的測試證據。每次失敗後 committed state 都相同，之後合法恢復仍成功。H／G／F 直接 restore 被拒，明確匯入後可 cold 回復且 Source 保持原身分。

[functional.json](evidence/functional.json)：新 D Source 正常第一 PA Groundout、Single；舊 A 早期 Save 合法續投；第二 PA 合法非終結投球；各自 Save／cold restore 全狀態一致。Native／Scoring／Runner 未變的正式九局模擬沿用 B 證據，完整 4：2 state 另與原 B full-game.state 全等比較。所有 UI 冷讀比較播報 ID、半局、合法控制項與 keyboard archive；完整第三組另做 UI 篡改拒絕與重複 Load，Source Blocked 冷讀 20.953 秒並驗 Enter 不送出請求。新 D 另從實際 UI 第一球開始，Groundout→自動模擬→第 1／2／9 個 compressed PA 逐次播報→正常第二次接管前→儲存→載入，完整 state 與 ID 相同；該同程序暖讀 10.459 秒，不取代指定 A Save 的獨立程序冷讀。[新 D UI 回歸](evidence/trials/after-new-ui-browser.json)。沒有新增玩法或終結結果。

## Phase D：正式 UI Load 驗收

以下單位為秒。每列新的 Node 與實際 Chrome 程序／空白 context，預設動畫；沒有清空 OS 磁碟快取。計時為真實「載入」click，到正確 DTO／播報 DOM、合法可見控制項 hit test、ready／observationReady，並完成兩個 animation frame。完整 state 在隨後無遊玩操作的 inspect 全等確認。Node 初始化另列，含 TECH slot 副本準備與正常新開局；不混入 Load。

全部正式列沒有 CPU profile 或函式 forwarding profiler；雙方都有相同 test.* 只讀 stopwatch hooks 與既有 CATCHER_PERFORMANCE spans。存檔讀取、slot／session JSON parse、正式 Owner、HTTP、播報、Chrome 的完整毫秒資料見 [timings.json](evidence/timings.json)。test session JSON parse 是同類 parse 的合計，不代表單一不重疊 stage。HTTP handler 包含 Owner 與播報，Owner 包含 session parse，readAndParse 包含 disk／slot parse／checksum；不可加總重疊子樹。播報欄為本程序最大單次 projection（含 inspect），不是累計 startup+Load；after-nine-03 此值亦可能來自其額外暖讀，因此不能當成第一個冷讀的純 project stopwatch。

### 一般中途（目標 5 秒）

| 樣本 | UI Load | Node 初始化 | 讀取／解析／checksum | Restore Owner | HTTP handler | 播報投影最大值 | Chrome JSON 後至可操作 | 判定 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| before-mid-01 | 27.468 | 16.980 | 0.083 | 26.538 | 27.437 | 0.252 | 0.029 | FAIL_TARGET |
| before-mid-02 | 26.669 | 16.274 | 0.080 | 25.751 | 26.634 | 0.250 | 0.033 | FAIL_TARGET |
| before-mid-03 | 27.614 | 16.272 | 0.080 | 26.692 | 27.579 | 0.251 | 0.032 | FAIL_TARGET |
| after-mid-01 | 20.849 | 23.423 | 0.083 | 19.929 | 20.820 | 0.240 | 0.027 | FAIL_TARGET |
| after-mid-02 | 19.994 | 22.409 | 0.081 | 19.072 | 19.962 | 0.252 | 0.030 | FAIL_TARGET |
| after-mid-03 | 20.855 | 23.207 | 0.082 | 19.912 | 20.822 | 0.256 | 0.030 | FAIL_TARGET |

### 完整比賽（目標 15 秒）

| 樣本 | UI Load | Node 初始化 | 讀取／解析／checksum | Restore Owner | HTTP handler | 播報投影最大值 | Chrome JSON 後至可操作 | 判定 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| before-nine-01 | 100.669 | 16.088 | 0.117 | 99.268 | 100.623 | 0.502 | 0.043 | FAIL_TARGET |
| before-nine-02 | 102.892 | 17.097 | 0.123 | 101.340 | 102.842 | 0.586 | 0.046 | FAIL_TARGET |
| before-nine-03 | 98.420 | 16.264 | 0.117 | 96.981 | 98.376 | 0.501 | 0.041 | FAIL_TARGET |
| after-nine-01 | 42.673 | 22.426 | 0.122 | 41.009 | 42.609 | 0.504 | 0.061 | FAIL_TARGET |
| after-nine-02 | 42.013 | 22.345 | 0.117 | 40.392 | 41.972 | 0.496 | 0.038 | FAIL_TARGET |
| after-nine-03 | 43.110 | 22.942 | 0.118 | 41.476 | 43.067 | 0.529 | 0.041 | FAIL_TARGET |

所有超標列保留並標 FAIL_TARGET，沒有刪異常值或改採 session.invoke 等部分終點。CPU profile 樣本與未開 profile 的正式列分開；初期錯誤與中止樣本保留於 [attempts.json](evidence/attempts.json) 及原 trials，不回填成成功測量。

原 C 發表的中途冷讀 14.126／15.287／15.349 秒；完整 83.327／82.245 秒未開 CPU profile，84.578 秒有 profile。這些是歷史環境數據，不能與本輪改變觀測工具／執行時段的數字混成控制組。本輪 before 表是未改的原 C→B→A 產品鏈重新測量；本輪數字較慢，沒有冒稱歷史基線本身被修改。

## 停止與最小架構方案

本輪安全改動已減少重複 provenance 工作，但 **5 秒／15 秒目標未達成，Sprint 效能驗收 FAIL**。對已成功的 corrected profile，Owner 43.101 秒，normalize 子樹 14.503 秒；僅把這個子樹理想化為零，該次其餘 Owner wall 仍約 28.598 秒。這是同次測量相減的範圍依據，沒有把巢狀 inclusive 相加，也不是未實作方案的效益預言。

若要繼續達標，下一個獨立方案需由 Snapshot／Record／Provenance Owner 定義 proof-carrying admission result：保存完整驗證的 immutable Source／Runtime image、同一 Record 與事件前綴身分、完整 folded stream、必要 prefix record digests 與 canonical projections，讓 receipt／live-handle admission 接收同一正式驗證結果；先證明所有舊拒絕條件等價，再實測。現有 remaining 詳細 Record admission、handoff prefixRecordDigest 重建與 canonical scorer 前綴投影仍有成本；不能僅假設再加快取就可通過。任何證明無法成立的重用必須停止。這輪不擴寫上述跨 Owner 契約。

## Preservation 與容量

原 integration 32018 檔逐檔 SHA 相同；HEAD、index、使用者 tracked／staged diff、既有 status、refs 與 32 個 worktree metadata 比較見 [preservation-after.json](evidence/preservation-after.json)。既有 Git binary diff、[歷史 refs 差異](evidence/refs-history.json) 獨立保存，不還原、不改寫或歸因。沒有執行 add／commit／push／merge／checkout／stash／reset，沒有寫 refs。所有原 Save、P01 blocked、歷史候選與 DEV／TECH 證據保留。

本候選目錄容量盤點 555 檔／604760271 bytes（生成本段 README 與最終 delivery ledger 前的盤點；精確後續清單見 delivery.json）。所有 trial、失敗證據、slot 與 CPU profile 保留；沒有刪除異常樣本。服務在交付前關閉。容量分組見 [capacity.json](evidence/capacity.json)。原 B Presentation／A.1 資產 SHA 未變，來源 pin、修改 SHA 與完整交付檔 SHA 另列。到此停止。
