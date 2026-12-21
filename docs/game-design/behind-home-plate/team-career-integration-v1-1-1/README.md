# Team & Career Integration v1.1.1

## 入口

```powershell
Set-Location E:\meng\baseball_life_sim_semirefactor\.worktrees\bhp-integrated-match-alpha-v0-1
node alpha/server.cjs --port 4302
```

- 正常試玩：`http://127.0.0.1:4302/series`
- 歷史兩段試玩：`http://127.0.0.1:4302/classic`
- 新職涯使用隔離目錄及 v3 檔名，不讀寫創作者既有進度。

## 本輪修正

- 固定四隊 roster 與互斥 playerId；林衡與潮汐固定隊員不因主客場而改隊。
- 賽前先發鎖定；賽前投手換人介面已移除。
- 中局換投只允許我方守備、空壘且非進行中 PA；繼承跑者仍拒絕。
- 替補捕手僅為賽前會談，不改正式 C/參與者。
- 投手慣用手使用 canonical handedness；未知 repertoire 不 fallback。
- 交易在正式投影成功後才寫入，並保留 checksum、v2/v3 隔離與重送語義。

## 限制

- 繼承跑者責任、ERA/勝敗投分類仍未實作。
- 搖頭、說服、D14 接管成本與 D19 動態打者策略仍待決。
- 官方帶外區 authority 尚未接通，校準報告只列實際區帶分類，不宣稱帶外率。
- P95、效能量測與音訊驗收未執行。
