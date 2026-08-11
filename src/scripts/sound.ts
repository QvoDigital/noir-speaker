import { onFirstInteraction, prefersReducedMotion } from "./utils";

/**
 * A genuine generative ambient pad built with the Web Audio API — not a
 * pre-recorded file. The canvas visualizer reads real frequency data from
 * an AnalyserNode, so what is drawn is what is actually being synthesized.
 * Both the hero's "Play the room tone" button and the Sound section's
 * transport control this same engine.
 */
class RoomTone {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private voices: { osc: OscillatorNode; gain: GainNode }[] = [];
  private filter: BiquadFilterNode | null = null;
  private filterLfo: OscillatorNode | null = null;
  private noise: AudioBufferSourceNode | null = null;
  private noiseGain: GainNode | null = null;
  private playing = false;
  private volume = 0.55;

  private ensureContext() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0;
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.82;
      this.master.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  getAnalyser(): AnalyserNode | null {
    return this.analyser;
  }

  isPlaying(): boolean {
    return this.playing;
  }

  setVolume(v: number): void {
    this.volume = v;
    if (this.master && this.ctx) {
      this.master.gain.linearRampToValueAtTime(
        this.playing ? v * 0.16 : 0,
        this.ctx.currentTime + 0.15
      );
    }
  }

  async toggle(): Promise<boolean> {
    const ctx = this.ensureContext();
    if (ctx.state === "suspended") await ctx.resume();

    if (this.playing) {
      this.stop();
    } else {
      this.start();
    }
    return this.playing;
  }

  private start(): void {
    const ctx = this.ensureContext();
    if (!this.master) return;

    // Dark, low pad: root + fifth + soft major-ish overtone, all detuned
    // slightly against each other for a slow, breathing beat pattern —
    // evokes a room tone rather than a musical phrase.
    const freqs = [55, 82.4, 110, 164.8]; // A1, E2, A2, E3
    this.filter = ctx.createBiquadFilter();
    this.filter.type = "lowpass";
    this.filter.frequency.value = 420;
    this.filter.Q.value = 0.7;
    this.filter.connect(this.master);

    this.voices = freqs.map((f, i) => {
      const osc = ctx.createOscillator();
      osc.type = i % 2 === 0 ? "sine" : "triangle";
      osc.frequency.value = f * (1 + (Math.random() - 0.5) * 0.004);
      const gain = ctx.createGain();
      gain.gain.value = 1 / (i + 1.6);
      osc.connect(gain);
      gain.connect(this.filter!);
      osc.start();
      return { osc, gain };
    });

    this.filterLfo = ctx.createOscillator();
    this.filterLfo.frequency.value = 0.05;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 180;
    this.filterLfo.connect(lfoGain);
    lfoGain.connect(this.filter.frequency);
    this.filterLfo.start();

    // A very quiet layer of filtered noise — the actual "air" of a room,
    // and it gives the visualizer real content across the spectrum instead
    // of a single spike from the sine/triangle pad alone.
    const noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    this.noise = ctx.createBufferSource();
    this.noise.buffer = noiseBuffer;
    this.noise.loop = true;
    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = "bandpass";
    noiseFilter.frequency.value = 1400;
    noiseFilter.Q.value = 0.5;
    this.noiseGain = ctx.createGain();
    this.noiseGain.gain.value = 0.05;
    this.noise.connect(noiseFilter);
    noiseFilter.connect(this.noiseGain);
    this.noiseGain.connect(this.master!);
    this.noise.start();

    this.master.gain.cancelScheduledValues(ctx.currentTime);
    this.master.gain.setValueAtTime(0, ctx.currentTime);
    this.master.gain.linearRampToValueAtTime(this.volume * 0.16, ctx.currentTime + 1.4);

    this.playing = true;
  }

  private stop(): void {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx;
    this.master.gain.cancelScheduledValues(ctx.currentTime);
    this.master.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.6);

    const voices = this.voices;
    const lfo = this.filterLfo;
    const noise = this.noise;
    window.setTimeout(() => {
      voices.forEach((v) => {
        try {
          v.osc.stop();
        } catch {
          /* already stopped */
        }
      });
      try {
        noise?.stop();
      } catch {
        /* already stopped */
      }
      try {
        lfo?.stop();
      } catch {
        /* already stopped */
      }
    }, 650);

    this.voices = [];
    this.filterLfo = null;
    this.noise = null;
    this.playing = false;
  }
}

export function initSound(): void {
  const tone = new RoomTone();

  const heroBtn = document.getElementById("sound-toggle");
  const sectionBtn = document.getElementById("sound-play");
  const sectionLabel = document.getElementById("sound-play-label");
  const volumeInput = document.getElementById("sound-volume") as HTMLInputElement | null;
  const canvas = document.getElementById("sound-canvas") as HTMLCanvasElement | null;

  const setButtons = (playing: boolean) => {
    [heroBtn, sectionBtn].forEach((b) => b?.setAttribute("aria-pressed", String(playing)));
    if (sectionLabel) sectionLabel.textContent = playing ? "Pause room tone" : "Play room tone";
  };

  const handleToggle = async () => {
    const playing = await tone.toggle();
    setButtons(playing);
  };

  heroBtn?.addEventListener("click", handleToggle);
  sectionBtn?.addEventListener("click", handleToggle);

  volumeInput?.addEventListener("input", () => {
    tone.setVolume(Number(volumeInput.value) / 100);
  });
  tone.setVolume(Number(volumeInput?.value ?? 55) / 100);

  // Stop playback if the tab is hidden a long while, so nothing hums along
  // silently in a background tab.
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && tone.isPlaying()) {
      handleToggle();
    }
  });

  if (!canvas) return;
  const ctx2d = canvas.getContext("2d");
  if (!ctx2d) return;

  let cw = 0;
  let ch = 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    cw = rect.width;
    ch = rect.height;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = cw * dpr;
    canvas.height = ch * dpr;
    ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  window.addEventListener("resize", resize);

  let pointerX = 0.5;
  canvas.addEventListener(
    "pointermove",
    (e) => {
      const rect = canvas.getBoundingClientRect();
      pointerX = (e.clientX - rect.left) / rect.width;
    },
    { passive: true }
  );

  const reduced = prefersReducedMotion();
  const barCount = 64;
  let idleData = new Float32Array(barCount);
  let t = 0;

  function draw() {
    ctx2d!.clearRect(0, 0, cw, ch);
    const analyser = tone.getAnalyser();
    const cx = cw / 2;
    const cy = ch / 2;
    const baseRadius = Math.min(cw, ch) * 0.16;

    let values: number[] = [];
    if (analyser && tone.isPlaying()) {
      const data = new Uint8Array(analyser.frequencyBinCount);
      analyser.getByteFrequencyData(data);
      // Log-scaled bin mapping (how real spectrum analyzers read) — without
      // it, a low, bass-heavy pad like ours lights up bin 0 and leaves
      // every other bar dark. Each bar's width in the spectrum grows
      // toward the high end, and a touch of neighbour-averaging smooths
      // the result into a continuous curve rather than jagged single bins.
      const maxBin = data.length - 1;
      for (let i = 0; i < barCount; i++) {
        const t0 = i / barCount;
        const t1 = (i + 1) / barCount;
        const lo = Math.floor(Math.pow(t0, 2.2) * maxBin);
        const hi = Math.max(lo + 1, Math.floor(Math.pow(t1, 2.2) * maxBin));
        let sum = 0;
        for (let b = lo; b < hi; b++) sum += data[b];
        const avg = sum / (hi - lo) / 255;
        values.push(Math.pow(avg, 0.7)); // gentle compression, keeps quiet bars visible
      }
    } else {
      // Idle state: a slow, quiet breathing waveform so the section never
      // looks broken or "off" before the visitor presses play.
      t += reduced ? 0 : 0.006;
      for (let i = 0; i < barCount; i++) {
        idleData[i] = 0.06 + Math.sin(t * 4 + i * 0.35) * 0.03 + 0.02;
      }
      values = Array.from(idleData);
    }

    for (let i = 0; i < barCount; i++) {
      const angle = (i / barCount) * Math.PI * 2;
      const proximity = 1 - Math.min(Math.abs(i / barCount - pointerX), 1 - Math.abs(i / barCount - pointerX)) * 2;
      const amp = values[i] * (1 + proximity * 0.5);
      const len = baseRadius * 0.5 + amp * baseRadius * 1.8;
      const x1 = cx + Math.cos(angle) * baseRadius;
      const y1 = cy + Math.sin(angle) * baseRadius;
      const x2 = cx + Math.cos(angle) * (baseRadius + len);
      const y2 = cy + Math.sin(angle) * (baseRadius + len);

      const grad = ctx2d!.createLinearGradient(x1, y1, x2, y2);
      grad.addColorStop(0, "rgba(201,162,75,0.15)");
      grad.addColorStop(1, `rgba(230,196,115,${0.25 + amp * 0.5})`);

      ctx2d!.strokeStyle = grad;
      ctx2d!.lineWidth = 2;
      ctx2d!.lineCap = "round";
      ctx2d!.beginPath();
      ctx2d!.moveTo(x1, y1);
      ctx2d!.lineTo(x2, y2);
      ctx2d!.stroke();
    }

    ctx2d!.beginPath();
    ctx2d!.fillStyle = "rgba(237,230,214,0.9)";
    ctx2d!.arc(cx, cy, 2.5, 0, Math.PI * 2);
    ctx2d!.fill();

    requestAnimationFrame(draw);
  }

  requestAnimationFrame(draw);

  // Warm up the AudioContext quietly on first interaction so pressing play
  // later doesn't stutter on context creation.
  onFirstInteraction(() => {
    /* context is created lazily on first toggle(); this hook is reserved
       for future warm-start behaviour and is intentionally inert. */
  });
}
