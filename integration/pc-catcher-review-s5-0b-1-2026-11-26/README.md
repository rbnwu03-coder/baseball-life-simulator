# 《在本壘板的後方》Sprint 5.0B.1

**PC_INTERACTION_REVIEW_TECHNICAL_PASS；創作者主觀驗收PENDING。** 原5.0B保留，新的隔離review候選位於 `candidate/`。

只改兩個renderer檔案：保留上一球結果及球數變化、明確標示戰術接納角色、以正式打者反應取代未證明的接球字幕。版面、CSS、原創SVG、Director時間、按鍵、Host API、Session／Store及Native runtime均保留。

從專案根目錄啟動（Node v24.19.0，無需安裝依賴）：

```powershell
node .\integration\pc-catcher-review-s5-0b-1-2026-11-26\candidate\server.cjs
```

Chrome開啟 **http://127.0.0.1:4176/**。1／2或上下鍵選意圖、Enter確認、Esc跳過；也可用滑鼠及減少動畫。六次expand為首PA正式walk，其他自然終結可能安全拒絕。按Ctrl+C停止。驗收服務在交付前停止，正常啟動從新fixture開始；固定存檔在 `candidate/data/test-only-slot.json`。

- [問題優先表、Before／After及全部代表截圖](REVIEW.md)
- [創作者人工操作驗收表](CREATOR-ACCEPTANCE.md)
- [完整UI diff](evidence/ui.patch)
- [Native／RNG／receipt／save bytes逐項對照](evidence/ui-native-comparison.json)
- [技術驗證](evidence/verification.json)、[32工作樹保護](evidence/protection.json)、[交付SHA](evidence/delivery-manifest.json)

Windows Chrome在1280×720及1920×1080，原版／修改版各跑真實六球並核對全量Native資料，測試重送、連點、skip、replay、reduced-motion與0／3／6球存讀檔。另跑意圖差異與未支援terminal。這是技術操作證據；沒有真人直覺、張力、疲勞的PASS宣稱。

Runtime digest仍為 `ab2ce2cc43d77ccf2f979b9ae0d24249c005883c27605b236b501c041efa33a2`。正式checkpoint仍為 `39d90f6c02362dc60d5c76430790a00cbceab043`。本輪沒有Git refs寫入，沒有修改原5.0B、Native／Mental／Tactical／GameRecord／Session或其他工作樹；未commit／push／merge／checkout／reset／clean／stash／stage。

從本review目錄執行 `node verify.cjs` 可重核已保存的Chrome證據、全量Native比較、來源SHA與Git保護；它不會重新操作瀏覽器。`browser-main.js`／`browser-variant.js`及`review-host.cjs`保存本輪技術操作程序與可信Node觀測方式，測試requestId固定以便前後全量比較，沒有改私有RNG或結果。請勿以重跑腳本覆寫既有Before／After證據。正常遊玩使用上面的server命令即可。

不宣稱durable FileStore／CAS／斷電保障。不新增下一PA、其他terminal、守備、完整九局或正式角色庫；建議優先序僅列於review文件，本輪完成後停止。
