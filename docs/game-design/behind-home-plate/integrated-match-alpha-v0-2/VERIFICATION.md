# 集中驗收

## 通過的範圍

|驗收|結果|證據與邊界|
|---|---|---|
|四壞、三振、CF 接殺、SS 滾地出局、自然一壘安打|PASS|[原五類與冷還原](evidence/after/native-contracts.json)。保留非法要求拒絕、舊觀察不可變與冷還原零重投檢查。|
|C 左外野接殺|PASS|[正式 C](evidence/after/C.json) 含實際守位、抽樣、投前及投後、存讀與下一次自動推進。|
|原 105 命令|PASS|[歷史對照](evidence/package-a.json) 逐命令檢查重送、完整狀態、唯一 gameEnd 和原版 Save。另從初始化用新版依序執行同 105 個棒球命令並比對原最終 GameRecord，主隊 2 比 1。|
|原 110 命令|PASS|[原始位元重播](evidence/ui-command-replay.json) 與[新版兩條重播](evidence/after/replay.txt)。新版 110 個原始請求和回執逐筆相同，唯一 gameEnd，主隊 4 比 3。新版完整容器使用不同執行檔摘要，沒有宣稱跨版本 Save 位元相同。|
|ID、還原、重送|PASS|[輸入與差異](evidence/after/audit.json)。第一次假設含命令追溯的整體物件摘要也一致，此假設失敗。保留兩份摘要，改以逐欄檢查，只接受命令 ID 與對應 payloadDigest 的差異。|
|中斷與重播|PASS|[Chrome 復原](browser/recovery.json)。提交後遺失回應僅一次投球，未送達的請求原樣重送。判決前球數和護腕保留投前資料，重看、略過、減少動畫、存讀與重開通過。|
|逐拍與速度|PASS|[照片與影片](browser/)，1×、3×、快轉。正式 B 有放過、觸球、見逃三振；揮空、揮空三振等另見[演出測試](evidence/after/presentation.txt)，不把指定輸入視為正式發生。|
|版面|PASS|[720p](browser/recovery-decision-720.png) 及 [1080p](browser/recovery-decision-1080.png) 可操作主要配球。後一次接觸拍打者右緣約 795 px、好球帶左緣約 879 px。|
|0 壞 2 好停局畫面|PASS，僅 Fixture|[720p](browser/14-stop-FIXTURE.png) 及 [1080p](browser/fixture-simulated-two-strikes-1080.png)。模擬 RPC 回覆，不會替比賽提交出局。|
|效能全數達標|FAIL|[時間報告](PERFORMANCE.md)。|
|跨作業系統、原創作者停局原因、真人語音聽感、自然 RF 接殺|NOT VERIFIED|無足夠環境或事件來源。|
|無關主篇、Stage 3、舊存檔遷移|SKIP|未擴充範圍。|

## 重現方式

從 Alpha 工作樹根目錄執行。瀏覽器測試需要本機 Chrome 和可供 Node 解析的 Playwright。全部正式測試使用獨立資料夾。以下 PowerShell 命令的輸出指向不同目錄，不會寫入交付證據。

```powershell
$doc='docs/game-design/behind-home-plate/integrated-match-alpha-v0-2'
$prior='docs/game-design/behind-home-plate/integrated-match-alpha-v0-1/pitch-rhythm/replay'
$out=Join-Path '.alpha' ([guid]::NewGuid().ToString())
node alpha/server.cjs --check
node tests/alpha/native-contracts.cjs $out
node tests/alpha/pitch-paths.cjs . $out C,B
node tests/alpha/terminal-audit.cjs $out "$doc/evidence/before/C.json"
node tests/alpha/compare-02.cjs "$doc/evidence"
node tests/alpha/release-replay.cjs 105
node tests/alpha/release-replay.cjs 110
node tests/alpha/runtime.cjs "$out/old"
node tests/alpha/ui-command-replay.cjs "$prior/ui-final-save.json.gz" "$out/old"
node tests/alpha/presentation-02.mjs
node tests/alpha/rhythm-browser.cjs . "$out/ui" recovery
node tests/alpha/rhythm-browser.cjs . "$out/ui" fixture
node tests/alpha/rhythm-browser.cjs . "$out/ui" after
node tests/alpha/rhythm-browser.cjs . "$out/ui" after-second "$doc/evidence/before/B.json"
node tests/alpha/story.cjs "$out/ui"
```

歷史原版停局重現需在獨立測試程序設定 BHP_HISTORICAL_TEST=1，再執行 pitch-paths 的 C 路徑。新版應預設不設定此變數。tests/alpha/runtime.cjs 專供舊版位元對照，內部選擇原釘選候選。新版本正式命令由 release-replay.cjs、pitch-paths.cjs 及 terminal-audit.cjs 驗證。

## 未提交的修改

延續前輪 alpha/public、alpha/server.cjs、alpha/session.cjs、測試與 pitch-rhythm 證據。新增 alpha/candidate.cjs、更新驗證與啟動版本字樣、加入候選生成目錄與暫存證據忽略規則，另有本目錄、終結稽核、效能取樣與比較、原命令重播、演出和擷取工具。原 0.5-A 目錄未改。原始 V8 profile 及中間失敗紀錄保留於工作樹內的 evidence02；只將摘要和指定驗收資料放入文件目錄。