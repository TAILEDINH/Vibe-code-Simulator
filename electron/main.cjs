const fs = require('node:fs');
const path = require('node:path');
const {
  app,
  BrowserWindow,
  dialog,
  ipcMain,
  Menu,
  protocol,
  shell,
} = require('electron');

app.setName('Vibe Code Simulator');

function migrateLegacyUserDataIfNeeded() {
  try {
    const newUserData = app.getPath('userData');
    const legacyUserData = path.join(app.getPath('appData'), 'AI Factory Simulator');
    if (
      !legacyUserData ||
      path.resolve(legacyUserData) === path.resolve(newUserData) ||
      !fs.existsSync(legacyUserData)
    ) {
      return;
    }
    const newHasSaves =
      fs.existsSync(path.join(newUserData, 'saves')) ||
      fs.existsSync(path.join(newUserData, 'save_v2.json'));
    if (newHasSaves) return;

    fs.mkdirSync(newUserData, { recursive: true });
    for (const entry of ['saves', 'save_v2.json', 'save_v2.json.bak', 'settings.json']) {
      const src = path.join(legacyUserData, entry);
      const dst = path.join(newUserData, entry);
      if (fs.existsSync(src) && !fs.existsSync(dst)) {
        fs.cpSync(src, dst, { recursive: true });
      }
    }
  } catch (err) {
    console.warn('Legacy userData migration skipped:', err?.message || err);
  }
}

const smokeArgEarly = process.argv.find((a) => a.startsWith('--smoke-test='));
const smokeReportEarly = smokeArgEarly ? smokeArgEarly.slice('--smoke-test='.length) : null;
const perfArgEarly = process.argv.find((a) => a.startsWith('--perf-audit='));
const perfReportEarly = perfArgEarly ? perfArgEarly.slice('--perf-audit='.length) : null;
const physPerfArgEarly = process.argv.find((a) => a.startsWith('--physical-perf-audit='));
const physPerfReportEarly = physPerfArgEarly ? physPerfArgEarly.slice('--physical-perf-audit='.length) : null;
if (process.env.AIFACTORY_USER_DATA_DIR) {
  app.setPath('userData', path.resolve(process.env.AIFACTORY_USER_DATA_DIR));
} else if (smokeReportEarly) {
  app.setPath('userData', path.join(path.dirname(path.resolve(smokeReportEarly)), 'smoke_userdata'));
} else if (perfReportEarly) {
  app.setPath('userData', path.join(path.dirname(path.resolve(perfReportEarly)), 'perf_userdata'));
} else if (physPerfReportEarly) {
  app.setPath('userData', path.join(path.dirname(path.resolve(physPerfReportEarly)), 'phys_perf_userdata'));
} else {
  migrateLegacyUserDataIfNeeded();
}

// Enforce single running instance unless isolated test directory is explicitly requested
const isIsolatedTest = Boolean(process.env.AIFACTORY_USER_DATA_DIR || smokeReportEarly || perfReportEarly || physPerfReportEarly);
const gotLock = isIsolatedTest ? true : app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
  process.exit(0);
}

// Register privileged custom app:// protocol BEFORE app ready so ES modules, WebGL & bundled fonts work cleanly offline
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'app',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
    },
  },
]);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.m4a': 'audio/mp4',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.vtt': 'text/vtt; charset=utf-8',
  '.srt': 'text/plain; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

let mainWindow = null;

function getSaveFilePath() {
  const savesDir = path.join(app.getPath('userData'), 'saves');
  return path.join(savesDir, 'save_v2.json');
}

function readSaveSafe() {
  const savePath = getSaveFilePath();
  const bakPath = `${savePath}.bak`;
  for (const candidate of [savePath, bakPath]) {
    try {
      if (fs.existsSync(candidate)) {
        const raw = fs.readFileSync(candidate, 'utf8');
        if (raw && raw.trim().startsWith('{')) {
          return raw;
        }
      }
    } catch {
      // Fall through to backup or null
    }
  }
  return null;
}

function writeSaveAtomic(jsonString) {
  if (typeof jsonString !== 'string' || !jsonString.trim()) return false;
  try {
    const savePath = getSaveFilePath();
    const savesDir = path.dirname(savePath);
    fs.mkdirSync(savesDir, { recursive: true });
    const tmpPath = `${savePath}.tmp`;
    const bakPath = `${savePath}.bak`;
    fs.writeFileSync(tmpPath, jsonString, 'utf8');
    if (fs.existsSync(savePath)) {
      try {
        fs.copyFileSync(savePath, bakPath);
      } catch {
        // Non-fatal backup failure
      }
    }
    fs.renameSync(tmpPath, savePath);
    return true;
  } catch {
    return false;
  }
}

let asyncWriteQueue = Promise.resolve(true);

function writeSaveAtomicAsync(jsonString) {
  if (typeof jsonString !== 'string' || !jsonString.trim()) {
    return Promise.resolve(false);
  }
  const nextJob = asyncWriteQueue.then(async () => {
    try {
      const savePath = getSaveFilePath();
      const savesDir = path.dirname(savePath);
      await fs.promises.mkdir(savesDir, { recursive: true });
      const tmpPath = `${savePath}.tmp`;
      const bakPath = `${savePath}.bak`;
      await fs.promises.writeFile(tmpPath, jsonString, 'utf8');
      try {
        await fs.promises.copyFile(savePath, bakPath);
      } catch {
        // Non-fatal backup failure or first save
      }
      await fs.promises.rename(tmpPath, savePath);
      return true;
    } catch {
      return false;
    }
  });
  asyncWriteQueue = nextJob.catch(() => false);
  return nextJob;
}

function clearSaveSafe() {
  try {
    const savePath = getSaveFilePath();
    const bakPath = `${savePath}.bak`;
    const tmpPath = `${savePath}.tmp`;
    for (const file of [savePath, bakPath, tmpPath]) {
      if (fs.existsSync(file)) fs.unlinkSync(file);
    }
    return true;
  } catch {
    return false;
  }
}

function registerAppProtocol() {
  const distDir = path.join(app.getAppPath(), 'dist');
  protocol.handle('app', (request) => {
    try {
      const url = new URL(request.url);
      let reqPath = decodeURIComponent(url.pathname);
      if (!reqPath || reqPath === '/') {
        reqPath = '/index.html';
      }
      const relativePath = reqPath.replace(/^\/+/, '');
      const normalized = path.normalize(path.join(distDir, relativePath));
      if (!normalized.startsWith(distDir)) {
        return new Response('Forbidden', { status: 403 });
      }
      const finalPath = fs.existsSync(normalized) && fs.statSync(normalized).isFile()
        ? normalized
        : path.join(distDir, 'index.html');
      const ext = path.extname(finalPath).toLowerCase();
      const contentType = MIME_TYPES[ext] || 'application/octet-stream';
      const stat = fs.statSync(finalPath);
      const totalSize = stat.size;
      const rangeHeader = request.headers.get('range');

      if (rangeHeader && totalSize > 0) {
        const match = /bytes=(\d*)-(\d*)/.exec(rangeHeader);
        if (match) {
          const start = match[1] ? parseInt(match[1], 10) : 0;
          const end = match[2] ? Math.min(totalSize - 1, parseInt(match[2], 10)) : totalSize - 1;
          if (start >= 0 && start <= end && start < totalSize) {
            const chunkSize = end - start + 1;
            const buf = Buffer.alloc(chunkSize);
            const fd = fs.openSync(finalPath, 'r');
            try {
              fs.readSync(fd, buf, 0, chunkSize, start);
            } finally {
              fs.closeSync(fd);
            }
            return new Response(buf, {
              status: 206,
              headers: {
                'Content-Type': contentType,
                'Content-Length': String(chunkSize),
                'Content-Range': `bytes ${start}-${end}/${totalSize}`,
                'Accept-Ranges': 'bytes',
              },
            });
          }
        }
      }

      const data = fs.readFileSync(finalPath);
      return new Response(data, {
        status: 200,
        headers: {
          'Content-Type': contentType,
          'Content-Length': String(totalSize),
          'Accept-Ranges': 'bytes',
        },
      });
    } catch {
      return new Response('Not Found', { status: 404 });
    }
  });
}

function parseSmokeArgs() {
  const smokeArg = process.argv.find((a) => a.startsWith('--smoke-test='));
  const reportPath = smokeArg ? smokeArg.slice('--smoke-test='.length) : null;
  const roomAuditArg = process.argv.find((a) => a.startsWith('--room-audit='));
  const roomAuditDir = roomAuditArg ? roomAuditArg.slice('--room-audit='.length) : null;
  const perfAuditArg = process.argv.find((a) => a.startsWith('--perf-audit='));
  const perfAuditPath = perfAuditArg ? perfAuditArg.slice('--perf-audit='.length) : null;
  const physPerfAuditArg = process.argv.find((a) => a.startsWith('--physical-perf-audit='));
  const physPerfAuditPath = physPerfAuditArg ? physPerfAuditArg.slice('--physical-perf-audit='.length) : null;
  const offline = process.argv.includes('--offline');
  return { reportPath, roomAuditDir, perfAuditPath, physPerfAuditPath, offline };
}

async function runPerfAudit(win, perfAuditPath, offline) {
  const consoleErrors = [];
  win.webContents.on('console-message', (_e, level, message) => {
    if (level >= 3) consoleErrors.push(message);
  });
  if (offline) {
    try {
      win.webContents.debugger.attach('1.3');
      await win.webContents.debugger.sendCommand('Network.enable');
      await win.webContents.debugger.sendCommand('Network.emulateNetworkConditions', {
        offline: true,
        latency: 0,
        downloadThroughput: 0,
        uploadThroughput: 0,
      });
    } catch (err) {
      consoleErrors.push('offline-emulation-error: ' + err.message);
    }
  }

  await new Promise((resolve) => {
    if (!win.webContents.isLoading()) resolve();
    else win.webContents.once('did-finish-load', resolve);
  });
  await new Promise((r) => setTimeout(r, 1200));

  const outDir = path.dirname(path.resolve(perfAuditPath));
  fs.mkdirSync(outDir, { recursive: true });

  const measureHelper = `
    const measureFrames = (frameCount, onTick) => new Promise((resolve) => {
      const deltas = [];
      let prev = performance.now();
      let idx = 0;
      const step = (now) => {
        try {
          if (idx > 0) deltas.push(now - prev);
          prev = now;
          if (onTick) onTick(idx);
          idx += 1;
          if (idx <= frameCount) {
            requestAnimationFrame(step);
          } else {
            const sorted = [...deltas].sort((a, b) => a - b);
            const sum = deltas.reduce((s, x) => s + x, 0);
            const avgMs = deltas.length ? sum / deltas.length : 0;
            const p50Ms = sorted[Math.floor(sorted.length * 0.50)] || 0;
            const p95Ms = sorted[Math.floor(sorted.length * 0.95)] || 0;
            const p99Ms = sorted[Math.floor(sorted.length * 0.99)] || 0;
            const top1PctCount = Math.max(1, Math.ceil(sorted.length * 0.01));
            const worstSlice = sorted.slice(-top1PctCount);
            const worstAvgMs = worstSlice.reduce((s, x) => s + x, 0) / worstSlice.length;
            const mem = performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576 * 10) / 10 : null;
            resolve({
              frames: deltas.length,
              avgMs: Number(avgMs.toFixed(2)),
              avgFps: avgMs > 0 ? Number((1000 / avgMs).toFixed(1)) : 0,
              p50Ms: Number(p50Ms.toFixed(2)),
              p95Ms: Number(p95Ms.toFixed(2)),
              p99Ms: Number(p99Ms.toFixed(2)),
              onePercentLowFps: worstAvgMs > 0 ? Number((1000 / worstAvgMs).toFixed(1)) : 0,
              longFrames33ms: deltas.filter((d) => d > 33.4).length,
              longFrames50ms: deltas.filter((d) => d > 50).length,
              heapUsedMb: mem,
            });
          }
        } catch (err) {
          resolve({ error: err && err.message ? err.message : String(err), frames: deltas.length });
        }
      };
      requestAnimationFrame(step);
    });
  `;

  // 1. Main Menu FPS
  const mainMenuPerf = await win.webContents.executeJavaScript(`
    (async () => {
      ${measureHelper}
      const stats = await measureFrames(120);
      return { screen: 'main_menu', dpr: window.devicePixelRatio, innerW: window.innerWidth, innerH: window.innerHeight, ...stats };
    })();
  `);

  // 2. Enter New Game -> Physical Space FPS
  const physicalPerf = await win.webContents.executeJavaScript(`
    (async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const newBtn = document.querySelector('[data-testid="menu-new-game-btn"]');
      if (newBtn) newBtn.click();
      await wait(250);
      const confirmBtn = document.querySelector('[data-testid="new-game-confirm-btn"]');
      if (confirmBtn) confirmBtn.click();
      await wait(900);
      ${measureHelper}
      const hasPhys = Boolean(document.querySelector('[data-testid="physical-space-25d-canvas"]'));
      const stats = await measureFrames(120);
      return { screen: 'physical_space', hasPhys, ...stats };
    })();
  `);

  // 3. Switch to Virtual Studio -> Product Studio -> Build Studio
  const buildEntry = await win.webContents.executeJavaScript(`
    (async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const vBtn = document.querySelector('[data-testid="space-btn-virtual"]');
      if (vBtn) vBtn.click();
      await wait(450);
      const openInd = document.querySelector('[data-testid="open-industry-software_saas"]') || document.querySelector('[data-testid^="open-industry-"]');
      if (openInd) openInd.click();
      await wait(450);
      const openStudio = document.querySelector('[data-testid="open-product-studio-btn"]') || document.querySelector('[data-testid^="open-studio-"]');
      if (openStudio) openStudio.click();
      await wait(700);
      ${measureHelper}
      const studioIdle = await measureFrames(120);
      const buildBtn = document.querySelector('[data-testid="office-build-mode-btn"]');
      if (buildBtn) buildBtn.click();
      await wait(450);
      const buildIdle = await measureFrames(90);
      return {
        hasVirtualCanvas: Boolean(document.querySelector('[data-testid="virtual-office-25d-canvas"]')),
        hasBuildToolbar: Boolean(document.querySelector('[data-testid="office-build-toolbar"]')),
        studioIdle,
        buildIdle,
      };
    })();
  `);

  // 4. Build Studio Hover Sweep + Wheel Zoom Stress + Alignment Telemetry
  const buildInteraction = await win.webContents.executeJavaScript(`
    (async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const furnNav = document.querySelector('[data-testid="build-nav-furniture"]') || document.querySelector('[data-testid="build-cat-furniture"]');
      if (furnNav) furnNav.click();
      await wait(250);
      const deskItem = document.querySelector('[data-testid="build-item-desk_executive"]') || document.querySelector('[data-testid="build-item-desk_simple"]');
      if (deskItem) deskItem.click();
      await wait(250);

      const canvas = document.querySelector('[data-testid="virtual-office-25d-canvas"]');
      if (!canvas) return { error: 'no_canvas' };
      const rect = canvas.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.56;
      const cy = rect.top + rect.height * 0.48;

      ${measureHelper}
      const hoverSweep = await measureFrames(120, (idx) => {
        const ang = idx * 0.12;
        const mx = cx + Math.cos(ang) * 140;
        const my = cy + Math.sin(ang) * 90;
        canvas.dispatchEvent(new MouseEvent('mousemove', { clientX: mx, clientY: my, bubbles: true }));
      });

      // Position pointer off-center and run 10 wheel zoom-in + 10 wheel zoom-out steps
      const zx = rect.left + rect.width * 0.64;
      const zy = rect.top + rect.height * 0.40;
      canvas.dispatchEvent(new MouseEvent('mousemove', { clientX: zx, clientY: zy, bubbles: true }));
      await wait(120);
      const dbgBefore = window.__virtualOfficeDebug ? window.__virtualOfficeDebug() : null;

      const zoomStats = await measureFrames(90, (idx) => {
        if (idx < 10) {
          canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: -120, deltaMode: 0, clientX: zx, clientY: zy, bubbles: true, cancelable: true }));
        } else if (idx >= 40 && idx < 50) {
          canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: 120, deltaMode: 0, clientX: zx, clientY: zy, bubbles: true, cancelable: true }));
        }
      });
      await wait(220);
      const dbgAfter = window.__virtualOfficeDebug ? window.__virtualOfficeDebug() : null;

      // Zoom in 4 ticks at off-center pointer and measure world coordinate stability
      for (let i = 0; i < 4; i++) {
        canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: -120, deltaMode: 0, clientX: zx, clientY: zy, bubbles: true, cancelable: true }));
      }
      await wait(320);
      const dbgZoomed = window.__virtualOfficeDebug ? window.__virtualOfficeDebug() : null;

      // Single-tick immediate 1st-frame response check
      const zBefore1 = window.__virtualOfficeDebug().camera.zoom;
      canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: -120, deltaMode: 0, clientX: zx, clientY: zy, bubbles: true, cancelable: true }));
      await new Promise((r) => requestAnimationFrame(r));
      const zAfter1Frame = window.__virtualOfficeDebug().camera.zoom;
      await wait(240);

      // Rapid alternating zoom in/out stress test
      const rapidAlternatingStats = await measureFrames(60, (idx) => {
        const dy = idx % 2 === 0 ? -120 : 120;
        canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: dy, deltaMode: 0, clientX: zx, clientY: zy, bubbles: true, cancelable: true }));
      });
      await wait(200);

      // Edge-of-viewport zoom anchor invariance check
      const ex = rect.left + rect.width * 0.85;
      const ey = rect.top + rect.height * 0.24;
      canvas.dispatchEvent(new MouseEvent('mousemove', { clientX: ex, clientY: ey, bubbles: true }));
      await wait(60);
      const edgeBefore = window.__virtualOfficeDebug().pointerGridFloat;
      for (let i = 0; i < 6; i++) {
        canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: -120, deltaMode: 0, clientX: ex, clientY: ey, bubbles: true, cancelable: true }));
      }
      await wait(260);
      const edgeAfter = window.__virtualOfficeDebug().pointerGridFloat;

      // Panned-camera zoom anchor invariance check
      window.dispatchEvent(new CustomEvent('virtual-office-set-camera', { detail: { panX: 110, panY: -70, zoom: 0.62 } }));
      await wait(120);
      const panBefore = window.__virtualOfficeDebug().pointerGridFloat;
      for (let i = 0; i < 5; i++) {
        canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: -120, deltaMode: 0, clientX: ex, clientY: ey, bubbles: true, cancelable: true }));
      }
      await wait(260);
      const panAfter = window.__virtualOfficeDebug().pointerGridFloat;

      return {
        hoverSweep,
        zoomStats,
        rapidAlternatingStats,
        singleTickFirstFrameDelta: zAfter1Frame - zBefore1,
        edgeGridDrift: Math.hypot(edgeAfter.gx - edgeBefore.gx, edgeAfter.gy - edgeBefore.gy),
        panGridDrift: Math.hypot(panAfter.gx - panBefore.gx, panAfter.gy - panBefore.gy),
        dbgBefore,
        dbgAfter,
        dbgZoomed,
      };
    })();
  `);

  // Capture Build Studio alignment & full zoom-range transition screenshots
  const captureShot = async (name) => {
    const png = await win.webContents.capturePage();
    const p = path.join(outDir, name);
    fs.writeFileSync(p, png.toPNG());
    return p;
  };
  await win.webContents.executeJavaScript(`
    window.dispatchEvent(new CustomEvent('virtual-office-set-camera', { detail: { panX: 0, panY: 0, zoom: 0.62 } }));
  `);
  await new Promise((r) => setTimeout(r, 150));
  const shotDesk = await captureShot('build_desk_2x1.png');
  const shotZoomMid = await captureShot('zoom_mid_062.png');

  await win.webContents.executeJavaScript(`
    window.dispatchEvent(new CustomEvent('virtual-office-set-camera', { detail: { panX: 0, panY: 0, zoom: 0.26 } }));
  `);
  await new Promise((r) => setTimeout(r, 180));
  const shotZoomFar = await captureShot('zoom_far_026.png');

  await win.webContents.executeJavaScript(`
    window.dispatchEvent(new CustomEvent('virtual-office-set-camera', { detail: { panX: 0, panY: 0, zoom: 1.30 } }));
  `);
  await new Promise((r) => setTimeout(r, 180));
  const shotZoomIn = await captureShot('zoom_in_130.png');

  await win.webContents.executeJavaScript(`
    window.dispatchEvent(new CustomEvent('virtual-office-set-camera', { detail: { panX: 0, panY: 0, zoom: 2.00 } }));
  `);
  await new Promise((r) => setTimeout(r, 180));
  const shotZoomClose = await captureShot('zoom_close_200.png');

  await win.webContents.executeJavaScript(`
    window.dispatchEvent(new CustomEvent('virtual-office-set-camera', { detail: { panX: 0, panY: 0, zoom: 0.62 } }));
  `);
  await new Promise((r) => setTimeout(r, 150));

  await win.webContents.executeJavaScript(`
    (async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const rotBtn = document.querySelector('[data-testid="build-rotate-btn"]');
      if (rotBtn) rotBtn.click();
      await wait(200);
    })();
  `);
  const shotDeskRot = await captureShot('build_desk_1x2_rot.png');

  await win.webContents.executeJavaScript(`
    (async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const tblItem = document.querySelector('[data-testid="build-item-table_meeting"]');
      if (tblItem) tblItem.click();
      await wait(200);
      const canvas = document.querySelector('[data-testid="virtual-office-25d-canvas"]');
      if (canvas) {
        const rect = canvas.getBoundingClientRect();
        canvas.dispatchEvent(new MouseEvent('mousemove', { clientX: rect.left + rect.width * 0.52, clientY: rect.top + rect.height * 0.50, bubbles: true }));
      }
      await wait(180);
    })();
  `);
  const shotTable = await captureShot('build_table_2x2.png');

  const report = {
    ok: consoleErrors.length === 0 && Boolean(physicalPerf.hasPhys) && Boolean(buildEntry.hasVirtualCanvas),
    consoleErrors,
    mainMenuPerf,
    physicalPerf,
    buildEntry,
    buildInteraction,
    screenshots: { shotDesk, shotDeskRot, shotTable, shotZoomFar, shotZoomMid, shotZoomIn, shotZoomClose },
  };
  fs.writeFileSync(perfAuditPath, JSON.stringify(report, null, 2), 'utf8');
  app.quit();
}

async function runPhysicalPerfAudit(win, physPerfAuditPath, offline) {
  const consoleErrors = [];
  win.webContents.on('console-message', (_e, level, message) => {
    if (level >= 3) consoleErrors.push(message);
  });
  if (offline) {
    try {
      win.webContents.debugger.attach('1.3');
      await win.webContents.debugger.sendCommand('Network.enable');
      await win.webContents.debugger.sendCommand('Network.emulateNetworkConditions', {
        offline: true,
        latency: 0,
        downloadThroughput: 0,
        uploadThroughput: 0,
      });
    } catch (err) {
      consoleErrors.push('offline-emulation-error: ' + err.message);
    }
  }

  // Clear isolated save so New Game starts cleanly every audit run
  clearSaveSafe();

  await new Promise((resolve) => {
    if (!win.webContents.isLoading()) resolve();
    else win.webContents.once('did-finish-load', resolve);
  });
  await new Promise((r) => setTimeout(r, 1200));

  const outDir = path.dirname(path.resolve(physPerfAuditPath));
  const shotsDir = path.join(outDir, 'phys_shots');
  fs.mkdirSync(shotsDir, { recursive: true });
  const prefix = path.basename(physPerfAuditPath, path.extname(physPerfAuditPath));

  const captureShot = async (name) => {
    const png = await win.webContents.capturePage();
    const p = path.join(shotsDir, `${prefix}_${name}.png`);
    fs.writeFileSync(p, png.toPNG());
    return p;
  };

  const measureHelper = `
    const measureFrames = (frameCount, onTick) => new Promise((resolve) => {
      const deltas = [];
      let prev = performance.now();
      let idx = 0;
      const step = (now) => {
        try {
          if (idx > 0) deltas.push(now - prev);
          prev = now;
          if (onTick) onTick(idx);
          idx += 1;
          if (idx <= frameCount) {
            requestAnimationFrame(step);
          } else {
            const sorted = [...deltas].sort((a, b) => a - b);
            const sum = deltas.reduce((s, x) => s + x, 0);
            const avgMs = deltas.length ? sum / deltas.length : 0;
            const p50Ms = sorted[Math.floor(sorted.length * 0.50)] || 0;
            const p95Ms = sorted[Math.floor(sorted.length * 0.95)] || 0;
            const p99Ms = sorted[Math.floor(sorted.length * 0.99)] || 0;
            const top1PctCount = Math.max(1, Math.ceil(sorted.length * 0.01));
            const worstSlice = sorted.slice(-top1PctCount);
            const worstAvgMs = worstSlice.reduce((s, x) => s + x, 0) / worstSlice.length;
            const mem = performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576 * 10) / 10 : null;
            resolve({
              frames: deltas.length,
              avgMs: Number(avgMs.toFixed(2)),
              avgFps: avgMs > 0 ? Number((1000 / avgMs).toFixed(1)) : 0,
              p50Ms: Number(p50Ms.toFixed(2)),
              p95Ms: Number(p95Ms.toFixed(2)),
              p99Ms: Number(p99Ms.toFixed(2)),
              onePercentLowFps: worstAvgMs > 0 ? Number((1000 / worstAvgMs).toFixed(1)) : 0,
              longFrames33ms: deltas.filter((d) => d > 33.4).length,
              longFrames50ms: deltas.filter((d) => d > 50).length,
              heapUsedMb: mem,
            });
          }
        } catch (err) {
          resolve({ error: err && err.message ? err.message : String(err), frames: deltas.length });
        }
      };
      requestAnimationFrame(step);
    });
  `;

  const evalWithTimeout = (stage, code, timeoutMs = 30000) =>
    Promise.race([
      win.webContents.executeJavaScript(code),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error(`[${stage}] executeJavaScript timed out after ${timeoutMs}ms`)), timeoutMs)
      ),
    ]);

  // Enter New Game -> Physical Space
  const enterResult = await evalWithTimeout('enter', `
    (async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const newBtn = document.querySelector('[data-testid="menu-new-game-btn"]');
      if (newBtn) newBtn.click();
      await wait(300);
      const confirmBtn = document.querySelector('[data-testid="new-game-confirm-btn"]');
      if (confirmBtn) confirmBtn.click();
      await wait(1100);
      return {
        hasPhys: Boolean(document.querySelector('[data-testid="physical-space-25d-canvas"]')),
        hasDebug: typeof window.__physicalSpaceDebug === 'function',
        dpr: window.devicePixelRatio,
        innerW: window.innerWidth,
        innerH: window.innerHeight,
      };
    })();
  `);

  console.log('[phys-audit] starting scenarioA');

  // Scenario A: Quiet / Idle + Smooth Drag-Pan
  const scenarioA = await evalWithTimeout('scenarioA', `
    (async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      ${measureHelper}
      const canvas = document.querySelector('[data-testid="physical-space-25d-canvas"]');
      if (!canvas) return { error: 'no_canvas' };
      const rect = canvas.getBoundingClientRect();
      const dbgStart = window.__physicalSpaceDebug ? window.__physicalSpaceDebug() : null;
      const idle = await measureFrames(120);

      // Smooth drag-pan across neighborhood
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      canvas.dispatchEvent(new MouseEvent('mousedown', { clientX: cx, clientY: cy, button: 0, bubbles: true }));
      const panSweep = await measureFrames(120, (idx) => {
        const ang = idx * 0.08;
        const mx = cx + Math.sin(ang) * 180;
        const my = cy + Math.cos(ang) * 110;
        canvas.dispatchEvent(new MouseEvent('mousemove', { clientX: mx, clientY: my, bubbles: true }));
      });
      canvas.dispatchEvent(new MouseEvent('mouseup', { clientX: cx, clientY: cy, button: 0, bubbles: true }));
      await wait(200);
      const dbgEnd = window.__physicalSpaceDebug ? window.__physicalSpaceDebug() : null;
      return { idle, panSweep, dbgStart, dbgEnd };
    })();
  `);

  console.log('[phys-audit] starting scenarioB');

  // Scenario B: Normal Daytime Pan + Continuous Wheel Zoom (0.48x <-> 1.90x)
  const scenarioB = await evalWithTimeout('scenarioB', `
    (async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      ${measureHelper}
      const canvas = document.querySelector('[data-testid="physical-space-25d-canvas"]');
      if (!canvas) return { error: 'no_canvas' };
      const rect = canvas.getBoundingClientRect();
      const zx = rect.left + rect.width * 0.58;
      const zy = rect.top + rect.height * 0.46;
      const dbgBefore = window.__physicalSpaceDebug ? window.__physicalSpaceDebug() : null;

      // Wheel zoom out then zoom in continuously
      const wheelZoom = await measureFrames(60, (idx) => {
        if (idx < 14) {
          canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: 110, deltaMode: 0, clientX: zx, clientY: zy, bubbles: true, cancelable: true }));
        } else if (idx >= 24 && idx < 42) {
          canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: -120, deltaMode: 0, clientX: zx, clientY: zy, bubbles: true, cancelable: true }));
        }
      });
      await wait(150);

      // Rapid alternating zoom + pan
      canvas.dispatchEvent(new MouseEvent('mousedown', { clientX: zx, clientY: zy, button: 0, bubbles: true }));
      const rapidZoomPan = await measureFrames(45, (idx) => {
        const dy = idx % 2 === 0 ? -120 : 120;
        canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: dy, deltaMode: 0, clientX: zx, clientY: zy, bubbles: true, cancelable: true }));
        canvas.dispatchEvent(new MouseEvent('mousemove', { clientX: zx + Math.sin(idx * 0.15) * 90, clientY: zy + Math.cos(idx * 0.15) * 60, bubbles: true }));
      });
      canvas.dispatchEvent(new MouseEvent('mouseup', { clientX: zx, clientY: zy, button: 0, bubbles: true }));
      await wait(200);
      const dbgAfter = window.__physicalSpaceDebug ? window.__physicalSpaceDebug() : null;
      return { wheelZoom, rapidZoomPan, dbgBefore, dbgAfter };
    })();
  `);

  console.log('[phys-audit] starting scenarioC');

  // Scenario C: Busy Neighborhood + Pedestrian Continuity Tracking
  const scenarioC = await evalWithTimeout('scenarioC', `
    (async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      ${measureHelper}
      window.dispatchEvent(new CustomEvent('physical-space-sim-control', {
        detail: { maxPedestrians: 36, maxVehicles: 14, spawnWarmupTicks: 16, simHour: 10.5 }
      }));
      await wait(350);

      const canvas = document.querySelector('[data-testid="physical-space-25d-canvas"]');
      const rect = canvas.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const prevPeds = new Map();
      let backwardSnaps = 0;
      let largeJumps = 0;
      let samples = 0;

      canvas.dispatchEvent(new MouseEvent('mousedown', { clientX: cx, clientY: cy, button: 0, bubbles: true }));
      const busyPerf = await measureFrames(120, (idx) => {
        if (idx % 3 === 0) {
          const mx = cx + Math.sin(idx * 0.09) * 140;
          const my = cy + Math.cos(idx * 0.09) * 85;
          canvas.dispatchEvent(new MouseEvent('mousemove', { clientX: mx, clientY: my, bubbles: true }));
        }
        if (window.__physicalSpaceDebug) {
          const dbg = window.__physicalSpaceDebug();
          samples++;
          for (const p of dbg.pedestrians || []) {
            const pr = prevPeds.get(p.id);
            if (pr) {
              const dx = p.x - pr.x;
              const dy = p.y - pr.y;
              const dist = Math.hypot(dx, dy);
              if (dist > 0.16) largeJumps++;
              const prevDist = Math.hypot(pr.dx, pr.dy);
              if (prevDist > 0.004 && dist > 0.008) {
                const dot = (dx * pr.dx + dy * pr.dy) / (dist * prevDist);
                if (dot < -0.5 && dist > 0.04) backwardSnaps++;
              }
              prevPeds.set(p.id, { x: p.x, y: p.y, dx, dy });
            } else {
              prevPeds.set(p.id, { x: p.x, y: p.y, dx: 0, dy: 0 });
            }
          }
        }
      });
      canvas.dispatchEvent(new MouseEvent('mouseup', { clientX: cx, clientY: cy, button: 0, bubbles: true }));
      const dbgBusyEnd = window.__physicalSpaceDebug ? window.__physicalSpaceDebug() : null;
      return { busyPerf, samples, backwardSnaps, largeJumps, dbgBusyEnd };
    })();
  `);

  console.log('[phys-audit] starting scenarioD');

  // Scenario D: Extended Run & Leak Check (2 chunks x 180 frames)
  const scenarioD = await evalWithTimeout('scenarioD', `
    (async () => {
      ${measureHelper}
      const chunk1 = await measureFrames(180);
      const chunk2 = await measureFrames(180);
      return {
        chunk1,
        chunk2,
        heapDeltaMb: (chunk1.heapUsedMb !== null && chunk2.heapUsedMb !== null)
          ? Number((chunk2.heapUsedMb - chunk1.heapUsedMb).toFixed(2))
          : null,
      };
    })();
  `);

  console.log('[phys-audit] starting scenarioE');

  // Scenario E: Full 24h Day / Evening / Night / Dawn Cycle
  const scenarioE = await evalWithTimeout('scenarioE', `
    (async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const phases = [];
      for (const hour of [10.0, 19.5, 23.25, 2.5, 7.25, 10.5]) {
        window.dispatchEvent(new CustomEvent('physical-space-sim-control', {
          detail: { simHour: hour, spawnWarmupTicks: 10 }
        }));
        await wait(120);
        const dbg = window.__physicalSpaceDebug ? window.__physicalSpaceDebug() : null;
        phases.push({
          hour,
          dailyPhase: dbg ? dbg.dailyPhase : null,
          pedCount: dbg ? dbg.counts.pedestrians : null,
          vehCount: dbg ? dbg.counts.vehicles : null,
          valid: dbg ? dbg.validation.valid : null,
        });
      }
      return { phases };
    })();
  `);

  console.log('[phys-audit] starting scenarioF & screenshots');

  // Scenario F: Save & Load Check
  const saveCheck = await evalWithTimeout('scenarioF', `
    (async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      window.dispatchEvent(new CustomEvent('aifactory-save-now'));
      await wait(450);
      return { localStorageKeys: Object.keys(localStorage).length };
    })();
  `);
  const savedFileExists = Boolean(readSaveSafe());

  // Visual Evidence Screenshots captured at end (matching proven runPerfAudit pattern)
  await evalWithTimeout('shots', `
    window.dispatchEvent(new CustomEvent('physical-space-set-camera', { detail: { panX: 0, panY: 0, zoom: 0.98 } }));
  `);
  await new Promise((r) => setTimeout(r, 150));
  const shotDefault = await captureShot('default');

  await evalWithTimeout('shots', `
    window.dispatchEvent(new CustomEvent('physical-space-set-camera', { detail: { panX: 160, panY: -90, zoom: 0.98 } }));
  `);
  await new Promise((r) => setTimeout(r, 150));
  const shotPanned = await captureShot('panned');

  await evalWithTimeout('shots', `
    window.dispatchEvent(new CustomEvent('physical-space-set-camera', { detail: { panX: 0, panY: 0, zoom: 0.50 } }));
  `);
  await new Promise((r) => setTimeout(r, 150));
  const shotZoomOut = await captureShot('zoom_out');

  await evalWithTimeout('shots', `
    window.dispatchEvent(new CustomEvent('physical-space-set-camera', { detail: { panX: 0, panY: 0, zoom: 1.65 } }));
  `);
  await new Promise((r) => setTimeout(r, 150));
  const shotZoomIn = await captureShot('zoom_in');

  await evalWithTimeout('shots', `
    window.dispatchEvent(new CustomEvent('physical-space-set-camera', { detail: { panX: 0, panY: 0, zoom: 0.98 } }));
  `);
  await new Promise((r) => setTimeout(r, 150));
  const shotBusy1 = await captureShot('busy_1');
  await new Promise((r) => setTimeout(r, 400));
  const shotBusy2 = await captureShot('busy_2');
  await new Promise((r) => setTimeout(r, 400));
  const shotBusy3 = await captureShot('busy_3');

  const report = {
    ok: consoleErrors.length === 0 && Boolean(enterResult.hasPhys),
    consoleErrors,
    enterResult,
    scenarioA,
    scenarioB,
    scenarioC,
    scenarioD,
    scenarioE,
    scenarioF: { ...saveCheck, savedFileExists },
    screenshots: { shotDefault, shotPanned, shotZoomOut, shotZoomIn, shotBusy1, shotBusy2, shotBusy3 },
  };
  fs.writeFileSync(physPerfAuditPath, JSON.stringify(report, null, 2), 'utf8');
  app.quit();
}

async function runRoomAuditGallery(win, roomAuditDir, offline) {
  const consoleErrors = [];
  win.webContents.on('console-message', (_e, level, message) => {
    if (level >= 3) consoleErrors.push(message);
  });
  if (offline) {
    try {
      win.webContents.debugger.attach('1.3');
      await win.webContents.debugger.sendCommand('Network.enable');
      await win.webContents.debugger.sendCommand('Network.emulateNetworkConditions', {
        offline: true,
        latency: 0,
        downloadThroughput: 0,
        uploadThroughput: 0,
      });
    } catch (err) {
      consoleErrors.push('offline-emulation-error: ' + err.message);
    }
  }
  await new Promise((resolve) => {
    if (!win.webContents.isLoading()) resolve();
    else win.webContents.once('did-finish-load', resolve);
  });
  await new Promise((r) => setTimeout(r, 1400));
  fs.mkdirSync(roomAuditDir, { recursive: true });

  const results = [];
  const snap = async (filename, jsCall) => {
    const meta = await win.webContents.executeJavaScript(jsCall);
    await new Promise((r) => setTimeout(r, 450));
    const img = await win.webContents.capturePage();
    const outPath = path.join(roomAuditDir, filename);
    fs.writeFileSync(outPath, img.toPNG());
    results.push({ filename, outPath, meta });
  };

  // 1. Tiny Rented Room (Stage 0 Physical) - normal & debug
  await snap('01_tiny_rented_room.png', "window.__roomAuditDriver.setPhysicalStage('stage_0_rented_room', false)");
  await snap('01_tiny_rented_room_debug.png', "window.__roomAuditDriver.setPhysicalStage('stage_0_rented_room', true)");

  // 2. Personal Home Office (Stage 1 Physical) - normal & debug
  await snap('02_personal_home_office.png', "window.__roomAuditDriver.setPhysicalStage('stage_1_improved_workspace', false)");
  await snap('02_personal_home_office_debug.png', "window.__roomAuditDriver.setPhysicalStage('stage_1_improved_workspace', true)");

  // 3. Small Shared Office (Virtual Starter HQ + Stage 3 Physical) - normal & debug
  await snap('03_small_shared_office.png', 'window.__roomAuditDriver.showStarterStudio(false)');
  await snap('03_small_shared_office_debug.png', 'window.__roomAuditDriver.showStarterStudio(true)');
  await snap('03b_physical_shared_studio.png', "window.__roomAuditDriver.setPhysicalStage('stage_3_startup_studio', false)");

  // 4. Director's Office (tpl_executive_suite)
  await snap('04_directors_office.png', "window.__roomAuditDriver.showcaseTemplate('tpl_executive_suite', false)");
  await snap('04_directors_office_debug.png', "window.__roomAuditDriver.showcaseTemplate('tpl_executive_suite', true)");

  // 5. Engineering Department (tpl_small_dev + tpl_open_plan_eng)
  await snap('05_engineering_dept.png', "window.__roomAuditDriver.showcaseTemplate('tpl_small_dev', false)");
  await snap('05_engineering_dept_debug.png', "window.__roomAuditDriver.showcaseTemplate('tpl_small_dev', true)");
  await snap('05b_open_plan_eng.png', "window.__roomAuditDriver.showcaseTemplate('tpl_open_plan_eng', false)");

  // 6. Design Department (tpl_creative_studio)
  await snap('06_design_dept.png', "window.__roomAuditDriver.showcaseTemplate('tpl_creative_studio', false)");
  await snap('06_design_dept_debug.png', "window.__roomAuditDriver.showcaseTemplate('tpl_creative_studio', true)");

  // 7. Meeting Room (tpl_meeting_room)
  await snap('07_meeting_room.png', "window.__roomAuditDriver.showcaseTemplate('tpl_meeting_room', false)");
  await snap('07_meeting_room_debug.png', "window.__roomAuditDriver.showcaseTemplate('tpl_meeting_room', true)");

  // 8. QA Testing Laboratory (tpl_qa_lab)
  await snap('08_qa_lab.png', "window.__roomAuditDriver.showcaseTemplate('tpl_qa_lab', false)");
  await snap('08_qa_lab_debug.png', "window.__roomAuditDriver.showcaseTemplate('tpl_qa_lab', true)");

  // 9. Comprehensive Spatial Calibration Showcase (All chair orientations, books on desk & shelf, sofa+table, meeting table, robot)
  await snap('09_spatial_all_orientations.png', 'window.__roomAuditDriver.showcaseSpatialAllOrientations(false)');
  await snap('09_spatial_all_orientations_debug.png', 'window.__roomAuditDriver.showcaseSpatialAllOrientations(true)');

  const allValid = results.every((r) => !r.meta || r.meta.isValid !== false);
  const report = {
    ok: consoleErrors.length === 0 && allValid,
    consoleErrors,
    totalScreenshots: results.length,
    results,
  };
  fs.writeFileSync(path.join(roomAuditDir, 'room_audit_report.json'), JSON.stringify(report, null, 2), 'utf8');
  app.quit();
}

async function runAutomatedSmokeTest(win, reportPath, offline) {
  const consoleErrors = [];
  win.webContents.on('console-message', (_e, level, message) => {
    if (level >= 3) {
      consoleErrors.push(message);
    }
  });

  if (offline) {
    try {
      win.webContents.debugger.attach('1.3');
      await win.webContents.debugger.sendCommand('Network.enable');
      await win.webContents.debugger.sendCommand('Network.emulateNetworkConditions', {
        offline: true,
        latency: 0,
        downloadThroughput: 0,
        uploadThroughput: 0,
      });
    } catch (err) {
      consoleErrors.push(`offline-emulation-error: ${err.message}`);
    }
  }

  await new Promise((resolve) => {
    if (!win.webContents.isLoading()) resolve();
    else win.webContents.once('did-finish-load', resolve);
  });

  // Give 2.5D Kenney sprites + React splash a moment to settle
  await new Promise((r) => setTimeout(r, 1500));

  // Step A: Physical Space 2.5D Stage 0 check & screenshot
  const spaceChecks = await win.webContents.executeJavaScript(`
    (async () => {
      const pBtn = document.querySelector('[data-testid="space-btn-physical"]');
      const vBtn = document.querySelector('[data-testid="space-btn-virtual"]');
      const badge = document.querySelector('[data-testid="active-map-badge"]');
      const physCanvas = document.querySelector('[data-testid="physical-space-25d-canvas"]');
      const pRect = physCanvas ? physCanvas.getBoundingClientRect() : null;
      let physNonEmptyPixels = false;
      if (physCanvas && typeof physCanvas.getContext === 'function') {
        const ctx = physCanvas.getContext('2d');
        if (ctx) {
          const sample = ctx.getImageData(Math.floor(physCanvas.width / 2), Math.floor(physCanvas.height / 2), 16, 16).data;
          physNonEmptyPixels = Array.from(sample).some((v) => v !== 0);
        }
      }
      const hasPhysicalStage0 = Boolean(
        pBtn &&
          pBtn.getAttribute('aria-pressed') === 'true' &&
          badge &&
          (badge.textContent || '').includes('0')
      );
      return {
        hasPhysicalStage0,
        hasPhysical25DCanvas: Boolean(pRect && pRect.width > 600 && pRect.height > 300),
        physNonEmptyPixels,
        physicalCanvasW: pRect ? Math.round(pRect.width) : 0,
        physicalCanvasH: pRect ? Math.round(pRect.height) : 0,
        physicalBadgeText: badge ? badge.textContent : null,
        hasVirtualBtn: Boolean(vBtn),
      };
    })();
  `);

  fs.mkdirSync(path.dirname(reportPath), { recursive: true });
  const physicalPng = await win.webContents.capturePage();
  const physicalScreenshotPath = `${reportPath}.physical_25d.png`;
  fs.writeFileSync(physicalScreenshotPath, physicalPng.toPNG());

  // Step B: AI Factory Root (Level 1) + 5s real-time 1x clock check
  const aiRootChecks = await win.webContents.executeJavaScript(`
    (async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const parseClockMinutes = () => {
        const clockEl = document.querySelector('[data-testid="hud-clock-time"]');
        const text = (clockEl && clockEl.textContent) || document.body.innerText || '';
        const m = text.match(/(\\d{2}):(\\d{2})/);
        if (!m) return null;
        return parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
      };
      const startClockMin = parseClockMinutes();
      await wait(5050);
      const endClockMin = parseClockMinutes();
      const clockAdvanceMin =
        startClockMin !== null && endClockMin !== null
          ? (endClockMin - startClockMin + 1440) % 1440
          : -1;

      const vBtn = document.querySelector('[data-testid="space-btn-virtual"]');
      if (vBtn) vBtn.click();
      await wait(500);

      // If resuming from a saved Product Studio view, click Root breadcrumb to inspect Level 1 Root
      if (!document.querySelector('[data-testid="ai-factory-root-view"]')) {
        const rootCrumb = document.querySelector('[data-testid="hierarchy-breadcrumb-root"]');
        if (rootCrumb) {
          rootCrumb.click();
          await wait(350);
        }
      }

      const switchedToVirtualStudio = Boolean(
        vBtn && vBtn.getAttribute('aria-pressed') === 'true'
      );
      const hasAiFactoryRoot = Boolean(document.querySelector('[data-testid="ai-factory-root-view"]'));
      const hasBreadcrumbs = Boolean(document.querySelector('[data-testid="factory-hierarchy-breadcrumbs"]'));

      return {
        clockAdvanceMin,
        switchedToVirtualStudio,
        hasAiFactoryRoot,
        hasBreadcrumbs,
      };
    })();
  `);

  const aiRootPng = await win.webContents.capturePage();
  const aiRootScreenshotPath = `${reportPath}.ai_factory_root.png`;
  fs.writeFileSync(aiRootScreenshotPath, aiRootPng.toPNG());

  // Step C: Drill down Root -> Industry Division -> Product Studio 2.5D
  const virtualSwitchResult = await win.webContents.executeJavaScript(`
    (async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const openIndBtn = document.querySelector('[data-testid="open-industry-software_saas"]') ||
        document.querySelector('[data-testid^="open-industry-"]');
      if (openIndBtn) openIndBtn.click();
      await wait(450);

      const hasIndustryView = Boolean(document.querySelector('[data-testid="ai-factory-industry-view"]'));
      const openStudioBtn =
        document.querySelector('[data-testid="open-product-studio-btn"]') ||
        document.querySelector('[data-testid^="open-studio-"]');
      if (openStudioBtn) openStudioBtn.click();
      await wait(700);

      const badge = document.querySelector('[data-testid="active-map-badge"]');
      const canvas25d = document.querySelector('[data-testid="virtual-office-25d-canvas"]');
      const cRect = canvas25d ? canvas25d.getBoundingClientRect() : null;
      const hasVirtual25DCanvas = Boolean(cRect && cRect.width > 600 && cRect.height > 300);

      return {
        clockAdvanceMin: ${aiRootChecks.clockAdvanceMin},
        switchedToVirtualStudio: ${aiRootChecks.switchedToVirtualStudio},
        hasIndustryView,
        virtualBadgeText: badge ? badge.textContent : null,
        hasVirtual25DCanvas,
        virtualCanvasW: cRect ? Math.round(cRect.width) : 0,
        virtualCanvasH: cRect ? Math.round(cRect.height) : 0,
      };
    })();
  `);

  const virtualOffice25dPng = await win.webContents.capturePage();
  const virtualScreenshotPath = `${reportPath}.product_studio_25d.png`;
  fs.writeFileSync(virtualScreenshotPath, virtualOffice25dPng.toPNG());

  // Open 2.5D Build Mode, verify 13 construction categories + Furniture strip, capture Build Mode screenshot
  const virtualBuildResult = await win.webContents.executeJavaScript(`
    (async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const buildBtn = document.querySelector('[data-testid="office-build-mode-btn"]');
      if (buildBtn) buildBtn.click();
      await wait(450);
      const toolbar = document.querySelector('[data-testid="office-build-toolbar"]');
      const catButtons = document.querySelectorAll('[data-testid^="build-cat-"]');
      const furnitureBtn = document.querySelector('[data-testid="build-cat-furniture"]');
      if (furnitureBtn) furnitureBtn.click();
      await wait(250);
      const deskCard = document.querySelector('[data-testid="build-item-desk_simple"]');
      return {
        hasBuildToolbar: Boolean(toolbar),
        buildCategoryCount: catButtons.length,
        hasDeskCatalogItem: Boolean(deskCard),
      };
    })();
  `);

  const virtualOfficeBuildPng = await win.webContents.capturePage();
  const virtualBuildScreenshotPath = `${reportPath}.product_studio_build.png`;
  fs.writeFileSync(virtualBuildScreenshotPath, virtualOfficeBuildPng.toPNG());

  // Open AI Company Group Chat drawer, verify Intelligence Sidebar panels, and capture company_chat.png
  const companyChatOpenResult = await win.webContents.executeJavaScript(`
    (async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      if (document.querySelector('[data-testid="office-build-toolbar"]')) {
        const buildToggle = document.querySelector('[data-testid="office-build-mode-btn"]');
        if (buildToggle) buildToggle.click();
        await wait(300);
      }
      const openChatBtn = document.querySelector('[data-testid="open-company-chat-btn"]');
      if (openChatBtn) openChatBtn.click();
      await wait(450);
      const drawer = document.querySelector('[data-testid="company-chat-drawer"]');
      const hasBusiness = Boolean(document.querySelector('[data-testid="chat-sidebar-business"]'));
      const hasOverview = Boolean(document.querySelector('[data-testid="chat-sidebar-overview"]'));
      const hasIssues = Boolean(document.querySelector('[data-testid="chat-sidebar-issues"]'));
      const hasProposals = Boolean(document.querySelector('[data-testid="chat-sidebar-proposals"]'));
      return {
        hasDrawer: Boolean(drawer),
        hasAllSidebarPanels: hasBusiness && hasOverview && hasIssues && hasProposals,
        hasBusiness,
        hasOverview,
        hasIssues,
        hasProposals,
      };
    })();
  `);

  const companyChatPng = await win.webContents.capturePage();
  const companyChatScreenshotPath = `${reportPath}.company_chat.png`;
  fs.writeFileSync(companyChatScreenshotPath, companyChatPng.toPNG());

  const companyChatInteraction = await win.webContents.executeJavaScript(`
    (async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const ta = document.querySelector('[data-testid="company-chat-input"]');
      if (ta) {
        const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set;
        setter.call(ta, 'Prioritize the mobile navigation');
        ta.dispatchEvent(new Event('input', { bubbles: true }));
      }
      await wait(120);
      const sendBtn = document.querySelector('[data-testid="company-chat-send-btn"]');
      if (sendBtn) sendBtn.click();
      await wait(500);
      const bossCount = document.querySelectorAll('[data-testid="chat-msg-boss_instruction"]').length;
      const totalMsgs = document.querySelectorAll('[data-testid^="chat-msg-"]').length;
      const closeBtn = document.querySelector('[data-testid="close-company-chat-btn"]');
      if (closeBtn) closeBtn.click();
      await wait(300);
      window.dispatchEvent(new Event('beforeunload'));
      await wait(250);
      let persistedCount = 0;
      try {
        const raw = window.desktopStorage && window.desktopStorage.readSave();
        if (raw) {
          const parsed = JSON.parse(raw);
          const groups = parsed && parsed.companyChat && parsed.companyChat.messagesByGroup ? Object.values(parsed.companyChat.messagesByGroup) : [];
          for (const g of groups) {
            if (Array.isArray(g)) persistedCount += g.length;
          }
        }
      } catch (_e) {}
      return {
        bossMessageSent: bossCount >= 1,
        agentReplied: totalMsgs >= 2,
        totalMsgs,
        companyChatPersistedCount: persistedCount,
      };
    })();
  `);

  const companyChatChecks = {
    ...companyChatOpenResult,
    ...companyChatInteraction,
  };

  // Switch back to Physical Studio (also exits Build Mode) before testing HUD panels & Academy video
  await win.webContents.executeJavaScript(`
    (async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const pBtn = document.querySelector('[data-testid="space-btn-physical"]');
      if (pBtn) pBtn.click();
      await wait(350);
    })();
  `);

  const domChecks = await win.webContents.executeJavaScript(`
    (async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const clickByText = (substr) => {
        const btns = Array.from(document.querySelectorAll('button'));
        const target = btns.find(
          (b) =>
            !(b.dataset && b.dataset.testid && b.dataset.testid.startsWith('space-btn-')) &&
            (b.textContent || '').includes(substr)
        );
        if (target) target.click();
        return Boolean(target);
      };

      const initialUrl = window.location.href;
      const fontsReady = await document.fonts.ready.then(() => ({
        count: document.fonts.size,
        beVietnamLoaded: Array.from(document.fonts).some((f) => f.family.includes('Be Vietnam Pro') && f.status === 'loaded'),
        monoLoaded: Array.from(document.fonts).some((f) => f.family.includes('JetBrains Mono') && f.status === 'loaded'),
      }));
      const canvas = document.querySelector('canvas');
      const canvasRect = canvas ? canvas.getBoundingClientRect() : null;
      const hasDesktopStorage = Boolean(window.desktopStorage && window.desktopInfo?.isElectron);
      const savePath = window.desktopStorage ? window.desktopStorage.getSavePath() : '';

      const rawBefore = window.desktopStorage?.readSave() ?? null;
      const moneyBefore = rawBefore ? JSON.parse(rawBefore).money : null;

      // Work shift
      const openedWork = clickByText('Công việc');
      await wait(350);
      const didShift1 = clickByText('Làm việc (');
      await wait(450);
      clickByText('Đóng');
      await wait(250);

      // Development panel
      const openedDev = clickByText('Phát triển');
      await wait(400);
      const devTextBefore = document.body.innerText;
      const hasDashboardHeader =
        devTextBefore.includes('Tiến độ Tổng thể Dự án') ||
        devTextBefore.includes('Overall Project Completion') ||
        devTextBefore.includes('Phát triển');
      clickByText('Đóng');
      await wait(250);

      // Studio Infrastructure (Physical + Virtual Studio tabs)
      const openedStudio = clickByText('Xưởng');
      await wait(350);
      const studioText = document.body.innerText;
      const hasWorldStageRoadmap =
        studioText.includes('Stage 0/7') &&
        (studioText.includes('Phòng Trọ Nhỏ') || studioText.includes('Lộ trình Mở rộng'));
      const clickedVirtualStudioTab = clickByText('Xưởng Ảo');
      await wait(250);
      const hasVirtualStudioTab =
        document.body.innerText.includes('Virtual') ||
        document.body.innerText.includes('Phòng ban') ||
        document.body.innerText.includes('Command');
      clickByText('Đóng');
      await wait(250);

      // AI Agents horizontal strips (zero-scrollbar single row for <= 5 accounts)
      const openedAi = clickByText('AI Agents');
      await wait(350);
      const hasProviderStoreSections =
        document.body.innerText.includes('Gói Thuê bao Tháng Cố định') &&
        document.body.innerText.includes('API Pay-As-You-Go');
      if (!document.querySelector('[data-testid="horizontal-model-strip"]')) {
        clickByText('Đăng ký Tháng');
        await wait(350);
      }
      const pStrip = document.querySelector('[data-testid="horizontal-provider-strip"]');
      const aStrip = document.querySelector('[data-testid="horizontal-account-strip"]');
      const aStripStyle = aStrip ? window.getComputedStyle(aStrip) : null;
      const mStrip = document.querySelector('[data-testid="horizontal-model-strip"]');
      const accountChips = aStrip
        ? Array.from(aStrip.querySelectorAll('[data-testid^="account-chip-"]')).map((el) =>
            Math.round(el.getBoundingClientRect().top)
          )
        : [];
      const singleRowAccounts =
        accountChips.length <= 1 || accountChips.every((y) => Math.abs(y - accountChips[0]) <= 3);
      const noHorizontalScrollbar = aStrip
        ? accountChips.length > 5 ||
          (aStripStyle &&
            aStripStyle.overflowX === 'visible' &&
            aStrip.scrollWidth <= aStrip.clientWidth + 2)
        : false;
      const hasCompactHorizontalBars = Boolean(
        pStrip &&
          aStrip &&
          aStripStyle &&
          noHorizontalScrollbar &&
          singleRowAccounts &&
          mStrip
      );
      const infoBtn = document.querySelector(
        '[data-testid^="compact-model-chip-"] button[aria-label]'
      );
      if (infoBtn) infoBtn.click();
      await wait(200);
      const hasModelDetailDrawer = Boolean(
        document.querySelector('[data-testid="model-detail-drawer"]')
      );
      clickByText('Đóng');
      await wait(250);

      // Academy: 5 academies, hidden AI 8-level tree on hub, Level 1 video + subtitles
      const openedAcademy = clickByText('Đào tạo');
      await wait(450);
      const hasLearningHub = Boolean(document.querySelector('[data-testid="learning-hub"]'));
      const hasFiveAcademies = ['design', 'technical', 'product', 'business', 'ai'].every(
        (trackId) => Boolean(document.querySelector('[data-testid="academy-track-' + trackId + '"]'))
      );
      const hasAiTreeHiddenOnHub = !document.querySelector(
        '[data-testid="ai-8level-discovery-map"]'
      );
      const aiOpenBtn = document.querySelector(
        '[data-testid="academy-track-ai"] button'
      );
      if (aiOpenBtn) aiOpenBtn.click();
      await wait(350);
      const hasAiTreeInsideAiTrack = Boolean(
        document.querySelector('[data-testid="ai-8level-discovery-map"]')
      );
      const firstAiLevelBtn = document.querySelector(
        '[data-testid="ai-8level-discovery-map"] button'
      );
      if (firstAiLevelBtn) firstAiLevelBtn.click();
      await wait(350);
      clickByText('1. Video');
      await wait(350);

      // Check redesigned video player, wide dimensions, playback speed & dynamic kinetic subtitles
      const videoPlayerEl = document.querySelector('[data-testid="academy-video-player"]');
      const vid = document.querySelector('[data-testid="lesson-video-element"]');
      let embeddedVideoWidth = 0;
      let videoReadyState = 0;
      let videoDuration = 0;
      let videoPlayed = false;
      let enWordCount = 0;
      let kineticWordCount = 0;
      let subtitleSwitchedToVi = false;
      let speedChanged = false;
      if (vid) {
        vid.muted = true;
        for (let i = 0; i < 25; i += 1) {
          if (vid.readyState >= 1) break;
          await wait(150);
        }
        embeddedVideoWidth = Math.round(vid.getBoundingClientRect().width);
        videoReadyState = vid.readyState;
        videoDuration = Number.isFinite(vid.duration) ? Math.round(vid.duration * 10) / 10 : 0;
        const playToggle = document.querySelector('[data-testid="video-play-toggle"]');
        if (playToggle) playToggle.click();
        await wait(650);
        videoPlayed = !vid.paused || vid.currentTime > 0;
        const subEnBtn = document.querySelector('[data-testid="subtitle-btn-en"]');
        const subViBtn = document.querySelector('[data-testid="subtitle-btn-vi"]');
        if (subEnBtn) subEnBtn.click();
        await wait(240);
        const enOverlay = document.querySelector('[data-testid="kinetic-subtitle-overlay"][data-sub-lang="en"]');
        enWordCount = enOverlay ? enOverlay.querySelectorAll('.kinetic-word').length : 0;
        if (subViBtn) subViBtn.click();
        await wait(240);
        const viOverlay = document.querySelector('[data-testid="kinetic-subtitle-overlay"][data-sub-lang="vi"]');
        kineticWordCount = viOverlay ? viOverlay.querySelectorAll('.kinetic-word').length : 0;
        subtitleSwitchedToVi = Boolean(viOverlay && kineticWordCount >= 3);
        const speedBtn = document.querySelector('[data-testid="video-speed-btn"]');
        if (speedBtn) {
          const beforeSpd = (speedBtn.textContent || '').trim();
          speedBtn.click();
          await wait(120);
          speedChanged = (speedBtn.textContent || '').trim() !== beforeSpd;
        }
      }

      const rawAfter = window.desktopStorage?.readSave() ?? null;
      const parsedAfter = rawAfter ? JSON.parse(rawAfter) : null;
      const moneyAfter = parsedAfter ? parsedAfter.money : null;
      const totalJobsAfter = parsedAfter ? parsedAfter.totalJobsCompleted : null;

      return {
        initialUrl,
        title: document.title,
        fontsReady,
        canvasSize: canvasRect ? { width: Math.round(canvasRect.width), height: Math.round(canvasRect.height) } : null,
        hasDesktopStorage,
        savePath,
        moneyBefore,
        moneyAfter,
        totalJobsAfter,
        openedWork,
        didShift1,
        openedDev,
        hasDashboardHeader,
        openedStudio,
        hasWorldStageRoadmap,
        clickedVirtualStudioTab,
        hasVirtualStudioTab,
        openedAi,
        hasProviderStoreSections,
        hasCompactHorizontalBars,
        noHorizontalScrollbar,
        accountCount: accountChips.length,
        hasModelDetailDrawer,
        openedAcademy,
        hasLearningHub,
        hasFiveAcademies,
        hasAiTreeHiddenOnHub,
        hasAiTreeInsideAiTrack,
        hasVideoPlayer: Boolean(videoPlayerEl),
        embeddedVideoWidth,
        videoReadyState,
        videoDuration,
        videoPlayed,
        enWordCount,
        kineticWordCount,
        subtitleSwitchedToVi,
        speedChanged,
      };
    })();
  `);

  const academyPng = await win.webContents.capturePage();
  const academyScreenshotPath = `${reportPath}.academy_video.png`;
  fs.writeFileSync(academyScreenshotPath, academyPng.toPNG());

  // Enter Theater Mode & capture screenshot, then exit cleanly and verify exercise flow
  const theaterEnterChecks = await win.webContents.executeJavaScript(`
    (async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const tBtn = document.querySelector('[data-testid="video-theater-toggle"]');
      const shell = document.querySelector('[data-testid="academy-video-player"]');
      const vid = document.querySelector('[data-testid="lesson-video-element"]');
      if (tBtn) tBtn.click();
      await wait(350);
      const enteredTheaterMode = Boolean(shell && shell.getAttribute('data-theater') === 'true');
      const theaterVideoWidth = vid ? Math.round(vid.getBoundingClientRect().width) : 0;
      return { enteredTheaterMode, theaterVideoWidth };
    })();
  `);

  const theaterPng = await win.webContents.capturePage();
  const theaterScreenshotPath = `${reportPath}.theater.png`;
  fs.writeFileSync(theaterScreenshotPath, theaterPng.toPNG());

  // Exit Theater Mode, navigate to Exercise Step 5 -> Answer -> Step 6 Summary -> Clean Return to Course
  const postVideoChecks = await win.webContents.executeJavaScript(`
    (async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const clickByText = (substr) => {
        const btns = Array.from(document.querySelectorAll('button'));
        const target = btns.find(
          (b) =>
            !(b.dataset && b.dataset.testid && b.dataset.testid.startsWith('space-btn-')) &&
            (b.textContent || '').includes(substr)
        );
        if (target) target.click();
        return Boolean(target);
      };
      const tBtn = document.querySelector('[data-testid="video-theater-toggle"]');
      const shell = document.querySelector('[data-testid="academy-video-player"]');
      if (tBtn) tBtn.click();
      await wait(250);
      const exitedTheaterCleanly = Boolean(shell && shell.getAttribute('data-theater') === 'false');
      const exBtn = document.querySelector('[data-testid="video-continue-exercise-btn"]');
      if (exBtn) exBtn.click();
      await wait(250);
      const reachedExerciseFromVideo =
        document.body.innerText.includes('Thử thách') ||
        document.body.innerText.includes('Challenge') ||
        document.body.innerText.includes('Kiểm tra') ||
        document.body.innerText.includes('Submit');
      clickByText('2. Minh họa');
      await wait(300);
      const t = document.body.innerText;
      const hasInteractiveDemoControls =
        (t.includes('Phụ đề') || t.includes('Captions')) &&
        (t.includes('Bản chép lời') || t.includes('Transcript'));

      // Jump to Step 5, select first option, submit answer, advance to Step 6 Summary
      const step5Btn = document.querySelector('[data-testid="academy-step-5"]');
      if (step5Btn) step5Btn.click();
      await wait(250);
      const firstOption = document.querySelector('.selectable-card');
      if (firstOption) firstOption.click();
      await wait(150);
      const submitBtn = document.querySelector('[data-testid="academy-submit-answer-btn"]');
      if (submitBtn) submitBtn.click();
      await wait(250);
      const gotoSummaryBtn =
        document.querySelector('[data-testid="academy-goto-summary-btn"]') ||
        document.querySelector('[data-testid="academy-step-6"]');
      if (gotoSummaryBtn) gotoSummaryBtn.click();
      await wait(300);
      const hasStep6Summary = Boolean(
        document.querySelector('[data-testid="academy-lesson-complete-summary"]')
      );
      const hasBreadcrumbsBar = Boolean(
        document.querySelector('[data-testid="academy-breadcrumbs"]')
      );
      const hasReturnCourseBtn = Boolean(
        document.querySelector('[data-testid="academy-return-course-btn"]')
      );
      return {
        exitedTheaterCleanly,
        reachedExerciseFromVideo,
        hasInteractiveDemoControls,
        hasStep6Summary,
        hasBreadcrumbsBar,
        hasReturnCourseBtn,
      };
    })();
  `);

  const academyCompletePng = await win.webContents.capturePage();
  const academyCompleteScreenshotPath = `${reportPath}.academy_complete.png`;
  fs.writeFileSync(academyCompleteScreenshotPath, academyCompletePng.toPNG());

  // Click Return to Course Overview and verify exit out of Step 6 summary works cleanly
  const academyReturnChecks = await win.webContents.executeJavaScript(`
    (async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const retBtn = document.querySelector('[data-testid="academy-return-course-btn"]');
      if (retBtn) retBtn.click();
      await wait(300);
      const summaryDismissed = !document.querySelector('[data-testid="academy-lesson-complete-summary"]');
      const returnedToCourseOverview = Boolean(
        document.querySelector('[data-testid="ai-8level-discovery-map"]') ||
        document.querySelector('[data-testid="academy-crumb-track"]')
      );
      return { summaryDismissed, returnedToCourseOverview };
    })();
  `);

  const theaterExpanded =
    theaterEnterChecks.theaterVideoWidth > domChecks.embeddedVideoWidth;

  await win.webContents.executeJavaScript("window.dispatchEvent(new Event('beforeunload'));");
  await new Promise((r) => setTimeout(r, 250));

  const report = {
    ok:
      consoleErrors.length === 0 &&
      Boolean(spaceChecks.hasPhysicalStage0) &&
      Boolean(spaceChecks.hasPhysical25DCanvas) &&
      Boolean(spaceChecks.physNonEmptyPixels) &&
      Boolean(aiRootChecks.switchedToVirtualStudio) &&
      Boolean(aiRootChecks.hasAiFactoryRoot) &&
      Boolean(aiRootChecks.hasBreadcrumbs) &&
      Boolean(virtualSwitchResult.hasIndustryView) &&
      Boolean(virtualSwitchResult.hasVirtual25DCanvas) &&
      virtualSwitchResult.clockAdvanceMin >= 4 &&
      virtualSwitchResult.clockAdvanceMin <= 6 &&
      Boolean(virtualBuildResult.hasBuildToolbar) &&
      virtualBuildResult.buildCategoryCount === 13 &&
      Boolean(virtualBuildResult.hasDeskCatalogItem) &&
      Boolean(companyChatChecks.hasDrawer) &&
      Boolean(companyChatChecks.hasAllSidebarPanels) &&
      Boolean(companyChatChecks.bossMessageSent) &&
      Boolean(companyChatChecks.agentReplied) &&
      companyChatChecks.companyChatPersistedCount >= 2 &&
      Boolean(domChecks.hasDesktopStorage) &&
      Boolean(domChecks.hasWorldStageRoadmap) &&
      Boolean(domChecks.hasCompactHorizontalBars) &&
      Boolean(domChecks.noHorizontalScrollbar) &&
      Boolean(domChecks.hasModelDetailDrawer) &&
      Boolean(domChecks.hasFiveAcademies) &&
      Boolean(domChecks.hasAiTreeHiddenOnHub) &&
      Boolean(domChecks.hasAiTreeInsideAiTrack) &&
      Boolean(domChecks.hasVideoPlayer) &&
      domChecks.embeddedVideoWidth >= 700 &&
      domChecks.videoReadyState >= 1 &&
      domChecks.videoDuration > 18 &&
      Boolean(domChecks.videoPlayed) &&
      domChecks.enWordCount >= 3 &&
      domChecks.kineticWordCount >= 3 &&
      Boolean(domChecks.subtitleSwitchedToVi) &&
      Boolean(domChecks.speedChanged) &&
      Boolean(theaterEnterChecks.enteredTheaterMode) &&
      Boolean(theaterExpanded) &&
      Boolean(postVideoChecks.exitedTheaterCleanly) &&
      Boolean(postVideoChecks.reachedExerciseFromVideo) &&
      Boolean(postVideoChecks.hasInteractiveDemoControls) &&
      Boolean(postVideoChecks.hasStep6Summary) &&
      Boolean(postVideoChecks.hasBreadcrumbsBar) &&
      Boolean(postVideoChecks.hasReturnCourseBtn) &&
      Boolean(academyReturnChecks.summaryDismissed) &&
      Boolean(academyReturnChecks.returnedToCourseOverview),
    offlineEmulated: offline,
    consoleErrors,
    saveFileExists: fs.existsSync(getSaveFilePath()),
    saveFilePath: getSaveFilePath(),
    screenshots: {
      physical25D: physicalScreenshotPath,
      aiFactoryRoot: aiRootScreenshotPath,
      productStudio25D: virtualScreenshotPath,
      productStudioBuild: virtualBuildScreenshotPath,
      companyChat: companyChatScreenshotPath,
      academyComplete: academyCompleteScreenshotPath,
      academyVideo: academyScreenshotPath,
      theater: theaterScreenshotPath,
    },
    spaceChecks,
    aiRootChecks,
    virtualSwitchResult,
    virtualBuildResult,
    companyChatChecks,
    theaterChecks: {
      ...theaterEnterChecks,
      theaterExpanded,
    },
    postVideoChecks,
    academyReturnChecks,
    domChecks,
  };
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2), 'utf8');
  app.quit();
}

function readStartupSettings() {
  try {
    const raw = readJsonFileSafe(getSettingsFilePath(), false);
    if (raw) return JSON.parse(raw);
  } catch {
    // Use defaults
  }
  return null;
}

function createMainWindow() {
  const startupSettings = readStartupSettings();
  const isDarkTheme =
    startupSettings?.uiTheme === 'dark' ||
    startupSettings?.uiTheme === 'cyber_soft_layers';
  let initialWidth = 1366;
  let initialHeight = 860;
  const resMatch = /^(\d+)x(\d+)$/.exec(String(startupSettings?.resolution || ''));
  if (resMatch) {
    initialWidth = Math.max(1024, Math.min(3840, parseInt(resMatch[1], 10)));
    initialHeight = Math.max(680, Math.min(2160, parseInt(resMatch[2], 10)));
  }

  const iconPath = path.join(app.getAppPath(), 'build', 'icon.ico');
  const win = new BrowserWindow({
    width: initialWidth,
    height: initialHeight,
    minWidth: 1024,
    minHeight: 680,
    title: 'Vibe Code Simulator',
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    backgroundColor: isDarkTheme ? '#0D1524' : '#F3E9D4',
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
      devTools: Boolean(process.env.AIFACTORY_DEV_URL || process.env.AIFACTORY_DEV_TOOLS === '1'),
    },
  });

  if (
    startupSettings?.windowMode === 'fullscreen' ||
    startupSettings?.windowMode === 'borderless'
  ) {
    win.setFullScreen(true);
  }

  Menu.setApplicationMenu(null);

  // Desktop-game native context menu: ONLY allow Edit menu in editable text inputs or explicit selections
  win.webContents.on('context-menu', (_event, params) => {
    if (params.isEditable) {
      const editMenu = Menu.buildFromTemplate([
        { role: 'undo', enabled: params.editFlags.canUndo },
        { role: 'redo', enabled: params.editFlags.canRedo },
        { type: 'separator' },
        { role: 'cut', enabled: params.editFlags.canCut },
        { role: 'copy', enabled: params.editFlags.canCopy },
        { role: 'paste', enabled: params.editFlags.canPaste },
        { role: 'selectAll', enabled: params.editFlags.canSelectAll },
      ]);
      editMenu.popup({ window: win });
    } else if (params.selectionText && params.selectionText.trim().length > 0) {
      const copyMenu = Menu.buildFromTemplate([
        { role: 'copy', enabled: params.editFlags.canCopy },
      ]);
      copyMenu.popup({ window: win });
    }
  });

  // Desktop-game keyboard policy: block browser zoom/navigation/release-reload, allow F11 fullscreen
  const allowDevShortcuts = Boolean(
    process.env.AIFACTORY_DEV_URL || process.env.AIFACTORY_DEV_TOOLS === '1'
  );
  win.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return;
    const keyLower = (input.key || '').toLowerCase();
    const ctrlOrMeta = input.control || input.meta;

    if (input.key === 'F11') {
      event.preventDefault();
      win.setFullScreen(!win.isFullScreen());
      return;
    }

    if (ctrlOrMeta && (keyLower === '+' || keyLower === '-' || keyLower === '=' || keyLower === '0')) {
      event.preventDefault();
      return;
    }

    if (input.alt && (input.key === 'ArrowLeft' || input.key === 'ArrowRight')) {
      event.preventDefault();
      return;
    }

    if (!allowDevShortcuts) {
      if (
        input.key === 'F5' ||
        input.key === 'F12' ||
        (ctrlOrMeta && keyLower === 'r') ||
        (ctrlOrMeta && input.shift && keyLower === 'i')
      ) {
        event.preventDefault();
      }
    }
  });

  win.webContents.setVisualZoomLevelLimits(1, 1).catch(() => {});

  let shown = false;
  const revealWindow = () => {
    if (!shown && !win.isDestroyed()) {
      shown = true;
      win.show();
    }
  };
  win.once('ready-to-show', revealWindow);
  setTimeout(revealWindow, 2500);

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  win.webContents.on('will-navigate', (event, targetUrl) => {
    const devUrl = process.env.AIFACTORY_DEV_URL;
    const isAllowed =
      targetUrl.startsWith('app://aifactory/') ||
      (devUrl && targetUrl.startsWith(devUrl));
    if (!isAllowed) {
      event.preventDefault();
    }
  });

  win.webContents.on('did-fail-load', (_event, errorCode, errorDescription) => {
    dialog.showErrorBox(
      'Vibe Code Simulator — Load Error',
      `Failed to load packaged application resources (${errorCode}): ${errorDescription}`
    );
  });

  win.webContents.on('render-process-gone', (_event, details) => {
    const choice = dialog.showMessageBoxSync(win, {
      type: 'error',
      buttons: ['Reload Application', 'Exit'],
      defaultId: 0,
      title: 'Vibe Code Simulator',
      message: 'The application renderer encountered an unexpected error.',
      detail: `Reason: ${details.reason}. Your saved studio data remains safe on disk.`,
    });
    if (choice === 0) win.reload();
    else app.quit();
  });

  const hasRoomAudit = process.argv.some((a) => a.startsWith('--room-audit='));
  const devUrl = process.env.AIFACTORY_DEV_URL;
  if (devUrl) {
    win.loadURL(devUrl + (hasRoomAudit ? '?roomAudit=1' : ''));
  } else {
    win.loadURL('app://aifactory/index.html' + (hasRoomAudit ? '?roomAudit=1' : ''));
  }

  mainWindow = win;
  return win;
}

app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  }
});

function getSettingsFilePath() {
  return path.join(app.getPath('userData'), 'settings.json');
}

function getSlotsDir() {
  return path.join(app.getPath('userData'), 'saves', 'slots');
}

function getSlotIndexFilePath() {
  return path.join(app.getPath('userData'), 'saves', 'index.json');
}

function sanitizeElectronSlotId(slotId) {
  return String(slotId || '').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64) || 'slot_default';
}

function writeFileAtomicSync(targetPath, content) {
  if (typeof content !== 'string' || !content.trim()) return false;
  try {
    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
    const tmpPath = `${targetPath}.tmp`;
    const bakPath = `${targetPath}.bak`;
    fs.writeFileSync(tmpPath, content, 'utf8');
    if (fs.existsSync(targetPath)) {
      try {
        fs.copyFileSync(targetPath, bakPath);
      } catch {
        // Non-fatal backup failure
      }
    }
    fs.renameSync(tmpPath, targetPath);
    return true;
  } catch {
    return false;
  }
}

function readJsonFileSafe(targetPath, preferBackup = false) {
  const bakPath = `${targetPath}.bak`;
  const candidates = preferBackup ? [bakPath] : [targetPath, bakPath];
  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate)) {
        const raw = fs.readFileSync(candidate, 'utf8');
        if (raw && raw.trim().startsWith('{')) return raw;
      }
    } catch {
      // Try next candidate
    }
  }
  return null;
}

app.whenReady().then(() => {
  registerAppProtocol();

  ipcMain.on('storage:read', (event) => {
    event.returnValue = readSaveSafe();
  });
  ipcMain.on('storage:write', (event, jsonString) => {
    event.returnValue = writeSaveAtomic(jsonString);
  });
  ipcMain.handle('storage:write-async', (_event, jsonString) => {
    return writeSaveAtomicAsync(jsonString);
  });
  ipcMain.on('storage:clear', (event) => {
    event.returnValue = clearSaveSafe();
  });
  ipcMain.on('storage:path', (event) => {
    event.returnValue = getSaveFilePath();
  });

  // Multi-slot atomic save IPC
  ipcMain.on('slots:read-index', (event) => {
    event.returnValue = readJsonFileSafe(getSlotIndexFilePath(), false);
  });
  ipcMain.on('slots:write-index', (event, json) => {
    event.returnValue = writeFileAtomicSync(getSlotIndexFilePath(), json);
  });
  ipcMain.on('slots:read-slot', (event, slotId) => {
    const file = path.join(getSlotsDir(), `${sanitizeElectronSlotId(slotId)}.json`);
    event.returnValue = readJsonFileSafe(file, false);
  });
  ipcMain.on('slots:read-slot-backup', (event, slotId) => {
    const file = path.join(getSlotsDir(), `${sanitizeElectronSlotId(slotId)}.json`);
    event.returnValue = readJsonFileSafe(file, true);
  });
  ipcMain.on('slots:write-slot', (event, slotId, json) => {
    const file = path.join(getSlotsDir(), `${sanitizeElectronSlotId(slotId)}.json`);
    event.returnValue = writeFileAtomicSync(file, json);
  });
  ipcMain.handle('slots:write-slot-async', async (_event, slotId, json) => {
    const file = path.join(getSlotsDir(), `${sanitizeElectronSlotId(slotId)}.json`);
    return writeFileAtomicSync(file, json);
  });
  ipcMain.on('slots:delete-slot', (event, slotId) => {
    try {
      const base = path.join(getSlotsDir(), `${sanitizeElectronSlotId(slotId)}.json`);
      for (const f of [base, `${base}.bak`, `${base}.tmp`]) {
        if (fs.existsSync(f)) fs.unlinkSync(f);
      }
      event.returnValue = true;
    } catch {
      event.returnValue = false;
    }
  });
  ipcMain.handle('slots:export-dialog', async (_event, defaultFileName, jsonContent) => {
    try {
      const res = await dialog.showSaveDialog(mainWindow || undefined, {
        title: 'Export Vibe Code Simulator Save',
        defaultPath: path.join(app.getPath('documents'), String(defaultFileName || 'vibe-code-simulator-save.aifs.json')),
        filters: [{ name: 'Vibe Code Simulator Save (*.aifs.json, *.json)', extensions: ['json'] }],
      });
      if (res.canceled || !res.filePath) return { ok: false, canceled: true };
      fs.writeFileSync(res.filePath, String(jsonContent || ''), 'utf8');
      return { ok: true, filePath: res.filePath };
    } catch (err) {
      return { ok: false, error: err?.message || String(err) };
    }
  });
  ipcMain.handle('slots:import-dialog', async () => {
    try {
      const res = await dialog.showOpenDialog(mainWindow || undefined, {
        title: 'Import Vibe Code Simulator Save',
        properties: ['openFile'],
        filters: [{ name: 'Vibe Code Simulator Save (*.aifs.json, *.json)', extensions: ['json'] }],
      });
      if (res.canceled || !res.filePaths || res.filePaths.length === 0) {
        return { ok: false, canceled: true };
      }
      const chosen = res.filePaths[0];
      const stat = fs.statSync(chosen);
      if (stat.size > 15 * 1024 * 1024) {
        return { ok: false, error: 'Selected file exceeds maximum save size (15 MB).' };
      }
      const content = fs.readFileSync(chosen, 'utf8');
      return { ok: true, fileName: path.basename(chosen), content };
    } catch (err) {
      return { ok: false, error: err?.message || String(err) };
    }
  });

  // Independent Settings persistence, Display configuration & Quit IPC
  ipcMain.on('settings:read', (event) => {
    event.returnValue = readJsonFileSafe(getSettingsFilePath(), false);
  });
  ipcMain.on('settings:write', (event, json) => {
    event.returnValue = writeFileAtomicSync(getSettingsFilePath(), json);
  });
  ipcMain.handle('window:apply-display', async (_event, opts) => {
    if (!mainWindow || mainWindow.isDestroyed()) return { ok: false };
    try {
      const mode = opts?.windowMode || 'windowed';
      if (mode === 'fullscreen' || mode === 'borderless') {
        mainWindow.setFullScreen(true);
      } else {
        if (mainWindow.isFullScreen()) mainWindow.setFullScreen(false);
        const resStr = String(opts?.resolution || 'auto');
        const m = /^(\d+)x(\d+)$/.exec(resStr);
        if (m) {
          const rw = Math.max(1024, Math.min(3840, parseInt(m[1], 10)));
          const rh = Math.max(680, Math.min(2160, parseInt(m[2], 10)));
          mainWindow.setSize(rw, rh, true);
          mainWindow.center();
        }
      }
      return { ok: true };
    } catch {
      return { ok: false };
    }
  });
  ipcMain.on('app:quit', () => {
    app.quit();
  });

  const win = createMainWindow();
  const { reportPath, roomAuditDir, perfAuditPath, physPerfAuditPath, offline } = parseSmokeArgs();
  if (physPerfAuditPath) {
    runPhysicalPerfAudit(win, physPerfAuditPath, offline).catch((err) => {
      try {
        fs.mkdirSync(path.dirname(physPerfAuditPath), { recursive: true });
        fs.writeFileSync(
          physPerfAuditPath,
          JSON.stringify({ ok: false, error: err?.message || String(err) }, null, 2)
        );
      } catch {
        // Ignore
      }
      app.quit();
    });
  } else if (perfAuditPath) {
    runPerfAudit(win, perfAuditPath, offline).catch((err) => {
      try {
        fs.mkdirSync(path.dirname(perfAuditPath), { recursive: true });
        fs.writeFileSync(
          perfAuditPath,
          JSON.stringify({ ok: false, error: err?.message || String(err) }, null, 2)
        );
      } catch {
        // Ignore
      }
      app.quit();
    });
  } else if (roomAuditDir) {
    runRoomAuditGallery(win, roomAuditDir, offline).catch((err) => {
      try {
        fs.mkdirSync(roomAuditDir, { recursive: true });
        fs.writeFileSync(
          path.join(roomAuditDir, 'room_audit_report.json'),
          JSON.stringify({ ok: false, error: err?.message || String(err) }, null, 2)
        );
      } catch {
        // Ignore
      }
      app.quit();
    });
  } else if (reportPath) {
    runAutomatedSmokeTest(win, reportPath, offline).catch((err) => {
      try {
        fs.writeFileSync(
          reportPath,
          JSON.stringify({ ok: false, error: err?.message || String(err) }, null, 2)
        );
      } catch {
        // Ignore
      }
      app.quit();
    });
  }
});

let quittingAfterFlush = false;
app.on('before-quit', (event) => {
  if (quittingAfterFlush) return;
  event.preventDefault();
  quittingAfterFlush = true;
  Promise.race([
    asyncWriteQueue.catch(() => false),
    new Promise((resolve) => setTimeout(resolve, 1500)),
  ]).finally(() => {
    app.quit();
  });
});

app.on('window-all-closed', () => {
  app.quit();
});
