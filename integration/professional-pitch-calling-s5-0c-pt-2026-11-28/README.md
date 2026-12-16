# 《在本壘板的後方》Sprint 5.0C-P/T

2026-11-28，Asia/Taipei。**PHASE_P_BLOCKED；PHASE_T_NOT_STARTED。整個 Sprint 未通過。**

已完成有界來源相容性查核；目前核准 TEST_ONLY 職業投手江越的正式來源沒有逐球種掌握／可用性聲明，無法合法提供兩個可選球種。依本次指令「若現有資料不足以合法提供兩種球種，必須提出最小的 TEST_ONLY source 需求，並停止受阻部分」，停止功能施工，沒有建立新 PC candidate、修改 Native、加入球種按鈕或偽造接納／執行紀錄。

## 已證實的來源與阻擋

- 身分已由原合法 JSON cold restore 查核：江越，World `person:2` → Match `runtime-actor-reservation:2`，capability revision 1／`capability-revision:2`，approved source entry `athlete-beta`。完整實際 ID、membership、registration、Match／PA 與來源 pin 見 [source-gate.json](evidence/source-gate.json)。
- 能力 schema 的 `pitchingProfile` 僅允許 `effectiveness/control/stuff`；Match pitching projection 增加整體 pitchingQuality／sequencingControl，仍無 repertoire。World／Match source 使用閉合欄位驗證。新增臆造球種清單會遭原 validator 拒絕。
- Native 已有 `fastball/slider/changeup/curveball` 四種正式自動產生語彙，球速／movement 走既有 OPA。它們是全域產生器支援的 IDs，沒有逐人物掌握權威，也沒有已證實的獨立版本化 Type Registry。不能從全域 switch 或過去實際投出速球推論江越掌握任兩種球種。
- 既有 Tactical 接受 pitch class／target，沒有 accepted type。這是 Phase T 需新增的 owner 邊界；本輪未跳過 Gate P 進行修改。

來源沿用 Pitch Calling Audit A01–A08／A16–A17／A36、5.0C-R I05／I07／I18／T06／T09–T11，以及 5.0C-O pinned derivative。設計基線已在本對話讀取，本輪以定向 SHA 保護確認原 bytes。依 codebase-memory skill 採 Verify tier；graph／index／coverage 工具未提供，因此用 [精確 source anchors](evidence/source-anchors.json) 限定讀取，沒有重新掃描 Repository，也沒有圖索引完整性宣稱。

## Gate 狀態

| Gate | 狀態 | 實際證據／原因 |
| --- | --- | --- |
| P — SOURCE_VALIDATED | **BLOCKED** | 缺少核准逐投手 repertoire artifact、兩球種授權、revision／digest／admission。 |
| 1 — Repertoire Authority | **BLOCKED** | 身分與 Native IDs 可追溯，人物掌握來源缺失。 |
| 2 — Command Admission | **NOT_RUN_GATE_P_BLOCKED** | 未建立球種命令；原 schema 負向診斷不冒充新 admission。 |
| 3 — Genuine Consumer | **NOT_RUN_GATE_P_BLOCKED** | 未建立 requested／accepted type consumer。 |
| 4 — Determinism & Cold Resume | **BLOCKED** | 只核對原 Session 的兩次跨程序恢復與來源缺失一致；沒有 repertoire cold resume 可驗。 |
| 5 — Legacy Regression | **NOT_RUN_GATE_P_BLOCKED** | 原 Runtime／候選 bytes 與舊驗收證據保持一致，未重新執行六球，不冒稱新功能回歸通過。 |
| 6 — Observation Integration | **NOT_RUN_GATE_P_BLOCKED** | 既有 DTO bytes 恢復一致；沒有新投球可供整合。 |
| 7 — PC Interaction | **NOT_RUN_GATE_P_BLOCKED** | 未啟動 PC／Chrome，沒有兩球種操作截圖；不以舊截圖或 Node 診斷替代。 |
| 8 — Scope & Preservation | **PASS** | 1,193 個定向保護檔與 32 工作樹不變；本輪 refs 差異為零，歷史差異完整列報。 |

機讀結果見 [verification.json](evidence/verification.json)。`PASS_EXPECTED_MISSING_SOURCE` 僅表示診斷成功證實缺口，**不是 Gate P 的 SOURCE_VALIDATED**。

## 交付與重現

- [最小 TEST_ONLY 來源需求](MINIMUM-TEST-ONLY-SOURCE-REQUEST.md)：具體待批准的單投手／兩球種聲明，不是已接通來源。
- [Repertoire Source Contract](REPERTOIRE-SOURCE-CONTRACT.md)：來源、版本／digest、可用 DTO 與存讀邊界；未實作部分明列。
- [Requested／Accepted／Executed Contract](PITCH-TYPE-REQUEST-CONTRACT.md)：Phase T 邊界與 Target Zone／Batter Read 後續依賴；未新增命令。
- [來源診斷](evidence/source-gate.json)、[兩程序 JSON 恢復](evidence/cold-source-diagnostics.json)、[原六球證據引用](evidence/legacy-baseline-reference.json)。
- [Git 保護](evidence/protection.json)、[既有 refs 差異](evidence/prior-ref-differences.json)、[新增檔與 SHA 清單](evidence/delivery-manifest.json)。

```powershell
node integration/professional-pitch-calling-s5-0c-pt-2026-11-28/source-gate.cjs
node integration/professional-pitch-calling-s5-0c-pt-2026-11-28/finalize.cjs
```

第一支只對既有合法 checkpoint 執行 restore／只讀診斷，第二支只核保護與交付。都只寫本目錄的 evidence，不初始化新比賽、不投球、不寫入舊候選，不執行無關高中 suite。

正式 Runtime digest 保持 `ab2ce2cc43d77ccf2f979b9ae0d24249c005883c27605b236b501c041efa33a2`。沒有新增 Runtime digest，也沒有 stage／commit／push／merge／checkout／stash／reset／refs 寫入或工作樹清理。

5.0C-O 已記錄的中斷前三筆 `refs/codex/turn-diffs` 差異原樣保留；本 Sprint 開始前，另已存在該 capture ref 一移除、一新增的差異，與本輪開始後的零差異分開報告。外部原因未證實，沒有擅自歸咎本輪或還原 refs。

交付止於 Phase P 阻擋與可審閱來源需求；未開始 Phase T、Target Zone 或下一個 Sprint。
