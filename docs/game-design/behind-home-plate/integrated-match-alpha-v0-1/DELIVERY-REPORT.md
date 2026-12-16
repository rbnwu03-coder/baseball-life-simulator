# 施工與整合結果

2026-12-16，Asia/Taipei。Overall：**PARTIAL PASS — PLAYTEST WITH LIMITATIONS**。可由同一個 PC 入口走到正式終場；人物互動及部分情報深度仍有來源與設計缺口。

## Baseline 與隔離

原工作區 `E:/meng/baseball_life_sim_semirefactor` 的分支為 `checkpoint/narrative-feedback-2026-10-28`，HEAD `33abdcb151d0a6becef640aab778a87ce3cbec68`。原五個 tracked 修改、staged diff 與既有 untracked 候選均保留。新工作樹與分支見 README，沒有把原混合工作區當作最新職業 Runtime。

採用已通過正常開局、五種 terminal 與兩段 detailed 的 **0.5-A Runtime**，digest：

`b2bffd98c23f434fce2f329cb06f3986e96e36204dc7346d999b1541216953f2`

原本 12 月 11 日 Iteration 01 的 matchup 投影、0.5-B commentary 與 0.5-A.1 Director 原樣沿用。0.5-D 是獨立的效能未達標候選，沒有直接取代本輪 Runtime。現存 `integration/` 清單沒有名為「Stage 1.1 LIVE」的可定位交付，因此沒有冒稱找到或採用該版本。

必要 Runtime 依賴閉包以原路徑、原 bytes 匯入新工作樹，manifest 可逐檔核對；這些是既有實作副本，不是新增一套 Match Engine。原始檔、來源 SHA、來源分支及 PDF hash 在 [baseline.json](evidence/baseline.json)。`.gitattributes` 保留受 pin 檔案的原始換行 bytes。四頁 PDF 使用已核驗來源 hash 的原始全頁 JPEG 擷取影像檢視；沒有把歷史文檔中的「未施工」當作當前功能結論。

結構探索依 codebase-memory 技能走有界 Verify 備援；本次沒有提供圖譜／coverage 工具，使用精確來源與呼叫點，不宣稱圖索引完整或全專案影響已窮盡。

## 施工包

| 包 | 成果 | 限制 |
|---|---|---|
| A | 新 Alpha session 生命週期、賽前／下一場、原 PC Owner 配球與自動命令、正式比賽報告、獨立私人 journal／存檔 envelope | 原兩段 detailed、RHB／局面與 terminal admission 限制保留；沒有職涯 World result 寫回 |
| B | 共用 HUD、Perspective Grid、左右打站位、平面九宮格、三種狀態、場景熱點、Drawer／Sheet／Dialog、手動與觀戰同一控制器；原逐球 Director＋已提交自動事件分鏡與回顧 | 簡化既有角色美術；沒有精準軌跡、揮棒時機等補造事實 |
| C | 江越兩球種與九方向真 consumer、要求／接納／實投／結果分列、公開觀察與 person ID 歷史、分類分布、私人假說與證據連結 | 合法球探缺來源；支持／抵觸由玩家標記；D19 未定；沒有假說加成或第二名手動投手來源 |
| D | 四類休息區訊息、可忽略回應、順從與上丘兩條受控分支、最初／最後方案與主導權；獨立排練記錄 | 全部 PROTOTYPE，不冒稱正式心理、信任費用、命令後果或搖頭觸發 |
| E | `Start-Alpha.cmd`／Node 單入口、完整內部遊玩、720p／1080p 實際操作、兩次接管、存讀與下一場 reset、交付文件及原始證據 | 只具有限制的創作者試玩準備；不是外部測試或趣味 PASS |

## 權責與資料鏈

```mermaid
flowchart LR
  UI[共用 PC 畫面] --> Session[Alpha 生命週期／去重]
  Session --> Owner[原 0.5-A PC Owner]
  Owner --> Native[原 Native／Runner／Scoring]
  Native --> Record[正式 Ledger／GameRecord]
  Record --> Read[原 Observation／Matchup／Commentary]
  Read --> UI
  UI --> Notes[獨立私人 Journal]
  Notes --> Envelope[Alpha Save Envelope]
  Owner --> Envelope
  UI --> Rehearsal[獨立人物排練]
```

新增程式主要在 `alpha/session.cjs`、`alpha/server.cjs`、`alpha/public/`。Session 委派原命令，沒有計算棒球結果。Report 唯讀取正式 GameRecord；場外角色與排練沒有回寫邊。Save 包含原固定 slot 的完整 bytes 與綁定的私人資料；讀取先由新的原 Owner 完整 admission，驗證 journal 的人物、事件與時間範圍後才安裝，失敗保留原 owner。跨 Load 的舊 cache receipt 不得安裝舊畫面。

## Alpha 工程設定

- 比賽沿原正常 `fixture.initialize({seed:2})` 建立，沒有 checkpoint 注入或賽果腳本。下一場是新的獨立測試 session，沒有職涯累積。
- Importance 是可回退的 Alpha 呈現設定：首次對決、得點圈、兩出局與後段接近比分產生提示；已提交的打席、得分與 gameEnd 控制 L2／L3 摘要。L0 不強迫動畫。
- 演出、重播、速度與略過只消費正式事件；新畫面 callback 有 operation ticket／Director run 取消保護；按住 Enter 及連點不另外產生投球。
- 舊 Runtime 的兩段上限是技術範圍，不是把 D14 的正式接管成本定案成「兩次免費」。
- D13 人物排練採明確劇本，沒有隨機觸發與信任公式。它的 localStorage key 與正式 journal／Save 分開。
- 新包只支援自己的 Alpha envelope；不把舊 A／D Save 升格為本包。歷史匯入仍由歷史 Owner 負責。

## 實際差異與已知缺口

本輪沒有完成所有原指令中的深度要求：只有一位投手有手動 repertoire 來源；左打目標、投手更換、球探預設假說與正式人物協商仍缺合法接線。既有不同投手的能力差異已驗，但不能因此宣稱多投手手動配球已完成。Stage 1 工程 Gate 因此為 PARTIAL。

Stage 2 在既有合法來源範圍已實際完成；它不是任意情境、任意終結或無限詳細接管的完整規則覆蓋。遇到未 admission 的終結仍 fail closed。沒有新增延長賽或更改原規則。正式終場在 Match／GameRecord owner 完成；本包不呼叫職涯 World result consumer。

跨程序 UI 載入觀測 46.052 秒，第二詳細打席活動窗口載入 24.894 秒，接管也曾超過測試工具預設 30 秒等待。沒有把工具超時當成 Native 失敗或重新送球。這些是待改善的等待與效能限制。

完整新程式與原樣匯入分開列在最終 diff 摘要。Package A checkpoint：`822e75a0`；後續 checkpoint 見 `evidence/checkpoints.json`。最終 HEAD 與乾淨狀態以交付回報及工作樹 Git log 為準。沒有 push／merge，沒有清理、reset 或操作原 stash。
