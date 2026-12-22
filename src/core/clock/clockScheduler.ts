export type ClockTickListener = (realNowMs: number) => void;

/**
 * High-resolution pulse cadence (20 Hz / 50 ms) for the single authoritative GameClock scheduler.
 * Using a 50 ms Worker-backed pulse with a real-time elapsed accumulator ensures:
 * - 1x advances +1 displayed minute every ~1000 ms
 * - 2x advances +1 displayed minute every ~500 ms (never jumping +2m at once)
 * - 4x advances +1 displayed minute every ~250 ms (never jumping +4m at once)
 * - Background/Tauri webviews remain immune to rAF suspension and timer drift.
 */
export const CLOCK_PULSE_INTERVAL_MS = 50;

/** Macro 1-second cadence for ambient world spawn/despawn lifecycle hooks. */
export const CLOCK_MACRO_INTERVAL_MS = 1000;

const WORKER_SCRIPT = `
let timerId = null;
self.onmessage = function(e) {
  if (e.data && e.data.cmd === 'start') {
    if (timerId !== null) clearInterval(timerId);
    const intervalMs = Math.max(16, Number(e.data.intervalMs) || 50);
    timerId = setInterval(function() {
      self.postMessage({ type: 'tick', at: Date.now() });
    }, intervalMs);
  } else if (e.data && e.data.cmd === 'stop') {
    if (timerId !== null) {
      clearInterval(timerId);
      timerId = null;
    }
  }
};
`;

/**
 * Single authoritative high-resolution Web Worker scheduler driving the GameClock.
 * Falls back cleanly to a single interval timer in environments without Web Workers.
 * Also exposes a throttled 1-second macro subscription on the same single scheduler
 * for ambient world spawners so only ONE active scheduler ever exists.
 */
class GameClockScheduler {
  private readonly listeners = new Set<ClockTickListener>();
  private readonly macroListeners = new Set<ClockTickListener>();
  private worker: Worker | null = null;
  private workerBlobUrl: string | null = null;
  private fallbackTimerId: ReturnType<typeof setInterval> | null = null;
  private active = false;
  private lastMacroDispatchMs = 0;

  subscribe(listener: ClockTickListener): () => void {
    this.listeners.add(listener);
    if (!this.active) {
      this.start();
    }
    return () => {
      this.listeners.delete(listener);
      if (this.listeners.size === 0 && this.macroListeners.size === 0) {
        this.stop();
      }
    };
  }

  /**
   * Subscribes to a 1 Hz (~1000 ms) macro heartbeat driven by the same single
   * authoritative scheduler (no second timer or Web Worker created).
   */
  subscribeMacro1Hz(listener: ClockTickListener): () => void {
    this.macroListeners.add(listener);
    if (!this.active) {
      this.start();
    }
    return () => {
      this.macroListeners.delete(listener);
      if (this.listeners.size === 0 && this.macroListeners.size === 0) {
        this.stop();
      }
    };
  }

  getActiveSchedulerCount(): number {
    return this.active ? 1 : 0;
  }

  getSubscriberCount(): number {
    return this.listeners.size + this.macroListeners.size;
  }

  private dispatchTick(): void {
    const now = Date.now();
    for (const listener of Array.from(this.listeners)) {
      listener(now);
    }
    if (
      this.macroListeners.size > 0 &&
      (this.lastMacroDispatchMs === 0 || now - this.lastMacroDispatchMs >= CLOCK_MACRO_INTERVAL_MS)
    ) {
      this.lastMacroDispatchMs = now;
      for (const listener of Array.from(this.macroListeners)) {
        listener(now);
      }
    }
  }

  private start(): void {
    if (this.active) return;
    this.active = true;
    this.lastMacroDispatchMs = 0;

    if (
      typeof Worker !== 'undefined' &&
      typeof Blob !== 'undefined' &&
      typeof URL !== 'undefined' &&
      typeof URL.createObjectURL === 'function'
    ) {
      try {
        const blob = new Blob([WORKER_SCRIPT], { type: 'application/javascript' });
        this.workerBlobUrl = URL.createObjectURL(blob);
        this.worker = new Worker(this.workerBlobUrl);
        this.worker.onmessage = () => {
          this.dispatchTick();
        };
        this.worker.onerror = () => {
          this.teardownWorker();
          this.startFallbackInterval();
        };
        this.worker.postMessage({ cmd: 'start', intervalMs: CLOCK_PULSE_INTERVAL_MS });
        return;
      } catch {
        this.teardownWorker();
      }
    }

    this.startFallbackInterval();
  }

  private startFallbackInterval(): void {
    if (this.fallbackTimerId !== null) return;
    this.fallbackTimerId = setInterval(() => {
      this.dispatchTick();
    }, CLOCK_PULSE_INTERVAL_MS);
  }

  private teardownWorker(): void {
    if (this.worker) {
      try {
        this.worker.postMessage({ cmd: 'stop' });
        this.worker.terminate();
      } catch {
        // Ignore cleanup failures
      }
      this.worker = null;
    }
    if (this.workerBlobUrl && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
      try {
        URL.revokeObjectURL(this.workerBlobUrl);
      } catch {
        // Ignore
      }
      this.workerBlobUrl = null;
    }
  }

  stop(): void {
    this.active = false;
    this.lastMacroDispatchMs = 0;
    this.teardownWorker();
    if (this.fallbackTimerId !== null) {
      clearInterval(this.fallbackTimerId);
      this.fallbackTimerId = null;
    }
  }
}

export const gameClockScheduler = new GameClockScheduler();

export function getActiveSchedulerCount(): number {
  return gameClockScheduler.getActiveSchedulerCount();
}
