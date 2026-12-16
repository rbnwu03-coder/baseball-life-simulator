# 《在本壘板的後方》Sprint 5.0C-O

Catcher Observation & Evidence Foundation，2026-11-27（Asia/Taipei）。獨立職業捕手 RPG 的有界 Stage 1 切片：玩家可在真實 PC 配球畫面查閱本打席已發生、可追溯的投球事實，**不是猜中打者意圖的功能**。

2026-11-28 接續中斷成果完成驗收與交付。Gate 1–7 在下述核准單 PA 來源範圍均 PASS；Git 保護另保留中斷前後的 application-ref 差異，詳見末節。

本候選位於新隔離目錄，衍生自已驗證的 Perspective Grid 展示候選。準備時逐檔確認其非呈現檔案與原 5.0B.1 相同，才加入本輪 adapter。原 S4.7、5.0A.3、5.0B.1、Grid patch、5.0C-R 稽核、設計總綱與高中主篇均未修改。正式 Native Runtime digest 保持 `ab2ce2cc43d77ccf2f979b9ae0d24249c005883c27605b236b501c041efa33a2`。

## 啟動與最小 PC 切片

從 Repo 根目錄：

```powershell
node .\integration\professional-catcher-observation-s5-0c-o-2026-11-27\candidate\server.cjs
```

Chrome 開啟 **http://127.0.0.1:4176/**。配球維持原 challenge／expand、滑鼠、1／2／上下、Enter、Esc 跳過、重播、減少動畫及固定測試存讀檔。左側「上一顆球」旁新增 **打席觀察**：可看目前局勢、投捕打身分、已揭露投球歷史、上一球與每球 Native event／record reference。來源資訊可展開；缺少的球探、打者特性與細緻動作線索顯示尚未取得，不補造文字。

這是只讀觀察入口，不是完整戰術護腕。沒有球種／九宮格新選項、假說評分、完整球探、筆記、休息區訊號、動態隱藏打者策略、控球加成或任何 outcome override。舞台 SVG、幾何、角色、比分板與原 Director 保留；面板只覆於左側舞台，不覆蓋右側配球按鈕。

## Source → Consumer 與時間邊界

原 Native owner → 已原子提交的 `detailedEvents`／`GameRecord.professionalEvents`／receipt → 新 `projectObservation(state)` → PC Host 記名不可變窗口 → `getObservation({windowId})` → 觀察面板。

- 每份 DTO 帶 Match／PA／正式窗口、截至事件序號、來源 reference、主角防守捕手的公開權限與明列事實。初始 `detailedPAOpened` 是 sequence 0；六球 walk 包含 sequence 7 的 terminal settlement，不能把它誤當第七顆球。
- 每球來源和人物取該正式事件的 binding，不依現在畫面打者回填歷史。完成 PA 後，觀察仍指剛完成 PA 的打者，不混入已推進的下一位。
- `getObservation` 只讀指定已登記的固定快照；下一球提交後，舊窗口仍回同一內容。未知／未登記窗口明確拒絕，不 fallback 成最新資料。
- Native 先提交，既有 Director 才播放 execute／hold／reveal。伺服器公開的是**已提交**事實，沒有另建動畫授權 ledger；UI 在 reveal 前保留上一可見窗口，避免演出中把下一球放進上一球的觀察。
- 正常重新整理從當前已提交窗口重建相同 DTO。成功 load 清除未持久化的舊快取，重建當前窗口；不宣稱保存所有歷史快取或 durable FileStore。

契約與精確來源見 [OBSERVATION-CONTRACT.md](OBSERVATION-CONTRACT.md)／[source anchors](evidence/observation-source-anchors.json)。只沿 5.0C-R 已有 anchors 與必要 owner 讀取；graph／coverage 工具不可用，採 codebase-memory 的有界來源備援，未重新調查整個 Repo。

## 定向驗收與證據

Gate 1–7 的實際結果以 [verification.json](evidence/verification.json) 為準；沒有以 Node 測試冒充 Chrome 操作，沒有以純 helper／mock 事實冒充職業 consumer。

| Gate | 定向證據 |
| --- | --- |
| 1 — Source Authority | [契約與 source anchors](OBSERVATION-CONTRACT.md)、[逐欄來源核對](evidence/tests-observation-boundary.json)、[來源拒絕](evidence/tests-source-rejection.json) |
| 2 — Temporal Visibility | 初始、每球、closed 觀察；舊窗口及 UI execute／hold／reveal 證據，見 [Node boundary](evidence/tests-observation-boundary.json)／[Chrome](evidence/browser/smoke.json) |
| 3 — Hidden State Isolation | 精確遞迴白名單、private placeholder 隔離、授權拒絕；不含 RNG／recognition／approach／未來反應，見 [拒絕與隔離](evidence/tests-source-rejection.json) |
| 4 — Read-only & Idempotency | 重複讀取、無效 future／extra-field 請求、reload、reader keys／refresh／replay 不產生投球，完整 state／RNG／telemetry 不變 |
| 5 — Cold Resume | [獨立 Node 程序 JSON 恢復](evidence/tests-cold-resume.json)：0／1／3／6 球相同，restore 零重投；第 3 球恢復續投至末球相同。不是 durable FileStore 驗證 |
| 6 — Native Regression | [原 Grid 與新候選並排](evidence/tests-native-regression.json)：六 expand 自然 walk、完整 Native／Player／World／GameRecord／receipt／RNG／Session／Save bytes 全等；保留 challenge、重送及原拒絕邊界 |
| 7 — PC Usability Smoke | [Chrome 證據](evidence/browser/smoke.json)、[截圖](#代表性畫面)：1280×720、1920×1080，主按鈕可操作且不被面板遮蔽 |

測試範圍與重現入口見 [TEST-EVIDENCE.md](TEST-EVIDENCE.md)。未支援 terminal 的原提交嘗試仍可能自然計算一次後拒絕；正式 state／RNG 不安裝，嘗試 telemetry 與原 baseline 一致。這與觀察查詢的零 Native 呼叫要求分開驗證。

## 代表性畫面

| 畫面 | 1280×720 | 1920×1080 |
| --- | --- | --- |
| 有一球正式紀錄的下一決策窗口 | [截圖](evidence/browser/02-one-pitch-decision-720.png) | [截圖](evidence/browser/02-one-pitch-decision-1080.png) |
| 第二球後回顧上一球、比較歷史 | [截圖](evidence/browser/03-next-pitch-review-720.png) | [截圖](evidence/browser/03-next-pitch-review-1080.png) |
| 六球自然保送、完整已發生歷史 | [截圖](evidence/browser/04-completed-pa-720.png) | [截圖](evidence/browser/04-completed-pa-1080.png) |

## 未能取得與後續依賴

本輪沒有獲准公開的已知打者特性／scouting／細緻 late-swing 或 hard-contact 線索來源，不用私有 Tactical feedback、recognition 或心理填充。只提供已有安全投後 type、球速、RHB reference 的離散位置分類、出棒／未揮棒、結果及前後球數；不是精準軌跡或連續 K-Zone。

未來完整護腕、球探、個人筆記及休息區訊號，須各自 source／access／provenance／delivery owner；多 PA、其他 terminal、跨場歷史與有效 switch-hitter frame 仍有原缺口。球種 repertoire 與 request／accepted／executed、九宮格及動態 Hidden Batter Approach 不在本輪，沒有自動開工。

## 修改與保護

本輪只修改新候選 `host.cjs`、`server.cjs`、三個 public 檔，新增 `observation.cjs` 與本輪 tests／docs／evidence／驗收腳本。`candidate/runtime/`、fixture、store、原 Director／stage.svg 與其他複製來源保持原 bytes。精確分類與數量見 [implementation.json](evidence/implementation.json)。

[來源衍生與原檔 SHA](evidence/source-baseline.json)／[實際 patch](evidence/implementation.patch)／[Git 與來源保護](evidence/protection.json)／[交付清單](evidence/delivery-manifest.json)。保護採已知 949 個 prior-delivery／設計檔／原 tracked 修改的定向 hash，以及全部 32 工作樹 HEAD／狀態／登記／indexes，不重新掃描 174,704 個歷史檔案。

原 [protection-before.json](evidence/protection-before.json) 不覆寫。接續工作前已存在三筆 `refs/codex/turn-diffs` 差異（兩筆移除、一筆新增），見 [精確差異](evidence/interruption-ref-delta.json)／[接續前快照](evidence/protection-resume-before.json)。其外部原因未證實；本任務沒有寫入或恢復 refs。原 branch／tag refs 與其他 Git 狀態一致，接續施工前後的完整 refs 亦完全一致。保護報告因此標示 `PASS_WITH_RECORDED_PRE_RESUME_REF_DELTA`，不宣稱中斷全程所有 refs 都相同。

本輪功能限既有核准 TEST_ONLY／`productionEligible=false` 職業 owner 路徑；不宣稱一般職業生涯資料已就緒。未 commit、push、merge、stage、checkout、stash、reset，未建立 refs 或搬動／清理工作樹。驗收服務交付前停止；完成後不開始 Pitch Repertoire Foundation。
