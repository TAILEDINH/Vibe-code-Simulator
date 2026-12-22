import { beforeEach, describe, expect, it, vi } from 'vitest';
import { audioManager } from '../audioManager';

class FakeGainParam {
  public value = 1;
  public cancelScheduledValues = vi.fn();
  public setValueAtTime = vi.fn((v: number) => {
    this.value = v;
  });
  public linearRampToValueAtTime = vi.fn((v: number) => {
    this.value = v;
  });
  public setTargetAtTime = vi.fn((v: number) => {
    this.value = v;
  });
}

class FakeGainNode {
  public gain = new FakeGainParam();
  public connect = vi.fn();
  public disconnect = vi.fn();
}

class FakeSourceNode {
  public buffer: AudioBuffer | null = null;
  public loop = false;
  public playbackRate = { value: 1 };
  public onended: (() => void) | null = null;
  public started = false;
  public stopped = false;
  public connect = vi.fn();
  public disconnect = vi.fn();
  public start = vi.fn(() => {
    this.started = true;
  });
  public stop = vi.fn(() => {
    this.stopped = true;
    this.onended?.();
  });
}

class FakeAudioContext {
  public state: AudioContextState = 'running';
  public currentTime = 0;
  public destination = {};
  public createdSources: FakeSourceNode[] = [];
  public createDynamicsCompressor = () => ({
    threshold: { value: 0 },
    knee: { value: 0 },
    ratio: { value: 0 },
    attack: { value: 0 },
    release: { value: 0 },
    connect: vi.fn(),
  });
  public createGain = () => new FakeGainNode();
  public createBufferSource = () => {
    const src = new FakeSourceNode();
    this.createdSources.push(src);
    return src;
  };
  public decodeAudioData = async () => ({ duration: 30 } as AudioBuffer);
  public resume = vi.fn(async () => {
    this.state = 'running';
  });
  public suspend = vi.fn(async () => {
    this.state = 'suspended';
  });
}

describe('audioManager music lifecycle (no overlap)', () => {
  let fakeCtx: FakeAudioContext;

  beforeEach(() => {
    (globalThis as unknown as { window: unknown }).window = globalThis;
    audioManager._resetForTests();
    fakeCtx = new FakeAudioContext();
    (globalThis as unknown as { AudioContext: unknown }).AudioContext = function () {
      return fakeCtx;
    };
    (globalThis as unknown as { fetch: unknown }).fetch = vi.fn(async () => ({
      ok: true,
      arrayBuffer: async () => new ArrayBuffer(16),
    }));
    // Reset internal ctx reference so test uses fresh FakeAudioContext
    const mgr = audioManager as unknown as {
      ctx: FakeAudioContext | null;
      busGains: Record<string, FakeGainNode | null>;
      masterGain: FakeGainNode | null;
      bufferCache: Map<string, AudioBuffer>;
      loadingPromises: Map<string, Promise<AudioBuffer | null>>;
    };
    mgr.ctx = fakeCtx;
    mgr.masterGain = new FakeGainNode();
    mgr.busGains = {
      music: new FakeGainNode(),
      ambient: new FakeGainNode(),
      sfx: new FakeGainNode(),
      ui: new FakeGainNode(),
    };
    mgr.bufferCache.clear();
    mgr.loadingPromises.clear();
  });

  it('never starts a duplicate copy when setSceneAudio is called repeatedly for the same scene', async () => {
    audioManager.setSceneAudio({
      screen: 'playing',
      activeSpace: 'physical',
      inAcademy: false,
      paused: false,
    });
    audioManager.setSceneAudio({
      screen: 'playing',
      activeSpace: 'physical',
      inAcademy: false,
      paused: false,
    });
    await new Promise((r) => setTimeout(r, 20));
    audioManager.setSceneAudio({
      screen: 'playing',
      activeSpace: 'physical',
      inAcademy: false,
      paused: true,
    });
    await new Promise((r) => setTimeout(r, 20));

    const dbg = audioManager.getDebugState();
    expect(dbg.activeMusicTrack).toBe('music_physical_space');
    expect(dbg.activeMusicVoiceCount).toBe(1);
    expect(dbg.activeAmbientVoiceCount).toBe(1);
  });

  it('stops previous background music cleanly when switching between scenes', async () => {
    audioManager.setSceneAudio({
      screen: 'main_menu',
      activeSpace: 'physical',
      inAcademy: false,
      paused: false,
    });
    await new Promise((r) => setTimeout(r, 20));

    audioManager.setSceneAudio({
      screen: 'playing',
      activeSpace: 'physical',
      inAcademy: false,
      paused: false,
    });
    await new Promise((r) => setTimeout(r, 20));

    audioManager.setSceneAudio({
      screen: 'playing',
      activeSpace: 'virtual',
      inAcademy: false,
      paused: false,
    });
    await new Promise((r) => setTimeout(r, 20));

    audioManager.setSceneAudio({
      screen: 'playing',
      activeSpace: 'virtual',
      inAcademy: true,
      paused: false,
    });
    await new Promise((r) => setTimeout(r, 20));

    const dbg = audioManager.getDebugState();
    expect(dbg.activeMusicTrack).toBe('music_academy');
    expect(dbg.activeMusicVoiceCount).toBe(1);
    expect(dbg.activeAmbientVoiceCount).toBe(1);
  });

  it('stops immediately without leaving overlapping loops when AudioContext is suspended', async () => {
    audioManager.setSceneAudio({
      screen: 'main_menu',
      activeSpace: 'physical',
      inAcademy: false,
      paused: false,
    });
    await new Promise((r) => setTimeout(r, 20));

    fakeCtx.state = 'suspended';
    audioManager.setSceneAudio({
      screen: 'playing',
      activeSpace: 'physical',
      inAcademy: false,
      paused: false,
    });
    await new Promise((r) => setTimeout(r, 20));

    const dbg = audioManager.getDebugState();
    expect(dbg.activeMusicTrack).toBe('music_physical_space');
    expect(dbg.activeMusicVoiceCount).toBe(1);
  });

  it('ducks music cleanly during Academy video narration and restores when stopped', () => {
    audioManager.setNarrationActive(true);
    expect(audioManager.getDebugState().narrationActive).toBe(true);
    const mgr = audioManager as unknown as { narrationDuckMultiplier: number };
    expect(mgr.narrationDuckMultiplier).toBeLessThan(0.2);

    audioManager.setNarrationActive(false);
    expect(audioManager.getDebugState().narrationActive).toBe(false);
    expect(mgr.narrationDuckMultiplier).toBe(1);
  });
});
