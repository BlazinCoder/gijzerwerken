/**
 * Geluid van de tuin, helemaal in de browser gemaakt (geen bestanden): zachte nachtwind, en een
 * metalen klank als een bloem opgloeit, alsof er licht op koper wordt getikt.
 * Staat standaard uit; de bezoeker zet het zelf aan.
 */

/** Mol-pentatonisch vanaf A: elke volgorde van bloemen klinkt goed samen */
const NOTES = [220, 261.63, 293.66, 329.63, 196, 392, 440, 329.63, 293.66, 220, 164.81];
/** Boventonen van een aangeslagen metalen staaf: verhouding, sterkte, uitklinktijd in seconden */
const PARTIALS: [number, number, number][] = [
  [1, 1, 3.6],
  [2.0, 0.34, 2.6],
  [2.756, 0.3, 1.9],
  [5.404, 0.13, 0.9],
  [8.933, 0.05, 0.4],
];

export class GardenSound {
  private ctx: BaseAudioContext;
  private out: GainNode;
  private room: ConvolverNode;
  private noise: AudioBuffer;
  private on = false;
  private disposed = false;

  constructor(ctx: BaseAudioContext) {
    this.ctx = ctx;
    const rate = ctx.sampleRate;

    this.out = ctx.createGain();
    this.out.gain.value = 0;
    this.out.connect(ctx.destination);

    // ruis met meer laag dan hoog, als basis voor de wind en het sissen
    this.noise = ctx.createBuffer(1, rate * 5, rate);
    const n = this.noise.getChannelData(0);
    let low = 0;
    for (let i = 0; i < n.length; i++) {
      low = low * 0.97 + (Math.random() * 2 - 1) * 0.03;
      n[i] = low * 6;
    }
    // begin en eind in elkaar laten overlopen, zodat de lus niet tikt
    const fade = Math.floor(rate * 0.25);
    for (let i = 0; i < fade; i++) {
      const t = i / fade;
      n[i] = n[i] * t + n[n.length - fade + i] * (1 - t);
    }

    // galm: een open, donkere ruimte
    const len = Math.floor(rate * 3.2);
    const impulse = ctx.createBuffer(2, len, rate);
    for (let c = 0; c < 2; c++) {
      const d = impulse.getChannelData(c);
      let smooth = 0;
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const k = 0.35 + t * 0.55; // steeds doffer
        smooth = smooth * k + (Math.random() * 2 - 1) * (1 - k);
        d[i] = smooth * Math.pow(1 - t, 3.2);
      }
    }
    this.room = ctx.createConvolver();
    this.room.buffer = impulse;
    const wet = ctx.createGain();
    wet.gain.value = 0.5;
    this.room.connect(wet).connect(this.out);

    this.wind(300, 0.055, 0.05);
    this.wind(720, 0.014, 0.083);
  }

  private wind(freq: number, level: number, speed: number) {
    const { ctx } = this;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = freq;
    filter.Q.value = 0.7;
    const gain = ctx.createGain();
    gain.gain.value = level;
    // de wind komt en gaat
    const lfo = ctx.createOscillator();
    lfo.frequency.value = speed;
    const depth = ctx.createGain();
    depth.gain.value = level * 0.65;
    lfo.connect(depth).connect(gain.gain);
    const sweep = ctx.createGain();
    sweep.gain.value = freq * 0.35;
    lfo.connect(sweep).connect(filter.frequency);
    src.connect(filter).connect(gain).connect(this.out);
    src.start(0, freq / 300);
    lfo.start();
  }

  /** Klank bij bloem `index`: een tik op metaal, met een kort sissen van het vuur */
  strike(index: number, at = this.ctx.currentTime) {
    if (!this.on) return;
    const { ctx } = this;
    const base = NOTES[index % NOTES.length];
    for (const [ratio, level, decay] of PARTIALS) {
      const f = base * ratio;
      if (f > 9000) continue;
      const osc = ctx.createOscillator();
      osc.frequency.value = f;
      osc.detune.value = (Math.random() - 0.5) * 6;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(0.075 * level, at + 0.012);
      g.gain.exponentialRampToValueAtTime(0.00005, at + decay);
      osc.connect(g);
      g.connect(this.out);
      g.connect(this.room);
      osc.start(at);
      osc.stop(at + decay + 0.05);
    }
    const hiss = ctx.createBufferSource();
    hiss.buffer = this.noise;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 2400;
    const hg = ctx.createGain();
    hg.gain.setValueAtTime(0, at);
    hg.gain.linearRampToValueAtTime(0.10, at + 0.08);
    hg.gain.exponentialRampToValueAtTime(0.0001, at + 1.3);
    hiss.connect(hp).connect(hg);
    hg.connect(this.out);
    hg.connect(this.room);
    hiss.start(at, Math.random() * 3, 1.5);
  }

  async setOn(on: boolean) {
    if (this.disposed) return;
    this.on = on;
    const t = this.ctx.currentTime;
    const ctx = this.ctx as AudioContext;
    if (on && ctx.state !== "running" && ctx.resume) {
      await ctx.resume().catch(() => {});
      if (!this.on) return; // intussen weer uitgezet of de pagina verlaten
    }
    this.out.gain.cancelScheduledValues(t);
    this.out.gain.setTargetAtTime(on ? 0.9 : 0, t, on ? 0.5 : 0.15);
  }

  dispose() {
    this.on = false;
    this.disposed = true;
    this.out.disconnect(); // meteen stil; de pagina sluit de AudioContext
  }
}
