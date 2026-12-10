# Art Direction Document — Idle Vibe Code Simulator

**Visual Pillar:** *2.5D Isometric Stylized Low-Poly Cozy Tech Studio*

This document defines the official visual benchmark, spatial architecture, character silhouettes, material palette, and UI integration rules for **Idle Vibe Code Simulator**.

---

## 1. Camera, Projection & Diorama Philosophy

- **Camera:** Fixed **Orthographic Isometric** camera (`camera.position = (11.5, 10.2, 11.5)`, looking toward `(0.2, 0.5, 0.1)`).
- **Framing:** The studio sits on an elevated Graphite (`#333D4B`) and Walnut (`#8E6644`) diorama plinth surrounded by Warm Cream (`#E9E2D5`) space, making the studio immediately read as a tactile miniature startup rather than a flat SaaS dashboard.
- **Navigation:** Smooth clamped drag-panning and scroll/HUD zoom (`0.75x–1.55x`) keep the fixed isometric projection intact without jarring perspective distortion.
- **Scale Consistency:** Standardized `1 unit = 1 meter` world scale across floor tiles (`0.96 × 0.96m`), desks (`0.72m` height), chairs, server racks, and characters (`~1.0m` human height).

---

## 2. Official Color Palette

| Color Role | Hex | Usage in 3D Scene & 2D HUD |
| :--- | :--- | :--- |
| **Warm Cream** | `#E9E2D5` | Scene backdrop, cutaway studio walls, base neutral tone |
| **Paper Cream** | `#F6F2EA` / `#FCFAF5` | Translucent floating HUD pills, cards, drawers |
| **Sage** | `#758A85` | Founder sweater, rugs, chairs, Sentinel QA chassis, secondary pills |
| **Teal** | `#55AEB5` | Primary action buttons, Nova Pro accents, monitor code highlights, server LEDs |
| **Amber** | `#E7A45B` | Sparky v1 utility apron, brass desk lamp, mugs, sticky notes, warning/build indicators |
| **Graphite** | `#333D4B` | Typography, diorama plinth, baseboards, monitor frames, server racks, dock active state |

*Material Rules:* Low-poly faceted geometry (`flatShading: true`), high matte roughness (`0.78–0.90`) on wood, fabric, and walls, moderate metallic sheen (`0.2–0.4`) only on hardware trims, and soft `PCFSoftShadowMap` shadows lit by a warm key directional light + cool sky hemisphere fill.

---

## 3. Spatial Zones & Visual Upgrade Progression

The 8×8m starter diorama separates gameplay into five readable, clickable zones:

1. **Founder Workstation (`workspace`):** Oak desk, Sage chair & rug, brass lamp, coffee mug, and live CanvasTexture monitor.
   - *Upgrade (`dual_monitors`):* Adds a second angled widescreen display with Teal glow.
2. **Agent Co-Working Pod (`projects`):** Collaborative oak desk, live secondary display, standing whiteboard with colorful sticky notes, and potted monstera.
3. **Learning Corner (`academy`):** Starter side table with stacked reference books.
   - *Upgrade (`learning_corner`):* Adds a full walnut bookshelf, Sage lounge armchair, and espresso station with animated rising steam wisps.
4. **Studio Workbench (`upgrades`):** Compact hardware bench with toolbox.
   - *Upgrade (`qa_sandbox`):* Adds a multi-device QA testing stand and Teal verification monitor.
   - *Upgrade (`prompt_playbook`):* Adds color-coded prompt engineering binders.
5. **Server & Launch Corner (`portfolio`):** Starter router pedestal.
   - *Upgrade (`cloud_autoscaler`):* Adds twin Graphite server racks with blinking Teal & Amber status LEDs.
6. **Micro-Studio Extension (`micro_studio`):** Expands the diorama plinth rightward with a sunlit oak lounge, ficus tree, Teal sofa, and coffee table.
7. **Expansion Pad:** Subtle recessed chalk-sage pad along the front plinth edge foreshadows Phase 2 multi-room expansion.

---

## 4. Character & AI Agent Visual Identities

Every character uses a distinct silhouette, color signature, and accessory set (both in 3D and in 2D SVG portraits in `src/components/AgentAvatar.tsx`):

| Character | Role | Silhouette & Visual Signature | Animation States |
| :--- | :--- | :--- | :--- |
| **Founder** | Player | Human in Sage sweater, cream collar, Graphite trousers, and glasses | Types at desk when building, walks to Learning Corner when studying, gentle idle look |
| **Sparky v1** | Builder (Basic) | Compact box-chassis cream bot with Amber utility apron, single warm optic, spring antenna | Bouncy idle bob, alternating tool-arm typing during builds |
| **Nova Pro** | Builder (Advanced) | Tall tapered Graphite & Teal android with hovering angular shoulder fins and cyan visor | Smooth levitation, synchronized fin hover, rapid dual-arm synthesis |
| **Muse UI** | Designer (Specialist) | Curved cream & coral-amber artisan wearing a tilted beret, holding a stylus with orbiting swatches | Gentle sway, stylus sketching motion during builds |
| **Sentinel QA** | QA Inspector (Specialist) | Broad hex-shouldered Sage & Graphite inspector with asymmetrical Teal scanner monocle and checklist tablet | Steady stance, head scan & tablet inspection motion |
| **Researcher** *(Phase 2 ready)* | Researcher | Compact Teal & Cream scholar silhouette with floating Amber data prism | Gentle bob + orbiting data prism |

---

## 5. 2D Game HUD Integration & Anti-Patterns

- **Floating HUD Layering:** The 3D studio fills 100% of the viewport. Top status pills, a compact bottom-left contextual cue, and a centered bottom dock keep the center unobstructed. Management screens open inside a right-hand slide-over drawer (`min(680px, calc(100vw - 32px))`) so the living studio remains visible beside the work panel.
- **Iconography:** Lucide vector icons and matching custom SVG portraits only — **no emojis** as UI icons.
- **Strictly Avoided Styles:** Flat SaaS dashboards, pixel art, voxel blocks, dark cyberpunk neon, photorealism, or clashing stock illustrations.
