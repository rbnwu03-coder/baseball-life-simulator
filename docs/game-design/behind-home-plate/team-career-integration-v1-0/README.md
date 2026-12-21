# 《在本壘板的後方》Team & Career Integration v1.0

本輪接續 c9594fa2 安全基線，將既有 `/series` 第七至九局試玩擴充為四隊、三個雙場系列賽及逐投手搭檔 fixture。

## 啟動

```powershell
Set-Location E:\meng\baseball_life_sim_semirefactor\.worktrees\bhp-integrated-match-alpha-v0-1
node alpha/server.cjs --port 4302
```

正常入口：`http://127.0.0.1:4302/series`

舊入口：`http://127.0.0.1:4302/classic`

職涯存檔使用 `.alpha/creator-v021/series-career-v2.json`；舊 v1/v2 入口與資料不重算、不覆蓋。

## 試玩規模

- 海嶼潮汐、山城隼、雲港奔雷、夜梟電光四支 FIXTURE 隊伍。
- 江越、佐藤 迅、白川 誠三位海嶼潮汐投手模板；對手各有一位先發投手。
- 三個系列賽共六場：山城、雲港、夜梟。
- 至少一場客隊與一次替補投手賽前調度。
- 正式記分、擊球、守備、終場及存讀沿用 Native/OfficialScoring。

## 建議操作

1. 從賽前簡報確認主客、先發投手及打線。
2. 在我方守備時手動配球；我方進攻及對方攻勢可用自動完成打席。
3. 賽後選教練影片或投捕會談，下一場會保留來源。
4. 完成六場後職涯會停在已完成賽程與下一合法賽程提示，不宣稱正式球季結束。
