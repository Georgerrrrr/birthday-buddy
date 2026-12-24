// A small original tune made in the browser with Web Audio: soft pad, music-box
// arpeggio, warm bass and a gentle hook. No audio files, nothing to license.

const BPM = 84;
const EIGHTH = 60 / BPM / 2;
const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

// Chords as MIDI roots + triad (C major key, 8 bars, loops).
const CHORDS: number[][] = [
  [48, 52, 55, 60], // C
  [45, 52, 57, 60], // Am
  [41, 53, 57, 60], // F
  [43, 55, 59, 62], // G
  [48, 52, 55, 60], // C
  [40, 52, 55, 59], // Em
  [41, 53, 57, 60], // F
  [43, 55, 59, 62], // G
];
const ARP = [0, 1, 2, 3, 2, 1, 2, 3];
// The hook, one entry per eighth note (null = rest). Two 4-bar phrases.
const _ = null;
const HOOK: (number | null)[] = [
  76, _, 79, _, 81, 79, 76, _,   72, _, 76, _, 74, _, 72, _,
  72, _, 69, 72, 77, _, 76, _,   74, _, 71, 74, 79, _, _, _,
  76, _, 79, _, 81, 79, 84, _,   83, _, 79, _, 76, _, 74, _,
  72, _, 77, 76, 74, _, 72, _,   71, _, 74, _, 72, _, _, _,
];

export class Tune {
  private ctx: AudioContext;
  private master: GainNode;
  private wet: GainNode;
  private step = 0;
  private next = 0;
  private timer: number | undefined;

  constructor() {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0;
    const comp = this.ctx.createDynamicsCompressor();
    this.master.connect(comp).connect(this.ctx.destination);
    // Soft room: a decaying-noise reverb.
    const verb = this.ctx.createConvolver();
    const len = this.ctx.sampleRate * 2.6;
    const ir = this.ctx.createBuffer(2, len, this.ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    }
    verb.buffer = ir;
    this.wet = this.ctx.createGain();
    this.wet.gain.value = 0.45;
    this.wet.connect(verb).connect(this.master);
  }

  private voice(freq: number, at: number, dur: number, gain: number, type: OscillatorType, attack = 0.005, cutoff = 2600) {
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    const f = this.ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = cutoff;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(gain, at + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(f).connect(g);
    g.connect(this.master);
    g.connect(this.wet);
    o.start(at);
    o.stop(at + dur + 0.05);
  }

  private schedule = () => {
    while (this.next < this.ctx.currentTime + 0.35) {
      const bar = Math.floor(this.step / 8) % CHORDS.length;
      const beat = this.step % 8;
      const chord = CHORDS[bar];
      const t = this.next;
      if (beat === 0) {
        this.voice(midi(chord[0] - 12), t, EIGHTH * 7, 0.11, "sine", 0.02, 400); // bass
        for (const n of chord.slice(1)) this.voice(midi(n), t, EIGHTH * 8.5, 0.028, "triangle", 0.6, 900); // pad
      }
      this.voice(midi(chord[ARP[beat]] + 12), t, 0.9, 0.035, "triangle", 0.004, 3000); // music box
      const h = HOOK[this.step % HOOK.length];
      if (h) {
        this.voice(midi(h), t, 1.3, 0.05, "sine", 0.01, 4000);
        this.voice(midi(h + 12), t, 0.5, 0.008, "sine", 0.005, 6000); // a little sparkle
      }
      this.step++;
      this.next += EIGHTH;
    }
  };

  async play(volume = 0.55) {
    await this.ctx.resume();
    if (this.timer === undefined) {
      this.next = this.ctx.currentTime + 0.1;
      this.timer = window.setInterval(this.schedule, 100);
    }
    const g = this.master.gain;
    g.cancelScheduledValues(this.ctx.currentTime);
    g.setValueAtTime(g.value, this.ctx.currentTime);
    g.linearRampToValueAtTime(volume, this.ctx.currentTime + 3); // fade in
  }

  pause() {
    const g = this.master.gain;
    const now = this.ctx.currentTime;
    g.cancelScheduledValues(now);
    g.setValueAtTime(g.value, now);
    g.linearRampToValueAtTime(0, now + 0.6);
    window.setTimeout(() => {
      window.clearInterval(this.timer);
      this.timer = undefined;
      if (this.master.gain.value < 0.01) void this.ctx.suspend();
    }, 700);
  }
}
