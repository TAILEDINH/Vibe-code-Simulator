# Difficulty Modes & Hard Mode Academy Curriculum

Implemented in `src/core/economy/difficulty.ts` and `game-data/difficulty/profiles.json`.

| Parameter | Easy | Normal | Hard |
|---|---:|---:|---:|
| Starting Cash | `$220` | `$120` | `$65` |
| Living Cost Multiplier | `0.72x` | `1.00x` | `1.32x` |
| Job Income Multiplier | `1.35x` | `1.00x` | `0.85x` |
| Operating Cost Multiplier | `0.80x` | `1.00x` | `1.25x` |
| Minimum Research Depth | `quick` | `standard` | `deep` |
| Tax Jurisdiction | `jurisdiction_easy` | `jurisdiction_normal` | `jurisdiction_hard` |
| Hard Academy Gating | `false` | `false` | `true` |

## Hard Mode Mandatory Curriculum
`HARD_MODE_MANDATORY_CURRICULUM` maps real lessons from all 5 Academy tracks and `GLOSSARY_VIDEO_CATALOG` entries to five progression gates: `deep_research_interpretation`, `advanced_scope`, `advanced_design`, `advanced_implementation`, and `advanced_qa_security`. Unlocking requires both canonical lesson completion and real media playback completion (`videoWatchedPct >= 0.85` or `videoCompletedAtSimMs != null`).

Legacy saves without difficulty metadata migrate safely to `normal`.
