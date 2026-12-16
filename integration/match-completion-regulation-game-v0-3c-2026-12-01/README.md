# Match Completion Sprint 0.3-C — Full Regulation Game Vertical Slice

**Gate 1–5 通過；整體為 `PARTIAL_REF_DRIFT`，Gate 6 的 refs 保護仍標記差異，詳見 [verification.json](evidence/verification.json)。** 本輪從 `match-completion-full-inning-v0-3b-2026-12-01` 複製 328 份產品檔案，建立獨立候選。seed 2 從真正詳細捕手配球、正式 Detailed → Compressed Handoff，經原 resolver 與生命週期自然完成九局，山城隼以 3：1 勝海嶼潮汐。全場為 1 個詳細 PA、89 個後續壓縮 PA、18 個半局命令，共 107 筆後續正式命令。首個詳細 SS→1B Groundout 的原始 Native 事件與 draws 與 0.3-B 全等；勝負來自正式執行結果。

本輪只補詳細打席交接後的正式完賽接納、全場有界操作及賽果顯示。正式規則、Native 投球／守備、能力／物理、RNG 抽樣順序與 Official Scoring 沿用原 owners。沒有第二套 Match Engine、假逐球紀錄或職涯結算。

## Gate 與證據

| Gate | 驗收範圍／證據 |
|---|---|
| 1 Regulation Rules | [正式完賽契約](GAME-FINALIZATION-CONTRACT.md)；`tests/rules.cjs` 的 17 個規則條件單元案例已通過。單元 fixture 不代表自然比賽或合法 Save。 |
| 2 Natural Full Game | `tests/full-game.cjs`：seed 2 真實首個詳細 PA、107 筆後續正式命令、receipt 與完整時間序皆通過，正式比分 3：1；詳見 `evidence/native-result.json`。 |
| 3 Official Record | 正式 GameRecord、Final Result、逐局得分、run／R／RBI／ER 與 Scoring 對帳通過，無未決判分；完整 gzip 與 SHA 索引保留。 |
| 4 Atomicity／Save | detail-settled、pending-scoring、midgame、late-inning、prefinal、final 六個獨立冷恢復通過，JSON 全等，無 Native／RNG 重執行。6 種錯誤命令、5 個中斷點與 post-final 新命令鎖定通過；重新封存校驗碼的錯誤統計／賽果亦被拒絕。 |
| 5 Player Flow／Regression | 自然保送／三振／CF 接殺及四組 Typed／Target 回歸通過。Chrome/158 的 1280×720／1920×1080 均完成真正首個 Native PA、球路歷史鍵盤唯讀、進攻顯示、停止／中局存讀檔、正式完賽與最終存讀檔；終場面板與球隊統計完整可見，無頁面溢出或 page error。 |
| 6 Preservation／Cost | 5,934 份原檔、32 組 worktree metadata 與 tracked／staged／HEAD／index 不變。refs 相對本輪起點新增 1 個 turn-diffs capture，未刪除；原因 UNVERIFIED，ref 保護標記 `BLOCKED_REF_DRIFT`。清理與分類容量見機器摘要。 |

本輪開始前已捕捉 5,934 份具名保護範圍原檔及 32 個 worktree metadata，另記錄 tracked／staged／HEAD／index／refs。保護範圍不宣稱涵蓋所有 worktree 內容或瞬時 refs 操作。歷史 Z9、D.2-C Gate 9 及 0.3-B 的 refs 漂移保持其原記錄及未確認原因；本輪若另有漂移，獨立列出，不還原 refs 或改寫歷史判定。

## 玩家流程

玩家先操作原詳細配球，查看正式結果與真實球路歷史，再按「繼續模擬」逐筆提交下一 PA／正式換邊。新增「連續模擬至完賽」仍依序呼叫同一 `continueMatch`；停止會等目前命令完成後停在正式邊界，之後可保存。連線回應未確認時，保留原 requestId／token，由「重試相同比賽步驟」取回原 receipt。

雙尺寸 Chrome 各遇一次暫時 HTTP 中斷，均以相同請求恢復且未重複提交；原因維持 UNVERIFIED。中局與完賽存檔 gzip 及 SHA 均已保留，冷載入 JSON 全等，沒有新增 Native 投球或 flow PA。兩種尺寸均完成正式全場流程；refs 保護差異另列於 Gate 6。

進攻半局顯示隊友攻擊摘要。正式完賽顯示最終比分、正式勝隊、各局得分及球隊 R／H／E，並停止一般打席命令。UI 驗證標記：`#simulate-game`、`#stop-simulation`、`#retry-continuation`、`#game-final-summary`、`#final-line-score`；`body[data-simulation]` 區分 running／stopping／stopped／awaiting-retry／complete。壓縮結果不加入詳細投球歷史。

## 重現

從 repository root 執行：

```text
node integration/match-completion-regulation-game-v0-3c-2026-12-01/tests/rules.cjs
node integration/match-completion-regulation-game-v0-3c-2026-12-01/tests/full-game.cjs
node integration/match-completion-regulation-game-v0-3c-2026-12-01/tests/cold.cjs detail-settled
node integration/match-completion-regulation-game-v0-3c-2026-12-01/tests/cold.cjs pending-scoring
node integration/match-completion-regulation-game-v0-3c-2026-12-01/tests/cold.cjs midgame
node integration/match-completion-regulation-game-v0-3c-2026-12-01/tests/cold.cjs late-inning
node integration/match-completion-regulation-game-v0-3c-2026-12-01/tests/cold.cjs prefinal
node integration/match-completion-regulation-game-v0-3c-2026-12-01/tests/cold.cjs final
node integration/match-completion-regulation-game-v0-3c-2026-12-01/tests/regression.cjs
```

若全場驗證程序中斷，可從具名正式 checkpoint 接續，例如：

```text
node integration/match-completion-regulation-game-v0-3c-2026-12-01/tests/full-game.cjs --resume prefinal
```

續跑先由原 Host 驗證並還原完整 Save，核對既有命令、receipt、狀態摘要及正式事件 ledger；已提交命令只取回原 receipt，不重抽 RNG 或重做詳細投球。舊時間序由保存的 expectedState、receipt 的 stateAfterDigest 與原事件重建；續跑起點另保留為 `resume-start.json.gz`，即使 `prefinal` 隨正式進度更新也能核對原輸入。`native-result.json` 的 `resume` 記錄來源與核對範圍，`telemetry` 只代表續跑程序，不冒充中斷前的計數。

本次續跑從已提交 101 筆命令的九局上三出局存檔接續，補完最後 6 筆命令。其原始輸入保留於 `resume-start.json.gz`；目前 `prefinal.json.gz` 則是九局下三出局、緊接正式終場命令之前的存檔。

互動產品：`node integration/match-completion-regulation-game-v0-3c-2026-12-01/candidate/bip-server.cjs`，開啟輸出的本機網址。Chrome 使用本輪 `browser-tests/server.cjs` 的獨立測試服務與 `00-launch.js`、`01-open.js`、`02-step.js`、`03-results.js`、`04-close.js`；PENDING 表示既有請求仍在執行，不另送新詳細投球。測試服務從本輪正式零投球 checkpoint 恢復 World，頁面首球仍走真正 Native；產品入口維持原 TEST_ONLY 初始化。

完整 Save／record 以 gzip 無損保留；`tests/checkpoints.cjs` 解壓後交正式 Host。Chrome 驗收後先關閉本輪瀏覽器與服務，保存完整結果 JSON，再執行本輪 `cleanup.cjs` 及 `finalize.cjs`。所有必要輸入／輸出、Save、截圖及 SHA 驗證保留後，只清理本輪 `browser-tests/.tmp` 可重建 profile／slot；清理前後 bytes 與最終產品／測試證據／截圖／文件分類容量由機器摘要記錄。舊 evidence 不移動、不刪除、不上傳。

## 規則限制與停止

已捕捉賽制為 `professionalRegulationNineNoDhV1`：九局、無 DH、客上主下，支援九上主隊領先省略九下、九下致勝分及正常九局完賽。每半局最多 32 PA，包含第一個詳細 PA；詳細 PA 結算後最多 593 次自動命令，延長賽安全上限 0。達界限保留正式局面，不補出局、得分或指定勝負。

DTO 的既有欄位 `automaticPAByHalf` 是本輪安全計數 map，實際計入各半局全部 PA，第一局上包含首個詳細 PA；純量 `automaticPA` 則只計後續壓縮 PA，不能將兩者重複相加。目前冷恢復支援同版本、同 Runtime pin 的正式 Save；不宣稱可遷移 0.3-B 格式。

目前每一步完整執行 Source、snapshot 與 record 的嚴格驗證，自動步進較慢。連續操作仍逐筆經正式 owners；本輪沒有做效能優化，也不宣稱效能改善。

九下三出局同分會在 `EXTRA_OR_TIE_POLICY_UNRESOLVED` 停為 `SOURCE_BLOCKED`；目前沒有授權延長賽／和局政策，不自行進入十局或寫成和局賽果。正式 GameRecord Final Result 不包含 World／職涯入帳：原 `WORLD_RESULT_SETTLEMENT_NOT_IMPLEMENTED` 邊界保留。這是完整比賽生命週期驗證，不代表捕手策略或棒球模型已完成最終校準。

本輪交付完成並停止；未啟動下一 Sprint、多打席手動接管或職涯結算。Gate 6 的 refs 差異維持原始記錄，未為取得通過而改寫或還原 Git refs。
