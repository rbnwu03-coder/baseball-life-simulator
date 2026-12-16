# Gameplay UX Sprint 0.4-D — Interaction Latency & Next Decision Fast-Forward

隔離候選，沿用 0.4-B TEST_ONLY。最終 Gate 結果見 [verification.json](evidence/verification.json)。0.4-C 真人測試仍為 **0**；本輪資料是技術量測及自動化操作，不是玩家研究結果。

本輪只修改 PC 讀取／等待呈現與主要模擬操作。Native、RNG、Source admission、Runner、Scoring、正式 Match Flow 與 Save owner 的檔案／runtime pin 保持原值。使用獨立的產品副本供原相對路徑載入，未複製歷史交付樹，沒有共用可寫 hardlink。

## 真實量測與改善

使用同一台 AMD Ryzen 7 7700／16 logical CPU、Windows、Node v24.19.0、同一 seed 2 合法 checkpoint 與同一命令序列。Node 各情境目前一組配對；每組為 fresh process，先 Restore，再讀取一次 getView 暖機，Restore／暖機耗時另外保留。這不是跨硬體或大樣本效能保證。

| 情境 | 0.4-B | 本候選 | 實測縮短 |
|---|---:|---:|---:|
| 第二詳細 PA 三球 Host 合計 | 31,612.9 ms | 24,466.6 ms | 22.61% |
| 第一詳細 PA 後，11 命令到下一合法接管，Host 合計 | 70,391.0 ms | 66,106.1 ms | 6.09% |
| Chrome 第一詳細球：請求到解析回應 | 34,144.0 ms | 33,303.5 ms | 2.46% |
| Chrome 第一球：按鍵到結果 DOM | 34,868.7 ms | 34,024.2 ms | 2.42% |
| Chrome 到下一接管：操作到真正 stopped／ready DOM | 76,472.2 ms | 69,249.6 ms | 9.44% |

第一個詳細終結涉及舊 Handoff，收益比第二段明顯小，等待仍長，**沒有宣稱已變成即時操作**。原畫面既有結果演出約 0.7 秒仍保留，沒有新增動畫。Loading 文案不是上述效能 PASS 的依據。

詳細拆解、raw method 次數、HTTP 解析／序列化及瀏覽器各時點見 [performance-baseline.json](performance-baseline.json) 和 [performance-after.json](performance-after.json)。Node 使用 `performance.now()`，瀏覽器也使用 `performance.now()`；不同 process／page 的絕對時鐘不相減。方法耗時包含巢狀呼叫，不能相加。rAF 只標記呈現機會，精確 pixel paint、無法分離的 VM Scoring／admission 內部時間標 UNKNOWN，不推估。瀏覽器總時間使用實際 DOM 停止時點，已排除測試工具晚讀取所造成的等待。

量測確認：第二段三球 Native producer 合計約 300 ms，主要成本在正式 Snapshot／Record 驗證與重複讀取；原本三球有 27 次 `inspect`，約 9,480 ms。修正後為 6 次，約 2,079 ms。自動路徑的 `inspect` 由 55 次降為 11 次。每球回應約 15–22 KB，是顯示 DTO，並未傳整份 MatchRecord；序列化不是主要瓶頸。投球期間沒有自動 Save disk write，完整 Snapshot 驗證仍執行。

## 最小修改及信任邊界

`read-scope.cjs` 只在同一個 PC request 內共用原 Host 已產生的 frozen inspection；不跨 request 留存。綁定 helper 版本、Host 身份／epoch，並記錄 Source digest、event sequence、ledger length、RNG cursor。任何正式寫入、Source 變更、Restore（成功或失敗）前後都失效；各 async request 有自己的 scope。這是可重建的顯示／查詢資料，不是 Ledger、RNG 或驗證結果的替代品。

正式 command builder、admission、Native consumer、Scoring、commit、Snapshot、Save checksum／Restore 全走原 owner。沒有快取 Native 結果、刪除驗證或改寫正式輸入。Failed Restore、重複 receipt、過期 request、resealed RNG 篡改、並行讀取、載入不同 frame 的驗證見 [cache-integrity.json](evidence/cache-integrity.json)。

第一段 compressed 路徑每一步仍執行原 staged Snapshot／Restore；本輪確認 11 次 restore，沒有直接刪掉。Snapshot replay 仍是最大剩餘成本。繼續改善至少涉及原 0.3-C Host staging、factory commit 邊界，以及 runtime seal／Save 相容性再驗收，故本輪止於量測，不擴張權威／Replay 架構。

## 模擬至下一次操作

0.4-B 既有連續迴圈已會停在下一個合法 admission 邊界，本輪直接沿用。將既有主要按鈕改為 **「模擬至下一次操作」**；第二段結算後，同一次操作先執行原 Handoff，成功才接續原迴圈。第一段已自動 Handoff，直接啟動原迴圈。保留原次要控制，顯示「單打席前進」或「前進至換邊」，沒有新增重複按鈕。

每個原正式命令仍逐一結算，遇到可接管且尚未執行的 PA、正式完賽、Source blocker、原上限或停止要求即停止。已在接管邊界時選擇繼續模擬，表示放棄這次接管，交給原 compressed resolver；沒有先結算再假裝可接管。

投球立即顯示「正在投球／結算」、鎖住重複操作，先讓瀏覽器有呈現機會再發請求，正式成功後才顯示結果。錯誤不自動重送投球。連續模擬只更新正式比分、局面及完成步數摘要，結束時再刷新完整畫面；移除原逐步固定 20 ms 延遲，以rAF讓出畫面更新，不模擬額外棒球時間。原停止／相同請求重試機制保留。

## 回歸與案例區分

- [full-equality.json](evidence/full-equality.json)：同初始狀態、相同三球與 92 個後續正式命令，Native 事件、PA receipt、draw transcript、Runner／Scoring、GameRecord、Save bytes、3：2 final 全等；cursor 122，兩段詳細 PA，沒有第三次接管或職涯結算。
- [cold-final-blocked.json](evidence/cold-final-blocked.json)：獨立 process、hard producer guard，完賽及阻擋狀態恢復不重投／重算。
- Chrome 使用實際 Google Chrome，1280×720、1920×1080；案例明確區分新開局／推進邊界與既有正式第二段 checkpoint 見證，不串接為同一場人為故事。Native 見證及存載結果見 [chrome.json](evidence/chrome.json)。

新開局 Chrome 分支在第二段第三球自然進入尚未支援的 **Single**，正確保留兩球、cursor 39 與未提交 attempt，鎖住投球與模擬，沒有 compressed fallback。保留於 `evidence/chrome/after-720/unsupported-prefix.json.gz`。0.4-B 的 PA identity 包含完整 prefix digest，新的 command identity 會形成不同 PA；不把任意新開局當成固定見證。已驗收的 canonical prefix／第二段零球存檔，另外用於重現原合法三振及 3：2 見證。這是原型既有邊界，不修改 RNG 或強制結果來繞過。

## 重現、量測開關與交付

一般啟動（量測預設關閉）：

```powershell
node integration/catcher-interaction-latency-v0-4d-2026-12-02/candidate/bip-server.cjs
```

開啟終端顯示的本機網址。`CATCHER_PERFORMANCE=1` 可啟用 bounded server timing；`CATCHER_OPTIMIZED=0` 僅供診斷關閉 request inspection scope。兩者不改正式命令。細分 Native 方法的 forwarding profiler 只由 `tests/profile.cjs` 的測試程序安裝，正常產品不載入。

從 workspace 根目錄重跑量測：

```powershell
$sprintPath = 'integration/catcher-interaction-latency-v0-4d-2026-12-02'
node "$sprintPath/tests/measure.cjs" baseline detailed 1
node "$sprintPath/tests/measure.cjs" baseline automatic 1
node "$sprintPath/tests/measure.cjs" after detailed 1
node "$sprintPath/tests/measure.cjs" after automatic 1
node "$sprintPath/summarize-performance.cjs"
```

Chrome 腳本在 `browser-tests/`，測試服務以 ready／first-settled／second-opened 的原合法 checkpoint 啟動，不更改正式模型。重跑會寫本候選自己的證據。

Preservation、容量、產品修改 SHA 清單分別見 `evidence/preservation.json`、`evidence/capacity.json`、`evidence/manifest.json`。原候選、0.4-C 真人數 0、既有 Git 狀態及 32 worktree metadata 受保護；歷史 refs 阻擋不清除，新漂移獨立記錄。驗證後關閉實際 Chrome 並清理可重建 profile／暫存 slot，保留正式壓縮證據。

最終核對：僅 6 個產品檔修改／新增，290 個封存權威檔及 7,251 個原交付檔雜湊不變；本候選約 26.83 MiB，其中產品約 4.68 MiB、量測與證據約 22.08 MiB。已移除約 60 MiB 的 Chrome／測試暫存，沒有新增 refs 漂移。

完成後停止；不開始第三次接管、資訊架構、Match Director、完整物理或下一 Sprint。
