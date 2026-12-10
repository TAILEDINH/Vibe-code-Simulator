export type ClockTickListener = (realNowMs: number) => void;

const WORKER_SCRIPT = `
let timerId = null;
self.onmessage = function(e) {
  if (e.data && e.data.cmd === 'start') {
    if (timerId !== null) clearInterval(timerId);
    const intervalMs = Math.max(250, Number(e.data.intervalMs) || 1000);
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
 * Single authoritative 1-second Web Worker scheduler driving the GameClock.
 * Falls back cleanly to a single interval timer in environments without Web Workers.
 */
class GameClockScheduler {
  private readonly listeners = new Set<ClockTickListener>();
  private worker: Worker | null = null;
  private workerBlobUrl: string | null = null;
  private fallbackTimerId: ReturnType<typeof setInterval> | null = null;
  private active = false;

  subscribe(listener: ClockTickListener): () => void {
    this.listeners.add(listener);
    if (!this.active) {
      this.start();
    }
    return () => {
      this.listeners.delete(listener);
      if (this.listeners.size === 0) {
        this.stop();
      }
    };
  }

  getActiveSchedulerCount(): number {
    return this.active ? 1 : 0;
  }

  getSubscriberCount(): number {
    return this.listeners.size;
  }

  private dispatchTick(): void {
    const now = Date.now();
    for (const listener of Array.from(this.listeners)) {
      listener(now);
    }
  }

  private start(): void {
    if (this.active) return;
    this.active = true;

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
        this.worker.postMessage({ cmd: 'start', intervalMs: 1000 });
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
    }, 1000);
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
