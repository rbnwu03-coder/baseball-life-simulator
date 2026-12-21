# 集中驗收

基線：c9594fa2d2837b8dc17856fd74323268f80ce520

## 已執行

```powershell
node tests/alpha/series-loop.cjs
node tests/alpha/team-series-loop.cjs
node --check alpha/team-fixture.cjs
node --check alpha/series-roster.cjs
node --check alpha/series-native.cjs
node --check alpha/series-career.cjs
```

## 結果

- 512 場模型／存讀回歸：PASS。
- 四隊、三系列、六場 fixture：PASS。
- 四隊穩定 teamId：PASS。
- 客隊測試：PASS。
- 投手替代賽前調度：PASS。
- 六場正式終場封存與 next schedule：PASS。
- 同一存檔點 replay/once-only：沿用既有契約並在回歸中驗證。

## PARTIAL/BLOCKED

- 完整換投責任、繼承跑者責任：未接通正式投手責任記分，標 BLOCKED。
- 搖頭／說服公式：PROTOTYPE/DEFERRED。
- 隱藏打者意圖：未改動，PROTOTYPE。
- 完整聯盟、季後賽、贊助、媒體：DEFERRED。
- 真人音訊與最終美術：待試聽／試玩。
