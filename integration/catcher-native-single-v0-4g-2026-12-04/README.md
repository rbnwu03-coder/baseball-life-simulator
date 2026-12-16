# Gameplay Sprint 0.4-G — Native Single Terminal Settlement

獨立候選為 `candidate/`，來源是原 0.4-F。新增壘空、0 出局、合法 G Detailed PA 的 Native Single 結算；首段與第二段均有自然 Native 見證。原 F 產品、pinned 真人測試入口與 P01/free-01 都未修改。測試全為技術驗收，真人測試人數不增加。

Gate 1–5 通過；Gate 6 的效能配對通過，Git 行政 metadata 保護部分保持阻擋。完整狀態及 SHA／容量見 [acceptance.json](evidence/acceptance.json)、[performance.json](evidence/performance.json)、[manifest.json](evidence/manifest.json)、[capacity.json](evidence/capacity.json)。額外行政檔案 `FETCH_HEAD` 有施工期間變動，故不能宣稱全部 Git metadata 不變；沒有執行 Git 寫入或還原該檔案。

## 範圍與支援矩陣

| 詳細打席終結 | 本候選 |
|---|---|
| Native Single | 新增：合法來源／PA／actors／sequence、壘空、0 出局；Native 已自然完成、尚未 resultApplied，無 safety fallback，正式物理映射為 Single |
| Walk | 保留原壘空、0 出局及合法窗口限制 |
| Strikeout | 保留原接捕／第三好球正式證據與窗口限制 |
| CF Flyout | 保留原中方向、中距離、CF 真正接妥的限定路徑 |
| SS→1B Groundout | 保留原 Same-Ball 守傳接與出局結算，不改成抽象 Single |
| Double／Triple／HomeRun／productiveOut | 未新增，仍正式拒絕未支援的詳細終結 |
| 有跑者的安打推進、其他守備結果、第三次接管 | 未新增 |

Same-Ball 滾地球在 Native 初步分類中也可能暫列 `single`；該球已有正式守備 Owner 接管，最終出局仍由原 SS→1B 證據決定。因此新增的抽象 Single 分支不攔截滾地球，不把初步映射拿來覆蓋既有實際守備。這項優先權由原 Groundout 回歸驗證。

Single 保留 Native 事件中的 `physicalOutcomeMappingV1 / compressedOfficialClassification`、`defenseConsumed=false`。PA 的 `nativeDetailedSingle` settlement proof 保存完整原 outcome；它不宣稱實際外野手處理、接捕失敗或精準落點，也不補造 PO／A／E。沒有特定 seed、局數、球員或 P01 的產品分支。

## Admission、結算與提交

`single-terminal.cjs` 驗證正式 Source、命令權限、當前 PA／actor／window／事件序號與 RNG 前態。沿用原 ground verifier 的原始準備、辨識、出棒、接觸及物理映射 primitives，另加 Single 的驗證入口；只消費並核對已保存 transcript。驗證 ticket 下禁止呼叫 `resolveNextPitch`／`simulatePlateAppearance`，不配置新的 Match RNG draws。原 Producer 的實際 `execute` 路徑與 Native 數學未改。

結算呼叫原 `applyHighSchoolSimulatedPlateAppearance(single)` 跑壘 primitive、第三出局完整性與打序 Owner，再由原 OPA／PitchSequencing 關閉 PA。這個 primitive 消費已確定結果，沒有呼叫 Compressed Resolver 重新求打席。原 GameRecord／OfficialScoring 負責 PA、AB、H、BF、被安打與事件記錄。合法結果為打者上一壘、打序前進一次，出局與比分不變，守備統計不變。

事件群、receipt、Record、Ledger 與正式 RNG cursor 通過原驗證後才提交。Single 候選在目前 Host 的私有暫存綁定同一個 committed state 物件及完整命令 digest；中途 fault 後以相同命令重試，消費原候選而不再次投球。成功後的重複命令回傳同一 receipt。

私有暫存不是可序列化的 Save 信任標記。本輪冷恢復涵蓋正式投球中邊界、Single 完成及交還狀態；不提供程序遺失未保存候選後的原失敗操作續結算功能。驗證快取均只在成功檢查來源／事件／proof 後建立，不能由 JSON 提供 trusted flag。

為讓新的首段 Detailed PA 同樣使用 G admission，新增 `first-source.cjs`／`first-host.cjs` 接線；歷史首段仍交給原不可變 Owner。這不是新的玩法流程，也沒有改 Native、Runner、Scoring 的公式。畫面只補上 Single 正確名稱，以及在原紀錄區顯示既有正式統計。

## Save 與舊版本

| 項目 | 版本 |
|---|---|
| 新外層 Save | `professional-native-single-session/0.4-G` |
| 新首段內層 Save | `professional-native-single-first-session/0.4-G` |
| 新 Flow Snapshot | `professional-native-single-runtime-snapshot/0.4-G` |
| 新首段 Source | `professional-native-single-first-source/0.4-G` |
| 新第二段 Source | `professional-current-frame-detailed-source/0.4-G` |

Runtime digest：`65a1a1cc1dc41e5ff51e00079b07ac890ec1af5851af5bbaffdcc1208d55c30c`。完整產品 SHA 與變更清單見 manifest；Native、原 script.js、OfficialScoring、GameRecord、物理分類來源保持 F bytes。

`restoreJSON` 拒絕 E.1／F envelope；必須明確呼叫 `importFJSON`，先由原 F Owner 完整 restore／export byte-roundtrip 驗證，再由 G Owner 採納。舊 Source、事件、candidate 與內層 legacy JSON 不改寫、不冒用 G digest。原 0.3-C `importLegacyJSON`、0.4-D `importPreviousJSON` 亦保留明確入口。

P01 原 blocked Save 已以獨立記憶體副本驗證匯入與冷恢復，原檔案未重封裝。它保持 `SOURCE_BLOCKED`、原 F Source 與 18 筆候選 transcript；**不可直接恢復為 G Single 結算**，沒有清除 blocker、重新投球或將舊候選強行遷移。原 slot SHA-256 為 `1623796c83f02df23bd1aa2e5de90bbe22de88aca024bfca85671f9f2af4bdce`，見 [versions.json](evidence/versions.json)。

## 定向證據

| Gate | 證據 |
|---|---|
| 1：Single Admission | [single.json](evidence/single.json)、[未支援結果](evidence/unsupported-results.json)：來源、actor、sequence、物理或 transcript 篡改及非 Single 拒絕 |
| 2：Runner／Scoring | [首段](evidence/single.json)、[第二段](evidence/second-single.json)：一壘、打序、PA／AB／H、BF／被安打各一次，比分／出局／PO／A／E 不變 |
| 3：Native／RNG | 首段及第二段自然 Single 均保留 18 筆 transcript；結算不再產球、不新增 draws。完整原始 Save、事件及 state 位於 `evidence/single/`、`evidence/second-single/` |
| 4：Atomicity／Save | [atomicity.json](evidence/atomicity.json)、[versions.json](evidence/versions.json)：八個 fault 邊界、重複 receipt、篡改拒絕、rollback、同候選重試及冷恢復 |
| 5：既有玩法／Chrome | [原四終結](evidence/terminal-regression.json)、[正式兩段及 3：2](evidence/canonical.json)、[Chrome](evidence/chrome/browser.json) |
| 6：Preservation／Performance | [保護結果](evidence/preservation-after.json)、[配對量測](evidence/performance.json)；FETCH_HEAD 差異保留為未通過事項 |

正式案例重新執行第一詳細 PA、11 個原自動命令、第二詳細 PA 三球，以及原 92 個後續正式命令。第一段 receipt、11 命令 receipts、第二段 Native 投球事實／transcript 與後續 92 receipts 均核對；最終 **3：2 再見、cursor 122**。新 G Source／window／payload 指紋依法不同，沒有修改歷史 reference 或聲稱新舊 Save bytes 全等。

Chrome 使用安裝的 Google Chrome 158.0.8127.108、1280×720，從合法 G 投球中 Save 開始，真正按送出取得 Single，再交還及停止於下一個正式自動命令邊界。[投球前](evidence/chrome/01-pitching.png)、[一壘安打／壘況／統計](evidence/chrome/02-single.png)、[交還後](evidence/chrome/03-returned.png) 與 server 正式證據均保留。UI 名稱／統計可見性修正後使用唯讀同步重新取圖，沒有重送該 Native 命令；server 記錄僅一個 `submitCatcherIntent`、一個 handoff 與一個後續自動命令。

## 重現

從 workspace 執行；這些腳本只寫本目錄的技術證據，不寫回 F 或 P01：

```powershell
$sprintPath = 'integration/catcher-native-single-v0-4g-2026-12-04'
node "$sprintPath/tests/single.cjs"
node "$sprintPath/tests/second-single.cjs"
node "$sprintPath/tests/atomicity.cjs"
node "$sprintPath/tests/versions.cjs"
node "$sprintPath/tests/regression.cjs"
node "$sprintPath/tests/canonical.cjs"
node "$sprintPath/tests/run-performance.cjs"
```

效能配對以 fresh process 串行執行，排除 setup／Save／HTTP／paint，包含一次 getView 暖機後的 PCSession 完成時間；不要與其他驗證同時跑。三組交換一次先後，核對相同 Native 事實、RNG 與棒球局面。詳細數字及限制見 performance.json，不宣稱達成五秒或整場效能改善。

| 配對 | F：原受支援首球 Groundout | G：相同原生路徑 |
|---|---:|---:|
| 1 | 37.13 秒 | 38.92 秒 |
| 2（交換先後） | 47.68 秒 | 41.89 秒 |
| 3 | 46.36 秒 | 45.12 秒 |
| 各組中位數 | 46.36 秒 | 41.89 秒 |

此三組未觀察到明顯新增延遲；樣本波動大，不據此宣稱普遍加速。Single admission 不接入原四種終結的完整 Replay。

Chrome 重現：先完成 second-single，啟動 `node "$sprintPath/tests/chrome-server.cjs"`，再由連接的 Playwright 執行 `tests/chrome.js`、`tests/chrome-return.js`。本機入口 `http://127.0.0.1:6289/`，診斷埠 6389；測試完成應關閉兩個服務。它使用本目錄獨立 slot，並未替換 pinned F 真人測試入口。本輪服務與 Chrome 已關閉。

## 保護與停止

施工前快照覆蓋 8,938 個既有檔案，含完整 F 與測試入口／P01。HEAD、index、tracked／staged diff、refs 與 32 個 worktree metadata 保持原樣。額外監測到 `.git/FETCH_HEAD` 從空檔 SHA `e3b0c442…b855` 變為 `c8edbc63…35a`；來源未確認，本輪指令未執行 fetch 或任何 Git 寫入。保護結果標記 `BLOCKED_GIT_ADMIN_METADATA_DRIFT`，沒有改寫 Git 掩蓋差異。

容量、逐檔 SHA 與最終 Gate 摘要由 finish.cjs 產生。完成後停止，不開始第三次接管、Match Director、其他安打或下一個 Gameplay Sprint。

產品共 **344 檔、4,978,680 bytes**，相對 F 增加 39,757 bytes；325 檔原樣，14 檔修改、5 檔新增。核心 Native／物理／RNG／Runner script／Scoring／GameRecord 來源 bytes 相同。正式壓縮證據保留，僅清除本輪已關閉 Chrome 的暫存與被最終版本取代的施工 pilot，詳見 [cleanup.json](evidence/cleanup.json)。
