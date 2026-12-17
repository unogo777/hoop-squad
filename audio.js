// Hoop Squad • all effects are synthesised locally on the first user gesture.
(() => {
  'use strict';
  let ctx, bus, noise, voice, unlocked = false, enabled = true;
  const playing = new Set();
  const last = new Map();

  function unlock() {
    unlocked = true;
    if (!enabled) return;
    try {
      if (!ctx || ctx.state === 'closed') {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;
        ctx = new Audio();
        last.clear();
        bus = ctx.createGain();
        bus.gain.value = .65;
        bus.connect(ctx.destination);
        noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const samples = noise.getChannelData(0);
        for (let i = 0; i < samples.length; ++i) samples[i] = 2 * Math.random() - 1;
        // Prime the audio path inside the tap on touch devices.
        const silent = ctx.createBufferSource();
        silent.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
        silent.connect(bus);
        silent.start();
      }
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
    } catch { /* The game remains playable without audio. */ }
  }

  function hush() {
    if (!voice) return;
    voice = null;
    try { window.speechSynthesis.cancel(); } catch {}
  }

  function enable(on) {
    enabled = !!on;
    if (enabled) return;
    hush();
    for (const source of playing) source.stop();
    playing.clear();
    last.clear();
  }

  function speak(text) {
    hush();
    if (!enabled || !unlocked || !text || !window.speechSynthesis) return;
    try {
      const synth = window.speechSynthesis;
      const line = new SpeechSynthesisUtterance(text);
      const english = synth.getVoices().filter(v => v.localService && /^en\b/i.test(v.lang));
      const chosen = english.find(v => /^en-AU$/i.test(v.lang)) || english[0];
      if (chosen) line.voice = chosen;
      line.lang = chosen?.lang || 'en-AU';
      line.rate = .9;
      line.volume = .85;
      line.onend = line.onerror = () => { if (voice === line) voice = null; };
      voice = line;
      synth.speak(line);
    } catch { voice = null; }
  }

  function play(name) {
    if (!enabled || !bus || ctx.state === 'closed') return;
    const now = ctx.currentTime;
    if (now - last.get(name) < .045) return;
    last.set(name, now);

    // Pitch sweeps and volume envelopes share the audio clock, including chords.
    function sound(type, delay, duration, from, to, level, attack = .004, q = .8) {
      const start = now + delay, end = start + duration;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(level, start + attack);
      gain.gain.exponentialRampToValueAtTime(.0001, end);
      gain.connect(bus);
      let source, pitch;
      if (type === 'noise') {
        source = ctx.createBufferSource();
        source.buffer = noise;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.Q.value = q;
        source.connect(filter);
        filter.connect(gain);
        pitch = filter.frequency;
      } else {
        source = ctx.createOscillator();
        source.type = type;
        source.connect(gain);
        pitch = source.frequency;
      }
      pitch.setValueAtTime(from, start);
      pitch.exponentialRampToValueAtTime(to, end);
      source.onended = () => playing.delete(source);
      playing.add(source);
      source.start(start);
      source.stop(end);
    }
    function bells(notes, beat, volume = .19) {
      notes.forEach((hz, i) => {
        const at = i * beat;
        sound('triangle', at, .28, hz, hz, volume, .008);
        sound('sine', at, .16, hz * 2, hz * 2, volume * .23);
        sound('sine', at, .38, hz / 2, hz / 2, volume * .48);
      });
    }
    switch (name) {
      case 'tap':
        sound('sine', 0, .085, 520, 790, .21);
        break;
      case 'bounce':
      case 'catch': {
        // A hollow rubber thump followed by a much shorter leather slap.
        const floor = name === 'bounce', hz = (floor ? 188 : 238) + Math.random() * 11;
        sound('sine', 0, floor ? .23 : .135, hz, hz * .57, .43, .002);
        sound('sine', .003, .11, hz * 2.2, hz * 1.65, .12);
        sound('noise', 0, .082, 1800, 360, .35, .002);
        break;
      }
      case 'pass':
        sound('noise', 0, .26, 540, 3500, .34, .082);
        sound('sine', 0, .14, 240, 119, .18);
        break;
      case 'shoot':
        // Shoe squeak at takeoff, then the ball leaving the fingertips.
        sound('sine', 0, .092, 890, 1580, .065, .018);
        sound('sine', .052, .105, 1350, 970, .05, .012);
        sound('noise', .025, .34, 620, 3600, .28, .115);
        break;
      case 'swish':
        sound('noise', 0, .41, 5300, 610, .44, .068);
        for (let i = 0; i < 5; i++)
          sound('noise', .068 + i * .029, .064, 2800 + i * 210, 1550, .21, .005, 1.5);
        break;
      case 'rim':
        sound('sine', 0, .15, 230, 151, .3);
        sound('noise', 0, .09, 1830, 720, .28);
        for (const hz of [554, 861, 1396]) sound('sine', .004, .32, hz, hz * .995, .058);
        break;
      case 'whistle':
        for (const hz of [1280, 1302]) sound('sine', 0, .23, hz, hz * .87, .066, .028);
        sound('noise', 0, .23, 1730, 1480, .12, .023);
        break;
      case 'score': bells([523, 659, 784, 1047], .082); break;
      case 'assist': bells([587, 784, 988], .092); break;
      case 'star': bells([784, 1047, 1319], .064, .15); break;
      case 'win': bells([392, 523, 659, 784, 659, 784, 1047], .115); break;
      case 'retry': bells([392, 440], .13, .14); break;
    }
  }

  window.sfx = { unlock, enable, play, speak, hush };
})();
