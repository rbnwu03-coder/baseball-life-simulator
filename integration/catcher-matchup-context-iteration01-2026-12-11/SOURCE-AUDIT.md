# Iteration 01 — 正式資料來源稽核

基線：`../catcher-playtest-ready-v0-5c-2026-12-05/` 原入口所核對的 360 檔產品鏈。0.5-D 不參與本候選。知識圖譜工具在本工作階段未提供，無法執行 list_projects／check_index_coverage；以下使用固定基線來源逐檔讀取與定向搜尋，範圍限於此產品鏈，不宣稱全 repository 已完整索引。

| 資料 | 分類 | 正式來源、使用與界限 |
| --- | --- | --- |
| Pitcher throws L／R | **正式存在但 UI 未呈現** | `baseSource.actorCapabilities[actorId].raw.handedness.throws`。capability-schema 驗證 R／L，capability revision 與 actor binding 連結；provenance.rosters 帶入原 Native roster。0.5-B 畫面固定顯示未知，並非本場正式資料缺失。 |
| Batter bats L／R／S | **正式存在且已使用** | 同一 capability 的 `raw.handedness.bats`，亦投影至 `plateApproach.bats`。原 UI 只以當前 RHB Target contract 驗證後顯示右打。新 UI 顯示當前正式 capability，S 僅標「左右開弓」，不推算實際站位。 |
| 球員身分／actor bindings | **正式存在且已使用** | `world.persons.personId`、`baseSource.actorBindings`、`actorCapabilities` 的 actor／person／capabilityRevisionId／registrationRevision。原 publicState 選定本窗口 actors，投影再核對綁定；姓名只作顯示。 |
| Native 投打是否使用左右手 | **正式存在且已使用（bats，範圍有限）** | 詳細 PA context 帶入 bats；原 OffensivePlateApproach 使用 bats 解讀內外角，BattedBallPhysical 使用 bats 影響方向。此產品 Target／第二詳細接管目前明確要求 RHB。throws 有 roster 傳遞，稽核的 detailed producer／pitch-sequencing／compressed outcome 沒有投打左右手對戰加成公式；這項加成屬 **尚未實作**，不能把顯示左右手解讀為已模擬 platoon advantage。 |
| 當前打者本場先前打席 | **正式存在但 UI 未呈現（缺少按當前 person 篩選的入口）** | 權威是 `continuedMatch.simulationLog`，首段尚未 handoff 時為 `detailedMatch.detailedEvents`；對照同場 `GameRecord.professionalEvents.eventId`。新投影按 batter actor → person ID 篩選，排除當前詳細 paId，保留局數與結果。原播報有全場結果，但不會自動篩選此打者。 |
| Compressed PA 正式結果 | **正式存在且已使用** | `plateAppearance` 且 `professional.commandType=advanceCompressedPlateAppearance`。原播報已顯示；本候選只取正式結果，沒有逐球、球路、球數、打者反應或守備細節欄位。 |
| Detailed PA 正式逐球歷史 | **正式存在且已使用** | 已提交的 `pitchCountResolved`，有 paId／participants.batter／nativePitchEvent／countAfter，原 Observation 與回顧已使用。新入口以當前 person + paId 雙重篩選，只顯示球序、實投球種、判定與正式投後球數；不讀 production 候選或 blockedAttempt。 |
| 本場打擊成績 | **正式存在且已使用** | 當前 `GameRecord.playerLines[personId].batting`，顯示 PA／AB／H／BB／SO。直接讀正式數值，不由 UI 重算。修正原 publicState 在 automatic 流程仍取上一詳細打者統計的呈現缺口，未修改原 DTO 或 GameRecord。 |

來源路徑均相對 `../catcher-fast-match-v0-5a-2026-12-04/candidate/`：

- `fixture/bip-setup.cjs`：原入口用 TEST_ONLY world definition／capabilities，經原 World admission、revise-capability 與 prepare；不是 UI 直接讀 fixture JSON。
- `runtime/baseline/baseline/upstream/baseline/foundation/capability-schema.js:15–20,84–98`：欄位驗證與正式投影。
- `runtime/baseline/baseline/upstream/baseline/runtime/provenance.js:15–27,57–61`：綁定驗證、approved source、roster 傳遞。
- `runtime/contract.cjs:31–33`、`bip-runtime/segment-source.cjs:12,30,42`：詳細 bats 與 RHB admission。
- `runtime/baseline/baseline/upstream/baseline/engine/offensive-plate-approach.js:123–146,189,467`、`engine/batted-ball-physical.js:90–91`：bats 消費。
- `runtime/baseline/baseline/upstream/baseline/engine/ai-plate-appearance-outcome.js`：壓縮 PA 結果公式的實際輸入，不含左右手加成。
- `bip-host.cjs:19–30`、`bip-runtime/segment-host.cjs:64–65`：public actors、統計、current inspection 與 mixed ledger。
- `../catcher-commentary-v0-5b-2026-12-05/candidate/commentary.cjs`：既有正式事件與 GameRecord 對照投影。

所有正式 capability 初始來源仍標 `TEST_ONLY_FIXTURE`，不是 production 球員生成已交付的聲明；本場資料經原 Owner admission 後確實存在且被消費，所以不歸類為「僅 fixture 存在」。新 DTO 保留該 sourceType，沒有擴大資格。來源未知／缺少 binding、capability 或 handedness 時回傳 null，畫面顯示未知，不補成右投右打。

本輪沒有需要修改 Native 或球員生成才能完成的 UI 欄位。若另需支援 LHB／S 的詳細 Target、切換實際打擊側或投打左右手加成，應獨立立案，先定義正式來源與 admission，再驗收 Native／RNG／Save；本輪不執行該方案。
