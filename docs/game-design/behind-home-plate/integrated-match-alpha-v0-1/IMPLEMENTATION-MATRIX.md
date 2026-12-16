# Alpha v0.1 Implementation Matrix

2026-12-16。Phase 0 建立並於交付更新。下表分類表示本輪處理方式，實際完成狀態及證據見末表。LIVE 指正式比賽 owner 接線，初始人物／能力仍為已 admission 的 TEST_ONLY_FIXTURE，並不等於正式聯盟資料。

| 功能／設計 | 分類 | Existing owner／程式 | 本輪處理／驗證 | 依賴與限制 |
|---|---|---|---|---|
| 完整比賽、球數、五種 detailed 終結、跑者、正式終場；Master Stage 2 | REUSE | 0.5-A bip-host、bip-runtime、bip-flow-runtime／原 Native／Scoring | 原樣匯入依賴閉包；正常開局到終場、Record、重放、禁止重送 | 兩段 detailed；RHB／局面限制；未支援 terminal fail closed |
| 賽前／賽後／下一場；§4、23、26 | IMPLEMENT | 新 alpha/session.cjs 的生命週期；正式結果唯讀投影 | 單入口及新 session；不回寫 Native | 測試用對戰，不建立正式聯盟 |
| 自動／觀戰／接管／暫停／速度；D14 | INTEGRATE | 原 continueMatch／beginDetailedSegment／returnDetailedSegment | 共用控制器；一次一命令，合法窗口停下；不同速度同命令重放 | 不發明正式接管費用；兩段是既有 Runtime 上限 |
| 四頁 UI／捕手視角／分鏡；PDF 1–4 | IMPLEMENT | 現有 Perspective Grid 語義、Director 0.5-A.1 | 同場景＋護腕 Drawer＋休息區 Sheet＋協商 Dialog；720p／1080p | 占位美術，僅呈現已成立事實 |
| 球種、位置、request lifecycle；§13–15 | INTEGRATE | 原 repertoire、targets、Tactical／Sequencing／Realization | 僅合法選項；要求／接納／實投／結果分列；challenge／expand 回歸 | 九方向非精準落點；帶外八區 DEFERRED |
| 公開投球、對戰歷史；D08、§16 | REUSE | bip-observation、Iteration 01 matchup、0.5-B commentary | 唯讀 evidence 投影及人物 ID 隔離測試 | 不讀隱藏 recognition／RNG 或未提交候選 |
| 護腕、個人假說／證據連結；D12 | IMPLEMENT | alpha private journal，原公開 observation | 私人筆記獨立保存；來源／時間／可見性；支持／抵觸由玩家標註 | 沒有合法球探來源時維持未知；不自動判猜對 |
| 球探預設假說、動態打者策略；D19 | BLOCKED | OPA balancedAttack 初始化及原 consumer | 保留原策略與能力差異；列最小待決規格 | 不創造猜對率、buff、假策略 |
| 休息區四類訊息與回應；PDF 3 | PROTOTYPE | 獨立 alpha rehearsal journal | 明示受控情境，獨立入口，不修改正式 Match／GameRecord | 缺正式人物／命令來源，無信任公式 |
| 投捕搖頭／順從／說服；D13、PDF 4 | PROTOTYPE | 獨立 rehearsal state machine | 確定情境分支、最初／最後要求／主導權紀錄，返回原窗口 | 無隨機機率、無正式心理值、無結果加成 |
| 投手實際差異／左右打；§22 | COMPLETE | 原 capability、repertoire、OPA | 公開 capability 及來源對照；目前合法投手接線、其餘受控驗證 | 投手更換無已 admission 公開命令，BLOCKED；不換標籤冒充 |
| Save／Load／reset；§28 | INTEGRATE | 原 0.5-A fixed slot，Alpha envelope＋私人 journal | 同一正式 save bytes＋綁定私人資料，原 Owner admission 後安裝 | 冷讀較慢；0.5-D 性能 FAIL 不假稱解決 |
| Stage 3、完整聯盟、贊助、媒體、生涯 | DEFERRED | 不施工 | 保留 D16／Stage 3 Gate | 本輪到 Alpha 交付停止 |

Baseline 與全部原樣匯入檔 SHA：`evidence/baseline.json`。原主工作區五個 tracked 修改與既有候選不改。

## 最終完成狀態

| 項目 | 完成狀態 | 證據／實際位置 |
|---|---|---|
| A 正常開局到正式終場與 once-only | 已沿用＋已整合；有限範圍 PASS | `alpha/session.cjs`；`evidence/package-a.json`：105 命令全狀態／Save exact；`ui-command-replay.json`：實際 UI 的 110 命令／receipt／最終 bytes exact |
| 共用 UI、三種狀態、場景熱點、兩解析度 | 已完成 | `alpha/public/index.html`、`app.mjs`、`app.css`；`browser-panels.json`／`browser-match.json` |
| 透視、左右站位與方向語義 | 已完成觀戰與 RHB calling；LHB calling BLOCKED | `scene.mjs`；`left-batter.json`、`presentation.json`，最後版代表圖為 `05-left-batter-final-*` |
| Match Director／Importance／速度／略過／回顧 | 已沿用＋已完成 Alpha 配置 | 原 Director bytes 未變；新 `AlphaDirector.summary`；`automatic-manga.json`／`presentation.json`／`ui-command-replay.json` |
| 真球種／九方向 consumer／四階因果 | 已整合 | 原 repertoire／targets／authority；`native-contracts.json`、`browser-panels.json`；只有江越具手動來源 |
| 本場 person ID 歷史／公開觀察 | 已沿用＋已整合 | 原 `matchup.cjs`／`bip-observation.cjs`／commentary；第二次實際接管與先前 PA：`second-active-restore.json` |
| 私人假說、來源引用、支持／抵觸 | 已完成；不自動判對錯 | `alpha/session.cjs` journal；`journal-safety.json`／`browser-panels.json` |
| 球探預設假說／動態策略 | BLOCKED | 沒有注入虛構報告；D08／D19 見待決文件 |
| 四類休息區訊息與投捕協商 | 已完成 PROTOTYPE；正式 owner BLOCKED | `app.mjs` rehearsal，獨立 localStorage；瀏覽器證明正式 Record 與私人 journal 均不變 |
| Save／Load／舊 callback／失敗安全 | 已完成接線；效能仍有限制 | 原 slot bytes＋Alpha envelope；`journal-safety.json`、`second-active-restore.json`、`offline-retry.json`；跨程序 UI 冷讀 46.052 秒 |
| 下一場 reset／獨立創作者 profile | 已完成 | `newMatch`；`.alpha/creator` 與技術資料隔離；最終啟動 smoke 證據 |
| 投手更換／額外手動投手／帶外八區 | BLOCKED／DEFERRED | 目前沒有可接通的正式來源與公開流程，不以新標籤偽裝功能 |
| Stage 3 與完整聯盟 | DEFERRED | 無施工，D16／Stage 3 Gate 保留 |

工程 Gate：A 有限範圍 PASS；B PASS（人物畫面明示 PROTOTYPE）；C PARTIAL；D 可接受有限創作者試玩。Stage 1 PARTIAL，Stage 2 在既有合法來源範圍 PASS，整體為 PARTIAL PASS。
