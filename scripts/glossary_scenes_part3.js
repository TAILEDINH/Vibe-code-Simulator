// Bespoke 24fps Canvas 2D Storyboards — Videos 5, 6, and 7
// Video 5: glossary_hitl_gate (Human Approval Gates / HITL — architectural control console, zero generic stick figures)
// Video 6: glossary_qa_station (QA & Evaluation Bench)
// Video 7: glossary_agi_frontier (AGI Frontier Research — calm, scientifically accurate, zero hype)

window.GLOSSARY_SCENES['glossary_hitl_gate'] = {
  scenes: [
    // Scene 1: "Human-in-the-Loop gates insert deliberate Founder checkpoints inside autonomous pipelines."
    {
      cameras: [
        { t: 0.0, cx: 930, cy: 525, zoom: 1.04 },
        { t: 0.55, cx: 960, cy: 530, zoom: 1.0 },
        { t: 1.0, cx: 990, cy: 525, zoom: 1.03 },
      ],
      render(ctx, t, gt) {
        drawStudioGridBg(ctx, PAL.AMBER);
        sceneBadge(ctx, 'HITL CHECKPOINT', 'Deliberate Founder Checkpoints Inside Autonomous Pipelines', PAL.AMBER, t * 3.0);

        // Top pipeline track container
        rbox(ctx, 84, 182, 1752, 396, { fill: PAL.CARD_DARK, outline: PAL.BORDER_DARK, lineWidth: 3, radius: 24, shadow: true });
        pill(ctx, 118, 212, 'AUTONOMOUS STUDIO PIPELINE', { bg: PAL.BLUE_BG, fg: PAL.CYAN, outline: PAL.BLUE });
        pill(ctx, 1468, 212, 'STATE: AWAITING SIGN-OFF', { bg: PAL.AMBER_BG, fg: PAL.AMBER, outline: PAL.AMBER });

        // Left autonomous stages
        const leftStages = [
          { x: 120, title: '1. Planner', sub: 'PRD & Scope', col: PAL.CYAN, done: true },
          { x: 430, title: '2. Architect', sub: 'API & Schema', col: PAL.VIOLET, done: true },
        ];
        leftStages.forEach((st) => {
          rbox(ctx, st.x, 304, 250, 214, { fill: PAL.CARD_DEEP, outline: st.col, lineWidth: 3, radius: 18 });
          drawStatusDot(ctx, st.x + 34, 344, PAL.GREEN, gt * 1.1, 8);
          drawText(ctx, 'DONE', st.x + 220, 344, { font: F.MONO_SM, fill: PAL.GREEN_SOFT, align: 'right', baseline: 'middle' });
          drawText(ctx, st.title, st.x + 26, 386, { font: F.H3, fill: PAL.INK_LIGHT, maxWidth: 198 });
          drawText(ctx, st.sub, st.x + 26, 434, { font: F.CAP, fill: PAL.INK_SLATE, maxWidth: 198 });
          drawProgressBar(ctx, st.x + 26, 478, 198, 14, 1.0, { fill: st.col });
        });

        flowArrow(ctx, 376, 412, 424, 412, { color: PAL.CYAN, width: 5, progress: clamp(t * 3.5), pulsePhase: gt * 1.4 });
        flowArrow(ctx, 686, 412, 774, 412, { color: PAL.AMBER, width: 5, progress: clamp((t - 0.1) * 3.0), pulsePhase: gt * 1.3 });

        // Central glowing HITL Approval Gate Bridge
        const gatePulse = 0.5 + 0.5 * Math.sin(gt * 4.5);
        rbox(ctx, 784, 272, 360, 276, {
          fill: PAL.AMBER_BG,
          outline: PAL.AMBER,
          lineWidth: 4.5,
          radius: 22,
          shadow: true,
          glow: PAL.AMBER,
        });
        // Vertical glowing checkpoint beam behind header
        ctx.save();
        ctx.strokeStyle = rgba(PAL.AMBER, 0.25 + gatePulse * 0.35);
        ctx.lineWidth = 4;
        ctx.setLineDash([10, 8]);
        ctx.beginPath();
        ctx.moveTo(964, 240);
        ctx.lineTo(964, 272);
        ctx.moveTo(964, 548);
        ctx.lineTo(964, 578);
        ctx.stroke();
        ctx.restore();

        drawIcon(ctx, 'shield', 844, 330, 42, PAL.AMBER);
        pill(ctx, 884, 308, 'FOUNDER GATE', { bg: PAL.AMBER, fg: PAL.INK_DARK });
        drawText(ctx, 'HITL Approval', 816, 376, { font: F.H3, fill: PAL.INK_LIGHT, maxWidth: 296 });
        drawText(ctx, 'Pipeline pauses here until\nexplicit review & sign-off', 816, 422, { font: F.CAP, fill: PAL.AMBER_SOFT, lineHeight: 28, maxWidth: 296 });
        rbox(ctx, 816, 488, 296, 40, { fill: PAL.CARD_DEEP, outline: PAL.AMBER, lineWidth: 2, radius: 10 });
        drawStatusDot(ctx, 842, 508, PAL.AMBER, gt * 1.8, 7);
        drawText(ctx, 'HOLDING ARTIFACT #04', 864, 508, { font: F.MONO_SM, fill: PAL.AMBER, baseline: 'middle', maxWidth: 234 });

        // Downstream gated stages (waiting cleanly)
        flowArrow(ctx, 1152, 412, 1244, 412, { color: PAL.BORDER_DARK, width: 5, progress: 1.0, dashed: true, label: 'LOCKED' });

        const rightStages = [
          { x: 1254, title: '3. Build Fleet', sub: 'Code & Assets' },
          { x: 1546, title: '4. Release', sub: 'Deploy & Ads' },
        ];
        rightStages.forEach((st) => {
          rbox(ctx, st.x, 304, 250, 214, { fill: PAL.CARD_DEEP, outline: PAL.BORDER_DARK, lineWidth: 2.5, radius: 18, alpha: 0.85 });
          drawIcon(ctx, 'lock', st.x + 214, 344, 24, PAL.INK_SLATE);
          drawText(ctx, 'WAITING', st.x + 26, 334, { font: F.MONO_SM, fill: PAL.INK_SLATE });
          drawText(ctx, st.title, st.x + 26, 386, { font: F.H3, fill: PAL.INK_SLATE, maxWidth: 198 });
          drawText(ctx, st.sub, st.x + 26, 434, { font: F.CAP, fill: PAL.INK_MUTED, maxWidth: 198 });
          drawProgressBar(ctx, st.x + 26, 478, 198, 14, 0.0, { fill: PAL.BORDER_DARK });
        });

        // Bottom 3 architectural callout cards (above subtitle dock y=840)
        const pillars = [
          { x: 84, title: 'Zero Unchecked Drift', body: 'AI cannot leap straight from draft idea to costly code.', col: PAL.CYAN },
          { x: 682, title: 'Zero Micromanagement', body: 'Pauses only at major architectural & financial milestones.', col: PAL.AMBER },
          { x: 1280, title: 'Full Audit Trail', body: 'Every release records who approved what & when.', col: PAL.GREEN },
        ];
        pillars.forEach((p, idx) => {
          const reveal = easeOutCubic(clamp((t - 0.18 - idx * 0.12) * 3.0));
          const dy = (1 - reveal) * 24;
          rbox(ctx, p.x, 622 + dy, 556, 184, { fill: PAL.CARD_DARK_2, outline: p.col, lineWidth: 3, radius: 18, alpha: reveal, shadow: true });
          ctx.save();
          ctx.globalAlpha *= reveal;
          drawStatusDot(ctx, p.x + 34, 666 + dy, p.col, gt + idx * 0.3, 8);
          drawText(ctx, p.title, p.x + 58, 650 + dy, { font: F.H3, fill: PAL.INK_LIGHT, maxWidth: 472 });
          drawText(ctx, p.body, p.x + 34, 706 + dy, { font: F.BODY, fill: PAL.INK_SLATE, lineHeight: 32, maxWidth: 488 });
          ctx.restore();
        });
      },
    },

    // Scene 2: "Instead of rubber-stamping every line, you review high-impact specs, designs, and spend."
    {
      cameras: [
        { t: 0.0, cx: 930, cy: 525, zoom: 1.03 },
        { t: 0.5, cx: 960, cy: 530, zoom: 1.0 },
        { t: 1.0, cx: 990, cy: 525, zoom: 1.03 },
      ],
      render(ctx, t, gt) {
        drawStudioGridBg(ctx, PAL.BLUE);
        sceneBadge(ctx, 'SCOPE FILTER', 'Auto-Pass Routine Edits; Gate High-Leverage Decisions', PAL.BLUE, t * 3.0);

        // Left Panel: Low-Risk Auto-Pass Lane
        rbox(ctx, 84, 182, 560, 628, { fill: PAL.CARD_DARK, outline: PAL.TEAL, lineWidth: 3.5, radius: 22, shadow: true });
        pill(ctx, 118, 214, 'ROUTINE EXECUTION LANE', { bg: PAL.TEAL, fg: PAL.INK_DARK });
        drawText(ctx, 'Auto-Approved by Policy', 118, 276, { font: F.H3, fill: PAL.INK_LIGHT, maxWidth: 492 });
        drawText(ctx, 'Low-risk tasks flow at full AI speed\nwithout interrupting the Founder:', 118, 322, { font: F.CAP, fill: PAL.INK_SLATE, lineHeight: 28, maxWidth: 492 });

        const routine = [
          { lbl: 'CSS spacing & formatting', tag: 'AUTO' },
          { lbl: 'Boilerplate type interfaces', tag: 'AUTO' },
          { lbl: 'Unit test scaffolding', tag: 'AUTO' },
          { lbl: 'Asset compression & bundling', tag: 'AUTO' },
        ];
        routine.forEach((item, i) => {
          const ry = 410 + i * 76;
          const active = clamp((t - i * 0.08) * 3.5);
          drawCheckRow(ctx, 118, ry, 492, 60, item.lbl, active > 0.5 ? 'pass' : 'running', item.tag, gt + i * 0.25);
        });

        rbox(ctx, 118, 728, 492, 54, { fill: PAL.TEAL_BG, outline: PAL.TEAL, lineWidth: 2, radius: 12 });
        drawText(ctx, '0 Founder Interruptions • Full Velocity', 364, 755, { font: F.MONO_SM, fill: PAL.TEAL_SOFT, align: 'center', baseline: 'middle', maxWidth: 468 });

        // Center Filter Arrows
        flowArrow(ctx, 654, 496, 756, 300, { color: PAL.CYAN, width: 5, progress: clamp(t * 2.8), pulsePhase: gt * 1.2, curveY: -30 });
        flowArrow(ctx, 654, 496, 756, 496, { color: PAL.VIOLET, width: 5, progress: clamp((t - 0.12) * 2.8), pulsePhase: gt * 1.2 + 0.3 });
        flowArrow(ctx, 654, 496, 756, 692, { color: PAL.AMBER, width: 5, progress: clamp((t - 0.24) * 2.8), pulsePhase: gt * 1.2 + 0.6, curveY: 30 });

        // Right Panel: 3 High-Leverage Founder Gate Cards
        const gates = [
          {
            y: 182,
            badge: 'GATE 01 • PRODUCT',
            title: 'PRD & Architecture Spec',
            desc: 'Confirm core features, data boundaries & trade-offs before build.',
            metric: 'IMPACT: HIGH',
            col: PAL.CYAN,
            icon: 'chip',
          },
          {
            y: 402,
            badge: 'GATE 02 • DESIGN',
            title: 'UI Wireframe & Brand System',
            desc: 'Verify layout hierarchy, visual tone & accessibility before coding UI.',
            metric: 'IMPACT: HIGH',
            col: PAL.VIOLET,
            icon: 'shield',
          },
          {
            y: 622,
            badge: 'GATE 03 • FINANCE',
            title: 'Marketing Spend & Release',
            desc: 'Explicit budget authorization & final production launch clearance.',
            metric: 'IMPACT: CRITICAL',
            col: PAL.AMBER,
            icon: 'lock',
          },
        ];

        gates.forEach((g, idx) => {
          const rev = easeOutCubic(clamp((t - 0.14 - idx * 0.16) * 2.8));
          const dx = (1 - rev) * 32;
          rbox(ctx, 768 + dx, g.y, 1068, 188, {
            fill: PAL.CARD_DARK_2,
            outline: g.col,
            lineWidth: 3.5,
            radius: 20,
            alpha: rev,
            shadow: true,
          });
          ctx.save();
          ctx.globalAlpha *= rev;
          rbox(ctx, 796 + dx, g.y + 34, 96, 120, { fill: PAL.CARD_DEEP, outline: g.col, lineWidth: 2.5, radius: 16 });
          drawIcon(ctx, g.icon, 844 + dx, g.y + 94, 42, g.col);

          pill(ctx, 916 + dx, g.y + 26, g.badge, { bg: g.col, fg: g.col === PAL.VIOLET ? '#FFFFFF' : PAL.INK_DARK, font: F.TINY_B, padX: 14, padY: 6 });
          pill(ctx, 1618 + dx, g.y + 26, g.metric, { bg: PAL.CARD_DEEP, fg: g.col, outline: g.col, font: F.MONO_SM, padX: 14, padY: 6 });
          drawText(ctx, g.title, 916 + dx, g.y + 78, { font: F.H3, fill: PAL.INK_LIGHT, maxWidth: 880 });
          drawText(ctx, g.desc, 916 + dx, g.y + 124, { font: F.BODY, fill: PAL.INK_SLATE, maxWidth: 880 });
          ctx.restore();
        });
      },
    },

    // Scene 3: "Catching a wrong product assumption at the spec gate saves millions of wasted build tokens."
    {
      cameras: [
        { t: 0.0, cx: 930, cy: 525, zoom: 1.03 },
        { t: 0.55, cx: 960, cy: 530, zoom: 1.0 },
        { t: 1.0, cx: 990, cy: 525, zoom: 1.04 },
      ],
      render(ctx, t, gt) {
        drawStudioGridBg(ctx, PAL.RED);
        sceneBadge(ctx, 'SPEC REVIEW GATE', 'Catch Flawed Assumptions Early — Save Millions of Tokens', PAL.RED, t * 3.0);

        const clicked = t >= 0.54;
        const clickT = clamp((t - 0.54) / 0.16);

        // Left: Interactive Spec Review Console Modal
        rbox(ctx, 84, 182, 1012, 628, { fill: PAL.CARD_DARK, outline: clicked ? PAL.AMBER : PAL.CYAN, lineWidth: 3.5, radius: 22, shadow: true });
        pill(ctx, 118, 214, 'PRD SPEC REVIEW • V0.4', { bg: PAL.CYAN, fg: PAL.INK_DARK });
        pill(ctx, 816, 214, clicked ? 'REVISION REQUESTED' : '1 CONFLICT FLAGGED', { bg: clicked ? PAL.AMBER : PAL.RED, fg: clicked ? PAL.INK_DARK : '#FFFFFF' });

        drawText(ctx, 'Proposed Feature Scope — Checkout Module', 118, 276, { font: F.H3, fill: PAL.INK_LIGHT, maxWidth: 940 });

        // Spec lines
        drawCheckRow(ctx, 118, 336, 944, 62, '1. Guest checkout flow with instant receipt', 'pass', 'ALIGNED');
        drawCheckRow(ctx, 118, 412, 944, 62, '2. Stripe webhook idempotency & retry queue', 'pass', 'ALIGNED');

        // Highlighted flawed assumption row
        rbox(ctx, 118, 488, 944, 116, {
          fill: PAL.RED_BG,
          outline: PAL.RED,
          lineWidth: 3.5,
          radius: 14,
          glow: clicked ? null : PAL.RED,
        });
        drawIcon(ctx, 'x', 154, 530, 26, PAL.RED);
        drawText(ctx, '3. Build custom crypto wallet + multi-chain node from scratch', 188, 514, { font: F.BODY_B, fill: PAL.RED_SOFT, maxWidth: 840 });
        drawText(ctx, 'SCOPE DRIFT: Out of MVP spec • Estimated +2.4M wasted build tokens', 188, 558, { font: F.MONO_SM, fill: PAL.AMBER_SOFT, maxWidth: 840 });

        // Action Bar buttons
        rbox(ctx, 118, 636, 444, 72, {
          fill: clicked ? PAL.AMBER : PAL.AMBER_BG,
          outline: PAL.AMBER,
          lineWidth: 3.5,
          radius: 14,
          glow: clicked ? PAL.AMBER : null,
        });
        drawText(ctx, '↺ REQUEST REVISION', 340, 672, {
          font: F.BODY_B,
          fill: clicked ? PAL.INK_DARK : PAL.AMBER,
          align: 'center',
          baseline: 'middle',
        });

        rbox(ctx, 592, 636, 470, 72, { fill: PAL.CARD_DEEP, outline: PAL.BORDER_DARK, lineWidth: 2, radius: 14, alpha: 0.6 });
        drawText(ctx, 'APPROVE & START BUILD', 827, 672, { font: F.BODY_B, fill: PAL.INK_MUTED, align: 'center', baseline: 'middle' });

        // Bottom feedback strip inside console
        rbox(ctx, 118, 732, 944, 52, { fill: PAL.CARD_DEEP, outline: clicked ? PAL.GREEN : PAL.BORDER_DARK, lineWidth: 2, radius: 10 });
        drawText(
          ctx,
          clicked ? 'Note sent to Planner: "Remove custom wallet; ship standard card checkout only."' : 'Inspecting scope delta before authorizing Engineering Fleet...',
          142,
          758,
          { font: F.MONO_SM, fill: clicked ? PAL.GREEN_SOFT : PAL.INK_SLATE, baseline: 'middle', maxWidth: 896 }
        );

        // Right Column: Planner Loopback + Token Savings Telemetry
        flowArrow(ctx, 1106, 496, 1218, 360, {
          color: clicked ? PAL.AMBER : PAL.BORDER_DARK,
          width: 6,
          progress: clicked ? clamp((t - 0.54) * 3.2) : 0.4,
          pulsePhase: clicked ? gt * 1.6 : null,
          curveY: -32,
          label: clicked ? 'REVISE' : null,
        });

        rbox(ctx, 1228, 182, 608, 286, {
          fill: PAL.CARD_DARK_2,
          outline: clicked ? PAL.CYAN : PAL.BORDER_DARK,
          lineWidth: 3.5,
          radius: 22,
          shadow: true,
        });
        pill(ctx, 1262, 214, 'PLANNER AGENT LOOP', { bg: PAL.CYAN, fg: PAL.INK_DARK });
        drawText(ctx, clicked ? 'Spec Re-Scoped in 12s' : 'Standing By for Spec Gate', 1262, 276, { font: F.H3, fill: PAL.INK_LIGHT, maxWidth: 540 });
        drawText(
          ctx,
          clicked
            ? 'Dropped off-scope crypto module.\nClean PRD v0.5 ready for fast build.'
            : 'Build fleet remains idle until\nscope conflict is resolved.',
          1262,
          328,
          { font: F.BODY, fill: PAL.INK_SLATE, lineHeight: 32, maxWidth: 540 }
        );
        drawProgressBar(ctx, 1262, 416, 540, 20, clicked ? easeOutCubic(clamp((t - 0.58) * 2.6)) : 0.08, { fill: PAL.CYAN });

        // Token Savings Counter Card
        const savedM = clicked ? lerp(0.0, 2.4, easeOutCubic(clamp((t - 0.56) * 2.4))) : 0.0;
        rbox(ctx, 1228, 496, 608, 314, {
          fill: clicked ? PAL.GREEN_BG : PAL.CARD_DARK_2,
          outline: clicked ? PAL.GREEN : PAL.BORDER_DARK,
          lineWidth: 4,
          radius: 22,
          shadow: true,
          glow: clicked ? PAL.GREEN : null,
        });
        pill(ctx, 1262, 528, 'COST & TOKEN PROTECTION', { bg: clicked ? PAL.GREEN : PAL.BORDER_DARK, fg: clicked ? PAL.INK_DARK : PAL.INK_LIGHT });
        drawText(ctx, `${savedM.toFixed(1)}M TOKENS SAVED`, 1262, 594, { font: F.H2, fill: clicked ? PAL.GREEN : PAL.INK_SLATE, maxWidth: 540 });
        drawText(ctx, 'Avoided 42 unnecessary code files & 3 QA rewrites', 1262, 654, { font: F.CAP, fill: clicked ? PAL.GREEN_SOFT : PAL.INK_MUTED, maxWidth: 540 });

        // Cost comparison mini-bars
        drawText(ctx, 'Fix at Spec Gate', 1262, 704, { font: F.MONO_SM, fill: PAL.GREEN_SOFT });
        drawProgressBar(ctx, 1468, 704, 334, 18, 0.08, { fill: PAL.GREEN });
        drawText(ctx, 'Rewrite Post-Build', 1262, 748, { font: F.MONO_SM, fill: PAL.RED_SOFT });
        drawProgressBar(ctx, 1468, 748, 334, 18, 0.96, { fill: PAL.RED });

        // Animated cursor moving to click REQUEST REVISION
        const curMove = easeInOutCubic(clamp((t - 0.14) / 0.38));
        const cx = lerp(740, 336, curMove);
        const cy = lerp(540, 672, curMove);
        drawCursor(ctx, cx, cy, { clicking: clicked && clickT < 0.98, clickT });
      },
    },

    // Scene 4: "Financial actions like ad campaigns stay strictly idle until explicitly approved by you."
    {
      cameras: [
        { t: 0.0, cx: 930, cy: 525, zoom: 1.03 },
        { t: 0.5, cx: 960, cy: 530, zoom: 1.0 },
        { t: 1.0, cx: 990, cy: 525, zoom: 1.03 },
      ],
      render(ctx, t, gt) {
        drawStudioGridBg(ctx, PAL.AMBER);
        sceneBadge(ctx, 'BUDGET GOVERNANCE', 'Financial Actions Stay Strictly Idle Until Explicit Consent', PAL.AMBER, t * 3.0);

        // Left: Marketing Agent proposal card
        rbox(ctx, 84, 192, 474, 610, { fill: PAL.CARD_DARK, outline: PAL.VIOLET, lineWidth: 3.5, radius: 22, shadow: true });
        pill(ctx, 118, 224, 'MARKETING AGENT DRAFT', { bg: PAL.VIOLET, fg: '#FFFFFF' });
        drawText(ctx, 'Launch Ad Campaign', 118, 286, { font: F.H3, fill: PAL.INK_LIGHT, maxWidth: 406 });
        drawText(ctx, 'Ready to publish across social\n& developer search channels:', 118, 334, { font: F.CAP, fill: PAL.INK_SLATE, lineHeight: 28, maxWidth: 406 });

        const specs = [
          ['Proposed Spend', '$1,200.00', PAL.AMBER],
          ['Duration', '14 Days', PAL.INK_LIGHT],
          ['Target Segment', 'Indie Builders', PAL.CYAN],
          ['Auto-Spend', 'DISABLED', PAL.RED_SOFT],
        ];
        specs.forEach(([k, v, c], idx) => {
          const sy = 428 + idx * 72;
          rbox(ctx, 118, sy, 406, 56, { fill: PAL.CARD_DEEP, outline: PAL.BORDER_SUBTLE, lineWidth: 2, radius: 12 });
          drawText(ctx, k, 140, sy + 28, { font: F.CAP, fill: PAL.INK_SLATE, baseline: 'middle' });
          drawText(ctx, v, 502, sy + 28, { font: F.MONO_B, fill: c, align: 'right', baseline: 'middle' });
        });

        rbox(ctx, 118, 728, 406, 48, { fill: PAL.AMBER_BG, outline: PAL.AMBER, lineWidth: 2, radius: 10 });
        drawText(ctx, 'STATUS: QUEUED FOR CONSENT', 321, 752, { font: F.MONO_SM, fill: PAL.AMBER, align: 'center', baseline: 'middle' });

        // Arrow into Budget Lock Vault
        flowArrow(ctx, 568, 496, 678, 496, { color: PAL.AMBER, width: 6, progress: clamp(t * 2.8), pulsePhase: gt * 1.2, label: 'PROPOSAL' });

        // Center: Budget Governance Vault (Strictly Locked)
        const pulse = 0.5 + 0.5 * Math.sin(gt * 4.0);
        rbox(ctx, 690, 192, 540, 610, {
          fill: PAL.CARD_DARK_2,
          outline: PAL.AMBER,
          lineWidth: 4.5,
          radius: 24,
          shadow: true,
          glow: PAL.AMBER,
        });
        pill(ctx, 728, 224, 'TREASURY LOCK VAULT', { bg: PAL.AMBER, fg: PAL.INK_DARK });

        // Vault shield ring
        const vcx = 960, vcy = 426;
        ctx.save();
        ctx.beginPath();
        ctx.arc(vcx, vcy, 112 + pulse * 6, 0, Math.PI * 2);
        ctx.strokeStyle = rgba(PAL.AMBER, 0.25 + pulse * 0.2);
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(vcx, vcy, 88, 0, Math.PI * 2);
        ctx.fillStyle = PAL.AMBER_BG;
        ctx.fill();
        ctx.strokeStyle = PAL.AMBER;
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.restore();
        drawIcon(ctx, 'lock', vcx, vcy, 62, PAL.AMBER);

        drawText(ctx, '$0.00 SPENT', 960, 562, { font: F.H2, fill: PAL.GREEN, align: 'center' });
        drawText(ctx, 'Funds Locked Until Founder Signature', 960, 616, { font: F.BODY_B, fill: PAL.AMBER_SOFT, align: 'center', maxWidth: 480 });

        rbox(ctx, 730, 674, 460, 96, { fill: PAL.CARD_DEEP, outline: PAL.BORDER_DARK, lineWidth: 2, radius: 14 });
        drawText(ctx, 'GUARDRAIL POLICY #07', 754, 694, { font: F.MONO_SM, fill: PAL.CYAN });
        drawText(ctx, 'Agents can draft & estimate campaigns,\nnever transfer cash autonomously.', 754, 722, { font: F.CAP, fill: PAL.INK_SLATE, lineHeight: 24, maxWidth: 412 });

        // Blocked dashed line to External Ad Network
        flowArrow(ctx, 1242, 496, 1366, 496, { color: PAL.RED, width: 5, progress: 1.0, dashed: true, label: 'IDLE' });

        // Right: External Ad Network (strictly idle)
        rbox(ctx, 1378, 192, 458, 610, { fill: PAL.CARD_DARK, outline: PAL.BORDER_DARK, lineWidth: 3, radius: 22, shadow: true });
        pill(ctx, 1412, 224, 'AD NETWORK GATEWAY', { bg: PAL.BORDER_DARK, fg: PAL.INK_LIGHT });
        drawText(ctx, 'Billing & Delivery', 1412, 286, { font: F.H3, fill: PAL.INK_SLATE, maxWidth: 390 });

        rbox(ctx, 1412, 356, 390, 178, { fill: PAL.CARD_DEEP, outline: PAL.RED, lineWidth: 2.5, radius: 16 });
        drawStatusDot(ctx, 1446, 396, PAL.RED, null, 8);
        drawText(ctx, 'EXECUTION HALTED', 1468, 396, { font: F.MONO_B, fill: PAL.RED_SOFT, baseline: 'middle' });
        drawText(ctx, 'No impressions delivered.\nNo card charges initiated.', 1440, 444, { font: F.CAP, fill: PAL.INK_SLATE, lineHeight: 30, maxWidth: 336 });

        rbox(ctx, 1412, 566, 390, 204, { fill: PAL.GREEN_BG, outline: PAL.GREEN, lineWidth: 2.5, radius: 16 });
        drawIcon(ctx, 'shield', 1450, 614, 30, PAL.GREEN);
        drawText(ctx, 'Runway Protected', 1484, 598, { font: F.BODY_B, fill: PAL.GREEN_SOFT });
        drawText(ctx, 'Studio Cash: $18,450\nUnchanged until you click\nAuthorize Budget.', 1440, 652, { font: F.CAP, fill: PAL.INK_LIGHT, lineHeight: 30, maxWidth: 336 });
      },
    },

    // Scene 5: "Once verified, one clear approval opens the gate straight onto the production launch pad."
    {
      cameras: [
        { t: 0.0, cx: 930, cy: 525, zoom: 1.03 },
        { t: 0.55, cx: 960, cy: 530, zoom: 1.0 },
        { t: 1.0, cx: 995, cy: 525, zoom: 1.04 },
      ],
      render(ctx, t, gt) {
        drawStudioGridBg(ctx, PAL.GREEN);
        sceneBadge(ctx, 'LAUNCH CLEARANCE', 'One Clear Approval Opens the Production Launch Pad', PAL.GREEN, t * 3.0);

        const approved = t >= 0.44;
        const clickT = clamp((t - 0.44) / 0.16);
        const lift = approved ? easeOutCubic(clamp((t - 0.48) / 0.24)) : 0;

        // Left: Verified Release Sign-Off Panel
        rbox(ctx, 84, 186, 560, 620, { fill: PAL.CARD_DARK, outline: approved ? PAL.GREEN : PAL.CYAN, lineWidth: 3.5, radius: 22, shadow: true });
        pill(ctx, 118, 218, 'PRE-FLIGHT VERIFICATION', { bg: PAL.GREEN, fg: PAL.INK_DARK });
        drawText(ctx, 'Release Candidate v1.0', 118, 280, { font: F.H3, fill: PAL.INK_LIGHT, maxWidth: 492 });

        drawCheckRow(ctx, 118, 344, 492, 60, 'PRD & Scope Sign-Off', 'pass', 'VERIFIED');
        drawCheckRow(ctx, 118, 420, 492, 60, 'Automated QA Bench', 'pass', '42 / 42');
        drawCheckRow(ctx, 118, 496, 492, 60, 'Budget & Rollback Plan', 'pass', 'READY');

        // Primary Approve CTA Button
        rbox(ctx, 118, 594, 492, 82, {
          fill: approved ? PAL.GREEN : PAL.GREEN_BG,
          outline: PAL.GREEN,
          lineWidth: 4,
          radius: 16,
          glow: PAL.GREEN,
        });
        drawText(ctx, approved ? '✓ APPROVED — RELEASING v1.0' : 'APPROVE & RELEASE v1.0', 364, 635, {
          font: F.BODY_B,
          fill: approved ? PAL.INK_DARK : PAL.GREEN,
          align: 'center',
          baseline: 'middle',
          maxWidth: 460,
        });

        drawText(ctx, approved ? 'Signed by Founder • Audit Hash #9F2A' : 'Awaiting one explicit green signal...', 364, 728, {
          font: F.MONO_SM,
          fill: approved ? PAL.GREEN_SOFT : PAL.INK_SLATE,
          align: 'center',
        });

        // Center: Mechanical Barrier Gate Lifting Open
        rbox(ctx, 684, 186, 456, 620, {
          fill: PAL.CARD_DARK_2,
          outline: approved ? PAL.GREEN : PAL.AMBER,
          lineWidth: 3.5,
          radius: 22,
          shadow: true,
        });
        pill(ctx, 720, 218, approved ? 'GATE OPEN • CLEAR' : 'RELEASE GATE • ARMED', {
          bg: approved ? PAL.GREEN : PAL.AMBER,
          fg: PAL.INK_DARK,
        });

        // Gate posts + rotating barrier arm cleanly in lower bay (110px+ clearance below status text)
        const postX = 788, postY = 648;
        rbox(ctx, postX - 18, postY - 20, 36, 72, { fill: PAL.CARD_DEEP, outline: PAL.BORDER_DARK, lineWidth: 3, radius: 10 });
        rbox(ctx, 1006, postY + 8, 34, 44, { fill: PAL.CARD_DEEP, outline: PAL.BORDER_DARK, lineWidth: 3, radius: 10 });

        ctx.save();
        ctx.translate(postX, postY);
        ctx.rotate(-lift * (Math.PI * 0.28));
        rbox(ctx, 0, -13, 224, 26, {
          fill: approved ? PAL.GREEN : PAL.AMBER,
          outline: '#FFFFFF',
          lineWidth: 2,
          radius: 10,
        });
        ctx.restore();

        drawIcon(ctx, approved ? 'unlock' : 'lock', 912, 312, 50, approved ? PAL.GREEN : PAL.AMBER);
        drawText(ctx, approved ? 'GREEN SIGNAL' : 'READY FOR SIGNAL', 912, 372, {
          font: F.H3,
          fill: approved ? PAL.GREEN : PAL.AMBER,
          align: 'center',
        });
        drawText(ctx, approved ? 'Artifact streaming to prod' : 'Barrier holds until click', 912, 742, {
          font: F.CAP,
          fill: PAL.INK_SLATE,
          align: 'center',
        });

        // Flow arrow passing through gate once approved
        flowArrow(ctx, 650, 488, 1170, 488, {
          color: approved ? PAL.GREEN : PAL.BORDER_DARK,
          width: 6,
          progress: approved ? easeOutCubic(clamp((t - 0.52) * 3.0)) : 0.0,
          pulsePhase: approved ? gt * 1.8 : null,
        });

        // Right: Production Launch Pad
        const liveT = approved ? easeOutCubic(clamp((t - 0.62) * 2.8)) : 0;
        rbox(ctx, 1184, 186, 652, 620, {
          fill: liveT > 0.3 ? PAL.GREEN_BG : PAL.CARD_DARK,
          outline: liveT > 0.3 ? PAL.GREEN : PAL.BORDER_DARK,
          lineWidth: 4,
          radius: 22,
          shadow: true,
          glow: liveT > 0.5 ? PAL.GREEN : null,
        });
        pill(ctx, 1220, 218, 'PRODUCTION LAUNCH PAD', { bg: liveT > 0.3 ? PAL.GREEN : PAL.BORDER_DARK, fg: liveT > 0.3 ? PAL.INK_DARK : PAL.INK_LIGHT });
        drawText(ctx, liveT > 0.4 ? 'v1.0 Live for Customers' : 'Production Standby', 1220, 282, {
          font: F.H2,
          fill: liveT > 0.4 ? PAL.GREEN_SOFT : PAL.INK_SLATE,
          maxWidth: 580,
        });

        // Telemetry deployment progress
        const deploySteps = [
          { lbl: 'Build Artifact Signed', thresh: 0.15 },
          { lbl: 'Edge CDN Rollout', thresh: 0.45 },
          { lbl: 'Health Probes Green', thresh: 0.72 },
        ];
        deploySteps.forEach((ds, i) => {
          const st = liveT >= ds.thresh ? 'pass' : approved ? 'running' : 'waiting';
          drawCheckRow(ctx, 1220, 366 + i * 80, 580, 62, ds.lbl, st, st === 'pass' ? 'LIVE' : st === 'running' ? 'SYNC' : 'IDLE', gt * 1.5 + i * 0.3);
        });

        // Live uptime badge
        rbox(ctx, 1220, 636, 580, 128, { fill: PAL.CARD_DEEP, outline: liveT > 0.5 ? PAL.GREEN : PAL.BORDER_DARK, lineWidth: 2.5, radius: 16 });
        drawText(ctx, 'RELEASE CONFIDENCE', 1248, 660, { font: F.MONO_SM, fill: PAL.INK_SLATE });
        drawText(ctx, liveT > 0.4 ? '99.98% Healthy' : 'Awaiting Approval', 1248, 696, {
          font: F.H3,
          fill: liveT > 0.4 ? PAL.GREEN : PAL.INK_MUTED,
        });
        drawProgressBar(ctx, 1560, 704, 212, 22, liveT, { fill: PAL.GREEN });

        // Animated cursor clicking Approve
        const curU = easeInOutCubic(clamp((t - 0.1) / 0.32));
        drawCursor(ctx, lerp(580, 364, curU), lerp(480, 635, curU), { clicking: approved && clickT < 0.98, clickT });
      },
    },

    // Scene 6: "Great AI studios pair autonomous execution speed with decisive human accountability."
    {
      cameras: [
        { t: 0.0, cx: 930, cy: 525, zoom: 1.03 },
        { t: 0.5, cx: 960, cy: 530, zoom: 1.0 },
        { t: 1.0, cx: 985, cy: 525, zoom: 1.03 },
      ],
      render(ctx, t, gt) {
        drawStudioGridBg(ctx, PAL.TEAL);
        sceneBadge(ctx, 'DUAL-ENGINE STUDIO', 'Autonomous Execution Speed + Decisive Human Accountability', PAL.TEAL, t * 3.0);

        // Left Engine Card: Autonomous Execution
        rbox(ctx, 84, 188, 650, 444, { fill: PAL.CARD_DARK, outline: PAL.CYAN, lineWidth: 4, radius: 24, shadow: true });
        drawIcon(ctx, 'chip', 142, 248, 42, PAL.CYAN);
        pill(ctx, 184, 226, 'ENGINE A • AUTONOMOUS FLEET', { bg: PAL.CYAN, fg: PAL.INK_DARK });
        drawText(ctx, 'Relentless Execution Speed', 118, 300, { font: F.H3, fill: PAL.INK_LIGHT, maxWidth: 580 });

        const leftRows = [
          'Drafts code, UI & test suites in parallel',
          'Runs continuous verification benchmarks',
          'Prepares clear artifacts for fast review',
        ];
        leftRows.forEach((txt, i) => {
          const ry = 372 + i * 74;
          rbox(ctx, 118, ry, 582, 56, { fill: PAL.CARD_DEEP, outline: PAL.BORDER_SUBTLE, lineWidth: 2, radius: 12 });
          drawStatusDot(ctx, 146, ry + 28, PAL.CYAN, gt * 1.4 + i * 0.25, 7);
          drawText(ctx, txt, 170, ry + 28, { font: F.CAP_B, fill: PAL.INK_LIGHT, baseline: 'middle', maxWidth: 512 });
        });

        // Center Coupling Bridge (PLUS / SYNC)
        rbox(ctx, 772, 306, 376, 208, { fill: PAL.CARD_DEEP, outline: PAL.TEAL, lineWidth: 4, radius: 24, shadow: true, glow: PAL.TEAL });
        drawText(ctx, 'HITL BRIDGE', 960, 344, { font: F.MONO_B, fill: PAL.TEAL, align: 'center' });
        drawText(ctx, 'SPEED  ×  TRUST', 960, 404, { font: F.H3, fill: PAL.INK_LIGHT, align: 'center' });
        drawProgressBar(ctx, 810, 456, 300, 18, easeOutCubic(clamp(t * 2.2)), { fill: PAL.TEAL });

        flowArrow(ctx, 738, 410, 770, 410, { color: PAL.CYAN, width: 5, progress: clamp(t * 3.0) });
        flowArrow(ctx, 1182, 410, 1150, 410, { color: PAL.AMBER, width: 5, progress: clamp(t * 3.0) });

        // Right Engine Card: Human Accountability
        rbox(ctx, 1186, 188, 650, 444, { fill: PAL.CARD_DARK, outline: PAL.AMBER, lineWidth: 4, radius: 24, shadow: true });
        drawIcon(ctx, 'shield', 1244, 248, 42, PAL.AMBER);
        pill(ctx, 1286, 226, 'ENGINE B • FOUNDER JUDGMENT', { bg: PAL.AMBER, fg: PAL.INK_DARK });
        drawText(ctx, 'Decisive Human Accountability', 1220, 300, { font: F.H3, fill: PAL.INK_LIGHT, maxWidth: 580 });

        const rightRows = [
          'Owns product vision, taste & user ethics',
          'Approves scope pivots & real capital spend',
          'Stands behind every public product release',
        ];
        rightRows.forEach((txt, i) => {
          const ry = 372 + i * 74;
          rbox(ctx, 1220, ry, 582, 56, { fill: PAL.CARD_DEEP, outline: PAL.BORDER_SUBTLE, lineWidth: 2, radius: 12 });
          drawStatusDot(ctx, 1248, ry + 28, PAL.AMBER, gt * 1.4 + i * 0.25 + 0.5, 7);
          drawText(ctx, txt, 1272, ry + 28, { font: F.CAP_B, fill: PAL.INK_LIGHT, baseline: 'middle', maxWidth: 512 });
        });

        // Bottom Takeaway Banner (strictly y <= 812)
        const bannerRev = easeOutCubic(clamp((t - 0.25) * 2.6));
        rbox(ctx, 84, 672, 1752, 134, {
          fill: PAL.TEAL_BG,
          outline: PAL.TEAL,
          lineWidth: 3.5,
          radius: 20,
          alpha: bannerRev,
          shadow: true,
        });
        ctx.save();
        ctx.globalAlpha *= bannerRev;
        drawIcon(ctx, 'check', 140, 739, 36, PAL.TEAL);
        drawText(ctx, 'STUDIO RULE: Automate the heavy lifting — keep human judgment on every irreversible gate.', 186, 739, {
          font: F.H3,
          fill: PAL.INK_LIGHT,
          baseline: 'middle',
          maxWidth: 1618,
        });
        ctx.restore();
      },
    },
  ],
};

// ============================================================================
// VIDEO 6: glossary_qa_station (QA & Evaluation Bench)
// ============================================================================
window.GLOSSARY_SCENES['glossary_qa_station'] = {
  scenes: [
    // Scene 1: "The QA and Evaluation Bench probes every feature for logic bugs, broken layouts, and crashes."
    {
      cameras: [
        { t: 0.0, cx: 930, cy: 525, zoom: 1.04 },
        { t: 0.55, cx: 960, cy: 530, zoom: 1.0 },
        { t: 1.0, cx: 990, cy: 525, zoom: 1.03 },
      ],
      render(ctx, t, gt) {
        drawStudioGridBg(ctx, PAL.GREEN);
        sceneBadge(ctx, 'QA & EVAL BENCH', 'Systematic Probes for Logic Bugs, Layouts & Crashes', PAL.GREEN, t * 3.0);

        // Left: Build Candidate under live green scan laser
        rbox(ctx, 84, 184, 574, 626, { fill: PAL.CARD_DARK, outline: PAL.CYAN, lineWidth: 3.5, radius: 22, shadow: true });
        pill(ctx, 118, 216, 'BUILD CANDIDATE #108', { bg: PAL.CYAN, fg: PAL.INK_DARK });
        drawText(ctx, 'App Feature Snapshot', 118, 276, { font: F.H3, fill: PAL.INK_LIGHT, maxWidth: 500 });

        // Mock application frame being probed
        const bx = 118, by = 336, bw = 506, bh = 376;
        rbox(ctx, bx, by, bw, bh, { fill: PAL.CARD_DEEP, outline: PAL.BORDER_DARK, lineWidth: 2.5, radius: 16 });
        // Mini app topbar
        rbox(ctx, bx + 16, by + 16, bw - 32, 44, { fill: PAL.CARD_DARK_2, radius: 10 });
        drawStatusDot(ctx, bx + 38, by + 38, PAL.RED, null, 6);
        drawStatusDot(ctx, bx + 58, by + 38, PAL.AMBER, null, 6);
        drawStatusDot(ctx, bx + 78, by + 38, PAL.GREEN, null, 6);
        drawText(ctx, 'app.studio/checkout', bx + 106, by + 38, { font: F.MONO_SM, fill: PAL.INK_SLATE, baseline: 'middle' });

        // Mini UI blocks inside snapshot
        rbox(ctx, bx + 20, by + 78, 224, 128, { fill: PAL.CARD_DARK, outline: PAL.BORDER_SUBTLE, lineWidth: 2, radius: 12 });
        drawText(ctx, 'Cart Logic', bx + 38, by + 102, { font: F.CAP_B, fill: PAL.CYAN });
        drawText(ctx, 'Total: $49.00\nTax: +$4.10', bx + 38, by + 138, { font: F.MONO_SM, fill: PAL.INK_SLATE, lineHeight: 24 });

        rbox(ctx, bx + 262, by + 78, 224, 128, { fill: PAL.CARD_DARK, outline: PAL.BORDER_SUBTLE, lineWidth: 2, radius: 12 });
        drawText(ctx, 'Responsive Grid', bx + 280, by + 102, { font: F.CAP_B, fill: PAL.VIOLET_SOFT });
        drawText(ctx, 'Desktop 1440px\nMobile 375px', bx + 280, by + 138, { font: F.MONO_SM, fill: PAL.INK_SLATE, lineHeight: 24 });

        rbox(ctx, bx + 20, by + 224, bw - 40, 130, { fill: PAL.CARD_DARK, outline: PAL.BORDER_SUBTLE, lineWidth: 2, radius: 12 });
        drawText(ctx, 'API & Error Boundary', bx + 38, by + 248, { font: F.CAP_B, fill: PAL.GREEN_SOFT });
        drawText(ctx, 'POST /api/orders -> 200 OK\nNull-guard & timeout handlers', bx + 38, by + 284, { font: F.MONO_SM, fill: PAL.INK_SLATE, lineHeight: 26 });

        // Animated green scan laser sweeping vertically
        const scanY = by + 20 + ((gt * 140) % (bh - 40));
        ctx.save();
        const grad = ctx.createLinearGradient(0, scanY - 26, 0, scanY + 26);
        grad.addColorStop(0, rgba(PAL.GREEN, 0));
        grad.addColorStop(0.5, rgba(PAL.GREEN, 0.34));
        grad.addColorStop(1, rgba(PAL.GREEN, 0));
        ctx.fillStyle = grad;
        ctx.fillRect(bx + 6, scanY - 26, bw - 12, 52);
        ctx.strokeStyle = PAL.GREEN;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(bx + 6, scanY);
        ctx.lineTo(bx + bw - 6, scanY);
        ctx.stroke();
        ctx.restore();

        drawText(ctx, 'LIVE TELEMETRY SCANNING...', 371, 756, { font: F.MONO_SM, fill: PAL.GREEN, align: 'center' });

        // Connecting arrow to Evaluation Suite
        flowArrow(ctx, 668, 496, 774, 496, { color: PAL.GREEN, width: 6, progress: clamp(t * 2.8), pulsePhase: gt * 1.5, label: 'PROBES' });

        // Right: 4-Probe Automated Evaluation Suite
        rbox(ctx, 786, 184, 1050, 626, { fill: PAL.CARD_DARK_2, outline: PAL.GREEN, lineWidth: 3.5, radius: 22, shadow: true });
        pill(ctx, 822, 216, 'AUTOMATED EVALUATION SUITE', { bg: PAL.GREEN, fg: PAL.INK_DARK });
        drawText(ctx, '4 Parallel Verification Probes', 822, 276, { font: F.H3, fill: PAL.INK_LIGHT, maxWidth: 640 });
        drawText(ctx, '0ms Manual Wait', 1800, 282, { font: F.MONO_B, fill: PAL.GREEN_SOFT, align: 'right' });

        const probes = [
          { lbl: '1. Logic & Unit Assertions', detail: '38 / 38 PASS', th: 0.16, fail: false },
          { lbl: '2. Desktop & Mobile Layout Audit', detail: 'OVERFLOW FLAG', th: 0.36, fail: true },
          { lbl: '3. Integration & API Contracts', detail: '14 / 14 PASS', th: 0.56, fail: false },
          { lbl: '4. Crash & Edge-Case Fuzzing', detail: '1 NULL CRASH', th: 0.74, fail: true },
        ];

        probes.forEach((pr, idx) => {
          const py = 342 + idx * 96;
          let st = 'waiting';
          let det = 'QUEUED';
          if (t >= pr.th) {
            st = pr.fail ? 'fail' : 'pass';
            det = pr.detail;
          } else if (t >= pr.th - 0.16) {
            st = 'running';
            det = 'PROBING...';
          }
          drawCheckRow(ctx, 822, py, 978, 76, pr.lbl, st, det, gt * 1.6 + idx * 0.25);
        });

        // Summary bar inside bench
        rbox(ctx, 822, 732, 978, 52, { fill: PAL.CARD_DEEP, outline: PAL.AMBER, lineWidth: 2, radius: 12 });
        drawText(ctx, 'BENCH VERDICT: 2 Defects Caught Before Any Customer Sees Them', 1311, 758, {
          font: F.MONO_SM,
          fill: PAL.AMBER_SOFT,
          align: 'center',
          baseline: 'middle',
          maxWidth: 940,
        });
      },
    },

    // Scene 2: "AI-generated code often looks plausible at first glance, so automated verification is mandatory."
    {
      cameras: [
        { t: 0.0, cx: 930, cy: 525, zoom: 1.03 },
        { t: 0.55, cx: 960, cy: 530, zoom: 1.0 },
        { t: 1.0, cx: 990, cy: 525, zoom: 1.04 },
      ],
      render(ctx, t, gt) {
        drawStudioGridBg(ctx, PAL.RED);
        sceneBadge(ctx, 'PLAUSIBLE ≠ CORRECT', 'AI Code Looks Polished — X-Ray Probes Reveal Hidden Bugs', PAL.RED, t * 3.0);

        // Left: Polished Surface UI ("First Glance")
        rbox(ctx, 84, 184, 720, 626, { fill: PAL.CARD_DARK, outline: PAL.CYAN, lineWidth: 3.5, radius: 22, shadow: true });
        pill(ctx, 118, 216, 'AT FIRST GLANCE • SURFACE UI', { bg: PAL.CYAN, fg: PAL.INK_DARK });
        drawText(ctx, 'Checkout Screen Looks Clean', 118, 276, { font: F.H3, fill: PAL.INK_LIGHT, maxWidth: 650 });

        // Crisp checkout card mockup
        rbox(ctx, 118, 336, 652, 386, { fill: PAL.CARD_DEEP, outline: PAL.BORDER_DARK, lineWidth: 2.5, radius: 18 });
        drawText(ctx, 'Pro Studio Plan', 152, 368, { font: F.H3, fill: PAL.INK_LIGHT });
        drawText(ctx, '$29 / mo', 736, 368, { font: F.H3, fill: PAL.GREEN, align: 'right' });
        drawText(ctx, 'Includes team sync, analytics & priority support', 152, 414, { font: F.CAP, fill: PAL.INK_SLATE, maxWidth: 580 });

        // Coupon input box
        rbox(ctx, 152, 474, 412, 54, { fill: PAL.CARD_DARK, outline: PAL.BORDER_DARK, lineWidth: 2, radius: 10 });
        drawText(ctx, 'Promo code (optional)', 172, 501, { font: F.CAP, fill: PAL.INK_MUTED, baseline: 'middle' });
        rbox(ctx, 580, 474, 156, 54, { fill: PAL.BLUE_BG, outline: PAL.BLUE, lineWidth: 2, radius: 10 });
        drawText(ctx, 'Apply', 658, 501, { font: F.CAP_B, fill: PAL.CYAN, align: 'center', baseline: 'middle' });

        // Pay button
        rbox(ctx, 152, 560, 584, 68, { fill: PAL.GREEN, radius: 14 });
        drawText(ctx, 'Pay $29.00 Now', 444, 594, { font: F.BODY_B, fill: PAL.INK_DARK, align: 'center', baseline: 'middle' });

        rbox(ctx, 152, 650, 584, 46, { fill: PAL.GREEN_BG, outline: PAL.GREEN, lineWidth: 2, radius: 10 });
        drawText(ctx, 'Visual Check: "Looks totally fine!"', 444, 673, { font: F.MONO_SM, fill: PAL.GREEN_SOFT, align: 'center', baseline: 'middle' });

        drawText(ctx, 'Surface inspection misses async races & edge cases', 444, 762, { font: F.CAP, fill: PAL.INK_SLATE, align: 'center' });

        // Center X-Ray arrow
        flowArrow(ctx, 814, 496, 926, 496, { color: PAL.RED, width: 6, progress: clamp(t * 2.8), pulsePhase: gt * 1.6, label: 'X-RAY' });

        // Right: QA X-Ray reveals 3 hidden defects
        rbox(ctx, 938, 184, 898, 626, { fill: PAL.CARD_DARK_2, outline: PAL.RED, lineWidth: 4, radius: 22, shadow: true });
        pill(ctx, 974, 216, 'QA X-RAY INSPECTION', { bg: PAL.RED, fg: '#FFFFFF' });
        drawText(ctx, '3 Hidden Defects Exposed', 974, 276, { font: F.H3, fill: PAL.RED_SOFT, maxWidth: 640 });

        const bugs = [
          {
            title: 'BUG #1: Double-Charge Race Condition',
            detail: 'Double-clicking "Pay" fires two concurrent charge POSTs.',
            sev: 'CRITICAL',
          },
          {
            title: 'BUG #2: Mobile 375px Button Overflow',
            detail: 'Checkout CTA clips off-screen on compact phone viewports.',
            sev: 'HIGH',
          },
          {
            title: 'BUG #3: Null Coupon Crash (TypeError)',
            detail: 'Submitting blank promo code crashes reducer state.',
            sev: 'CRITICAL',
          },
        ];

        bugs.forEach((b, idx) => {
          const rev = easeOutCubic(clamp((t - 0.16 - idx * 0.18) * 3.0));
          const by2 = 342 + idx * 148;
          const dx = (1 - rev) * 28;
          rbox(ctx, 974 + dx, by2, 826, 126, {
            fill: PAL.RED_BG,
            outline: PAL.RED,
            lineWidth: 3,
            radius: 16,
            alpha: rev,
          });
          ctx.save();
          ctx.globalAlpha *= rev;
          drawIcon(ctx, 'bug', 1022 + dx, by2 + 63, 38, PAL.RED);
          drawText(ctx, b.title, 1066 + dx, by2 + 26, { font: F.BODY_B, fill: PAL.INK_LIGHT, maxWidth: 590 });
          drawText(ctx, b.detail, 1066 + dx, by2 + 68, { font: F.CAP, fill: PAL.RED_SOFT, maxWidth: 680 });
          pill(ctx, 1660 + dx, by2 + 20, b.sev, { bg: PAL.RED, fg: '#FFFFFF', font: F.TINY_B, padX: 14, padY: 6 });
          ctx.restore();
        });
      },
    },

    // Scene 3: "Every caught defect follows a strict loop: reproduce reliably, patch root cause, and re-verify."
    {
      cameras: [
        { t: 0.0, cx: 930, cy: 525, zoom: 1.03 },
        { t: 0.5, cx: 960, cy: 530, zoom: 1.0 },
        { t: 1.0, cx: 990, cy: 525, zoom: 1.03 },
      ],
      render(ctx, t, gt) {
        drawStudioGridBg(ctx, PAL.CYAN);
        sceneBadge(ctx, 'DEFECT RESOLUTION LOOP', 'Reproduce Deterministically → Patch Root Cause → Re-Verify', PAL.CYAN, t * 3.0);

        const s1 = clamp(t / 0.28);
        const s2 = clamp((t - 0.28) / 0.34);
        const s3 = clamp((t - 0.62) / 0.32);

        // Step 1: Reproduce FAIL
        rbox(ctx, 84, 186, 526, 622, {
          fill: PAL.CARD_DARK,
          outline: s1 > 0.2 ? PAL.RED : PAL.BORDER_DARK,
          lineWidth: 3.5,
          radius: 22,
          shadow: true,
        });
        pill(ctx, 118, 218, 'STEP 1 • REPRODUCE', { bg: PAL.RED, fg: '#FFFFFF' });
        drawText(ctx, 'Lock Failing Test Case', 118, 280, { font: F.H3, fill: PAL.INK_LIGHT, maxWidth: 458 });
        drawText(ctx, 'Turn bug into a repeatable\nautomated assertion first:', 118, 326, { font: F.CAP, fill: PAL.INK_SLATE, lineHeight: 28, maxWidth: 458 });

        rbox(ctx, 118, 414, 458, 240, { fill: PAL.CARD_DEEP, outline: PAL.RED, lineWidth: 2.5, radius: 14 });
        drawText(ctx, 'checkout.spec.ts', 142, 434, { font: F.MONO_SM, fill: PAL.INK_SLATE });
        drawText(ctx, 'test("double click charge") {\n  clickPay(); clickPay();\n  expect(charges).toBe(1);\n}', 142, 474, {
          font: F.MONO,
          fill: PAL.INK_LIGHT,
          lineHeight: 30,
          maxWidth: 410,
        });
        rbox(ctx, 142, 604, 410, 36, { fill: PAL.RED_BG, outline: PAL.RED, lineWidth: 2, radius: 8 });
        drawText(ctx, '✕ FAIL: Expected 1, received 2', 347, 622, { font: F.MONO_SM, fill: PAL.RED_SOFT, align: 'center', baseline: 'middle' });

        drawText(ctx, 'Deterministic 100% Repro', 347, 742, { font: F.MONO_B, fill: PAL.RED_SOFT, align: 'center' });

        // Arrow 1 -> 2
        flowArrow(ctx, 620, 496, 686, 496, { color: PAL.AMBER, width: 6, progress: clamp((t - 0.22) * 3.5), pulsePhase: gt * 1.5 });

        // Step 2: Patch Root Cause (Code Diff)
        rbox(ctx, 696, 186, 528, 622, {
          fill: PAL.CARD_DARK_2,
          outline: s2 > 0.1 ? PAL.AMBER : PAL.BORDER_DARK,
          lineWidth: 3.5,
          radius: 22,
          shadow: true,
        });
        pill(ctx, 730, 218, 'STEP 2 • PATCH ROOT CAUSE', { bg: PAL.AMBER, fg: PAL.INK_DARK });
        drawText(ctx, 'Fix Engine, Not Symptom', 730, 280, { font: F.H3, fill: PAL.INK_LIGHT, maxWidth: 460 });
        drawText(ctx, 'Add idempotency lock &\nnull-safe coupon guard:', 730, 326, { font: F.CAP, fill: PAL.INK_SLATE, lineHeight: 28, maxWidth: 460 });

        rbox(ctx, 730, 414, 460, 240, { fill: PAL.CARD_DEEP, outline: PAL.AMBER, lineWidth: 2.5, radius: 14 });
        // Red removed line
        rbox(ctx, 746, 434, 428, 44, { fill: PAL.RED_BG, radius: 8 });
        drawText(ctx, '- await postCharge(cart);', 762, 456, { font: F.MONO_SM, fill: PAL.RED_SOFT, baseline: 'middle', maxWidth: 396 });
        // Green added lines
        const diffAlpha = easeOutCubic(s2);
        rbox(ctx, 746, 492, 428, 144, { fill: PAL.GREEN_BG, outline: PAL.GREEN, lineWidth: 2, radius: 8, alpha: Math.max(0.2, diffAlpha) });
        ctx.save();
        ctx.globalAlpha *= Math.max(0.25, diffAlpha);
        drawText(ctx, '+ if (inFlight) return;\n+ const key = idempKey();\n+ await postCharge(cart, key);', 762, 514, {
          font: F.MONO_SM,
          fill: PAL.GREEN_SOFT,
          lineHeight: 34,
          maxWidth: 396,
        });
        ctx.restore();

        drawProgressBar(ctx, 730, 690, 460, 18, s2, { fill: PAL.AMBER });
        drawText(ctx, s2 > 0.8 ? 'Patch Committed cleanly' : 'Applying root-cause patch...', 960, 742, {
          font: F.MONO_B,
          fill: PAL.AMBER_SOFT,
          align: 'center',
        });

        // Arrow 2 -> 3
        flowArrow(ctx, 1234, 496, 1300, 496, { color: PAL.GREEN, width: 6, progress: clamp((t - 0.56) * 3.5), pulsePhase: gt * 1.5 });

        // Step 3: Re-Verify 4/4 PASS
        rbox(ctx, 1310, 186, 526, 622, {
          fill: s3 > 0.6 ? PAL.GREEN_BG : PAL.CARD_DARK,
          outline: s3 > 0.1 ? PAL.GREEN : PAL.BORDER_DARK,
          lineWidth: 4,
          radius: 22,
          shadow: true,
          glow: s3 > 0.6 ? PAL.GREEN : null,
        });
        pill(ctx, 1344, 218, 'STEP 3 • RE-VERIFY', { bg: PAL.GREEN, fg: PAL.INK_DARK });
        drawText(ctx, 'Full Suite Re-Run', 1344, 280, { font: F.H3, fill: PAL.INK_LIGHT, maxWidth: 458 });

        const checks = [
          'Double-Click Guard',
          'Mobile 375px Layout',
          'Blank Coupon Guard',
          'Existing Checkout Suite',
        ];
        checks.forEach((c, idx) => {
          const thr = idx * 0.22;
          const st = s3 >= thr + 0.18 ? 'pass' : s3 > thr ? 'running' : 'waiting';
          drawCheckRow(ctx, 1344, 344 + idx * 78, 458, 60, c, st, st === 'pass' ? 'PASS' : '...', gt * 1.6 + idx * 0.2);
        });

        rbox(ctx, 1344, 678, 458, 86, { fill: PAL.CARD_DEEP, outline: PAL.GREEN, lineWidth: 2.5, radius: 14 });
        drawText(ctx, s3 > 0.85 ? '4 / 4 PASS — REGRESSION LOCKED' : 'RE-RUNNING REGRESSION SUITE...', 1573, 721, {
          font: F.MONO_B,
          fill: s3 > 0.85 ? PAL.GREEN : PAL.INK_SLATE,
          align: 'center',
          baseline: 'middle',
          maxWidth: 428,
        });
      },
    },

    // Scene 4: "Skipping QA ships silent bugs that tank user ratings and bleed paying customers overnight."
    {
      cameras: [
        { t: 0.0, cx: 930, cy: 525, zoom: 1.03 },
        { t: 0.55, cx: 960, cy: 530, zoom: 1.0 },
        { t: 1.0, cx: 990, cy: 525, zoom: 1.04 },
      ],
      render(ctx, t, gt) {
        drawStudioGridBg(ctx, PAL.RED);
        sceneBadge(ctx, 'COST OF SKIPPING QA', 'Unverified Releases Spike Crashes, Tank Ratings & Bleed MRR', PAL.RED, t * 3.0);

        const prog = easeOutCubic(clamp((t - 0.08) / 0.72));

        // Left: Live Crash & Rating Telemetry Chart
        rbox(ctx, 84, 184, 1110, 626, { fill: PAL.CARD_DARK, outline: PAL.RED, lineWidth: 3.5, radius: 22, shadow: true });
        pill(ctx, 118, 216, 'PRODUCTION TELEMETRY • QA SKIPPED', { bg: PAL.RED, fg: '#FFFFFF' });
        drawText(ctx, '24-Hour Post-Launch Fallout', 118, 276, { font: F.H3, fill: PAL.INK_LIGHT });

        // Chart plot box
        const gx = 132, gy = 344, gw = 1014, gh = 360;
        rbox(ctx, gx, gy, gw, gh, { fill: PAL.CARD_DEEP, outline: PAL.BORDER_DARK, lineWidth: 2.5, radius: 16 });

        // Gridlines
        ctx.save();
        ctx.strokeStyle = 'rgba(148,163,184,0.18)';
        ctx.lineWidth = 1.5;
        for (let r = 1; r <= 3; r++) {
          const ly = gy + (gh * r) / 4;
          ctx.beginPath(); ctx.moveTo(gx + 16, ly); ctx.lineTo(gx + gw - 16, ly); ctx.stroke();
        }
        // Vertical deploy marker
        const depX = gx + gw * 0.28;
        ctx.strokeStyle = PAL.AMBER;
        ctx.setLineDash([8, 6]);
        ctx.beginPath(); ctx.moveTo(depX, gy + 16); ctx.lineTo(depX, gy + gh - 16); ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
        pill(ctx, depX - 96, gy + 16, 'UNVERIFIED PUSH', { bg: PAL.AMBER, fg: PAL.INK_DARK, font: F.TINY_B, padX: 12, padY: 5 });

        // Draw Rating Plunge Curve (Cyan -> Red) & Crash Spike Curve (Red)
        const ratingPts = [
          [0.0, 0.16], [0.28, 0.18], [0.42, 0.42], [0.60, 0.66], [0.80, 0.80], [1.0, 0.86],
        ];
        const crashPts = [
          [0.0, 0.90], [0.28, 0.88], [0.40, 0.50], [0.58, 0.24], [0.78, 0.16], [1.0, 0.12],
        ];

        const drawCurve = (pts, col, lw) => {
          ctx.save();
          ctx.strokeStyle = col;
          ctx.lineWidth = lw;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          const maxX = prog;
          for (let i = 0; i < pts.length; i++) {
            const [u, v] = pts[i];
            if (u <= maxX) {
              const px = gx + 32 + u * (gw - 64);
              const py = gy + 32 + v * (gh - 64);
              if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
            } else if (i > 0) {
              const [pu, pv] = pts[i - 1];
              const frac = clamp((maxX - pu) / Math.max(0.001, u - pu));
              const px = gx + 32 + lerp(pu, u, frac) * (gw - 64);
              const py = gy + 32 + lerp(pv, v, frac) * (gh - 64);
              ctx.lineTo(px, py);
              break;
            }
          }
          ctx.stroke();
          ctx.restore();
        };

        drawCurve(crashPts, PAL.RED, 6);
        drawCurve(ratingPts, PAL.AMBER, 5);

        // Legend row
        drawStatusDot(ctx, 144, 748, PAL.RED, gt * 1.6, 8);
        drawText(ctx, 'Crash Rate Spike (+820%)', 168, 748, { font: F.CAP_B, fill: PAL.RED_SOFT, baseline: 'middle' });
        drawStatusDot(ctx, 520, 748, PAL.AMBER, null, 8);
        drawText(ctx, 'App Store Rating Drop (4.8★ → 2.1★)', 544, 748, { font: F.CAP_B, fill: PAL.AMBER_SOFT, baseline: 'middle' });

        // Right Column: 3 Fallout KPI Cards
        const ratingVal = lerp(4.8, 2.1, prog);
        const mrrDrop = Math.round(lerp(0, -44, prog));
        const tickets = Math.round(lerp(4, 318, prog));

        const kpis = [
          { y: 184, tag: 'PUBLIC RATING', val: `${ratingVal.toFixed(1)} ★`, sub: 'Down from 4.8★ in 18 hours', col: PAL.AMBER },
          { y: 400, tag: 'MONTHLY REVENUE', val: `${mrrDrop}% MRR`, sub: 'Paying accounts cancel overnight', col: PAL.RED },
          { y: 616, tag: 'SUPPORT FLOOD', val: `${tickets} Tickets`, sub: 'Team stuck firefighting instead of building', col: PAL.RED },
        ];
        kpis.forEach((k) => {
          rbox(ctx, 1228, k.y, 608, 194, { fill: PAL.CARD_DARK_2, outline: k.col, lineWidth: 3.5, radius: 20, shadow: true });
          pill(ctx, 1262, k.y + 24, k.tag, { bg: k.col, fg: k.col === PAL.AMBER ? PAL.INK_DARK : '#FFFFFF', font: F.TINY_B, padX: 14, padY: 6 });
          drawText(ctx, k.val, 1262, k.y + 76, { font: F.H2, fill: k.col });
          drawText(ctx, k.sub, 1262, k.y + 136, { font: F.CAP, fill: PAL.INK_SLATE, maxWidth: 540 });
        });
      },
    },

    // Scene 5: "Strong evaluation suites turn shipping from a gamble into a repeatable engineering habit."
    {
      cameras: [
        { t: 0.0, cx: 930, cy: 525, zoom: 1.03 },
        { t: 0.5, cx: 960, cy: 530, zoom: 1.0 },
        { t: 1.0, cx: 990, cy: 525, zoom: 1.03 },
      ],
      render(ctx, t, gt) {
        drawStudioGridBg(ctx, PAL.BLUE);
        sceneBadge(ctx, 'EVAL GATE DISCIPLINE', 'From Risky Gamble to Repeatable Engineering Habit', PAL.BLUE, t * 3.0);

        // Left Card: Without Eval Gate (Gamble)
        rbox(ctx, 84, 188, 840, 616, { fill: PAL.CARD_DARK, outline: PAL.RED, lineWidth: 3.5, radius: 24, shadow: true });
        pill(ctx, 122, 222, 'WITHOUT EVAL GATE', { bg: PAL.RED, fg: '#FFFFFF' });
        drawText(ctx, 'Shipping by Guesswork', 122, 286, { font: F.H2, fill: PAL.RED_SOFT, maxWidth: 760 });

        const badRows = [
          ['Hotfix Rollbacks', '38% of releases', 0.84],
          ['Silent Regressions', 'Discovered by users', 0.78],
          ['Release Cadence', 'Slow & stressful', 0.25],
          ['Upgrade Confidence', 'Low — brittle codebase', 0.22],
        ];
        badRows.forEach(([lbl, val, ratio], i) => {
          const ry = 368 + i * 102;
          rbox(ctx, 122, ry, 764, 82, { fill: PAL.CARD_DEEP, outline: PAL.BORDER_SUBTLE, lineWidth: 2, radius: 14 });
          drawText(ctx, lbl, 148, ry + 18, { font: F.BODY_B, fill: PAL.INK_LIGHT });
          drawText(ctx, val, 860, ry + 18, { font: F.MONO_SM, fill: PAL.RED_SOFT, align: 'right' });
          drawProgressBar(ctx, 148, ry + 54, 712, 12, easeOutCubic(clamp((t - i * 0.08) * 2.5)) * ratio, { fill: PAL.RED });
        });

        // Right Card: With QA & Eval Bench (Repeatable Habit)
        rbox(ctx, 996, 188, 840, 616, { fill: PAL.CARD_DARK_2, outline: PAL.GREEN, lineWidth: 4, radius: 24, shadow: true, glow: PAL.GREEN });
        pill(ctx, 1034, 222, 'WITH QA & EVAL BENCH', { bg: PAL.GREEN, fg: PAL.INK_DARK });
        drawText(ctx, 'Repeatable Engineering Habit', 1034, 286, { font: F.H2, fill: PAL.GREEN_SOFT, maxWidth: 760 });

        const goodRows = [
          ['First-Time Clean Releases', '99.2% pass rate', 0.96],
          ['Regression Protection', 'Automated on every PR', 0.94],
          ['Release Cadence', 'Fast & predictable', 0.92],
          ['v2+ Upgrade Velocity', 'Safe modular scaling', 0.95],
        ];
        goodRows.forEach(([lbl, val, ratio], i) => {
          const ry = 368 + i * 102;
          rbox(ctx, 1034, ry, 764, 82, { fill: PAL.GREEN_BG, outline: PAL.GREEN, lineWidth: 2, radius: 14 });
          drawText(ctx, lbl, 1060, ry + 18, { font: F.BODY_B, fill: PAL.INK_LIGHT });
          drawText(ctx, val, 1772, ry + 18, { font: F.MONO_SM, fill: PAL.GREEN_SOFT, align: 'right' });
          drawProgressBar(ctx, 1060, ry + 54, 712, 12, easeOutCubic(clamp((t - 0.14 - i * 0.08) * 2.5)) * ratio, { fill: PAL.GREEN });
        });

        // Center VS pill
        rbox(ctx, 916, 456, 88, 66, { fill: PAL.BG_SLATE, outline: PAL.CYAN, lineWidth: 3, radius: 33 });
        drawText(ctx, 'VS', 960, 489, { font: F.H3, fill: PAL.CYAN, align: 'center', baseline: 'middle' });
      },
    },

    // Scene 6: "Invest in QA early to protect your product rating, retention curve, and recurring profit."
    {
      cameras: [
        { t: 0.0, cx: 930, cy: 525, zoom: 1.03 },
        { t: 0.55, cx: 960, cy: 530, zoom: 1.0 },
        { t: 1.0, cx: 985, cy: 525, zoom: 1.03 },
      ],
      render(ctx, t, gt) {
        drawStudioGridBg(ctx, PAL.GREEN);
        sceneBadge(ctx, 'COMPOUNDING HEALTH', 'Early QA Protects Ratings, Retention & Recurring Profit', PAL.GREEN, t * 3.0);

        const prog = easeOutCubic(clamp((t - 0.08) / 0.72));

        // Left: Compounding Growth & Retention Curve
        rbox(ctx, 84, 184, 1140, 626, { fill: PAL.CARD_DARK, outline: PAL.GREEN, lineWidth: 3.5, radius: 22, shadow: true });
        pill(ctx, 118, 216, 'QA-VERIFIED GROWTH TRAJECTORY', { bg: PAL.GREEN, fg: PAL.INK_DARK });
        drawText(ctx, 'Compounding Product Health (v1.0 → v3.0)', 118, 276, { font: F.H3, fill: PAL.INK_LIGHT });

        const gx = 132, gy = 346, gw = 1044, gh = 356;
        rbox(ctx, gx, gy, gw, gh, { fill: PAL.CARD_DEEP, outline: PAL.BORDER_DARK, lineWidth: 2.5, radius: 16 });

        // Gridlines
        ctx.save();
        ctx.strokeStyle = 'rgba(148,163,184,0.16)';
        ctx.lineWidth = 1.5;
        for (let r = 1; r <= 3; r++) {
          const ly = gy + (gh * r) / 4;
          ctx.beginPath(); ctx.moveTo(gx + 16, ly); ctx.lineTo(gx + gw - 16, ly); ctx.stroke();
        }
        ctx.restore();

        // Smooth upward compounding curve with filled area
        const pts = [
          [0.0, 0.84], [0.22, 0.72], [0.45, 0.54], [0.70, 0.32], [1.0, 0.14],
        ];
        const sampled = [];
        for (let i = 0; i < pts.length; i++) {
          const [u, v] = pts[i];
          if (u <= prog) {
            sampled.push([gx + 34 + u * (gw - 68), gy + 28 + v * (gh - 56)]);
          } else if (i > 0) {
            const [pu, pv] = pts[i - 1];
            const frac = clamp((prog - pu) / Math.max(0.001, u - pu));
            sampled.push([
              gx + 34 + lerp(pu, u, frac) * (gw - 68),
              gy + 28 + lerp(pv, v, frac) * (gh - 56),
            ]);
            break;
          }
        }

        if (sampled.length >= 2) {
          ctx.save();
          const areaGrad = ctx.createLinearGradient(0, gy, 0, gy + gh);
          areaGrad.addColorStop(0, rgba(PAL.GREEN, 0.32));
          areaGrad.addColorStop(1, rgba(PAL.GREEN, 0.02));
          ctx.fillStyle = areaGrad;
          ctx.beginPath();
          ctx.moveTo(sampled[0][0], gy + gh - 16);
          sampled.forEach(([px, py]) => ctx.lineTo(px, py));
          ctx.lineTo(sampled[sampled.length - 1][0], gy + gh - 16);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = PAL.GREEN;
          ctx.lineWidth = 6;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          sampled.forEach(([px, py], i) => {
            if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          });
          ctx.stroke();

          const [lx, ly] = sampled[sampled.length - 1];
          drawStatusDot(ctx, lx, ly, PAL.GREEN, gt * 1.8, 10);
          ctx.restore();
        }

        // Milestone labels along X axis
        const labels = ['v1.0 Launch', 'v1.5 Patch', 'v2.0 Pro', 'v3.0 Scale'];
        labels.forEach((lb, i) => {
          const lx = gx + 70 + i * 290;
          drawText(ctx, lb, lx, 744, { font: F.MONO_SM, fill: PAL.INK_SLATE, align: 'center' });
        });

        // Right Column: QA Verified Shield + 3 Compounding Metrics
        rbox(ctx, 1256, 184, 580, 178, { fill: PAL.GREEN_BG, outline: PAL.GREEN, lineWidth: 4, radius: 22, shadow: true, glow: PAL.GREEN });
        drawIcon(ctx, 'shield', 1324, 273, 56, PAL.GREEN);
        drawText(ctx, 'QA VERIFIED STUDIO', 1384, 232, { font: F.H3, fill: PAL.GREEN_SOFT, maxWidth: 420 });
        drawText(ctx, 'Every release locked by evals', 1384, 282, { font: F.CAP, fill: PAL.INK_LIGHT, maxWidth: 420 });

        const metrics = [
          { y: 386, lbl: 'USER RATING', val: `${lerp(4.2, 4.9, prog).toFixed(1)} ★`, col: PAL.AMBER },
          { y: 534, lbl: '90-DAY RETENTION', val: `${Math.round(lerp(64, 92, prog))}%`, col: PAL.CYAN },
          { y: 682, lbl: 'RECURRING PROFIT', val: `+${Math.round(lerp(20, 185, prog))}%`, col: PAL.GREEN },
        ];
        metrics.forEach((m) => {
          rbox(ctx, 1256, m.y, 580, 128, { fill: PAL.CARD_DARK_2, outline: m.col, lineWidth: 3, radius: 18, shadow: true });
          drawText(ctx, m.lbl, 1290, m.y + 30, { font: F.MONO_SM, fill: PAL.INK_SLATE });
          drawText(ctx, m.val, 1802, m.y + 64, { font: F.H2, fill: m.col, align: 'right', baseline: 'middle' });
          drawProgressBar(ctx, 1290, m.y + 78, 300, 16, prog * 0.92, { fill: m.col });
        });
      },
    },
  ],
};

// ============================================================================
// VIDEO 7: glossary_agi_frontier (AGI Frontier Research — calm, scientifically accurate, zero hype)
// ============================================================================
window.GLOSSARY_SCENES['glossary_agi_frontier'] = {
  scenes: [
    // Scene 1: "Orchestrating dozens of specialized coding and design agents is powerful—but it is not AGI."
    {
      cameras: [
        { t: 0.0, cx: 930, cy: 525, zoom: 1.03 },
        { t: 0.55, cx: 960, cy: 530, zoom: 1.0 },
        { t: 1.0, cx: 990, cy: 525, zoom: 1.03 },
      ],
      render(ctx, t, gt) {
        drawStudioGridBg(ctx, PAL.AMBER);
        sceneBadge(ctx, 'SCIENTIFIC BOUNDARY', 'Powerful Narrow Agent Swarms ≠ Artificial General Intelligence', PAL.AMBER, t * 3.0);

        // Left: 6-Bot Narrow Agent Swarm (bounded task-specific boxes)
        rbox(ctx, 84, 184, 790, 624, { fill: PAL.CARD_DARK, outline: PAL.CYAN, lineWidth: 3.5, radius: 24, shadow: true });
        pill(ctx, 118, 216, 'TODAY • SPECIALIZED NARROW AI', { bg: PAL.CYAN, fg: PAL.INK_DARK });
        drawText(ctx, 'Coordinated Agent Swarm', 118, 278, { font: F.H3, fill: PAL.INK_LIGHT });
        drawText(ctx, 'High utility inside predefined software tasks:', 118, 322, { font: F.CAP, fill: PAL.INK_SLATE });

        const bots = [
          { title: 'Code Bot', sub: 'TypeScript & SQL', col: PAL.CYAN },
          { title: 'UI Bot', sub: 'Layout & CSS', col: PAL.VIOLET },
          { title: 'QA Bot', sub: 'Unit Evals', col: PAL.GREEN },
          { title: 'Docs Bot', sub: 'API Guides', col: PAL.BLUE },
          { title: 'Ops Bot', sub: 'CI Deploy', col: PAL.TEAL },
          { title: 'Copy Bot', sub: 'Landing Text', col: PAL.AMBER },
        ];
        bots.forEach((b, i) => {
          const colIdx = i % 3;
          const rowIdx = Math.floor(i / 3);
          const bx = 118 + colIdx * 246;
          const by = 374 + rowIdx * 158;
          const rev = easeOutCubic(clamp((t - i * 0.06) * 3.2));
          rbox(ctx, bx, by, 228, 136, { fill: PAL.CARD_DEEP, outline: b.col, lineWidth: 2.5, radius: 16, alpha: rev });
          ctx.save();
          ctx.globalAlpha *= rev;
          drawStatusDot(ctx, bx + 26, by + 32, b.col, gt * 1.4 + i * 0.3, 7);
          drawText(ctx, b.title, bx + 48, by + 20, { font: F.BODY_B, fill: PAL.INK_LIGHT, maxWidth: 164 });
          drawText(ctx, b.sub, bx + 26, by + 64, { font: F.CAP, fill: PAL.INK_SLATE, maxWidth: 180 });
          drawText(ctx, 'BOUNDED SCOPE', bx + 26, by + 102, { font: F.TINY_B, fill: b.col });
          ctx.restore();
        });

        rbox(ctx, 118, 706, 722, 68, { fill: PAL.BLUE_BG, outline: PAL.CYAN, lineWidth: 2, radius: 14 });
        drawText(ctx, 'Powerful Automation • Still Task-Bound & Scripted', 479, 740, {
          font: F.MONO_SM,
          fill: PAL.CYAN,
          align: 'center',
          baseline: 'middle',
          maxWidth: 688,
        });

        // Center Vertical Divider with calm "≠" emblem
        ctx.save();
        ctx.strokeStyle = rgba(PAL.AMBER, 0.55);
        ctx.lineWidth = 3;
        ctx.setLineDash([12, 10]);
        ctx.beginPath();
        ctx.moveTo(960, 200);
        ctx.lineTo(960, 796);
        ctx.stroke();
        ctx.restore();

        rbox(ctx, 912, 444, 96, 96, { fill: PAL.AMBER_BG, outline: PAL.AMBER, lineWidth: 4, radius: 48, shadow: true });
        drawText(ctx, '≠', 960, 492, { font: F.H1, fill: PAL.AMBER, align: 'center', baseline: 'middle' });

        // Right: Open Scientific AGI Horizon (calm, non-hyped)
        rbox(ctx, 1046, 184, 790, 624, { fill: PAL.CARD_DARK_2, outline: PAL.AMBER, lineWidth: 3.5, radius: 24, shadow: true });
        pill(ctx, 1080, 216, 'OPEN SCIENTIFIC HORIZON', { bg: PAL.AMBER, fg: PAL.INK_DARK });
        drawText(ctx, 'General Intelligence Research', 1080, 278, { font: F.H3, fill: PAL.INK_LIGHT });
        drawText(ctx, 'Unresolved frontier questions — not a product toggle:', 1080, 322, { font: F.CAP, fill: PAL.INK_SLATE });

        // Calm concentric geometric horizon diagram
        const hcx = 1441, hcy = 528;
        ctx.save();
        [148, 108, 68].forEach((rad, i) => {
          ctx.beginPath();
          ctx.arc(hcx, hcy, rad, 0, Math.PI * 2);
          ctx.strokeStyle = rgba(PAL.AMBER, 0.22 + i * 0.18);
          ctx.lineWidth = 2.5;
          ctx.stroke();
        });
        ctx.beginPath();
        ctx.arc(hcx, hcy, 34, 0, Math.PI * 2);
        ctx.fillStyle = PAL.AMBER_BG;
        ctx.fill();
        ctx.strokeStyle = PAL.AMBER;
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.restore();
        drawText(ctx, 'AGI', hcx, hcy, { font: F.MONO_B, fill: PAL.AMBER, align: 'center', baseline: 'middle' });

        // Orbital labels
        const tags = [
          { x: 1110, y: 400, txt: 'Novel Domains' },
          { x: 1620, y: 400, txt: 'Causal Models' },
          { x: 1106, y: 618, txt: 'Continual Learning' },
          { x: 1608, y: 618, txt: 'Verified Safety' },
        ];
        tags.forEach((tg) => {
          rbox(ctx, tg.x, tg.y, 196, 44, { fill: PAL.CARD_DEEP, outline: PAL.BORDER_DARK, lineWidth: 2, radius: 10 });
          drawText(ctx, tg.txt, tg.x + 98, tg.y + 22, { font: F.MONO_SM, fill: PAL.AMBER_SOFT, align: 'center', baseline: 'middle' });
        });

        rbox(ctx, 1080, 706, 722, 68, { fill: PAL.AMBER_BG, outline: PAL.AMBER, lineWidth: 2, radius: 14 });
        drawText(ctx, 'Stacking 20 Narrow Tools ≠ General Reasoning', 1441, 740, {
          font: F.MONO_SM,
          fill: PAL.AMBER_SOFT,
          align: 'center',
          baseline: 'middle',
          maxWidth: 688,
        });
      },
    },

    // Scene 2: "Narrow systems rely on hand-crafted tools and workflows built for familiar problem spaces."
    {
      cameras: [
        { t: 0.0, cx: 930, cy: 525, zoom: 1.03 },
        { t: 0.5, cx: 960, cy: 530, zoom: 1.0 },
        { t: 1.0, cx: 990, cy: 525, zoom: 1.03 },
      ],
      render(ctx, t, gt) {
        drawStudioGridBg(ctx, PAL.CYAN);
        sceneBadge(ctx, 'BOUNDED SANDBOX', 'Narrow Systems Excel Inside Hand-Crafted Tool Tracks', PAL.CYAN, t * 3.0);

        // Left: Familiar Sandbox Track (Green — reliable)
        rbox(ctx, 84, 188, 1068, 618, { fill: PAL.CARD_DARK, outline: PAL.GREEN, lineWidth: 3.5, radius: 24, shadow: true });
        pill(ctx, 120, 222, 'FAMILIAR PROBLEM SPACE • ENGINEERED TRACK', { bg: PAL.GREEN, fg: PAL.INK_DARK });
        drawText(ctx, 'Hand-Crafted Tools & Explicit Guardrails', 120, 284, { font: F.H3, fill: PAL.INK_LIGHT, maxWidth: 980 });

        // 3 stations on green rail
        const stations = [
          { x: 132, lbl: 'IDE Tools', sub: 'Lint + Compiler', col: PAL.CYAN },
          { x: 468, lbl: 'Git & APIs', sub: 'Typed Schemas', col: PAL.TEAL },
          { x: 804, lbl: 'Test Suite', sub: 'Known Assertions', col: PAL.GREEN },
        ];
        stations.forEach((st) => {
          rbox(ctx, st.x, 386, 288, 222, { fill: PAL.CARD_DEEP, outline: st.col, lineWidth: 3, radius: 18 });
          drawIcon(ctx, 'chip', st.x + 144, 444, 38, st.col);
          drawText(ctx, st.lbl, st.x + 144, 496, { font: F.H3, fill: PAL.INK_LIGHT, align: 'center' });
          drawText(ctx, st.sub, st.x + 144, 540, { font: F.CAP, fill: PAL.INK_SLATE, align: 'center' });
        });

        flowArrow(ctx, 426, 498, 462, 498, { color: PAL.GREEN, width: 6, progress: clamp(t * 3.0), pulsePhase: gt * 1.4 });
        flowArrow(ctx, 762, 498, 798, 498, { color: PAL.GREEN, width: 6, progress: clamp((t - 0.16) * 3.0), pulsePhase: gt * 1.4 + 0.3 });

        rbox(ctx, 132, 666, 960, 102, { fill: PAL.GREEN_BG, outline: PAL.GREEN, lineWidth: 2.5, radius: 16 });
        drawText(ctx, 'HIGH RELIABILITY ZONE: Human engineers already defined the tools, schemas & success rules.', 612, 717, {
          font: F.BODY_B,
          fill: PAL.GREEN_SOFT,
          align: 'center',
          baseline: 'middle',
          maxWidth: 916,
        });

        // Vertical Amber Boundary Wall
        rbox(ctx, 1178, 188, 66, 618, { fill: PAL.AMBER_BG, outline: PAL.AMBER, lineWidth: 3.5, radius: 14 });
        ctx.save();
        ctx.translate(1211, 497);
        ctx.rotate(-Math.PI / 2);
        drawText(ctx, 'BOUNDARY LIMIT • TOOL EDGE', 0, 0, { font: F.MONO_B, fill: PAL.AMBER, align: 'center', baseline: 'middle' });
        ctx.restore();

        // Packet stopping at boundary
        const travel = easeOutCubic(clamp((t - 0.35) / 0.45));
        const px = lerp(1098, 1166, travel);
        drawStatusDot(ctx, px, 498, PAL.AMBER, gt * 2.0, 10);

        // Right: Unfamiliar Open World (Amber / Dashed Uncertainty)
        rbox(ctx, 1270, 188, 566, 618, { fill: PAL.CARD_DARK_2, outline: PAL.BORDER_DARK, lineWidth: 3, radius: 24, shadow: true });
        pill(ctx, 1304, 222, 'UNFAMILIAR OPEN WORLD', { bg: PAL.AMBER_BG, fg: PAL.AMBER, outline: PAL.AMBER });
        drawText(ctx, 'Beyond Prebuilt Scripts', 1304, 284, { font: F.H3, fill: PAL.INK_LIGHT, maxWidth: 496 });

        const unknowns = [
          { lbl: 'Unseen Physical Constraints', sub: 'No existing API wrapper' },
          { lbl: 'Ambiguous New Objectives', sub: 'No preset unit test oracle' },
          { lbl: 'First-Principles Discovery', sub: 'Requires novel hypotheses' },
        ];
        unknowns.forEach((u, i) => {
          const uy = 368 + i * 116;
          rbox(ctx, 1304, uy, 498, 94, { fill: PAL.CARD_DEEP, outline: PAL.BORDER_SUBTLE, lineWidth: 2, radius: 14 });
          drawText(ctx, u.lbl, 1330, uy + 20, { font: F.BODY_B, fill: PAL.AMBER_SOFT, maxWidth: 446 });
          drawText(ctx, u.sub, 1330, uy + 56, { font: F.CAP, fill: PAL.INK_SLATE, maxWidth: 446 });
        });

        drawText(ctx, 'Narrow agents stall cleanly outside their track', 1553, 748, {
          font: F.MONO_SM,
          fill: PAL.INK_SLATE,
          align: 'center',
          maxWidth: 498,
        });
      },
    },

    // Scene 3: "Artificial General Intelligence targets fluid reasoning, continual learning, and novel transfer."
    {
      cameras: [
        { t: 0.0, cx: 930, cy: 525, zoom: 1.03 },
        { t: 0.55, cx: 960, cy: 530, zoom: 1.0 },
        { t: 1.0, cx: 985, cy: 525, zoom: 1.03 },
      ],
      render(ctx, t, gt) {
        drawStudioGridBg(ctx, PAL.VIOLET);
        sceneBadge(ctx, 'CAPABILITY CONSTELLATION', 'What General Intelligence Targets Scientifically', PAL.VIOLET, t * 3.0);

        const cx = 960, cy = 500;

        // 5 surrounding conceptual nodes
        const nodes = [
          { x: 380, y: 274, title: 'Fluid Reasoning', sub: 'Solves unfamiliar logic\nwithout memorized templates', col: PAL.CYAN },
          { x: 1540, y: 274, title: 'Long-Horizon Planning', sub: 'Sustains coherent goals\nacross multi-week projects', col: PAL.BLUE },
          { x: 290, y: 540, title: 'Continual Learning', sub: 'Updates skills safely from\nlive experience & feedback', col: PAL.TEAL },
          { x: 1630, y: 540, title: 'Open-World Adaptation', sub: 'Recovers gracefully when\nrules shift unexpectedly', col: PAL.AMBER },
          { x: 960, y: 742, title: 'Cross-Domain Transfer', sub: 'Applies lessons from biology, code & math interchangeably', col: PAL.GREEN },
        ];

        // Spokes connecting center to each node
        nodes.forEach((n, i) => {
          const rev = easeOutCubic(clamp((t - 0.08 - i * 0.1) * 2.8));
          flowArrow(ctx, cx, cy, n.x, n.y, {
            color: n.col,
            width: 4,
            progress: rev,
            pulsePhase: gt * 0.9 + i * 0.2,
          });
        });

        // Central conceptual hub
        rbox(ctx, cx - 210, cy - 104, 420, 208, {
          fill: PAL.VIOLET_BG,
          outline: PAL.VIOLET,
          lineWidth: 4.5,
          radius: 26,
          shadow: true,
          glow: PAL.VIOLET,
        });
        pill(ctx, cx - 106, cy - 78, 'RESEARCH TARGET', { bg: PAL.VIOLET, fg: '#FFFFFF', font: F.TINY_B, padX: 14, padY: 6 });
        drawText(ctx, 'General Intelligence', cx, cy - 2, { font: F.H3, fill: PAL.INK_LIGHT, align: 'center', baseline: 'middle' });
        drawText(ctx, 'Unified, adaptive reasoning\nacross arbitrary domains', cx, cy + 48, {
          font: F.CAP,
          fill: PAL.VIOLET_SOFT,
          align: 'center',
          lineHeight: 26,
        });

        // Render the 5 capability cards
        nodes.forEach((n, i) => {
          const rev = easeOutCubic(clamp((t - 0.1 - i * 0.1) * 2.8));
          const w = i === 4 ? 760 : 460;
          const h = i === 4 ? 132 : 148;
          const x = n.x - w / 2;
          const y = n.y - h / 2;
          rbox(ctx, x, y, w, h, { fill: PAL.CARD_DARK, outline: n.col, lineWidth: 3.5, radius: 18, alpha: rev, shadow: true });
          ctx.save();
          ctx.globalAlpha *= rev;
          drawStatusDot(ctx, x + 32, y + 36, n.col, gt * 1.2 + i * 0.25, 8);
          drawText(ctx, n.title, x + 56, y + 20, { font: F.BODY_B, fill: PAL.INK_LIGHT, maxWidth: w - 82 });
          drawText(ctx, n.sub, x + 32, y + 66, { font: F.CAP, fill: PAL.INK_SLATE, lineHeight: 28, maxWidth: w - 64 });
          ctx.restore();
        });
      },
    },

    // Scene 4: "It demands breakthroughs in world models, memory, safety alignment, and verification."
    {
      cameras: [
        { t: 0.0, cx: 930, cy: 525, zoom: 1.03 },
        { t: 0.5, cx: 960, cy: 530, zoom: 1.0 },
        { t: 1.0, cx: 990, cy: 525, zoom: 1.03 },
      ],
      render(ctx, t, gt) {
        drawStudioGridBg(ctx, PAL.BLUE);
        sceneBadge(ctx, 'FRONTIER RESEARCH STACK', '4 Foundational Breakthroughs Required — Not Just Bigger Prompts', PAL.BLUE, t * 3.0);

        // Left: 4-Layer Frontier Research Stack
        rbox(ctx, 84, 184, 1080, 626, { fill: PAL.CARD_DARK, outline: PAL.BLUE, lineWidth: 3.5, radius: 22, shadow: true });
        pill(ctx, 118, 216, 'OPEN SCIENTIFIC CHALLENGES', { bg: PAL.BLUE, fg: '#FFFFFF' });
        drawText(ctx, 'Core Technical Foundations', 118, 276, { font: F.H3, fill: PAL.INK_LIGHT });

        const layers = [
          {
            num: '01',
            title: 'Grounded World Models',
            desc: 'Internal causal simulation of cause-and-effect beyond next-token statistics.',
            status: 'ACTIVE R&D',
            col: PAL.CYAN,
          },
          {
            num: '02',
            title: 'Structured Long-Term Memory',
            desc: 'Persistent episodic & conceptual recall without catastrophic forgetting.',
            status: 'ACTIVE R&D',
            col: PAL.VIOLET,
          },
          {
            num: '03',
            title: 'Scalable Safety Alignment',
            desc: 'Ensuring objectives stay faithful to human intent under novel situations.',
            status: 'CRITICAL',
            col: PAL.AMBER,
          },
          {
            num: '04',
            title: 'Formal Verification & Interpretability',
            desc: 'Auditable proofs and transparent reasoning checks before high-stakes action.',
            status: 'REQUIRED',
            col: PAL.GREEN,
          },
        ];

        layers.forEach((ly, i) => {
          const rev = easeOutCubic(clamp((t - i * 0.14) * 3.0));
          const y = 336 + i * 114;
          const dx = (1 - rev) * -28;
          rbox(ctx, 118 + dx, y, 1012, 98, { fill: PAL.CARD_DEEP, outline: ly.col, lineWidth: 3, radius: 16, alpha: rev });
          ctx.save();
          ctx.globalAlpha *= rev;
          rbox(ctx, 138 + dx, y + 18, 62, 62, { fill: rgba(ly.col, 0.2), outline: ly.col, lineWidth: 2, radius: 12 });
          drawText(ctx, ly.num, 169 + dx, y + 49, { font: F.MONO_B, fill: ly.col, align: 'center', baseline: 'middle' });
          drawText(ctx, ly.title, 222 + dx, y + 18, { font: F.BODY_B, fill: PAL.INK_LIGHT, maxWidth: 680 });
          drawText(ctx, ly.desc, 222 + dx, y + 54, { font: F.CAP, fill: PAL.INK_SLATE, maxWidth: 700 });
          pill(ctx, 976 + dx, y + 30, ly.status, { bg: PAL.CARD_DARK_2, fg: ly.col, outline: ly.col, font: F.TINY_B, padX: 14, padY: 6 });
          ctx.restore();
        });

        // Right: Open Scientific Method Cycle
        rbox(ctx, 1196, 184, 640, 626, { fill: PAL.CARD_DARK_2, outline: PAL.TEAL, lineWidth: 3.5, radius: 22, shadow: true });
        pill(ctx, 1230, 216, 'DISCIPLINED R&D LOOP', { bg: PAL.TEAL, fg: PAL.INK_DARK });
        drawText(ctx, 'How Real Progress Happens', 1230, 276, { font: F.H3, fill: PAL.INK_LIGHT, maxWidth: 572 });

        const steps = [
          { lbl: '1. Form Testable Hypothesis', sub: 'Clear falsifiable benchmarks', col: PAL.CYAN },
          { lbl: '2. Controlled Experimentation', sub: 'Measure generalization honestly', col: PAL.VIOLET },
          { lbl: '3. Adversarial Safety Red-Teaming', sub: 'Expose failure modes early', col: PAL.AMBER },
          { lbl: '4. Peer Verification & Iteration', sub: 'Publish reproducible findings', col: PAL.GREEN },
        ];
        steps.forEach((st, i) => {
          const sy = 342 + i * 110;
          rbox(ctx, 1230, sy, 572, 86, { fill: PAL.CARD_DEEP, outline: st.col, lineWidth: 2.5, radius: 14 });
          drawStatusDot(ctx, 1262, sy + 43, st.col, gt * 1.1 + i * 0.25, 8);
          drawText(ctx, st.lbl, 1288, sy + 18, { font: F.BODY_B, fill: PAL.INK_LIGHT, maxWidth: 492 });
          drawText(ctx, st.sub, 1288, sy + 52, { font: F.CAP, fill: PAL.INK_SLATE, maxWidth: 492 });
        });
      },
    },

    // Scene 5: "Real companies fund frontier research by first mastering reliable narrow AI products."
    {
      cameras: [
        { t: 0.0, cx: 930, cy: 525, zoom: 1.03 },
        { t: 0.55, cx: 960, cy: 530, zoom: 1.0 },
        { t: 1.0, cx: 990, cy: 525, zoom: 1.03 },
      ],
      render(ctx, t, gt) {
        drawStudioGridBg(ctx, PAL.GREEN);
        sceneBadge(ctx, 'SUSTAINABLE R&D FLYWHEEL', 'Reliable Narrow AI Products Fund Long-Horizon Frontier R&D', PAL.GREEN, t * 3.0);

        // 3 connected flywheel cards across the top/middle
        const cards = [
          {
            x: 84,
            badge: '1. PRACTICAL PRODUCTS',
            title: 'Master Narrow AI Tools',
            desc: 'Ship reliable, high-trust software\nthat solves concrete user problems.',
            metric: '4.8★ Customer Trust',
            col: PAL.CYAN,
          },
          {
            x: 682,
            badge: '2. HEALTHY SURPLUS',
            title: 'Recurring Studio Profit',
            desc: 'Strong margins create patient capital\nwithout chasing hype cycles.',
            metric: 'Sustainable Runway',
            col: PAL.GREEN,
          },
          {
            x: 1280,
            badge: '3. FRONTIER LAB',
            title: 'Disciplined Long-Term R&D',
            desc: 'Fund world models, evaluation &\nalignment breakthroughs responsibly.',
            metric: 'Patient Scientific Horizon',
            col: PAL.AMBER,
          },
        ];

        cards.forEach((c, i) => {
          const rev = easeOutCubic(clamp((t - i * 0.16) * 2.8));
          const dy = (1 - rev) * 26;
          rbox(ctx, c.x, 194 + dy, 556, 396, { fill: PAL.CARD_DARK, outline: c.col, lineWidth: 4, radius: 22, alpha: rev, shadow: true });
          ctx.save();
          ctx.globalAlpha *= rev;
          pill(ctx, c.x + 32, 226 + dy, c.badge, { bg: c.col, fg: PAL.INK_DARK });
          drawText(ctx, c.title, c.x + 32, 290 + dy, { font: F.H3, fill: PAL.INK_LIGHT, maxWidth: 492 });
          drawText(ctx, c.desc, c.x + 32, 344 + dy, { font: F.BODY, fill: PAL.INK_SLATE, lineHeight: 34, maxWidth: 492 });
          rbox(ctx, c.x + 32, 488 + dy, 492, 68, { fill: PAL.CARD_DEEP, outline: c.col, lineWidth: 2, radius: 14 });
          drawText(ctx, c.metric, c.x + 278, 522 + dy, { font: F.MONO_B, fill: c.col, align: 'center', baseline: 'middle' });
          ctx.restore();
        });

        flowArrow(ctx, 646, 392, 676, 392, { color: PAL.GREEN, width: 6, progress: clamp((t - 0.16) * 3.0), pulsePhase: gt * 1.4 });
        flowArrow(ctx, 1244, 392, 1274, 392, { color: PAL.AMBER, width: 6, progress: clamp((t - 0.34) * 3.0), pulsePhase: gt * 1.4 + 0.3 });

        // Bottom feedback return loop (Frontier insights upgrade practical narrow products)
        const loopRev = easeOutCubic(clamp((t - 0.45) * 2.5));
        rbox(ctx, 84, 650, 1752, 152, {
          fill: PAL.CARD_DARK_2,
          outline: PAL.TEAL,
          lineWidth: 3.5,
          radius: 22,
          alpha: loopRev,
          shadow: true,
        });
        ctx.save();
        ctx.globalAlpha *= loopRev;
        pill(ctx, 120, 682, 'FEEDBACK LOOP', { bg: PAL.TEAL, fg: PAL.INK_DARK });
        drawText(ctx, 'Research Breakthroughs Flow Back → Upgrading Everyday Developer Tools', 344, 686, {
          font: F.H3,
          fill: PAL.INK_LIGHT,
          maxWidth: 1450,
        });
        drawText(ctx, 'Better evals, memory & reliability immediately strengthen practical products while advancing long-term science.', 120, 742, {
          font: F.BODY,
          fill: PAL.TEAL_SOFT,
          maxWidth: 1680,
        });
        ctx.restore();
      },
    },

    // Scene 6: "Treat AGI as a disciplined scientific horizon—grounded in engineering rigor and safety."
    {
      cameras: [
        { t: 0.0, cx: 930, cy: 525, zoom: 1.03 },
        { t: 0.5, cx: 960, cy: 530, zoom: 1.0 },
        { t: 1.0, cx: 985, cy: 525, zoom: 1.03 },
      ],
      render(ctx, t, gt) {
        drawStudioGridBg(ctx, PAL.AMBER);
        sceneBadge(ctx, 'SCIENTIFIC HORIZON', 'Disciplined Long-Term Roadmap Grounded in Rigor & Safety', PAL.AMBER, t * 3.0);

        // Clean 3-Horizon Timeline Container
        rbox(ctx, 84, 186, 1752, 434, { fill: PAL.CARD_DARK, outline: PAL.BORDER_DARK, lineWidth: 3, radius: 24, shadow: true });

        // Connecting timeline rail
        const railY = 266;
        ctx.save();
        ctx.strokeStyle = PAL.BORDER_DARK;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(220, railY);
        ctx.lineTo(1700, railY);
        ctx.stroke();
        const progW = easeOutCubic(clamp(t * 1.4)) * 1480;
        const grad = ctx.createLinearGradient(220, 0, 1700, 0);
        grad.addColorStop(0, PAL.GREEN);
        grad.addColorStop(0.5, PAL.CYAN);
        grad.addColorStop(1, PAL.AMBER);
        ctx.strokeStyle = grad;
        ctx.beginPath();
        ctx.moveTo(220, railY);
        ctx.lineTo(220 + progW, railY);
        ctx.stroke();
        ctx.restore();

        const horizons = [
          {
            x: 120,
            dotX: 376,
            badge: 'HORIZON 1 • TODAY',
            title: 'Reliable Narrow AI',
            points: ['Audited coding & QA pipelines', 'Human-in-the-loop governance', 'Measurable customer value'],
            col: PAL.GREEN,
          },
          {
            x: 682,
            dotX: 960,
            badge: 'HORIZON 2 • ACTIVE R&D',
            title: 'Adaptive Reasoning Systems',
            points: ['Longer-horizon planning & memory', 'Stronger formal verification', 'Broader cross-task transfer'],
            col: PAL.CYAN,
          },
          {
            x: 1244,
            dotX: 1544,
            badge: 'HORIZON 3 • OPEN FRONTIER',
            title: 'AGI — Not Yet Attained',
            points: ['Open scientific challenge', 'Requires proven safety alignment', 'Guided by human oversight'],
            col: PAL.AMBER,
          },
        ];

        horizons.forEach((h, i) => {
          const rev = easeOutCubic(clamp((t - i * 0.14) * 2.8));
          drawStatusDot(ctx, h.dotX, railY, h.col, i === 0 ? gt * 1.2 : null, 14);
          rbox(ctx, h.x, 306, 556, 280, { fill: PAL.CARD_DEEP, outline: h.col, lineWidth: 3, radius: 18, alpha: rev });
          ctx.save();
          ctx.globalAlpha *= rev;
          pill(ctx, h.x + 26, 330, h.badge, { bg: h.col, fg: PAL.INK_DARK, font: F.TINY_B, padX: 14, padY: 6 });
          drawText(ctx, h.title, h.x + 26, 380, { font: F.H3, fill: PAL.INK_LIGHT, maxWidth: 504 });
          h.points.forEach((pt, idx) => {
            drawStatusDot(ctx, h.x + 40, 444 + idx * 42, h.col, null, 5);
            drawText(ctx, pt, h.x + 60, 444 + idx * 42, { font: F.CAP, fill: PAL.INK_SLATE, baseline: 'middle', maxWidth: 472 });
          });
          ctx.restore();
        });

        // Bottom 2 foundational anchors (Rigor + Safety)
        const anchors = [
          { x: 84, icon: 'chip', title: 'Engineering Rigor', desc: 'Honest benchmarks, verifiable specs & zero hype.', col: PAL.CYAN },
          { x: 984, icon: 'shield', title: 'Safety & Human Oversight', desc: 'Alignment & accountability stay central at every milestone.', col: PAL.AMBER },
        ];
        anchors.forEach((a, i) => {
          const rev = easeOutCubic(clamp((t - 0.32 - i * 0.12) * 2.6));
          rbox(ctx, a.x, 654, 852, 152, { fill: PAL.CARD_DARK_2, outline: a.col, lineWidth: 3.5, radius: 20, alpha: rev, shadow: true });
          ctx.save();
          ctx.globalAlpha *= rev;
          rbox(ctx, a.x + 28, 686, 88, 88, { fill: PAL.CARD_DEEP, outline: a.col, lineWidth: 2.5, radius: 16 });
          drawIcon(ctx, a.icon, a.x + 72, 730, 40, a.col);
          drawText(ctx, a.title, a.x + 140, 688, { font: F.H3, fill: PAL.INK_LIGHT, maxWidth: 680 });
          drawText(ctx, a.desc, a.x + 140, 736, { font: F.BODY, fill: PAL.INK_SLATE, maxWidth: 680 });
          ctx.restore();
        });
      },
    },
  ],
};
