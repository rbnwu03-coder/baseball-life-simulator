# 實作矩陣

| 包 | Actual source / owner | Consumer / 入口 | 狀態 |
|---|---|---|---|
| A | `series-native.cjs`、`series-defense.cjs`、Native OfficialScoring | 正式投球、擊球、守備、記分、game record | LIVE |
| B | `team-fixture.cjs`、逐投手 `repertoireForPitcher` | 每投手合法球種、UI 刷新、stale call rejection | LIVE FIXTURE |
| C | `series-roster.cjs`、固定 teamId/position | 四隊 lineup、主客、守備方 | LIVE FIXTURE |
| D | `series-career.cjs` action/dossier | 教練、江越、替補投手與賽後分支 | LIVE／替補調度 PROTOTYPE |
| E | `scheduleFixture`、career number/archive | 三系列、六場、next、save/load | LIVE FIXTURE |
| F | `team-fixture.cjs` | 四隊對戰資料與序程 | LIVE FIXTURE；完整聯盟 DEFERRED |
| G | `series.html/.mjs`、`series-scene.mjs` | `/series` 隊伍、投手、護腕、賽後、職涯 | LIVE |

未接：搖頭公式、正式疲勞、完整換投責任、贊助、媒體、六角色與長期聯盟。
