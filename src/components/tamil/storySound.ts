"use client";

// Sound for the story cartoons, made in the browser with the Web Audio API (no audio files to download):
// a soft Carnatic-style tune over a drone, background sounds for the place (birds, water, crickets),
// footsteps, speech "babble" and a pop for each speech bubble, and a sound for every action and effect.
// Everything is scheduled from the scene's start, so suspending the AudioContext pauses it in step with the picture.

export type SoundPlan = {
  total: number; // ms
  bg: string;
  fx: string[];
  mood: "bright" | "sad" | "tense";
  steps: number[]; // ms of each footstep
  bubbles: { start: number; dur: number; text: string }[];
  acts: { act: string; at: number }[];
  shakeAt: number | null;
  flashAt: number | null;
};

const SCALES = {
  bright: [0, 2, 4, 7, 9, 12, 14], // Mohanam (sa ri ga pa da)
  sad: [0, 2, 3, 7, 9, 12, 14], // Shivaranjani (sa ri gi pa da)
  tense: [0, 1, 4, 7, 8, 12, 13], // Mayamalavagowla-like (sa ri ga pa dha)
};
const SA = 261.63; // melody tonic (C4)

export class StorySound {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private music: GainNode | null = null;
  private scene: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private muted = false;

  /** Create the audio context (must be called from a tap or click). */
  ensure() {
    if (this.ctx || typeof window === "undefined") return this.ctx;
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.8;
    this.master.connect(this.ctx.destination);
    const len = this.ctx.sampleRate * 2;
    this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    let seed = 7;
    for (let i = 0; i < len; i++) { seed = (seed * 16807) % 2147483647; d[i] = (seed / 2147483647) * 2 - 1; }
    return this.ctx;
  }

  setMuted(m: boolean) {
    this.muted = m;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.8, this.ctx.currentTime, 0.05);
  }

  /** Lower the music while the Tamil voice reads. */
  duck(on: boolean) {
    if (this.music && this.ctx) this.music.gain.setTargetAtTime(on ? 0.12 : 0.32, this.ctx.currentTime, 0.2);
  }

  pause() { if (this.ctx?.state === "running") void this.ctx.suspend(); }
  resume() { if (this.ctx && this.ctx.state !== "running") void this.ctx.resume(); }

  stopScene() {
    if (!this.ctx || !this.scene) return;
    const old = this.scene;
    old.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
    setTimeout(() => old.disconnect(), 600);
    this.scene = null;
    this.music = null;
  }

  dispose() {
    this.stopScene();
    void this.ctx?.close();
    this.ctx = null;
  }

  /** Schedule every sound of a scene from now. */
  playScene(p: SoundPlan) {
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    this.stopScene();
    const bus = ctx.createGain();
    bus.gain.value = 1;
    bus.connect(this.master);
    this.scene = bus;
    this.music = ctx.createGain();
    this.music.gain.value = 0.32;
    this.music.connect(bus);
    const t0 = ctx.currentTime + 0.05;
    const at = (ms: number) => t0 + ms / 1000;
    const end = at(p.total + 800);

    this.tune(p.mood, t0, end);
    this.ambience(p.bg, p.fx, t0, end, bus);
    for (const s of p.steps) this.step(at(s), bus);
    for (const b of p.bubbles) {
      this.pop(at(b.start), bus);
      this.babble(at(b.start + 120), Math.min(b.dur - 400, 4200), b.text, bus);
    }
    for (const a of p.acts) this.act(a.act, at(a.at), bus);
    if (p.shakeAt !== null) this.boom(at(p.shakeAt), bus);
    if (p.fx.includes("lightning")) this.thunder(at(900), bus);
    if (p.fx.includes("splash")) this.splash(at(600), bus);
  }

  // ── building blocks ──
  private env(g: GainNode, t: number, peak: number, attack: number, decay: number) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  }
  private tone(type: OscillatorType, f0: number, f1: number, t: number, dur: number, peak: number, out: AudioNode, attack = 0.01) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    this.env(g, t, peak, attack, dur);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + attack + dur + 0.05);
  }
  private burst(t: number, dur: number, peak: number, filter: BiquadFilterType, freq: number, out: AudioNode, freqEnd?: number, q = 1) {
    const ctx = this.ctx!;
    const s = ctx.createBufferSource();
    s.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = filter;
    f.frequency.setValueAtTime(freq, t);
    if (freqEnd) f.frequency.exponentialRampToValueAtTime(freqEnd, t + dur);
    f.Q.value = q;
    const g = ctx.createGain();
    this.env(g, t, peak, Math.min(0.02, dur / 4), dur);
    s.connect(f).connect(g).connect(out);
    s.start(t, (t * 0.37) % 1.5);
    s.stop(t + dur + 0.1);
  }
  /** A steady noise bed (rain, water) between two times. */
  private bed(t: number, end: number, peak: number, filter: BiquadFilterType, freq: number, out: AudioNode, wobble = 0) {
    const ctx = this.ctx!;
    const s = ctx.createBufferSource();
    s.buffer = this.noise;
    s.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = filter;
    f.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.8);
    g.gain.setValueAtTime(peak, end - 0.8);
    g.gain.linearRampToValueAtTime(0.0001, end);
    if (wobble) {
      const lfo = ctx.createOscillator();
      const lg = ctx.createGain();
      lfo.frequency.value = 0.25;
      lg.gain.value = freq * wobble;
      lfo.connect(lg).connect(f.frequency);
      lfo.start(t);
      lfo.stop(end);
    }
    s.connect(f).connect(g).connect(out);
    s.start(t);
    s.stop(end);
  }

  private tune(mood: SoundPlan["mood"], t: number, end: number) {
    const out = this.music!;
    // Drone (tanpura-like): sa and pa, low and soft.
    for (const [f, v] of [[SA / 2, 0.05], [(SA / 2) * 1.5, 0.035], [SA / 4, 0.04]] as const) {
      const ctx = this.ctx!;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(v, t + 1.2);
      g.gain.setValueAtTime(v, end - 1);
      g.gain.linearRampToValueAtTime(0.0001, end);
      o.connect(g).connect(out);
      o.start(t);
      o.stop(end);
    }
    // Melody: a slow, repeating pentatonic phrase.
    const scale = SCALES[mood];
    const beat = mood === "sad" ? 0.62 : mood === "tense" ? 0.32 : 0.42;
    const phrase = mood === "tense" ? [0, 1, 0, 1, 2, 1, 0, -1] : [0, 2, 3, 4, 3, 2, 1, -1, 2, 4, 5, 4, 3, 1, 0, -1];
    let k = 0;
    for (let time = t + 1.2; time < end - 1; time += beat, k++) {
      const n = phrase[k % phrase.length];
      if (n < 0) continue;
      const f = SA * Math.pow(2, scale[n] / 12);
      this.tone("triangle", f, f, time, beat * 1.6, mood === "tense" ? 0.05 : 0.07, out, 0.03);
      if (mood === "tense" && k % 4 === 0) this.tone("sine", SA / 4, SA / 4.2, time, 0.4, 0.12, out);
    }
  }

  private ambience(bg: string, fx: string[], t: number, end: number, out: AudioNode) {
    const watery = bg === "river" || bg === "sea" || fx.includes("ripples");
    if (watery) this.bed(t, end, 0.05, "lowpass", 600, out, 0.5);
    if (fx.includes("rain")) this.bed(t, end, 0.09, "highpass", 1400, out);
    if (fx.includes("fire")) {
      this.bed(t, end, 0.04, "lowpass", 900, out);
      for (let time = t + 0.2; time < end; time += 0.13 + ((time * 7.3) % 0.25)) this.burst(time, 0.03, 0.08, "highpass", 2500, out);
    }
    if (bg === "night" || fx.includes("stars")) {
      for (let time = t + 0.5; time < end; time += 0.9) for (let i = 0; i < 3; i++) this.tone("sine", 4400, 4400, time + i * 0.07, 0.04, 0.012, out);
    } else if (["village", "garden", "field", "forest", "hill", "river"].includes(bg)) {
      for (let time = t + 0.8; time < end; time += 1.7 + ((time * 3.1) % 1.3)) {
        const base = 2400 + ((time * 997) % 1200);
        this.tone("sine", base, base * 1.35, time, 0.07, 0.025, out);
        this.tone("sine", base * 1.1, base * 1.5, time + 0.11, 0.06, 0.02, out);
      }
    }
  }

  private step(t: number, out: AudioNode) { this.burst(t, 0.05, 0.12, "bandpass", 650, out, 300, 1.5); }
  private pop(t: number, out: AudioNode) { this.tone("sine", 520, 880, t, 0.08, 0.12, out); }
  /** Cartoon speech: soft syllable blips whose pitch follows the letters of the line. */
  private babble(t: number, ms: number, text: string, out: AudioNode) {
    const chars = Array.from(text.replace(/\s+/g, ""));
    const n = Math.max(3, Math.floor(ms / 150));
    for (let i = 0; i < n; i++) {
      const c = chars[i % chars.length]?.codePointAt(0) ?? 3000;
      const f = 210 + (c % 9) * 18;
      this.tone("triangle", f, f * 0.94, t + i * 0.15, 0.07, 0.045, out);
    }
  }
  private boom(t: number, out: AudioNode) {
    this.tone("sine", 110, 38, t, 0.7, 0.35, out);
    this.burst(t, 0.5, 0.18, "lowpass", 500, out, 120);
  }
  private thunder(t: number, out: AudioNode) {
    this.burst(t, 0.15, 0.35, "highpass", 1800, out);
    this.burst(t + 0.05, 2.2, 0.3, "lowpass", 700, out, 90);
  }
  private splash(t: number, out: AudioNode) { this.burst(t, 0.55, 0.25, "bandpass", 1800, out, 700, 0.8); }
  private chime(t: number, notes: number[], out: AudioNode) {
    notes.forEach((n, i) => this.tone("sine", SA * 2 * Math.pow(2, n / 12), SA * 2 * Math.pow(2, n / 12), t + i * 0.09, 0.5, 0.07, out));
  }

  private act(act: string, t: number, out: AudioNode) {
    switch (act) {
      case "jump": this.tone("sine", 180, 620, t + 0.12, 0.25, 0.18, out); this.tone("sine", 620, 240, t + 0.4, 0.25, 0.12, out); this.step(t + 0.68, out); break;
      case "happy": this.chime(t, [0, 4, 7, 12], out); break;
      case "rise": this.burst(t, 0.7, 0.2, "bandpass", 300, out, 2600, 0.7); this.boom(t + 0.65, out); this.chime(t + 0.7, [0, 7, 12], out); break;
      case "angry": this.tone("sawtooth", 90, 70, t, 0.6, 0.08, out); this.burst(t, 0.5, 0.1, "lowpass", 400, out); break;
      case "cry": [0, 1, 2].forEach((i) => this.tone("triangle", 520 - i * 60, 470 - i * 60, t + i * 0.35, 0.3, 0.05, out)); break;
      case "bow": this.chime(t + 0.3, [7, 4, 0], out); break;
      case "wave": this.burst(t + 0.2, 0.3, 0.08, "bandpass", 900, out, 2200); break;
      case "point": this.tone("square", 900, 900, t + 0.35, 0.04, 0.04, out); break;
      case "think": this.tone("sine", 660, 700, t, 0.2, 0.05, out); this.tone("sine", 880, 940, t + 0.18, 0.25, 0.05, out); break;
      case "fly": for (let i = 0; i < 14; i++) this.burst(t + i * 0.09, 0.05, 0.08, "bandpass", 1200, out, 700); break;
    }
  }
}
