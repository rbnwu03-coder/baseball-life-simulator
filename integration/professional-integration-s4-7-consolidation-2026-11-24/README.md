# Professional Integration Sprint 4.7 — Consolidation & PC Slice Readiness

2026-11-24，Asia/Taipei。已將 S3～4.6 必要來源收斂為可獨立執行的 [candidate](candidate/README.md)。僅需 Node，執行時不需要原 31 個工作樹、過去 audit、checkpoint 或歷史 evidence。沒有新增棒球規則或正式 UI。

| Gate | 結果 | 範圍 |
| --- | --- | --- |
| 1 — Source Integrity | PASS | 完整來源／container HEAD／SHA、copy/adapter 證據；原工作樹、exclude、refs/index、checkpoint 保護 |
| 2 — Dependency Closure | PASS | 141 declared files＋manifest/pin；111 個精確 Native bootstrap scripts；Node built-ins only，零缺失／外部 npm package |
| 3 — Standalone Match | PASS | TEST ONLY World／人物／名單，第一局至合法九局與正式 GameRecord，World 結算一次 |
| 4 — Portable Cold Resume | PASS | 專案外 temp、第五局 committed Session、來源程序退出、第二份 package 副本 cold resume；完整結果等同不中斷 baseline |
| 5 — Legacy Isolation | PASS（定向） | 4 項 fresh 高中兩套／v15 配對；新產生的原 S4.6 Session 0.1 與 World Result Save 0.4 bytes roundtrip；Native 全狀態等同 fresh S4.6 control |
| 6 — PC Slice Readiness | PASS — READINESS ONLY | Host API／readonly View／命令去重／storage／分鏡界線，以及 catcher consumer 缺口與實際拒絕證據；不是 PC UI PASS |
| 7 — Git Integration | PENDING AUTHORIZATION | 只交付 allowlist／來源／建議拆分與回退計畫，沒有建立正式 Git 基線 |

機器可讀 [verification.json](evidence/verification.json)、[source protection](evidence/protection.json) 與 [portable-result.json](evidence/portable-result.json)。PC/Chrome/Electron UI、其他 OS、裝置斷電耐久性仍未驗證。

## 獨立執行

可只複製 candidate/；也提供 [standalone-candidate.zip](standalone-candidate.zip)。實測 Windows x64／Node v24.19.0，無 npm install。從 candidate 目錄：

```text
node bin/runtime.cjs baseline --test-only --out run-data
node tests/reproduce.cjs
```

`reproduce` 自行複製 package 到專案外系統 temp，再在該副本執行。第五局只保存已提交 state，退出 producer，新程序從另一個目錄的 package 讀 committed HEAD。還原時 test-support 目錄不可取得，證明 Runtime restore 不靠 fixture。Baseline／snapshot／比較資料均由本輪新程序產生，不讀過去 evidence 當活動比賽。

完整驗收重現（包含唯讀原來源 controls／Legacy phase）在本報告目錄：

```text
node integration/professional-integration-s4-7-consolidation-2026-11-24/verify.cjs
node integration/professional-integration-s4-7-consolidation-2026-11-24/audit.cjs --verify
node integration/professional-integration-s4-7-consolidation-2026-11-24/finalize.cjs
```

不要重新 capture 原始 baseline。外層 build/audit 僅為 authoring/source review tools，不是候選執行依賴。

## 真正的 portable 結果

主案例 seed 25：五局上 1 出局、0：0、command count 50、RNG cursor 42 保存。冷恢復 Native telemetry 全零，僅計算剩餘 43 個 PA，cursor 42→85；終場客 1：主 2。完整 Match、events、GameRecord、official scoring、personId 統計、全部 receipts 與 World，均同不中斷 baseline，且同新產生的原 S4.6 control。正式 World result／source admission 各一份。

移動目錄前後 portable implementation digest 相同；scope/source/版本/digest 衝突拒絕，實際 engine bytes 漂移也拒絕。舊 S4.6 Session 0.1 使用明確已 pin 相容 profile，保留原 profile 與 export bytes；沒有改 checksum/label 來假裝遷移。World Result Save 0.4 格式保持原樣。[PORTABLE-RESULTS.md](PORTABLE-RESULTS.md) 說明 PID／read logs 與驗證界線。

Node 24 Permission Model 停用 fsync，因此 checkpoint／driver 使用記錄式 read/import guard，其餘 Runtime 程序另用 Node FS permissions；保留 FileStore fsync 與 atomic HEAD protocol。這個實測限制已明列，沒有偷偷讀回原 repo 或省略耐久性步驟。

## 交付索引

1. [獨立 candidate](candidate/README.md)／[zip](standalone-candidate.zip)：完整 Node Runtime、fixtures 與可攜 reproduction，角色分離。
2. [Dependency closure](DEPENDENCY-CLOSURE.md)、[source manifest](evidence/source-manifest.json)、[dependency manifest](evidence/dependency-manifest.json)、[closure graph](evidence/closure.json)：每檔原始／現行 SHA、HEAD、平台與依賴。
3. [Portable results](PORTABLE-RESULTS.md)／[當輪執行證據](evidence/portable/portable-report.json)：外部 cold resume 與讀取範圍。
4. [Source safety](SOURCE-SAFETY.md)、[legacy-native](evidence/legacy-native.json)、[legacy-lifecycle](evidence/legacy-lifecycle.json)：原來源保護、fresh 回歸。
5. [PC Host Readiness](PC-HOST-READINESS.md)／[host proof](evidence/portable/host-readiness.json)：View、event response、重送、storage 與 manga presentation。
6. [Catcher Decision Gap](CATCHER-DECISION-GAP.md)：可直接重用／需要 Adapter／缺正式來源。**目前 nativeAutomatic 不接受玩家配球；沒有用策略文字冒充效果。**
7. [Git checkpoint plan](GIT-CHECKPOINT-PLAN.md)／[allowlist](evidence/checkpoint-allowlist.json)：建議基線、逐檔 SHA、獨立成果保留與待授權操作。
8. [下一個 PC Catcher Slice 的最小施工指令](NEXT-PC-CATCHER-SLICE.md)：先補真正 decision consumer 的前置 Gate，再做 PC host／UI。

沒有修改 main、搬移原來源或任何未授權 Git 寫入。保留 31 個工作樹、checkpoint-v2 與現有 exclude；不新增逐球、多出局／雙殺、換人、延長／和局、完整球季、NPC、名聲、金錢、場外或 UI。完成後停止於 4.7。
