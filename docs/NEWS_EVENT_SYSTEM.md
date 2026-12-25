# Dynamic News & Economic Events System

Implemented in `src/core/economy/newsEngine.ts`, `game-data/news/templates.json`, and `src/components/EconomyNewsModal.tsx`.

## Offline & Deterministic Design
- Covers all 10 categories: `ai_tech`, `provider_industry`, `real_estate`, `business`, `economy`, `regulation`, `security`, `banking`, `customer_trends`, `market_competition`.
- Supports `scheduled`, `chained` (`prerequisiteEventId` + `delayAfterPrerequisiteDays`), and deterministic `random` triggers seeded from `worldSeed + currentDay`.
- Zero remote APIs or real-world news dependencies.

## Effect Lifecycles & Idempotency
- Supported modes: `immediate`, `temporary`, `gradual`, `decaying`, `permanent`.
- Every triggered template ID is stored in `triggeredTemplateIds` to prevent duplicate publication or effects across saves, loads, or fast-forward.
- Temporary/decaying deltas are stored in `appliedDeltas` and cleanly reversed when `currentDay >= expiresAtDay`.
- Model releases add new fictional models (`game-data/models/fictional-models.json`) into `aiCore.models` without silently altering active projects.
