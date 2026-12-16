# PC Catcher — Perspective Grid Stage Patch

**驗收 PASS。** 2026-11-27，Asia/Taipei。承接 Sprint 5.0B.1，交付位於本目錄的獨立 `candidate/`。原 Sprint 5.0B、5.0B.1、既有成果與工作樹保留原樣；174,424 個既有檔案與 32 個工作樹的登記、refs／indexes 保護檢查通過。

從專案根目錄啟動：

```powershell
node .\integration\pc-catcher-perspective-grid-2026-11-27\candidate\server.cjs
```

Chrome 開啟 **http://127.0.0.1:4176/**。使用原有滑鼠、1／2、上下鍵、Enter、Esc、減少動畫、重播與存讀檔。驗收服務交付前會停止；正常啟動從原 fixture 開始，驗收存檔另存在 `evidence/`，沒有碰觸原候選的固定存檔。

相較原 5.0B.1，只有四個 presentation files 有差異：

- `candidate/public/stage.svg`：移除內外野、看台、壘線、投手丘、本壘幾何與背景紋理，保留三位角色的原始 SVG 路徑。
- `candidate/public/index.html`：舞台改成 SVG 地面、背景網格與原角色圖形的分層組合；保留畫框、指令、比分、B/S/O。
- `candidate/public/app.mjs`：新增純呈現投影；原控制器、傳輸、按鍵與提交程式碼保持原樣。
- `candidate/public/app.css`：低對比網格、舞台裁切與等比例縮放，網格不接收指標事件。

`app.mjs` 開頭的 `stagePresentation` 集中管理 `vanishingX`、`horizon`、`focalLength`、`cameraHeight`、`gridSpacing`、`depthSpacing` 與角色 `x`／`depth`／`sourceScale`／`anchor`／`label`。網格採等距地面座標投影，橫線隨距離收密；角色落腳點、尺寸與標籤共用同一個座標系。兩種解析度使用同一套場景，SVG 保持比例，不以 cover 裁掉角色。

網格僅為舞台示意，沒有真實球場尺寸或投球軌跡的意義。未新增正式美術資產或動畫；原 Director 與演出時間維持原樣。未來配球九宮格應置於 `.field-art` 外，採用獨立平面 UI，不套用舞台投影。

代表截圖皆由 Windows Chrome 158.0.8127.37 實際拍攝：

| 視窗 | Before：原 5.0B.1 | After：透視網格 |
| --- | --- | --- |
| 1280×720 | [觀察畫面](evidence/before/01-observe-720.png) | [觀察畫面](evidence/after/01-observe-720.png) |
| 1920×1080 | [觀察畫面](evidence/before/01-observe-1080.png) | [觀察畫面](evidence/after/01-observe-1080.png) |
| 720p 漫畫演出 | [執行](evidence/before/04-execute-720.png) | [執行](evidence/after/04-execute-720.png) |
| 720p 正式保送 | [完成](evidence/before/08-complete-720.png) | [完成](evidence/after/08-complete-720.png) |
| 1080p 正式保送 | [完成](evidence/before/08-complete-1080.png) | [完成](evidence/after/08-complete-1080.png) |

驗收結果：

- 兩種解析度改版前後均完成六次 expand，球數依序為 1–0、1–1、2–1、2–2、3–2、4–2；正式 walk，打者 PA1／BB1／AB0，投手 BF1／BB1，一壘有人，outs 0。
- 所有修改操作逐項核對輸入、完整 Native state digest、RNG、events、receipts、GameRecord、runners、PA、公開 DTO 與 telemetry；最後的完整 Native state 及 Save 檔案 bytes 相同。RNG cursor 依序 6、12、18、24、30、36。
- challenge 與 expand 保留原有正式戰術差異；滑鼠、鍵盤、連點、重送、Esc、重播、減少動畫、0／3／6 球存讀檔保持原行為。未支援的終結仍拒絕提交，state 與 RNG 不變。
- 兩種解析度均保持長寬比例、三位角色完整可見、格線共用中央消失點、遠處橫線間距縮小。主要按鈕通過瀏覽器命中檢查；背景不接收點擊、不覆蓋指令區，頁面無水平溢出。
- Native Runtime、Host API、Tactical、Event、RNG、Receipt、GameRecord、Save、Director 及其餘候選檔案，與原 5.0B.1 逐 bytes 相同。全部原有工作區檔案、Git refs、工作樹登記與 indexes 另行核對。

[驗收結果與檔案保護](evidence/verification.json)、[瀏覽器版面證據](evidence/layout-tool.json)、[四檔完整 diff](evidence/presentation.patch)。`evidence/before*`／`after*` 保存逐球可信 Node 觀測、最終 Native state、驗收存檔與 Chrome 證據；`evidence/original-public` 保存原呈現檔。

重核已保存證據：

```powershell
node .\integration\pc-catcher-perspective-grid-2026-11-27\verify.cjs
```

此命令只重核證據、來源與檔案指紋，不重新遊玩。`review-host.cjs` 與 `browser-main.js`／`browser-variant.js` 是驗收程式，請勿用它們覆寫既有 Before／After 證據。其餘 prepare／isolate／apply 程式為本次一次性製作紀錄。

未 commit、push、merge 或開始其他 Sprint。這是指定視覺與技術驗收；未宣稱真人遊玩主觀驗收結果。
