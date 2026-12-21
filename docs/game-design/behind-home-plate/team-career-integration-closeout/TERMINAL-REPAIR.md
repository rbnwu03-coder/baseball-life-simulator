# Terminal Settlement Repair

## R1 Reproduction

Seed 73 was reproduced with a formal isolated v4 session:

- starting pitcher: `pitcher` (江越)
- replacement: `tides_reliever` (白川 誠)
- empty 7th-inning top substitution window
- checkpoint/load/cold continuation
- first terminal failure: 9th inning bottom, 3 outs, score 1-5
- error: `Game record integrity failed: pitcher-er-r:pitcher,pitcher-er-r:hawks-pitcher`

At failure, `pitcher` had R=5/ER=10 and `hawks-pitcher` R=1/ER=2. The pinned owner/projection applied provisional and reconstructed ER in a conflicting way.

## Adapter Result

Position changes now retain their actual `append()` eventId and sequence. No pinned Native, Scoring, RNG or run formula was modified. A broad ER reset was tested and rejected because it produced negative official projections in the 512-seed suite.

## Final Status

The minimal run-event pitcher context fix is applied in `alpha/series-native.cjs`.
Seed 73 now reaches one formal gameEnd at 1-5 with pitcher R/ER 5/5 and
`hawks-pitcher` R/ER 1/1. Chrome G07 reaches the third-game pregame.

R2 is blocked by pinned owner capability. No adapter modification can safely complete seed 73 terminal settlement without hiding or manufacturing ER/participant facts. G03 and G07 remain FAIL/NOT VERIFIED.
