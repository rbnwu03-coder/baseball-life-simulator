# 驗收結果

**PARTIAL PASS — PLAYTEST WITH LIMITATIONS**。以下只列實際執行的範圍。真人參與與外部招募均為 0，沒有宣稱遊戲已經好玩。

## 工程 Gate

| Gate | 狀態 | 實際依據與界線 |
|---|---|---|
| A Runtime Integrity | PASS，限定原 admission 範圍 | 正常開局至正式終場；105 個正式命令逐步完整 state 與原 PC Owner 相等，最終 Save bytes exact；實際 UI 另一場 110 命令再由原 Owner 正常初始化重播，所有 request／receipt 與最終 Save bytes exact |
| B Interface Integration | PASS | Chrome 158.0.8127.108，1280×720／1920×1080；主要按鈕 viewport／hit test、三狀態、Drawer／Sheet／Dialog、R／L 站位、送球、略過、回顧、自動／手動、正式終場與賽後；人物畫面明示受控原型 |
| C Core Gameplay Readiness | PARTIAL | 已能選合法速球／滑球與九方向、讀觀察、改假說、看結果與歷史；缺合法球探預設假說、完整動態策略、第二名手動投手與正式人物協商 |
| D Creator Playtest Readiness | 有限制 READY | 單一啟動入口及繁中指南、從賽前至下一場可操作；已揭露兩段／RHB／terminal 限制及等待時間。僅供創作者驗收 |

Stage 1 為 PARTIAL；Stage 2 在既有合法來源範圍 PASS。沒有用 UI 原型、Fixture 或稽核 PASS 升格完整玩法。

## 實際指令與結果

指令從本工作樹根目錄執行。

| 指令／入口 | 結果 | 證據 |
|---|---|---|
| `node alpha/verify.cjs`／`node alpha/server.cjs --check` | PASS | 原樣 Runtime 依賴 pin 與來源逐檔相符；原 Runtime digest 不變 |
| `node tests/alpha/runtime.cjs` | PASS（修正新測試的 World 邊界假設後重跑） | `package-a.json`；105 命令、兩段詳細、2：1 正式結果、全 state／Save exact、重送、讀取與私人筆記無 Match 變動、重封證據偽造拒絕 |
| `node tests/alpha/native-contracts.cjs` | PASS | `native-contracts.json`；沿原四個 terminal 回歸案例與自然 Single：四壞、三振、CF 接殺、SS 滾地、受限一壘安打；challenge／expand、typed／zone、非法要求拒絕、舊 observation 不變、cold Single bytes exact |
| `node tests/alpha/journal-safety.cjs` | PASS | `journal-safety.json`；舊 Load receipt、重封 seed／生命週期／未來筆記拒絕；失敗前後正式 state 不變，合法 Load 仍成功 |
| `node tests/alpha/presentation.cjs` | PASS | `presentation.json`；R／L 鏡射、S 未知、帶外不假定位、取消舊 reveal、skip／replay 不改資料；此處是明示 Presentation Fixture，不冒稱 Native 投球 |
| `node tests/alpha/http.cjs`（服務執行中） | PASS | `http.json`；token／origin／Host、額外 read 欄位、未知方法、舊 session、超量 body、未授權球種及私有路徑拒絕，完整 public projection 不變 |
| `node tests/alpha/ui-command-replay.cjs` | PASS | `ui-command-replay.json`／`ui-final-save.json.gz`；直接使用本輪 UI 的原命令 ID，不安裝 checkpoint、不注入結果；110 原命令／receipt 與完整 Native Save bytes exact；重現時可把保存的 gzip 路徑作參數 |
| Playwright `tests/alpha/browser-panels.js` | PASS，修正 Skip 鎖後的新場次 | `browser-panels.json`；兩尺寸、筆記、四種原型聲音與協商、按住 Enter 一球、真 type／zone、UI Save／Load exact |
| Playwright `tests/alpha/browser-manga.js` | PASS | `automatic-manga.json`；實際已提交自動事件 L2／L3、略過與回顧、Record 不變；L0 不強迫演出 |
| 實際瀏覽器完整內部遊玩 | PASS | `browser-match.json`、`second-active-restore.json`、`left-batter.json`、`pause.json`、`offline-retry.json`；原始畫面見索引 |

最後實際 UI 比賽為海嶼潮汐 **4：3** 山城隼，單一正式 gameEnd，逐局表格與 GameRecord 每一格相符。另一個正常開局的 Node 對照案例為 2：1。它們是不同原始命令序列；重播對每一場使用完全相同的 command IDs／payload，不把不同序列強行比成相同賽果。

UI 的原始正式 Save SHA：`967693cb1fb1c37c9bbd0cd0a4b7520f8ad3d68f867d1a2b4d5b488f2e3d3250`。該場 simulation cursor 132；原 Owner 無呈現重播得到相同完整 bytes。正常玩家介面不顯示 RNG 或私有心理資料。

## 存讀、時間與失敗安全

UI 實際檢查第一次詳細結束、跨 Node 程序恢復，以及第二詳細打席投一球後保存／載入。後者的 window token、完整 Observation、Record hash 與 journal 全等，載入後暫停。讀取不重投已完成事件。

跨程序載入實際觀測 46.052 秒；第二活動打席載入 24.894 秒。沒有清 OS cache、沒有宣稱 P95 或效能目標通過。接管亦曾超過工具預設 30 秒，後續讀取 live state 確認完成，沒有重送。

按住 Enter 只有一個真投球請求。在自動命令處理中按暫停，當前事件結算後沒有多跑下一步。瀏覽器離線造成請求未到 Owner 時，保留 pending；恢復連線後使用相同原始 command ID／payload 重試成功。已提交 receipt 的去重由 Node 與實際正式 Save 重播驗證。**沒有把失敗的 post-commit response-drop 測試列為 PASS。**

私人筆記屬 PLAYER_ONLY；事件引用必須是同一人物已提交的正式投球，不能連未來事件。排練資料不進正式 Journal／Save。HTTP 不提供 `.alpha` 或任意磁碟路徑；輸出使用 textContent。

## 保留的失敗與 SKIP

- 初次新增測試錯把 `worldResultCount=1` 當作本 Runtime 契約，於完整比賽末端失敗。原 Match flow 只 finalize GameRecord；修正為查唯一 gameEnd、final Record 及原 World 等值，從正常開局重跑。原結果在 `package-a-attempt-1.json`，沒有修改歷史測試或棒球預期結果。
- 初次 Skip disabled 是實際 UI 鎖錯誤，已修復；初次 CSP 空 data import 已移除；保留第一次畫面與 `development-attempts.json`。
- 一次接管的工具預設等待超時，實際命令稍後正常完成。沒有再送接管。一次漫畫測試錯假設 L0 也會播放，改為等待實際符合 importance 的已提交事件後通過；沒有改 Native 結果。
- post-commit response-drop harness 出現 route double-handling 與 concurrent-request 拒絕，未能完成該特定模擬，記 SKIP／HARNESS FAILURE。已移除 route，重新讀取 committed state，另以離線前 Owner 失敗驗證相同 payload 重試。
- 舊 0.5-D 的效能 FAIL 是歷史限制，本輪未宣稱修復。未支援的自然終結仍可能 source-blocked。
- 共享高中檔案沒有修改；以原工作區 diff 與匯入來源 SHA 保護，**SKIP 無關高中全套重跑**。沒有動共享正式核心，因此沒有以新 codebase 重新執行全部歷史高中 suite，也沒有宣稱做過。
- 多投手手動、LHB calling、正式球探／D13／D19、完整延長賽與任意終結覆蓋未驗或 BLOCKED，沒有列 PASS。

## 保護與停止點

原始來源逐檔、原主工作區 HEAD／branch／tracked diff／staged diff／status 的定向保護結果在 `evidence/final-verification.json`。只允許本輪新 branch 與 local checkpoints；沒有主分支、原候選或高中施工。沒有全工作樹大規模重掃或完整影響圖宣稱。

本輪停止於 Alpha 交付，等待創作者試玩。沒有 Stage 3、外部測試、push 或 merge。
