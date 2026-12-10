# Asset & License Manifest — AI Factory Simulator

Every visual icon, illustration, character rig, 3D prop, and animation asset used in **AI Factory Simulator** is documented in [`ASSET_MANIFEST.json`](./ASSET_MANIFEST.json) and summarized below.

## Third-Party Libraries Verified for Commercial Use

| Library | Version | License | Source URL | Attribution Required | Usage |
|---|---|---|---|---|---|
| **Lucide Icons** (`lucide-react`) | `0.475.0` | **ISC License** | https://lucide.dev/ | No | Single uniform `1.75px` stroke interface icon system (`src/components/visuals/GameIcon.tsx` and UI views) |
| **Three.js** (`three`) | `0.187.0` | **MIT License** | https://threejs.org/ | No | Real-time 2.5D isometric procedural studio renderer |
| **Kenney Game Assets** *(Evaluated Reference)* | N/A | **CC0 1.0 Public Domain** | https://kenney.nl/assets | No | Proportion/silhouette study reference; all shipped props & SVGs are original project creations |

## Organized Asset Directory

- `assets/illustrations/ai-concepts/` — Original vector diagrams (`llm-core.svg`, `tokens-flow.svg`, `context-window.svg`, `router-network.svg`, `agi-frontier.svg`).
- `src/components/visuals/ProviderEmblem.tsx` — Original distinct geometric Provider marks (no external trademarks embedded; purely original geometric abstractions).
- `src/components/visuals/AgentRoleAvatar.tsx` — Original stylized adult-casual portraits for Planner, Researcher, Designer, Architect, Coder, QA Tester, Reviewer, and Subagents.
- `src/components/visuals/ConceptIllustrations.tsx` — Original 14-concept AI visual diagrams, 6 studio upgrade previews, and milestone graphics.
- `src/scene/characters.ts`, `src/scene/studioFurniture.ts`, `src/scene/StudioDiorama.ts` — Original procedural low-poly 3D studio environment, Router hub, Workflow board, Data archive, Role Agent rigs, and animated packet/status effects.
