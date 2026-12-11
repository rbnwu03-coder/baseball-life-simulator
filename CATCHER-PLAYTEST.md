# 《在本壘板的後方》

職業棒球聯盟背景的捕手配球試玩版本。此入口與本 repository 原有《棒球人生》高中生涯 RPG 分開；本備份分支不修改原 RPG 規則。

從 repository root 執行：

~~~powershell
node integration/catcher-matchup-context-iteration01-2026-12-11/playtest.cjs --check
node integration/catcher-matchup-context-iteration01-2026-12-11/playtest.cjs --participant DEV --run free-01
~~~

Ready 後以 Chrome 開啟 **http://127.0.0.1:4297/**。需要已安裝的 Node.js（使用內建模組；產品無需 npm install）。run 已存在時換用尚未使用的編號，不覆寫舊場次。結束時 Ctrl+C。

詳見 [目前版本](integration/catcher-matchup-context-iteration01-2026-12-11/README.md)、[備份範圍與驗證](docs/catcher-backup-2026-12-11/README.md)。
