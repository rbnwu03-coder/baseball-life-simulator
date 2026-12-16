# Performance Sprint 0.4-H — Playable Pitch Runtime Spike

**結論：未達「95% 的逐球正式結果在 5 秒內」，不得標示可玩效能 PASS。** 隔離候選位於 `candidate/`；基線為原 0.4-G。有限試驗已完成，停止追加效能補丁。原 F／G、pinned F 測試入口及 P01/free-01 未替換。

## 有限實作與成本邊界

第一詳細 PA 的正式 Owner 在完整初始化／冷恢復驗證後保有私有 committed state。每次投球核對凍結狀態身分、Source 完整內容及正式命令，再從已驗證 prefix 執行新增事件的原有 Native、count、actor、sequence、物理分類、RNG transcript 與 Terminal 規則。Record／OfficialScoring 仍由原 Owner 驗證；全部通過後才安裝結果。失敗後同一命令可重用同一已返回的 Native candidate，不能重抽。

Source 的兩次歷史 schema 推導移至完整 admission／冷恢復／稽核；熱路徑仍逐欄核對私有 canonical Source。完整歷史 fold 不再作為第一 PA 每球的起點；新增 group 使用相同驗證規則。序列化資料沒有 trusted flag；`foldDelta` 無合法已驗證 prefix 便拒絕。Terminal／Record／Handoff 既有驗證仍保留，因此第一次終結依然昂貴。本輪沒有以省略它們換取通過。

未修改核心 Native、RNG、Runner、OfficialScoring、GameRecord 的計算公式，沒有以 Compressed Resolver 重算詳細打席；HTTP、畫面與動畫也未改。第二 PA 保留既有路徑。Walk、Strikeout、CF Flyout、SS→1B Groundout、壘空 0 出局 Native Single 的原支援範圍不變；沒有新增終結、第三次接管或新玩法。

獨立 [profile.json](evidence/profile.json) 將成本拆成 Native、增量 admission、Runner／Scoring／Record、歷史驗證及首次 Handoff。Groundout 的實際 `resolveNextPitch` 為 G **5.86 ms**、H **6.50 ms**；H Single 為 **5.89 ms**。瓶頸在驗證型 Runtime 的周邊工作。G Groundout 的 87 次 Source 驗證合計 **19.834 秒**，H 的 54 次內容核對為 **0.052 秒**；H 仍有 19 次 command admission 合計 **2.279 秒**及新 group fold **2.600 秒**。

H Groundout 的 Runner Owner（含 VM／projection、兩次呼叫）**0.114 秒**，Scoring apply **0.041 秒**、Record append **0.158 秒**、Record validate **0.277 秒**；首次 `acceptDetailed` **0.677 秒**（G 為 **2.951 秒**）。H Single 對應 Runner **0.101 秒**、Scoring **0.010 秒**、Record append **0.080 秒**、Record validate **0.169 秒**、`acceptDetailed` **0.442 秒**。這些是有巢狀關係的 inclusive 診斷值，不能直接相加；完整次數與 self 時間均保留。沒有為追求門檻移除 Terminal／Handoff 的正式驗證。

## 延遲證據

完整配對逐球數值、各位置、setup、冷恢復加提交、Chrome 與量測定義見 [performance.json](evidence/performance.json)。原始資料在 `evidence/measure/`，完整 Save／事件證據在 `evidence/proofs/`。Profile 是獨立診斷批次，不列入門檻樣本。

| 路徑 | 條件 | G P95 秒 | H P95 秒 | H ≤5 秒／樣本 |
|---|---|---:|---:|---:|
| ordinary | warm | 6.012 | 2.915 | 3/3 |
| ordinary | cold | 6.070 | 2.930 | 3/3 |
| groundout | warm | 27.457 | 8.875 | 0/3 |
| groundout | cold | 27.566 | 9.053 | 0/3 |
| single | warm | 16.191 | 6.023 | 0/3 |
| single | cold | 16.350 | 6.066 | 0/3 |
| second | warm | 10.627 | 11.379 | 0/9 |
| second | cold | 11.052 | 10.962 | 0/9 |

每類／條件為相同輸入的 3 組 G/H 配對、各自獨立 process。第二 PA 每組連續 3 球，另外列出逐位置耗時；不能把 3 球總和當成一球。warm 先完成正式初始化及一次 getView；cold 先完成正式 Save admission，提交計時從其後開始。setup 與 recovery+submit 保留於原始資料。P95 採 nearest-rank；小樣本僅能否定目前門檻，不能證明母體 95% 保證。

第二 PA 的配對由同一份已提交 G checkpoint 開始；H 明確匯入並保留 G Source，這是既有路徑的回歸量測。其 warm harness 也包含一次未用於投球的第一 PA 初始化，故 setup 額外較長；完整原值保留。新建 H 第二 PA 的正確性由 canonical 回歸覆蓋，不據此宣稱第二路徑加速。

H 的第二 PA warm 第 2 組準備耗時 `12,732,944.1965 ms`（約 3.54 小時），原因未確認。此牆鐘異常完整保留，未歸因於 Native 或 CPU；它發生於提交前，與逐球提交耗時分列，未刪除樣本。

Chrome 使用實際安裝的 Google Chrome，從真實按下送出至正式 review 與 public-detail DOM 更新、再經兩個 animation frame 計時；HTTP 與控制項再次可用時間分列，保留預設動畫。這是自動化／開發測試，真人測試人數為 **0**。

| Chrome 路徑（秒） | G | H |
|---|---:|---:|
| 一般球 | 7.076 | 3.589 |
| 第一 PA Groundout | 28.739 | 9.167 |
| 第一 PA Single | 17.690 | 6.470 |
| 第二 PA 第 1／2／3 球 | 8.931／9.571／11.838 | 9.348／9.950／12.486 |

第一 PA 的 Handoff 已含在終結提交中，畫面正確回到 automatic。第二 PA 明確交還及接續一個自動步驟後停止，G **3.510 秒**、H **3.970 秒**；該數值與逐球延遲分列。Single 的一壘壘況、PA／AB／H、BF 及正式統計 DOM 已核對；截圖與完整證據在 `evidence/chrome/`。H Groundout 測量後，腳本曾誤等候只在第二 PA 出現的返回按鈕；已直接讀取同一次 committed 結果保存，沒有重送 Native。中間版本的 profile 僅作試驗紀錄；正式 profile 使用檔名 `*-final-profile.json` 與上述最終 digest。

## 完整性、失敗安全與 Save

驗收狀態以 [acceptance.json](evidence/acceptance.json) 為準。配對比較保留所有 Native 事件與 state 欄位；只依兩個實際 Owner 的 Source／window／payload 身分重綁期望值，draws 與 cursor 原值比較。Runner／打席狀態、全體 GameRecord playerLines／totals／inningLines、Scoring 規則與 trace、PA receipts 均獨立比較，完整原件不改寫。版本化的 provenance digest 另外保留，不能宣稱 G/H Save bytes 相同。

定向測試包含五種合法終結、Single 的 18 筆 transcript、重複 receipt、普通球與 Single 多階段 rollback、未完成 Native sampler、篡改、投球中／結算後冷恢復、舊版本明確匯入，以及原兩段詳細 PA／連續自動模擬／正式 3：2 再見、cursor 122。終局禁止繼續投球／接管。各項證據見 `evidence/{equality,single,terminal-regression,live-safety,atomicity,versions,canonical}.json`。

| 契約 | H |
|---|---|
| 外層 Save | `professional-live-pitch-session/0.4-H` |
| 第一 PA Save | `professional-live-pitch-first-session/0.4-H` |
| Flow snapshot | `professional-live-pitch-runtime-snapshot/0.4-H` |
| 第一 PA Source | `professional-live-pitch-first-source/0.4-H` |
| 第二 PA Source | `professional-current-frame-detailed-source/0.4-H` |
| Runtime SHA-256 | `5447d041ee66c1029daafdf09175c2aa294a61eb873408ea015403a8cee12726` |

`restoreJSON` 僅接納符合 H envelope／pin 的新 Save。G 必須用 `importGJSON` 經原 G Owner 完整驗證與 byte roundtrip；E.1／F 使用既有 `importFJSON`，較早來源沿用原明確匯入入口。舊內層 JSON、Source 與 provenance 保持舊身分，不升格為 H，也不承諾得到 H 熱路徑效能。P01 舊 blocked Save 原樣保留，未重送 Native 命令、未重新封裝 checksum。

失敗 candidate 的重用僅存在於同一 Host process、同一 committed object 與完全相同命令。冷恢復保證的是正式 committed 邊界；本輪未新增持久化未提交 candidate 的 journal，不能承諾斷電後恢復遺失的未提交候選。

## 停止後的技術方案（本輪未施工）

建議將 **Fast Match Runtime** 與現有 **驗證型 Runtime** 分開建構。前者由一次完整 admission 取得私有、不可序列化的 match／Source handle；同一 Native Producer 只運算一次，每筆 transaction 驗證新增命令、draws、事件及 Runner／Scoring／Ledger delta。Terminal 產生可由原 Handoff Owner 接納的完成 ticket，原子安裝 receipt／record／cursor，失敗不安裝。

驗證型 Runtime 負責初始化、冷恢復、明確版本匯入與正式稽核的完整歷史重建。新 Runtime 需要明確的 snapshot／交易邊界與 digest 契約，不能將未驗證 JSON 轉成熱狀態。兩者須用相同 Native／RNG／Runner／Scoring／Record 原件作差分驗收，並分開驗證第一次 Terminal、Handoff、持久化與 Chrome P95。這會是獨立設計工作；本輪沒有全面重寫 Legacy Engine 或繼續堆疊小型快取。

## 重現與保護

從工作區根目錄執行（以下 `$spike` 僅指向本隔離目錄）：

```powershell
$spike = 'integration/catcher-playable-pitch-spike-v0-4h-2026-12-04'
node "$spike/tests/measure.cjs" H groundout warm 1
node "$spike/tests/compare.cjs"
node "$spike/tests/summarize.cjs"
node "$spike/finish.cjs"
```

`run-pairs.cjs` 會保留同 digest 的既有量測；若需重測，使用新的 rep 名稱直接執行 `measure.cjs`，不要覆寫既有證據。Chrome 診斷服務 `tests/chrome-server.cjs` 使用本機 6589／6489，所有 slot／profile 僅寫入本目錄 `.local/`；量測服務於交付前關閉。

SHA、檔案容量及修改清單見 [manifest.json](evidence/manifest.json)、[capacity.json](evidence/capacity.json)、[delivery.json](evidence/delivery.json)。原候選／P01 檔案與 Git／refs／32 worktree metadata 的前後結果見 [preservation-after.json](evidence/preservation-after.json)。Git 行政檔案的實際差異另列，不還原、不改寫歷史證據；本輪沒有 Git 寫入命令。完成後停止。
