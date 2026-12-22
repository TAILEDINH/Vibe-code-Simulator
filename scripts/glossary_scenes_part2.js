// Bespoke 24fps Canvas 2D Storyboards — Videos 2, 3, and 4
// Video 2: glossary_accounts_quota (Account & Pool 5h/w)
// Video 3: glossary_orchestration (Agent Orchestration)
// Video 4: glossary_router_node (AI Router — educational only)

window.GLOSSARY_SCENES['glossary_accounts_quota'] = {
  scenes: [
    {
      cameras: [
        { t: 0.0, cx: 930, cy: 525, zoom: 1.04 },
        { t: 0.5, cx: 960, cy: 530, zoom: 1.0 },
        { t: 1.0, cx: 990, cy: 525, zoom: 1.03 },
      ],
      render(ctx, t, gt) {
        drawStudioGridBg(ctx, PAL.GREEN);
        sceneBadge(ctx, 'DUAL QUOTA POOLS', 'Every Account Tracks Independent 5-Hour & Weekly Pools', PAL.GREEN, t * 3.0);

        rbox(ctx, 84, 185, 510, 620, { fill: PAL.CARD_DARK, outline: PAL.TEAL, lineWidth: 3.5, radius: 22, shadow: true });
        drawIcon(ctx, 'cloud', 142, 240, 38, PAL.TEAL);
        pill(ctx, 180, 218, 'AI PROVIDER ACCOUNT', { bg: PAL.TEAL, fg: PAL.INK_DARK });
        drawText(ctx, 'Account #1 • Pro Plan', 118, 294, { font: F.H3, fill: PAL.INK_LIGHT });
        drawText(ctx, 'Each active account enforces two\nseparate rolling token limits:', 118, 344, { font: F.CAP, fill: PAL.INK_SLATE, lineHeight: 30 });

        rbox(ctx, 118, 434, 442, 112, { fill: PAL.CARD_DEEP, outline: PAL.CYAN, lineWidth: 2.5, radius: 14 });
        drawIcon(ctx, 'clock', 156, 490, 28, PAL.CYAN);
        drawText(ctx, '5-Hour Session Window', 194, 464, { font: F.BODY_B, fill: PAL.CYAN });
        drawText(ctx, 'Protects against short burst spikes', 194, 502, { font: F.CAP, fill: PAL.INK_SLATE, maxWidth: 345 });

        rbox(ctx, 118, 572, 442, 112, { fill: PAL.CARD_DEEP, outline: PAL.VIOLET, lineWidth: 2.5, radius: 14 });
        drawIcon(ctx, 'shield', 156, 628, 28, PAL.VIOLET);
        drawText(ctx, 'Weekly Throughput Pool', 194, 602, { font: F.BODY_B, fill: PAL.VIOLET_SOFT });
        drawText(ctx, 'Caps sustained 7-day volume', 194, 640, { font: F.CAP, fill: PAL.INK_SLATE, maxWidth: 345 });

        rbox(ctx, 118, 714, 442, 62, { fill: PAL.GREEN_BG, outline: PAL.GREEN, lineWidth: 2, radius: 12 });
        drawText(ctx, 'Multi-Account Ready • Independent Timers', 339, 745, { font: F.MONO_SM, fill: PAL.GREEN_SOFT, align: 'center', baseline: 'middle', maxWidth: 416 });

        flowArrow(ctx, 604, 490, 740, 380, { color: PAL.CYAN, width: 5, progress: clamp(t * 2.8), pulsePhase: gt * 1.3, curveY: -35 });
        flowArrow(ctx, 604, 628, 1295, 510, { color: PAL.VIOLET, width: 5, progress: clamp((t - 0.14) * 2.8), pulsePhase: gt * 0.95 + 0.3, curveY: 65 });

        const fill5h = easeOutCubic(clamp(t * 2.0)) * 0.76;
        const fillWk = easeOutCubic(clamp((t - 0.16) * 2.0)) * 0.62;
        const tanks = [
          { x: 754, title: '5-HOUR POOL', badge: 'SHORT BURST WINDOW', pct: Math.round(fill5h * 100), ratio: fill5h, col: PAL.CYAN, reset: 'Resets in 03h 42m', used: '1.24M / 5.2M tok used' },
          { x: 1310, title: 'WEEKLY POOL', badge: '7-DAY SUSTAINED CAP', pct: Math.round(fillWk * 100), ratio: fillWk, col: PAL.VIOLET, reset: 'Resets in 4d 11h', used: '15.2M / 40M tok used' },
        ];

        tanks.forEach((tk, idx) => {
          rbox(ctx, tk.x, 185, 520, 620, { fill: PAL.CARD_DARK_2, outline: tk.col, lineWidth: 4, radius: 22, shadow: true });
          pill(ctx, tk.x + 30, 218, tk.badge, { bg: tk.col, fg: idx === 0 ? PAL.INK_DARK : '#FFFFFF' });
          drawText(ctx, tk.title, tk.x + 30, 280, { font: F.H2, fill: PAL.INK_LIGHT });
          drawText(ctx, `${tk.pct}%`, tk.x + 488, 282, { font: F.MONO_LG, fill: tk.col, align: 'right' });

          const tx = tk.x + 36, ty = 352, tw = 448, th = 305;
          rbox(ctx, tx, ty, tw, th, { fill: PAL.CARD_DEEP, outline: PAL.BORDER_DARK, lineWidth: 3, radius: 16 });
          const fh = Math.max(10, Math.round((th - 12) * tk.ratio));
          const fy = ty + th - 6 - fh;
          rbox(ctx, tx + 6, fy, tw - 12, fh, { fill: rgba(tk.col, 0.32), outline: tk.col, lineWidth: 2.5, radius: 11 });

          ctx.save();
          ctx.strokeStyle = tk.col;
          ctx.lineWidth = 4;
          ctx.beginPath();
          for (let wx = tx + 16; wx <= tx + tw - 16; wx += 14) {
            const wy = fy + Math.sin(wx * 0.03 + gt * 5 + idx * 2) * 3.5;
            if (wx === tx + 16) ctx.moveTo(wx, wy); else ctx.lineTo(wx, wy);
          }
          ctx.stroke();
          ctx.restore();

          for (let g = 1; g <= 3; g++) {
            const gy = ty + (th * g) / 4;
            ctx.strokeStyle = 'rgba(148,163,184,0.22)';
            ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.moveTo(tx + 12, gy); ctx.lineTo(tx + tw - 12, gy); ctx.stroke();
          }

          drawText(ctx, tk.used, tk.x + 36, 686, { font: F.MONO_B, fill: PAL.INK_LIGHT });
          drawText(ctx, tk.reset, tk.x + 36, 734, { font: F.CAP_B, fill: tk.col });
        });
      },
    },
    {
      cameras: [
        { t: 0.0, cx: 930, cy: 525, zoom: 1.04 },
        { t: 0.55, cx: 960, cy: 530, zoom: 1.0 },
        { t: 1.0, cx: 990, cy: 525, zoom: 1.03 },
      ],
      render(ctx, t, gt) {
        drawStudioGridBg(ctx, PAL.AMBER);
        sceneBadge(ctx, 'SAFE THROTTLE & RESET', 'When a Pool Empties, Calls Pause Cleanly Until Reset', PAL.AMBER, t * 3.0);

        const isDraining = t < 0.38, isPaused = t >= 0.38 && t < 0.72, isReset = t >= 0.72;
        const level = isDraining ? lerp(0.42, 0.0, easeInOutCubic(t / 0.38)) : isPaused ? 0.0 : lerp(0.0, 1.0, easeOutCubic((t - 0.72) / 0.22));
        const stateCol = isReset ? PAL.GREEN : isPaused ? PAL.RED : PAL.AMBER;
        const stateLbl = isReset ? 'REPLENISHED 100%' : isPaused ? '0% — PAUSED SAFELY' : 'DRAINING FAST...';

        rbox(ctx, 84, 185, 560, 620, { fill: PAL.CARD_DARK, outline: stateCol, lineWidth: 4, radius: 22, shadow: true, glow: stateCol });
        pill(ctx, 118, 218, '5-HOUR QUOTA RESERVOIR', { bg: stateCol, fg: PAL.INK_DARK });
        drawText(ctx, `${Math.round(level * 100)}%`, 610, 218, { font: F.MONO_LG, fill: stateCol, align: 'right' });

        rbox(ctx, 118, 292, 492, 330, { fill: PAL.CARD_DEEP, outline: PAL.BORDER_DARK, lineWidth: 3, radius: 16 });
        if (level > 0.02) {
          const fh = Math.max(12, Math.round(316 * level));
          rbox(ctx, 125, 292 + 323 - fh, 478, fh, { fill: rgba(stateCol, 0.34), outline: stateCol, lineWidth: 2.5, radius: 11 });
        } else {
          drawText(ctx, 'RESERVOIR EMPTY', 364, 456, { font: F.H3, fill: PAL.RED_SOFT, align: 'center', baseline: 'middle' });
        }

        rbox(ctx, 118, 650, 492, 68, { fill: PAL.CARD_DEEP, outline: stateCol, lineWidth: 2.5, radius: 12 });
        drawText(ctx, stateLbl, 364, 684, { font: F.MONO_B, fill: stateCol, align: 'center', baseline: 'middle' });
        drawText(ctx, 'Weekly Pool remains untouched: 68%', 118, 744, { font: F.CAP, fill: PAL.INK_SLATE });

        flowArrow(ctx, 654, 460, 814, 460, { color: isPaused ? PAL.RED : stateCol, width: 6, progress: 1.0, pulsePhase: isPaused ? null : gt * 1.4, dashed: isPaused, label: isPaused ? 'PAUSED' : 'TOKENS' });

        rbox(ctx, 826, 185, 1006, 285, { fill: PAL.CARD_DARK_2, outline: isPaused ? PAL.AMBER : PAL.GREEN, lineWidth: 3.5, radius: 22, shadow: true });
        drawStatusDot(ctx, 872, 238, isPaused ? PAL.AMBER : PAL.GREEN, gt * 1.4, 10);
        drawText(ctx, 'Engineering Agent — Build Stage', 902, 222, { font: F.H3, fill: PAL.INK_LIGHT });
        pill(ctx, 1590, 218, isReset ? 'RESUMED ✓' : isPaused ? 'PAUSED CLEANLY' : 'RUNNING', { bg: isReset ? PAL.GREEN : isPaused ? PAL.AMBER : PAL.BLUE, fg: isPaused || isReset ? PAL.INK_DARK : '#FFFFFF' });
        drawText(ctx, isReset ? 'Capacity restored — continuing smoothly from Checkpoint #3!' : isPaused ? 'Zero corrupted files or crashed loops — holding state until timer reset.' : 'Streaming completion tokens from 5-hour session pool...', 864, 292, { font: F.BODY, fill: PAL.INK_SLATE, maxWidth: 928 });
        const jobProg = isDraining ? lerp(0.35, 0.58, t / 0.38) : isPaused ? 0.58 : lerp(0.58, 0.88, (t - 0.72) / 0.28);
        drawProgressBar(ctx, 864, 366, 928, 34, jobProg, { fill: isPaused ? PAL.AMBER : PAL.GREEN });
        drawText(ctx, `Checkpoint Saved: ${Math.round(jobProg * 100)}%`, 864, 418, { font: F.MONO_SM, fill: PAL.INK_SLATE });

        rbox(ctx, 826, 505, 1006, 300, { fill: PAL.CARD_DARK, outline: isReset ? PAL.GREEN : PAL.CYAN, lineWidth: 3.5, radius: 22, shadow: true });
        drawIcon(ctx, 'clock', 878, 560, 36, isReset ? PAL.GREEN : PAL.CYAN);
        drawText(ctx, 'ROLLING RESET TIMER', 918, 544, { font: F.H3, fill: PAL.INK_LIGHT });
        const clockRatio = clamp((t - 0.32) / 0.40);
        const minsLeft = isReset ? 0 : Math.max(0, Math.round((1 - clockRatio) * 45));
        pill(ctx, 1545, 536, isReset ? 'RESET TRIGGERED!' : `00:${String(minsLeft).padStart(2, '0')} LEFT`, { bg: isReset ? PAL.GREEN : PAL.CARD_DEEP, fg: isReset ? PAL.INK_DARK : PAL.CYAN, outline: isReset ? PAL.GREEN : PAL.CYAN, font: F.MONO_B });
        const lx = 868, lw = 920, ly = 668;
        drawProgressBar(ctx, lx, ly, lw, 24, isReset ? 1.0 : lerp(0.28, 0.98, clockRatio), { fill: isReset ? PAL.GREEN : PAL.CYAN });
        drawText(ctx, '0h Start', lx, ly + 42, { font: F.MONO_SM, fill: PAL.INK_SLATE });
        drawText(ctx, 'Pool Hits 0%', lx + lw * 0.45, ly + 42, { font: F.MONO_SM, fill: PAL.AMBER, align: 'center' });
        drawText(ctx, '5h Reset -> 100% Full', lx + lw, ly + 42, { font: F.MONO_SM, fill: PAL.GREEN_SOFT, align: 'right' });
      },
    },
    {
      cameras: [
        { t: 0.0, cx: 925, cy: 525, zoom: 1.04 },
        { t: 0.5, cx: 960, cy: 530, zoom: 1.0 },
        { t: 1.0, cx: 995, cy: 525, zoom: 1.04 },
      ],
      render(ctx, t, gt) {
        drawStudioGridBg(ctx, PAL.BLUE);
        sceneBadge(ctx, 'PAYG API BILLING', 'Pay-As-You-Go APIs Check Two Sequential Billing Gates', PAL.BLUE, t * 3.0);
        const g1Ok = t > 0.26, g2Ok = t > 0.56, execOk = t > 0.78;

        rbox(ctx, 84, 240, 310, 490, { fill: PAL.CARD_DARK, outline: PAL.BLUE, lineWidth: 3.5, radius: 22, shadow: true });
        pill(ctx, 114, 274, 'PAYG API CALL', { bg: PAL.BLUE });
        drawText(ctx, 'Studio Prompt\nRequest', 114, 344, { font: F.H3, fill: PAL.INK_LIGHT, lineHeight: 40 });
        rbox(ctx, 114, 466, 250, 140, { fill: PAL.CARD_DEEP, outline: PAL.BORDER_SUBTLE, lineWidth: 2, radius: 14 });
        drawText(ctx, 'Est. Cost:\n$0.14 USD\n~45k Tokens', 136, 488, { font: F.MONO_SM, fill: PAL.AMBER_SOFT, lineHeight: 34 });
        drawText(ctx, 'No subscription cap\nMetered per token', 114, 636, { font: F.CAP, fill: PAL.INK_SLATE, lineHeight: 28 });

        flowArrow(ctx, 404, 485, 502, 485, { color: PAL.CYAN, width: 5.5, progress: clamp(t * 3.2), pulsePhase: gt * 1.3 });

        rbox(ctx, 512, 200, 420, 570, { fill: PAL.CARD_DARK_2, outline: g1Ok ? PAL.GREEN : PAL.BORDER_DARK, lineWidth: g1Ok ? 4 : 3, radius: 22, shadow: true, glow: g1Ok ? PAL.GREEN : null });
        pill(ctx, 544, 234, 'BILLING GATE 1', { bg: PAL.GREEN, fg: PAL.INK_DARK });
        drawText(ctx, 'Prepaid Credit\nBalance', 544, 298, { font: F.H3, fill: PAL.INK_LIGHT, lineHeight: 38 });
        drawText(ctx, '$48.50', 544, 404, { font: F.H1, fill: PAL.GREEN });
        drawText(ctx, 'Available USD wallet funds', 544, 482, { font: F.CAP, fill: PAL.INK_SLATE });
        drawProgressBar(ctx, 544, 532, 356, 28, 0.72, { fill: PAL.GREEN });
        drawCheckRow(ctx, 544, 620, 356, 72, 'Balance > $0.14', g1Ok ? 'pass' : 'running', g1Ok ? 'PASS' : 'CHECK', gt * 1.5);

        flowArrow(ctx, 942, 485, 1038, 485, { color: g1Ok ? PAL.GREEN : PAL.BORDER_DARK, width: 5.5, progress: clamp((t - 0.24) * 3.2), pulsePhase: g1Ok ? gt * 1.3 : null });

        rbox(ctx, 1048, 200, 420, 570, { fill: PAL.CARD_DARK_2, outline: g2Ok ? PAL.AMBER : PAL.BORDER_DARK, lineWidth: g2Ok ? 4 : 3, radius: 22, shadow: true, glow: g2Ok ? PAL.AMBER : null });
        pill(ctx, 1080, 234, 'BILLING GATE 2', { bg: PAL.AMBER, fg: PAL.INK_DARK });
        drawText(ctx, 'Monthly Spending\nCap Guardrail', 1080, 298, { font: F.H3, fill: PAL.INK_LIGHT, lineHeight: 38 });
        drawText(ctx, '$62 / $100', 1080, 408, { font: F.MONO_LG, fill: PAL.AMBER });
        drawText(ctx, 'Hard monthly budget limit', 1080, 482, { font: F.CAP, fill: PAL.INK_SLATE });
        drawProgressBar(ctx, 1080, 532, 356, 28, 0.62, { fill: PAL.AMBER });
        drawCheckRow(ctx, 1080, 620, 356, 72, 'Under $100 Cap', g2Ok ? 'pass' : g1Ok ? 'running' : 'waiting', g2Ok ? 'PASS' : 'WAIT', gt * 1.5);

        flowArrow(ctx, 1478, 485, 1564, 485, { color: g2Ok ? PAL.GREEN : PAL.BORDER_DARK, width: 5.5, progress: clamp((t - 0.54) * 3.4), pulsePhase: g2Ok ? gt * 1.4 : null });

        rbox(ctx, 1574, 240, 260, 490, { fill: execOk ? PAL.GREEN_BG : PAL.CARD_DARK, outline: execOk ? PAL.GREEN : PAL.BORDER_DARK, lineWidth: execOk ? 4 : 3, radius: 22, shadow: true, glow: execOk ? PAL.GREEN : null });
        drawIcon(ctx, execOk ? 'check' : 'chip', 1704, 345, 58, execOk ? PAL.GREEN : PAL.INK_SLATE);
        drawText(ctx, execOk ? 'API CALL\nAPPROVED' : 'AWAITING\nBOTH GATES', 1704, 438, { font: F.H3, fill: execOk ? PAL.GREEN_SOFT : PAL.INK_SLATE, align: 'center', lineHeight: 40 });
        pill(ctx, 1618, 566, execOk ? '200 OK' : 'PENDING', { bg: execOk ? PAL.GREEN : PAL.CARD_DEEP, fg: execOk ? PAL.INK_DARK : PAL.INK_SLATE, font: F.MONO_B });
      },
    },
    {
      cameras: [
        { t: 0.0, cx: 960, cy: 530, zoom: 1.0 },
        { t: 0.52, cx: 990, cy: 535, zoom: 1.05 },
        { t: 1.0, cx: 960, cy: 530, zoom: 1.0 },
      ],
      render(ctx, t, gt) {
        const capRaised = t > 0.62;
        drawStudioGridBg(ctx, capRaised ? PAL.GREEN : PAL.RED);
        sceneBadge(ctx, capRaised ? 'CAP RAISED — UNBLOCKED' : 'HARD GUARDRAIL BLOCK', 'Exceeding Your Monthly Cap Blocks Calls Even With 100% Quota', capRaised ? PAL.GREEN : PAL.RED, t * 3.0);

        const gates = [
          { label: '5H / WEEKLY QUOTA', val: '100% FULL', sub: 'Plenty of token headroom', col: PAL.GREEN, bg: PAL.GREEN_BG, ok: true, x: 84 },
          { label: 'PREPAID CREDIT', val: '$50.00 USD', sub: 'Freshly topped up wallet', col: PAL.GREEN, bg: PAL.GREEN_BG, ok: true, x: 672 },
          { label: 'MONTHLY SPEND CAP', val: capRaised ? '$100 / $150' : '$100 / $100', sub: capRaised ? 'Cap raised — calls allowed!' : 'CAP HIT — CALLS BLOCKED!', col: capRaised ? PAL.GREEN : PAL.RED, bg: capRaised ? PAL.GREEN_BG : PAL.RED_BG, ok: capRaised, x: 1260 },
        ];
        gates.forEach((g) => {
          rbox(ctx, g.x, 175, 572, 232, { fill: g.bg, outline: g.col, lineWidth: 4, radius: 20, shadow: true, glow: !g.ok || capRaised ? g.col : null });
          pill(ctx, g.x + 28, 206, g.label, { bg: g.col, fg: PAL.INK_DARK });
          drawIcon(ctx, g.ok ? 'check' : 'x', g.x + 516, 226, 32, g.col);
          drawText(ctx, g.val, g.x + 28, 274, { font: F.H2, fill: PAL.INK_LIGHT });
          drawText(ctx, g.sub, g.x + 28, 344, { font: F.BODY_B, fill: g.ok ? PAL.GREEN_SOFT : PAL.RED_SOFT, maxWidth: 516 });
        });

        rbox(ctx, 84, 444, 1748, 376, { fill: PAL.CARD_DARK, outline: capRaised ? PAL.GREEN : PAL.RED, lineWidth: 3.5, radius: 22, shadow: true });
        rbox(ctx, 126, 514, 340, 230, { fill: PAL.CARD_DEEP, outline: PAL.BLUE, lineWidth: 3, radius: 16 });
        drawText(ctx, 'STUDIO API\nREQUEST', 296, 576, { font: F.H3, fill: PAL.INK_LIGHT, align: 'center', lineHeight: 38 });
        pill(ctx, 200, 676, 'POST /v1/chat', { bg: PAL.BLUE_BG, fg: PAL.CYAN, outline: PAL.BLUE, font: F.MONO_SM });

        flowArrow(ctx, 478, 629, 760, 629, { color: capRaised ? PAL.GREEN : PAL.RED, width: 6, progress: 1.0, pulsePhase: capRaised ? gt * 1.5 : (gt * 0.9) % 0.85, label: capRaised ? 'FLOWING' : '402 CAP HIT' });

        const gateY = capRaised ? 470 : 514;
        rbox(ctx, 776, gateY, 340, 230, { fill: capRaised ? PAL.GREEN_BG : PAL.RED_BG, outline: capRaised ? PAL.GREEN : PAL.RED, lineWidth: 4, radius: 18 });
        drawIcon(ctx, capRaised ? 'unlock' : 'lock', 946, gateY + 62, 46, capRaised ? PAL.GREEN : PAL.RED);
        drawText(ctx, capRaised ? 'CAP GATE OPEN' : 'BLOCKED BY CAP', 946, gateY + 124, { font: F.BODY_B, fill: capRaised ? PAL.GREEN_SOFT : PAL.RED_SOFT, align: 'center' });

        const btnX = 816, btnY = gateY + 162;
        rbox(ctx, btnX, btnY, 260, 50, { fill: capRaised ? PAL.GREEN : PAL.AMBER, radius: 10, glow: !capRaised && t > 0.45 ? PAL.AMBER : null });
        drawText(ctx, capRaised ? 'CAP = $150 ✓' : 'RAISE CAP -> $150', btnX + 130, btnY + 25, { font: F.MONO_SM, fill: PAL.INK_DARK, align: 'center', baseline: 'middle' });

        const curT = easeInOutCubic(clamp((t - 0.30) / 0.28));
        drawCursor(ctx, lerp(1180, btnX + 145, curT), lerp(770, btnY + 28, curT), { clicking: t >= 0.56 && t <= 0.68, clickT: (t - 0.56) / 0.12 });

        flowArrow(ctx, 1126, 629, 1410, 629, { color: capRaised ? PAL.GREEN : PAL.BORDER_DARK, width: 6, progress: capRaised ? clamp((t - 0.62) * 3.5) : 0.25, pulsePhase: capRaised ? gt * 1.5 : null, dashed: !capRaised });

        rbox(ctx, 1424, 514, 366, 230, { fill: capRaised ? PAL.GREEN_BG : PAL.CARD_DEEP, outline: capRaised ? PAL.GREEN : PAL.BORDER_DARK, lineWidth: 3.5, radius: 16 });
        drawText(ctx, capRaised ? 'BUILD RESUMED!' : 'CALLS HALTED', 1607, 594, { font: F.H3, fill: capRaised ? PAL.GREEN_SOFT : PAL.INK_MUTED, align: 'center' });
        drawText(ctx, capRaised ? 'Traffic flows immediately' : 'Waiting for higher monthly cap', 1607, 662, { font: F.CAP, fill: PAL.INK_SLATE, align: 'center', maxWidth: 330 });
      },
    },
    {
      cameras: [
        { t: 0.0, cx: 960, cy: 530, zoom: 1.0 },
        { t: 0.5, cx: 940, cy: 535, zoom: 1.04 },
        { t: 1.0, cx: 980, cy: 530, zoom: 1.02 },
      ],
      render(ctx, t, gt) {
        drawStudioGridBg(ctx, PAL.TEAL);
        sceneBadge(ctx, 'CAPACITY DIAGNOSTICS', 'Inspect All Four Billing & Quota Gauges Separately', PAL.TEAL, t * 3.0);

        rbox(ctx, 84, 175, 430, 645, { fill: PAL.CARD_DARK, outline: PAL.BORDER_DARK, lineWidth: 3, radius: 22, shadow: true });
        pill(ctx, 114, 208, 'CONNECTED ACCOUNTS', { bg: PAL.TEAL, fg: PAL.INK_DARK });
        const accs = [
          { name: 'AetherMind Pro #1', status: 'INSPECTING', col: PAL.CYAN, active: true, sub: '5h: 72% • Cap: $62/$100' },
          { name: 'AetherMind Backup #2', status: 'STANDBY', col: PAL.GREEN, active: false, sub: '5h: 100% • Ready' },
          { name: 'Veridian PAYG API', status: 'ACTIVE', col: PAL.VIOLET, active: false, sub: 'Credit: $48.50' },
        ];
        accs.forEach((a, i) => {
          const ay = 282 + i * 165;
          rbox(ctx, 114, ay, 370, 140, { fill: a.active ? PAL.CARD_DEEP : '#172235', outline: a.active ? a.col : PAL.BORDER_DARK, lineWidth: a.active ? 3.5 : 2, radius: 16 });
          drawStatusDot(ctx, 144, ay + 40, a.col, a.active ? gt * 1.4 : null, 8);
          drawText(ctx, a.name, 168, ay + 25, { font: F.BODY_B, fill: PAL.INK_LIGHT, maxWidth: 294 });
          drawText(ctx, a.sub, 140, ay + 74, { font: F.MONO_SM, fill: PAL.INK_SLATE, maxWidth: 320 });
          pill(ctx, 140, ay + 102, a.status, { bg: PAL.CARD_DARK, fg: a.col, outline: a.col, font: F.TINY_B, padX: 10, padY: 3 });
        });

        const focusIdx = Math.min(3, Math.floor(t * 4.2));
        const gauges = [
          { num: '01', title: '5H & WEEKLY QUOTA', val: '72% / 64%', ratio: 0.72, col: PAL.CYAN, note: 'Rolling token windows healthy', x: 554, y: 175 },
          { num: '02', title: 'PREPAID BALANCE', val: '$48.50 USD', ratio: 0.78, col: PAL.GREEN, note: 'Wallet funded for PAYG calls', x: 1212, y: 175 },
          { num: '03', title: 'ACTIVE RESERVATIONS', val: '$1.40 HELD', ratio: 0.24, col: PAL.VIOLET, note: 'In-flight holds — reconcile cleanly', x: 554, y: 515 },
          { num: '04', title: 'MONTHLY SPEND CAP', val: '$62 / $100', ratio: 0.62, col: PAL.AMBER, note: 'Hard guardrail — $38 remaining', x: 1212, y: 515 },
        ];
        gauges.forEach((g, idx) => {
          const isFocus = idx === focusIdx;
          rbox(ctx, g.x, g.y, 620, 305, { fill: PAL.CARD_DARK_2, outline: isFocus ? g.col : PAL.BORDER_DARK, lineWidth: isFocus ? 4.5 : 2.5, radius: 22, shadow: true, glow: isFocus ? g.col : null });
          pill(ctx, g.x + 28, g.y + 28, `${g.num}  •  ${g.title}`, { bg: g.col, fg: idx === 2 ? '#FFFFFF' : PAL.INK_DARK });
          drawText(ctx, g.val, g.x + 28, g.y + 104, { font: F.H2, fill: PAL.INK_LIGHT });
          drawProgressBar(ctx, g.x + 28, g.y + 178, 564, 32, g.ratio * easeOutCubic(clamp((t - idx * 0.14) * 3)), { fill: g.col });
          drawText(ctx, g.note, g.x + 28, g.y + 236, { font: F.CAP_B, fill: isFocus ? g.col : PAL.INK_SLATE, maxWidth: 564 });
        });
      },
    },
    {
      cameras: [
        { t: 0.0, cx: 960, cy: 530, zoom: 1.03 },
        { t: 1.0, cx: 960, cy: 530, zoom: 1.0 },
      ],
      render(ctx, t, gt) {
        drawStudioGridBg(ctx, PAL.GREEN);
        sceneBadge(ctx, 'CHECKPOINT RECOVERY', 'Clear the True Blocker & Resume From Exact Checkpoint', PAL.GREEN, t * 3.0);

        const cleared = t > 0.22;
        rbox(ctx, 84, 175, 1748, 114, { fill: cleared ? PAL.GREEN_BG : PAL.AMBER_BG, outline: cleared ? PAL.GREEN : PAL.AMBER, lineWidth: 3.5, radius: 18, shadow: true });
        drawIcon(ctx, cleared ? 'check' : 'clock', 138, 232, 36, cleared ? PAL.GREEN : PAL.AMBER);
        drawText(ctx, cleared ? 'BLOCKER RESOLVED: Quota Healthy • Credit Funded • Monthly Cap Open' : 'RECONCILING ACCOUNT STATUS & RELEASING ORPHAN HOLDS...', 184, 232, { font: F.H3, fill: PAL.INK_LIGHT, baseline: 'middle', maxWidth: 1320 });
        pill(ctx, 1555, 210, cleared ? 'AUTO-RESUMING' : 'CHECKING...', { bg: cleared ? PAL.GREEN : PAL.AMBER, fg: PAL.INK_DARK });

        const steps = [
          { lbl: '1. Plan', doneAt: 0.0 }, { lbl: '2. Spec', doneAt: 0.0 }, { lbl: '3. UI', doneAt: 0.0 },
          { lbl: '4. API', doneAt: 0.45, checkpoint: true }, { lbl: '5. QA', doneAt: 0.68 }, { lbl: '6. Ship', doneAt: 0.86 },
        ];
        rbox(ctx, 84, 330, 1748, 365, { fill: PAL.CARD_DARK, outline: PAL.BORDER_DARK, lineWidth: 3, radius: 22, shadow: true });
        drawText(ctx, 'AGENT EXECUTION TIMELINE  (SAVED AT CHECKPOINT 4)', 124, 364, { font: F.MONO_B, fill: PAL.CYAN });

        steps.forEach((s, i) => {
          const sx = 124 + i * 284, sy = 445;
          const isDone = t >= s.doneAt && (i < 3 || cleared);
          const isActive = !isDone && i === 3 && t < 0.45;
          const isNext = !isDone && cleared && ((i === 4 && t >= 0.45) || (i === 5 && t >= 0.68));
          const col = isDone ? PAL.GREEN : isActive ? PAL.AMBER : isNext ? PAL.CYAN : PAL.BORDER_DARK;
          if (i < steps.length - 1) {
            flowArrow(ctx, sx + 226, sy + 72, sx + 276, sy + 72, { color: isDone ? PAL.GREEN : PAL.BORDER_DARK, width: 5, progress: 1.0, pulsePhase: isDone && i >= 2 ? gt * 1.4 : null });
          }
          rbox(ctx, sx, sy, 222, 148, { fill: isDone ? PAL.GREEN_BG : isActive ? PAL.AMBER_BG : PAL.CARD_DEEP, outline: col, lineWidth: s.checkpoint ? 4.5 : 3, radius: 16, glow: s.checkpoint || (i === 5 && isDone) ? col : null });
          drawIcon(ctx, isDone ? 'check' : 'clock', sx + 111, sy + 44, 30, col);
          drawText(ctx, s.lbl, sx + 111, sy + 92, { font: F.BODY_B, fill: PAL.INK_LIGHT, align: 'center' });
          drawText(ctx, s.checkpoint ? (isDone ? 'RESUMED ✓' : 'CHECKPOINT') : isDone ? 'DONE' : 'QUEUED', sx + 111, sy + 124, { font: F.TINY_B, fill: col, align: 'center' });
        });

        rbox(ctx, 84, 732, 1748, 82, { fill: PAL.CARD_DARK_2, outline: PAL.GREEN, lineWidth: 3, radius: 16 });
        drawText(ctx, 'ZERO LOST WORK  •  Same Account & Model Preserved  •  No Silent Switching', 958, 773, { font: F.BODY_B, fill: PAL.GREEN_SOFT, align: 'center', baseline: 'middle', maxWidth: 1680 });
      },
    },
  ],
};

window.GLOSSARY_SCENES['glossary_orchestration'] = {
  scenes: [
    {
      cameras: [{ t: 0.0, cx: 925, cy: 525, zoom: 1.04 }, { t: 0.5, cx: 960, cy: 530, zoom: 1.0 }, { t: 1.0, cx: 995, cy: 525, zoom: 1.03 }],
      render(ctx, t, gt) {
        drawStudioGridBg(ctx, PAL.VIOLET);
        sceneBadge(ctx, 'TASK DECOMPOSITION', 'Central Orchestrator Breaks One Big Brief Into Concrete Stages', PAL.VIOLET, t * 3.0);

        rbox(ctx, 84, 290, 410, 410, { fill: PAL.CARD_DARK, outline: PAL.BLUE, lineWidth: 3.5, radius: 22, shadow: true });
        pill(ctx, 114, 322, 'COMPLEX FOUNDER BRIEF', { bg: PAL.BLUE });
        drawText(ctx, '"Build SaaS Analytics\nApp with Billing &\nRole Permissions"', 114, 390, { font: F.H3, fill: PAL.INK_LIGHT, lineHeight: 42 });
        rbox(ctx, 114, 548, 350, 116, { fill: PAL.CARD_DEEP, outline: PAL.BORDER_SUBTLE, lineWidth: 2, radius: 12 });
        drawText(ctx, 'Too big for 1 blind prompt!\nNeeds spec, UI, API & QA.', 136, 574, { font: F.CAP, fill: PAL.AMBER_SOFT, lineHeight: 32 });

        flowArrow(ctx, 504, 495, 650, 495, { color: PAL.BLUE, width: 6, progress: clamp(t * 3.0), pulsePhase: gt * 1.25 });

        rbox(ctx, 660, 275, 420, 440, { fill: PAL.VIOLET_BG, outline: PAL.VIOLET, lineWidth: 4.5, radius: 26, shadow: true, glow: PAL.VIOLET });
        drawIcon(ctx, 'chip', 870, 358, 56, PAL.VIOLET_SOFT);
        drawText(ctx, 'CENTRAL\nORCHESTRATOR', 870, 418, { font: F.H2, fill: PAL.INK_LIGHT, align: 'center', lineHeight: 48 });
        rbox(ctx, 696, 548, 348, 132, { fill: PAL.CARD_DEEP, outline: PAL.VIOLET, lineWidth: 2, radius: 14 });
        drawText(ctx, '1. Parse goal\n2. Map dependencies\n3. Split into 4 tracks', 722, 568, { font: F.MONO_SM, fill: PAL.VIOLET_SOFT, lineHeight: 32 });

        const tasks = [
          { num: 'STAGE 1', name: 'PRD & Data Schema', col: PAL.CYAN, y: 175, delay: 0.22 },
          { num: 'STAGE 2', name: 'UI Components & Flows', col: PAL.BLUE, y: 342, delay: 0.34 },
          { num: 'STAGE 3', name: 'Backend API & Auth', col: PAL.TEAL, y: 509, delay: 0.46 },
          { num: 'STAGE 4', name: 'Automated QA Suite', col: PAL.GREEN, y: 676, delay: 0.58 },
        ];
        tasks.forEach((tk, i) => {
          const vis = easeOutCubic(clamp((t - tk.delay) * 3.2));
          const tx = lerp(1360, 1280, vis);
          flowArrow(ctx, 1090, 495, tx - 10, tk.y + 68, { color: tk.col, width: 4.5, progress: clamp((t - tk.delay) * 3.2), pulsePhase: vis > 0.7 ? gt * 1.3 + i * 0.25 : null, curveY: (i - 1.5) * 28 });
          rbox(ctx, tx, tk.y, 550, 136, { fill: PAL.CARD_DARK, outline: tk.col, lineWidth: 3.5, radius: 18, shadow: true, alpha: Math.max(0.2, vis) });
          pill(ctx, tx + 24, tk.y + 24, tk.num, { bg: tk.col, fg: PAL.INK_DARK, font: F.TINY_B, padX: 12, padY: 4 });
          drawText(ctx, tk.name, tx + 24, tk.y + 74, { font: F.H3, fill: PAL.INK_LIGHT, maxWidth: 496 });
        });
      },
    },
    {
      cameras: [{ t: 0.0, cx: 960, cy: 530, zoom: 1.0 }, { t: 0.5, cx: 930, cy: 535, zoom: 1.04 }, { t: 1.0, cx: 990, cy: 530, zoom: 1.03 }],
      render(ctx, t, gt) {
        drawStudioGridBg(ctx, PAL.CYAN);
        sceneBadge(ctx, 'SCOPED ENVELOPES', 'Each Specialist Receives Exact Context & Acceptance Criteria', PAL.CYAN, t * 3.0);

        rbox(ctx, 84, 185, 760, 625, { fill: PAL.CARD_DARK, outline: PAL.VIOLET, lineWidth: 4, radius: 22, shadow: true });
        pill(ctx, 120, 220, 'TASK ENVELOPE PACKAGING', { bg: PAL.VIOLET });
        drawText(ctx, 'No Ambiguity Before Workers Start', 120, 286, { font: F.H3, fill: PAL.INK_LIGHT });

        const fields = [
          { tag: 'FILE SCOPE', val: 'src/billing/* (locked — no collisions)', col: PAL.CYAN, delay: 0.12 },
          { tag: 'CONTEXT PACK', val: 'PRD Section 2 + Webhook Contract', col: PAL.BLUE, delay: 0.26 },
          { tag: 'ACCEPTANCE CRITERIA', val: '4 unit tests + idempotency pass', col: PAL.GREEN, delay: 0.40 },
          { tag: 'MODEL BUDGET', val: 'Pro Coder • Max 120k token cap', col: PAL.AMBER, delay: 0.54 },
        ];
        fields.forEach((f, i) => {
          const active = t >= f.delay, fy = 360 + i * 106;
          rbox(ctx, 120, fy, 688, 86, { fill: active ? PAL.CARD_DEEP : '#151E30', outline: active ? f.col : PAL.BORDER_DARK, lineWidth: active ? 3 : 2, radius: 14, alpha: active ? 1 : 0.45 });
          const pw = pill(ctx, 142, fy + 24, f.tag, { bg: f.col, fg: PAL.INK_DARK, font: F.TINY_B, padX: 12, padY: 5 });
          const valX = Math.max(384, 142 + pw + 18);
          drawText(ctx, f.val, valX, fy + 43, { font: F.BODY_B, fill: PAL.INK_LIGHT, baseline: 'middle', maxWidth: Math.max(240, 790 - valX) });
        });

        const workers = [
          { role: 'Research Specialist', scope: 'Competitor matrix + API constraints', col: PAL.CYAN, y: 185, delay: 0.30 },
          { role: 'UI Systems Designer', scope: 'Wireframes + responsive layout tokens', col: PAL.BLUE, y: 405, delay: 0.48 },
          { role: 'Backend Engineer', scope: 'Schema + endpoints + unit suite', col: PAL.GREEN, y: 625, delay: 0.66 },
        ];
        workers.forEach((w, idx) => {
          const ready = t >= w.delay;
          flowArrow(ctx, 854, 495, 1085, w.y + 92, { color: ready ? w.col : PAL.BORDER_DARK, width: 5, progress: clamp((t - w.delay + 0.15) * 3.0), pulsePhase: ready ? gt * 1.35 + idx * 0.3 : null, curveY: (idx - 1) * 42 });
          rbox(ctx, 1098, w.y, 734, 184, { fill: PAL.CARD_DARK_2, outline: ready ? w.col : PAL.BORDER_DARK, lineWidth: ready ? 4 : 2.5, radius: 20, shadow: true, glow: ready ? w.col : null });
          drawStatusDot(ctx, 1138, w.y + 46, ready ? PAL.GREEN : PAL.BORDER_DARK, ready ? gt * 1.4 : null, 9);
          drawText(ctx, w.role, 1166, w.y + 30, { font: F.H3, fill: PAL.INK_LIGHT });
          pill(ctx, 1612, w.y + 26, ready ? 'SCOPED READY' : 'WAITING', { bg: ready ? PAL.GREEN_BG : PAL.CARD_DEEP, fg: ready ? PAL.GREEN : PAL.INK_SLATE, outline: ready ? PAL.GREEN : PAL.BORDER_DARK, font: F.MONO_SM });
          drawText(ctx, w.scope, 1132, w.y + 92, { font: F.BODY, fill: PAL.INK_SLATE, maxWidth: 668 });
          drawText(ctx, ready ? 'Context Loaded ✓  •  Zero File Overlap ✓' : 'Awaiting scoped task envelope...', 1132, w.y + 138, { font: F.MONO_SM, fill: ready ? w.col : PAL.INK_MUTED });
        });
      },
    },
    {
      cameras: [{ t: 0.0, cx: 960, cy: 530, zoom: 1.0 }, { t: 0.5, cx: 960, cy: 535, zoom: 1.04 }, { t: 1.0, cx: 960, cy: 530, zoom: 1.0 }],
      render(ctx, t, gt) {
        drawStudioGridBg(ctx, PAL.TEAL);
        sceneBadge(ctx, 'PARALLEL PODS', 'Research, UI Design & Engineering Execute Concurrently', PAL.TEAL, t * 3.0);

        const pods = [
          { title: 'RESEARCH POD', badge: 'LANE A', col: PAL.CYAN, x: 84, prog: clamp(0.18 + t * 0.80), tasks: [{ lbl: 'Market Benchmark', done: t > 0.25 }, { lbl: 'API Spec Audit', done: t > 0.55 }, { lbl: 'Risk Summary', done: t > 0.82 }], metric: '14 Sources Synthesized' },
          { title: 'UI DESIGN POD', badge: 'LANE B', col: PAL.VIOLET, x: 682, prog: clamp(0.12 + t * 0.84), tasks: [{ lbl: 'Layout Grid', done: t > 0.22 }, { lbl: 'Pricing Cards', done: t > 0.50 }, { lbl: 'Mobile States', done: t > 0.78 }], metric: '12 Responsive Components' },
          { title: 'ENGINEERING POD', badge: 'LANE C', col: PAL.GREEN, x: 1280, prog: clamp(0.15 + t * 0.82), tasks: [{ lbl: 'Postgres Schema', done: t > 0.28 }, { lbl: 'Auth Middleware', done: t > 0.58 }, { lbl: 'API Unit Tests', done: t > 0.85 }], metric: '32 / 32 Tests Passing' },
        ];
        pods.forEach((p, idx) => {
          rbox(ctx, p.x, 175, 556, 635, { fill: PAL.CARD_DARK, outline: p.col, lineWidth: 4, radius: 22, shadow: true, glow: p.prog > 0.85 ? p.col : null });
          pill(ctx, p.x + 28, 208, p.badge, { bg: p.col, fg: idx === 1 ? '#FFFFFF' : PAL.INK_DARK });
          drawStatusDot(ctx, p.x + 514, 228, PAL.GREEN, gt * 1.5 + idx * 0.4, 9);
          drawText(ctx, p.title, p.x + 28, 272, { font: F.H2, fill: PAL.INK_LIGHT });
          drawProgressBar(ctx, p.x + 28, 342, 500, 30, p.prog, { fill: p.col });
          drawText(ctx, `LIVE PROGRESS: ${Math.round(p.prog * 100)}%`, p.x + 28, 386, { font: F.MONO_SM, fill: p.col });
          p.tasks.forEach((tk, ti) => {
            const ry = 440 + ti * 96;
            const st = tk.done ? 'pass' : ti === 0 || p.tasks[ti - 1].done ? 'running' : 'waiting';
            drawCheckRow(ctx, p.x + 28, ry, 500, 78, tk.lbl, st, st === 'pass' ? 'DONE' : st === 'running' ? 'ACTIVE' : 'QUEUE', gt * 1.6 + idx);
          });
          rbox(ctx, p.x + 28, 738, 500, 50, { fill: PAL.CARD_DEEP, outline: PAL.BORDER_SUBTLE, lineWidth: 2, radius: 10 });
          drawText(ctx, p.metric, p.x + 278, 763, { font: F.MONO_SM, fill: PAL.INK_LIGHT, align: 'center', baseline: 'middle' });
        });
      },
    },
    {
      cameras: [{ t: 0.0, cx: 960, cy: 530, zoom: 1.0 }, { t: 0.6, cx: 960, cy: 530, zoom: 1.04 }, { t: 1.0, cx: 960, cy: 530, zoom: 1.0 }],
      render(ctx, t, gt) {
        drawStudioGridBg(ctx, PAL.AMBER);
        sceneBadge(ctx, 'CYCLE COMPRESSION', 'Parallel Specialists Slash Delivery Time Without Losing Depth', PAL.AMBER, t * 3.0);

        rbox(ctx, 84, 178, 1748, 286, { fill: PAL.CARD_DARK, outline: PAL.RED, lineWidth: 3.5, radius: 22, shadow: true });
        pill(ctx, 120, 210, 'SEQUENTIAL SINGLE AGENT', { bg: PAL.RED });
        drawText(ctx, 'One generalist waits on each stage before starting the next', 495, 214, { font: F.BODY, fill: PAL.INK_SLATE });
        drawText(ctx, '18 HOURS', 1796, 210, { font: F.MONO_LG, fill: PAL.RED_SOFT, align: 'right' });

        const seqBlocks = [
          { lbl: 'Research (5h)', x: 120, w: 390, col: PAL.CYAN },
          { lbl: 'UI Design (5h)', x: 522, w: 390, col: PAL.VIOLET },
          { lbl: 'Backend (5h)', x: 924, w: 390, col: PAL.BLUE },
          { lbl: 'QA (3h)', x: 1326, w: 260, col: PAL.AMBER },
        ];
        const seqCursorX = lerp(120, 1586, easeInOutCubic(clamp(t * 1.1)));
        seqBlocks.forEach((b) => {
          const fillW = clamp((seqCursorX - b.x) / b.w);
          rbox(ctx, b.x, 304, b.w, 108, { fill: PAL.CARD_DEEP, outline: PAL.BORDER_DARK, lineWidth: 2, radius: 14 });
          if (fillW > 0.02) rbox(ctx, b.x, 304, Math.round(b.w * fillW), 108, { fill: rgba(b.col, 0.32), outline: b.col, lineWidth: 3, radius: 14 });
          drawText(ctx, b.lbl, b.x + b.w / 2, 358, { font: F.BODY_B, fill: PAL.INK_LIGHT, align: 'center', baseline: 'middle' });
        });

        const parDone = t > 0.45;
        rbox(ctx, 84, 500, 1748, 326, { fill: PAL.CARD_DARK_2, outline: PAL.GREEN, lineWidth: 4, radius: 22, shadow: true, glow: parDone ? PAL.GREEN : null });
        const parPw = pill(ctx, 120, 532, 'ORCHESTRATED PARALLEL PODS', { bg: PAL.GREEN, fg: PAL.INK_DARK });
        drawText(ctx, 'All 3 specialist tracks run concurrently, then converge into QA', 120 + parPw + 24, 536, { font: F.BODY, fill: PAL.INK_SLATE, maxWidth: 1600 - (120 + parPw + 24) });
        drawText(ctx, '6 HOURS', 1796, 532, { font: F.MONO_LG, fill: PAL.GREEN, align: 'right' });

        const parFill = easeOutCubic(clamp(t * 2.2));
        [{ lbl: 'Research Pod (4h)', y: 604, col: PAL.CYAN }, { lbl: 'UI Design Pod (4h)', y: 672, col: PAL.VIOLET }, { lbl: 'Engineering Pod (4h)', y: 740, col: PAL.BLUE }].forEach((ln) => {
          rbox(ctx, 120, ln.y, 440, 54, { fill: PAL.CARD_DEEP, outline: PAL.BORDER_DARK, lineWidth: 2, radius: 10 });
          rbox(ctx, 120, ln.y, Math.max(16, Math.round(440 * parFill)), 54, { fill: rgba(ln.col, 0.38), outline: ln.col, lineWidth: 2.5, radius: 10 });
          drawText(ctx, ln.lbl, 144, ln.y + 27, { font: F.CAP_B, fill: PAL.INK_LIGHT, baseline: 'middle' });
        });

        const qaFill = easeOutCubic(clamp((t - 0.38) * 3.0));
        flowArrow(ctx, 570, 698, 636, 698, { color: PAL.GREEN, width: 5, progress: clamp((t - 0.3) * 4), pulsePhase: gt * 1.4 });
        rbox(ctx, 646, 604, 240, 190, { fill: PAL.CARD_DEEP, outline: PAL.GREEN, lineWidth: 3.5, radius: 14 });
        if (qaFill > 0.02) rbox(ctx, 646, 604, Math.round(240 * qaFill), 190, { fill: rgba(PAL.GREEN, 0.30), outline: PAL.GREEN, lineWidth: 3, radius: 14 });
        drawText(ctx, 'Shared QA\n(2h)', 766, 699, { font: F.BODY_B, fill: PAL.INK_LIGHT, align: 'center', baseline: 'middle', lineHeight: 34 });

        const pop = easeOutBack(clamp((t - 0.48) * 3.0));
        if (pop > 0.02) {
          ctx.save();
          ctx.globalAlpha = clamp(pop);
          rbox(ctx, 940, 604, 854, 190, { fill: PAL.GREEN_BG, outline: PAL.GREEN, lineWidth: 4, radius: 18, glow: PAL.GREEN });
          drawText(ctx, '3.0x FASTER DELIVERY CYCLE', 1367, 666, { font: F.H2, fill: PAL.GREEN, align: 'center' });
          drawText(ctx, '12 Hours Saved  •  Full Specialist Depth Preserved', 1367, 732, { font: F.BODY_B, fill: PAL.INK_LIGHT, align: 'center' });
          ctx.restore();
        }
      },
    },
    {
      cameras: [{ t: 0.0, cx: 930, cy: 525, zoom: 1.04 }, { t: 0.55, cx: 960, cy: 530, zoom: 1.0 }, { t: 1.0, cx: 990, cy: 525, zoom: 1.03 }],
      render(ctx, t, gt) {
        drawStudioGridBg(ctx, PAL.GREEN);
        sceneBadge(ctx, 'CONVERGENCE GATE', 'Finished Modules Merge Into a Shared Verification Bay', PAL.GREEN, t * 3.0);

        const mods = [
          { name: 'PRD & Spec.md', detail: 'Schema & edge cases locked', col: PAL.CYAN, y: 195 },
          { name: 'UI Components', detail: 'Responsive React views', col: PAL.VIOLET, y: 410 },
          { name: 'Backend APIs', detail: 'Auth + billing endpoints', col: PAL.BLUE, y: 625 },
        ];
        mods.forEach((m, i) => {
          rbox(ctx, 84, m.y, 430, 170, { fill: PAL.CARD_DARK, outline: m.col, lineWidth: 3.5, radius: 18, shadow: true });
          drawIcon(ctx, 'check', 124, m.y + 48, 28, PAL.GREEN);
          drawText(ctx, m.name, 154, m.y + 32, { font: F.H3, fill: PAL.INK_LIGHT });
          drawText(ctx, m.detail, 118, m.y + 92, { font: F.CAP, fill: PAL.INK_SLATE });
          pill(ctx, 118, m.y + 126, 'COMPLETE ✓', { bg: PAL.GREEN_BG, fg: PAL.GREEN, outline: PAL.GREEN, font: F.TINY_B, padX: 10, padY: 3 });
          flowArrow(ctx, 526, m.y + 85, 706, 495, { color: m.col, width: 5, progress: clamp((t - i * 0.08) * 3.2), pulsePhase: gt * 1.3 + i * 0.3, curveY: (i - 1) * -35 });
        });

        const caughtReg = t > 0.35 && t < 0.68, allPass = t >= 0.68;
        const bayCol = allPass ? PAL.GREEN : caughtReg ? PAL.AMBER : PAL.CYAN;
        rbox(ctx, 718, 185, 650, 620, { fill: PAL.CARD_DARK_2, outline: bayCol, lineWidth: 4, radius: 24, shadow: true, glow: bayCol });
        pill(ctx, 752, 218, 'SHARED VERIFICATION BAY', { bg: bayCol, fg: PAL.INK_DARK });
        drawText(ctx, 'Automated Integration Checks', 752, 282, { font: F.H3, fill: PAL.INK_LIGHT });
        drawCheckRow(ctx, 752, 346, 582, 80, 'Type & Contract Sync', t > 0.22 ? 'pass' : 'running', t > 0.22 ? 'PASS' : 'SCAN', gt * 1.5);
        drawCheckRow(ctx, 752, 444, 582, 80, 'UI-to-API Data Binding', t > 0.32 ? 'pass' : 'waiting', t > 0.32 ? 'PASS' : 'WAIT', gt * 1.5);
        drawCheckRow(ctx, 752, 542, 582, 80, 'Auth Session Regression', allPass ? 'pass' : caughtReg ? 'fail' : 'waiting', allPass ? 'PATCHED ✓' : caughtReg ? 'CAUGHT!' : 'WAIT', gt * 1.5);

        rbox(ctx, 752, 654, 582, 118, { fill: allPass ? PAL.GREEN_BG : caughtReg ? PAL.AMBER_BG : PAL.CARD_DEEP, outline: bayCol, lineWidth: 2.5, radius: 14 });
        drawText(ctx, allPass ? 'Regression patched before merge!\nAll 3 modules verified together.' : caughtReg ? '1 token-refresh bug caught early!\nOrchestrator routing micro-fix...' : 'Merging module outputs into\nintegration test harness...', 778, 680, { font: F.BODY_B, fill: PAL.INK_LIGHT, lineHeight: 34 });

        flowArrow(ctx, 1380, 495, 1484, 495, { color: allPass ? PAL.GREEN : PAL.BORDER_DARK, width: 6, progress: allPass ? clamp((t - 0.68) * 3.8) : 0.2, pulsePhase: allPass ? gt * 1.5 : null });
        rbox(ctx, 1496, 260, 336, 470, { fill: allPass ? PAL.GREEN_BG : PAL.CARD_DARK, outline: allPass ? PAL.GREEN : PAL.BORDER_DARK, lineWidth: allPass ? 4.5 : 3, radius: 22, shadow: true, glow: allPass ? PAL.GREEN : null });
        drawIcon(ctx, 'shield', 1664, 376, 68, allPass ? PAL.GREEN : PAL.INK_SLATE);
        drawText(ctx, allPass ? 'VERIFIED\nRELEASE' : 'PENDING\nMERGE', 1664, 456, { font: F.H2, fill: allPass ? PAL.GREEN_SOFT : PAL.INK_SLATE, align: 'center', lineHeight: 48 });
        pill(ctx, 1564, 606, allPass ? 'READY TO SHIP' : 'CHECKING', { bg: allPass ? PAL.GREEN : PAL.CARD_DEEP, fg: allPass ? PAL.INK_DARK : PAL.INK_SLATE });
      },
    },
    {
      cameras: [{ t: 0.0, cx: 960, cy: 530, zoom: 1.03 }, { t: 1.0, cx: 960, cy: 530, zoom: 1.0 }],
      render(ctx, t, gt) {
        drawStudioGridBg(ctx, PAL.VIOLET);
        sceneBadge(ctx, 'STUDIO ADVANTAGE', 'Isolated Chat Windows vs. Coordinated Agent Orchestration', PAL.VIOLET, t * 3.0);

        rbox(ctx, 84, 175, 836, 540, { fill: PAL.RED_BG, outline: PAL.RED, lineWidth: 3.5, radius: 22, shadow: true });
        pill(ctx, 118, 208, 'WITHOUT ORCHESTRATION', { bg: PAL.RED });
        drawText(ctx, 'Noisy Isolated Chats', 118, 272, { font: F.H2, fill: PAL.INK_LIGHT });

        const chats = [{ x: 124, y: 356, txt: 'Chat #1: Old spec?' }, { x: 480, y: 344, txt: 'Chat #2: Overwrote UI!' }, { x: 164, y: 500, txt: 'Chat #3: Broken API' }, { x: 510, y: 518, txt: 'Chat #4: Copy-paste' }];
        ctx.save();
        ctx.strokeStyle = rgba(PAL.RED, 0.55); ctx.lineWidth = 3; ctx.setLineDash([8, 8]);
        ctx.beginPath(); ctx.moveTo(290, 410); ctx.lineTo(540, 545); ctx.moveTo(580, 405); ctx.lineTo(280, 530); ctx.moveTo(280, 390); ctx.lineTo(580, 390); ctx.stroke();
        ctx.restore();
        chats.forEach((c, i) => {
          const jitter = Math.sin(gt * 4 + i * 2) * 3;
          rbox(ctx, c.x, c.y + jitter, 326, 86, { fill: PAL.CARD_DEEP, outline: PAL.RED, lineWidth: 2.5, radius: 14 });
          drawIcon(ctx, 'x', c.x + 30, c.y + jitter + 43, 22, PAL.RED);
          drawText(ctx, c.txt, c.x + 56, c.y + jitter + 43, { font: F.BODY_B, fill: PAL.RED_SOFT, baseline: 'middle', maxWidth: 256 });
        });
        drawText(ctx, 'Lost context • Duplicate work • Fragile merges', 502, 666, { font: F.BODY_B, fill: PAL.RED_SOFT, align: 'center' });

        rbox(ctx, 996, 175, 836, 540, { fill: PAL.CARD_DARK, outline: PAL.GREEN, lineWidth: 4, radius: 22, shadow: true, glow: PAL.GREEN });
        pill(ctx, 1030, 208, 'WITH ORCHESTRATION', { bg: PAL.GREEN, fg: PAL.INK_DARK });
        drawText(ctx, 'Coordinated Vibe Studio', 1030, 272, { font: F.H2, fill: PAL.INK_LIGHT });
        rbox(ctx, 1030, 386, 178, 170, { fill: PAL.VIOLET_BG, outline: PAL.VIOLET, lineWidth: 3, radius: 14 });
        drawText(ctx, 'Planner\n& Specs', 1119, 471, { font: F.BODY_B, fill: PAL.VIOLET_SOFT, align: 'center', baseline: 'middle', lineHeight: 32 });
        flowArrow(ctx, 1216, 471, 1290, 471, { color: PAL.CYAN, width: 4.5, progress: 1.0, pulsePhase: gt * 1.3 });
        ['Research', 'Design', 'Code'].forEach((lbl, i) => {
          const py = 358 + i * 82;
          rbox(ctx, 1300, py, 212, 64, { fill: PAL.CARD_DEEP, outline: PAL.TEAL, lineWidth: 2.5, radius: 12 });
          drawStatusDot(ctx, 1326, py + 32, PAL.GREEN, gt * 1.4 + i * 0.3, 7);
          drawText(ctx, lbl, 1350, py + 32, { font: F.CAP_B, fill: PAL.INK_LIGHT, baseline: 'middle' });
        });
        flowArrow(ctx, 1522, 471, 1596, 471, { color: PAL.GREEN, width: 4.5, progress: 1.0, pulsePhase: gt * 1.3 + 0.4 });
        rbox(ctx, 1606, 386, 194, 170, { fill: PAL.GREEN_BG, outline: PAL.GREEN, lineWidth: 3.5, radius: 14 });
        drawIcon(ctx, 'check', 1703, 444, 34, PAL.GREEN);
        drawText(ctx, 'Shipped\nProduct', 1703, 504, { font: F.BODY_B, fill: PAL.GREEN_SOFT, align: 'center', baseline: 'middle', lineHeight: 30 });
        drawText(ctx, 'Clear specs • Parallel velocity • QA-verified output', 1414, 666, { font: F.BODY_B, fill: PAL.GREEN_SOFT, align: 'center' });

        rbox(ctx, 84, 744, 1748, 78, { fill: PAL.VIOLET_BG, outline: PAL.VIOLET, lineWidth: 3, radius: 16 });
        drawText(ctx, 'ORCHESTRATION = Structured Plan + Scoped Parallel Specialists + Automated Convergence', 958, 783, { font: F.BODY_B, fill: PAL.VIOLET_SOFT, align: 'center', baseline: 'middle', maxWidth: 1680 });
      },
    },
  ],
};

window.GLOSSARY_SCENES['glossary_router_node'] = {
  scenes: [
    {
      cameras: [{ t: 0.0, cx: 925, cy: 525, zoom: 1.04 }, { t: 0.5, cx: 960, cy: 530, zoom: 1.0 }, { t: 1.0, cx: 995, cy: 525, zoom: 1.04 }],
      render(ctx, t, gt) {
        drawStudioGridBg(ctx, PAL.CYAN);
        sceneBadge(ctx, 'ROUTING GATEWAY', 'An AI Router Sits Between Workflows & Connected Providers', PAL.CYAN, t * 3.0);

        const workflows = [
          { name: 'Summary & Chat', tag: 'LOW LATENCY', col: PAL.GREEN, y: 195 },
          { name: 'Feature Code Gen', tag: 'CODING TIER', col: PAL.BLUE, y: 410 },
          { name: 'Architecture & QA', tag: 'DEEP REASON', col: PAL.VIOLET, y: 625 },
        ];
        workflows.forEach((w, i) => {
          rbox(ctx, 84, w.y, 430, 170, { fill: PAL.CARD_DARK, outline: w.col, lineWidth: 3.5, radius: 18, shadow: true });
          pill(ctx, 114, w.y + 28, w.tag, { bg: w.col, fg: i === 0 ? PAL.INK_DARK : '#FFFFFF', font: F.TINY_B });
          drawText(ctx, w.name, 114, w.y + 84, { font: F.H3, fill: PAL.INK_LIGHT });
          drawText(ctx, 'Studio Prompt Stream', 114, w.y + 130, { font: F.CAP, fill: PAL.INK_SLATE });
          flowArrow(ctx, 524, w.y + 85, 738, 495, { color: w.col, width: 5, progress: clamp((t - i * 0.08) * 3.0), pulsePhase: gt * 1.25 + i * 0.33, curveY: (i - 1) * -32 });
        });

        rbox(ctx, 750, 275, 420, 440, { fill: PAL.CYAN_BG, outline: PAL.CYAN, lineWidth: 4.5, radius: 26, shadow: true, glow: PAL.CYAN });
        drawIcon(ctx, 'shield', 960, 355, 54, PAL.CYAN);
        drawText(ctx, 'AI ROUTER\nHUB', 960, 412, { font: F.H2, fill: PAL.INK_LIGHT, align: 'center', lineHeight: 46 });
        rbox(ctx, 788, 536, 344, 146, { fill: PAL.CARD_DEEP, outline: PAL.CYAN, lineWidth: 2, radius: 14 });
        drawText(ctx, '• Policy Inspection\n• Load Balancing\n• Safe Failover\n• Cost Telemetry', 814, 554, { font: F.MONO_SM, fill: PAL.CYAN, lineHeight: 30 });

        const nodes = [
          { name: 'Fast Mini Pool', sub: 'Account A • $0.25/1M', col: PAL.GREEN, y: 195 },
          { name: 'Pro Coder Pool', sub: 'Account B • $3.00/1M', col: PAL.BLUE, y: 410 },
          { name: 'Frontier Reason Pool', sub: 'Account C • $15.00/1M', col: PAL.VIOLET, y: 625 },
        ];
        nodes.forEach((n, i) => {
          flowArrow(ctx, 1182, 495, 1388, n.y + 85, { color: n.col, width: 5, progress: clamp((t - 0.24 - i * 0.08) * 3.0), pulsePhase: t > 0.3 ? gt * 1.25 + i * 0.33 : null, curveY: (i - 1) * 32 });
          rbox(ctx, 1400, n.y, 432, 170, { fill: PAL.CARD_DARK_2, outline: n.col, lineWidth: 3.5, radius: 18, shadow: true });
          drawIcon(ctx, 'cloud', 1446, n.y + 52, 32, n.col);
          drawText(ctx, n.name, 1484, n.y + 34, { font: F.H3, fill: PAL.INK_LIGHT, maxWidth: 325 });
          drawText(ctx, n.sub, 1432, n.y + 92, { font: F.MONO_SM, fill: PAL.INK_SLATE });
          pill(ctx, 1432, n.y + 124, 'HEALTHY ✓', { bg: PAL.GREEN_BG, fg: PAL.GREEN, outline: PAL.GREEN, font: F.TINY_B, padX: 10, padY: 3 });
        });
      },
    },
    {
      cameras: [{ t: 0.0, cx: 960, cy: 530, zoom: 1.0 }, { t: 0.5, cx: 950, cy: 535, zoom: 1.04 }, { t: 1.0, cx: 980, cy: 530, zoom: 1.02 }],
      render(ctx, t, gt) {
        drawStudioGridBg(ctx, PAL.BLUE);
        sceneBadge(ctx, 'PRE-FLIGHT CHECKS', 'Router Inspects Quota, Concurrency & Credit Before Dispatch', PAL.BLUE, t * 3.0);

        rbox(ctx, 84, 240, 410, 495, { fill: PAL.CARD_DARK, outline: PAL.CYAN, lineWidth: 3.5, radius: 22, shadow: true });
        pill(ctx, 116, 274, 'INCOMING REQUEST', { bg: PAL.CYAN, fg: PAL.INK_DARK });
        drawText(ctx, '"Refactor Billing\nWebhook Handler"', 116, 344, { font: F.H3, fill: PAL.INK_LIGHT, lineHeight: 42 });
        rbox(ctx, 116, 466, 346, 224, { fill: PAL.CARD_DEEP, outline: PAL.BORDER_SUBTLE, lineWidth: 2, radius: 14 });
        drawText(ctx, 'REQUEST METADATA', 138, 490, { font: F.MONO_SM, fill: PAL.CYAN });
        drawText(ctx, 'Type: Backend Code\nPriority: High\nEst. Tokens: 64k\nBudget Tier: Balanced', 138, 532, { font: F.MONO_SM, fill: PAL.INK_SLATE, lineHeight: 34 });

        flowArrow(ctx, 504, 488, 594, 488, { color: PAL.CYAN, width: 5.5, progress: clamp(t * 3.5), pulsePhase: gt * 1.4 });

        rbox(ctx, 606, 180, 680, 630, { fill: PAL.CARD_DARK_2, outline: PAL.BLUE, lineWidth: 4, radius: 24, shadow: true });
        pill(ctx, 642, 214, 'ROUTER DECISION ENGINE', { bg: PAL.BLUE });
        drawText(ctx, 'Evaluating 4 Pre-Flight Criteria:', 642, 276, { font: F.H3, fill: PAL.INK_LIGHT });
        const checks = [
          { lbl: '1. Model Capability Match', detail: 'Pro Coder ✓', at: 0.15 },
          { lbl: '2. 5h / Weekly Quota Health', detail: '84% FREE ✓', at: 0.34 },
          { lbl: '3. Concurrency Slot Check', detail: '2 / 4 OPEN ✓', at: 0.52 },
          { lbl: '4. Credit & Monthly Cap', detail: '$48 • OK ✓', at: 0.70 },
        ];
        checks.forEach((c, i) => {
          const st = t >= c.at + 0.10 ? 'pass' : t >= c.at ? 'running' : 'waiting';
          drawCheckRow(ctx, 642, 340 + i * 108, 608, 86, c.lbl, st, st === 'pass' ? c.detail : st === 'running' ? 'CHECKING...' : 'QUEUED', gt * 1.6);
        });

        const routed = t > 0.78;
        flowArrow(ctx, 1296, 488, 1410, 488, { color: routed ? PAL.GREEN : PAL.BORDER_DARK, width: 6, progress: clamp((t - 0.70) * 3.6), pulsePhase: routed ? gt * 1.5 : null, label: routed ? 'OPTIMAL' : null });

        rbox(ctx, 1422, 240, 410, 495, { fill: routed ? PAL.GREEN_BG : PAL.CARD_DARK, outline: routed ? PAL.GREEN : PAL.BORDER_DARK, lineWidth: routed ? 4.5 : 3, radius: 22, shadow: true, glow: routed ? PAL.GREEN : null });
        pill(ctx, 1456, 274, routed ? 'ROUTE SELECTED ✓' : 'CANDIDATE NODE', { bg: routed ? PAL.GREEN : PAL.CARD_DEEP, fg: routed ? PAL.INK_DARK : PAL.INK_SLATE });
        drawIcon(ctx, 'chip', 1627, 392, 62, routed ? PAL.GREEN : PAL.INK_SLATE);
        drawText(ctx, 'Pro Coder #2\n(Account B)', 1627, 464, { font: F.H3, fill: PAL.INK_LIGHT, align: 'center', lineHeight: 40 });
        rbox(ctx, 1456, 578, 342, 120, { fill: PAL.CARD_DEEP, outline: routed ? PAL.GREEN : PAL.BORDER_SUBTLE, lineWidth: 2, radius: 14 });
        drawText(ctx, 'Latency: 420ms\nCost: $3.00 / 1M\nStatus: DISPATCHED', 1482, 600, { font: F.MONO_SM, fill: routed ? PAL.GREEN_SOFT : PAL.INK_SLATE, lineHeight: 32 });
      },
    },
    {
      cameras: [{ t: 0.0, cx: 930, cy: 525, zoom: 1.04 }, { t: 0.55, cx: 980, cy: 530, zoom: 1.03 }, { t: 1.0, cx: 960, cy: 530, zoom: 1.0 }],
      render(ctx, t, gt) {
        const failedOver = t > 0.42;
        drawStudioGridBg(ctx, failedOver ? PAL.TEAL : PAL.RED);
        sceneBadge(ctx, failedOver ? 'AUTOMATIC FAILOVER ACTIVE' : 'PRIMARY NODE SATURATED', 'Authorized Routers Divert Traffic Around Rate-Limited Accounts', failedOver ? PAL.TEAL : PAL.RED, t * 3.0);

        rbox(ctx, 84, 345, 360, 295, { fill: PAL.CARD_DARK, outline: PAL.BLUE, lineWidth: 3.5, radius: 22, shadow: true });
        pill(ctx, 114, 378, 'LIVE STUDIO LOAD', { bg: PAL.BLUE });
        drawText(ctx, 'Active Coding\nPipeline', 114, 444, { font: F.H3, fill: PAL.INK_LIGHT, lineHeight: 40 });
        drawText(ctx, 'Zero dropped requests', 114, 558, { font: F.MONO_SM, fill: PAL.GREEN_SOFT });
        flowArrow(ctx, 456, 492, 616, 492, { color: PAL.CYAN, width: 6, progress: 1.0, pulsePhase: gt * 1.4 });

        rbox(ctx, 628, 300, 380, 385, { fill: PAL.CYAN_BG, outline: failedOver ? PAL.TEAL : PAL.AMBER, lineWidth: 4.5, radius: 24, shadow: true, glow: failedOver ? PAL.TEAL : PAL.AMBER });
        drawIcon(ctx, 'shield', 818, 376, 52, failedOver ? PAL.TEAL : PAL.AMBER);
        drawText(ctx, 'AI ROUTER', 818, 434, { font: F.H2, fill: PAL.INK_LIGHT, align: 'center' });
        rbox(ctx, 662, 502, 312, 148, { fill: PAL.CARD_DEEP, outline: failedOver ? PAL.TEAL : PAL.RED, lineWidth: 2.5, radius: 14 });
        drawText(ctx, failedOver ? 'Detected 429 on #1\nPolicy: Auto-Failover\n-> Diverted to #2!' : 'Sending to Primary #1\nALERT: HTTP 429 Hit!\nChecking backup...', 684, 526, { font: F.MONO_SM, fill: failedOver ? PAL.TEAL_SOFT : PAL.AMBER_SOFT, lineHeight: 34 });

        flowArrow(ctx, 1020, 445, 1252, 300, { color: PAL.RED, width: 5, progress: 1.0, pulsePhase: failedOver ? null : (gt * 1.1) % 0.8, dashed: failedOver, curveY: -30, label: '429 LIMIT' });
        rbox(ctx, 1264, 185, 568, 255, { fill: PAL.RED_BG, outline: PAL.RED, lineWidth: 4, radius: 22, shadow: true });
        pill(ctx, 1298, 218, 'PRIMARY ACCOUNT #1', { bg: PAL.RED });
        drawIcon(ctx, 'x', 1784, 238, 34, PAL.RED);
        drawText(ctx, '429 Rate Limit / 0% Quota', 1298, 286, { font: F.H3, fill: PAL.RED_SOFT });
        drawProgressBar(ctx, 1298, 352, 500, 26, 0.0, { fill: PAL.RED });
        drawText(ctx, 'Cooling down — traffic diverted cleanly', 1298, 396, { font: F.CAP, fill: PAL.INK_SLATE });

        flowArrow(ctx, 1020, 540, 1252, 680, { color: failedOver ? PAL.GREEN : PAL.BORDER_DARK, width: failedOver ? 7 : 4, progress: failedOver ? clamp((t - 0.40) * 3.5) : 0.35, pulsePhase: failedOver ? gt * 1.55 : null, curveY: 35, label: failedOver ? 'FAILOVER ✓' : null });
        rbox(ctx, 1264, 545, 568, 265, { fill: failedOver ? PAL.GREEN_BG : PAL.CARD_DARK, outline: failedOver ? PAL.GREEN : PAL.BORDER_DARK, lineWidth: failedOver ? 4.5 : 3, radius: 22, shadow: true, glow: failedOver ? PAL.GREEN : null });
        pill(ctx, 1298, 578, failedOver ? 'BACKUP #2 — ACTIVE ✓' : 'BACKUP ACCOUNT #2', { bg: failedOver ? PAL.GREEN : PAL.BORDER_DARK, fg: failedOver ? PAL.INK_DARK : PAL.INK_LIGHT });
        drawIcon(ctx, 'check', 1784, 598, 34, failedOver ? PAL.GREEN : PAL.INK_MUTED);
        drawText(ctx, '88% Quota • 200 OK Flowing', 1298, 646, { font: F.H3, fill: failedOver ? PAL.GREEN_SOFT : PAL.INK_SLATE });
        drawProgressBar(ctx, 1298, 712, 500, 26, 0.88, { fill: PAL.GREEN });
        drawText(ctx, 'Same model tier — zero agent interruption!', 1298, 756, { font: F.CAP_B, fill: failedOver ? PAL.INK_LIGHT : PAL.INK_MUTED });
      },
    },
    {
      cameras: [{ t: 0.0, cx: 960, cy: 530, zoom: 1.0 }, { t: 0.5, cx: 950, cy: 535, zoom: 1.04 }, { t: 1.0, cx: 960, cy: 530, zoom: 1.0 }],
      render(ctx, t, gt) {
        drawStudioGridBg(ctx, PAL.AMBER);
        sceneBadge(ctx, 'EXPLICIT ACCOUNT LOCK', 'When You Pin an Account, the Router Honors Your Lock', PAL.AMBER, t * 3.0);

        rbox(ctx, 84, 195, 550, 600, { fill: PAL.CARD_DARK, outline: PAL.AMBER, lineWidth: 4, radius: 22, shadow: true, glow: PAL.AMBER });
        pill(ctx, 120, 228, 'PROJECT ROUTING SETTING', { bg: PAL.AMBER, fg: PAL.INK_DARK });
        drawText(ctx, 'Project: Billing Engine', 120, 294, { font: F.H3, fill: PAL.INK_LIGHT });

        rbox(ctx, 120, 368, 478, 178, { fill: PAL.AMBER_BG, outline: PAL.AMBER, lineWidth: 3.5, radius: 18 });
        drawIcon(ctx, 'lock', 174, 456, 44, PAL.AMBER);
        drawText(ctx, 'PINNED LOCK: ON', 218, 412, { font: F.H3, fill: PAL.AMBER_SOFT });
        drawText(ctx, 'Locked strictly to:\nAetherMind Pro #1', 218, 464, { font: F.BODY_B, fill: PAL.INK_LIGHT, lineHeight: 32 });

        rbox(ctx, 120, 586, 478, 168, { fill: PAL.CARD_DEEP, outline: PAL.BORDER_SUBTLE, lineWidth: 2, radius: 14 });
        drawText(ctx, 'NO SILENT SWITCHING RULE', 146, 612, { font: F.MONO_SM, fill: PAL.AMBER });
        drawText(ctx, 'You always stay in control of\nwhich provider & billing account\nruns sensitive projects.', 146, 650, { font: F.CAP, fill: PAL.INK_SLATE, lineHeight: 28 });

        flowArrow(ctx, 646, 495, 774, 495, { color: PAL.AMBER, width: 6, progress: 1.0, pulsePhase: gt * 1.3 });

        rbox(ctx, 786, 315, 360, 360, { fill: PAL.CARD_DARK_2, outline: PAL.AMBER, lineWidth: 4, radius: 24, shadow: true });
        drawIcon(ctx, 'lock', 966, 396, 52, PAL.AMBER);
        drawText(ctx, 'ROUTER\nPOLICY', 966, 454, { font: F.H2, fill: PAL.INK_LIGHT, align: 'center', lineHeight: 46 });
        pill(ctx, 844, 586, 'LOCK HONORED ✓', { bg: PAL.AMBER, fg: PAL.INK_DARK });

        flowArrow(ctx, 1158, 455, 1326, 315, { color: PAL.AMBER, width: 6.5, progress: 1.0, pulsePhase: gt * 1.4, curveY: -25 });
        rbox(ctx, 1338, 195, 494, 250, { fill: PAL.AMBER_BG, outline: PAL.AMBER, lineWidth: 4.5, radius: 22, shadow: true, glow: PAL.AMBER });
        drawIcon(ctx, 'lock', 1384, 248, 34, PAL.AMBER);
        pill(ctx, 1420, 226, 'PINNED TARGET #1', { bg: PAL.AMBER, fg: PAL.INK_DARK });
        drawText(ctx, 'AetherMind Pro #1', 1372, 294, { font: F.H3, fill: PAL.INK_LIGHT });
        drawText(ctx, '100% of calls stay pinned here', 1372, 354, { font: F.BODY_B, fill: PAL.AMBER_SOFT });
        drawText(ctx, 'Never silently rerouted without permission', 1372, 398, { font: F.CAP, fill: PAL.INK_SLATE, maxWidth: 430 });

        flowArrow(ctx, 1158, 535, 1326, 670, { color: PAL.BORDER_DARK, width: 3.5, progress: 1.0, dashed: true, curveY: 25, label: 'LOCKED OUT' });
        rbox(ctx, 1338, 545, 494, 250, { fill: PAL.CARD_DEEP, outline: PAL.BORDER_DARK, lineWidth: 2.5, radius: 22, alpha: 0.55 });
        pill(ctx, 1372, 578, 'OTHER ACCOUNT #2', { bg: PAL.BORDER_DARK, fg: PAL.INK_SLATE });
        drawText(ctx, 'Veridian API Pool', 1372, 646, { font: F.H3, fill: PAL.INK_SLATE });
        drawText(ctx, 'Skipped — manual lock takes priority', 1372, 706, { font: F.BODY, fill: PAL.INK_MUTED });
      },
    },
    {
      cameras: [{ t: 0.0, cx: 930, cy: 525, zoom: 1.04 }, { t: 0.5, cx: 960, cy: 530, zoom: 1.0 }, { t: 1.0, cx: 990, cy: 525, zoom: 1.03 }],
      render(ctx, t, gt) {
        drawStudioGridBg(ctx, PAL.GREEN);
        sceneBadge(ctx, 'CONTINUOUS THROUGHPUT', 'Parallel Studio Projects Keep Shipping Without Idle Agents', PAL.GREEN, t * 3.0);

        const projs = [
          { name: 'Project Alpha', stage: 'UI Sprint', prog: clamp(0.45 + t * 0.45), col: PAL.CYAN, y: 185 },
          { name: 'Project Beta', stage: 'API Build', prog: clamp(0.32 + t * 0.52), col: PAL.BLUE, y: 405 },
          { name: 'Project Gamma', stage: 'QA Eval', prog: clamp(0.25 + t * 0.62), col: PAL.VIOLET, y: 625 },
        ];
        projs.forEach((p, i) => {
          rbox(ctx, 84, p.y, 440, 178, { fill: PAL.CARD_DARK, outline: p.col, lineWidth: 3.5, radius: 18, shadow: true });
          drawStatusDot(ctx, 120, p.y + 42, PAL.GREEN, gt * 1.4 + i * 0.3, 8);
          drawText(ctx, p.name, 146, p.y + 26, { font: F.H3, fill: PAL.INK_LIGHT, maxWidth: 224 });
          pill(ctx, 382, p.y + 24, p.stage, { bg: p.col, fg: i === 0 ? PAL.INK_DARK : '#FFFFFF', font: F.TINY_B, padX: 12, padY: 6 });
          drawProgressBar(ctx, 114, p.y + 92, 380, 24, p.prog, { fill: p.col });
          drawText(ctx, `SHIPPING: ${Math.round(p.prog * 100)}%`, 114, p.y + 132, { font: F.MONO_SM, fill: PAL.GREEN_SOFT });
          flowArrow(ctx, 536, p.y + 89, 766, 495, { color: p.col, width: 5, progress: 1.0, pulsePhase: gt * 1.35 + i * 0.33, curveY: (i - 1) * -32 });
        });

        rbox(ctx, 778, 285, 360, 420, { fill: PAL.GREEN_BG, outline: PAL.GREEN, lineWidth: 4.5, radius: 24, shadow: true, glow: PAL.GREEN });
        drawText(ctx, 'ROUTER\nMATRIX', 958, 344, { font: F.H2, fill: PAL.INK_LIGHT, align: 'center', lineHeight: 46 });
        drawText(ctx, '99.9%', 958, 466, { font: F.H1, fill: PAL.GREEN, align: 'center' });
        drawText(ctx, 'STUDIO UPTIME', 958, 542, { font: F.MONO_B, fill: PAL.GREEN_SOFT, align: 'center' });
        pill(ctx, 844, 608, '0 IDLE AGENTS', { bg: PAL.GREEN, fg: PAL.INK_DARK });

        const pools = [
          { name: 'Primary Pool A', load: 0.68, col: PAL.TEAL, y: 185 },
          { name: 'Primary Pool B', load: 0.54, col: PAL.BLUE, y: 405 },
          { name: 'Backup Reserve C', load: 0.36, col: PAL.GREEN, y: 625 },
        ];
        pools.forEach((pl, i) => {
          flowArrow(ctx, 1150, 495, 1372, pl.y + 89, { color: pl.col, width: 5, progress: 1.0, pulsePhase: gt * 1.35 + i * 0.33, curveY: (i - 1) * 32 });
          rbox(ctx, 1384, pl.y, 448, 178, { fill: PAL.CARD_DARK_2, outline: pl.col, lineWidth: 3.5, radius: 18, shadow: true });
          drawText(ctx, pl.name, 1418, pl.y + 28, { font: F.H3, fill: PAL.INK_LIGHT });
          drawProgressBar(ctx, 1418, pl.y + 92, 380, 26, pl.load + Math.sin(gt * 3 + i) * 0.04, { fill: pl.col });
          drawText(ctx, `Balanced Load: ${Math.round(pl.load * 100)}% • Healthy`, 1418, pl.y + 134, { font: F.MONO_SM, fill: pl.col });
        });
      },
    },
    {
      cameras: [{ t: 0.0, cx: 960, cy: 530, zoom: 1.03 }, { t: 1.0, cx: 960, cy: 530, zoom: 1.0 }],
      render(ctx, t, gt) {
        drawStudioGridBg(ctx, PAL.CYAN);
        sceneBadge(ctx, 'AIR-TRAFFIC CONTROL', 'How the AI Router Complements Account Pools & Orchestrators', PAL.CYAN, t * 3.0);

        const cols = [
          { badge: 'ACCOUNT POOLS', analogy: 'THE FUEL TANKS', desc: 'Hold your 5h/weekly quotas,\nprepaid credits & monthly caps', col: PAL.GREEN, x: 84, delay: 0.08 },
          { badge: 'ORCHESTRATOR', analogy: 'THE FLIGHT PLAN', desc: 'Splits big product goals into\nparallel specialist tasks', col: PAL.VIOLET, x: 682, delay: 0.22 },
          { badge: 'AI ROUTER', analogy: 'AIR-TRAFFIC CONTROL', desc: 'Routes every AI call safely\nwith live failover & audit logs', col: PAL.CYAN, x: 1280, delay: 0.36, highlight: true },
        ];
        cols.forEach((c, idx) => {
          const vis = easeOutBack(clamp((t - c.delay) * 3.0));
          const dy = (1 - clamp(vis)) * 28;
          rbox(ctx, c.x, 185 + dy, 556, 365, { fill: c.highlight ? PAL.CYAN_BG : PAL.CARD_DARK, outline: c.col, lineWidth: c.highlight ? 5 : 3.5, radius: 22, shadow: true, glow: c.highlight ? PAL.CYAN : null });
          pill(ctx, c.x + 30, 220 + dy, c.badge, { bg: c.col, fg: idx === 1 ? '#FFFFFF' : PAL.INK_DARK });
          drawText(ctx, c.analogy, c.x + 30, 294 + dy, { font: F.H2, fill: PAL.INK_LIGHT });
          drawText(ctx, c.desc, c.x + 30, 376 + dy, { font: F.BODY, fill: PAL.INK_SLATE, lineHeight: 38 });
        });

        rbox(ctx, 84, 588, 1752, 232, { fill: PAL.CARD_DARK_2, outline: PAL.BORDER_DARK, lineWidth: 3, radius: 20, shadow: true });
        pill(ctx, 118, 616, 'LIVE ROUTING TELEMETRY & AUDIT TRAIL', { bg: PAL.BLUE });
        const logs = [
          { txt: '[14:02:11]  Alpha/UI   -> Pro Coder #2    |  410ms  |  $0.04  |  200 OK', col: PAL.GREEN_SOFT, at: 0.25 },
          { txt: '[14:02:12]  Beta/API   -> Failover #2     |  390ms  |  $0.09  |  REROUTED (429 AVOIDED)', col: PAL.CYAN, at: 0.45 },
          { txt: '[14:02:14]  Billing    -> Pinned Acc #1   |  520ms  |  $0.12  |  MANUAL LOCK HONORED', col: PAL.AMBER_SOFT, at: 0.65 },
        ];
        logs.forEach((lg, i) => {
          const vis = clamp((t - lg.at) * 3.5);
          if (vis <= 0.02) return;
          ctx.save();
          ctx.globalAlpha = vis;
          drawText(ctx, lg.txt, 122, 678 + i * 44, { font: F.MONO_SM, fill: lg.col, maxWidth: 1670 });
          ctx.restore();
        });
      },
    },
  ],
};
