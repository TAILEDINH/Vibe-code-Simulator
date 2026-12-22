// Bespoke 24fps Canvas 2D Storyboards — Video 1 (glossary_provider_vs_model)
window.GLOSSARY_SCENES = {};

window.GLOSSARY_SCENES['glossary_provider_vs_model'] = {
  scenes: [
    // Scene 1: User request enters the Cloud Provider Platform layer
    {
      cameras: [
        { t: 0.0, cx: 920, cy: 525, zoom: 1.04 },
        { t: 0.5, cx: 960, cy: 530, zoom: 1.0 },
        { t: 1.0, cx: 1000, cy: 525, zoom: 1.04 },
      ],
      render(ctx, t, gt) {
        drawStudioGridBg(ctx, PAL.CYAN);
        sceneBadge(ctx, 'PROVIDER LAYER', 'A Provider Manages Your Account, Billing & Limits', PAL.CYAN, t * 3.0);

        const clicked = t > 0.22;
        rbox(ctx, 88, 185, 535, 625, { fill: PAL.CARD_DARK, outline: PAL.BLUE, lineWidth: 3.5, radius: 22, shadow: true });
        pill(ctx, 120, 218, 'STUDIO REQUEST', { bg: PAL.BLUE });
        drawIcon(ctx, 'user', 562, 238, 30, PAL.CYAN);

        rbox(ctx, 120, 290, 470, 155, { fill: PAL.CARD_DEEP, outline: PAL.BORDER_DARK, lineWidth: 2, radius: 14 });
        drawText(ctx, 'Prompt from Vibe Studio:', 142, 312, { font: F.CAP_B, fill: PAL.INK_SLATE });
        drawText(ctx, '"Build subscription pricing\ncards with monthly toggle"', 142, 350, { font: F.BODY_B, fill: PAL.INK_LIGHT });

        rbox(ctx, 120, 480, 470, 76, {
          fill: clicked ? PAL.TEAL : PAL.BLUE,
          radius: 14,
          glow: clicked ? PAL.TEAL : null,
        });
        drawText(ctx, clicked ? 'DISPATCHED TO PROVIDER...' : 'SEND AI REQUEST', 355, 518, {
          font: F.BODY_B,
          fill: clicked ? PAL.INK_DARK : '#FFFFFF',
          align: 'center',
          baseline: 'middle',
        });

        rbox(ctx, 120, 595, 470, 180, { fill: PAL.CARD_DEEP, outline: PAL.BORDER_SUBTLE, lineWidth: 2, radius: 14 });
        drawText(ctx, 'REQUEST HEADERS', 142, 616, { font: F.MONO_SM, fill: PAL.CYAN });
        drawText(ctx, 'Authorization: Bearer sk-live-***\nAccount: studio_team_01\nPlan: Pro Cloud Tier', 142, 654, {
          font: F.MONO,
          fill: PAL.INK_SLATE,
          lineHeight: 34,
        });

        const curX = lerp(490, 360, easeOutCubic(clamp(t * 4.5)));
        const curY = lerp(640, 520, easeOutCubic(clamp(t * 4.5)));
        drawCursor(ctx, curX, curY, { clicking: t >= 0.18 && t <= 0.34, clickT: (t - 0.18) / 0.16 });

        flowArrow(ctx, 632, 485, 818, 485, {
          color: PAL.CYAN,
          width: 6,
          progress: clamp((t - 0.18) * 3.2),
          pulsePhase: t > 0.24 ? gt * 1.15 : null,
          label: 'API CALL',
        });

        rbox(ctx, 830, 170, 1002, 655, {
          fill: PAL.CARD_DARK_2,
          outline: PAL.CYAN,
          lineWidth: 4,
          radius: 24,
          shadow: true,
          glow: t > 0.4 ? PAL.CYAN : null,
        });
        drawIcon(ctx, 'cloud', 892, 224, 42, PAL.CYAN);
        pill(ctx, 932, 202, 'CLOUD AI PROVIDER PLATFORM', { bg: PAL.CYAN, fg: PAL.INK_DARK });
        drawText(ctx, 'Organization & infrastructure layer that hosts access to models', 870, 266, {
          font: F.CAP,
          fill: PAL.INK_SLATE,
        });

        const modules = [
          { title: 'ACCOUNT & API KEYS', sub: 'Team workspace & credentials', val: 'ACTIVE', col: PAL.TEAL, icon: 'lock', x: 870, y: 325, delay: 0.28 },
          { title: 'BILLING PLAN', sub: 'Pro Tier + Prepaid Credit', val: '$48.00', col: PAL.GREEN, icon: 'shield', x: 1358, y: 325, delay: 0.42 },
          { title: 'RATE LIMITS', sub: 'Requests & tokens per min', val: '60 RPM', col: PAL.AMBER, icon: 'clock', x: 870, y: 565, delay: 0.56 },
          { title: 'MODEL HOSTING', sub: 'Serves multiple AI engines', val: '3+ MODELS', col: PAL.VIOLET, icon: 'chip', x: 1358, y: 565, delay: 0.70 },
        ];
        modules.forEach((m) => {
          const p = easeOutBack(clamp((t - m.delay) * 3.4));
          const active = t >= m.delay;
          const dy = (1 - clamp(p)) * 28;
          rbox(ctx, m.x, m.y + dy, 444, 208, {
            fill: active ? PAL.CARD_DARK : PAL.CARD_DEEP,
            outline: active ? m.col : PAL.BORDER_DARK,
            lineWidth: active ? 3.5 : 2,
            radius: 16,
            alpha: active ? 1 : 0.45,
          });
          drawIcon(ctx, m.icon, m.x + 36, m.y + dy + 42, 28, m.col);
          drawText(ctx, m.title, m.x + 68, m.y + dy + 28, { font: F.CAP_B, fill: m.col });
          drawText(ctx, m.sub, m.x + 24, m.y + dy + 86, { font: F.CAP, fill: PAL.INK_LIGHT });
          pill(ctx, m.x + 24, m.y + dy + 140, m.val, { bg: PAL.CARD_DEEP, fg: m.col, outline: m.col, font: F.MONO_SM, padX: 14, padY: 6 });
        });
      },
    },

    // Scene 2: One Provider Account powers multiple concurrent studio projects
    {
      cameras: [
        { t: 0.0, cx: 910, cy: 525, zoom: 1.05 },
        { t: 0.55, cx: 960, cy: 530, zoom: 1.0 },
        { t: 1.0, cx: 995, cy: 525, zoom: 1.03 },
      ],
      render(ctx, t, gt) {
        drawStudioGridBg(ctx, PAL.TEAL);
        sceneBadge(ctx, 'CONCURRENCY BUDGET', 'One Provider Account Powers Multiple Projects', PAL.TEAL, t * 3.0);

        rbox(ctx, 88, 210, 620, 585, { fill: PAL.CARD_DARK, outline: PAL.TEAL, lineWidth: 4, radius: 24, shadow: true, glow: PAL.TEAL });
        drawIcon(ctx, 'cloud', 148, 268, 42, PAL.TEAL);
        pill(ctx, 188, 246, 'SINGLE PROVIDER ACCOUNT', { bg: PAL.TEAL, fg: PAL.INK_DARK });
        drawText(ctx, 'Studio Cloud Account #1', 124, 322, { font: F.H3, fill: PAL.INK_LIGHT });
        drawText(ctx, 'Shared Rate Limit & Concurrency Pool', 124, 372, { font: F.CAP, fill: PAL.INK_SLATE });

        const activeSlots = t < 0.22 ? 1 : t < 0.45 ? 2 : 3;
        rbox(ctx, 124, 430, 548, 210, { fill: PAL.CARD_DEEP, outline: PAL.BORDER_DARK, lineWidth: 2, radius: 16 });
        drawText(ctx, `CONCURRENCY SLOTS: ${activeSlots} / 4 ACTIVE`, 148, 456, { font: F.MONO_B, fill: PAL.TEAL });
        for (let i = 0; i < 4; i++) {
          const sx = 148 + i * 128;
          const used = i < activeSlots;
          rbox(ctx, sx, 510, 110, 102, {
            fill: used ? PAL.TEAL_BG : PAL.CARD_DARK,
            outline: used ? PAL.TEAL : PAL.BORDER_DARK,
            lineWidth: 3,
            radius: 12,
          });
          drawStatusDot(ctx, sx + 55, 546, used ? PAL.GREEN : PAL.BORDER_DARK, used ? gt * 1.2 + i * 0.3 : null, 9);
          drawText(ctx, used ? `SLOT ${i + 1}` : 'FREE', sx + 55, 580, {
            font: F.TINY_B,
            fill: used ? PAL.TEAL_SOFT : PAL.INK_MUTED,
            align: 'center',
          });
        }

        drawText(ctx, '1 Key  •  1 Billing Plan  •  3 Active Builds', 124, 678, { font: F.BODY_B, fill: PAL.AMBER_SOFT });
        drawProgressBar(ctx, 124, 728, 548, 28, activeSlots / 4, { fill: PAL.TEAL });

        const projects = [
          { name: 'Project A: Landing Page UI', stage: 'Generating Hero + Pricing', prog: clamp(0.35 + t * 0.55), col: PAL.BLUE, y: 185, delay: 0.08 },
          { name: 'Project B: Checkout API', stage: 'Writing Webhook Tests', prog: clamp(0.18 + t * 0.65), col: PAL.VIOLET, y: 405, delay: 0.25 },
          { name: 'Project C: Analytics Engine', stage: 'Refactoring SQL Queries', prog: clamp(0.08 + t * 0.72), col: PAL.GREEN, y: 625, delay: 0.45 },
        ];
        projects.forEach((p, idx) => {
          const active = t >= p.delay;
          const slide = easeOutCubic(clamp((t - p.delay) * 3.0));
          const px = lerp(1160, 1070, slide);
          const cy = p.y + 88;
          flowArrow(ctx, 718, 495, px - 12, cy, {
            color: active ? p.col : PAL.BORDER_DARK,
            width: 5,
            progress: clamp((t - p.delay) * 3.2),
            pulsePhase: active ? gt * 1.15 + idx * 0.33 : null,
            curveY: idx === 0 ? -45 : idx === 2 ? 45 : 0,
          });
          rbox(ctx, px, p.y, 760, 178, {
            fill: PAL.CARD_DARK,
            outline: active ? p.col : PAL.BORDER_DARK,
            lineWidth: active ? 3.5 : 2,
            radius: 18,
            shadow: true,
            alpha: active ? 1 : 0.4,
          });
          drawStatusDot(ctx, px + 34, p.y + 40, active ? PAL.GREEN : PAL.BORDER_DARK, active ? gt * 1.3 + idx : null, 8);
          drawText(ctx, p.name, px + 58, p.y + 24, { font: F.H3, fill: PAL.INK_LIGHT });
          pill(ctx, px + 604, p.y + 22, active ? 'RUNNING' : 'QUEUED', {
            bg: active ? PAL.GREEN_BG : PAL.CARD_DEEP,
            fg: active ? PAL.GREEN : PAL.INK_SLATE,
            outline: active ? PAL.GREEN : PAL.BORDER_DARK,
            font: F.MONO_SM,
            padX: 12,
            padY: 5,
          });
          drawText(ctx, p.stage, px + 30, p.y + 78, { font: F.CAP, fill: PAL.INK_SLATE });
          drawProgressBar(ctx, px + 30, p.y + 122, 695, 26, active ? p.prog : 0.05, { fill: p.col });
        });
      },
    },

    // Scene 3: Inside the Provider live 3 distinct Specialized Model Engines
    {
      cameras: [
        { t: 0.0, cx: 960, cy: 530, zoom: 1.0 },
        { t: 0.35, cx: 900, cy: 535, zoom: 1.05 },
        { t: 0.72, cx: 1020, cy: 535, zoom: 1.05 },
        { t: 1.0, cx: 960, cy: 530, zoom: 1.0 },
      ],
      render(ctx, t, gt) {
        drawStudioGridBg(ctx, PAL.VIOLET);
        sceneBadge(ctx, 'MODEL ENGINES', 'Inside Each Provider Live Specialized AI Models', PAL.VIOLET, t * 3.0);

        rbox(ctx, 88, 168, 1744, 668, { fill: PAL.CARD_DARK_2, outline: PAL.BORDER_DARK, lineWidth: 3.5, radius: 26, shadow: true });
        drawIcon(ctx, 'cloud', 142, 214, 34, PAL.TEAL);
        pill(ctx, 176, 194, 'INSIDE ONE PROVIDER PLATFORM  (e.g. AetherMind Cloud)', { bg: PAL.TEAL, fg: PAL.INK_DARK });

        const models = [
          { badge: 'FAST / MINI MODEL', role: 'Quick Drafts & Summaries', price: '$0.25 / 1M tokens', speed: 0.95, depth: 0.66, col: PAL.GREEN, x: 132, delay: 0.08 },
          { badge: 'PRO CODER MODEL', role: 'Features, UI & APIs', price: '$3.00 / 1M tokens', speed: 0.68, depth: 0.91, col: PAL.BLUE, x: 696, delay: 0.24 },
          { badge: 'DEEP REASONING MODEL', role: 'Architecture & Hard Bugs', price: '$15.00 / 1M tokens', speed: 0.36, depth: 0.98, col: PAL.VIOLET, x: 1260, delay: 0.40 },
        ];

        models.forEach((m, idx) => {
          const pop = easeOutBack(clamp((t - m.delay) * 2.8));
          const y0 = lerp(340, 266, clamp(pop));
          const highlight = Math.abs(t - (0.25 + idx * 0.28)) < 0.22;
          rbox(ctx, m.x, y0, 526, 530, {
            fill: PAL.CARD_DARK,
            outline: m.col,
            lineWidth: highlight ? 5 : 3.5,
            radius: 20,
            shadow: true,
            glow: highlight ? m.col : null,
          });
          drawIcon(ctx, 'chip', m.x + 462, y0 + 52, 42, m.col);
          pill(ctx, m.x + 30, y0 + 30, m.badge, { bg: m.col });
          drawText(ctx, m.role, m.x + 30, y0 + 104, { font: F.H3, fill: PAL.INK_LIGHT, maxWidth: 464 });
          drawText(ctx, m.price, m.x + 30, y0 + 162, { font: F.MONO_LG, fill: PAL.AMBER });

          const barT = easeOutCubic(clamp((t - m.delay - 0.1) * 2.4));
          drawText(ctx, 'SPEED', m.x + 30, y0 + 252, { font: F.CAP_B, fill: PAL.INK_SLATE });
          drawText(ctx, `${Math.round(m.speed * 100)}%`, m.x + 494, y0 + 252, { font: F.MONO_B, fill: PAL.GREEN, align: 'right' });
          drawProgressBar(ctx, m.x + 30, y0 + 290, 464, 28, m.speed * barT, { fill: PAL.GREEN });

          drawText(ctx, 'REASONING DEPTH', m.x + 30, y0 + 356, { font: F.CAP_B, fill: PAL.INK_SLATE });
          drawText(ctx, `${Math.round(m.depth * 100)}%`, m.x + 494, y0 + 356, { font: F.MONO_B, fill: m.col, align: 'right' });
          drawProgressBar(ctx, m.x + 30, y0 + 394, 464, 28, m.depth * barT, { fill: m.col });

          rbox(ctx, m.x + 30, y0 + 448, 464, 54, { fill: PAL.CARD_DEEP, outline: PAL.BORDER_SUBTLE, lineWidth: 2, radius: 10 });
          drawText(ctx, 'Same Provider Key • Different Engine', m.x + 262, y0 + 475, {
            font: F.MONO_SM,
            fill: PAL.INK_SLATE,
            align: 'center',
            baseline: 'middle',
          });
        });
      },
    },

    // Scene 4: Switching models does NOT change your Provider Account!
    {
      cameras: [
        { t: 0.0, cx: 960, cy: 530, zoom: 1.0 },
        { t: 0.5, cx: 925, cy: 535, zoom: 1.04 },
        { t: 1.0, cx: 990, cy: 530, zoom: 1.02 },
      ],
      render(ctx, t, gt) {
        drawStudioGridBg(ctx, PAL.BLUE);
        sceneBadge(ctx, 'SWAP MODELS FREELY', 'Switch Models Without Changing Your Provider', PAL.BLUE, t * 3.0);

        rbox(ctx, 88, 165, 1744, 108, { fill: PAL.TEAL_BG, outline: PAL.TEAL, lineWidth: 3.5, radius: 18, shadow: true });
        drawIcon(ctx, 'lock', 138, 219, 34, PAL.TEAL);
        drawText(ctx, 'PROVIDER ACCOUNT: AetherMind Pro (#1)', 182, 198, { font: F.H3, fill: PAL.INK_LIGHT });
        pill(ctx, 1400, 198, 'ACCOUNT UNCHANGED ✓', { bg: PAL.GREEN, fg: PAL.INK_DARK, font: F.CAP_B });

        const selected = t < 0.34 ? 0 : t < 0.68 ? 1 : 2;
        const opts = [
          { name: 'Aether-Mini Fast', cost: 0.16, intel: 0.64, costLbl: '$0.25 / 1M', intelLbl: 'Standard', col: PAL.GREEN },
          { name: 'Aether-Coder Pro', cost: 0.48, intel: 0.88, costLbl: '$3.00 / 1M', intelLbl: 'High Coding', col: PAL.BLUE },
          { name: 'Aether-Reason Frontier', cost: 0.94, intel: 0.99, costLbl: '$15.00 / 1M', intelLbl: 'Deep Frontier', col: PAL.VIOLET },
        ];
        const curOpt = opts[selected];

        rbox(ctx, 88, 310, 790, 515, { fill: PAL.CARD_DARK, outline: PAL.BORDER_DARK, lineWidth: 3, radius: 22, shadow: true });
        pill(ctx, 124, 344, 'STUDIO MODEL SELECTOR', { bg: PAL.BLUE });
        drawText(ctx, 'Select engine for this task:', 124, 412, { font: F.CAP, fill: PAL.INK_SLATE });

        opts.forEach((o, i) => {
          const ry = 460 + i * 112;
          const isSel = i === selected;
          rbox(ctx, 124, ry, 718, 92, {
            fill: isSel ? PAL.CARD_DEEP : '#172235',
            outline: isSel ? o.col : PAL.BORDER_DARK,
            lineWidth: isSel ? 4 : 2,
            radius: 14,
            glow: isSel ? o.col : null,
          });
          drawStatusDot(ctx, 162, ry + 46, isSel ? o.col : PAL.BORDER_DARK, isSel ? gt * 1.4 : null, 10);
          drawText(ctx, o.name, 194, ry + 26, { font: F.BODY_B, fill: isSel ? PAL.INK_LIGHT : PAL.INK_SLATE });
          drawText(ctx, o.costLbl, 810, ry + 32, { font: F.MONO_B, fill: isSel ? PAL.AMBER : PAL.INK_MUTED, align: 'right' });
        });

        let curY = 506;
        let clicking = false;
        let clickT = 0;
        if (t < 0.34) {
          curY = lerp(490, 618, easeInOutCubic(clamp((t - 0.14) / 0.18)));
          clicking = t >= 0.30 && t <= 0.38;
          clickT = (t - 0.30) / 0.08;
        } else if (t < 0.68) {
          curY = lerp(618, 730, easeInOutCubic(clamp((t - 0.48) / 0.18)));
          clicking = t >= 0.64 && t <= 0.72;
          clickT = (t - 0.64) / 0.08;
        } else {
          curY = 730;
        }
        drawCursor(ctx, 640, curY, { clicking, clickT });

        flowArrow(ctx, 888, 565, 995, 565, { color: curOpt.col, width: 6, progress: 1.0, pulsePhase: gt * 1.2 });

        rbox(ctx, 1008, 310, 824, 515, { fill: PAL.CARD_DARK_2, outline: curOpt.col, lineWidth: 4, radius: 22, shadow: true });
        pill(ctx, 1044, 344, 'LIVE ENGINE IMPACT', { bg: curOpt.col });
        drawText(ctx, curOpt.name, 1044, 412, { font: F.H2, fill: PAL.INK_LIGHT });

        const smoothIntel = t < 0.34 ? 0.64 : t < 0.68 ? lerp(0.64, 0.88, easeOutCubic((t - 0.34) * 5)) : lerp(0.88, 0.99, easeOutCubic((t - 0.68) * 5));
        const smoothCost = t < 0.34 ? 0.16 : t < 0.68 ? lerp(0.16, 0.48, easeOutCubic((t - 0.34) * 5)) : lerp(0.48, 0.94, easeOutCubic((t - 0.68) * 5));

        drawText(ctx, 'INTELLIGENCE & REASONING', 1044, 496, { font: F.CAP_B, fill: PAL.INK_SLATE });
        drawText(ctx, curOpt.intelLbl, 1796, 496, { font: F.MONO_B, fill: curOpt.col, align: 'right' });
        drawProgressBar(ctx, 1044, 538, 752, 34, smoothIntel, { fill: curOpt.col });

        drawText(ctx, 'TOKEN COST PER 1M TOKENS', 1044, 616, { font: F.CAP_B, fill: PAL.INK_SLATE });
        drawText(ctx, curOpt.costLbl, 1796, 616, { font: F.MONO_B, fill: PAL.AMBER, align: 'right' });
        drawProgressBar(ctx, 1044, 658, 752, 34, smoothCost, { fill: PAL.AMBER });

        rbox(ctx, 1044, 728, 752, 66, { fill: PAL.CARD_DEEP, outline: PAL.TEAL, lineWidth: 2, radius: 12 });
        drawText(ctx, 'Same Provider Account — Instant Model Swap!', 1420, 761, {
          font: F.BODY_B,
          fill: PAL.TEAL_SOFT,
          align: 'center',
          baseline: 'middle',
          maxWidth: 700,
        });
      },
    },

    // Scene 5: End-to-End Request Flow from Player -> Provider Gateway -> Right Model per Stage
    {
      cameras: [
        { t: 0.0, cx: 920, cy: 530, zoom: 1.04 },
        { t: 0.5, cx: 960, cy: 530, zoom: 1.0 },
        { t: 1.0, cx: 1000, cy: 530, zoom: 1.04 },
      ],
      render(ctx, t, gt) {
        drawStudioGridBg(ctx, PAL.AMBER);
        sceneBadge(ctx, 'STAGE MATCHING', 'Fast Models for Drafts • Frontier Models for Architecture', PAL.AMBER, t * 3.0);

        rbox(ctx, 84, 215, 455, 250, { fill: PAL.CARD_DARK, outline: PAL.GREEN, lineWidth: 3.5, radius: 20, shadow: true });
        pill(ctx, 114, 245, 'STAGE: QUICK DRAFT', { bg: PAL.GREEN, fg: PAL.INK_DARK });
        drawText(ctx, 'Summarize user feedback\n& format release notes', 114, 310, { font: F.BODY_B, fill: PAL.INK_LIGHT });
        drawText(ctx, 'Low risk • Needs speed', 114, 408, { font: F.MONO_SM, fill: PAL.GREEN_SOFT });

        rbox(ctx, 84, 535, 455, 250, { fill: PAL.CARD_DARK, outline: PAL.VIOLET, lineWidth: 3.5, radius: 20, shadow: true });
        pill(ctx, 114, 565, 'STAGE: ARCHITECTURE', { bg: PAL.VIOLET });
        drawText(ctx, 'Design multi-tenant auth\n& billing state machine', 114, 630, { font: F.BODY_B, fill: PAL.INK_LIGHT });
        drawText(ctx, 'High risk • Needs precision', 114, 728, { font: F.MONO_SM, fill: PAL.VIOLET_SOFT });

        flowArrow(ctx, 548, 340, 748, 460, { color: PAL.GREEN, width: 5, progress: clamp(t * 2.8), pulsePhase: gt * 1.4, curveY: -20 });
        flowArrow(ctx, 548, 660, 748, 540, { color: PAL.VIOLET, width: 5, progress: clamp((t - 0.12) * 2.8), pulsePhase: gt * 1.05 + 0.4, curveY: 20 });

        rbox(ctx, 756, 305, 396, 390, { fill: PAL.CARD_DARK_2, outline: PAL.CYAN, lineWidth: 4.5, radius: 24, shadow: true, glow: PAL.CYAN });
        drawIcon(ctx, 'cloud', 954, 385, 52, PAL.CYAN);
        drawText(ctx, 'PROVIDER\nGATEWAY', 954, 434, { font: F.H2, fill: PAL.INK_LIGHT, align: 'center', lineHeight: 52 });
        rbox(ctx, 792, 564, 324, 96, { fill: PAL.CARD_DEEP, outline: PAL.BORDER_DARK, lineWidth: 2, radius: 12 });
        drawText(ctx, 'Auth ✓   Quota ✓\nDispatching to\nchosen model...', 954, 578, {
          font: F.MONO_SM,
          fill: PAL.CYAN,
          align: 'center',
          lineHeight: 26,
        });

        flowArrow(ctx, 1162, 460, 1348, 340, { color: PAL.GREEN, width: 5.5, progress: clamp((t - 0.28) * 2.8), pulsePhase: gt * 1.5, curveY: -20 });
        flowArrow(ctx, 1162, 540, 1348, 660, { color: PAL.VIOLET, width: 5.5, progress: clamp((t - 0.36) * 2.8), pulsePhase: gt * 1.1 + 0.3, curveY: 20 });

        rbox(ctx, 1358, 215, 476, 250, { fill: PAL.GREEN_BG, outline: PAL.GREEN, lineWidth: 4, radius: 20, shadow: true });
        pill(ctx, 1390, 245, 'FAST MINI ENGINE', { bg: PAL.GREEN, fg: PAL.INK_DARK });
        drawText(ctx, '0.4s Latency • $0.002', 1390, 314, { font: F.MONO_B, fill: PAL.GREEN_SOFT });
        drawText(ctx, 'Saves 90% token budget', 1390, 368, { font: F.BODY_B, fill: PAL.INK_LIGHT });
        drawProgressBar(ctx, 1390, 418, 410, 20, clamp((t - 0.35) * 2.4), { fill: PAL.GREEN });

        rbox(ctx, 1358, 535, 476, 250, { fill: PAL.VIOLET_BG, outline: PAL.VIOLET, lineWidth: 4, radius: 20, shadow: true });
        pill(ctx, 1390, 565, 'FRONTIER REASONING', { bg: PAL.VIOLET });
        drawText(ctx, '2.8s Deep Pass • Zero Bugs', 1390, 634, { font: F.MONO_B, fill: PAL.VIOLET_SOFT });
        drawText(ctx, 'Eliminates costly rework', 1390, 688, { font: F.BODY_B, fill: PAL.INK_LIGHT });
        drawProgressBar(ctx, 1390, 738, 410, 20, clamp((t - 0.45) * 2.1), { fill: PAL.VIOLET });
      },
    },

    // Scene 6: Clear Side-by-Side Comparison (Provider vs. Model)
    {
      cameras: [
        { t: 0.0, cx: 960, cy: 530, zoom: 1.04 },
        { t: 1.0, cx: 960, cy: 530, zoom: 1.0 },
      ],
      render(ctx, t, gt) {
        drawStudioGridBg(ctx, PAL.GREEN);
        sceneBadge(ctx, 'SIDE-BY-SIDE SUMMARY', 'Provider Layer vs. Model Layer at a Glance', PAL.GREEN, t * 3.0);

        const rowsProvider = [
          'Owns your Account, API Keys & Billing Plan',
          'Enforces 5-Hour / Weekly Quotas & Rate Limits',
          'Defines Concurrency Slots across Projects',
          'Hosts Multiple Swappable AI Models Inside',
        ];
        const rowsModel = [
          'Determines Speed, Latency & Coding Quality',
          'Sets Token Price per 1M Input / Output Tokens',
          'Tuned for Drafts, Coding, or Deep Reasoning',
          'Swappable Per Stage Without Changing Provider',
        ];

        rbox(ctx, 88, 175, 836, 540, { fill: PAL.CARD_DARK, outline: PAL.TEAL, lineWidth: 4, radius: 22, shadow: true });
        drawIcon(ctx, 'cloud', 142, 232, 38, PAL.TEAL);
        pill(ctx, 180, 210, 'PROVIDER  =  CLOUD PLATFORM', { bg: PAL.TEAL, fg: PAL.INK_DARK });
        rowsProvider.forEach((txt, i) => {
          const vis = clamp((t - i * 0.14) * 3.5);
          if (vis <= 0.02) return;
          const ry = 296 + i * 98;
          ctx.save();
          ctx.globalAlpha = vis;
          rbox(ctx, 122, ry, 768, 76, { fill: PAL.CARD_DEEP, outline: PAL.BORDER_SUBTLE, lineWidth: 2, radius: 12 });
          drawIcon(ctx, 'check', 156, ry + 38, 24, PAL.TEAL);
          drawText(ctx, txt, 188, ry + 38, { font: F.BODY_B, fill: PAL.INK_LIGHT, baseline: 'middle', maxWidth: 678 });
          ctx.restore();
        });

        rbox(ctx, 996, 175, 836, 540, { fill: PAL.CARD_DARK, outline: PAL.VIOLET, lineWidth: 4, radius: 22, shadow: true });
        drawIcon(ctx, 'chip', 1050, 232, 38, PAL.VIOLET);
        pill(ctx, 1088, 210, 'MODEL  =  SPECIALIZED ENGINE', { bg: PAL.VIOLET });
        rowsModel.forEach((txt, i) => {
          const vis = clamp((t - 0.08 - i * 0.14) * 3.5);
          if (vis <= 0.02) return;
          const ry = 296 + i * 98;
          ctx.save();
          ctx.globalAlpha = vis;
          rbox(ctx, 1030, ry, 768, 76, { fill: PAL.CARD_DEEP, outline: PAL.BORDER_SUBTLE, lineWidth: 2, radius: 12 });
          drawIcon(ctx, 'check', 1064, ry + 38, 24, PAL.VIOLET);
          drawText(ctx, txt, 1096, ry + 38, { font: F.BODY_B, fill: PAL.INK_LIGHT, baseline: 'middle', maxWidth: 678 });
          ctx.restore();
        });

        const bannerT = easeOutCubic(clamp((t - 0.55) * 3.0));
        if (bannerT > 0.02) {
          ctx.save();
          ctx.globalAlpha = bannerT;
          rbox(ctx, 88, 745, 1744, 84, { fill: PAL.GREEN_BG, outline: PAL.GREEN, lineWidth: 3.5, radius: 16, glow: PAL.GREEN });
          drawText(ctx, 'STUDIO RULE:  Manage Budget & Quotas at the Provider  •  Optimize Quality & Cost at the Model', 960, 787, {
            font: F.BODY_B,
            fill: PAL.GREEN_SOFT,
            align: 'center',
            baseline: 'middle',
            maxWidth: 1680,
          });
          ctx.restore();
        }
      },
    },
  ],
};
