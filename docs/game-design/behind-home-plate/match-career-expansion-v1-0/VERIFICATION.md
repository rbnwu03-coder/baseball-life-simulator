# 集中驗收 · PARTIAL PASS

2026-12-20，本機 Chrome 159、Node 24。以獨立臨時資料目錄啟動正常首頁，固定 seed 11，瀏覽器只透過玩家控制項提交。第一場 1280×720，第二、三場 1920×1080。三場完成後抵達第四場。共 101 次 RPC（包含 view），頁面例外為零。

|項目|結果與證據|
|---|---|
|V01 通過|首頁正常操作；/classic 回傳具 session token 的舊入口。新版資料檔名獨立，未載入或寫入創作者舊職涯。|
|V02 通過|512 場涵蓋全部 20 人，免打九下 292、再見 24、客勝 153、和局 43。逐局、第三出局、比分、棒次、跑者、投手與正式 PA 均經斷言。|
|V03 部分通過|分層與配對見 CALIBRATION。長打增加，混合配球保送率仍低。尚無職業聯盟數據校準。|
|V04 通過候選驗收|投前 snapshot 進入 OPA 辨識／選擇與接觸；兩好球及前球反應可改策略，公開回執排除候選。固定政策重播與存檔一致。|
|V05 通過最小切片|第二場 hawk-6 調出第一場七上事件 77；第三場 hawk-3 調出第一場八上事件 117。護腕從已提交資料計數，查看與重看無新增投球命令。|
|V06 通過|同一終場 checkpoint 分別選 film／battery，拒絕重複選擇、相同前場正式紀錄，次場資料不同。|
|V07 通過|正常 UI 走完三場。含逐球、自配、接手、略過、重看、存讀與兩種賽後行動。第三場賽前實際關閉並重建服務，讀到原場次與前場情報。|
|V08 通過|Native 正式記分驗證、重播與重新建立 session、重送相同請求後查詢，無重複生成。v1 存檔隔離；未實作匯入。|
|V09 部分通過|兩種解析度操作並錄影，普通球保留回執，減少動畫、自動、略過及重看可用。未逐級量測 L2、L3，音訊未人工驗聽。|
|V10 部分通過|以下為 series 本機實測。尚無同條件修改前 UI 計時，不能據此判定效能提升。|
|V11 通過|啟動完整性檢查驗證 2068 個歷史來源。Native 共用核心與舊入口程式未更動，保留原候選，省略 classic 的完整 105／110 命令歷史回歸。|

### 實測時間

一次正常手配，從 click 至第一筆等待文字更新 0.4 ms，至判決 1817.8 ms，至可再次操作 2891.0 ms。判決至可操作 1073.2 ms。第一筆為 DOM 更新，瀏覽器畫面刷新另受螢幕更新率影響。下表為同一瀏覽器流程的請求至回覆結束毫秒數，含本機傳輸。重開、存讀與次場均在同一路徑。樣本少的項目只供定位。

|操作|樣本|最少 ms|平均 ms|最多 ms|
|---|---:|---:|---:|---:|
|view|3|1.3|110.4|315.8|
|start|3|7.4|9.2|10.6|
|pitch|2|6.9|8.5|10.0|
|save|1|4.1|4.1|4.1|
|autoPitch|1|9.6|9.6|9.6|
|load|1|7.1|7.1|7.1|
|autoPA|84|6.5|11.5|28.5|
|choose|3|13.3|16.1|19.2|
|next|3|18.6|19.9|22.4|

### 重現及保護

從此工作樹執行 node alpha/server.cjs --check、node tests/alpha/series-loop.cjs、node tests/alpha/series-browser.cjs <獨立證據目錄>。最後一項需 Playwright 與 Chrome，本機使用 npm 快取的 Playwright。原始輸出見 [前測](before.json)、[後測](after.json)、[計時與交手來源](timing.json)、[三場實際畫面錄影](three-games.html)。

工作樹為 E:/meng/baseball_life_sim_semirefactor/.worktrees/bhp-integrated-match-alpha-v0-1 ，分支 feat/bhp-integrated-match-experience-alpha-v0-1，HEAD b149c8dab2aac69624a8cee9e3947bf9dad8babf。施工前已含上一輪未提交及未追蹤成果。施工前 git status、tracked.patch、alpha 原始檔、獨立 tests-alpha 副本、設計文件與已有 .alpha 本機備份位於 C:/Users/User/AppData/Local/Temp/bhp-expansion-66cd748c-7523-4609-bd8c-763afb1b2878 。未執行 commit、push、merge。

12 月 16 日交接包的 00_START_HERE.md 是歷史快照。12 月 19 日後續基準已在現行總綱、實作狀態與本輪交付索引中接續。正式鎖定決議未修改。
