# Visual Research & Design System — AI Factory Simulator

**Official Art Direction:** *2.5D Isometric Stylized Low-Poly Cozy Tech Studio*
**Creative Principle:** *Show the System. Don't Just Describe the System.*

---

## 1. Competitive Visual Communication Research

### 1.1 Little Big Workshop
- **Reference:** https://www.thqnordicmobile.com/en/games/little-big-workshop/
- **What Makes It Visually Effective:** Presents an entire production organization as a living, cozy tabletop diorama where every machine, workbench, and worker communicates state spatially. Bottlenecks and active work are visible directly on workstations without forcing the player into spreadsheets.
- **Design Principle Adapted:** Each AI stage and workstation sits physically inside the isometric tech studio (Developer Workstation, AI Co-Working Pod, Wall Workflow Board, Knowledge Bookshelf, QA Bench, Network Router Hub, Twin Cloud Racks). Upgrades visibly grow the studio rather than unlocking hidden text modifiers.
- **Elements NOT Copied:** No toy-wood tabletop framing, mechanical woodworking machinery, or identical miniature mannequin workers.
- **How It Improves AI Factory Simulator:** Turns intangible SaaS concepts (AI prompts, model inference, QA debugging, hosting capacity) into tangible studio stations where specialized Agent characters walk, sit, type, sketch, and inspect builds.

### 1.2 Two Point Campus
- **Reference:** https://www.twopointstudios.com/en/games/two-point-campus
- **What Makes It Visually Effective:** Communicates character state, learning progress, and room specialization through expressive silhouettes, thought/status badges, warm inviting lighting, and non-intrusive edge HUD controls that leave ~85%+ of the viewport open to the living campus.
- **Design Principle Adapted:** Distinct silhouettes & accessories per role (Planner, Researcher, Designer, Architect, Coder, QA Tester, Reviewer), clear floating status beacons for Human-in-the-Loop (HITL) approvals and Quota Exhaustion pauses, and visual room progression from a single-desk apartment to a specialized AI Studio.
- **Elements NOT Copied:** Exaggerated slapstick comedy machines, cartoonish bulbous anatomy, or goofy academic gag props. Keeps adult-casual warm low-poly studio proportions.
- **How It Improves AI Factory Simulator:** Eliminates generic identical robot clones; lets players tell at a glance whether their studio is researching, coding in parallel, testing QA defects, or waiting on human sign-off.

### 1.3 shapez
- **Reference:** https://store.steampowered.com/app/1318690/
- **What Makes It Visually Effective:** Strips technical abstraction to pure geometric symbols and directional movement. Inputs, transformations, splits, merges, and capacity bottlenecks read in fractions of a second via shape + color-coded streams and pulsing flow paths.
- **Design Principle Adapted:** Distinct geometric Provider emblems paired with color-blind-safe shape language, flowing token packet animations (input packets entering computational cores, output tokens exiting), and connected node-and-edge Workflow Pipeline Diagrams showing sequential vs. parallel branches.
- **Elements NOT Copied:** Pure flat minimalist void canvas or literal RGB shape cutting/painting mechanics.
- **How It Improves AI Factory Simulator:** Makes Tokens, Context Window capacity, Model specialization, and Parallel Sub-agent Orchestration immediately intuitive before a player reads a single sentence.

### 1.4 Factorio
- **Reference:** https://www.factorio.com/support/press-kit
- **What Makes It Visually Effective:** Clear visual machine connections, directional throughput readouts, unmistakable status alerts anchored directly over starved/blocked nodes, and toggleable system visualizations showing network dependencies.
- **Design Principle Adapted:** Live **Router Network Diagram** showing project requests entering a central Routing Hub and branching to owned Provider Account nodes with real quota reservoirs, health lights, failover arrows, and clear exhausted/paused alerts.
- **Elements NOT Copied:** Dark grim-industrial aesthetics, heavy metallic piping, or dense combat/pollution logistics overlays.
- **How It Improves AI Factory Simulator:** Clarifies why a project pauses in Manual Mode before unlocking the Router, and shows live failover paths once the Router upgrade is unlocked and enabled.

---

## 2. Visual Asset & License Strategy

- **Primary Icon Family:** **Lucide Icons** (`lucide-react`, ISC License — https://lucide.dev/ & https://github.com/lucide-icons/lucide/blob/main/LICENSE). Single consistent `1.75px` stroke weight across all UI domains (no mixed icon packs, no emoji carrying core navigation/systems).
- **Researched Reference Libraries (Verified Open Licenses):**
  - *Kenney Assets* (CC0 1.0 Public Domain — https://kenney.nl/assets, https://kenney.nl/support) evaluated as structural 2.5D UI/prop proportion reference.
  - *Tabler Icons* (MIT — https://tabler.io/icons) and *Material Symbols* (Apache 2.0 — https://fonts.google.com/icons) evaluated and intentionally excluded from mixing in favor of keeping a single uniform Lucide stroke family.
- **Original Assets Created for AI Factory Simulator:**
  - Custom geometric SVG emblems per AI Provider (`OpenAI`, `Anthropic`, `Google`, `DeepSeek`, `xAI`, `Mistral`, `Qwen`, `Kimi`, `GLM`, `MiniMax`, `Llama`, `Cohere`, `OpenRouter`).
  - Original SVG Agent Role Portraits (humanized cozy-tech adult specialists, never generic cloned bots).
  - Original Isometric Concept Illustrations (`llm-core`, `tokens-flow`, `context-window`, `router-network`, `agi-frontier`, upgrade previews, empty/milestone states).
  - Original Procedural Low-Poly 3D Studio Environment, Furniture, Router Hub, Workflow Board, Agent Rigs & Token Packet Streams (`src/scene/*` in Three.js).
  - Documented in `assets/ASSET_MANIFEST.json` & `assets/ASSET_MANIFEST.md`.

---

## 3. Visual Design Rules & System Tokens

| Rule | Specification |
|---|---|
| **Surface Palette** | Warm Studio Paper `#fcfaf5`, Paper Tint `#f8f5ee`, Warm Cream `#e9e2d5`, Isometric Sky `#c7d2c1`, Soft Border `#dad1c2`, Strong Border `#c3b7a3` |
| **Typography** | Primary UI: `'Be Vietnam Pro', sans-serif` (weights 500/600/700/800); Quantitative/Timers/Tokens: `'JetBrains Mono', monospace` with `tabular-nums` |
| **Semantic Colors** | Teal `#55aeb5` / `#347d83` (Healthy / Active / Ready), Sage `#758a85` (Completed / Owned), Amber `#e7a45b` / `#a66926` (Warning / Low Quota / HITL Gate), Coral-Red `#c44536` (Exhausted / Error / Defect), Slate `#333d4b` (Primary Ink) |
| **Role Identity Colors** | Planner `#4f635e`, Researcher `#3b82f6`, Designer `#d97757`, Architect `#6366f1`, Coder `#0f766e`, QA `#b45309`, Reviewer `#7c3aed`, Subagent `#0284c7` (paired with distinct role icons/accessories, never color-only) |
| **Icon Sizes & Stroke** | Inline pills/badges `12–13px`, Standard buttons/labels `15–16px`, Section/Card headers `18–20px`, Empty states/Modals `24px`; Uniform Lucide `strokeWidth={1.75}` |
| **Radii & Borders** | Cards `14px`, Nested panels `11px`, Buttons/Inputs `9–10px`, Badges/Pills `999px` pill; `1px` crisp cream-taupe borders |
| **Shadows & Lighting** | Ambient warm hemisphere lighting (`0xfff9ee` / `0x848f82`) + soft key directional shadow; HUD shadow `0 10px 26px rgba(36,44,55,0.16)` |
| **Motion & Timing** | UI state transitions `150–250ms ease`, Packet flow cycles `1.6–2.8s linear`, Three.js diorama target `60 FPS`, strict `@media (prefers-reduced-motion: reduce)` pause support |
| **Information Density** | Visual-first: Diagram/Meter → Key Stat Pill → Single Action. Keep prose <= 1–2 short lines; collapse long audit logs behind an expandable drawer |
| **Accessibility** | Never rely on color alone (always pair shape/emblem + icon + semantic text label); provide `aria-label` / `title` on visual icons; responsive breakpoints at `<= 900px` and `<= 640px` |
