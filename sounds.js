// The match found sounds, one per theme. All are made here from tones and noise, and last
// under two seconds, since the alert plays them every two seconds.
Object.assign(faceitBg, (() => {
  'use strict';

  // One tone. It slides to the pitch in "to" if there is one, and fades out over its length.
  function tone(audio, out, { at, pitch, to, length, volume, type = 'sine', hold = false }) {
    const start = audio.currentTime + 0.05 + at;
    const source = audio.createOscillator();
    const level = audio.createGain();
    source.type = type;
    source.frequency.setValueAtTime(pitch, start);
    if (to) source.frequency.exponentialRampToValueAtTime(to, start + length);
    level.gain.setValueAtTime(0.0001, start);
    level.gain.exponentialRampToValueAtTime(volume, start + 0.01);
    if (hold) level.gain.setValueAtTime(volume, start + length * 0.7);
    level.gain.exponentialRampToValueAtTime(0.0001, start + length);
    source.connect(level).connect(out);
    source.start(start);
    source.stop(start + length + 0.02);
  }

  // Filtered noise: wind, crackle, bells being shaken. "swell" makes it rise slowly.
  function noise(audio, out, { at, length, volume, filter, pitch, to, swell = false }) {
    const start = audio.currentTime + 0.05 + at;
    const buffer = audio.createBuffer(1, Math.ceil(audio.sampleRate * length), audio.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    const source = audio.createBufferSource();
    const shape = audio.createBiquadFilter();
    const level = audio.createGain();
    source.buffer = buffer;
    shape.type = filter;
    shape.frequency.setValueAtTime(pitch, start);
    if (to) shape.frequency.exponentialRampToValueAtTime(to, start + length);
    level.gain.setValueAtTime(0.0001, start);
    level.gain.exponentialRampToValueAtTime(volume, start + (swell ? length / 2 : 0.005));
    level.gain.exponentialRampToValueAtTime(0.0001, start + length);
    source.connect(shape).connect(level).connect(out);
    source.start(start);
  }

  // A tone with the higher, slightly off overtones that make it sound like a bell.
  function bell(audio, out, { at, pitch, length, volume }) {
    tone(audio, out, { at, pitch, length, volume });
    tone(audio, out, { at, pitch: pitch * 2.76, length: length * 0.5, volume: volume * 0.35 });
    tone(audio, out, { at, pitch: pitch * 5.4, length: length * 0.25, volume: volume * 0.15 });
  }

  const SOUNDS = {
    // Three rising notes, for when there is no theme.
    plain(audio, out) {
      [660, 880, 1175].forEach((pitch, i) =>
        tone(audio, out, { at: i * 0.16, pitch, length: 0.3, volume: 0.6, type: 'triangle' }));
    },

    // "Jingle bells, jingle bells, jingle all the way", with sleigh bells on the beat.
    christmas(audio, out) {
      const [C, D, E, G] = [1046.5, 1174.7, 1318.5, 1568];
      const tune = [[0, E], [1, E], [2, E], [4, E], [5, E], [6, E], [8, E], [9, G], [10, C], [11, D], [12, E]];
      for (const [beat, pitch] of tune) bell(audio, out, { at: beat * 0.12, pitch, length: 0.42, volume: 0.45 });
      for (let beat = 0; beat <= 12; beat += 2) {
        noise(audio, out, { at: beat * 0.12, length: 0.09, volume: 0.25, filter: 'highpass', pitch: 7000 });
      }
    },

    // A rocket goes up, bursts and crackles.
    newyear(audio, out) {
      tone(audio, out, { at: 0, pitch: 500, to: 2400, length: 0.65, volume: 0.3, hold: true });
      tone(audio, out, { at: 0.7, pitch: 170, to: 45, length: 0.7, volume: 0.9 });
      noise(audio, out, { at: 0.7, length: 0.6, volume: 0.9, filter: 'lowpass', pitch: 2500, to: 200 });
      for (let i = 0; i < 16; i++) {
        noise(audio, out, {
          at: 0.95 + i * 0.05 + Math.random() * 0.03, length: 0.04, volume: 0.7 - i * 0.035,
          filter: 'highpass', pitch: 2500,
        });
      }
    },

    // Icy chimes.
    snow(audio, out) {
      [2093, 1568, 1760, 1318.5, 1568, 1046.5].forEach((pitch, i) =>
        bell(audio, out, { at: i * 0.17, pitch, length: 0.8, volume: 0.4 }));
    },

    // Wooden plucks while the wind blows.
    autumn(audio, out) {
      noise(audio, out, { at: 0, length: 1.8, volume: 1.4, filter: 'bandpass', pitch: 400, to: 900, swell: true });
      [392, 493.9, 587.3, 784, 587.3, 784].forEach((pitch, i) => {
        tone(audio, out, { at: i * 0.2, pitch, length: 0.45, volume: 0.6, type: 'triangle' });
        tone(audio, out, { at: i * 0.2, pitch: pitch * 4, length: 0.06, volume: 0.2 });
      });
    },

    // A music box.
    valentine(audio, out) {
      [1046.5, 1318.5, 1568, 2093, 1568, 1760, 1568].forEach((pitch, i) =>
        bell(audio, out, { at: i * 0.19, pitch, length: 0.6, volume: 0.45 }));
    },

    // Crickets, and a warm chord.
    summer(audio, out) {
      for (let i = 0; i < 15; i++) {
        tone(audio, out, { at: Math.floor(i / 5) * 0.55 + (i % 5) * 0.06, pitch: 4300, length: 0.05, volume: 0.3 });
      }
      [392, 493.9, 587.3, 784].forEach((pitch, i) =>
        tone(audio, out, { at: 0.1 + i * 0.12, pitch, length: 1.2, volume: 0.4, type: 'triangle' }));
    },

    // Beeps that get faster, and a bang.
    cs(audio, out) {
      let at = 0;
      for (let gap = 0.24; gap > 0.05; gap *= 0.82) {
        tone(audio, out, { at, pitch: 1900, length: 0.06, volume: 0.5, type: 'square' });
        at += gap;
      }
      tone(audio, out, { at, pitch: 140, to: 35, length: 0.7, volume: 0.9 });
      noise(audio, out, { at, length: 0.65, volume: 0.9, filter: 'lowpass', pitch: 3000, to: 150 });
    },

    // The opening of Bach's Toccata in D minor on an organ.
    halloween(audio, out) {
      const tune = [
        [0, 880, 0.12], [0.1, 784, 0.12], [0.2, 880, 0.6],
        [0.9, 784, 0.12], [1, 698.5, 0.12], [1.1, 659.3, 0.12], [1.2, 587.3, 0.12], [1.3, 554.4, 0.22], [1.5, 587.3, 0.4],
      ];
      for (const [at, pitch, length] of tune) {
        tone(audio, out, { at, pitch, length, volume: 0.22, type: 'square', hold: true });
        tone(audio, out, { at, pitch: pitch / 2, length, volume: 0.22, type: 'square', hold: true });
        tone(audio, out, { at, pitch: pitch * 2, length, volume: 0.12, hold: true });
      }
    },
  };

  // For the smoke themes.
  Object.assign(SOUNDS, {
    // A bottle breaks and the fire takes hold.
    molotov(audio, out) {
      for (let i = 0; i < 7; i++) {
        tone(audio, out, { at: i * 0.025, pitch: 2600 + Math.random() * 3800, length: 0.18, volume: 0.25, type: 'triangle' });
      }
      noise(audio, out, { at: 0, length: 0.2, volume: 0.7, filter: 'highpass', pitch: 4500 });
      noise(audio, out, { at: 0.15, length: 1.6, volume: 1.5, filter: 'lowpass', pitch: 300, to: 1300, swell: true });
      for (let i = 0; i < 9; i++) {
        noise(audio, out, { at: 0.5 + i * 0.12 + Math.random() * 0.06, length: 0.03, volume: 0.6, filter: 'highpass', pitch: 2000 });
      }
    },

    // A power plant's alarm goes off twice, over a hum and a burst of steam.
    reactor(audio, out) {
      tone(audio, out, { at: 0, pitch: 60, length: 1.8, volume: 0.5, type: 'triangle', hold: true });
      [0, 0.7].forEach(at => {
        tone(audio, out, { at, pitch: 392, to: 587, length: 0.55, volume: 0.22, type: 'sawtooth', hold: true });
        tone(audio, out, { at, pitch: 196, to: 293.5, length: 0.55, volume: 0.22, type: 'square', hold: true });
      });
      noise(audio, out, { at: 1.2, length: 0.65, volume: 0.45, filter: 'highpass', pitch: 3500, to: 1800 });
    },

    // Two gusts of desert wind, and a low drum.
    sand(audio, out) {
      noise(audio, out, { at: 0, length: 1.1, volume: 1.3, filter: 'bandpass', pitch: 420, to: 1300, swell: true });
      noise(audio, out, { at: 0.8, length: 1.1, volume: 1.5, filter: 'bandpass', pitch: 1500, to: 350, swell: true });
      [0, 0.45, 0.9, 1.1].forEach(at => tone(audio, out, { at, pitch: 150, to: 60, length: 0.3, volume: 0.9 }));
    },

    // Bubbles, while the gas hisses.
    gas(audio, out) {
      noise(audio, out, { at: 0, length: 1.8, volume: 0.35, filter: 'highpass', pitch: 5200, swell: true });
      [260, 390, 310, 520, 350, 620, 440, 740].forEach((pitch, i) =>
        tone(audio, out, { at: i * 0.19, pitch, to: pitch * 2.1, length: 0.14, volume: 0.6 }));
    },

    // A smoke grenade: a pop, a hiss, and a bright chord.
    color(audio, out) {
      tone(audio, out, { at: 0, pitch: 320, to: 70, length: 0.18, volume: 0.9 });
      noise(audio, out, { at: 0.08, length: 1.5, volume: 0.5, filter: 'bandpass', pitch: 3800, to: 1600 });
      [523.3, 659.3, 784, 1046.5].forEach((pitch, i) =>
        tone(audio, out, { at: 0.25 + i * 0.13, pitch, length: 0.8, volume: 0.4, type: 'triangle' }));
    },

    // Lightning cracks and the thunder rolls away.
    storm(audio, out) {
      noise(audio, out, { at: 0, length: 0.25, volume: 1, filter: 'highpass', pitch: 1500 });
      noise(audio, out, { at: 0.1, length: 1.7, volume: 1.8, filter: 'lowpass', pitch: 700, to: 90 });
      tone(audio, out, { at: 0.1, pitch: 90, to: 34, length: 1.5, volume: 0.8 });
      noise(audio, out, { at: 0.75, length: 0.9, volume: 1.2, filter: 'lowpass', pitch: 260, swell: true });
    },

    // A radar ping with echoes over a low hum.
    space(audio, out) {
      tone(audio, out, { at: 0, pitch: 98, to: 147, length: 1.8, volume: 0.35, type: 'triangle', hold: true });
      [0, 0.28, 0.56, 0.84].forEach((at, i) => bell(audio, out, { at, pitch: 1318.5, length: 0.6, volume: 0.5 * 0.55 ** i }));
      tone(audio, out, { at: 1.05, pitch: 500, to: 2200, length: 0.6, volume: 0.25 });
    },

    // A soft chord that opens slowly.
    aurora(audio, out) {
      [293.7, 440, 587.3, 740, 880, 1174.7].forEach((pitch, i) => {
        tone(audio, out, { at: i * 0.14, pitch, length: 1.8 - i * 0.14, volume: 0.32, hold: true });
        bell(audio, out, { at: i * 0.14, pitch: pitch * 2, length: 0.7, volume: 0.14 });
      });
    },
  });

  // For the maps; Nuke has the reactor's.
  Object.assign(SOUNDS, {
    // Wind, and the heavy doors being opened.
    dust2(audio, out) {
      noise(audio, out, { at: 0, length: 1.7, volume: 1, filter: 'bandpass', pitch: 500, to: 1000, swell: true });
      tone(audio, out, { at: 0.3, pitch: 95, to: 160, length: 0.7, volume: 0.22, type: 'sawtooth', hold: true });
      for (const at of [0.1, 1.05]) {
        tone(audio, out, { at, pitch: 130, to: 48, length: 0.3, volume: 0.9 });
        noise(audio, out, { at, length: 0.12, volume: 0.9, filter: 'lowpass', pitch: 900 });
      }
    },
    // A tune from the market, plucked, with a hand drum.
    mirage(audio, out) {
      [293.7, 311.1, 370, 392, 440, 392, 370, 311.1, 293.7].forEach((pitch, i) => {
        tone(audio, out, { at: i * 0.15, pitch, length: 0.32, volume: 0.32, type: 'sawtooth' });
        tone(audio, out, { at: i * 0.15, pitch: pitch * 2, length: 0.14, volume: 0.2, type: 'triangle' });
      });
      [0, 0.45, 0.6, 1.05, 1.2].forEach(at => tone(audio, out, { at, pitch: 180, to: 80, length: 0.16, volume: 0.7 }));
    },
    // The church bell, and a chicken.
    inferno(audio, out) {
      [0, 0.75].forEach(at => {
        bell(audio, out, { at, pitch: 330, length: 1, volume: 0.7 });
        tone(audio, out, { at, pitch: 165, length: 1, volume: 0.4 });
      });
      [[0.5, 0.06], [0.62, 0.06], [1.3, 0.06], [1.42, 0.24]].forEach(([at, length]) =>
        tone(audio, out, { at, pitch: 720, to: length > 0.1 ? 1150 : 620, length, volume: 0.22, type: 'sawtooth', hold: true }));
    },
    // Cars that pass on the bridge, one with its horn.
    overpass(audio, out) {
      noise(audio, out, { at: 0, length: 1, volume: 1.4, filter: 'bandpass', pitch: 900, to: 300, swell: true });
      noise(audio, out, { at: 0.7, length: 1, volume: 1.4, filter: 'bandpass', pitch: 1100, to: 350, swell: true });
      for (const pitch of [415, 523]) {
        tone(audio, out, { at: 0.45, pitch, to: pitch * 0.86, length: 0.7, volume: 0.16, type: 'square', hold: true });
      }
    },
    // Two blasts of a train's horn.
    train(audio, out) {
      for (const [at, length] of [[0, 0.35], [0.5, 1]]) {
        for (const pitch of [311.1, 370, 466.2, 554.4]) {
          tone(audio, out, { at, pitch, to: pitch * 0.985, length, volume: 0.13, type: 'sawtooth', hold: true });
        }
      }
      noise(audio, out, { at: 0, length: 1.5, volume: 0.35, filter: 'lowpass', pitch: 500, to: 200, swell: true });
    },
    // Wind high up, and steel beams that knock together.
    vertigo(audio, out) {
      noise(audio, out, { at: 0, length: 1.8, volume: 1.2, filter: 'bandpass', pitch: 700, to: 1700, swell: true });
      [[0.35, 420], [0.6, 560], [1.15, 380]].forEach(([at, pitch]) => {
        for (const part of [1, 1.51, 2.37]) tone(audio, out, { at, pitch: pitch * part, length: 0.55, volume: 0.22, type: 'triangle' });
      });
    },
    // Drums in the jungle, and a flute.
    ancient(audio, out) {
      [0, 0.2, 0.4, 0.8, 1, 1.2].forEach((at, i) => {
        tone(audio, out, { at, pitch: i % 3 ? 125 : 95, to: 50, length: 0.3, volume: 0.95 });
        noise(audio, out, { at, length: 0.05, volume: 0.4, filter: 'lowpass', pitch: 1200 });
      });
      [[0.3, 587.3], [0.7, 698.5], [1.1, 523.3]].forEach(([at, pitch]) => tone(audio, out, { at, pitch, to: pitch * 1.01, length: 0.5, volume: 0.28, hold: true }));
    },
    // A deep gong, and an old tune over it.
    anubis(audio, out) {
      for (const part of [1, 1.48, 2.12, 2.9]) tone(audio, out, { at: 0, pitch: 98 * part, length: 1.8, volume: 0.45 / part });
      [[0.35, 440], [0.6, 466.2], [0.85, 554.4], [1.1, 466.2], [1.35, 440]].forEach(([at, pitch]) =>
        tone(audio, out, { at, pitch, length: 0.42, volume: 0.35, type: 'triangle', hold: true }));
    },
    // A Geiger counter that clicks faster and faster.
    cache(audio, out) {
      tone(audio, out, { at: 0, pitch: 73, to: 92, length: 1.8, volume: 0.4, type: 'triangle', hold: true });
      for (let at = 0, gap = 0.2; at < 1.7; at += gap * (0.6 + Math.random() * 0.8), gap = Math.max(0.025, gap * 0.9)) {
        noise(audio, out, { at, length: 0.02, volume: 0.9, filter: 'highpass', pitch: 2200 });
      }
    },
  });

  // For the themes from achievements, and a chicken that was clicked.
  Object.assign(SOUNDS, {
    // Coins.
    gold(audio, out) {
      [[0, 1568], [0.09, 2093], [0.3, 1760], [0.39, 2349], [0.62, 2093], [0.71, 2637]].forEach(([at, pitch]) =>
        bell(audio, out, { at, pitch, length: 0.5, volume: 0.4 }));
    },
    // An old computer at work.
    code(audio, out) {
      [880, 1320, 990, 1760, 1175, 1480, 880, 1976].forEach((pitch, i) =>
        tone(audio, out, { at: i * 0.09, pitch, length: 0.07, volume: 0.3, type: 'square', hold: true }));
    },
    chicken(audio, out) {
      [[0, 0.06], [0.11, 0.06], [0.24, 0.22]].forEach(([at, length]) =>
        tone(audio, out, { at, pitch: 740, to: length > 0.1 ? 1180 : 630, length, volume: 0.3, type: 'sawtooth', hold: true }));
    },
    chickens(audio, out) {
      [[0, 700], [0.12, 760], [0.3, 640], [0.42, 820], [0.62, 720], [0.95, 780]].forEach(([at, pitch], i) =>
        tone(audio, out, { at, pitch, to: i > 3 ? pitch * 1.6 : pitch * 0.86, length: i > 3 ? 0.26 : 0.07, volume: 0.3, type: 'sawtooth', hold: true }));
    },
  });

  // Not for themes: a sad trombone after a loss, and beeps when time is running out.
  Object.assign(SOUNDS, {
    lose(audio, out) {
      [[0, 293.7], [0.4, 277.2], [0.8, 261.6]].forEach(([at, pitch]) =>
        tone(audio, out, { at, pitch, to: pitch * 0.97, length: 0.36, volume: 0.35, type: 'sawtooth', hold: true }));
      tone(audio, out, { at: 1.2, pitch: 246.9, to: 215, length: 1.1, volume: 0.35, type: 'sawtooth', hold: true });
    },
    hurry(audio, out) {
      [0, 0.16].forEach(at => tone(audio, out, { at, pitch: 1480, length: 0.11, volume: 0.6, type: 'square', hold: true }));
    },
  });

  // Plays a theme's sound once. theme is null when there is none; volume is in %.
  function ring(audio, theme, volume = 100) {
    const limiter = audio.createDynamicsCompressor(); // keeps notes that overlap from distorting
    const level = audio.createGain();
    level.gain.value = volume / 100;
    limiter.connect(level).connect(audio.destination);
    (SOUNDS[theme] ?? SOUNDS.plain)(audio, limiter);
  }

  return { ring };
})());
