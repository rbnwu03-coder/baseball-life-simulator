# 《在本壘板的後方》Team & Career Integration v1.1

本輪保留 v1.0 未提交成果，補強投打校準、正式比賽換投、替補捕手人物因果、下一場及存檔隔離。

## 啟動

```powershell
Set-Location E:\meng\baseball_life_sim_semirefactor\.worktrees\bhp-integrated-match-alpha-v0-1
node alpha/server.cjs --port 4302
```

- 正常試玩：`http://127.0.0.1:4302/series`
- 舊版：`http://127.0.0.1:4302/classic`

新職涯使用獨立的 v3 檔名；舊 v2 不讀取、不重算、不覆寫。

## 可玩內容

- 四隊 fixture：海嶼潮汐、山城隼、雲港奔雷、夜梟電光。
- 江越、佐藤 迅、白川 誠三位有差異能力模板。
- 賽前投手及替補捕手會談。
- 第七至九局合法局間／打席間投手替換。
- 六場原三系列及第七場延續對戰。
- 三系列正式結束後可進入第七場賽前並操作。

## 未完成限制

- 繼承跑者責任、ERA／勝敗投分類未宣稱完成。
- 搖頭、說服、正式疲勞與隱藏打者策略仍為未決或候選。
- 替補捕手目前具備競爭 context 與會談，不代表完整正式調度。
