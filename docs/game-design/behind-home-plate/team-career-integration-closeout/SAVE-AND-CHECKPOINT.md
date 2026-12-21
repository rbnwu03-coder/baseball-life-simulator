# Save and Checkpoint

New career files:

- `series-career-v4.json`
- `series-checkpoint-v4.json`

The v4 schema is isolated from v1/v2/v3. Existing v1/v2/v3 files are preserved and are not migrated or replayed. `/classic` remains the historical entry.

Writes use checksum, atomic temporary files, active-state clone/transaction, replay/identity validation and command receipts. A checksum is integrity verification, not a malicious-cheat credential.
