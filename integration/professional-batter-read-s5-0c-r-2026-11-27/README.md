# 《在本壘板的後方》Sprint 5.0C-R

**SOURCE_CONSUMER_AUDIT_COMPLETE。** Professional Batter Read Source & Consumer Audit，含補充修訂 v0.1.1。2026-11-27，Asia/Taipei。六 Gate 稽核完成，43 列矩陣、116 個精確 anchors／33 個來源檔完成 SHA 與行段核對；174,704 個既有檔案及 32 個工作樹保護通過。

本作為獨立職業捕手 RPG。本輪只讀取既有來源與 consumer，交付新增於本隔離目錄，沒有施工新玩法、情報介面或投球加成。所有 Gate 的「完成」只表示稽核已完成；Batter Read Feature 未實作。

玩家可以根據已提交的球數、局勢、跑者、打者反應及實際投球紀錄形成**有不確定性的行為假說**。現有 consumer 尚不足以把這些假說當成打者隱藏策略的正誤測驗，也沒有完整的球種／目標位置 request。這項判讀能有意義地融入未來配球，但前提是先建立情報權限、來源及正式 request／accepted／executed 契約，不能把猜測直接換成 challenge／expand 或投球加成。

## 主要發現

1. 正式單 PA 初始化存在 `balancedAttack` 投球前策略；OPA 也有 aggressive／selective 等 attack-window package。但目前職業接線不代表會依情境切換完整打者策略。recognition、swing propensity、兩好球保護調整是在執行階段形成，投後 take／swing 不等於策略真值。
2. 封存的 anticipation／observation helpers 不等於職業 consumer。舊 anticipation 預期的是 pitch class，不能冒稱打者正在等待某個實際球種；舊觀察 helper 的 player 身分與來源驗證限制也不能直接沿用職業 actor。
3. 正式比賽與人員來源可重用，但捕手目前公開 DTO 沒有完整的球探／護腕／筆記／休息區訊號契約。職業 staff、球隊任命已存在，與比賽戰術判斷／正式球隊命令的權限及傳遞接線是不同問題。
4. 公開狀態、私有資料與純函式輸出需分開。可在私有事件讀到 recognition 或 Tactical feedback，並不自動授權捕手 UI 顯示；RNG、未發生的決策與隱藏心理不得作情報來源。
5. 保留原 challenge／expand Native consumer 作回歸基線。未來玩家判讀只表達其假說，球種與位置必須另有合法來源、接納政策與 provenance；UI 不可固定推導「猜積極就 expand」。

## 交付索引

| 文件 | 內容 |
| --- | --- |
| [BATTER-APPROACH-AUTHORITY.md](BATTER-APPROACH-AUTHORITY.md) | 六項打者研究問題、前／執行中／後／純函式與舊路徑分界 |
| [CATCHER-OBSERVATION-CONTRACT.md](CATCHER-OBSERVATION-CONTRACT.md) | Catcher Observation 與 Hidden Batter Approach 的獨立提案契約 |
| [BATTER-READ-HYPOTHESIS-DESIGN.md](BATTER-READ-HYPOTHESIS-DESIGN.md) | 四類候選假說、現有證據強度、Foundation 缺口與無獎勵邊界 |
| [TACTICAL-INTEGRATION-READINESS.md](TACTICAL-INTEGRATION-READINESS.md) | 原 Tactical 職責、正式 request／accepted／executed、衝突與最小順序 |
| [CATCHER-INFORMATION-SOURCES.md](CATCHER-INFORMATION-SOURCES.md) | 場上觀察、護腕、休息區的來源分類與權責 |
| [WRISTBAND-DUGOUT-INTEGRATION-READINESS.md](WRISTBAND-DUGOUT-INTEGRATION-READINESS.md) | 三處 PC 入口、快速操作、可見時機與最小後續施工需求；僅設計 |
| [SOURCE-CONSUMER-MATRIX.md](SOURCE-CONSUMER-MATRIX.md) | 每項來源、正式 consumer、時機、狀態及缺口 |
| [SOURCE-ANCHORS.md](SOURCE-ANCHORS.md) | 精確檔案、symbol、行段、整檔 SHA；JSON 附原碼片段 |
| [MINIMUM-GAPS-AND-NEXT-SPRINT.md](MINIMUM-GAPS-AND-NEXT-SPRINT.md) | 最小缺口、下一輪 Observation & Evidence Foundation 建議與有界驗收；尚未施工 |
| [evidence/verification.json](evidence/verification.json) | 六 Gate 與實際驗證範圍 |
| [evidence/pins.json](evidence/pins.json) | 三份既有交付 manifest、Runtime digest、S4.7 checkpoint、46 既有 anchors 重核 |
| [evidence/preservation.json](evidence/preservation.json) | 既有檔案、全部工作樹狀態、refs／indexes 保護 |

## Gate 與後續順序

| Gate | 稽核完成的判準 | 新功能狀態 |
| --- | --- | --- |
| 1 — Batter Approach Source Audit | 已定位 package／PA 狀態、真實呼叫鏈及未接通的 helper | 未實作新策略 |
| 2 — Pre/Post Separation | 已分開投球前狀態、執行時決策、投後事實、純函式／fixture | 未新增情報投影 |
| 3 — Catcher Observable Audit | 已區分現有公開資訊、職業人物來源、護腕／休息區缺口與私有資料 | 未新增護腕／訊號 |
| 4 — Hypothesis Readiness | 已界定可提出的假說與不可據 take／swing 評分的限制 | 尚無正誤 consumer |
| 5 — Tactical Integration Readiness | 已定位既有兩意圖 consumer、球種／位置來源與 admission 缺口 | 未替換既有 consumer |
| 6 — Preservation | 核對來源 SHA、既有檔案與 Git 保護，結果見驗證 JSON | Runtime／UI／Save／GameRecord 保持原樣 |

最小後續順序：先確定 Catcher Observation／情報 provenance 與權限契約；再做只讀 observation projection 與私人 hypothesis 的最小切片；球探、筆記、職業教練判斷及球隊命令各自補來源 Foundation；球種 repertoire 與目標區域契約具備後，才接正式 pitch request／accepted／executed。每一切片另行授權與驗收，保留兩意圖 baseline。若未建立可驗的動態 Hidden Batter Approach，仍可做證據式判讀，不應先建「猜對率」。

## 範圍與重核

以 5.0B.1 原候選及已驗 source anchors 為主要事實來源，5.0A.3 為正式 terminal baseline。Detailed Runtime digest 保持 `ab2ce2cc43d77ccf2f979b9ae0d24249c005883c27605b236b501c041efa33a2`；S4.7 checkpoint 保持 `39d90f6c02362dc60d5c76430790a00cbceab043`。

「正式職業 Runtime source」表示已接通本職業 owner 路徑；目前能力／心理來源仍受核准 TEST_ONLY、`productionEligible=false` 限制，不表示一般職業生涯情蒐已具備。負向結論僅限列明 profile／schema／consumer 與定向讀取範圍，未重做大型歷史來源調查。

codebase-memory skill 已讀。此 session 沒有 graph、index 或 coverage 工具，故採 Verify tier 的有界 read／rg、完整相關白名單與精確原碼片段備援；沒有宣稱 graph coverage。未重跑歷史比賽或 Native control，沒有建立 Runtime session、投球或消耗 Match RNG。

```powershell
node .\integration\professional-batter-read-s5-0c-r-2026-11-27\verify.cjs
```

只重核既有證據、來源與保護，不啟動遊戲或新服務。完整保護已在本輪核對；加 `--summarize` 可重核來源、報告鏈結與當前 Git／工作樹狀態並引用本輪全檔保護結果，不再重讀全部既有檔案。`preservation.cjs --capture` 為一次性製作紀錄，不可重擷取既有 baseline。

未 commit、push、merge、stage、checkout 或修改 Git refs；未開始後續施工。稽核完成後停止。
