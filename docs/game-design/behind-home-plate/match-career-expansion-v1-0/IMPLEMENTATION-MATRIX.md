# 實作矩陣

|包|來源與消費路徑|玩家入口／保存|驗收|
|---|---|---|---|
|A LIVE，參數為候選|series-native 將力量換算至 OPA／BattedBallPhysical，series-defense → Native 跑者與終局 → OfficialScoring|正式打席、逐局表、職涯封存|before.json／after.json|
|B LIVE，名單 FIXTURE，D19 PROTOTYPE|球員原能力、投前球數、大小分差所代表的領先／落後、得分圈、出局及同打者上一球 → OPA 已有選球與揮棒意圖 package|隨投球保存候選快照，公開 projection 排除 candidateApproach。打者可轉為耐心、早球強攻、兩好球保護或均衡|after.json 的 approach、paired、resume|
|C LIVE|逐球提交 → career.project 依穩定 ID 搜尋已封存比賽，與本場判決分開，私人筆記保留|護腕逐球來源、跨場樣本與分球種暫行判讀|三場錄影、timing.json|
|D LIVE|既有 choose 依 game／sourceIds 保存；新增所有歷次會談的投影|休息區依人物及場次回顧，教練看揮棒，投手看實投符合。沒有調整球員能力|同一存檔點分支、冷啟動|
|E LIVE|沿用 finish → choose → next 產生與封存，延伸三場實測|職涯紀錄、場次、兩種準備與第四場正常入口；v2 獨立保存|final-3.png、三場錄影|
|F LIVE|正式 pitch 回執 → series-scene 分級演出及判決停留；沿用可關閉音效與繁中語音候選|場上護腕、休息區、要求格與好球帶框、手動回到正常速度|pitch.png、timing.json|

DEFERRED：完整守備／跑壘分支、長期疲勞、完整聯盟。BLOCKED：正式說服、信任與隱藏策略評分需權威契約和設計決議。這一版使用既有雙殺、封殺、接殺與再見路徑，未新增獨立犧牲打或盜壘結算。
