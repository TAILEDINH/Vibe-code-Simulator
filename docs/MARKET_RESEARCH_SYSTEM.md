# Market Research System (4D Category-Integrated Workflow)

Implemented in `src/core/economy/categoryResearchTemplates.ts`, `src/core/economy/marketResearch.ts`, `src/components/ResearchReportCharts.tsx`, `src/components/MarketResearchPanel.tsx`, and `src/components/StudioProjectsPanel.tsx`.

## 4D Research Scope
`Product Category × Industry × Region × Customer Segment`

Supports all **10 exact Full Game `StudioIdeaCategory` IDs** through one shared research engine:
`website`, `mobile_app`, `desktop_software`, `game`, `automation_tool`, `marketing_campaign`, `content_system`, `research_product`, `data_analysis`, `digital_product`.

Each category uses a tailored metric template (`digitalization`, `platform_adoption`, `game_genre_players`, `workstation_os`, `automation_readiness`, `channel_reach`, `content_demand`, `research_adoption`, `data_maturity`, `digital_conversion`).

## Research-First Gated Flow
1. Select a product category inside Development.
2. Choose Industry, Region, Customer Segment, and Research Depth (`quick` Easy / `standard` Normal / `deep` + Academy Hard).
3. The existing right-hand Project Setup panel remains visible but blurred and non-interactive (`project-setup-locked-content`, `data-testid="project-setup-research-lock"`).
4. Run research via authoritative `GameClock` (`type: 'research'`). Cancellation is supported via `cancelMarketResearchAction`.
5. Inspect the completed report with 6 theme-aware bar/comparison charts (`TAM/SAM/SOM`, `Pool Funnel`, `Category Breakdown`, `Competition & Unserved Pool`, `Pricing Comparison`, `Segment Distribution`).
6. Confirm the product name (`confirmResearchProductNameAction`) to unlock the original Project Setup panel and link `researchReportId`, `targetMarketId`, `targetIndustryId`, `targetRegionId`, and `targetSegmentId` onto the project.

## Objective 3/11 & Data Transparency
- Objective 3/11 completes strictly once after a valid completed report meets the active difficulty's minimum depth.
- Pre-launch reports show `Demand Index (0..100)`, `Confidence (±uncertainty%)`, and `Est. Opportunity Score` — never fake player market share or pre-launch Actual PMF.
- Market-moving news marks affected reports `stale: true` without erasing or mutating original snapshots.
