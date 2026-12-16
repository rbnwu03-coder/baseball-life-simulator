# 實際畫面與驗證索引

以下是本輪實際 Chrome 操作畫面。LIVE 指正式 Owner 接線；初始球員來源均仍為 FIXTURE。角色排練另標 PROTOTYPE。部分相同畫面同時證明單球與 PA 結束，不重複製造截圖。

| 要求 | 代表畫面 | 分類 |
|---|---|---|
| 1 賽前 | [初始賽前](evidence/01-pregame-720.png)；最終 creator profile 的 `creator-pregame-720.png` | LIVE 入口＋FIXTURE 先發 |
| 2 自動／觀戰 | [隊友進攻](evidence/02-spectator-offense-720.png)；[最後版觀戰](evidence/05-left-batter-final-720.png) | LIVE，只消費正式結果 |
| 3 關鍵／合法窗口 | [首次](evidence/03-key-window-720.png)、[二局上窗口](evidence/03-later-key-window-720.png) | LIVE 來源限制內 |
| 4 主要配球 | [720p](evidence/final-04-calling-720.png)、[1080p](evidence/final-04-calling-1080.png) | LIVE；兩合法球種＋九方向 |
| 5 左右與內外角 | 右打見主要配球；左打 [720p](evidence/05-left-batter-final-720.png)／[1080p](evidence/05-left-batter-final-1080.png) | LHB 為正式觀戰，**不是 LHB calling PASS** |
| 6 護腕 | [已提交投球](evidence/final-06-wristband-committed-720.png)、[第二次接管的人物歷史](evidence/06-second-person-history-720.png) | LIVE 公開觀察／正式 person ID 歷史 |
| 7 假說修改 | [私人假說](evidence/final-07-hypothesis-720.png) | 私人 journal，不是世界事實 |
| 8 休息區 | [正式入口缺來源](evidence/final-08-dugout-live-720.png)、[四類受控訊息](evidence/final-09-negotiation-prototype-720.png) | 正式入口＋明示 PROTOTYPE |
| 9 投捕協商 | [順從／上丘入口](evidence/final-09-negotiation-prototype-720.png)、[上丘分支](evidence/final-09-negotiation-persuade-prototype-720.png) | PROTOTYPE，未送 Native 投球 |
| 10 Execution | [詳細投球](evidence/final-10-execution-720.png)、[正式自動事件漫畫](evidence/10-automatic-manga-720.png) | 正式結果成立後呈現 |
| 11 單球回饋 | [第一球及 PA 終結](evidence/final-11-result-and-terminal-720.png) | LIVE |
| 12 PA 終結 | [第二段三振](evidence/12-second-terminal-720.png) | LIVE |
| 13 返回自動 | [交還後](evidence/13-return-to-automatic-720.png) | LIVE |
| 14 正式終場 | [球場終場](evidence/14-official-final-720.png) | LIVE GameRecord |
| 15 賽後 | [720p](evidence/15-postgame-720.png)、[1080p](evidence/15-postgame-1080.png) | LIVE，每格已核對正式逐局資料 |

主要機讀證據：`package-a.json`、`native-contracts.json`、`browser-panels.json`、`browser-match.json`、`ui-command-replay.json`、`journal-safety.json`、`second-active-restore.json`、`presentation.json`、`automatic-manga.json`、`http.json`、`offline-retry.json`、`pause.json`。

`ui-final-save.json.gz` 保留實際 UI 完整正式 Save 與私人資料 envelope，供正常初始化後重播原命令。它不會被正常啟動器注入遊戲。`reference/` 是已視覺閱讀的原設計四頁，來源 hash／擷取關聯在 baseline。第一次失敗與修正前畫面保留，`final-*` 與最後版命名用於區別，沒有回填成成功測量。
