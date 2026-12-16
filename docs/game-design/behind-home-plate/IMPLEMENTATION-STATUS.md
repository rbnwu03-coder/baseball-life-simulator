# IMPLEMENTATION STATUS —《在本壘板的後方》v0.5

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
