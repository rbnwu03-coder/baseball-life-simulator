# SYSTEM DEPENDENCIES —《在本壘板的後方》v0.5

> 設計依賴圖，不代表任何 consumer 已完成。**單一責任制**：正式棒球結果只由 Native Simulation 產生；世界／人物／媒體反應消費結果與合法賽前資料，不回寫賽果。

## A. Stage 1：最小配球可玩性鏈

```text
Native committed Match situation + historical pitches
  -> Catcher Observation projection (time/source/visibility)
  -> Wristband default hypothesis (scouting can be wrong/outdated)
  -> Player optional hypothesis override (PRIVATE PLAYER READ)
  -> Requested pitch type (must come from Pitcher Repertoire Source)
  -> Requested zone (must come from approved Zone Contract)
  -> Tactical admission / pitcher accepted or refused [future contract]
  -> Native Sequencing/Realization/OPA/Scoring
  -> committed pitch and PA record
  -> evidence about observation (support / contradict / inconclusive)
  -> next decision window
```

**絕對區分**：玩家假說 ≠ Hidden Batter Approach ≠ actual take/swing；requested ≠ accepted ≠ executed ≠ outcome。不得用 hypothesis 自行提高控球、直接寫 strike、或把 legacy `challenge/expand` 改成強制猜測正誤。

### 依賴順序與限制

| 節點 | 最小來源／出口 | 不可先行做的事 |
|---|---|---|
| Observation Source | 已提交局勢、身份、球數、投球歷史，帶 as-of 時間與 provenance | 使用未發生球、RNG、私有 recognition、隱藏心理 |
| Observation Projection | 公開 DTO，查詢唯讀，cold resume 同結果 | 查詢時重新執行投球／修改 Match |
| Hypothesis | 私人玩家假說，可修正；以證據支援／抵觸／未定表示 | 宣稱猜對／給判讀 buff |
| Pitcher Repertoire | 逐投手可信球種來源、World actor identity、revision | 每人預設全部全域球種 |
| Pitch request | 合法球種、admission／acceptance／execution | UI 自行假造 accepted pitchType |
| Zone request | 可驗證目標語義與分類／九宮格映射 | 17 格按鈕直接 map unknown target to middle |
| Batter Approach | 如要真實判讀正確，須真正可變動的投前 source & consumer | 用 swing/take 或執行期 propensity 當投前真值 |

## B. Stage 2：整場比賽

```text
Compressed native game simulation
  <-> legal hand-off to selected detailed PA
  -> committed official records / scoring
  -> native resume compressed (no double-count)
```

目前已驗證的 detailed baseline 只包含**空壘首打席自然四壞**；三振、擊球、守備終結及後續打席不能宣稱已具備。手動接管需有限代價，但其規則必須獲得 Game Flow owner 的正式支援。

## C. Stage 3：最小職業 RPG 閉環

```text
Committed match fact
  -> character observation / recognized evidence
  -> bounded off-field action (3–4 major slots/week design)
  -> knowledge/relationship/reputation/finance/behavior records
  -> legal pre-match preparation & lineup context
  -> NEXT Native match (not predetermined result)
```

**六個 NPC**：王牌投手、有心結的年輕投手、替補捕手、總教練、隨隊記者、贊助商聯絡人。**三場關鍵系列賽**的原型驗證完成前，不建大規模世界 AI。若場外行動對下一場玩法不產生意義：停止擴大 Stage 4。

## D. Stage 4–5：資訊與世界反應

```text
World fact / Match committed fact / NPC action
  -> information item {source, occurred_at, learned_at, public_at?, visibility}
  -> knowledge state by person, rumors, documents/traces
  -> reporter/social posts/fans/public versions (time-conditioned)
  -> group reputation estimates, NPC relationships, sponsor evaluations
  -> contract competition / opportunities / player money / behavior records
  -> subsequent actions, never retroactive Native result edits
```

- **金錢**：cash（可用）與 net worth（累積）。
- **名聲**：永久歷史榮譽與各群體依已知內容推導的當前聲望。
- **固定贊助商**：每品類 3 品牌，席次 1/2/4；競爭者共用；4 隊初期→6 隊後期，**席次不自動增長**。
- **腹黑**：Secret／Leverage／Action 具有來源、持有者、對象與痕跡；允許永久不曝光，不設超自然道德懲罰。僅改資訊／關係／機會／賽前安排。
- **媒體時間性**：不靠固定倒數，依人物動機與可取得資訊及證據進行條件式發酵；事件可跨球季再出現。

## E. 不跨越的 Authority Walls

1. `Native/Official Scoring`: 唯一計算球數、擊球、出局、跑壘、比分、賽果。
2. `World state`: 人物、隊伍、合約、資訊事件、時間與身份，不自行偽造 native 事件。
3. `Observation/Evidence`: 有 as-of、來源與權限；公開 projection 不可讀私有未來。
4. `Player choice & UI`: 玩家可見情報下的要求／推論；不充當模擬公式。
5. `Presentation`: 場景、分鏡、社群排版只能重播已提交狀態，查詢不消耗 Match RNG。

## F. 對 Codex 的施工守則

- 每輪先指出本輪要跨越哪一條 source→consumer 邊，證明合法 owner 與驗收後才修改。
- 不把所有未來 Stage 的 schema 預先塞入 Stage 1。
- 每一階段有趣味假設與砍線；優先 10 人左右 PC 小規模真人驗證，切片要可操作。
- 保留既有 integration candidates 與所有 Git worktrees，禁止未授權 commit／push／merge。

2026-12-20　[第二階段試玩與集中驗收](match-career-expansion-v1-0/README.md)
