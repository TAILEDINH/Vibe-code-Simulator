# Declarative Mod Data Format (`schemaVersion: 1`)

Content manifests live under `game-data/` and are validated by `src/core/economy/modDataValidator.ts` (`validateModDataBundle`).

```text
game-data/
├── difficulty/profiles.json
├── industries/industries.json
├── regions/regions.json
├── customer-segments/segments.json
├── markets/seed-markets.json
├── competitors/competitors.json
├── news/templates.json
├── taxation/jurisdictions.json
├── banking/banks.json
├── providers/fictional-providers.json
└── models/fictional-models.json
```

## Validation Rules
- Exact `schemaVersion: 1` required.
- Unique stable non-empty `id` per section; unauthorized base ID overrides rejected when `allowOverrides` is `false`.
- Cross-references verified (`industryId`, `regionId`, `segmentId`, `competitorInitialShares` keys).
- Numeric bounds enforced (positive capacities/WTP, shares summing `<= 1.0`, `availablePoolUsd <= lendingCapitalUsd`, strictly increasing tax brackets).
- Pure declarative JSON only — zero arbitrary scripts or code execution.
