# Gameplay UX Sprint 0.4-F — Catcher Decision UI

獨立候選：`candidate/`。施工來源為已驗收的 `../catcher-committed-fork-v0-4e1-2026-12-03/candidate/`，只修改 PC presentation。這輪驗證資訊呈現與操作功能，沒有真人測試，也不宣稱配球運算加速。

## 資訊與操作

| 層級 | 修改前 | 本候選 |
| --- | --- | --- |
| 常駐局面 | 球場內的計分板、模式及流程分散 | 頂部固定顯示局數、攻守、比分、B/S/O、壘況、目前模式與下一步；自動流程只更新已正式完成的局面 |
| 配球決策 | 球員名牌、Target、球種、意圖與結果分散 | 左側集中當前打者／投手、合法打擊側、已揭露觀察、可用球種、九宮格、意圖及未送出的選擇；右側常駐「要求 → 接納 → 實投」與最近真實投球 |
| 按需資訊 | 復盤、護腕與球路歷史各有入口 | 「完整紀錄／球員資料」預設收合，內含唯讀球路圖、正式觀察護腕、原統計、事件／來源、重播及原休息區入口 |

沿用既有 SVG、色彩、演出與四畫面入口。只重整 Live PC 畫面的分區；1280×720 採緊湊間距，1920×1080 放大控制與字級，長紀錄在分區內捲動。核心控制保持原 DOM ID、事件處理及鍵盤契約。Tab 可聚焦控制；Target 用方向鍵移動；僅聚焦送出鍵時 Enter／Space 送球，歷史與對話框的 Enter 不送球，Esc 關閉唯讀資訊。

投球送出立即鎖定並顯示處理狀態，正式結果回來前不新增結果。自動模擬顯示已完成的正式步驟與局面，區分模擬、停止中、接管與完賽；沒有百分比、預測事件或壓縮 PA 的逐球資料。停止沿用原命令提交邊界，單打席前進與「模擬至下一次操作」保留。

## 正式來源與範圍

局面／模式／球員身分使用原 Host view、overview、flow、reentry。可用球種使用正式 repertoire DTO。打擊側只接受綁定目前 match、PA、actor/person 與 Source contract 的 Target DTO；現有合法窗口為右打，未取得綁定則顯示未知。觀察／近幾球使用已揭露 observation window，核對 PA、窗口與當前打者；不從 raw capabilities 推算球探傾向。球探傾向與投手慣用手目前沒有正式顯示來源，明示未知。

沒有修改顯示 DTO owner，也沒有建立平行統計、Native／RNG 來源或未提交結果快取。歷史仍使用原唯讀投球歷史 renderer；展開時沿用原提交鎖。

Runtime、Factory、Snapshot、Provenance、Native、Compressed Resolver、Scoring、Ledger、Save owner 及 manifest pins 均與 E.1 byte-identical。Runtime Digest 保持 `a9a2088d3223fa582a5141cac0aa5a0807e9c4ae18e555d78e380fc3d0b2d78e`，Save 格式仍為 `professional-committed-fork-session/0.4-E.1`。舊版 Save 仍須明確 import；不無聲遷移、不重封 checksum。完整檔案 SHA 在 [manifest](evidence/manifest.json)。

## 驗收與對照

使用安裝的 Google Chrome，seed 2，原合法 checkpoint；同一組前後比較使用相同正式輸入及穩定請求 ID，未改 Native RNG。腳本與原始 client/server 結果保留於 `browser-tests/`、`evidence/chrome/`。

固定任務依序尋找局面、選擇球種／Target／意圖、送球、閱讀要求／接納／實投、開啟真實歷史、模擬 11 個命令至合法接管。第二段使用原正式案例的速球／正中央／challenge 三球，再經正式 Handoff 與 92 個命令完賽。另驗證第二段投球中與終局的存讀檔、停止與單打席邊界、Single 的受阻狀態。功能、耗時與結果全等證據見 [Chrome](evidence/chrome.json) 與 [正式全等](evidence/equality.json)。

六項 Gate 均通過本輪定義的功能驗收，詳見 [acceptance.json](evidence/acceptance.json)。實際瀏覽器為 **Chrome 158.0.8127.91**。兩尺寸第一球／11 命令／接管後 Save SHA 都是 `249b0f5e3fb58a157dd17f974c5b4dce587b6e15d7f57044e618dc639fbc3c84`；第二段、正式完賽及冷恢復後都是 `dbcc3338c5b3d9aa93800fcb620b47bc065bfa4c199255bbd69f4739a57bf5e5`。同一請求序列的 E.1／F Native、receipt、RNG、Runner、Scoring、GameRecord、完整狀態與 Save bytes 全等。正式賽果 **3：2 再見，cursor 122**。

歷史腳本案例的 command ID 與 UI request ID 不同，關聯雜湊會不同；對歷史案例另外比對原第一段完整 archive、第二段 Native 事實／RNG，以及完整比賽的賽果、逐局分數、球員紀錄等語意。這與前述新產生的 E.1／F 原始資料全等是兩種獨立核對；沒有重寫或重封任何 Save。

| 尺寸 | 修改前 | 修改後 |
| --- | --- | --- |
| 1280×720，初始配球 | [前](evidence/chrome/baseline-720-ready/01-initial.png) | [後](evidence/chrome/after-720-ready/01-initial.png) |
| 1920×1080，初始配球 | [前](evidence/chrome/baseline-1080-ready/01-initial.png) | [後](evidence/chrome/after-1080-ready/01-initial.png) |
| 1280×720，正式結果 | [前](evidence/chrome/baseline-720-ready/03-first-result.png) | [後](evidence/chrome/after-720-ready/03-first-result.png) |
| 1920×1080，正式結果 | [前](evidence/chrome/baseline-1080-ready/03-first-result.png) | [後](evidence/chrome/after-1080-ready/03-first-result.png) |
| 1280×720，接管 | [前](evidence/chrome/baseline-720-ready/05-takeover.png) | [後](evidence/chrome/after-720-ready/05-takeover.png) |
| 1920×1080，接管 | [前](evidence/chrome/baseline-1080-ready/05-takeover.png) | [後](evidence/chrome/after-1080-ready/05-takeover.png) |
| 1280×720，正式完賽 | [前](evidence/chrome/baseline-720-second/08-final.png) | [後](evidence/chrome/after-720-second/08-final.png) |
| 1920×1080，正式完賽 | [前](evidence/chrome/baseline-1080-final/08-final.png) | [後](evidence/chrome/after-1080-second/08-final.png) |

0.4-C 的 [主持指引](../catcher-first-playtest-v0-4c-2026-12-02/MODERATOR.md) 與 [任務卡](../catcher-first-playtest-v0-4c-2026-12-02/TASKS.md) 僅作後續真人測試參考。本輪是介面功能驗收，不能據此宣稱玩家已能無協助理解。

## 等待時間與限制

E.1 首個自動命令約 **12.61 秒**、第二段後續較快的觀察仍保留。這項效能回歸本輪沒有修正；Loading／模式回饋不是運算加速。量測保留原始 WebDriver 操作、fetch、ready 時間及純 UI event／重繪成本；並行背景分頁的功能驗收耗時不作核心效能比較。前景獨立配對的 UI 成本另外列出，不將巢狀時間直接相加。

同環境三組前景配對的配球選擇操作為 **46.7／40.4／42.1 → 54.9／43.8／42.8 ms**，中位數 **42.1 → 43.8 ms**。六次選擇事件含強制 layout 的中位數 **1.3 → 1.7 ms**；新增 helper 單次最大 **0.2 ms**，未觀察到明顯新增 UI 延遲。初期背景分頁曾有 3030.1 ms 的 WebDriver 選擇樣本，原樣保留，不混入前景比較。第二段三球 HTTP 等待仍約 8.6–11.4 秒。個別值、限制與原始資料在 [timing.json](evidence/timing.json)。

完整 Save 匯出／冷恢復仍昂貴；三份終局匯出放在同一工具呼叫時曾超過 120 秒上限，確認既有進度後拆開完成，沒有重送比賽命令。兩尺寸投球中及終局冷恢復都維持 Save bytes，Native 呼叫為零。

仍只支援原本兩段詳細 PA。詳細 Single 等尚無正式結算來源的結果保持阻擋並保存合法前綴，不以 compressed resolver 代算。沒有第三次接管、Match Director、職涯結算或新的效能工程。

## 重現與保護

從 workspace 執行 `node integration/catcher-decision-ui-v0-4f-2026-12-03/browser-tests/server.cjs after 720 ready`，Chrome 開啟 `http://127.0.0.1:5886/`。參數可用 `baseline|after`、`720|1080`、`ready|automatic|second|unsupported|final`；1080 的 port 加 1，baseline port 為 5486。初始化 fixture 依原格式呼叫明確 import，並不改候選的匯入契約。Browser scripts 經 Playwright 連到真實 Chrome 執行，沒有替換正式 RPC 結果。

`node integration/catcher-decision-ui-v0-4f-2026-12-03/verify.cjs` 驗證產品變更範圍／digest；`--equality` 核對新產生的前後 Save 與正式案例；`--preservation` 唯讀核對原檔案、Git 狀態、32 個 worktree metadata 及 refs 記錄。`node integration/catcher-decision-ui-v0-4f-2026-12-03/summarize.cjs` 重建 Gate／耗時摘要。

已保護 **8,478 個既有檔案、32 個 worktree metadata**，HEAD／index／tracked／staged 狀態及 refs 與施工前一致；既有歷史 refs 阻擋記錄亦原樣保留。新候選維持未加入 Git 的狀態，未操作 refs 或執行任何 Git 寫入命令。這項保護涵蓋命名的既有候選與證據範圍，不宣稱稽核所有 worktree 的任意內容。原 E.1 原子性、篡改拒絕與版本匯入證據以 SHA 保留，未將其冒稱為本輪重跑。

修改檔案僅 `public/index.html`、`public/app.mjs`、`public/director.mjs`、`public/four-screen.css`；其餘 **335 檔**完全相同，產品共 **4,938,923 bytes**。完整 SHA 見 manifest。容量及僅本輪瀏覽器暫存清理結果見 [capacity.json](evidence/capacity.json)，交付檔案雜湊見 [delivery.json](evidence/delivery.json)。完成後停止。
