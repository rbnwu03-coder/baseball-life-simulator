# G01-G08 Verification

| Gate | Status | Evidence |
|---|---|---|
| G01 | PASS | HEAD c9594fa2; 2068 pins verified |
| G02 | PASS | roster-identity 7 games; team-series-loop 7 games |
| G03 | PASS | seed 73 swap; unique gameEnd; pitcher R/ER 5/5; hawks R/ER 1/1 |
| G04 | PASS | catcher talk; battery/film branch |
| G05 | PASS | v4 isolated; v2/v3 reject/retain |
| G06 | PASS | 512-seed formal series-loop |
| G07 | PASS | Chrome seed 73 first/second/third; swap, checkpoint, cold restart, manual PAs |
| G08 | PASS | P0 complete; closeout can proceed to commit/push |

## Commands

- `node alpha/server.cjs --check`
- `node tests/alpha/roster-identity.cjs`
- `node tests/alpha/team-series-loop.cjs`
- `node tests/alpha/midgame-substitution-and-save.cjs`
- `node tests/alpha/series-loop.cjs`
- `node tests/alpha/terminal-settlement-seed73.cjs`
- `node tests/alpha/stage3-g07-terminal-repair.cjs`
