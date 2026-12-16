# 《在本壘板的後方》PC Catcher Sprint 5.0A.3

2026-11-26，Asia/Taipei。**FIRST_LEGAL_NATIVE_TERMINAL_PA_SETTLED**。

第一個由玩家捕手真正參與、原 Native producer 自然產生並正式結算的 terminal PA 已成立：**seed3、6顆 expand 意圖，末球四壞保送**。原 Native owner 完成打者一壘授壘、PA關閉與打序推進；原 GameRecord/OfficialScoring 記錄打者 PA=1/BB=1/AB=0、投手 BF=1/BB=1。outs仍0，Match未完成，World結果仍0。

**僅限 TEST ONLY、首個PA、無跑者的自然 walk；其他 terminal 仍 BLOCKED。** 沒有預設第三好球被接住、把 ball in play 當出局、手填跑者、補算 compressed PA 或新增投球/跑壘/守備計算器。

| Gate | 結果 | 實際證據範圍 |
| --- | --- | --- |
| 1 — Terminal Source Completeness | **LIMITED PASS** | 一種完整來源鏈：無跑者 Native walk；接原 runner/order/PA/mental/scorer owners |
| 2 — Genuine Terminal PA | **LIMITED PASS** | 玩家 expand → 原 Tactical/Sequencing/OPA → 自然 ball4 → 正式完成一個 PA |
| 3 — Official Settlement | **LIMITED PASS** | walk的授壘、PA/BB/BF、AB0、outs0、record與Match一致；其他類型未接通 |
| 4 — Transaction & Replay | **PASS** | 7個故障位置、group原子性、receipt重送、來源/身分/舊window/已完成PA拒絕 |
| 5 — Cold Persistence | **PASS** | JSON三程序：末球前恢復後自然結算、已完成PA再恢復、零重投/runner settlement/scoring apply、全 baseline 相等 |
| 6 — Baseline Preservation | **PASS** | 三種non-terminal路徑的Native event/state/RNG全等、舊human三程序、心理10/10、S4.7九局/World once-only/舊保存、高中4/4、guards及Git/SHA |
| 7 — Next PA Readiness | **READINESS ONLY** | 原打序已決定下一打者；尚未開新PA/window或多打席循環 |
| 8 — PC UI | **NOT IMPLEMENTED** | Node tests不代表PC介面通過 |

## 首個 terminal chronology

| Pitch | Human intent | 原 Native result | Count after | Detailed RNG cursor |
| --- | --- | --- | --- | --- |
| 1 | expand | ball | 1–0 | 6 |
| 2 | expand | calledStrike | 1–1 | 12 |
| 3 | expand | ball | 2–1 | 18 |
| 4 | expand | calledStrike | 2–2 | 24 |
| 5 | expand | ball | 3–2 | 30 |
| 6 | expand | ball / walk | 4–2 | 36 |

末球原 Tactical 接納 edgeStrike，原 realization 實現為 chasePitch，打者 take，成為第四顆 ball。兩筆 terminal group 事件為 `pitchCountResolved`（sequence6）及 `plateAppearance`（sequence7），由同一 command/receipt 接收。PA completed/resultApplied，window=null；完整 game仍在進行。

## 交付及正向證據

- [Terminal Admission Matrix](TERMINAL-ADMISSION-MATRIX.md)：第三好球、walk、BIP、foul/bunt、uncaught third strike、awaitingDefense 的來源、owner、依賴及接納範圍。
- [最小正式 terminal settlement contract](TERMINAL-SETTLEMENT-CONTRACT.md)：原 runner/order/mental/PA/scorer接線、event group、receipt、保存與Next PA缺口。
- [完整首例 witness](evidence/first-terminal-witness.json)：從第一球到末球的所有 intent/accepted/execution/outcome、counts、RNG、commands/receipts、原 runner proof、Match/record、重送與有界seed discovery。seed1自然三振及seed2自然BIP皆拒絕，沒有改結果繼續同PA。
- [正式紀錄/統計](evidence/official-terminal-settlement.json)、[七位置故障原子性](evidence/terminal-atomicity.json)、[已完成PA保存/竄改拒絕/receipt replay](evidence/terminal-persistence-validation.json)。
- [Terminal三程序cold resume](evidence/terminal-cold-persistence.json)、[完整resume telemetry](evidence/terminal-cold/resume.json)、[尚未接通類型及Next PA readiness](evidence/terminal-blockers-and-next-pa.json)。
- [新舊non-terminal真實Native全等](evidence/nonterminal-preservation.json)、[舊human三程序](evidence/human-cold-persistence.json)、[心理10/10](evidence/source.stdout.log)、[九局/World/Save/高中回歸](evidence/preservation.json)、[原compressed guards/pending refusal](evidence/compressed-guard-isolation.json)。
- [實作差異/SHA](evidence/implementation-diff.json)、[實際review diff](evidence/implementation.patch)、[上游168檔原bytes](evidence/baseline-copy.json)、[source anchors](evidence/source-anchors.json)、[驗證總結](evidence/verification.json)、[Git/來源保護](evidence/protection.json)、[完整交付SHA](evidence/delivery-manifest.json)。

## 實作及版本

[candidate/index.cjs](candidate/index.cjs) 為可攜入口；新增 [terminal.cjs](candidate/terminal.cjs)，對原 shared Native PA award/order及原 OPA/Sequencing 做最小接線。沿用並擴充 [event/fold](candidate/contract.cjs)、[transaction/session](candidate/host.cjs)、[GameRecord/scorer adapter](candidate/record.cjs)。原 Human Catcher Authority / 真正Tactical consumer保持，Host DTO只補上已完成PA的安全closed view，沒有新增UI。

新profile/source/event/Snapshot為0.3、receipt0.3、Session為 `professional-terminal-pa-session-save/0.1`。新增Factory entry context pin、walk-only admission及完整group validation；原automatic及5.0A.2 formats/profile/pending guards不變。

| Source pin | SHA-256 |
| --- | --- |
| Git HEAD | `39d90f6c02362dc60d5c76430790a00cbceab043` |
| S4.7 runtime | `2348f1016d5a8ce293b59d34122fdc54e4fc6351f03b8801698738d5d2c5e625` |
| Psychological source | `b0102641f19b21840c73f91ed0daee36e297e0f9b2805caccfce66d8e3121e6c` |
| Detailed PA 5.0A.1-P | `abdff6fde7b6bbf7250239fcd8bd51f179a26c7f8fbe5775f280750b3656dfc1` |
| 直接Human Intent 5.0A.2 | `b42fdccec7a6384e43d2292aa104244ad7ad9c329ed1a72d0a84f343715e18c5` |
| 本候選terminal runtime | `ab2ce2cc43d77ccf2f979b9ae0d24249c005883c27605b236b501c041efa33a2` |

正式branch仍為 `integration/professional-runtime-s4-7-2026-11-24`，package位於 `.worktrees/professional-runtime-integration-s4-7/packages/professional-runtime/`。所有施工都在本新目錄，原checkpoint/32個既有工作樹/來源/交付保留；未commit/push/merge/checkout/reset/clean/stash/stage或改refs，未建立新工作樹或大型備份。沒有重跑過去廣泛來源稽核。

## 重現與保存範圍

Windows / Node v24.19.0，Node built-ins，無需npm install。從本目錄：

```powershell
node verify.cjs
```

只執行列明的terminal4項、non-terminal定向比較、terminal及舊human cold、心理10項、原automatic/World/Save/高中preservation及Git/source保護。已存在的source/Git baseline不重新capture。

```powershell
node verify.cjs --summarize
```

此命令只核既有證據、來源bytes、source SHA及Git。單跑：`node run-checks.cjs terminal` 或 `node run-checks.cjs cold`。`tests/discover.cjs` 使用合法source-only restore及正式初始化做有界seed探索，不注入pitch/outcome。

Cold restore保留原正式資料，執行來源/fold/Native-stat/scorer receipt驗證投影；不呼叫已發生pitch、runner settlement或OfficialScoring.apply。**JSON cold resume不等同durable FileStore、CAS或實體斷電驗證。** legacy regression依賴列明的原唯讀controls；產品terminal cold restore在移走所有test-support後仍通過。

下一個PC操作切片仍需新的PA/window與current-batter/control binding admission、runner-present context及現有pitcher mental/history的正確延續；其他terminal、完整比賽、World detailed result、PC UI均未施工。本Sprint完成後停止。
