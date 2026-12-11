# Playtest Iteration 01 — Matchup Context & Batter History

《在本壘板的後方》是職業聯盟背景的捕手配球遊戲。此公開備份以已驗收的 0.5-C 產品鏈為基線；0.5-D 效能候選不在正常試玩鏈中。

從 repository root 執行：

~~~powershell
node integration/catcher-matchup-context-iteration01-2026-12-11/playtest.cjs --check
node integration/catcher-matchup-context-iteration01-2026-12-11/playtest.cjs --participant DEV --run free-01
~~~

Ready 後開啟 **http://127.0.0.1:4297/**。只使用已安裝 Node.js 的內建模組。若此 run 已存在，改用 free-02 等新編號；若有此 clone 自己的合法 slot，可加 --resume，再於原 UI 按「載入」。未隨公開備份提供任何玩家或技術存檔。

投打慣用手、本場 PA／AB／H／BB／SO、目前打者先前正式打席與當前已提交投球都來自原 Owner。歷史按 person ID 連結正式 Ledger／GameRecord，當前投球再核對 paId。Compressed PA 僅呈現正式結果；資料缺失顯示未知。

正常鏈為：Iteration 01 → 0.5-B Commentary → 0.5-A.1 Director → 0.5-A Fast Match Runtime。相容 F／G／H 與較早 Runtime 的必要檔案仍依原相對路徑提供；不另外複製整個歷史候選或 evidence 庫。

- Runtime SHA-256：b2bffd98c23f434fce2f329cb06f3986e96e36204dc7346d999b1541216953f2
- Presentation SHA-256：ad7e34e2e7f4fcd0aeb194c6c8395776d47ed0d83175f5c66b2f71bb3501682a
- Save：professional-fast-match-session/0.5-A
- Slot：pc-catcher-fixed-json-slot/0.1

原限制仍適用：詳細接管採既有 RHB admission，只支援原已接通的終結；不支援的自然結果會由原 Owner 停止。完整比賽存檔恢復仍可能明顯等待。本備份沒有變更 Native、RNG、Runner／Scoring、Handoff 或 Save schema。

[來源稽核](SOURCE-AUDIT.md) 保留原說明；歷史私人測試／截圖／Save 不包含於本公開分支。[備份驗證](../../docs/catcher-backup-2026-12-11/README.md) 提供可重跑的 clone-local smoke。
