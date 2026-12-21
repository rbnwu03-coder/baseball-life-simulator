# v1.1.1 定向修正與驗收

## Findings 對照

| 項目 | 修正證據 |
|---|---|
| 固定球隊身份／主客場 | [roster-identity.json](./evidence/roster-identity.json)、[series-roster.cjs](../../../../../../alpha/series-roster.cjs) |
| 先發時間與換投 | [series-career.cjs](../../../../../../alpha/series-career.cjs)、[series-native.cjs](../../../../../../alpha/series-native.cjs)、[midgame-substitution-and-save.cjs](../../../../../../tests/alpha/midgame-substitution-and-save.cjs) |
| 替補捕手會談 | [series-career.cjs](../../../../../../alpha/series-career.cjs)、[series-v1-1-browser.cjs](../../../../../../tests/alpha/series-v1-1-browser.cjs) |
| 投手校準 | [pitcher-calibration-v1-1-1.json](../team-career-integration-v1-1/pitcher-calibration-v1-1-1.json)、[pitcher-calibration-v1-1.cjs](../../../../../../tests/alpha/pitcher-calibration-v1-1.cjs) |
| Chrome 兩場以上連續 | [v1-1-browser.json](./evidence/v1-1-browser.json) |

## Gate

| ID | 狀態 | 證據／限制 |
|---|---|---|
| R01 | PASS | HEAD、branch、worktree、2068 pin 及既有 patch 已備份 |
| R02 | PASS | 四隊互斥 playerId，七場 Lin/主客 assertion |
| R03 | PASS | 賽前換投鎖定；第七局接手語義 |
| R04 | PASS | canonical handedness；非法球種拒絕；unknown repertoire 不 fallback |
| R05 | PARTIAL PASS | 空壘中局換投、存讀與終場通過；帶跑者換投明確 BLOCKED |
| R06 | PASS | 替補捕手僅會談，正式 C 未替換 |
| R07 | PASS | 交易投影、checksum、v2/v3 隔離及 session 重送通過 |
| R08 | PASS 限定 | 區帶使用中格分類，不宣稱官方帶外率；120 seed 條件群組保留 |
| R09 | PASS | 512 seed、七場 Node 及 next 通過 |
| R10 | PASS 限定 | Chrome 已走七場；第一場換投並存讀；第二場正式終場 |
| R11 | PARTIAL PASS | 720p/1080p、正常操作與減少動畫已煙測；音訊/效能未驗 |
| R12 | PASS | 設計待決與既有未決未擴張；交接證據同步 |

**P0 Gate：PASS（帶 R05 的明確 inherited-runners 限制）**
