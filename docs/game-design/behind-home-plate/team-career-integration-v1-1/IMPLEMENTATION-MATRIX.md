# 實作矩陣

|包|source / owner|consumer / UI|結果|
|---|---|---|---|
|A|`series-roster.cjs`、`team-fixture.cjs`、`series-native.cjs`、OPA/Sequencing|逐投手能力、球種與配對測試|LIVE FIXTURE|
|B|`series-native.substitutePitcher`、`positionChange`、Record/Scoring|比賽中換投、球種刷新、投手身份|LIVE；繼承責任 BLOCKED|
|C|`series-career.action`、`CATCHERS.backup`|賽前投手、替補捕手會談、人物事件|PROTOTYPE|
|D|`scheduleFixture`、career/3、v3 save|三系列、第七場續接、存檔隔離|LIVE FIXTURE|
|E|`series.html/mjs`、Chrome Playwright|正常六／七場流程、換投、客隊、護腕|測試進行中|

相較 v1.0，保留四隊、系列、格式化球路及 512 sweep；新增逐投手能力、正式換投契約、v3 隔離、延續賽程及實際瀏覽器驗收。
