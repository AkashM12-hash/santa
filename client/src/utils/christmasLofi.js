// Classic original "Jingle Bells" arrangement (warm piano/chime + room reverb)

const BPM = 112;
const BEAT = 60 / BPM;

// Classic Jingle Bells harmony (paired with each 2-beat/4-beat bar)
const SONG_BARS = [
  // Bar 1-4: "Jingle bells, jingle bells, jingle all the way" (C -> C -> F -> C)
  { chord: [130.81, 261.63, 329.63, 392.0], notes: [[659.25, 0.5], [659.25, 0.5], [659.25, 1.0]] },
  { chord: [130.81, 261.63, 329.63, 392.0], notes: [[659.25, 0.5], [659.25, 0.5], [659.25, 1.0]] },
  { chord: [130.81, 261.63, 329.63, 392.0], notes: [[659.25, 0.5], [783.99, 0.5], [523.25, 0.75], [587.33, 0.25]] },
  { chord: [130.81, 261.63, 329.63, 392.0], notes: [[659.25, 2.0]] },

  // Bar 5-8: "Oh what fun it is to ride in a one-horse open sleigh" (F -> C -> D7 -> G7)
  { chord: [174.61, 261.63, 349.23, 440.0], notes: [[698.46, 0.5], [698.46, 0.5], [698.46, 0.75], [698.46, 0.25]] },
  { chord: [130.81, 261.63, 329.63, 392.0], notes: [[698.46, 0.5], [659.25, 0.5], [659.25, 0.5], [659.25, 0.5]] },
  { chord: [146.83, 293.66, 369.99, 440.0], notes: [[659.25, 0.5], [587.33, 0.5], [587.33, 0.5], [659.25, 0.5]] },
  { chord: [196.0, 246.94, 293.66, 349.23], notes: [[587.33, 1.0], [783.99, 1.0]] },

  // Bar 9-12: "Jingle bells, jingle bells, jingle all the way"
  { chord: [130.81, 261.63, 329.63, 392.0], notes: [[659.25, 0.5], [659.25, 0.5], [659.25, 1.0]] },
  { chord: [130.81, 261.63, 329.63, 392.0], notes: [[659.25, 0.5], [659.25, 0.5], [659.25, 1.0]] },
  { chord: [130.81, 261.63, 329.63, 392.0], notes: [[659.25, 0.5], [783.99, 0.5], [523.25, 0.75], [587.33, 0.25]] },
  { chord: [130.81, 261.63, 329.63, 392.0], notes: [[659.25, 2.0]] },

  // Bar 13-16: "Oh what fun it is to ride in a one-horse open sleigh!" (F -> C -> G7 -> C)
  { chord: [174.61, 261.63, 349.23, 440.0], notes: [[698.46, 0.5], [698.46, 0.5], [698.46, 0.75], [698.46, 0.25]] },
  { chord: [130.81, 261.63, 329.63, 392.0], notes: [[698.46, 0.5], [659.25, 0.5], [659.25, 0.5], [659.25, 0.5]] },
  { chord: [196.0, 246.94, 293.66, 349.23], notes: [[783.99, 0.5], [783.99, 0.5], [698.46, 0.5], [587.33, 0.5]] },
  { chord: [130.81, 261.63, 329.63, 392.0], notes: [[523.25, 2.5]] },
];

/**
 * Create a smooth synthetic room reverb impulse response.
 */
function createReverbImpulse(ctx, seconds = 2.2, decay = 2.6) {
  const rate = ctx.sampleRate;
  const length = Math.floor(rate * seconds);
  const impulse = ctx.createBuffer(2, length, rate);

  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
    }
  }
  return impulse;
}

class ChristmasLofiPlayer {
  constructor() {
    this.ctx = null;
    this.dryBus = null;
    this.wetBus = null;
    this.isPlaying = false;
    this.timerId = null;
    this.barIndex = 0;
    this.nextNoteTime = 0;
  }

  init() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioCtx();

    const master = this.ctx.createGain();
    master.gain.value = 0.95;

    // Gentle compressor so the song is loud, clear, and never clips
    const compressor = this.ctx.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.knee.value = 18;
    compressor.ratio.value = 4;

    // Gentle warm tone-shaping filter
    const warmth = this.ctx.createBiquadFilter();
    warmth.type = 'lowpass';
    warmth.frequency.value = 3400;
    warmth.Q.value = 0.4;

    // Soft room reverb
    const convolver = this.ctx.createConvolver();
    convolver.buffer = createReverbImpulse(this.ctx, 1.8, 2.8);

    const reverbGain = this.ctx.createGain();
    reverbGain.gain.value = 0.3;

    this.dryBus = this.ctx.createGain();
    this.dryBus.gain.value = 1.0;

    this.wetBus = this.ctx.createGain();
    this.wetBus.gain.value = 1.0;

    this.dryBus.connect(warmth);
    this.wetBus.connect(convolver);
    convolver.connect(reverbGain);
    reverbGain.connect(warmth);

    warmth.connect(compressor);
    compressor.connect(master);
    master.connect(this.ctx.destination);
  }

  /**
   * Warm felt-piano / Rhodes voice with soft attack and gentle 2nd harmonic.
   */
  playWarmKey(freq, time, duration, peakGain = 0.22) {
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const env = this.ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, time);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, time);

    const harmGain = this.ctx.createGain();
    harmGain.gain.setValueAtTime(0.14, time);
    harmGain.gain.exponentialRampToValueAtTime(0.01, time + Math.min(duration * 0.6, 0.5));

    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(peakGain, time + 0.035);
    env.gain.exponentialRampToValueAtTime(peakGain * 0.45, time + duration * 0.45);
    env.gain.exponentialRampToValueAtTime(0.0001, time + duration + 0.35);

    osc1.connect(env);
    osc2.connect(harmGain);
    harmGain.connect(env);

    env.connect(this.dryBus);
    env.connect(this.wetBus);

    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + duration + 0.4);
    osc2.stop(time + duration + 0.4);
  }

  playChordPad(chordNotes, time, duration) {
    const [bass, ...upper] = chordNotes;
    const bassOsc = this.ctx.createOscillator();
    const bassGain = this.ctx.createGain();
    bassOsc.type = 'sine';
    bassOsc.frequency.setValueAtTime(bass, time);

    bassGain.gain.setValueAtTime(0.0001, time);
    bassGain.gain.linearRampToValueAtTime(0.24, time + 0.05);
    bassGain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    bassOsc.connect(bassGain);
    bassGain.connect(this.dryBus);
    bassOsc.start(time);
    bassOsc.stop(time + duration + 0.05);

    upper.forEach((freq) => {
      this.playWarmKey(freq, time, duration, 0.11);
    });
  }

  scheduleLoop = () => {
    if (!this.isPlaying || !this.ctx) return;

    while (this.nextNoteTime < this.ctx.currentTime + 0.6) {
      const bar = SONG_BARS[this.barIndex];
      const barDuration = bar.notes.reduce((sum, [, beats]) => sum + beats * BEAT, 0);

      // Play the classic chord at the start of each bar
      this.playChordPad(bar.chord, this.nextNoteTime, barDuration);

      // Schedule each melody note in the bar
      let noteTime = this.nextNoteTime;
      for (const [freq, beats] of bar.notes) {
        const dur = beats * BEAT;
        this.playWarmKey(freq, noteTime, dur * 0.92, 0.42);
        noteTime += dur;
      }

      this.nextNoteTime += barDuration;
      this.barIndex = (this.barIndex + 1) % SONG_BARS.length;
    }

    this.timerId = setTimeout(this.scheduleLoop, 150);
  };

  start() {
    this.init();

    // iOS Safari requires resume() and an initial audio node to be triggered
    // synchronously inside the user's tap/click handler.
    if (this.ctx.state === 'suspended') {
      try {
        const silentBuffer = this.ctx.createBuffer(1, 1, 22050);
        const source = this.ctx.createBufferSource();
        source.buffer = silentBuffer;
        source.connect(this.ctx.destination);
        source.start(0);
      } catch {
        // Ignore if buffer unlock fails
      }
      this.ctx.resume().catch(() => {});
    }

    if (this.isPlaying) return true;
    this.isPlaying = true;
    this.nextNoteTime = this.ctx.currentTime + 0.05;
    this.scheduleLoop();
    return true;
  }

  stop() {
    this.isPlaying = false;
    if (this.timerId) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend();
    }
  }
}

export const christmasLofi = new ChristmasLofiPlayer();
