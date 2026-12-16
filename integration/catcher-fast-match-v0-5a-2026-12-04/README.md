# Fast Match Runtime 0.5-A

<!-- FINAL_STATUS -->
**正確性與安全驗收通過；本次仍有逐球樣本超過 5 秒，效能目標未通過。**

受保護內容與使用者分支未變；Git 管理參照存在跨回合差異，原本要求所有 refs 相等的嚴格 Gate 未通過，詳見保護紀錄。

Runtime SHA-256：`b2bffd98c23f434fce2f329cb06f3986e96e36204dc7346d999b1541216953f2`。
<!-- END_FINAL_STATUS -->

本輪接續 2026-12-04 的隔離候選，於 2026-12-05 完成存檔驗證修正與驗收收尾。基線為 0.4-H；第一與第二詳細打席使用共用的私有 match／Source handle、增量事件交易及 Record certificate，通過正式 Native、RNG、Runner、Scoring／Record 檢查後才提交。完整契約見 [ARCHITECTURE.md](ARCHITECTURE.md)。

支援範圍沿用五種終結：四壞、三振、中外野飛球接殺、游擊滾地傳一壘，以及空壘零出局的自然安打。只支援兩段詳細打席；後續由既有自動模擬完成比賽。

## 本次修正與驗證

中斷時的 `save-safety` 測試發現，第二詳細打席的 `active` 容器允許額外欄位。現在只接納 `source`、`state`、`openingCommand`，且開場命令必須等於第一筆正式事件的 request。補測涵蓋額外 `trusted` 欄位、未知欄位、缺失及偽造開場命令；即使重新計算存檔 checksum 也必須拒絕，既有 committed Save 保持原樣。這些欄位先前沒有授予 Runtime capability；修正明確收緊序列化資料的接納契約。

修正前的完整結果已複製至 `evidence/development/pre-active-schema-fix/`。根目錄的 `evidence/save-safety-error.json` 也保留先前失敗及舊 digest，不能當作新版驗收結果。新版結果以 [save-safety.json](evidence/save-safety.json) 與 [acceptance.json](evidence/acceptance.json) 為準。

Native 原始碼、底層引擎公式、Single／Groundout／BIP Runner Owner 及畫面程式保留原始 bytes。Native Producer 的唯一差異是從已 admission 的 manifest 核對來源 SHA 後載入相同 VM 原始碼。變更與逐檔 SHA 見 [manifest.json](evidence/manifest.json)。

## 延遲量測

<!-- PC_TIMING_TABLE -->
| 路徑 | 條件 | H P95 秒 | A P95 秒 | A ≤5 秒／樣本 |
|---|---|---:|---:|---:|
| ordinary | warm | 4.512 | 1.875 | 3/3 |
| ordinary | cold | 5.054 | 1.928 | 3/3 |
| groundout | warm | 10.500 | 4.060 | 3/3 |
| groundout | cold | 10.588 | 3.966 | 3/3 |
| single | warm | 7.744 | 2.899 | 3/3 |
| single | cold | 7.886 | 2.855 | 3/3 |
| second | warm | 14.815 | 2.603 | 9/9 |
| second | cold | 14.659 | 2.415 | 9/9 |
<!-- END_PC_TIMING_TABLE -->

每個路徑與條件各做三次獨立 process 的 H/A 配對。第二打席每次連續三球，按每球計算，並保留各位置的 P95。warm 在計時前完成完整 admission 及一次 `getView`；cold 在完整 Save admission 後開始計時，包含第一個 view projection。初始化／恢復耗時與 CPU、整段 wall time、恢復加投球均另外保存，不能以逐球數值代表進場時間。

第二打席各自使用該 Runtime 新建的 canonical Source，未將舊 G Source 的匯入效能視為 A 的熱路徑。相同命令與 Native 事實的配對檢查見 [equality.json](evidence/equality.json)；原始量測及完整 Save／事件在 `evidence/measure/`、`evidence/proofs/`。

<!-- CHROME_TIMING_TABLE -->
| Chrome 路徑 | H P95 秒 | A P95 秒 | A ≤5 秒／樣本 |
|---|---:|---:|---:|
| ordinary | 5.618 | 2.905 | 3/3 |
| groundout | 11.229 | 5.271 | 0/3 |
| single | 8.713 | 4.185 | 3/3 |
| second | 16.623 | 4.261 | 9/9 |
<!-- END_CHROME_TIMING_TABLE -->

Chrome 使用本機實際安裝的 Google Chrome，保留預設動畫。由真正按下確認，直到正式 review 與 public-detail DOM 改變、`ready`／`observationReady` 均成立、可見且可用的下一步控制項出現，再經兩個 animation frame。DOM-only、HTTP 與控制項 ready 各自保留。第一打席 Terminal 包含正式 Handoff；第二打席交還及停止於下一個自動步驟的時間另列。Chrome 每條路徑各三次，原件與代表截圖在 `evidence/chrome/`。

P95 採 nearest-rank。有限樣本通過只能表示本次樣本符合門檻，不能證明母體 95% 保證；真人測試人數為 **0**。完整數值與判定見 [performance.json](evidence/performance.json)。

本次 PC 的 A 共 **36/36 球**在 5 秒內；Chrome 的 A 為 **15/18 球**。未過的是 Groundout 三組：`5,270.9 / 5,047.8 / 5,022.4 ms`。其正式結果 DOM 已於 `4,608.2 / 4,389.4 / 4,360.8 ms` 出現，但原門檻包含控制項恢復可用，不能改用 DOM-only 時間宣稱通過。

[chrome-boundary.json](evidence/chrome-boundary.json) 保留同一瀏覽器時鐘的分段：A Groundout 的 PCSession 提交為 **3.45–3.66 秒**，HTTP 完成後約 **0.72 秒**到正式 DOM，再約 **0.66 秒**到可操作。PCSession 包含 Native、驗證、Runner、Record／Scoring、Handoff 與 DTO，這不是 Native Producer 單獨耗時，也不能據此斷言某個 Owner 是唯一瓶頸。下一輪的定向量測入口是這條 Groundout 提交／回應／畫面階段邊界；本輪未修改既有動畫或降低量測門檻。

原 0.4-H 第二打席 warm 第 2 次準備曾耗時 `12,732,944.1965 ms`（約 3.54 小時），原因未確認。該紀錄與原始檔保留，仍是獨立可靠性風險，沒有歸因於 Native CPU 或因本次較快便視為消失。

本輪另有一次 Chrome H-Single 準備停滯：已觀察等待至少 **196.4 秒**，當時頁面仍為空白、沒有送出投球、未取得實際 Native counter。原始 `PREPARING` 檔與 [診斷紀錄](evidence/development/chrome-preparation-stall/diagnostic.json) 原樣保存，原因未確認。僅在測試案例切換時加入舊測試伺服器連線清理與 phase 紀錄，重啟本輪診斷程序後接續量測；這不構成修正歷史 3.54 小時異常的證明，也不計為成功的準備樣本。

H 第二打席首組另超過工具 **120 秒回傳上限**，但原案例實際完成三球、交還與一個自動步驟，報告已保存。檢查確認三個不同提交各一次，直接保留該次 [原始報告](evidence/chrome/H-second-1.json)，沒有重送投球；[transport 紀錄](evidence/development/chrome-preparation-stall/H-second-1-transport-timeout.json) 另列。後續第二打席透過既有 `__a5Prepared` hook 將準備與瀏覽器操作拆成兩次工具呼叫，產品計時與行為不變。

## 正確性、失敗安全與版本

驗收包含所有 Native event／state、draws 與 cursor、Runner、全體球員統計、GameRecord totals／inningLines、Scoring 分類／規則／trace、正式 receipts。不同版本的 Source／command／window／provenance digest 在期望比較物件中明確重綁，原始存檔不改寫、不重新封 checksum。Chrome 各自產生的命令 UUID 另行重綁；Native physical-truth 中的 admission payload hash，先以各自固定 checkpoint 與實際 UI 提交重建驗證後才重綁。完整配對結果見 [chrome-equality.json](evidence/chrome-equality.json)。

- [terminal-regression.json](evidence/terminal-regression.json)、[single.json](evidence/single.json)：五種既有終結，Single 保留 18 筆 transcript 及正式安打統計。
- [canonical.json](evidence/canonical.json)：兩段詳細打席、後續自動模擬、正式 3：2 再見與 cursor 122；終局及第三次接管拒絕。
- [atomicity.json](evidence/atomicity.json)、[second-atomicity.json](evidence/second-atomicity.json)：第一、第二打席中斷回滾、同命令重試沿用已產生 Native candidate、重複 receipt 完全相同，Handoff 不重套 Scoring／RNG。
- [handle-safety.json](evidence/handle-safety.json)、[integrity-safety.json](evidence/integrity-safety.json)：foreign／stale／序列化 capability 拒絕、Record certificate 綁定、resident／延遲載入／VM SHA 與完整稽核。
- [save-safety.json](evidence/save-safety.json)：八個 committed 邊界冷恢復、checksum 重封篡改拒絕，以及 H／G／E.1／F 明確匯入與舊內層 bytes、Source 身分不變。

新 Save 外層為 `professional-fast-match-session/0.5-A`，第一打席為 `professional-fast-match-first-session/0.5-A`。handle、permit、trusted flag 均不存入 Save；冷恢復重新完整驗證。舊版本使用原 Owner 明確匯入，不能直接以新格式恢復，也不能升格成新的 fast Source。

失敗後重用 Native candidate 只保證同一 process、同一 committed object 及完全相同命令；沒有新增未提交 candidate 的持久化 journal。斷電只保證恢復已保存的 committed 邊界。

## 重現與保護

從工作區根目錄執行：

```powershell
$fast = 'integration/catcher-fast-match-v0-5a-2026-12-04'
node "$fast/tests/single.cjs"
node "$fast/tests/run-functional.cjs"
node "$fast/tests/second-atomicity.cjs"
node "$fast/tests/run-pairs.cjs"
node "$fast/tests/compare.cjs"
node "$fast/tests/chrome-compare.cjs"
node "$fast/tests/chrome-boundary.cjs"
node "$fast/tests/summarize.cjs"
node "$fast/preservation.cjs"
node "$fast/finish.cjs"
```

`run-pairs.cjs` 保留相同 digest 的既有量測。需要重測時，直接呼叫 `measure.cjs A ordinary warm 新標籤`，不要覆寫既有樣本。`summarize.cjs` 需要完整 PC 及 Chrome 配對；Chrome 診斷服務為 `tests/chrome-server.cjs`，僅使用 loopback 6685／6485，slot／profile 寫入本目錄 `.local/`，交付前關閉服務。

原 F／G／H、原測試入口與 P01/free-01 保留；本輪沒有 Git 寫入命令。1,403 個受保護檔案、HEAD、使用者分支、既有 diff／status 與 32 個工作樹 metadata 均與原快照相同。跨回合觀察到三筆 `refs/codex/...` 管理參照差異，因此原本「所有 refs 完全相同」的嚴格 Gate 仍記為 **FAIL_CROSS_TURN_REF_EQUALITY**，不能聲稱全部 Git metadata 未變。差異來源未確認，未回填或改寫 Git。

保護內容通過與行政參照差異分別記錄於 [preservation-after.json](evidence/preservation-after.json)。檔案容量與交付 SHA 見 [capacity.json](evidence/capacity.json)、[delivery.json](evidence/delivery.json)。
