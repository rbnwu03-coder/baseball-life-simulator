# 換投、人物及存檔

## 換投

比賽中換投只允許非 completed、無進行中打席、我方投手守備窗口。成功命令寫入 `positionChange`、前後投手、局／半局、壘包、score frame、繼承跑者快照及 `unknown` 責任分類。

換投會清前任 pitcher 的 sequence history，不清局數、出局、棒次、比分、跑者、球數或正式記分。

繼承跑者責任仍無正式 ERA／勝敗投／earned-run owner，因此記錄「未知」而不假算。

## 替補捕手

葉 進具穩定 `backup-catcher` ID、C 守位 fixture 與賽前會談 context。林衡仍是現役捕手；替補捕手不取得配球權，未接通正式調度或中途捕手替換。

## 存檔

新職涯使用：

- `.alpha/creator-v021/series-career-v3.json`
- `.alpha/creator-v021/series-checkpoint-v3.json`

舊 `.alpha/creator-v021/series-career-v2.json` 與舊 checkpoint 仍保留在既有檔案系統但不由 v3 自動讀取。錯 checksum 的 v3 file 會拒絕，不自動覆寫。
