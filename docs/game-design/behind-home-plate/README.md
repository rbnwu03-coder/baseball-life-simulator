# 《在本壘板的後方》設計參考 — v0.5／D16 Lock

2026-11-27（Asia/Taipei）。本目錄專屬於獨立職業捕手 RPG《在本壘板的後方》，供未來 Sprint 參考。**導入文檔不是任何新功能或數值的施工授權。**

本機 Repo 同時保留原《棒球人生》高中主篇與職業捕手的 `integration/` 候選、S4.7 職業 Runtime 工作樹。既有 `docs/00_Project/` 導覽及《棒球人生》設計憲章仍屬舊專案；本次不改它們，也不將本設計列入高中主篇。四份文件因此放在新的 `docs/game-design/behind-home-plate/` 專屬位置。

## 閱讀順序與原文保留

1. [GAME-DESIGN-MASTER.md](GAME-DESIGN-MASTER.md)：完整設計主張與 Stage 趣味驗證。
2. [DESIGN-DECISIONS.md](DESIGN-DECISIONS.md)：已確認、提案與待決事項，含 D16 Lock。
3. [SYSTEM-DEPENDENCIES.md](SYSTEM-DEPENDENCIES.md)：來源／consumer、Stage 依賴與 Authority Walls。
4. [IMPLEMENTATION-STATUS.md](IMPLEMENTATION-STATUS.md)：來源包的歷史實作狀態整理。
5. [DESIGN-DOCS-REVIEW.md](DESIGN-DOCS-REVIEW.md)：本輪定向核對、過時狀態及保護範圍；閱讀實作狀態時須一併參照。

四份來源自 `catcher_gdd_v0.5_D16/docs/game-design/` **逐 bytes 原樣導入**，沒有覆寫既有設計檔。來源與目標 SHA-256 見 [IMPORT-MANIFEST.json](IMPORT-MANIFEST.json)。原文的「創作者審閱中」及網格 patch「尚未執行」保留為來源歷史文字；本輪以使用者確認的 v0.5／D16 作設計參考，實作現況差異以 review 及原交付證據補註，沒有靜默改寫原文。

## 已確認的設計邊界

- **D16：初期四隊、後期版本六隊。** 後期先指開發版本擴充，不表示遊戲內職涯必定由四隊擴編成六隊；Roster、賽程、季後賽、擴編事件及球員分配仍待決。
- **每個贊助品類固定三品牌**：國際／本土／地方，每品牌同時名額分別 **1／2／4**，合計七席／品類，由全聯盟共享競爭。**正式品類數未定**；四類、十二品牌、二十八席只是條件式示例，不是正式總額。既有品類席次不隨球隊數自動增加。
- **Stage 3 Gate**：六主要人物＋三場關鍵系列賽，須證明場外選擇使下一場更有趣；未成立就停止擴大 Stage 4。
- **Native Simulation／正式 scoring owner 是比賽結果唯一權威**。設計、UI、人物、贊助、媒體與腹黑事件不得直接改球數、判決、結果、跑壘、比分或賽果。

未確認的 Roster、場次、合約金額、贊助品類總數、搖頭／說服公式與介入成本，不在本輪補定。5.0C-R 六 Gate 是稽核完成，不代表 Batter Read、Observation、球種／位置 request 或情報功能已施工。

## 定向來源與本輪驗證

- [5.0C-R 交付索引](../../../integration/professional-batter-read-s5-0c-r-2026-11-27/README.md)／[原六 Gate 證據](../../../integration/professional-batter-read-s5-0c-r-2026-11-27/evidence/verification.json)。
- [5.0B.1 PC 原型](../../../integration/pc-catcher-review-s5-0b-1-2026-11-26/README.md)／[5.0A.3 terminal baseline](../../../integration/professional-terminal-pa-s5-0a-3-2026-11-26/README.md)。
- [已完成的獨立 Perspective Grid patch](../../../integration/pc-catcher-perspective-grid-2026-11-27/README.md)，與原 5.0B.1 候選分開保存。
- [原始工作樹與保護清單](import-evidence/protection-before.json)／[導入後保護結果](import-evidence/protection-after.json)／[文檔驗證](import-evidence/verification.json)／[實際新增文檔 diff](import-evidence/documentation.patch)。

本輪只檢查文檔、連結、pin 中繼資料、差異與保護清單。沒有執行既有驗證腳本、遊戲、Runtime session 或比賽；沒有修改 Runtime、Native owner、UI、Save、GameRecord、World、測試或正式遊戲數值。未 git add、commit、push、merge、checkout、stash、reset、建立或清理工作樹，也未改 Git refs。導入結束即停止。

2026-12-20　[第二階段試玩與集中驗收](match-career-expansion-v1-0/README.md)
