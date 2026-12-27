// Every sound is made here from oscillators and noise. There are no sound files.
"use strict";

class Band {
  constructor() { this.muted = false; }
  /** Browsers only allow sound after a tap or a key. */
  wake() {
    if (this.ctx) { if (this.ctx.state === "suspended") this.ctx.resume(); return; }
    const Ctx = window.AudioContext || window.webkitAudioContext; if (!Ctx) return;
    const c = this.ctx = new Ctx(), squash = c.createDynamicsCompressor(); this.out = c.createGain(); this.out.gain.value = this.muted ? 0 : .8; this.out.connect(squash); squash.connect(c.destination);
    this.music = c.createGain(); this.music.gain.value = 0; this.tone = c.createBiquadFilter(); this.tone.type = "lowpass"; this.tone.frequency.value = 14000; this.music.connect(this.tone); this.tone.connect(this.out);
    const b = this.hiss = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = c.createBufferSource(); s.buffer = b; s.loop = true; const f = c.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 5200; f.Q.value = .7; this.sizzle = c.createGain(); this.sizzle.gain.value = 0; s.connect(f); f.connect(this.sizzle); this.sizzle.connect(this.out); s.start();
    this.step = 0; this.next = c.currentTime + .05;
  }
  mute(on) { this.muted = on; if (this.ctx) this.out.gain.setTargetAtTime(on ? 0 : .8, this.ctx.currentTime, .02); }
  note(type, from, to, long, loud, { at = this.ctx.currentTime, into = this.out, cut = 0, soft = .004 } = {}) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(from, at); if (to !== from) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), at + long);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud, at + soft); g.gain.exponentialRampToValueAtTime(.0008, at + long);
    if (cut) { const f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.setValueAtTime(cut, at); f.frequency.exponentialRampToValueAtTime(Math.max(120, cut * .3), at + long); f.Q.value = 3; o.connect(f); f.connect(g); } else o.connect(g);
    g.connect(into); o.start(at); o.stop(at + long + .02);
  }
  puff(type, from, to, long, loud, { at = this.ctx.currentTime, into = this.out, q = 1 } = {}) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.hiss; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(from, at); f.frequency.exponentialRampToValueAtTime(to, at + long);
    g.gain.setValueAtTime(loud, at); g.gain.exponentialRampToValueAtTime(.0008, at + long); s.connect(f); f.connect(g); g.connect(into); s.start(at, Math.random() * .8); s.stop(at + long + .02);
  }
  play(name) {
    if (!this.ctx || this.ctx.state !== "running") return; const r = .93 + Math.random() * .14, t = this.ctx.currentTime;
    ({
      turn: () => this.puff("bandpass", 900 * r, 2600 * r, .13, .22),
      jump: () => { this.note("triangle", 240 * r, 620 * r, .2, .24); this.puff("bandpass", 700, 2000, .16, .12); },
      slide: () => this.puff("bandpass", 1900 * r, 380, .42, .32),
      land: () => { this.note("sine", 130 * r, 55, .12, .32); this.puff("lowpass", 900, 200, .08, .2); },
      drop: () => { // each drop in a row sounds a step higher
        this.row = t - (this.last || 0) < .55 ? Math.min((this.row || 0) + 1, 14) : 0; this.last = t; const s = [0, 3, 5, 7, 10], f = 587 * 2 ** ((s[this.row % 5] + 12 * (this.row / 5 | 0)) / 12); this.note("sine", f * .8, f, .09, .17); this.note("triangle", f * 2, f * 2, .16, .06, { at: t + .03 }); },
      crash: () => { this.puff("lowpass", 3200, 160, .5, .8); this.note("square", 170 * r, 42, .4, .3, { cut: 900 }); this.note("sawtooth", 700 * r, 240, .28, .1, { cut: 2400 }); },
      bump: () => { this.note("square", 220 * r, 90, .12, .2, { cut: 1200 }); this.puff("bandpass", 3000, 1200, .1, .25); },
      power: () => [0, 4, 7, 12, 16].forEach((n, i) => this.note("triangle", 440 * 2 ** (n / 12), 440 * 2 ** (n / 12), .34, .17, { at: t + i * .055 })),
      coffin: () => { this.puff("bandpass", 1700, 300, .4, .9, { q: 2 }); this.note("triangle", 300, 70, .3, .4); },
      ash: () => { this.puff("highpass", 5000, 700, 1.4, .5); [0, -1, -3, -5, -8, -12].forEach((n, i) => this.note("sawtooth", 294 * 2 ** (n / 12), 285 * 2 ** (n / 12), .5, .13, { at: t + i * .13, cut: 1800 })); },
      chime: () => [12, 7].forEach((n, i) => this.note("sine", 440 * 2 ** (n / 12), 440 * 2 ** (n / 12), 1.4, .13, { at: t + i * .28 })),
      click: () => this.note("triangle", 520, 760, .07, .16),
    })[name]?.();
  }
  /** Called every frame. `mood` is { on, sun, speed 0..1, dawn 0..1, flying }. */
  tick(mood) {
    const c = this.ctx; if (!c || c.state !== "running") return; const now = c.currentTime;
    this.sizzle.gain.setTargetAtTime(mood.sun ? .34 : 0, now, mood.sun ? .03 : .09); this.music.gain.setTargetAtTime(mood.on ? .55 : .16, now, .25);
    this.tone.frequency.setTargetAtTime(mood.flying ? 1500 : mood.on ? 14000 : 900, now, .15);
    if (this.next < now - .3) this.next = now + .03;
    while (this.next < now + .12) { this.beat(this.step, this.next, mood); this.next += 60 / (126 + mood.speed * 34) / 4; this.step = (this.step + 1) % 128; }
  }
  /** Sixteenths. Two bars each of D minor, B flat, G minor and A, like something from a crypt with a dance floor. */
  beat(i, at, mood) {
    const into = this.music, bar = i >> 4, s = i & 15, chord = [[0, 3, 7], [-4, 0, 3], [-7, -4, 0], [-5, -1, 2]][bar >> 1], hz = (n) => 146.83 * 2 ** (n / 12);
    if (s % 4 === 0) { this.note("sine", 150, 44, .17, .75, { at, into }); }
    if (s % 8 === 4) { this.puff("bandpass", 2100, 1500, .15, .42, { at, into }); this.note("triangle", 210, 130, .09, .22, { at, into }); }
    if (s % 2 === 0 || mood.dawn > .45) this.puff("highpass", 8000, 9000, s % 4 === 2 ? .09 : .035, .13, { at, into });
    if ([0, 3, 6, 8, 11, 14].includes(s)) this.note("sawtooth", hz(chord[0] - 12 + (s === 14 ? 12 : 0)), hz(chord[0] - 12 + (s === 14 ? 12 : 0)), .17, .33, { at, into, cut: 700 + mood.dawn * 900 });
    const arp = [0, 1, 2, 1, 3, 2, 1, 2][(s >> 1) % 8]; // a harpsichord, more or less
    if (s % 2 === 0) { const n = (arp === 3 ? chord[0] + 12 : chord[arp]) + 24; this.note("square", hz(n), hz(n), .15, .055, { at, into, cut: 5200 }); this.note("sawtooth", hz(n + 12), hz(n + 12), .1, .028, { at, into, cut: 7000 }); }
    if (s === 0 && bar % 2 === 0) for (const n of chord) for (const o of [0, 12]) this.note("sine", hz(n + o), hz(n + o), 3.4, .065, { at, into, soft: .12 });
    const tune = [[0, 12], [6, 10], [8, 7], [14, 3], [16, 5], [22, 7], [24, 3], [32, 12], [38, 15], [40, 14], [46, 12], [48, 10], [56, 7], [64, 8], [70, 7], [72, 5], [78, 3], [80, 5], [88, 8], [96, 7], [102, 9], [104, 11], [110, 14], [112, 13], [120, 9]].find(([k]) => k === i);
    if (tune && mood.on) this.note("triangle", hz(tune[1] + 12), hz(tune[1] + 12), .36, .17, { at, into, soft: .01 });
  }
}
