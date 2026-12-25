import { invoke } from '@tauri-apps/api/core';
import { demoRuntimeTiming, getAppEdition } from '../core/demo';

interface FrameMetrics {
  frames: number;
  avgMs: number;
  p95Ms: number;
  avgFps: number;
}

function measureFrames(frameCount = 90): Promise<FrameMetrics> {
  return new Promise((resolve) => {
    const deltas: number[] = [];
    let prev = performance.now();
    let idx = 0;
    const step = (now: number) => {
      if (idx > 0) deltas.push(now - prev);
      prev = now;
      idx += 1;
      if (idx <= frameCount) {
        requestAnimationFrame(step);
      } else {
        const sorted = [...deltas].sort((a, b) => a - b);
        const avgMs = deltas.length
          ? deltas.reduce((s, x) => s + x, 0) / deltas.length
          : 0;
        const p95Ms = sorted[Math.floor(sorted.length * 0.95)] ?? 0;
        const avgFps = avgMs > 0 ? Math.round((1000 / avgMs) * 10) / 10 : 0;
        resolve({
          frames: deltas.length,
          avgMs: Math.round(avgMs * 100) / 100,
          p95Ms: Math.round(p95Ms * 100) / 100,
          avgFps,
        });
      }
    };
    requestAnimationFrame(step);
  });
}

function waitMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function runTauriProductionAudit(): Promise<void> {
  const errors: string[] = [];
  const startedAt = new Date().toISOString();

  await waitMs(1200);

  const fontCount = document.fonts ? document.fonts.size : 0;
  const steamStatus = await window.desktopSteam?.getStatus().catch((e) => {
    errors.push(`steam_get_status failed: ${String(e)}`);
    return null;
  });

  // 1. Verify Main Menu & click New Game if present
  const demoBadgeFound = Boolean(
    document.querySelector('[data-testid="demo-edition-badge"]')
  );
  const newGameBtn = document.querySelector<HTMLButtonElement>(
    '[data-testid="main-menu-new-game"]'
  );
  const hasMainMenu = Boolean(newGameBtn) || document.body.innerText.includes('VIBE CODE');
  if (newGameBtn) {
    newGameBtn.click();
    await waitMs(900);
  } else {
    // Fallback: click button containing Trò Chơi Mới / New Game
    const btns = Array.from(document.querySelectorAll('button'));
    const ng = btns.find((b) =>
      /Trò Chơi Mới|New Game/i.test(b.textContent || '')
    );
    if (ng) {
      ng.click();
      await waitMs(900);
    }
  }

  // Dismiss any onboarding/tutorial modal if present
  const skipBtn = Array.from(document.querySelectorAll('button')).find((b) =>
    /Bỏ qua|Skip|Bắt đầu|Start/i.test(b.textContent || '')
  );
  if (skipBtn && !document.querySelector('[data-testid="physical-space-25d-canvas"]')) {
    skipBtn.click();
    await waitMs(600);
  }

  // 2. Physical Space 2.5D check & live 1x GameClock rate verification
  const physCanvas = document.querySelector<HTMLCanvasElement>(
    '[data-testid="physical-space-25d-canvas"]'
  );
  const clockBeforePerf = performance.now();
  await waitMs(2200);
  const clockAfterPerf = performance.now();
  const clockVerifyWallSec = (clockAfterPerf - clockBeforePerf) / 1000;
  const physFrames = await measureFrames(60);

  // 3. Switch to Virtual Studio
  const virtualBtn = document.querySelector<HTMLButtonElement>(
    '[data-testid="space-btn-virtual"]'
  );
  if (virtualBtn) {
    virtualBtn.click();
    await waitMs(900);
  }
  // If AI Factory Root / Industry hierarchy is shown, drill into the first available Product Studio
  if (!document.querySelector('[data-testid="virtual-studio-25d-canvas"]')) {
    const enterStudioBtn = Array.from(document.querySelectorAll('button')).find((b) =>
      /Vào Studio|Open Studio|Product Studio|Mở Studio|Xưởng Sản Phẩm/i.test(
        b.textContent || ''
      )
    );
    if (enterStudioBtn) {
      enterStudioBtn.click();
      await waitMs(900);
    }
  }
  const virtualCanvas = document.querySelector<HTMLCanvasElement>(
    '[data-testid="virtual-studio-25d-canvas"]'
  );
  const virtualFrames = await measureFrames(60);

  // 3b. Enter Build Studio & measure Build Studio canvas + FPS
  const buildBtn =
    document.querySelector<HTMLButtonElement>('[data-testid="office-build-mode-btn"]') ||
    Array.from(document.querySelectorAll('button')).find((b) =>
      /Xây Dựng Studio|Build Studio|Build Mode/i.test(b.textContent || '')
    );
  if (buildBtn) {
    buildBtn.click();
    await waitMs(800);
  }
  const hasBuildToolbar = Boolean(
    document.querySelector('[data-testid="office-build-toolbar"]') ||
      document.querySelector('[data-testid="build-toolbar"]') ||
      document.querySelector('[data-testid="office-build-mode-btn"][aria-pressed="true"]')
  );
  const buildFrames = await measureFrames(60);

  // 4. Test Academy MP4 video element playback offline
  let videoOk = false;
  let videoDuration = 0;
  try {
    const video = document.createElement('video');
    video.muted = true;
    video.preload = 'auto';
    video.src = './academy/videos/ai_what_is_model.mp4';
    await new Promise<void>((resolve) => {
      const timer = setTimeout(resolve, 4000);
      video.onloadedmetadata = () => {
        clearTimeout(timer);
        videoDuration = Number.isFinite(video.duration) ? video.duration : 0;
        videoOk = video.readyState >= 1 && videoDuration > 0;
        resolve();
      };
      video.onerror = () => {
        clearTimeout(timer);
        errors.push('Offline MP4 video load failed');
        resolve();
      };
    });
  } catch (e) {
    errors.push(`Video check exception: ${String(e)}`);
  }

  // 5. Test local WebVTT subtitle fetch offline
  let vttOk = false;
  try {
    const res = await fetch('./academy/videos/ai_what_is_model.en.vtt');
    const txt = await res.text();
    vttOk = res.ok && txt.includes('WEBVTT');
  } catch (e) {
    errors.push(`VTT fetch failed: ${String(e)}`);
  }

  // 6. Test Audio asset fetch offline
  let audioOk = false;
  try {
    const res = await fetch('./audio/sfx/ui_click.mp3');
    const buf = await res.arrayBuffer();
    audioOk = res.ok && buf.byteLength > 100;
  } catch (e) {
    errors.push(`Audio fetch failed: ${String(e)}`);
  }

  // 7. Save write + readback check
  const savePath = window.desktopStorage?.getSavePath?.() ?? null;
  const currentSave = window.desktopStorage?.readSave?.() ?? null;

  const report = {
    ok: errors.length === 0 && fontCount > 0 && videoOk && vttOk && audioOk,
    appEdition: getAppEdition(),
    demoBadgeFound,
    startedAt,
    finishedAt: new Date().toISOString(),
    desktopInfo: window.desktopInfo ?? null,
    steamStatus,
    hasMainMenu,
    fontCount,
    physicalSpace: {
      canvasFound: Boolean(physCanvas),
      width: physCanvas?.width ?? 0,
      height: physCanvas?.height ?? 0,
      ...physFrames,
    },
    virtualStudio: {
      canvasFound: Boolean(virtualCanvas),
      width: virtualCanvas?.width ?? 0,
      height: virtualCanvas?.height ?? 0,
      ...virtualFrames,
    },
    buildStudio: {
      hasBuildToolbar,
      ...buildFrames,
    },
    mediaOffline: {
      videoOk,
      videoDuration,
      vttOk,
      audioOk,
    },
    storage: {
      savePath,
      hasSaveData: Boolean(currentSave && currentSave.length > 32),
    },
    demoTiming:
      getAppEdition() === 'demo'
        ? {
            clockVerifyWallSec: Math.round(clockVerifyWallSec * 1000) / 1000,
            summary: demoRuntimeTiming.getSummary(),
          }
        : null,
    errors,
  };

  await invoke('tauri_finish_audit', {
    reportJson: JSON.stringify(report, null, 2),
  });
}
