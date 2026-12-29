/**
 * COMPLEX RUNNER - Next-Gen 3D Sci-Fi Runner
 * Dynamic Sound Engine, 6-Theme Switchable Soundtrack, Master Limiter & Lookahead Fallback Synth
 */

export const MUSIC_THEMES = [
  {
    id: "desert_overdrive",
    label: "Desert Overdrive",
    shortLabel: "DESERT",
    url: "assets/audio/theme_01_desert_overdrive.mp3",
    bpm: 128,
    expectedDuration: 30.0,
    mood: "Kalki Wasteland Pulse (D Phrygian)"
  },
  {
    id: "kalki_brass",
    label: "Kalki Brass",
    shortLabel: "BRASS",
    url: "assets/audio/theme_02_kalki_brass.mp3",
    bpm: 116,
    expectedDuration: 33.103448,
    mood: "Blockbuster Sci-Fi Brass (C Minor)"
  },
  {
    id: "complex_utopia",
    label: "Complex Utopia",
    shortLabel: "UTOPIA",
    url: "assets/audio/theme_03_complex_utopia.mp3",
    bpm: 124,
    expectedDuration: 30.967742,
    mood: "Radiant White-Blue Sky (F Lydian)"
  },
  {
    id: "neon_drift",
    label: "Neon Drift",
    shortLabel: "NEON",
    url: "assets/audio/theme_04_neon_drift.mp3",
    bpm: 132,
    expectedDuration: 29.090909,
    mood: "Cyber Synthwave Drive (A Minor)"
  },
  {
    id: "bounty_chase",
    label: "Bounty Chase",
    shortLabel: "CHASE",
    url: "assets/audio/theme_05_bounty_chase.mp3",
    bpm: 138,
    expectedDuration: 27.826087,
    mood: "Industrial Pursuit Breakbeat (E Minor)"
  },
  {
    id: "classic",
    label: "Classic Original",
    shortLabel: "CLASSIC",
    url: "assets/audio/bgm.mp3",
    bpm: 128,
    expectedDuration: 38.616,
    mood: "Original Soundtrack"
  }
];

const AUDIO_ASSET_VERSION = "20261229_fixes_v105";
const THEME_STORAGE_KEY = "prabhas3DMusicTheme";

export class AudioManager3D {
  constructor() {
    this.ctx = null;
    this.isMuted = false;
    this.isInitialized = false;
    this.jetpackOsc = null;
    this.jetpackGain = null;

    // Audio bus architecture: BGM & SFX -> DynamicsCompressor limiter -> destination
    this.masterLimiter = null;
    this.bgmMasterGain = null;
    this.sfxMasterGain = null;
    this._bgmTargetGain = 0.78;
    this._sfxTargetGain = 0.85;

    // Multi-theme buffer cache & async race guards
    this.themes = MUSIC_THEMES;
    this.currentThemeId = this._loadSavedThemeId();
    this._themeBuffers = new Map();
    this._themeLoopBounds = new Map();
    this._themeLoadPromises = new Map();
    this._fadingSources = [];
    this._loadGeneration = 0;

    // Active playback state with exact pause/resume offset tracking
    this.menuMusic = null;
    this.bgMusic = null;
    this.bgmAudioBuffer = null;
    this.bgmSource = null;
    this.bgmSourceGain = null;
    this._musicWantPlaying = false; // false | "menu" | "game"
    this._isPausedInMenuPreview = false;
    this._bgmPauseOffset = 0;
    this._bgmOffsetAtRateStart = 0;
    this._bgmRateStartCtxTime = 0;
    this._bgmActiveRate = 1.0;
    this._bgmLoopLength = 30.0;

    // Pre-allocated reusable noise buffers (zero per-SFX GC allocations)
    this._snareBuffer = null;
    this._hihatBuffer = null;
    this._slideBuffer = null;
    this._trainPassBuffer = null;

    // Legacy optional HTML audio handles
    this.trainHornAudio = null;
    this.trainPassAudio = null;

    // Web Audio lookahead fallback synthesizer (zero setTimeout jitter)
    this.isBgmSynthesizing = false;
    this.bgmTimer = null;
    this.bgmStep = 0;
    this.bgmTempo = 128;
    this._nextNoteTime = 0;

    // Subway Surfers consecutive coin streak pitch arpeggio
    this.lastCoinTime = 0;
    this.consecutiveCoins = 0;
    this._lastSpeedRatio = -1;
  }

  _loadSavedThemeId() {
    try {
      const saved = globalThis.localStorage?.getItem(THEME_STORAGE_KEY);
      if (saved && MUSIC_THEMES.some((t) => t.id === saved)) {
        return saved;
      }
    } catch (e) {}
    return MUSIC_THEMES[0].id;
  }

  getMusicThemes() {
    return this.themes;
  }

  getCurrentTheme() {
    return this.themes.find((t) => t.id === this.currentThemeId) || this.themes[0];
  }

  init() {
    if (this.isInitialized) return;
    try {
      const AudioContextClass = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (AudioContextClass) {
        this.ctx = new AudioContextClass();

        // Master bus limiter prevents digital clipping when music + rapid coins + train horn stack
        if (typeof this.ctx.createDynamicsCompressor === "function") {
          this.masterLimiter = this.ctx.createDynamicsCompressor();
          const now = this.ctx.currentTime;
          this.masterLimiter.threshold.setValueAtTime(-6, now);
          this.masterLimiter.knee.setValueAtTime(12, now);
          this.masterLimiter.ratio.setValueAtTime(8, now);
          this.masterLimiter.attack.setValueAtTime(0.003, now);
          this.masterLimiter.release.setValueAtTime(0.15, now);
          this.masterLimiter.connect(this.ctx.destination);
        }
        const masterOut = this.masterLimiter || this.ctx.destination;

        this.bgmMasterGain = this.ctx.createGain();
        this.bgmMasterGain.gain.setValueAtTime(this.isMuted ? 0 : this._bgmTargetGain, this.ctx.currentTime);
        this.bgmMasterGain.connect(masterOut);

        this.sfxMasterGain = this.ctx.createGain();
        this.sfxMasterGain.gain.setValueAtTime(this.isMuted ? 0 : this._sfxTargetGain, this.ctx.currentTime);
        this.sfxMasterGain.connect(masterOut);

        // Pre-generate reusable noise buffers to prevent per-beat/per-SFX GC allocations
        const sr = this.ctx.sampleRate;
        const snareSize = Math.floor(sr * 0.12);
        this._snareBuffer = this.ctx.createBuffer(1, snareSize, sr);
        const sData = this._snareBuffer.getChannelData(0);
        for (let i = 0; i < snareSize; i++) sData[i] = (Math.random() * 2 - 1) * Math.exp(-i / (snareSize * 0.35));

        const hihatSize = Math.floor(sr * 0.035);
        this._hihatBuffer = this.ctx.createBuffer(1, hihatSize, sr);
        const hData = this._hihatBuffer.getChannelData(0);
        for (let i = 0; i < hihatSize; i++) hData[i] = (Math.random() * 2 - 1);

        const slideSize = Math.floor(sr * 0.32);
        this._slideBuffer = this.ctx.createBuffer(1, slideSize, sr);
        const slData = this._slideBuffer.getChannelData(0);
        for (let i = 0; i < slideSize; i++) slData[i] = (Math.random() * 2 - 1) * Math.exp(-i / (slideSize * 0.45));

        const trainSize = Math.floor(sr * 1.2);
        this._trainPassBuffer = this.ctx.createBuffer(1, trainSize, sr);
        const trData = this._trainPassBuffer.getChannelData(0);
        for (let i = 0; i < trainSize; i++) trData[i] = (Math.random() * 2 - 1);

        this.isInitialized = true;
        // Silently preload active saved MP3 theme immediately so it plays cleanly with zero synth fallback glitch
        this.loadThemeBuffer(this.currentThemeId);
      }
    } catch (e) {
      // AudioContext unavailable
    }
  }

  _getSfxDestination() {
    return this.sfxMasterGain || this.ctx?.destination || null;
  }

  ensureContext() {
    if (!this.ctx) this.init();
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  suspendContext() {
    this._snapshotPlaybackOffset();
    this.stopProceduralBgm();
    if (this.ctx && this.ctx.state === "running") {
      this.ctx.suspend().catch(() => {});
    }
  }

  _computeLoopBounds(buffer, expectedDuration = 0) {
    const dur = buffer.duration;
    let start = 0;
    try {
      const ch = buffer.getChannelData(0);
      const maxScan = Math.min(ch.length, Math.floor(buffer.sampleRate * 0.12));
      for (let i = 0; i < maxScan; i++) {
        if (Math.abs(ch[i]) > 0.002) {
          const t = i / buffer.sampleRate;
          // Trim only decoder-added priming padding (>4ms); preserve exact 0ms gapless starts
          if (t > 0.004 && t < 0.09) start = t;
          break;
        }
      }
    } catch (e) {}

    let end = dur;
    if (expectedDuration > 1.0 && start + expectedDuration <= dur + 0.01) {
      end = Math.min(dur, start + expectedDuration);
    } else if (dur > start + 0.1) {
      end = dur;
    }
    return { start, end, length: Math.max(0.1, end - start) };
  }

  async loadThemeBuffer(themeId = this.currentThemeId) {
    const theme = this.themes.find((t) => t.id === themeId) || this.themes[0];
    if (!this.ctx) return null;
    if (this._themeBuffers.has(theme.id)) {
      return this._themeBuffers.get(theme.id);
    }
    if (this._themeLoadPromises.has(theme.id)) {
      return this._themeLoadPromises.get(theme.id);
    }

    const loadPromise = (async () => {
      try {
        const versionedUrl = `${theme.url}?v=${AUDIO_ASSET_VERSION}`;
        const resp = await fetch(versionedUrl, { cache: "no-cache" });
        if (!resp.ok) return null;
        const ab = await resp.arrayBuffer();
        if (!this.ctx) return null;
        const decoded = await this.ctx.decodeAudioData(ab);
        const bounds = this._computeLoopBounds(decoded, theme.expectedDuration);
        this._themeBuffers.set(theme.id, decoded);
        this._themeLoopBounds.set(theme.id, bounds);
        return decoded;
      } catch (e) {
        return null;
      } finally {
        this._themeLoadPromises.delete(theme.id);
      }
    })();

    this._themeLoadPromises.set(theme.id, loadPromise);
    return loadPromise;
  }

  // Backward-compatible alias
  async loadBgmBuffer() {
    return this.loadThemeBuffer(this.currentThemeId);
  }

  _snapshotPlaybackOffset() {
    if (!this.bgmSource || !this.ctx || !this._bgmLoopLength) return;
    const elapsed = Math.max(0, this.ctx.currentTime - this._bgmRateStartCtxTime) * this._bgmActiveRate;
    this._bgmPauseOffset = (this._bgmOffsetAtRateStart + elapsed) % this._bgmLoopLength;
    this._bgmOffsetAtRateStart = this._bgmPauseOffset;
    this._bgmRateStartCtxTime = this.ctx.currentTime;
  }

  _startBufferPlayback(buffer, bounds, offset = 0, rate = this._bgmActiveRate) {
    if (this.isMuted || !this.ctx || !buffer || !this.bgmMasterGain) return false;
    this.stopProceduralBgm();
    this.stopBgmBuffer(false);

    try {
      const safeBounds = bounds || { start: 0, end: buffer.duration, length: Math.max(0.1, buffer.duration) };
      const safeOffset = ((offset % safeBounds.length) + safeBounds.length) % safeBounds.length;
      const now = this.ctx.currentTime;

      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.loopStart = safeBounds.start;
      source.loopEnd = safeBounds.end;
      source.playbackRate.setValueAtTime(rate, now);

      const sourceGain = this.ctx.createGain();
      sourceGain.gain.setValueAtTime(0.0001, now);
      sourceGain.gain.linearRampToValueAtTime(1.0, now + 0.06);

      source.connect(sourceGain);
      sourceGain.connect(this.bgmMasterGain);
      source.start(now, safeBounds.start + safeOffset);

      this.bgmAudioBuffer = buffer;
      this.bgmSource = source;
      this.bgmSourceGain = sourceGain;
      this._bgmLoopLength = safeBounds.length;
      this._bgmActiveRate = rate;
      this._bgmOffsetAtRateStart = safeOffset;
      this._bgmRateStartCtxTime = now;
      this._bgmPauseOffset = safeOffset;
      return true;
    } catch (e) {
      return false;
    }
  }

  stopBgmBuffer(preserveOffset = false) {
    if (preserveOffset) {
      this._snapshotPlaybackOffset();
    }
    const oldSource = this.bgmSource;
    const oldGain = this.bgmSourceGain;
    this.bgmSource = null;
    this.bgmSourceGain = null;

    if (oldSource) {
      // Stop any previously fading sources immediately so rapid theme switches never overlap audio!
      if (this._fadingSources && this._fadingSources.length > 0) {
        for (let i = 0; i < this._fadingSources.length; i++) {
          const prev = this._fadingSources[i];
          try { prev.source.onended = null; prev.source.stop(); } catch (_) {}
          try { prev.source.disconnect(); prev.gain?.disconnect(); } catch (_) {}
        }
        this._fadingSources.length = 0;
      }
      try {
        if (this.ctx && oldGain) {
          const now = this.ctx.currentTime;
          oldGain.gain.cancelScheduledValues(now);
          oldGain.gain.setValueAtTime(Math.max(0.0001, oldGain.gain.value), now);
          oldGain.gain.linearRampToValueAtTime(0.0001, now + 0.02);
          oldSource.stop(now + 0.025);
          const entry = { source: oldSource, gain: oldGain };
          this._fadingSources.push(entry);
          oldSource.onended = () => {
            try {
              oldSource.disconnect();
              oldGain.disconnect();
            } catch (e) {}
            const idx = this._fadingSources.indexOf(entry);
            if (idx >= 0) this._fadingSources.splice(idx, 1);
          };
        } else {
          oldSource.stop();
          oldSource.disconnect();
          if (oldGain) oldGain.disconnect();
        }
      } catch (e) {
        try { oldSource.disconnect(); } catch (_) {}
        try { if (oldGain) oldGain.disconnect(); } catch (_) {}
      }
    }
  }

  _beginThemePlayback(mode, restart = false) {
    this._musicWantPlaying = mode;
    this._isPausedInMenuPreview = false;

    if (this.isMuted) return;
    this.ensureContext();
    if (!this.ctx) return;

    const theme = this.getCurrentTheme();
    const cachedBuffer = this._themeBuffers.get(theme.id);
    if (restart) {
      this._bgmPauseOffset = 0;
      this._bgmActiveRate = 1.0;
      this._lastSpeedRatio = -1;
    }

    const targetRate = mode === "menu" ? 1.0 : this._bgmActiveRate;
    const startOffset = restart ? 0 : this._bgmPauseOffset;
    const gen = ++this._loadGeneration;

    if (this.bgmMasterGain) {
      const now = this.ctx.currentTime;
      this.bgmMasterGain.gain.cancelScheduledValues(now);
      this.bgmMasterGain.gain.setTargetAtTime(this._bgmTargetGain, now, 0.03);
    }

    // If same theme buffer is already playing smoothly and we aren't restarting, just tune rate
    if (!restart && this.bgmSource && this.bgmAudioBuffer === cachedBuffer && cachedBuffer) {
      try {
        this._snapshotPlaybackOffset();
        this._bgmActiveRate = targetRate;
        this.bgmSource.playbackRate.setTargetAtTime(targetRate, this.ctx.currentTime, 0.08);
      } catch (e) {}
      return;
    }

    if (cachedBuffer) {
      this._startBufferPlayback(
        cachedBuffer,
        this._themeLoopBounds.get(theme.id),
        startOffset,
        targetRate
      );
      return;
    }

    // Wait cleanly for the real MP3 theme to decode instead of blasting the old retro synth!
    // Only fall back to the procedural synth if fetch/decode genuinely fails (e.g., offline without cache).
    this.bgmTempo = theme.bpm || 128;
    this.stopProceduralBgm();
    this.stopBgmBuffer(false);

    this.loadThemeBuffer(theme.id).then((decoded) => {
      if (
        gen !== this._loadGeneration ||
        this.isMuted ||
        this._musicWantPlaying !== mode ||
        this.currentThemeId !== theme.id ||
        !this.ctx
      ) {
        return;
      }
      if (decoded) {
        this._startBufferPlayback(
          decoded,
          this._themeLoopBounds.get(theme.id),
          restart ? 0 : this._bgmPauseOffset,
          this._musicWantPlaying === "menu" ? 1.0 : this._bgmActiveRate
        );
      } else {
        this.startProceduralBgm();
      }
    });
  }

  playMenuMusic(restart = false) {
    this._bgmActiveRate = 1.0;
    this._lastSpeedRatio = -1;
    this._beginThemePlayback("menu", restart);
  }

  pauseMenuMusic() {
    this._musicWantPlaying = false;
    this._loadGeneration++;
    this.stopBgmBuffer(true);
    this.stopProceduralBgm();
  }

  stopMenuMusic() {
    this._musicWantPlaying = false;
    this._loadGeneration++;
    this.stopBgmBuffer(false);
    this.stopProceduralBgm();
    this._bgmPauseOffset = 0;
  }

  playMusic(restart = false) {
    this._beginThemePlayback("game", restart);
  }

  pauseMusic() {
    this._musicWantPlaying = false;
    this._isPausedInMenuPreview = false;
    this._loadGeneration++;
    this.stopBgmBuffer(true);
    this.stopProceduralBgm();
  }

  stopMusic() {
    this._musicWantPlaying = false;
    this._isPausedInMenuPreview = false;
    this._loadGeneration++;
    this.stopBgmBuffer(false);
    this.stopProceduralBgm();
    this._bgmPauseOffset = 0;
    this._bgmActiveRate = 1.0;
    this._lastSpeedRatio = -1;
  }

  setMusicTheme(themeId, previewIfAllowed = true) {
    const found = this.themes.find((t) => t.id === themeId);
    if (!found) return this.getCurrentTheme();

    this.currentThemeId = found.id;
    try {
      globalThis.localStorage?.setItem(THEME_STORAGE_KEY, found.id);
    } catch (e) {}

    this._bgmPauseOffset = 0;
    this._bgmActiveRate = 1.0;
    this._lastSpeedRatio = -1;
    this.bgmTempo = found.bpm || 128;

    const appState = globalThis.window?.gameEngine3D?.state;
    const shouldPlayNow =
      previewIfAllowed &&
      !this.isMuted &&
      (this._musicWantPlaying !== false || appState === "menu" || appState === "paused" || appState === "playing");

    if (shouldPlayNow) {
      const mode = appState === "menu" ? "menu" : "game";
      this._beginThemePlayback(mode, true);
      if (appState === "paused") {
        this._isPausedInMenuPreview = true;
      }
    } else {
      // Preload silently so next play/resume starts instantaneously
      this._loadGeneration++;
      this.stopBgmBuffer(false);
      this.stopProceduralBgm();
      if (this.ctx) this.loadThemeBuffer(found.id);
    }

    return found;
  }

  cycleMusicTheme() {
    const idx = this.themes.findIndex((t) => t.id === this.currentThemeId);
    const next = this.themes[(idx + 1) % this.themes.length];
    return this.setMusicTheme(next.id, true);
  }

  /**
   * Speed-Adaptive Soundtrack: Smoothly accelerates up to +12% without zipper clicks
   */
  updateSpeed(currentSpeed, initialSpeed, maxSpeed) {
    const span = (maxSpeed - initialSpeed) || 1;
    const speedRatio = Math.max(0, Math.min(1, (currentSpeed - initialSpeed) / span));
    if (Math.abs(speedRatio - this._lastSpeedRatio) < 0.008) return;
    this._lastSpeedRatio = speedRatio;

    const targetRate = 1.0 + speedRatio * 0.12;
    if (this.bgmSource && this.ctx) {
      try {
        this._snapshotPlaybackOffset();
        this._bgmActiveRate = targetRate;
        this.bgmSource.playbackRate.setTargetAtTime(targetRate, this.ctx.currentTime, 0.12);
      } catch (e) {}
    } else {
      this._bgmActiveRate = targetRate;
    }

    const baseBpm = this.getCurrentTheme().bpm || 128;
    this.bgmTempo = baseBpm + speedRatio * 18;
  }

  toggleMute() {
    this.isMuted = !this.isMuted;
    if (this.menuMusic) this.menuMusic.muted = this.isMuted;
    if (this.bgMusic) this.bgMusic.muted = this.isMuted;

    if (this.isMuted) {
      if (this.ctx) {
        const now = this.ctx.currentTime;
        if (this.bgmMasterGain) {
          this.bgmMasterGain.gain.cancelScheduledValues(now);
          this.bgmMasterGain.gain.setTargetAtTime(0, now, 0.02);
        }
        if (this.sfxMasterGain) {
          this.sfxMasterGain.gain.cancelScheduledValues(now);
          this.sfxMasterGain.gain.setTargetAtTime(0, now, 0.02);
        }
      }
      this.pauseMusic();
    } else {
      if (this.ctx) {
        const now = this.ctx.currentTime;
        if (this.bgmMasterGain) {
          this.bgmMasterGain.gain.cancelScheduledValues(now);
          this.bgmMasterGain.gain.setTargetAtTime(this._bgmTargetGain, now, 0.03);
        }
        if (this.sfxMasterGain) {
          this.sfxMasterGain.gain.cancelScheduledValues(now);
          this.sfxMasterGain.gain.setTargetAtTime(this._sfxTargetGain, now, 0.03);
        }
      }
      const appState = globalThis.window?.gameEngine3D?.state;
      if (appState === "playing") {
        this.playMusic(false);
      } else if (appState === "menu") {
        this.playMenuMusic(false);
      }
    }
    return this.isMuted;
  }

  // =========================================================================
  // LOW-JITTER WEB AUDIO LOOKAHEAD FALLBACK SYNTH (Zero setTimeout Drift)
  // =========================================================================
  startProceduralBgm() {
    if (this.isBgmSynthesizing || this.isMuted || !this.ctx) return;
    this.isBgmSynthesizing = true;
    this.bgmStep = 0;
    this._nextNoteTime = this.ctx.currentTime + 0.05;
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    this._runSynthScheduler();
    this.bgmTimer = setInterval(() => this._runSynthScheduler(), 25);
  }

  stopProceduralBgm() {
    this.isBgmSynthesizing = false;
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  _runSynthScheduler() {
    if (!this.isBgmSynthesizing || this.isMuted || !this.ctx) return;
    const now = this.ctx.currentTime;
    // Prevent catch-up burst after background tab throttling
    if (this._nextNoteTime < now - 0.1) {
      this._nextNoteTime = now + 0.03;
    }
    const lookahead = 0.12;
    while (this._nextNoteTime < now + lookahead) {
      const stepInterval = (60 / this.bgmTempo) / 4;
      this.scheduleBgmStep(this._nextNoteTime, stepInterval);
      this._nextNoteTime += stepInterval;
    }
  }

  scheduleBgmStep(t, stepInterval) {
    if (!this.isBgmSynthesizing || this.isMuted || !this.ctx) return;
    const step = this.bgmStep % 32;

    if (step % 4 === 0) {
      this.synthKick(t);
    }

    if (step % 8 === 4) {
      this.synthSnare(t);
    } else if (step === 14 || step === 30) {
      this.synthSnare(t, 0.12);
    }

    if (step % 2 === 0) {
      this.synthHiHat(t, 0.06);
    } else {
      this.synthHiHat(t, 0.14);
    }

    const bassPattern = [
      73.42, 0, 73.42, 87.31, 0, 98.00, 0, 110.00,
      130.81, 0, 110.00, 98.00, 87.31, 0, 98.00, 73.42,
      73.42, 0, 73.42, 87.31, 0, 98.00, 0, 146.83,
      130.81, 110.00, 98.00, 0, 87.31, 98.00, 110.00, 73.42
    ];
    const bassFreq = bassPattern[step];
    if (bassFreq > 0) {
      this.synthBass(t, bassFreq, stepInterval * 0.85);
    }

    const pluckMelody = {
      0: 587.33, 2: 587.33, 4: 698.46, 6: 783.99,
      8: 880.00, 10: 783.99, 12: 698.46, 14: 587.33,
      16: 523.25, 18: 587.33, 20: 698.46, 22: 783.99,
      24: 880.00, 26: 1046.50, 28: 880.00, 30: 783.99
    };
    if (pluckMelody[step]) {
      this.synthPluck(t, pluckMelody[step], stepInterval * 1.6);
    }

    if (step === 0 || step === 12 || step === 16 || step === 26) {
      const brassNote = step === 0 ? 293.66 : (step === 12 ? 349.23 : 392.00);
      this.synthBrass(t, brassNote, stepInterval * 2.0);
    }

    this.bgmStep++;
  }

  synthKick(t) {
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.frequency.setValueAtTime(155, t);
      osc.frequency.exponentialRampToValueAtTime(42, t + 0.11);
      gain.gain.setValueAtTime(0.55, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
      osc.connect(gain);
      gain.connect(this.bgmMasterGain);
      osc.start(t);
      osc.stop(t + 0.14);
    } catch (e) {}
  }

  synthSnare(t, vol = 0.28) {
    try {
      if (!this._snareBuffer) return;
      const noise = this.ctx.createBufferSource();
      noise.buffer = this._snareBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(1800, t);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.bgmMasterGain);
      noise.start(t);
      noise.stop(t + 0.12);
    } catch (e) {}
  }

  synthHiHat(t, vol = 0.08) {
    try {
      if (!this._hihatBuffer) return;
      const noise = this.ctx.createBufferSource();
      noise.buffer = this._hihatBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = "highpass";
      filter.frequency.setValueAtTime(8000, t);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.bgmMasterGain);
      noise.start(t);
      noise.stop(t + 0.035);
    } catch (e) {}
  }

  synthBass(t, freq, dur) {
    try {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, t);
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(800, t);
      filter.frequency.exponentialRampToValueAtTime(160, t + dur);
      gain.gain.setValueAtTime(0.38, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.bgmMasterGain);
      osc.start(t);
      osc.stop(t + dur);
    } catch (e) {}
  }

  synthPluck(t, freq, dur) {
    try {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, t);

      const oscAttack = this.ctx.createOscillator();
      const gainAttack = this.ctx.createGain();
      oscAttack.type = "triangle";
      oscAttack.frequency.setValueAtTime(freq * 2.8, t);
      gainAttack.gain.setValueAtTime(0.18, t);
      gainAttack.gain.exponentialRampToValueAtTime(0.001, t + 0.025);
      oscAttack.connect(gainAttack);
      gainAttack.connect(this.bgmMasterGain);
      oscAttack.start(t);
      oscAttack.stop(t + 0.03);

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(2400, t);
      filter.frequency.exponentialRampToValueAtTime(400, t + dur);
      gain.gain.setValueAtTime(0.24, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.bgmMasterGain);
      osc.start(t);
      osc.stop(t + dur);
    } catch (e) {}
  }

  synthBrass(t, freq, dur) {
    try {
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc1.type = "sawtooth";
      osc2.type = "sawtooth";
      osc1.frequency.setValueAtTime(freq, t);
      osc2.frequency.setValueAtTime(freq * 1.008, t);
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(950, t);
      filter.Q.setValueAtTime(3.0, t);
      gain.gain.setValueAtTime(0.15, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(this.bgmMasterGain);
      osc1.start(t);
      osc2.start(t);
      osc1.stop(t + dur);
      osc2.stop(t + dur);
    } catch (e) {}
  }

  // =========================================================================
  // SOUND EFFECTS (All routed through master limiter via sfxMasterGain)
  // =========================================================================
  playJump() {
    if (this.isMuted) return;
    this.ensureContext();
    const out = this._getSfxDestination();
    if (!this.ctx || !out) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(260, now);
      osc.frequency.exponentialRampToValueAtTime(680, now + 0.14);
      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.005, now + 0.16);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.18);
    } catch (e) {}
  }

  playDive() {
    if (this.isMuted) return;
    this.ensureContext();
    const out = this._getSfxDestination();
    if (!this.ctx || !out) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sawtooth";
      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(1200, now);
      filter.frequency.exponentialRampToValueAtTime(180, now + 0.16);

      osc.frequency.setValueAtTime(540, now);
      osc.frequency.exponentialRampToValueAtTime(95, now + 0.17);
      gain.gain.setValueAtTime(0.25, now);
      gain.gain.exponentialRampToValueAtTime(0.005, now + 0.18);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.20);
    } catch (e) {}
  }

  playSlide() {
    if (this.isMuted) return;
    this.ensureContext();
    const out = this._getSfxDestination();
    if (!this.ctx || !out) return;
    try {
      const now = this.ctx.currentTime;
      if (this._slideBuffer) {
        const noise = this.ctx.createBufferSource();
        noise.buffer = this._slideBuffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.setValueAtTime(1100, now);
        filter.frequency.exponentialRampToValueAtTime(280, now + 0.30);
        filter.Q.setValueAtTime(2.2, now);
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.42, now);
        gain.gain.exponentialRampToValueAtTime(0.005, now + 0.32);
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(out);
        noise.start(now);
        noise.stop(now + 0.34);
      }

      const osc = this.ctx.createOscillator();
      const oscGain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(75, now + 0.28);
      oscGain.gain.setValueAtTime(0.18, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(oscGain);
      oscGain.connect(out);
      osc.start(now);
      osc.stop(now + 0.30);
    } catch (e) {}
  }

  playCoin(multiplier = 1) {
    if (this.isMuted) return;
    this.ensureContext();
    const out = this._getSfxDestination();
    if (!this.ctx || !out) return;
    try {
      const now = this.ctx.currentTime;
      if (now - this.lastCoinTime < 0.32) {
        this.consecutiveCoins = Math.min(10, this.consecutiveCoins + 1);
      } else {
        this.consecutiveCoins = 0;
      }
      this.lastCoinTime = now;

      const semitoneStep = this.consecutiveCoins;
      const pitchMultiplier = Math.pow(2, semitoneStep / 12);
      const baseFreq = (880 + Math.min(220, (multiplier - 1) * 35)) * pitchMultiplier;

      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const gain1 = this.ctx.createGain();
      const gain2 = this.ctx.createGain();

      osc1.type = "sine";
      osc1.frequency.setValueAtTime(baseFreq, now);
      osc1.frequency.exponentialRampToValueAtTime(baseFreq * 1.04, now + 0.08);

      osc2.type = "triangle";
      osc2.frequency.setValueAtTime(baseFreq * 2.0, now);
      osc2.frequency.exponentialRampToValueAtTime(baseFreq * 2.5, now + 0.05);

      const vol = 0.14;
      gain1.gain.setValueAtTime(vol, now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

      gain2.gain.setValueAtTime(vol * 0.40, now);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

      osc1.connect(gain1);
      gain1.connect(out);
      osc2.connect(gain2);
      gain2.connect(out);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.14);
      osc2.stop(now + 0.09);
    } catch (e) {}
  }

  playTrainHorn() {
    if (this.isMuted) return;
    this.ensureContext();

    if (this.trainHornAudio) {
      try {
        const sound = this.trainHornAudio.cloneNode();
        sound.volume = 0.95;
        const p = sound.play();
        if (p !== undefined) {
          p.catch(() => this.synthTrainHorn());
        }
        return;
      } catch (e) {}
    }
    this.synthTrainHorn();
  }

  synthTrainHorn() {
    const out = this._getSfxDestination();
    if (!this.ctx || !out) return;
    try {
      const now = this.ctx.currentTime;
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc1.type = "sawtooth";
      osc2.type = "sawtooth";
      osc1.frequency.setValueAtTime(155, now);
      osc2.frequency.setValueAtTime(233, now);
      osc1.frequency.linearRampToValueAtTime(152, now + 0.65);
      osc2.frequency.linearRampToValueAtTime(228, now + 0.65);

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(950, now);
      filter.frequency.linearRampToValueAtTime(500, now + 0.65);
      filter.Q.setValueAtTime(3.5, now);

      gain.gain.setValueAtTime(0.01, now);
      gain.gain.linearRampToValueAtTime(0.45, now + 0.08);
      gain.gain.setValueAtTime(0.45, now + 0.45);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.70);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(out);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.72);
      osc2.stop(now + 0.72);
    } catch (e) {}
  }

  playTrainPass() {
    if (this.isMuted) return;
    this.ensureContext();

    if (this.trainPassAudio) {
      try {
        const sound = this.trainPassAudio.cloneNode();
        sound.volume = 0.90;
        const p = sound.play();
        if (p !== undefined) {
          p.catch(() => this.synthTrainPass());
        }
        return;
      } catch (e) {}
    }
    this.synthTrainPass();
  }

  synthTrainPass() {
    const out = this._getSfxDestination();
    if (!this.ctx || !out) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const oscGain = this.ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(45, now);
      osc.frequency.exponentialRampToValueAtTime(35, now + 1.2);

      const oscFilt = this.ctx.createBiquadFilter();
      oscFilt.type = "lowpass";
      oscFilt.frequency.setValueAtTime(140, now);

      oscGain.gain.setValueAtTime(0.01, now);
      oscGain.gain.linearRampToValueAtTime(0.55, now + 0.35);
      oscGain.gain.exponentialRampToValueAtTime(0.005, now + 1.2);

      osc.connect(oscFilt);
      oscFilt.connect(oscGain);
      oscGain.connect(out);

      osc.start(now);
      osc.stop(now + 1.25);

      if (this._trainPassBuffer) {
        const noise = this.ctx.createBufferSource();
        noise.buffer = this._trainPassBuffer;

        const noiseFilt = this.ctx.createBiquadFilter();
        noiseFilt.type = "bandpass";
        noiseFilt.frequency.setValueAtTime(350, now);
        noiseFilt.frequency.linearRampToValueAtTime(800, now + 0.35);
        noiseFilt.frequency.linearRampToValueAtTime(220, now + 1.2);
        noiseFilt.Q.setValueAtTime(2.0, now);

        const noiseGain = this.ctx.createGain();
        noiseGain.gain.setValueAtTime(0.01, now);
        noiseGain.gain.linearRampToValueAtTime(0.50, now + 0.35);
        noiseGain.gain.exponentialRampToValueAtTime(0.005, now + 1.2);

        noise.connect(noiseFilt);
        noiseFilt.connect(noiseGain);
        noiseGain.connect(out);

        noise.start(now);
        noise.stop(now + 1.25);
      }
    } catch (e) {}
  }

  playHit() {
    if (this.isMuted) return;
    this.ensureContext();
    const out = this._getSfxDestination();
    if (!this.ctx || !out) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(30, now + 0.45);
      gain.gain.setValueAtTime(0.6, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.48);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.5);
    } catch (e) {}
  }

  playLaser() {
    if (this.isMuted) return;
    this.ensureContext();
    const out = this._getSfxDestination();
    if (!this.ctx || !out) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(1600, now);
      osc.frequency.exponentialRampToValueAtTime(250, now + 0.12);
      gain.gain.setValueAtTime(0.3, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.15);
    } catch (e) {}
  }

  playPowerup() {
    if (this.isMuted) return;
    this.ensureContext();
    const out = this._getSfxDestination();
    if (!this.ctx || !out) return;
    try {
      const now = this.ctx.currentTime;
      const notes = [440, 554.37, 659.25, 880];
      notes.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, now + idx * 0.06);
        gain.gain.setValueAtTime(0.25, now + idx * 0.06);
        gain.gain.exponentialRampToValueAtTime(0.01, now + idx * 0.06 + 0.12);
        osc.connect(gain);
        gain.connect(out);
        osc.start(now + idx * 0.06);
        osc.stop(now + idx * 0.06 + 0.14);
      });
    } catch (e) {}
  }

  playShieldBreak() {
    if (this.isMuted) return;
    this.ensureContext();
    const out = this._getSfxDestination();
    if (!this.ctx || !out) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "square";
      osc.frequency.setValueAtTime(600, now);
      osc.frequency.exponentialRampToValueAtTime(80, now + 0.28);
      gain.gain.setValueAtTime(0.4, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.32);
    } catch (e) {}
  }

  playDialogue(type) {
    if (this.isMuted) return;
    this.ensureContext();
    const out = this._getSfxDestination();
    if (!this.ctx || !out) return;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";

      let f1 = 800, f2 = 1200, dur = 0.15;
      if (type === "bujji") { f1 = 700; f2 = 1400; dur = 0.18; }
      else if (type === "jetpack") { f1 = 500; f2 = 1600; dur = 0.25; }
      else if (type === "magnet") { f1 = 600; f2 = 900; dur = 0.15; }
      else if (type === "shield") { f1 = 400; f2 = 1100; dur = 0.2; }
      else if (type === "laser") { f1 = 1100; f2 = 400; dur = 0.12; }
      else if (type === "complex") { f1 = 300; f2 = 1800; dur = 0.35; }
      else if (type === "milestone") { f1 = 650; f2 = 1300; dur = 0.22; }

      osc.frequency.setValueAtTime(f1, now);
      osc.frequency.exponentialRampToValueAtTime(f2, now + dur);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + dur);

      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + dur + 0.05);
    } catch (e) {}
  }
}
