# Standalone Professional Runtime 4.7

Requires Node.js 24+. Tested on Windows x64 with Node v24.19.0. Uses Node built-ins only; no npm install. This folder is the complete distribution: no original repository, worktree, audit or past evidence is needed.

From this directory:

```text
node bin/runtime.cjs baseline --test-only --out run-data
node tests/reproduce.cjs
```

`reproduce` copies this folder to a new system temp directory, completes a clean baseline, commits a fifth-inning Session, exits that producer, moves to another package copy and cold-resumes the same game. The comparison files and read logs are produced in that temp directory. Test support is made unavailable to the restored package. No past execution evidence is used as a baseline.

The baseline/checkpoint commands explicitly create TEST ONLY players. The public Node entry is `portable-runtime.cjs`; it exposes Session, WorldResult, ResultSave and FileStore. Restore does not require `test-support/`. Do not expose the complete Node API or VM evaluator to an HTML renderer.

`source-manifest.json` and `release-pin.cjs` validate declared local code. Runtime fingerprints use logical relative paths and verified bytes, so moving this folder preserves identity. An explicit, pinned S4.6 compatibility profile accepts its unchanged Session 0.1 without changing the saved profile or Match state; unknown profiles/versions are rejected. This is integrity checking, not a security signature.

Node 24 disables fsync while its Permission Model is enabled. The test checkpoint/driver therefore use a recorded read/import guard; baseline, cold resume and negative checks use both that guard and explicit Node filesystem permissions. The atomic FileStore retains fsync and its original commit protocol. The guards demonstrate trusted-program dependency isolation; they are not a malicious-code sandbox.

This is a compressed-PA/fixed-lineup runtime. `nativeAutomatic` is not player catcher pitch selection. The `readiness` test is a host-boundary proof, not a PC UI. No browser, Electron package, league season, substitution, extra-inning, money, reputation or NPC feature is delivered.
