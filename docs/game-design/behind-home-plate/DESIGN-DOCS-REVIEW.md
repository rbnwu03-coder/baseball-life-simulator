# Game Design Master v0.5／D16 Lock — 文檔導入 Review

2026-11-27（Asia/Taipei）。**DOCUMENTATION ONLY。** 本輪只導入與核對設計參考，未施工任何功能。四份來源原文保持相同 bytes，設計決策未被擅自修改。

## Repo、目的地與原始狀態

- Repository：`E:/meng/baseball_life_sim_semirefactor`。
- Current branch：`checkpoint/narrative-feedback-2026-10-28`。
- Current HEAD：`33abdcb151d0a6becef640aab778a87ce3cbec68`。這是目前混合工作區的 HEAD，不冒稱為職業 S4.7 checkpoint。
- 職業 S4.7 在既有 `.worktrees/professional-runtime-integration-s4-7/`，HEAD 為 `39d90f6c02362dc60d5c76430790a00cbceab043`；本次不切換 branch 或修改該工作樹。
- 原始 tracked 修改共五檔：`docs/design-optimization/README.md` 與 `tests/baseball-match-foundation-2-2-test.js`、`tests/goal-balance-test.js`、`tests/high-school-integration-1-2-2-2-test.js`、`tests/high-school-integration-1-2-test.js`。這些修改原已存在，不屬本輪。原有 untracked 工作樹、integration、研究成果、設計優化證據及輸入包均保留。
- 完整原始 `git status --short`、tracked／staged diff、32 個工作樹狀態、refs／indexes 指紋與定向保護清單保存在 [protection-before.json](import-evidence/protection-before.json)。

本 Repo 已承載《在本壘板的後方》的實際候選與稽核成果，也保留《棒球人生》高中主篇。`docs/00_Project/README.md` 的原導覽明示《棒球人生》，因此不改舊導覽或憲章。本次目的地為新建 `docs/game-design/behind-home-plate/`；初始 `docs/` 無四份同名文件，沒有同名覆寫衝突。

## 已確認決策

| 項目 | 原文位置 | 本次確認／保留 |
| --- | --- | --- |
| D16 | [Master](GAME-DESIGN-MASTER.md) 21–24 行；[Decisions](DESIGN-DECISIONS.md) 24、42 行 | 初期四隊、後期開發版本六隊；遊戲內擴編與正式 Roster／賽程／分配未定，不能自行施工。 |
| 贊助規模 | Master 28–38 行；Decisions 12、49 行 | 每品類三品牌、1／2／4 席，共七席，全聯盟競爭；品類數未定。四類共二十八席只是條件算式，既有席次不隨四隊→六隊自動成長。 |
| Stage 3 Gate | Master 112、118–120 行；[Dependencies](SYSTEM-DEPENDENCIES.md) 57 行；Decisions 9、25 行 | 六重要人物＋三場關鍵系列賽；場外→下一場閉環若不好玩，不進 Stage 4。 |
| Native 唯一權威 | Master 6、59 行；Dependencies 3、79–83 行 | Native／正式 scoring owner 唯一決定比賽正式結果，設計與場外系統不得覆寫。 |

沒有發現上述核心已確認決策彼此矛盾。下列項目是來源文檔的現況／狀態差異，不改 D16、贊助決策、Stage Gate 或 Native 權威。

## R01 — 網格 patch 的「待執行」已過時

來源 [Master](GAME-DESIGN-MASTER.md) 103 行、[Implementation Status](IMPLEMENTATION-STATUS.md) 22 行及 [Decisions](DESIGN-DECISIONS.md) 43 行都稱 Perspective Grid Stage Patch 尚未執行。

本機已有獨立 [Grid patch README](../../../integration/pc-catcher-perspective-grid-2026-11-27/README.md) 第 3 行的驗收 PASS，以及 [verification.json](../../../integration/pc-catcher-perspective-grid-2026-11-27/evidence/verification.json) 的 `status=PASS`、1280×720／1920×1080、四個 presentation files 與不變的 detailed digest 證據。**應閱讀為「獨立純視覺 patch 已交付」，不表示最終像素／2.5D 美術、Observation 或新配球功能完成。** 原 5.0B.1 候選仍分開保留。

處理：四份來源原文不改，以本 review 作本機現況補註。這項過時狀態已揭露，不阻止文檔導入；若未來要更新四份來源本身，應另記文檔修訂，不能沿用「待執行」去覆蓋既有成果。

## R02 — 來源審閱狀態與本輪確認授權

Master 第 3 行仍標示「設計審閱基準」，第 139 行保留「創作者審閱中」；Implementation Status 第 3 行則明示原產製時未查本機 Repository。

本輪使用者已確認以 v0.5／D16 Lock 作未來設計參考，因此本目錄入口明確記錄該導入授權。上述歷史措辭保留，不靜默改成另一版本；本 review 的定向本機核對也不抹去來源原產製時的限制。所有「待決／待驗／未施工」事項仍待後續個別決策或 Sprint 授權。

## IMPLEMENTATION-STATUS 定向核對

| 核對項目 | 本機依據 | 結論 |
| --- | --- | --- |
| 5.0C-R 交付入口與最小缺口 | [README](../../../integration/professional-batter-read-s5-0c-r-2026-11-27/README.md)、[MINIMUM-GAPS-AND-NEXT-SPRINT](../../../integration/professional-batter-read-s5-0c-r-2026-11-27/MINIMUM-GAPS-AND-NEXT-SPRINT.md) | 均存在；下一輪 Observation & Evidence Foundation 只是建議，未施工。 |
| 六 Gate／43 列／116 anchors | [原 verification](../../../integration/professional-batter-read-s5-0c-r-2026-11-27/evidence/verification.json)、[矩陣](../../../integration/professional-batter-read-s5-0c-r-2026-11-27/evidence/source-consumer-matrix.json)、[anchors](../../../integration/professional-batter-read-s5-0c-r-2026-11-27/evidence/source-anchors.json) | 數量與狀態相符，`featureImplemented=false`、`nextSprintStarted=false`；不得升格為玩法完成。 |
| S4.7 HEAD | 本輪只讀 Git HEAD＋[原 pins](../../../integration/professional-batter-read-s5-0c-r-2026-11-27/evidence/pins.json) | `39d90f6c02362dc60d5c76430790a00cbceab043` 一致。 |
| S4.7 runtime SHA | [前次 Pitch Calling anchors 中繼資料](../../../integration/catcher-pitch-calling-audit-v0-1-2026-11-26/evidence/source-anchors.json) 的 `nativeS47Digest` | `2348f1016d5a8ce293b59d34122fdc54e4fc6351f03b8801698738d5d2c5e625` 與輸入一致；本輪僅比對 pin／manifest 中繼資料，不重跑 Runtime。 |
| Detailed Runtime pin | 原 pins 與現存 5.0B.1／5.0A.3 manifest 中繼資料 | `ab2ce2cc43d77ccf2f979b9ae0d24249c005883c27605b236b501c041efa33a2` 一致；沒有載入或啟動 Runtime。 |
| 5.0C-R 當時保護 174,704 檔／32 工作樹 | 原 verification／preservation | 確為既有稽核當時證據，**不是本輪重新掃描或重驗 174,704 檔的宣稱**。 |
| 5.0B.1 與 5.0A.3 baseline | 指定目錄、README 與 delivery manifest | 存在並列入本輪定向保護清單，不覆蓋原候選或證據。 |

本輪不做大規模歷史來源調查、不執行既有驗證腳本，也不啟動比賽／session。只以現存文檔、JSON、Git 中繼資料與保護清單核對存在性、差異及明顯矛盾。

## 寫入白名單、diff 與保護

只新增本目錄下的四份來源副本、`README.md`、`DESIGN-DOCS-REVIEW.md`、`IMPORT-MANIFEST.json` 與 `import-evidence/` 的 before／after／verification JSON、文檔 patch；精確列表與 hash 見 manifest／verification。沒有修改任何既有檔案。

由於新增文件尚未追蹤，普通 `git diff` 不會顯示它們。實際新增文檔內容以唯讀 `git diff --no-index` 保存為 [documentation.patch](import-evidence/documentation.patch)；原有 tracked diff 與 staged diff 必須前後完全相同。輸入四文件與目標副本 bytes 亦必須全等。

定向保護包含輸入包、原五個 tracked 修改、5.0C-R、5.0B.1、5.0A.3 與網格 patch 的指定 delivery 清單；另比對全部 32 個既有工作樹 HEAD／狀態、登記、Git refs 與 indexes。未進行來源探索或新的玩法驗證。結果與精確清單見 [protection-after.json](import-evidence/protection-after.json) 及 [verification.json](import-evidence/verification.json)。

**Runtime／Native owner／UI／Save／GameRecord／World／相關測試／正式數值均無本輪變動。** 未新增 Observation、Repertoire、Batter Read、Sponsor、Media 或其他功能；沒有 git add、commit、push、merge、checkout、stash、reset、建立／清理工作樹或變更 refs。

導入無阻擋性設計衝突；R01 的過時狀態與 R02 的歷史措辭已列明，未擅改來源或已確認決策。完成後停止，不開始下一 Sprint。
