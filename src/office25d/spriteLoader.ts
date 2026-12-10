type ImageEntry = {
  img: HTMLImageElement;
  loaded: boolean;
  failed: boolean;
};

const imageCache = new Map<string, ImageEntry>();
let anyLoadedCallback: (() => void) | null = null;

export function setOnSpriteLoadedCallback(cb: (() => void) | null): void {
  anyLoadedCallback = cb;
}

/**
 * Resolves and caches a verified PNG sprite relative to Vite / Electron bundle root (`./assets/office25d/sprites/...`).
 * Returns the HTMLImageElement immediately once loaded, or null while decoding (never blocks or throws).
 */
export function getCachedSpriteImage(relPath: string): HTMLImageElement | null {
  if (!relPath) return null;
  let entry = imageCache.get(relPath);
  if (!entry) {
    if (typeof Image === 'undefined') return null;
    const img = new Image();
    entry = { img, loaded: false, failed: false };
    imageCache.set(relPath, entry);
    img.onload = () => {
      entry!.loaded = true;
      anyLoadedCallback?.();
    };
    img.onerror = () => {
      entry!.failed = true;
    };
    img.src = `./assets/office25d/sprites/${relPath}`;
  }
  return entry.loaded && !entry.failed ? entry.img : null;
}

export function preloadSpriteBatch(relPaths: string[]): void {
  for (const rel of relPaths) {
    getCachedSpriteImage(rel);
  }
}

export function getLoadedSpriteCount(): number {
  let n = 0;
  for (const e of imageCache.values()) {
    if (e.loaded) n += 1;
  }
  return n;
}
