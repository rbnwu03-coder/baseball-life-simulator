# IMPLEMENTATION STATUS —《在本壘板的後方》v0.5

## 2026-12-19 後三局與跨場職涯

2026-12-20　v1.1 補強保留 v1.0，新增投手能力配對、比賽中換投、替補捕手 fixture、第七場續接與 v3 存檔隔離；繼承跑者責任仍 BLOCKED。

2026-12-21　v1.1.1 定向修正已固定四隊互斥 identity、賽前先發鎖定、空壘換投與替補捕手會談；交付見 [team-career-integration-v1-1-1](team-career-integration-v1-1-1/README.md)。帶跑者換投仍明確 BLOCKED。

2026-12-21　Terminal Settlement Repair：run event 已接入當時 active pitcher；seed 73 1–5唯一終場、江越 R/ER 5/5、山城先發 R/ER 1/1，G07 Chrome 已完成第二場終場及第三場賽前。交付見 [team-career-integration-closeout](team-career-integration-closeout/README.md)。

2026-12-20　第三階段集中施工已接通四隊 fixture、逐投手 repertoire、客隊流程及六場三系列賽程。以 [team-career-integration-v1-0](team-career-integration-v1-0/README.md) 及驗收文件為第三階段 living-status。

2026-12-20　[第二階段試玩與集中驗收](match-career-expansion-v1-0/README.md)

**入口**　執行本工作樹的 `Start-Alpha.cmd`，開啟 `http://127.0.0.1:4302/`。亦可執行 `node alpha/server.cjs --port 4302`。新版可用固定路徑 `/series`，`/classic` 保留 v0.2.1 的兩段試玩及原存檔。新職涯自動保存在 `.alpha/creator-v021/series-career-v1.json`，「建立存檔點」另外保存可返回的位置。

| 系統 | 已實作、可從入口核對 | 尚未接通／待決 |
|---|---|---|
| 世界與賽前 | 兩支測試隊。海嶼潮汐由捕手林衡搭配固定先發江越。山城隼從二十個穩定人物 ID 無放回抽九人，以抽取順序打擊。每場重排，左右打站位隨打者。二十人的測試能力取自既有 capabilities.json，有共用模板。對手守位暫按當場能力分配，抽中的最佳投手先發 | 正式球季名單、守位資格、換投、四／六隊排程尚未進入試玩 |
| 前六局與局面 | 雙方各打六個半局。AIPlateAppearanceOutcome 用 contact、power、discipline、投手效果與控球、是否落後、壘包及出局數產生打席。打序、逐局得分、每人 PA／AB／安打同時帶入第七局。只顯示前六局實際產生的打席 | 前六局球數與每球軌跡無來源。壓縮進攻與詳細守備採不同粒度，數值尚未按聯盟校準 |
| 配球與投打 | 逐球或自動共用 series-native。戰術意圖、球數與最近六球的序列回饋進 Tactical；合法球種與九方向經控制實現後進 OPA。投手控球改穩定度、球威和球種改模型球速。實投區帶、辨識難度、觀察力、球感、棒球智商、打擊與力量影響認球、揮棒、接觸及 BattedBallPhysical。區帶外為執行結果；切換模式沿用同一打席球數 | 開放速球／滑球；接受暗號為暫行政策。動態隱藏打擊計畫、投手搖頭、正式職涯接管成本、投捕疲勞與量測級球路未接通 |
| 守備與記分 | 依擊球方向對應場上守備者。中程飛球使用原 FlyBallCatch 的守備窗口與接捕結果；落地後再比回傳與跑者到壘。地面球可傳一壘或依封殺及轉傳時序完成雙殺。其餘擊球使用物理分類與守備能力。Native 原有推進、第三出局、再見截分、MatchGameRecord 與 OfficialScoring 結算。賽後讀逐局分數、打者及投手成績 | 部分空中球只提供壓縮出局分類。未涵蓋完整失誤、犧牲觸擊／犧牲飛球、漏接第三好球、盜壘、再觸壘攻防。沒有實際接傳來源的出局不推算個人美技或助殺；自責分若缺來源保留記分器的待定狀態 |
| 操作與演出 | 我方進攻自動；守備可逐球、打席中改自動、接回下一球，或直接完成該打席。捕手視角格位依左右打翻轉，出手後才顯示球。依已提交事件驅動投手跨步、打者放過／揮棒、擊球離開或球進手套。可減少動畫、略過及重看。結果保留要求與實投、判決、球數及守備事件 | 畫面、球速及時間皆為模型示意，無逐幀實測軌跡。最終美術與真人手感尚待創作者試玩 |
| 情報、人物與場外選擇 | 正式打席、可觀測揮棒、私人筆記有不同來源。賽後選「和杜教練看影片」，下場能按人物檢索前場逐球反應；選「和江越核對暗號」，下場取得分球種的接納／實投區帶符合次數。兩者都綁定前場 eventId，保存教練檢討或投捕會談次數，供下一場對照 | 正式球探預設假說、證據外洩、多角色知情／誤信、媒體採訪、秘密、人情協商尚未進入此循環。現有私人文字筆記沿用，輸入形式仍待決 |
| 職涯與聯盟 | 九下再見、九上結束主隊領先、九下客勝，以及九局和局均可封存本場。終場正式紀錄、球員成績、人物狀態與行動來源保存在職涯快照，保留可重播命令。可讀檔或重新啟動後進入下一場 | 九局和局及試玩可自由切換為本輪暫行規則。六角色／三場關鍵系列賽、聯盟競爭、資產、分群聲望、贊助與多年職涯仍屬長期設計 |

### 驗收

- 在 Chrome 159 以滑鼠操作七上、七下、八上、八下、九上及九下，手動投球、回看、切換自動、存讀、賽後看影片並重開頁面進入第二場。瀏覽器的種子 11 起始比分為山城隼 2：海嶼潮汐 1。[瀏覽器紀錄](innings-7-9/browser.json) · [投球畫面](innings-7-9/pitch.png) · [終場](innings-7-9/postgame.png) · [下一場](innings-7-9/next-game.png)
- 512 個可重現種子逐打席核對棒次、第三出局、壘包、比分、投手身分、PA 與正式統計，涵蓋 20 位對手。開場樣本包括客：主 2：1、2：8、6：6。終場共 306 場免打九下、148 場客勝、27 場再見、31 場和局。合計 6,448 顆手配、13,604 顆自配。另以相同 120 組投打比較能力、球種、位置、意圖與守備。實測詳細打席僅 50 次四壞及 1 次全壘打，尚待平衡。[模擬分布及存讀核對](innings-7-9/simulation.json)
- 重跑核心驗收用 `node tests/alpha/series-loop.cjs`。瀏覽器驗收用 `node tests/alpha/series-browser.cjs <截圖目錄>`，需可載入 Playwright 及本機 Chrome。兩個驗收都另開暫存職涯。一般玩家啟動只需 Node。冷啟動讀回快照，另以命令重播逐項核對相同公開局面、封存記分及人物狀態；讀取賽後存檔點也能分別驗證兩種選擇。

以下保留 11 月 27 日的查核基準。

> **資料性質**：本表依創作者提供的 Codex 執行回報彙整，**此文件產製時未直接查驗使用者 Windows E:\\ Repository**；凡未列出正式 consumer 的設計，不得假設已實作。狀態有效日 2026-11-27。

| ID | 元件／成果 | 分類 | 已知事實／缺口 |
|---|---|---|---|
| S4.7 | Professional Runtime | 已驗證既有 checkpoint | 原職業自動 9 局、正式結果 once-only；保留高中隔離 |
| 5.0A.1-S | 職業心理來源 | TEST ONLY | 不代表 general production data ready |
| 5.0A.1-P | Genuine detailed pitch | 已驗證有限子集 | 非終結型合法 Native PA |
| 5.0A.2 | `challenge/expand` human consumer | 已驗證有限子集 | 經 Tactical／Sequencing／Realization／OPA，需保留回歸 |
| 5.0A.3 | 第一個合法 terminal PA | 已驗證極有限 | 空壘首打席、6 球自然四壞，BF1/BB1/AB0／一壘跑者；其他 terminal BLOCKED |
| 5.0B | PC Single-PA | 技術測試通過 | Windows Chrome 4176 loopback，六球操控、slot save，不是完整遊戲 |
| 5.0B.1 | PC Interaction/Manga review | 技術 PASS／主觀待驗 | 結果保留、接受戰術／實際執行區分；真人手感未結案 |
| Pitch Calling Audit v0.1 | 球種／位置來源與 consumer | AUDIT COMPLETE | 無逐投手合法 repertoire、無完整 requested/accepted pitch type、無精確 17 區 registry |
| 5.0C-R | Batter Read Source & Consumer Audit (v0.1.1) | **六 Gate 稽核完成** | 43 列、116 anchors；初始 OPA `balancedAttack`；沒有動態投前策略 consumer；護腕／休息區正式情報缺接線 |
| 5.0C-O | Observation & Evidence Foundation | **未施工** | 建議下一輪定向實作，需獨立指令 |
| 5.0C.0-R | Pitch Repertoire Foundation | **尚未施工** | 舊指令需與新 Batter Read 規劃對齊 |
| Future | Pitch Type Request + Target Zone | **尚未施工** | UI 不得假裝合法球種及精準落點已接通 |
| Future | Dynamic Hidden Batter Approach | **尚未施工** | 不能宣稱猜測可自動判對／錯 |
| Future | 多打席、三振、擊球、守備 | **未完成** | 不得宣稱完整詳細職業比賽已可玩 |
| Future | 全部職業生涯、金錢、名聲、人格、贊助、社群、公關 | **未確認正式整合／未完成** | 設計已確認部分，不等於本作 Runtime 已建成 |
| Perspective Grid Stage Patch | 純視覺 patch | **指令待執行** | 與 Native 及正式觀察來源無關 |

## 來源與保護 pins（由先前回報提供，Codex 應定向重核）

- S4.7 checkpoint HEAD: `39d90f6c02362dc60d5c76430790a00cbceab043`。
- S4.7 runtime SHA: `2348f1016d5a8ce293b59d34122fdc54e4fc6351f03b8801698738d5d2c5e625`。
- S5.0A.3 detailed runtime digest: `ab2ce2cc43d77ccf2f979b9ae0d24249c005883c27605b236b501c041efa33a2`。
- 5.0C-R 交付（據回報）：`integration/professional-batter-read-s5-0c-r-2026-11-27/README.md`，含 `MINIMUM-GAPS-AND-NEXT-SPRINT.md`、43 列矩陣、116 anchors、六 Gate evidence。
- 原 5.0B.1 候選：`integration/pc-catcher-review-s5-0b-1-2026-11-26/`。
- Codex 回報保護 32 個工作樹與 174,704 個既有檔案；**這是歷次回報中的當時保護驗證，不是本文件重新執行的證據**。

## 結案與下一步

- **5.0C-R 可以在「稽核完成」的範圍結案，不代表 Batter Read Feature 完成。**
- 下一個**候選**技術 Sprint：5.0C-O Observation & Evidence Foundation。目標小而可驗，先定義公開觀察（source／as-of／visibility）與無 RNG 查詢、cold resume；不在該 Sprint 建全聯盟贊助及公關。
- 接續：逐投手球種 → 真正 request/accepted/executed → 位置 → 打者判讀回饋 → 多打席；必要時依 5.0C-R 最小缺口文件修正。
- **文件整理不是本輪正式功能施工授權**。
