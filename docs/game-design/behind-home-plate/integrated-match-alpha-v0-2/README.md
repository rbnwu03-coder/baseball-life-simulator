# 在本壘板的後方 · Integrated Match Alpha v0.2

**PARTIAL PASS**　2026-12-18，Windows，Node 24.19.0。首要案例已完成正式結算及續賽。手動第二段的一般球在一組量測中低於一秒，接管、存讀和部分終結球仍偏慢。真人試玩與跨平台一致性尚未驗證。

[集中驗收與重現步驟](VERIFICATION.md) · [效能實測](PERFORMANCE.md) · [正常速度短片](browser/replay.webm) · [要求與實投](browser/11-call.png)

## 試玩

從本工作樹執行 `Start-Alpha.cmd`，或 `node alpha/server.cjs --port 4301`。看到 Ready 後開啟 [本機賽前](http://127.0.0.1:4301/)。已開啟的服務不必重複啟動。新版本使用獨立的 .alpha/creator-v02，沒有匯入或覆寫舊存檔及私人筆記。新存檔需要相符的新版執行檔摘要；舊版請留在原 Owner 讀取。

1. 第一球試低外角滑球、拉開邊界，核對空框和斜紋，再按重看。
2. 試高內角速球、正面挑戰。觀察揮棒、擊球字幕和判決前後球數，進入觀戰後可在合法窗口接管一次。
3. 檢查 C 時請用固定命令測試。手動操作的識別碼和累積事件可能不同，沒有保證重現特定球。

## 基準與復原

在 .worktrees/bhp-integrated-match-alpha-v0-1，分支 `feat/bhp-integrated-match-experience-alpha-v0-1`，HEAD `b149c8dab2aac69624a8cee9e3947bf9dad8babf`。開始前 git diff --stat 有 8 個追蹤檔案變更，另有 pitch-playback、pitch-paths、rhythm-browser 和上一輪 pitch-rhythm 文件及證據。已用 git ls-files -mo --exclude-standard 列出並封存 41 個檔案。工作樹旁的 `../bhp02-before.tar` 保存原始檔案，`../bhp02-before.patch` 保存追蹤差異。可在另一個相同 HEAD 的空白工作樹解開 tar 比較，避免在目前工作樹覆蓋內容。沒有修改 main、提交、推送或合併。

## A · 正式終結

[舊 C](evidence/before/C.json) 及 [診斷](evidence/before/C-diagnosis.json) 在 seed 2 重現。二局上，客 0 主 1，空壘、零出局、0 壞 0 好，最後事件 detailed|18。rhythm:C:15 要求低外角滑球、challenge。原 Native 實際產生 leftSide、medium 的 flyBall。producer.cjs 的 physicalOutcomeResolver 只為 middle、medium 回傳 flyBallCatchPending，其餘回傳 null，後續一般映射得到 out，缺少已持球的守備回執，所以 live-transaction 拒絕。創作者 0 壞 2 好的畫面沒有原命令，原因仍未知。

第一段由 first-host 維護，第二段經 segment-host、混合事件帳和接管授權。兩者共用投球與終結簽核。第一段有首局限制，第二段靠 segmentAdmission。一般 outcome mapping 可產生 out，但正式接殺需 awaitingDefense、未完成打席、實際守備員、接球機會、落地前確實持球等證明。底層 batted-ball-fly-ball-defense 可辨識左右中外野和不同深度，職業轉接層 producer 與 defense-source 同時縮限為 CF 中深。沒有採用其他模式的簡化出局或其他歷史 Runtime。

**本輪契約**　alpha/candidate.cjs 依釘選的 0.5-A 清單建立獨立 integration/bhp02-generated 子目錄，逐檔比對完整 SHA-256 並使用新清單及新 pin。原始程式及清單不動。新增中深左右外野的持球待判，必須經原 Opportunity 算出與方向一致的 LF／CF／RF，核對實際名單、球員能力及 Native 接球回執。bip-terminal 仍要求 caught、securedBeforeGround、跑打者 out 和 secureQuality。後續由原生跑壘與打序、官方記分、GameRecord 與混合帳本完成交易。沒有重抽球或代填守備員。

* 資料來源識別保留 0.5-A 的 `b2bffd98c23f434fce2f329cb06f3986e96e36204dc7346d999b1541216953f2`。若把新版建置摘要直接用作來源，首局 GameRecord 即改變，C 會變成另一個投球輸入。該次實驗未計入修復。
* 可執行候選、live handle 及新版 Save 各自驗證新版 `1f9ca323b2cd0349c3d3d0c67d7e87391c5db3bcfcf39a2506c4f72337b614d8`。不將舊版存檔視為新版位元組。上游守備回執的版本名稱仍含 cf，實際守位依證據欄位。
* [新版 C](evidence/after/C.json) 的前 14 步與原案例正式狀態相同，第 15 步之前的 GameRecord 為 17241b2e1637…。左外野手（actor ID 尾碼 7） 接殺，事件至 detailed|21，1 出局，比分與壘包不變，摘要 fddec9558127…。完整存讀相同，交還並推進至 2 出局。

### 終結涵蓋

|情境|修復前|修復後及證據|
|---|---|---|
|四壞、已接捕三振、中深 CF 接殺、游擊傳一壘、受限自然一壘安打|Fully supported，限原准入|[五類回歸](evidence/after/native-contracts.json) 通過|
|中深左外野，正式能力與接球均可驗證|Existing owner but missing integration|Fully supported，固定 C 成功|
|中深右外野|Existing owner but missing integration|已接線，需原守備模型接受，尚未取得自然右外野樣本|
|深遠或淺飛球、非游擊滾地、未接捕第三好球|Existing owner with restricted admission|邊界保留，可能停止|
|無可驗證後續的漏接、平飛球、多壘結果或非本版跑壘組合|Missing formal owner，限目前詳細交易|保留最後合法狀態，未補造守備或得分|
|左打手動目標、壘上有人或非原准入的接管|Unsupported by current input contract|不得強行進入，仍最多兩段|

[決定性紀錄](evidence/after/audit.json) 比對相同局面重送、存讀後更換末球 ID，另與獨立 C 同 ID 比對。相同 ID 的球及 GameRecord 相同。改 requestId 和衍生 commandId 後，16 個抽樣的 owner、輸入、值、順序及 cursor 27 → 43 一致。球員、來源、事件序列、打者動作及出局相同。Native 物件和 GameRecord 含命令來源，不能要求不同 ID 的整體摘要相同。逐欄差異共 16 處，均為 typeAcceptance 或 targetAcceptance 的 commandId、payloadDigest，包含物理證據中的副本。未改 sampler。只有最後一球換 ID，沒有證明改動較早命令不會影響後續的整段識別。Linux／Windows **NOT VERIFIED**。

## B · 效能

詳見 [分段與取樣](PERFORMANCE.md)。保留原完整驗證。依已凍結的 live、companion、flow 物件身分快取正規化快照，並重用公開投影所讀的私有快照。PC 寫入前及錯誤時清除投影，切換 Owner 時重建。直接共享 VM 物件曾造成 OBSERVATION_RECORD_MISMATCH，已在快取入口恢復複製與凍結。賽中不再每次重建賽前名單和賽後表格。

## C、D · 逐球與轉播

投手依公開慣用手鏡像，屈膝抬腿、跨步、加速、出手、前傾與復位。打者按打席入場，放過、揮空、觸球及收棒分開。捕手從暗號到要求位置，再依可辨識的公開分類移動。九宮格在送出後收起，進壘後以半透明前後框、虛線空框及斜紋實投分類回顧。界外與場內擊球縮小判決區，場內先顯示有來源的結果。分鏡沿用 importance，判決才切換正式計分和護腕，角色保留至收尾。座標只供演出。

[逐拍照片及影片](browser/) 中 01–13 來自正式測試對戰，重看截圖延長停格，影片取自獨立 1× 重播，無聲。14 為模擬 0 壞 2 好的 Presentation Fixture，只查介面。原本的 [正式停局截圖](../integrated-match-alpha-v0-1/pitch-rhythm/browser/stopped-official-720.png) 屬舊版。投球聲音採 Web Audio，揮空、棒擊、手套及判決分開。短片由 Chrome 實際解碼 156 幀、1280×720、2.62 秒。語音依瀏覽器繁中語音庫，與音效獨立開關。無人工聽感驗收，不保證裝置具可用語音。

## 剩餘問題

1. P0　非准入終結仍可能停局。需要決定下一批正式守備與跑壘情境，特別是接球失敗後的活球處置。創作者原 0 壞 2 好案例缺少命令和回執，無法判定原因。
2. P0　接管與存讀仍需較長時間。完整歷史重建、記分轉移、檔案驗證是主要成本，未犧牲驗證追數字。
3. P1　尚需真人判斷動作可讀性、語音與特寫長度。右外野自然樣本、不同系統重播未驗證。
4. D13、D14、D19、D08 等仍沿用原設計待決清單。沒有開啟新職涯、聯盟或 Stage 3。