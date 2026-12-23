// Sounds and background music, generated with the Web Audio API (no audio files).
// Exposes `GameAudio` with start(), setVolumes(), engine(), pickup(), success(),
// ring(), stopRing(), pickupPhone() and siren().
const GameAudio = (() => {
  "use strict";

  let context = null;
  let sfxBus;
  let musicBus;
  let echoInput;
  let noiseBuffer;
  const engine = {};
  const volumes = { sfx: 0.8, music: 0.4 };

  const midiToHz = note => 440 * 2 ** ((note - 69) / 12);

  // ----- Shared building blocks -----

  function makeEcho(destination) {
    const input = context.createGain();
    const delay = context.createDelay(1);
    const feedback = context.createGain();
    const tone = context.createBiquadFilter();
    delay.delayTime.value = 0.32;
    feedback.gain.value = 0.32;
    tone.type = "lowpass";
    tone.frequency.value = 2200;
    input.connect(delay);
    delay.connect(tone);
    tone.connect(feedback);
    feedback.connect(delay);
    tone.connect(destination);
    return input;
  }

  // A short note with attack/decay envelope.
  function note({ frequency, time, duration, type = "triangle", volume = 0.2, destination, attack = 0.01, echo = 0, detune = 0 }) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    oscillator.detune.value = detune;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(volume, time + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    oscillator.connect(gain);
    gain.connect(destination);
    if (echo) {
      const send = context.createGain();
      send.gain.value = echo;
      gain.connect(send);
      send.connect(destination === musicBus ? musicEcho : echoInput);
    }
    oscillator.start(time);
    oscillator.stop(time + duration + 0.05);
  }

  function noise({ time, duration, volume, destination, highpass = 6000 }) {
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    source.buffer = noiseBuffer;
    filter.type = "highpass";
    filter.frequency.value = highpass;
    gain.gain.setValueAtTime(volume, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(destination);
    source.start(time);
    source.stop(time + duration + 0.02);
  }

  // ----- Engine -----

  // A real combustion engine is a train of short exhaust pulses, not a tone.
  // We render a loop of 16 slightly irregular four-cylinder firing pulses at
  // idle speed and play it faster as the revs rise. A body resonance, soft
  // saturation and an intake hiss under throttle complete the sound.
  const idleFiring = 30;

  function makeEngineBuffer() {
    const rate = context.sampleRate;
    const pulses = 16;
    const length = Math.round(rate * pulses / idleFiring);
    const buffer = context.createBuffer(1, length, rate);
    const data = buffer.getChannelData(0);
    for (let k = 0; k < pulses; k++) {
      const start = Math.round((k / idleFiring + (Math.random() - 0.5) * 0.0008) * rate);
      const amplitude = 0.8 + Math.random() * 0.35;
      const thump = 55 + Math.random() * 25;
      let smooth = 0;
      for (let i = 0; i < rate * 0.03; i++) {
        const t = i / rate;
        const envelope = Math.exp(-t / 0.0065);
        smooth += ((Math.random() * 2 - 1) - smooth) * 0.25;
        const index = (start + i + length) % length;
        data[index] += amplitude * envelope * (0.65 * Math.sin(2 * Math.PI * thump * t) + 0.55 * smooth);
      }
    }
    // Uneven cylinders give the typical "lumpy" rhythm at half the firing rate.
    for (let i = 0; i < length; i++) data[i] += 0.12 * Math.sin(2 * Math.PI * (idleFiring / 2) * i / rate);
    const peak = data.reduce((max, value) => Math.max(max, Math.abs(value)), 0);
    for (let i = 0; i < length; i++) data[i] *= 0.9 / peak;
    return buffer;
  }

  function makeEngine() {
    engine.source = context.createBufferSource();
    engine.source.buffer = makeEngineBuffer();
    engine.source.loop = true;
    engine.filter = context.createBiquadFilter();
    engine.filter.type = "lowpass";
    engine.filter.frequency.value = 500;
    engine.filter.Q.value = 0.7;
    const body = context.createBiquadFilter();
    body.type = "peaking";
    body.frequency.value = 110;
    body.Q.value = 1;
    body.gain.value = 6;
    const saturation = context.createWaveShaper();
    const curve = new Float32Array(1024);
    for (let i = 0; i < curve.length; i++) curve[i] = Math.tanh(2 * (i / (curve.length - 1) * 2 - 1));
    saturation.curve = curve;
    engine.gain = context.createGain();
    engine.gain.gain.value = 0.0001;
    engine.source.connect(engine.filter);
    engine.filter.connect(body);
    body.connect(saturation);
    saturation.connect(engine.gain);
    engine.gain.connect(sfxBus);

    engine.intake = context.createBufferSource();
    engine.intake.buffer = noiseBuffer;
    engine.intake.loop = true;
    const intakeFilter = context.createBiquadFilter();
    intakeFilter.type = "bandpass";
    intakeFilter.frequency.value = 900;
    intakeFilter.Q.value = 0.8;
    engine.intakeGain = context.createGain();
    engine.intakeGain.gain.value = 0;
    engine.intake.connect(intakeFilter);
    intakeFilter.connect(engine.intakeGain);
    engine.intakeGain.connect(sfxBus);

    engine.source.start();
    engine.intake.start();
  }

  const gears = [0, 15, 30, 45, 65, Infinity];

  // `speed` in km/h of the game, `throttle` true while accelerating.
  function setEngine(speed, throttle = false) {
    if (!context || !engine.gain) return;
    const now = context.currentTime;
    const gear = gears.findIndex((limit, i) => speed < gears[i + 1]);
    const low = gears[gear];
    const high = Math.min(gears[gear + 1], 95);
    const fraction = Math.max(0, Math.min(1, (speed - low) / (high - low)));
    // Revs climb through each gear and drop back after shifting up.
    const revs = speed < 0.5 ? 0 : gear === 0 ? 0.15 + fraction * 0.7 : 0.4 + fraction * 0.55;
    const firing = idleFiring + revs * 75 + (throttle ? 4 : 0);
    engine.source.playbackRate.setTargetAtTime(firing / idleFiring, now, 0.09);
    engine.filter.frequency.setTargetAtTime(450 + revs * 1600 + (throttle ? 700 : 0), now, 0.08);
    engine.gain.gain.setTargetAtTime(0.065 + revs * 0.035 + (throttle ? 0.03 : 0), now, 0.1);
    engine.intakeGain.gain.setTargetAtTime(throttle ? 0.012 + revs * 0.02 : 0, now, 0.12);
  }

  // ----- Effects -----

  function pickup() {
    if (!context) return;
    const now = context.currentTime + 0.01;
    [72, 76, 79, 84].forEach((midi, i) => {
      const time = now + i * 0.075;
      note({ frequency: midiToHz(midi), time, duration: 0.35, type: "triangle", volume: 0.22, destination: sfxBus, echo: 0.35 });
      note({ frequency: midiToHz(midi + 12), time, duration: 0.2, type: "sine", volume: 0.08, destination: sfxBus });
    });
    noise({ time: now, duration: 0.15, volume: 0.05, destination: sfxBus, highpass: 8000 });
  }

  function success() {
    if (!context) return;
    const now = context.currentTime + 0.01;
    const fanfare = [[0, 67, 0.12], [0.12, 72, 0.12], [0.24, 76, 0.12], [0.36, 79, 0.3], [0.72, 76, 0.12], [0.84, 79, 0.9]];
    for (const [offset, midi, length] of fanfare) {
      note({ frequency: midiToHz(midi), time: now + offset, duration: length + 0.25, type: "square", volume: 0.07, destination: sfxBus, echo: 0.25 });
      note({ frequency: midiToHz(midi), time: now + offset, duration: length + 0.3, type: "triangle", volume: 0.18, destination: sfxBus });
    }
    for (const midi of [60, 64, 67, 72]) {
      note({ frequency: midiToHz(midi), time: now + 0.84, duration: 1.6, type: "triangle", volume: 0.07, attack: 0.05, destination: sfxBus });
    }
    for (let i = 0; i < 6; i++) {
      noise({ time: now + 0.84 + i * 0.09, duration: 0.12, volume: 0.04, destination: sfxBus, highpass: 9000 });
    }
  }

  // ----- Siren -----

  // German "Martinshorn": two tones (a' and d'') switching every 0.67 s.
  // Built once, then faded in and out.
  const siren = {};

  function makeSiren() {
    const low = 440;
    const high = 587.33;
    siren.lfo = context.createOscillator();
    siren.lfo.type = "square";
    siren.lfo.frequency.value = 0.75;
    const depth = context.createGain();
    depth.gain.value = (high - low) / 2;
    siren.lfo.connect(depth);
    const filter = context.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 2400;
    siren.gain = context.createGain();
    siren.gain.gain.value = 0;
    siren.oscillators = [["sawtooth", 0], ["square", 9]].map(([type, detune]) => {
      const oscillator = context.createOscillator();
      oscillator.type = type;
      oscillator.frequency.value = (high + low) / 2;
      oscillator.detune.value = detune;
      depth.connect(oscillator.frequency);
      oscillator.connect(filter);
      oscillator.start();
      return oscillator;
    });
    filter.connect(siren.gain);
    siren.gain.connect(sfxBus);
    siren.lfo.start();
  }

  function setSiren(on) {
    if (!context) return;
    if (!siren.gain) makeSiren();
    siren.gain.gain.setTargetAtTime(on ? 0.05 : 0, context.currentTime, on ? 0.02 : 0.08);
  }

  // ----- Phone -----

  let ringTimer = null;

  // Classic phone trill: two bursts of fast alternating tones, then a pause.
  function ringOnce() {
    const start = context.currentTime + 0.02;
    for (let burst = 0; burst < 2; burst++) {
      for (let i = 0; i < 12; i++) {
        const time = start + burst * 0.55 + i * 0.035;
        note({ frequency: i % 2 ? 1320 : 1760, time, duration: 0.04, type: "triangle", volume: 0.13, attack: 0.002, destination: sfxBus });
      }
    }
  }

  function ring() {
    if (!context) return;
    stopRing();
    ringOnce();
    ringTimer = setInterval(ringOnce, 2200);
  }

  function stopRing() {
    clearInterval(ringTimer);
    ringTimer = null;
  }

  function pickupPhone() {
    if (!context) return;
    const now = context.currentTime + 0.01;
    note({ frequency: 880, time: now, duration: 0.08, type: "sine", volume: 0.15, attack: 0.002, destination: sfxBus });
    note({ frequency: 1320, time: now + 0.08, duration: 0.12, type: "sine", volume: 0.15, attack: 0.002, destination: sfxBus });
  }

  // ----- Background music -----

  // An original, bouncy polka in C major at 132 BPM: oom-pah bass, xylophone
  // lead (every second pass played by a kazoo), wood block, and a "boing" and
  // a slide whistle for fun. Positions and lengths are in sixteenth notes;
  // notes are MIDI numbers.
  const polkaSixteenth = 60 / 132 / 4;
  const chords = {
    C: { root: 36, fifth: 43, notes: [60, 64, 67] },
    F: { root: 41, fifth: 36, notes: [60, 65, 69] },
    G: { root: 43, fifth: 38, notes: [59, 62, 67] },
    G7: { root: 43, fifth: 38, notes: [59, 65, 67] }
  };
  const bars = [
    ["C", [[0, 1, 75], [1, 1, 76], [2, 2, 79], [6, 2, 76], [8, 2, 79], [12, 4, 84]]],
    ["G", [[0, 2, 83], [2, 2, 81], [4, 2, 79], [6, 2, 77], [8, 4, 74], [12, 2, 79], [14, 2, 77]]],
    ["G7", [[0, 1, 73], [1, 1, 74], [2, 2, 77], [6, 2, 74], [8, 2, 77], [12, 4, 83]]],
    ["C", [[0, 2, 84], [2, 2, 83], [4, 2, 84], [6, 2, 79], [8, 4, 76]], "boing"],
    ["F", [[0, 1, 80], [1, 1, 81], [2, 2, 84], [6, 2, 81], [8, 2, 84], [12, 4, 89]]],
    ["C", [[0, 2, 88], [2, 2, 86], [4, 2, 84], [6, 2, 79], [8, 4, 76], [12, 2, 77], [14, 2, 78]]],
    ["G", [[0, 2, 79], [3, 1, 79], [4, 2, 81], [6, 2, 83], [8, 2, 86], [10, 2, 83], [12, 4, 79]]],
    ["C", [[0, 2, 84], [4, 2, 79], [8, 2, 72]], "whistle"]
  ];
  let musicEcho;
  let nextStep = 0;
  let nextStepTime = 0;
  let schedulerTimer = null;

  function xylophone(midi, time) {
    const frequency = midiToHz(midi);
    note({ frequency, time, duration: 0.35, type: "sine", volume: 0.2, attack: 0.002, destination: musicBus, echo: 0.2 });
    note({ frequency: frequency * 4, time, duration: 0.07, type: "sine", volume: 0.05, attack: 0.001, destination: musicBus });
  }

  // Sawtooth through a nasal band-pass with wobbly vibrato.
  function kazoo(midi, time, duration) {
    const oscillator = context.createOscillator();
    const vibrato = context.createOscillator();
    const depth = context.createGain();
    const nasal = context.createBiquadFilter();
    const gain = context.createGain();
    oscillator.type = "sawtooth";
    oscillator.frequency.value = midiToHz(midi);
    vibrato.frequency.value = 6.5;
    depth.gain.value = 22;
    nasal.type = "bandpass";
    nasal.frequency.value = 1100;
    nasal.Q.value = 1.4;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(0.09, time + 0.03);
    gain.gain.setValueAtTime(0.09, time + Math.max(0.03, duration - 0.04));
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    vibrato.connect(depth);
    depth.connect(oscillator.detune);
    oscillator.connect(nasal);
    nasal.connect(gain);
    gain.connect(musicBus);
    for (const source of [oscillator, vibrato]) {
      source.start(time);
      source.stop(time + duration + 0.05);
    }
  }

  // A sine whose pitch sweeps from `from` to `to` Hz, with optional wobble.
  function sweep({ time, duration, from, to, volume, wobble = 0, wobbleRate = 0 }) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(from, time);
    oscillator.frequency.exponentialRampToValueAtTime(to, time + duration * 0.8);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(volume, time + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    oscillator.connect(gain);
    gain.connect(musicBus);
    const sources = [oscillator];
    if (wobble) {
      const lfo = context.createOscillator();
      const depth = context.createGain();
      lfo.frequency.value = wobbleRate;
      depth.gain.value = wobble;
      lfo.connect(depth);
      depth.connect(oscillator.detune);
      sources.push(lfo);
    }
    for (const source of sources) {
      source.start(time);
      source.stop(time + duration + 0.05);
    }
  }

  function woodBlock(time, high) {
    note({ frequency: high ? 1250 : 950, time, duration: 0.06, type: "sine", volume: 0.1, attack: 0.001, destination: musicBus });
    noise({ time, duration: 0.02, volume: 0.03, destination: musicBus, highpass: 3000 });
  }

  function schedulePolkaStep(step, time) {
    const stepsPerLoop = bars.length * 16;
    const loop = Math.floor(step / stepsPerLoop);
    const inLoop = step % stepsPerLoop;
    const [chordName, melody, effect] = bars[Math.floor(inLoop / 16)];
    const chord = chords[chordName];
    const position = inLoop % 16;
    const kazooPass = loop % 2 === 1;

    for (const [start, length, midi] of melody) {
      if (start !== position) continue;
      if (kazooPass) kazoo(midi - 12, time, length * polkaSixteenth * 0.92);
      else xylophone(midi, time);
    }
    // Oom: bass on the beat, alternating root and fifth.
    if (position === 0 || position === 8) {
      const midi = position === 0 ? chord.root : chord.fifth;
      note({ frequency: midiToHz(midi), time, duration: 0.2, type: "triangle", volume: 0.28, attack: 0.004, destination: musicBus });
      note({ frequency: midiToHz(midi + 12), time, duration: 0.12, type: "square", volume: 0.03, attack: 0.004, destination: musicBus });
    }
    // Pah: short chord stab on the off-beat.
    if (position === 4 || position === 12) {
      for (const midi of chord.notes) {
        note({ frequency: midiToHz(midi), time, duration: 0.1, type: "square", volume: 0.022, attack: 0.003, destination: musicBus });
      }
      woodBlock(time, position === 12);
    }
    if (position % 4 === 2) noise({ time, duration: 0.03, volume: 0.015, destination: musicBus, highpass: 8000 });
    if (position === 12 && effect === "boing") {
      sweep({ time, duration: 0.45, from: 110, to: 420, volume: 0.16, wobble: 250, wobbleRate: 18 });
    }
    if (position === 12 && effect === "whistle") {
      sweep({ time, duration: 0.4, from: 520, to: 1700, volume: 0.09, wobble: 35, wobbleRate: 7 });
    }
  }

  // "O Tannenbaum" (traditional German carol) as a gentle waltz in F major at
  // 96 BPM for the winter map: glockenspiel lead (every second pass a soft
  // flute), oom-pah-pah bass and sleigh bells. Bars have 12 sixteenths; the
  // chords change per beat.
  const waltzSixteenth = 60 / 96 / 4;
  const waltzChords = {
    F: { root: 41, notes: [57, 60, 65] },
    Bb: { root: 46, notes: [58, 62, 65] },
    C7: { root: 36, notes: [58, 60, 64] }
  };
  const treeStart = [
    [["F", "F", "C7"], [[0, 3, 65], [3, 1, 65], [4, 4, 65], [8, 4, 67]]],
    [["F", "F", "F"], [[0, 3, 69], [3, 1, 69], [4, 6, 69], [10, 2, 69]]],
    [["C7", "C7", "C7"], [[0, 2, 67], [2, 2, 69], [4, 4, 70], [8, 4, 64]]]
  ];
  const tree = [
    ...treeStart,
    [["C7", "F", "F"], [[0, 4, 67], [4, 4, 65], [10, 2, 72]]],
    [["F", "Bb", "F"], [[0, 2, 72], [2, 2, 69], [4, 6, 74], [10, 2, 72]]],
    [["C7", "C7", "C7"], [[0, 2, 72], [2, 2, 70], [4, 6, 70], [10, 2, 70]]],
    [["C7", "C7", "C7"], [[0, 2, 70], [2, 2, 67], [4, 6, 72], [10, 2, 70]]],
    [["F", "F", "F"], [[0, 2, 70], [2, 2, 69], [4, 6, 69], [10, 2, 60]]],
    ...treeStart,
    [["C7", "F", "F"], [[0, 4, 67], [4, 4, 65], [8, 4, 60]]]
  ];

  // Struck metal bar with a bright overtone and a music-box echo.
  function glockenspiel(midi, time) {
    const frequency = midiToHz(midi + 12);
    note({ frequency, time, duration: 0.9, type: "sine", volume: 0.16, attack: 0.002, destination: musicBus, echo: 0.35 });
    note({ frequency: frequency * 2.76, time, duration: 0.18, type: "sine", volume: 0.035, attack: 0.001, destination: musicBus });
  }

  // Soft breathy flute: triangle with gentle vibrato.
  function flute(midi, time, duration) {
    const oscillator = context.createOscillator();
    const vibrato = context.createOscillator();
    const depth = context.createGain();
    const gain = context.createGain();
    oscillator.type = "triangle";
    oscillator.frequency.value = midiToHz(midi + 12);
    vibrato.frequency.value = 5;
    depth.gain.value = 12;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(0.12, time + 0.06);
    gain.gain.setValueAtTime(0.12, time + Math.max(0.06, duration - 0.08));
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    vibrato.connect(depth);
    depth.connect(oscillator.detune);
    oscillator.connect(gain);
    gain.connect(musicBus);
    noise({ time, duration: 0.05, volume: 0.008, destination: musicBus, highpass: 4000 });
    for (const source of [oscillator, vibrato]) {
      source.start(time);
      source.stop(time + duration + 0.05);
    }
  }

  function sleighBells(time, volume) {
    for (let i = 0; i < 3; i++) {
      noise({ time: time + i * 0.018, duration: 0.05, volume: volume * (1 - i * 0.25), destination: musicBus, highpass: 7500 });
    }
  }

  function scheduleTreeStep(step, time) {
    const stepsPerLoop = tree.length * 12;
    const loop = Math.floor(step / stepsPerLoop);
    const inLoop = step % stepsPerLoop;
    const [beatChords, melody] = tree[Math.floor(inLoop / 12)];
    const position = inLoop % 12;
    const flutePass = loop % 2 === 1;

    for (const [start, length, midi] of melody) {
      if (start !== position) continue;
      if (flutePass) flute(midi, time, length * waltzSixteenth * 0.95);
      else glockenspiel(midi, time);
    }
    if (position % 4 === 0) {
      const chord = waltzChords[beatChords[position / 4]];
      if (position === 0) {
        // Oom: bass on the downbeat.
        note({ frequency: midiToHz(chord.root), time, duration: 0.5, type: "triangle", volume: 0.24, attack: 0.006, destination: musicBus });
      } else {
        // Pah-pah: soft chords on beats two and three.
        for (const midi of chord.notes) {
          note({ frequency: midiToHz(midi), time, duration: 0.22, type: "sine", volume: 0.035, attack: 0.01, destination: musicBus });
        }
      }
      sleighBells(time, position === 0 ? 0.03 : 0.02);
    }
    if (position % 4 === 2) sleighBells(time, 0.012);
  }

  const songs = {
    polka: { sixteenth: polkaSixteenth, scheduleStep: schedulePolkaStep },
    tannenbaum: { sixteenth: waltzSixteenth, scheduleStep: scheduleTreeStep }
  };
  let song = songs.polka;

  function scheduler() {
    const lookahead = 0.15;
    while (nextStepTime < context.currentTime + lookahead) {
      if (volumes.music > 0) song.scheduleStep(nextStep, nextStepTime);
      nextStep++;
      nextStepTime += song.sixteenth;
    }
  }

  // "polka" or "tannenbaum"; a new song starts from its beginning.
  function setSong(name) {
    const next = songs[name] || songs.polka;
    if (next === song) return;
    song = next;
    nextStep = 0;
    if (context) nextStepTime = Math.max(nextStepTime, context.currentTime + 0.3);
  }

  function startMusic() {
    if (schedulerTimer) return;
    nextStepTime = context.currentTime + 0.1;
    schedulerTimer = setInterval(scheduler, 30);
  }

  // ----- Public API -----

  function applyVolumes() {
    if (!context) return;
    // Squared curve: the sliders feel more even to the ear.
    sfxBus.gain.setTargetAtTime(volumes.sfx ** 2, context.currentTime, 0.03);
    musicBus.gain.setTargetAtTime(volumes.music ** 2, context.currentTime, 0.03);
  }

  function setVolumes({ sfx = volumes.sfx, music = volumes.music }) {
    volumes.sfx = sfx;
    volumes.music = music;
    applyVolumes();
  }

  // Must be called from a user gesture (browsers block autoplay).
  function start() {
    if (!window.AudioContext) return false;
    if (!context) {
      context = new window.AudioContext();
      const compressor = context.createDynamicsCompressor();
      compressor.connect(context.destination);
      sfxBus = context.createGain();
      musicBus = context.createGain();
      sfxBus.connect(compressor);
      musicBus.connect(compressor);
      echoInput = makeEcho(sfxBus);
      musicEcho = makeEcho(musicBus);
      noiseBuffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      applyVolumes();
      makeEngine();
      startMusic();
    }
    if (context.state === "suspended") context.resume().catch(error => console.warn("Ton konnte nicht gestartet werden.", error));
    return true;
  }

  return { start, setVolumes, setSong, engine: setEngine, pickup, success, ring, stopRing, pickupPhone, siren: setSiren, supported: Boolean(window.AudioContext) };
})();
