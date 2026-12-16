# Alpha v0.1 Implementation Matrix

2026-12-16。Phase 0 初始矩陣；驗收完成後以同檔更新。LIVE 指正式比賽 owner 接線，初始人物／能力仍為已 admission 的 TEST_ONLY_FIXTURE，並不等於正式聯盟資料。

| 功能／設計 | 分類 | Existing owner／程式 | 本輪處理／驗證 | 依賴與限制 |
|---|---|---|---|---|
| 完整比賽、球數、五種 detailed 終結、跑者、正式終場；Master Stage 2 | REUSE | 0.5-A bip-host、bip-runtime、bip-flow-runtime／原 Native／Scoring | 原樣匯入依賴閉包；正常開局到終場、Record、重放、禁止重送 | 兩段 detailed；RHB／局面限制；未支援 terminal fail closed |
| 賽前／賽後／下一場；§4、23、26 | IMPLEMENT | 新 alpha/session.cjs 的生命週期；正式結果唯讀投影 | 單入口及新 session；不回寫 Native | 測試用對戰，不建立正式聯盟 |
| 自動／觀戰／接管／暫停／速度；D14 | INTEGRATE | 原 continueMatch／beginDetailedSegment／returnDetailedSegment | 共用控制器；一次一命令，合法窗口停下；不同速度同命令重放 | 不發明正式接管費用；兩段是既有 Runtime 上限 |
| 四頁 UI／捕手視角／分鏡；PDF 1–4 | IMPLEMENT | 現有 Perspective Grid 語義、Director 0.5-A.1 | 同場景＋護腕 Drawer＋休息區 Sheet＋協商 Dialog；720p／1080p | 占位美術，僅呈現已成立事實 |
| 球種、位置、request lifecycle；§13–15 | INTEGRATE | 原 repertoire、targets、Tactical／Sequencing／Realization | 僅合法選項；要求／接納／實投／結果分列；challenge／expand 回歸 | 九方向非精準落點；帶外八區 DEFERRED |
| 公開投球、對戰歷史；D08、§16 | REUSE | bip-observation、Iteration 01 matchup、0.5-B commentary | 唯讀 evidence 投影及人物 ID 隔離測試 | 不讀隱藏 recognition／RNG 或未提交候選 |
| 護腕、個人假說／證據連結；D12 | IMPLEMENT | alpha private journal，原公開 observation | 私人筆記獨立保存；來源／時間／可見性；支持／抵觸由玩家標註 | 沒有合法球探來源時維持未知；不自動判猜對 |
| 球探預設假說、動態打者策略；D19 | BLOCKED | OPA balancedAttack 初始化及原 consumer | 保留原策略與能力差異；列最小待決規格 | 不創造猜對率、buff、假策略 |
| 休息區四類訊息與回應；PDF 3 | PROTOTYPE | 獨立 alpha rehearsal journal | 明示受控情境，獨立入口，不修改正式 Match／GameRecord | 缺正式人物／命令來源，無信任公式 |
| 投捕搖頭／順從／說服；D13、PDF 4 | PROTOTYPE | 獨立 rehearsal state machine | 確定情境分支、最初／最後要求／主導權紀錄，返回原窗口 | 無隨機機率、無正式心理值、無結果加成 |
| 投手實際差異／左右打；§22 | COMPLETE | 原 capability、repertoire、OPA | 公開 capability 及來源對照；目前合法投手接線、其餘受控驗證 | 投手更換無已 admission 公開命令，BLOCKED；不換標籤冒充 |
| Save／Load／reset；§28 | INTEGRATE | 原 0.5-A fixed slot，Alpha envelope＋私人 journal | 同一正式 save bytes＋綁定私人資料，原 Owner admission 後安裝 | 冷讀較慢；0.5-D 性能 FAIL 不假稱解決 |
| Stage 3、完整聯盟、贊助、媒體、生涯 | DEFERRED | 不施工 | 保留 D16／Stage 3 Gate | 本輪到 Alpha 交付停止 |

Baseline 與全部原樣匯入檔 SHA：`evidence/baseline.json`。原主工作區五個 tracked 修改與既有候選不改。
