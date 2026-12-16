# Sprint 5.0C-Z — Genuine Target Zone Calling

2026-11-28（Asia/Taipei）。**整體 PARTIAL：功能 Gate Z0–Z8 PASS；Z9 因 capture refs 差異未通過嚴格保護條件。**

九格的「打者相對方向要求」已接通真 Native：選球種、選方向、選 challenge／expand 後一次提交，Tactical 產生正式接納 tuple，再由原位置 resolver 產生實投。下一球前可查看要求、接納、實投與結果。

**這不是九種精準落點控制。** 支援九種高／中／低 × 內／中／外 tuple；分類帶仍由原 accepted class 決定，不保證好球或每個方向產生不同實投。本輪相同 realization 下有九種接納 tuple、六種實投分類位置，未把合流結果宣稱為九種獨立物理落點。

正式入口（Repository 根目錄）：

```powershell
node integration/professional-target-zone-s5-0c-z-2026-11-28/candidate/zone-server.cjs
```

Live：**http://127.0.0.1:4182/**；Preview：**http://127.0.0.1:4182/preview**。複本中的舊 server／ui-server／type-server 為基線對照，不是本輪位置入口。

- 中央九格可滑鼠選擇；Tab 抵達目前格，方向鍵移動選擇，格子上的 Enter 只選擇、不投球。所選方向有亮框與標記。
- 球種與意圖保留獨立控制：舞台 1／2 選戰術、3／4 選球種，確認按鈕或舞台 Enter 正式提交。送出前可改草稿；已提交投球不能假取消。
- RHB 介面依本輪表格定義左欄內角、右欄外角；這是 UI 慣例，不是從人物美術或 Native x/y 還原。未驗證 L／S 站位不套用。
- 復盤預設收合，展開可比較要求／接納／實投；展開時暫隱中央選格避免壓縮舞台後遮住局勢。收合即可繼續選擇。護腕仍為 Drawer，休息區仍為未接通來源 Sheet。

| Gate | 結果 | 證據 |
| --- | --- | --- |
| Z0 Source Readiness | PASS | [有界來源核對](Z0-SOURCE-READINESS.md)、[helper／站位證據](evidence/z0-source.json) |
| Z1 Command Admission | PASS | [25 項非法／過期拒絕](evidence/zone-native.json) |
| Z2 Genuine Consumption | PASS（離散方向） | [九個真 Native 接納與 realization](evidence/zone-native.json) |
| Z3 Requested／Accepted／Executed | PASS | [Chrome 正式因果事件](evidence/chrome-evidence.json) |
| Z4 Typed Compatibility | PASS | [四種獨立組合](evidence/zone-native.json)、[無 target Typed 比對](evidence/zone-type-compat.json) |
| Z5 Legacy Regression | PASS | [原六球完整回歸](evidence/tests-native-regression.json)、[新版本六球](evidence/zone-auto-compat.json) |
| Z6 Determinism／Cold Resume | PASS | [兩個新版本獨立程序](evidence/zone-cold.json) |
| Z7 Observation | PASS | [唯讀與舊窗口](evidence/zone-observation.json)、[Preview 隔離](evidence/preview/smoke.json) |
| Z8 Chrome | PASS | [720p／1080p 實際操作及 Native 事件](evidence/chrome-evidence.json) |
| Z9 Preservation | BLOCKED_REF_DRIFT | [精確 before／after 核對](evidence/protection.json) |

代表性實際截圖：

| 畫面 | 1280×720 | 1920×1080 |
| --- | --- | --- |
| 要求高內角 | [畫面](evidence/browser-720/01-request-high-inside.png) | [畫面](evidence/browser-1080/01-request-high-inside.png) |
| 要求／接納／實投差異 | [復盤](evidence/browser-720/03-request-accepted-executed.png) | [復盤](evidence/browser-1080/03-request-accepted-executed.png) |
| 下一球前正式歷史 | [護腕](evidence/browser-720/08-wrist-both-targets.png) | [護腕](evidence/browser-1080/08-wrist-both-targets.png) |
| 下一個決策窗口 | [畫面](evidence/browser-720/06-next-pitch-review.png) | [畫面](evidence/browser-1080/06-next-pitch-review.png) |

完整資料契約與精度見 [TARGET-CONTRACT.md](TARGET-CONTRACT.md)；測試、cold resume、修改與保護結果見 [VALIDATION.md](VALIDATION.md)。[精確 anchors](evidence/source-anchors.json)、[Runtime digest](evidence/runtime-digests.json)、[修改清單](evidence/implementation.json)、[全部交付檔案 SHA](evidence/delivery-manifest.json)可核對。

2083 份保護檔案及 32 工作樹的 HEAD／index／status／登記與原混合修改均維持一致；但開工與接續後的 `refs/codex/turn-diffs/captures` 有一筆移除、一筆新增，原因未證實，未執行任何 refs 還原或清理。因此不宣告整體 Sprint PASS。

仍限既有江越／athlete-beta、RHB、TEST_ONLY 空壘首打席，productionEligible=false。驗收服務已停止；未新增外環八區、物理、判讀加成、搖頭或新劇情，未開始下一個 Sprint。
