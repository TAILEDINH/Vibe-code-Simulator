import {
  getAppSettings,
  subscribeAppSettings,
  type AppSettings,
} from '../settings/appSettings';
import {
  AUDIO_MANIFEST,
  resolveAudioAssetUrl,
  type AmbientBedId,
  type AudioAssetId,
  type AudioBusId,
  type AudioCategory,
  type MusicTrackId,
  type SfxAssetId,
} from './audioManifest';

export type MusicContext = 'none' | 'main_menu' | 'physical' | 'virtual' | 'academy';
export type AmbientContext = 'none' | 'physical' | 'virtual';

export interface SceneAudioRequest {
  screen: 'main_menu' | 'playing';
  activeSpace: 'physical' | 'virtual';
  inAcademy: boolean;
  paused: boolean;
}

export interface SpatialPlayOptions {
  /** Horizontal stereo pan from -1 (left) to +1 (right) */
  pan?: number;
  /** Distance attenuation factor 0..1 */
  distanceGain?: number;
  /** Additional volume multiplier */
  volume?: number;
  /** Optional playback rate jitter around 1.0 (never tied to simulation speed) */
  pitchJitter?: number;
  /** Override cooldown check */
  bypassCooldown?: boolean;
}

export interface PhysicalWorldAudioFrame {
  nowMs: number;
  paused: boolean;
  cameraCenterX: number;
  cameraCenterY: number;
  viewportWidth: number;
  viewportHeight: number;
  zoom: number;
  founder: {
    screenX: number;
    screenY: number;
    isWalking: boolean;
    isWorking: boolean;
    isSeated: boolean;
  };
  vehicles: Array<{
    id: string;
    kind: 'sedan' | 'hatchback' | 'compact' | 'suv' | 'delivery_van' | 'scooter';
    screenX: number;
    screenY: number;
    speed: number;
  }>;
  pedestrians: Array<{
    id: string;
    screenX: number;
    screenY: number;
    isWalking: boolean;
  }>;
}

export interface VirtualStudioAudioFrame {
  nowMs: number;
  paused: boolean;
  viewportWidth: number;
  workingAgents: Array<{ id: string; screenX: number }>;
  walkingAgents: Array<{ id: string; screenX: number }>;
}

export interface AudioDebugState {
  initialized: boolean;
  contextState: string;
  unlocked: boolean;
  musicContext: MusicContext;
  activeMusicTrack: MusicTrackId | null;
  ambientContext: AmbientContext;
  activeAmbientBed: AmbientBedId | null;
  paused: boolean;
  muted: boolean;
  busVolumes: {
    master: number;
    music: number;
    sfx: number;
    ambient: number;
    ui: number;
  };
  loadedBuffersCount: number;
  activeVoicesByCategory: Record<string, number>;
  activeMusicVoiceCount: number;
  activeAmbientVoiceCount: number;
  narrationActive: boolean;
  lastPlayedSfx: SfxAssetId | null;
  totalSfxPlayed: number;
}

const MUSIC_FOR_CONTEXT: Record<Exclude<MusicContext, 'none'>, MusicTrackId> = {
  main_menu: 'music_main_menu',
  physical: 'music_physical_space',
  virtual: 'music_virtual_studio',
  academy: 'music_academy',
};

const AMBIENT_FOR_CONTEXT: Record<Exclude<AmbientContext, 'none'>, AmbientBedId> = {
  physical: 'amb_physical_outdoor',
  virtual: 'amb_virtual_office',
};

const CATEGORY_MAX_VOICES: Partial<Record<AudioCategory, number>> = {
  ui: 4,
  construction: 3,
  vehicle: 2,
  footstep: 3,
  office: 2,
  agent: 3,
  milestone: 2,
};

const CATEGORY_COOLDOWN_MS: Partial<Record<AudioCategory, number>> = {
  vehicle: 1450,
  footstep: 260,
  office: 1150,
};

const ASSET_COOLDOWN_MS: Partial<Record<SfxAssetId, number>> = {
  ui_hover: 75,
  ui_click: 40,
  ui_tab: 55,
  ui_notify: 280,
  chat_message: 180,
};

interface ActiveLoopVoice {
  id: MusicTrackId | AmbientBedId;
  source: AudioBufferSourceNode;
  gain: GainNode;
  stopping?: boolean;
  cleanupTimer?: number;
}

class CentralizedAudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private busGains: Record<AudioBusId, GainNode | null> = {
    music: null,
    ambient: null,
    sfx: null,
    ui: null,
  };

  private bufferCache = new Map<AudioAssetId, AudioBuffer>();
  private loadingPromises = new Map<AudioAssetId, Promise<AudioBuffer | null>>();

  private musicContext: MusicContext = 'none';
  private activeMusicTrack: MusicTrackId | null = null;
  private musicVoice: ActiveLoopVoice | null = null;
  private activeMusicVoices = new Set<ActiveLoopVoice>();
  private musicInFlightTrack: MusicTrackId | null = null;
  private musicTransitionToken = 0;

  private ambientContext: AmbientContext = 'none';
  private activeAmbientBed: AmbientBedId | null = null;
  private ambientVoice: ActiveLoopVoice | null = null;
  private activeAmbientVoices = new Set<ActiveLoopVoice>();
  private ambientInFlightBed: AmbientBedId | null = null;
  private ambientTransitionToken = 0;

  private paused = false;
  private unlocked = false;
  private unlockListenersBound = false;
  private visibilityListenersBound = false;
  private pageHidden = false;

  private previewSettings: AppSettings | null = null;
  private duckMultiplier = 1.0;
  private narrationActiveCount = 0;
  private narrationDuckMultiplier = 1.0;
  private duckRestoreTimer: number | null = null;

  private activeVoicesByCategory = new Map<AudioCategory, number>();
  private lastCategoryPlayMs = new Map<AudioCategory, number>();
  private lastAssetPlayMs = new Map<SfxAssetId, number>();

  // Spatial world trackers to prevent repetitive spam
  private vehicleCooldownUntil = new Map<string, number>();
  private lastFounderStepMs = 0;
  private lastFounderWasSeated = false;
  private lastFounderTypingMs = 0;
  private lastPedStepMs = 0;
  private lastVirtualTypingMs = 0;
  private lastVirtualStepMs = 0;
  private stepToggle = 0;

  private lastPlayedSfx: SfxAssetId | null = null;
  private totalSfxPlayed = 0;

  constructor() {
    subscribeAppSettings(() => {
      this.syncBusGains(0.08);
    });
    this.bindGlobalListeners();
  }

  private getEffectiveSettings(): AppSettings {
    return this.previewSettings ?? getAppSettings();
  }

  private bindGlobalListeners(): void {
    if (typeof window === 'undefined') return;
    if (!this.unlockListenersBound) {
      this.unlockListenersBound = true;
      const unlockHandler = () => {
        this.unlockAndResume();
        if (this.unlocked) {
          window.removeEventListener('pointerdown', unlockHandler);
          window.removeEventListener('keydown', unlockHandler);
        }
      };
      window.addEventListener('pointerdown', unlockHandler, { passive: true });
      window.addEventListener('keydown', unlockHandler, { passive: true });
      window.addEventListener('pagehide', () => {
        if (this.ctx && this.ctx.state === 'running') {
          this.ctx.suspend().catch(() => {});
        }
      });
    }
    if (!this.visibilityListenersBound && typeof document !== 'undefined') {
      this.visibilityListenersBound = true;
      document.addEventListener('visibilitychange', () => {
        this.pageHidden = document.hidden;
        if (this.pageHidden) {
          this.syncBusGains(0.18);
          if (this.ctx && this.ctx.state === 'running') {
            this.ctx.suspend().catch(() => {});
          }
        } else if (this.unlocked && this.ctx && this.ctx.state === 'suspended') {
          this.ctx
            .resume()
            .then(() => this.syncBusGains(0.25))
            .catch(() => {});
        }
      });
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctx) return null;
      try {
        const ctx = new Ctx();
        const compressor = ctx.createDynamicsCompressor();
        compressor.threshold.value = -8;
        compressor.knee.value = 12;
        compressor.ratio.value = 3.5;
        compressor.attack.value = 0.008;
        compressor.release.value = 0.18;

        const master = ctx.createGain();
        master.gain.value = 0.0001;

        const music = ctx.createGain();
        const ambient = ctx.createGain();
        const sfx = ctx.createGain();
        const ui = ctx.createGain();

        music.connect(master);
        ambient.connect(master);
        sfx.connect(master);
        ui.connect(master);
        master.connect(compressor);
        compressor.connect(ctx.destination);

        this.ctx = ctx;
        this.masterGain = master;
        this.busGains = { music, ambient, sfx, ui };
        this.syncBusGains(0.02);
      } catch {
        return null;
      }
    }
    return this.ctx;
  }

  public unlockAndResume(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.unlocked = true;
    if (ctx.state === 'suspended' && !this.pageHidden) {
      ctx
        .resume()
        .then(() => {
          this.syncBusGains(0.12);
          // Start deferred music/ambient smoothly once browser permits playback
          if (
            this.musicContext !== 'none' &&
            !this.musicVoice &&
            this.musicInFlightTrack !== this.activeMusicTrack
          ) {
            void this.startMusicForCurrentContext();
          }
          if (
            this.ambientContext !== 'none' &&
            !this.ambientVoice &&
            this.ambientInFlightBed !== this.activeAmbientBed
          ) {
            void this.startAmbientForCurrentContext();
          }
        })
        .catch(() => {});
    } else if (ctx.state === 'running') {
      if (
        this.musicContext !== 'none' &&
        !this.musicVoice &&
        this.musicInFlightTrack !== this.activeMusicTrack
      ) {
        void this.startMusicForCurrentContext();
      }
      if (
        this.ambientContext !== 'none' &&
        !this.ambientVoice &&
        this.ambientInFlightBed !== this.activeAmbientBed
      ) {
        void this.startAmbientForCurrentContext();
      }
    }
  }

  public setPreviewSettings(draft: AppSettings | null): void {
    this.previewSettings = draft;
    this.syncBusGains(0.05);
  }

  public syncBusGains(timeConstantSec = 0.08): void {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain) return;
    const s = this.getEffectiveSettings();
    const now = ctx.currentTime;
    const tc = Math.max(0.015, timeConstantSec);

    const masterVal = s.muted || this.pageHidden ? 0 : s.masterVolume;
    const pauseMusicMul = this.paused ? 0.5 : 1.0;
    const pauseAmbientMul = this.paused ? 0.0 : 1.0;

    const musicVal =
      s.musicVolume * pauseMusicMul * this.duckMultiplier * this.narrationDuckMultiplier;
    const ambientVal = s.ambientVolume * pauseAmbientMul;
    const sfxVal = s.sfxVolume;
    const uiVal = s.uiVolume;

    this.masterGain.gain.setTargetAtTime(Math.max(0.00001, masterVal), now, tc);
    this.busGains.music?.gain.setTargetAtTime(Math.max(0.00001, musicVal), now, tc);
    this.busGains.ambient?.gain.setTargetAtTime(Math.max(0.00001, ambientVal), now, tc);
    this.busGains.sfx?.gain.setTargetAtTime(Math.max(0.00001, sfxVal), now, tc);
    this.busGains.ui?.gain.setTargetAtTime(Math.max(0.00001, uiVal), now, tc);
  }

  /** High-level scene synchronization called from App.tsx */
  public setSceneAudio(req: SceneAudioRequest): void {
    this.paused = req.screen === 'playing' && req.paused;

    const nextMusic: MusicContext =
      req.screen === 'main_menu'
        ? 'main_menu'
        : req.inAcademy
        ? 'academy'
        : req.activeSpace === 'virtual'
        ? 'virtual'
        : 'physical';

    const nextAmbient: AmbientContext =
      req.screen === 'main_menu'
        ? 'none'
        : req.activeSpace === 'virtual'
        ? 'virtual'
        : 'physical';

    this.setMusicContext(nextMusic);
    this.setAmbientContext(nextAmbient);
    this.syncBusGains(0.18);
  }

  public setMusicContext(context: MusicContext): void {
    if (this.musicContext === context) {
      // Never restart the same track if already active
      return;
    }
    this.musicContext = context;
    this.activeMusicTrack = context === 'none' ? null : MUSIC_FOR_CONTEXT[context];
    void this.startMusicForCurrentContext();
  }

  public setAmbientContext(context: AmbientContext): void {
    if (this.ambientContext === context) {
      return;
    }
    this.ambientContext = context;
    this.activeAmbientBed = context === 'none' ? null : AMBIENT_FOR_CONTEXT[context];
    void this.startAmbientForCurrentContext();
  }

  public setPaused(paused: boolean): void {
    if (this.paused === paused) return;
    this.paused = paused;
    this.syncBusGains(0.16);
  }

  public setNarrationActive(active: boolean): void {
    this.narrationActiveCount = Math.max(
      0,
      this.narrationActiveCount + (active ? 1 : -1)
    );
    const nextMul = this.narrationActiveCount > 0 ? 0.1 : 1.0;
    if (this.narrationDuckMultiplier !== nextMul) {
      this.narrationDuckMultiplier = nextMul;
      this.syncBusGains(active ? 0.12 : 0.28);
    }
  }

  /** Subtle music ducking during major milestone fanfares without abruptly cutting music */
  public duckMusic(targetFactor = 0.56, durationMs = 1550): void {
    this.duckMultiplier = Math.max(0.35, Math.min(1, targetFactor));
    this.syncBusGains(0.06);
    if (typeof window !== 'undefined') {
      if (this.duckRestoreTimer !== null) {
        window.clearTimeout(this.duckRestoreTimer);
      }
      this.duckRestoreTimer = window.setTimeout(() => {
        this.duckMultiplier = 1.0;
        this.duckRestoreTimer = null;
        this.syncBusGains(0.35);
      }, durationMs);
    }
  }

  private async loadBuffer(id: AudioAssetId): Promise<AudioBuffer | null> {
    const cached = this.bufferCache.get(id);
    if (cached) return cached;

    const existing = this.loadingPromises.get(id);
    if (existing) return existing;

    const ctx = this.ensureContext();
    if (!ctx || typeof fetch !== 'function') return null;

    const url = resolveAudioAssetUrl(id);
    const promise = fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.arrayBuffer();
      })
      .then((arr) => ctx.decodeAudioData(arr))
      .then((decoded) => {
        this.bufferCache.set(id, decoded);
        this.loadingPromises.delete(id);
        return decoded;
      })
      .catch(() => {
        this.loadingPromises.delete(id);
        return null;
      });

    this.loadingPromises.set(id, promise);
    return promise;
  }

  private cleanupLoopVoice(voice: ActiveLoopVoice, registry: Set<ActiveLoopVoice>): void {
    if (voice.cleanupTimer !== undefined && typeof window !== 'undefined') {
      window.clearTimeout(voice.cleanupTimer);
      voice.cleanupTimer = undefined;
    }
    try {
      voice.source.disconnect();
    } catch {
      // Already disconnected
    }
    try {
      voice.gain.disconnect();
    } catch {
      // Already disconnected
    }
    registry.delete(voice);
  }

  private fadeOutAndStopVoice(
    voice: ActiveLoopVoice | null,
    fadeSec: number,
    registry: Set<ActiveLoopVoice>
  ): void {
    if (!voice) return;
    if (voice.stopping) return;
    voice.stopping = true;

    const ctx = this.ctx;
    const stopImmediately = !ctx || ctx.state !== 'running' || fadeSec <= 0.01;
    try {
      if (stopImmediately) {
        voice.gain.gain.value = 0.0001;
        voice.source.stop();
        this.cleanupLoopVoice(voice, registry);
        return;
      }

      const now = ctx.currentTime;
      voice.gain.gain.cancelScheduledValues(now);
      voice.gain.gain.setValueAtTime(Math.max(0.0001, voice.gain.gain.value), now);
      voice.gain.gain.linearRampToValueAtTime(0.0001, now + fadeSec);
      voice.source.stop(now + fadeSec + 0.04);
      voice.source.onended = () => {
        this.cleanupLoopVoice(voice, registry);
      };
      if (typeof window !== 'undefined') {
        voice.cleanupTimer = window.setTimeout(() => {
          try {
            voice.source.stop();
          } catch {
            // Already stopped
          }
          this.cleanupLoopVoice(voice, registry);
        }, Math.ceil((fadeSec + 0.25) * 1000));
      }
    } catch {
      this.cleanupLoopVoice(voice, registry);
    }
  }

  private stopAllVoicesInRegistry(
    registry: Set<ActiveLoopVoice>,
    fadeSec: number,
    except?: ActiveLoopVoice | null
  ): void {
    Array.from(registry).forEach((voice) => {
      if (except && voice === except) return;
      this.fadeOutAndStopVoice(voice, fadeSec, registry);
    });
  }

  public disposeAllLoops(): void {
    this.stopAllVoicesInRegistry(this.activeMusicVoices, 0);
    this.stopAllVoicesInRegistry(this.activeAmbientVoices, 0);
    this.musicVoice = null;
    this.ambientVoice = null;
    this.musicInFlightTrack = null;
    this.ambientInFlightBed = null;
  }

  private async startMusicForCurrentContext(): Promise<void> {
    const targetTrack = this.activeMusicTrack;
    const token = ++this.musicTransitionToken;
    const fadeOutSec = 0.28;
    const fadeInSec = 0.45;

    if (!targetTrack) {
      this.musicInFlightTrack = null;
      this.musicVoice = null;
      this.stopAllVoicesInRegistry(this.activeMusicVoices, 0.25);
      return;
    }

    if (this.musicVoice && this.musicVoice.id === targetTrack && !this.musicVoice.stopping) {
      this.stopAllVoicesInRegistry(this.activeMusicVoices, fadeOutSec, this.musicVoice);
      return;
    }

    if (this.musicInFlightTrack === targetTrack) {
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx || !this.busGains.music) return;

    this.musicInFlightTrack = targetTrack;
    const buffer = await this.loadBuffer(targetTrack);
    if (this.musicInFlightTrack === targetTrack) {
      this.musicInFlightTrack = null;
    }
    if (!buffer || token !== this.musicTransitionToken) return;
    if (this.activeMusicTrack !== targetTrack) return;

    // Guarantee NO duplicate or orphaned background music tracks ever remain active
    this.stopAllVoicesInRegistry(this.activeMusicVoices, fadeOutSec);

    const entry = AUDIO_MANIFEST[targetTrack];
    const now = ctx.currentTime;

    try {
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      // Playback rate is strictly 1.0 — completely independent of simulation speed!
      source.playbackRate.value = 1.0;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(entry.defaultGain, now + fadeInSec);

      source.connect(gain);
      gain.connect(this.busGains.music);

      const nextVoice: ActiveLoopVoice = { id: targetTrack, source, gain };
      source.onended = () => {
        this.cleanupLoopVoice(nextVoice, this.activeMusicVoices);
        if (this.musicVoice === nextVoice) {
          this.musicVoice = null;
        }
      };

      this.activeMusicVoices.add(nextVoice);
      this.musicVoice = nextVoice;
      source.start(now);
    } catch {
      // Fail gracefully without crashing gameplay
    }
  }

  private async startAmbientForCurrentContext(): Promise<void> {
    const targetBed = this.activeAmbientBed;
    const token = ++this.ambientTransitionToken;
    const fadeOutSec = 0.35;
    const fadeInSec = 0.55;

    if (!targetBed) {
      this.ambientInFlightBed = null;
      this.ambientVoice = null;
      this.stopAllVoicesInRegistry(this.activeAmbientVoices, 0.3);
      return;
    }

    if (this.ambientVoice && this.ambientVoice.id === targetBed && !this.ambientVoice.stopping) {
      this.stopAllVoicesInRegistry(this.activeAmbientVoices, fadeOutSec, this.ambientVoice);
      return;
    }

    if (this.ambientInFlightBed === targetBed) {
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx || !this.busGains.ambient) return;

    this.ambientInFlightBed = targetBed;
    const buffer = await this.loadBuffer(targetBed);
    if (this.ambientInFlightBed === targetBed) {
      this.ambientInFlightBed = null;
    }
    if (!buffer || token !== this.ambientTransitionToken) return;
    if (this.activeAmbientBed !== targetBed) return;

    this.stopAllVoicesInRegistry(this.activeAmbientVoices, fadeOutSec);

    const entry = AUDIO_MANIFEST[targetBed];
    const now = ctx.currentTime;

    try {
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.playbackRate.value = 1.0;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(entry.defaultGain, now + fadeInSec);

      source.connect(gain);
      gain.connect(this.busGains.ambient);

      const nextVoice: ActiveLoopVoice = { id: targetBed, source, gain };
      source.onended = () => {
        this.cleanupLoopVoice(nextVoice, this.activeAmbientVoices);
        if (this.ambientVoice === nextVoice) {
          this.ambientVoice = null;
        }
      };

      this.activeAmbientVoices.add(nextVoice);
      this.ambientVoice = nextVoice;
      source.start(now);
    } catch {
      // Fail gracefully
    }
  }

  public canPlaySfx(id: SfxAssetId, nowMs = Date.now(), bypassCooldown = false): boolean {
    const entry = AUDIO_MANIFEST[id];
    const s = this.getEffectiveSettings();
    if (s.muted || s.masterVolume <= 0.001) return false;

    const busVol =
      entry.bus === 'ui'
        ? s.uiVolume
        : entry.bus === 'ambient'
        ? s.ambientVolume
        : s.sfxVolume;
    if (busVol <= 0.001) return false;

    // Gameplay world sounds are suppressed while paused, while UI sounds stay crisp
    if (this.paused && entry.bus !== 'ui') return false;

    const maxVoices = CATEGORY_MAX_VOICES[entry.category] ?? 4;
    const activeCount = this.activeVoicesByCategory.get(entry.category) ?? 0;
    if (activeCount >= maxVoices) return false;

    if (!bypassCooldown) {
      const assetCd = ASSET_COOLDOWN_MS[id] ?? 0;
      if (assetCd > 0) {
        const last = this.lastAssetPlayMs.get(id) ?? 0;
        if (nowMs - last < assetCd) return false;
      }
      const catCd = CATEGORY_COOLDOWN_MS[entry.category] ?? 0;
      if (catCd > 0) {
        const last = this.lastCategoryPlayMs.get(entry.category) ?? 0;
        if (nowMs - last < catCd) return false;
      }
    }
    return true;
  }

  public playUi(id: SfxAssetId, opts?: SpatialPlayOptions): boolean {
    return this.playSfx(id, opts);
  }

  public playSfx(id: SfxAssetId, opts: SpatialPlayOptions = {}): boolean {
    const nowMs = Date.now();
    if (!this.canPlaySfx(id, nowMs, Boolean(opts.bypassCooldown))) {
      return false;
    }

    const entry = AUDIO_MANIFEST[id];
    this.lastAssetPlayMs.set(id, nowMs);
    this.lastCategoryPlayMs.set(entry.category, nowMs);
    this.lastPlayedSfx = id;
    this.totalSfxPlayed += 1;

    if (id === 'milestone_launch') {
      this.duckMusic(0.54, 1650);
    }

    const ctx = this.ensureContext();
    if (!ctx) return true;
    const targetBus = this.busGains[entry.bus];
    if (!targetBus) return true;

    if (ctx.state === 'suspended' && !this.pageHidden) {
      this.unlocked = true;
      ctx.resume().catch(() => {});
    }

    const currentActive = this.activeVoicesByCategory.get(entry.category) ?? 0;
    this.activeVoicesByCategory.set(entry.category, currentActive + 1);

    const releaseVoice = () => {
      const cur = this.activeVoicesByCategory.get(entry.category) ?? 1;
      this.activeVoicesByCategory.set(entry.category, Math.max(0, cur - 1));
    };

    void this.loadBuffer(id).then((buffer) => {
      if (!buffer || !this.ctx || this.pageHidden) {
        releaseVoice();
        return;
      }
      try {
        const source = this.ctx.createBufferSource();
        source.buffer = buffer;

        const jitter = opts.pitchJitter ?? 0;
        const rate = jitter > 0 ? 1 + (Math.random() * 2 - 1) * jitter : 1.0;
        source.playbackRate.value = Math.max(0.88, Math.min(1.12, rate));

        const gainNode = this.ctx.createGain();
        const distMul = Math.max(0, Math.min(1, opts.distanceGain ?? 1));
        const volMul = Math.max(0, Math.min(1.5, opts.volume ?? 1));
        gainNode.gain.value = entry.defaultGain * distMul * volMul;

        if (typeof this.ctx.createStereoPanner === 'function' && opts.pan !== undefined) {
          const panner = this.ctx.createStereoPanner();
          panner.pan.value = Math.max(-0.85, Math.min(0.85, opts.pan));
          source.connect(gainNode);
          gainNode.connect(panner);
          panner.connect(targetBus);
        } else {
          source.connect(gainNode);
          gainNode.connect(targetBus);
        }

        source.onended = releaseVoice;
        source.start(this.ctx.currentTime);
      } catch {
        releaseVoice();
      }
    });

    return true;
  }

  /**
   * Drives spatial Physical Space audio strictly from live simulation entities:
   * - Moving vehicles near camera trigger distance-attenuated, panned passing audio
   * - Walking Founder triggers interior wood footsteps (never when idle!)
   * - Sitting down triggers chair settle once on state transition
   * - Working at desk triggers subtle keyboard typing bursts
   * - Nearby walking pedestrians trigger very soft sidewalk steps
   */
  public updatePhysicalWorldAudio(frame: PhysicalWorldAudioFrame): void {
    if (frame.paused || this.paused || this.pageHidden) return;
    if (!this.unlocked) return;

    const { nowMs, viewportWidth, viewportHeight, founder, vehicles, pedestrians } = frame;
    const cx = viewportWidth * 0.5;
    const cy = viewportHeight * 0.5;
    const maxDist = Math.hypot(viewportWidth * 0.55, viewportHeight * 0.55) || 700;

    // 1. Founder sitting transition
    if (founder.isSeated && !this.lastFounderWasSeated) {
      this.playSfx('office_chair_sit', {
        pan: Math.max(-0.5, Math.min(0.5, (founder.screenX - cx) / Math.max(240, cx))),
        distanceGain: 0.85,
        pitchJitter: 0.03,
      });
    }
    this.lastFounderWasSeated = founder.isSeated;

    // 2. Founder walking footsteps (ONLY while actively walking)
    if (founder.isWalking && nowMs - this.lastFounderStepMs >= 360) {
      this.lastFounderStepMs = nowMs;
      this.stepToggle = (this.stepToggle + 1) % 2;
      const stepId: SfxAssetId = this.stepToggle === 0 ? 'step_wood_1' : 'step_wood_2';
      const pan = Math.max(-0.6, Math.min(0.6, (founder.screenX - cx) / Math.max(240, cx)));
      this.playSfx(stepId, { pan, distanceGain: 0.9, pitchJitter: 0.045 });
    }

    // 3. Founder typing at workstation (ONLY while actively working & seated)
    if (founder.isWorking && !founder.isWalking && nowMs - this.lastFounderTypingMs >= 2600) {
      this.lastFounderTypingMs = nowMs + Math.random() * 1400;
      const typingId: SfxAssetId = Math.random() < 0.5 ? 'office_typing_1' : 'office_typing_2';
      const pan = Math.max(-0.5, Math.min(0.5, (founder.screenX - cx) / Math.max(240, cx)));
      this.playSfx(typingId, { pan, distanceGain: 0.78, pitchJitter: 0.04 });
    }

    // 4. Moving street vehicles near camera (cooldown per vehicle + global cap max 2)
    let closestVehicle: (typeof vehicles)[number] | null = null;
    let closestDist = Infinity;
    for (const v of vehicles) {
      if (v.speed < 0.45) continue; // Stopped at crosswalk -> silent!
      const cdUntil = this.vehicleCooldownUntil.get(v.id) ?? 0;
      if (nowMs < cdUntil) continue;
      const dist = Math.hypot(v.screenX - cx, v.screenY - cy);
      if (dist < maxDist * 0.65 && dist < closestDist) {
        closestDist = dist;
        closestVehicle = v;
      }
    }

    if (closestVehicle) {
      const normDist = Math.max(0, Math.min(1, closestDist / (maxDist * 0.72)));
      const distanceGain = Math.pow(1 - normDist, 1.5) * Math.min(1.0, Math.max(0.45, frame.zoom));
      if (distanceGain > 0.16) {
        const pan = Math.max(-0.75, Math.min(0.75, (closestVehicle.screenX - cx) / Math.max(260, cx)));
        const sfxId: SfxAssetId =
          closestVehicle.kind === 'scooter'
            ? 'veh_scooter_pass'
            : closestVehicle.kind === 'delivery_van' || closestVehicle.kind === 'suv'
            ? 'veh_van_pass'
            : 'veh_car_pass';
        if (this.playSfx(sfxId, { pan, distanceGain, pitchJitter: 0.05 })) {
          this.vehicleCooldownUntil.set(closestVehicle.id, nowMs + 7500);
        }
      }
    }

    // 5. Nearby walking pedestrians (very subtle, sparse sidewalk footsteps)
    if (nowMs - this.lastPedStepMs >= 780) {
      let nearestPed: (typeof pedestrians)[number] | null = null;
      let nearestPedDist = Infinity;
      for (const p of pedestrians) {
        if (!p.isWalking) continue;
        const dist = Math.hypot(p.screenX - cx, p.screenY - cy);
        if (dist < maxDist * 0.48 && dist < nearestPedDist) {
          nearestPedDist = dist;
          nearestPed = p;
        }
      }
      if (nearestPed) {
        this.lastPedStepMs = nowMs + Math.random() * 450;
        const norm = Math.max(0, Math.min(1, nearestPedDist / (maxDist * 0.52)));
        const gain = Math.pow(1 - norm, 1.7) * 0.65;
        if (gain > 0.12) {
          const pan = Math.max(-0.7, Math.min(0.7, (nearestPed.screenX - cx) / Math.max(260, cx)));
          const steps: SfxAssetId[] = ['step_sidewalk_1', 'step_sidewalk_2', 'step_sidewalk_3'];
          const pick = steps[Math.floor(Math.random() * steps.length)]!;
          this.playSfx(pick, { pan, distanceGain: gain, pitchJitter: 0.06 });
        }
      }
    }
  }

  /**
   * Drives Virtual Studio activity sounds strictly from live active AI Agents:
   * - Keyboard typing ONLY when at least one agent is actively working
   * - Soft footsteps ONLY when at least one agent is actively walking
   */
  public updateVirtualStudioAudio(frame: VirtualStudioAudioFrame): void {
    if (frame.paused || this.paused || this.pageHidden) return;
    if (!this.unlocked) return;

    const { nowMs, viewportWidth, workingAgents, walkingAgents } = frame;
    const cx = viewportWidth * 0.5;

    if (workingAgents.length > 0 && nowMs - this.lastVirtualTypingMs >= 2400) {
      this.lastVirtualTypingMs = nowMs + Math.random() * 1800;
      const agent = workingAgents[Math.floor(Math.random() * workingAgents.length)]!;
      const pan = Math.max(-0.65, Math.min(0.65, (agent.screenX - cx) / Math.max(240, cx)));
      const typingId: SfxAssetId = Math.random() < 0.5 ? 'office_typing_1' : 'office_typing_2';
      this.playSfx(typingId, { pan, distanceGain: 0.72, pitchJitter: 0.05 });
    }

    if (walkingAgents.length > 0 && nowMs - this.lastVirtualStepMs >= 520) {
      this.lastVirtualStepMs = nowMs + Math.random() * 240;
      const walker = walkingAgents[Math.floor(Math.random() * walkingAgents.length)]!;
      const pan = Math.max(-0.65, Math.min(0.65, (walker.screenX - cx) / Math.max(240, cx)));
      const stepId: SfxAssetId = Math.random() < 0.5 ? 'step_wood_1' : 'step_wood_2';
      this.playSfx(stepId, { pan, distanceGain: 0.55, pitchJitter: 0.05 });
    }
  }

  public preloadCoreAudio(): void {
    const core: AudioAssetId[] = [
      'music_main_menu',
      'ui_click',
      'ui_hover',
      'ui_confirm',
      'ui_panel_open',
      'ui_panel_close',
    ];
    core.forEach((id) => {
      void this.loadBuffer(id);
    });
  }

  public getDebugState(): AudioDebugState {
    const s = this.getEffectiveSettings();
    const voicesObj: Record<string, number> = {};
    this.activeVoicesByCategory.forEach((count, cat) => {
      voicesObj[cat] = count;
    });
    return {
      initialized: this.ctx !== null,
      contextState: this.ctx ? this.ctx.state : 'uninitialized',
      unlocked: this.unlocked,
      musicContext: this.musicContext,
      activeMusicTrack: this.activeMusicTrack,
      ambientContext: this.ambientContext,
      activeAmbientBed: this.activeAmbientBed,
      paused: this.paused,
      muted: s.muted,
      busVolumes: {
        master: s.masterVolume,
        music: s.musicVolume,
        sfx: s.sfxVolume,
        ambient: s.ambientVolume,
        ui: s.uiVolume,
      },
      loadedBuffersCount: this.bufferCache.size,
      activeVoicesByCategory: voicesObj,
      activeMusicVoiceCount: this.activeMusicVoices.size,
      activeAmbientVoiceCount: this.activeAmbientVoices.size,
      narrationActive: this.narrationActiveCount > 0,
      lastPlayedSfx: this.lastPlayedSfx,
      totalSfxPlayed: this.totalSfxPlayed,
    };
  }

  /** Helper strictly for automated tests to reset state cleanly */
  public _resetForTests(): void {
    this.disposeAllLoops();
    this.musicContext = 'none';
    this.activeMusicTrack = null;
    this.ambientContext = 'none';
    this.activeAmbientBed = null;
    this.paused = false;
    this.previewSettings = null;
    this.duckMultiplier = 1.0;
    this.narrationActiveCount = 0;
    this.narrationDuckMultiplier = 1.0;
    this.activeVoicesByCategory.clear();
    this.lastCategoryPlayMs.clear();
    this.lastAssetPlayMs.clear();
    this.vehicleCooldownUntil.clear();
    this.lastPlayedSfx = null;
    this.totalSfxPlayed = 0;
  }
}

export const audioManager = new CentralizedAudioManager();

const hotMeta = (import.meta as unknown as {
  hot?: { dispose: (cb: () => void) => void };
}).hot;
if (hotMeta) {
  hotMeta.dispose(() => {
    audioManager.disposeAllLoops();
  });
}
