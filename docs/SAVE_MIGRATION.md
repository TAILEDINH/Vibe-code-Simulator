# Save Migration (`v14 → v15`)

Implemented in `src/engine/storage.ts` (`parseAndApplyOffline`) and `src/core/economy/worldInit.ts` (`normalizeWorldEconomyOnLoad`).

## Guarantees
- Pre-migration backup is written to `vibe_code_save_pre_migration_v{version}` before migrating older schemas.
- `GAME_VERSION` bumped from `14` to `15`.
- Saves without `difficulty` default safely to `'normal'`.
- Saves without `economy` receive a deterministic `WorldEconomyState` with finite markets, competitors, news state, tax system, and 5-tier banking system.
- Player cash, Academy progress, and products are preserved verbatim — no cash is added/removed and no fake research reports are invented.
- Migration is fully idempotent across repeated save/load cycles.
- The Full Game save namespace (`ivcs_life_sim_save_v2`) is unchanged and isolated from Demo saves (`demo_*`).
