/**
 * A tanpura made from maths, not a recording (Karplus-Strong string synthesis):
 * a burst of noise in a short loop that loses a little brightness each time round.
 * Only starts after a click, so the site never makes noise uninvited.
 */
const SA = 138.59; // C sharp. Change this to move the whole tuning.
const TUNING = [SA * 0.75, SA, SA, SA / 2]; // Pa, Sa, Sa, low Sa

export class TanpuraSound {
  private ctx?: AudioContext;
  private notes: AudioBuffer[] = [];

  private start() {
    const ctx = (this.ctx = new AudioContext());
    this.notes = TUNING.map((hz) => {
      const rate = ctx.sampleRate, buf = ctx.createBuffer(1, rate * 5, rate), out = buf.getChannelData(0);
      const n = Math.round(rate / hz), loop = new Float32Array(n);
      for (let i = 0; i < n; i++) loop[i] = (Math.random() * 2 - 1) * Math.sin((Math.PI * i) / n);
      for (let i = 0; i < out.length; i++) {
        const a = loop[i % n], b = loop[(i + 1) % n];
        loop[i % n] = 0.9992 * (a * 0.72 + b * 0.28);
        // Gentle clipping that opens over time stands in for the buzz of the curved bridge.
        const buzz = 1.5 + 2.5 * Math.min(1, i / (rate * 0.5));
        out[i] = Math.tanh(a * buzz) * Math.min(1, i / 90) * Math.min(1, (out.length - i) / (rate * 0.8));
      }
      return buf;
    });
    return ctx;
  }

  pluck(string: number, delay = 0) {
    const ctx = this.ctx ?? this.start();
    void ctx.resume();
    const src = ctx.createBufferSource(), gain = ctx.createGain(), tone = ctx.createBiquadFilter();
    src.buffer = this.notes[string];
    tone.type = "lowpass"; tone.frequency.value = 3200;
    gain.gain.value = 0.16;
    src.connect(tone).connect(gain).connect(ctx.destination);
    src.start(ctx.currentTime + delay);
  }
  dispose() { void this.ctx?.close(); }
}
