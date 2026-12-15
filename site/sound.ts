// A major pentatonic, starting on A3. Both provinces use the same pitch scale.
const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26];

// A short stereo impulse with a quiet onset and a diffuse, decaying tail.
function room(ctx: AudioContext) {
  const impulse = ctx.createBuffer(2, Math.ceil(ctx.sampleRate * 0.85), ctx.sampleRate);
  let seed = 20240510;
  for (let channel = 0; channel < 2; channel++) {
    const samples = impulse.getChannelData(channel);
    for (let i = 0; i < samples.length; i++) {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      const t = i / ctx.sampleRate;
      samples[i] = (seed / 2147483648 - 1) * Math.min(1, t * 40) * Math.exp(-7 * t);
    }
  }
  return impulse;
}

export class StormSound {
  private ctx?: AudioContext;
  private impulse?: AudioBuffer;
  private fade?: () => void;

  // Called from a user gesture only. No audio nodes are made on page load.
  async enable(): Promise<void> {
    const ctx = this.ctx ??= new AudioContext();
    try {
      if (ctx.state !== "running") await ctx.resume();
      if (this.ctx === ctx) this.impulse ??= room(ctx);
    } catch (error) {
      if (this.ctx === ctx) this.disable();
      throw error;
    }
  }

  disable(): void {
    this.fade?.();
    this.fade = undefined;
    const ctx = this.ctx;
    this.ctx = undefined;
    this.impulse = undefined;
    if (ctx) setTimeout(() => void ctx.close(), 45);
  }

  playHour(observed: number, submitted: number, range: number,
           clock: "observed" | "submitted", speed: number): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== "running" || !this.impulse) return;
    this.fade?.();

    // A short scheduling lead keeps rapid slider input inside one audio block
    // from triggering several attacks at once.
    const now = ctx.currentTime + 0.008;
    const beat = 0.75 / Math.max(1, Math.min(speed, 4));
    const output = ctx.createGain();
    output.connect(ctx.destination);
    const notes: OscillatorNode[] = [];
    // One bus per hour, including the wet signal. Scrubbing can't pile up tails.
    this.fade = () => {
      const stop = ctx.currentTime;
      if (stop <= now) {
        output.disconnect();
        for (const note of notes) note.stop(stop);
        return;
      }
      output.gain.setTargetAtTime(0, stop, 0.005);
      for (const note of notes) note.stop(stop + 0.03);
      setTimeout(() => output.disconnect(), 40);
    };

    function tone(hz: number, peak: number, onset: number, attack: number, length: number, to: AudioNode) {
      const osc = to.context.createOscillator();
      const env = to.context.createGain();
      osc.frequency.value = hz;
      env.gain.setValueAtTime(0, onset);
      env.gain.linearRampToValueAtTime(peak, onset + attack);
      env.gain.exponentialRampToValueAtTime(0.00001, onset + length);
      osc.connect(env).connect(to);
      osc.start(onset);
      osc.stop(onset + length);
      notes.push(osc);
    }

    // Ottawa's hourly X range shapes a soft A–E pad even in report-free hours.
    const field = Math.sqrt(Math.max(0, Math.min(1, range / 1200)));
    const swell = 0.019 + 0.067 * field;
    for (const [hz, volume] of [[110, 1], [164.81, 0.58], [220.4, 0.42], [329.63, 0.27 * field]]) {
      if (volume) tone(hz, volume * swell, now, beat * 0.18, beat * 2.5, output);
    }
    if (!observed && !submitted) return;

    const space = ctx.createConvolver();
    space.buffer = this.impulse;
    const wet = ctx.createGain();
    wet.gain.value = 0.32;
    space.connect(wet).connect(output);

    for (const voice of ["observed", "submitted"] as const) {
      const glass = voice === "observed";
      const count = glass ? observed : submitted;
      if (count <= 0) continue;
      const lead = clock === voice;
      const stereo = ctx.createStereoPanner();
      stereo.pan.value = glass ? -0.45 : 0.45;
      stereo.connect(output);
      stereo.connect(space);
      const degree = Math.min(8, Math.round(1.55 * Math.log2(count)));
      const hz = 220 * 2 ** (scale[degree + (glass ? 3 : 0)] / 12);
      const level = (lead ? 1 : 0.42) * (0.054 + 0.065 * Math.sqrt(Math.min(1, count / 34)));
      const start = now + (lead ? 0 : beat * 0.13);
      tone(hz, level, start, 0.009, beat * 1.65, stereo);
      tone(hz * 2.001, level * (glass ? 0.29 : 0.16), start, 0.006, beat, stereo);
      tone(hz * (glass ? 4.01 : 3), level * 0.1, start, 0.006, beat * 0.6, stereo);
    }
  }
}
