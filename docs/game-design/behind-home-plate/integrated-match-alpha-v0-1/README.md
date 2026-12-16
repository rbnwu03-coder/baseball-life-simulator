# Integrated Match Experience Alpha v0.1

**PARTIAL PASS — PLAYTEST WITH LIMITATIONS**。這是《在本壘板的後方》Stage 1＋Stage 2 的整合工程候選，已實際完成賽前、兩段合法詳細配球、觀戰、自動比賽、正式終場、賽後與下一場入口。工程驗證不代表真人趣味已通過。

在隔離工作樹根目錄雙擊 `Start-Alpha.cmd`，或執行：

```powershell
node alpha/server.cjs
```

Ready 後以 Chrome 開啟 **http://127.0.0.1:4301/**。若網址已能開啟，直接使用，不必再開第二個服務。現有環境以 Node 24.19.0 驗證，不需要 npm install。`node alpha/server.cjs --check` 只核對來源，不開比賽。Ctrl+C 關閉服務。

工作樹：`E:/meng/baseball_life_sim_semirefactor/.worktrees/bhp-integrated-match-alpha-v0-1/`。分支：`feat/bhp-integrated-match-experience-alpha-v0-1`。原工作區、高中主篇與既有候選保留。

## 先試什麼

開始比賽 → 進入配球 → 選速球或滑球 → 選九宮格方向 → 送出 → 看正式結果與護腕紀錄 → 自動觀戰 → 合法窗口接管 → 返回觀戰 → 正式終場 → 賽後報告 → 下一場測試。

護腕與休息區從場景左右熱點開啟。筆記是私人推論，沒有控球加成。角色互動另由「人物互動排練 · PROTOTYPE」開啟，與正式比賽分離。完整操作見 [PLAYTEST-GUIDE.md](PLAYTEST-GUIDE.md)。

## 範圍與限制

| 標示 | 本版內容 |
|---|---|
| LIVE | 正式 Native／Scoring 配球與結算、公開觀察與歷史、兩段合法詳細打席、自動觀戰、正式終場與 GameRecord、原 Owner 存讀；私人筆記已保存接線 |
| FIXTURE | 原已 admission 的測試 World、先發名單、能力、江越速球／滑球與右打九方向來源；不是正式聯盟資料 |
| PROTOTYPE | 教練命令、建議、隊友觀察、傳聞、順從／上丘說服；明示受控劇本與獨立排練筆記 |
| BLOCKED | 正式球探與預設假說來源、完整動態打者策略、正式搖頭／說服、第二名手動投手來源、左打目標 consumer、公開投手更換流程 |
| DEFERRED | 帶外八區、D14 正式接管費用、Stage 3、聯盟建制、職涯、正式美術與外部公開測試 |

目前沿用最多兩段詳細打席與既有右打／空壘等 admission 限制。支援四壞、三振、飛球接殺、游擊滾地出局與受限自然一壘安打；未 admission 的自然終結會停止並保留局面，不替換結果。自動比賽沒有補造逐球與守備細節。左打可以正式觀戰，但不可手動送出尚未核准的位置。

冷讀仍慢：本輪跨 Node 程序 UI 載入觀測 46.052 秒，第二詳細打席進行中載入 24.894 秒。它們是實際樣本，不是 P95，也不宣稱達成舊 0.5-D 的 5／15 秒目標。手動接管亦可能超過 30 秒。這仍會影響試玩節奏。

創作者資料在 `.alpha/creator/`；技術驗收資料在 `.alpha/play/`、`.alpha/test-*` 等其他目錄，均不進 Git。正常啟動不自動載入驗收結果。存檔在本機，沒有雲端、聯盟或跨場生涯寫回。

## 交付導覽

- [Implementation Matrix](IMPLEMENTATION-MATRIX.md)：沿用、接線、實作、原型與缺口。
- [施工報告](DELIVERY-REPORT.md)：基線、來源與權責。
- [驗收報告](VERIFICATION-REPORT.md)：實際 PASS／FAIL／SKIP。
- [試玩指南](PLAYTEST-GUIDE.md)：繁體中文操作與五個體驗重點。
- [待決事項](OPEN-DESIGN-DECISIONS.md)：D13、D14、D19 與球探權限。
- [畫面證據索引](EVIDENCE-INDEX.md)：實際畫面、LIVE／FIXTURE／PROTOTYPE 分類。

本輪到 Alpha 交付停止。沒有 push、merge 或進入 Stage 3。
