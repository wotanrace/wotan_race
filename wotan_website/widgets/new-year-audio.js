/*
 * New Year 2026/2027 badge audio — 100% synthesized WebAudio.
 * No audio files, no CDN, no copyrighted music: every sound below is
 * generated from oscillators + filtered noise at runtime.
 *
 * Timeline (2027 badges):
 *   0s–6s   happy phase: fireworks (whistle / boom / crackles) + original
 *           C-major fanfare (brass stabs, glockenspiel melody, bass, bells)
 *   6s–7s   anticipation riser (only when anticipation:true), cut dead at 7s
 *   7s      explosion: sub drop + noise blast + metallic partials.
 *           The happy phase is killed at this exact sample, not faded out.
 *   7s–11s  sinister phase (~4s): dark organ drone (D / Eb dissonance),
 *           detuned choir (Dm -> Eb), grave bell, filtered-noise whisper
 *           with flutter + stereo drift, heartbeat thumps, closing gliss.
 *           Fades itself out by 11s even if stopAll() is never called.
 * Timeline (2026 badges): happy phase only, clean fade, no eye, no sinister.
 *
 * Volume safety: master gain -> DynamicsCompressor used as a limiter
 * (threshold -8 dB, ratio 12) -> safety gain -> destination.
 * Measured offline peak stays below 0.98 (see README.md / test results).
 *
 * User gesture: call startHappy()/play2027Sequence() synchronously inside
 * the click handler that opens the badge. The AudioContext is created and
 * resume()d there, which is what browsers require for sound.
 */
(function (global) {
  'use strict';

  var TIMING = {
    happySeconds: 6,      // fireworks + fanfare
    explodeAtSeconds: 7,  // explosion / eye reveal, relative to open
    sinisterSeconds: 4,   // dark phase after the explosion
    total2027Seconds: 11, // 7 + 4, badge may close at/after this
    total2026Seconds: 6.8 // happy + tail fade, badge may close at/after this
  };

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function createNewYearAudio(options) {
    options = options || {};
    var ctx = options.context || null;   // inject OfflineAudioContext in tests
    var ownsContext = !ctx;
    var session = null;
    var timers = [];
    var pendingStart = 0; // token: stopAll() cancels a not-yet-started sequence

    function isOffline(c) { return c && typeof c.startRendering === 'function'; }

    function ensureContext() {
      if (!ctx) {
        var AC = global.AudioContext || global.webkitAudioContext;
        if (!AC) throw new Error('WebAudio not supported in this browser');
        ctx = new AC({ latencyHint: 'interactive' });
      }
      // Must run inside the click that opens the badge (autoplay policy).
      if (!isOffline(ctx) && ctx.state === 'suspended' && ctx.resume) ctx.resume();
      return ctx;
    }

    function clearTimers() {
      timers.forEach(function (id) { clearTimeout(id); });
      timers = [];
    }

    /* ---------------- session graph ---------------- */

    function buildSession() {
      var c = ensureContext();
      var safety = c.createGain(); safety.gain.value = 0.95;
      safety.connect(c.destination);

      var limiter = c.createDynamicsCompressor();
      limiter.threshold.value = -8;
      limiter.knee.value = 6;
      limiter.ratio.value = 12;
      limiter.attack.value = 0.003;
      limiter.release.value = 0.24;
      limiter.connect(safety);

      var master = c.createGain(); master.gain.value = 0.9;
      master.connect(limiter);

      var sessionGain = c.createGain(); sessionGain.gain.value = 1;
      sessionGain.connect(master);

      function bus(gainValue) {
        var g = c.createGain(); g.gain.value = gainValue;
        g.connect(sessionGain);
        return g;
      }

      // Generated impulse-response reverb (decaying noise, no asset file).
      var verbIn = c.createGain(); verbIn.gain.value = 1;
      var convolver = c.createConvolver();
      var irLen = Math.floor(c.sampleRate * 1.6);
      var ir = c.createBuffer(2, irLen, c.sampleRate);
      var rngIr = mulberry32(777);
      for (var ch = 0; ch < 2; ch++) {
        var data = ir.getChannelData(ch);
        for (var i = 0; i < irLen; i++) {
          data[i] = (rngIr() * 2 - 1) * Math.pow(1 - i / irLen, 2.6);
        }
      }
      convolver.buffer = ir;
      var verbOut = c.createGain(); verbOut.gain.value = 0.32;
      verbIn.connect(convolver); convolver.connect(verbOut);
      verbOut.connect(sessionGain);

      // Shared white-noise buffer for fireworks / explosion / whisper.
      var noiseLen = c.sampleRate * 2;
      var noiseBuffer = c.createBuffer(1, noiseLen, c.sampleRate);
      var nd = noiseBuffer.getChannelData(0);
      var rngNoise = mulberry32(2027);
      for (var j = 0; j < noiseLen; j++) nd[j] = rngNoise() * 2 - 1;

      var happyBus = bus(1);
      var sinisterBus = bus(1);
      return {
        ctx: c,
        sessionGain: sessionGain,
        happyBus: happyBus,
        sinisterBus: sinisterBus,
        verbIn: verbIn,
        noiseBuffer: noiseBuffer,
        voices: new Set(),
        rng: mulberry32(20270101),
        exploded: false,
        explodedAt: null,
        stopped: false,
        graphDisposed: false,
        // Every node that keeps this session reachable from destination.
        // Without disconnecting these, each badge open leaks one whole
        // graph (master/limiter/safety/reverb + per-voice reverb sends).
        graphNodes: [sessionGain, happyBus, sinisterBus, verbIn, convolver,
          verbOut, master, limiter, safety]
      };
    }

    function disposeGraph(s) {
      if (!s || s.graphDisposed) return;
      s.graphDisposed = true;
      s.graphNodes.forEach(function (n) {
        try { n.disconnect(); } catch (e) { /* already gone */ }
      });
    }

    // Disconnect a finished session's graph after its fade. Live contexts
    // only: an OfflineAudioContext renders faster than wall-clock timers,
    // so a timer there could cut the render mid-flight.
    function scheduleGraphDispose(s, delayMs) {
      if (!s || isOffline(s.ctx) || s.graphDisposed) return;
      setTimeout(function () { disposeGraph(s); }, Math.max(0, delayMs));
    }

    function registerVoice(s, src, envGain, group, endTime) {
      var voice = { src: src, env: envGain, group: group, end: endTime };
      s.voices.add(voice);
      src.onended = function () {
        s.voices.delete(voice);
        try { envGain.disconnect(); } catch (e) { /* already gone */ }
      };
      return voice;
    }

    // Kill every voice of a group at time `at` (used to cut the party at 7s).
    function killGroup(s, group, at, fadeSeconds) {
      s.voices.forEach(function (v) {
        if (v.group !== group || v.end <= at) return;
        try {
          v.env.gain.cancelScheduledValues(at);
          v.env.gain.setTargetAtTime(0, at, Math.max(0.005, fadeSeconds / 3));
        } catch (e) { /* voice already finished */ }
      });
    }

    /* ---------------- voice primitives ---------------- */

    // opts: group, bus, type, freq, freqEnd, t, dur, gain, attack, release,
    //       decay (pure exponential decay, bells/booms), detune, pan,
    //       filterType, filterFreq, filterFreqEnd, filterQ, reverb (0..1)
    function tone(s, o) {
      var c = s.ctx;
      var osc = c.createOscillator();
      osc.type = o.type || 'sine';
      osc.frequency.setValueAtTime(Math.max(1, o.freq), o.t);
      if (o.freqEnd) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.freqEnd), o.t + o.dur);
      }
      if (o.detune) osc.detune.value = o.detune;

      var head = osc;
      if (o.filterType) {
        var f = c.createBiquadFilter();
        f.type = o.filterType;
        f.frequency.setValueAtTime(o.filterFreq || 1000, o.t);
        if (o.filterFreqEnd) {
          f.frequency.exponentialRampToValueAtTime(
            Math.max(20, o.filterFreqEnd), o.t + o.dur);
        }
        f.Q.value = o.filterQ || 0.7;
        head.connect(f); head = f;
      }
      if (o.pan && c.createStereoPanner) {
        var p = c.createStereoPanner(); p.pan.value = o.pan;
        head.connect(p); head = p;
      }
      var env = c.createGain();
      envelope(env.gain, o);
      head.connect(env);
      env.connect(o.bus);
      if (o.reverb) {
        var send = c.createGain(); send.gain.value = o.reverb;
        env.connect(send); send.connect(s.verbIn);
      }
      osc.start(o.t);
      osc.stop(o.t + o.dur + 0.05);
      registerVoice(s, osc, env, o.group, o.t + o.dur);
      return osc;
    }

    function noise(s, o) {
      var c = s.ctx;
      var src = c.createBufferSource();
      src.buffer = s.noiseBuffer;
      src.loop = true;
      if (o.playbackRate) src.playbackRate.value = o.playbackRate;

      var head = src;
      var f = c.createBiquadFilter();
      f.type = o.filterType || 'lowpass';
      f.frequency.setValueAtTime(o.filterFreq || 1000, o.t);
      if (o.filterFreqEnd) {
        f.frequency.exponentialRampToValueAtTime(
          Math.max(20, o.filterFreqEnd), o.t + o.dur);
      }
      f.Q.value = o.filterQ || 0.7;
      head.connect(f); head = f;

      if (o.pan && c.createStereoPanner) {
        var p = c.createStereoPanner(); p.pan.value = o.pan;
        head.connect(p); head = p;
      }
      var env = c.createGain();
      envelope(env.gain, o);
      head.connect(env);
      env.connect(o.bus);
      if (o.reverb) {
        var send = c.createGain(); send.gain.value = o.reverb;
        env.connect(send); send.connect(s.verbIn);
      }
      src.start(o.t, s.rng() * 1.5);
      src.stop(o.t + o.dur + 0.05);
      registerVoice(s, src, env, o.group, o.t + o.dur);
      return src;
    }

    function envelope(param, o) {
      var attack = Math.min(o.attack != null ? o.attack : 0.01, o.dur * 0.9);
      var peak = Math.max(0.0002, o.gain);
      param.setValueAtTime(0.0001, o.t);
      param.linearRampToValueAtTime(peak, o.t + attack);
      if (o.decay) {
        param.exponentialRampToValueAtTime(0.0001, o.t + o.dur);
      } else {
        var release = o.release != null ? o.release
          : Math.min(0.3, o.dur * 0.4);
        var holdUntil = Math.max(o.t + attack, o.t + o.dur - release);
        param.setValueAtTime(peak, holdUntil);
        param.exponentialRampToValueAtTime(0.0001, o.t + o.dur);
      }
    }

    /* ---------------- happy phase (0-6s) ---------------- */

    function firework(s, t, size, pan) {
      var bus = s.happyBus;
      // Whistle up...
      tone(s, { group: 'happy', bus: bus, type: 'sine', t: t, dur: 0.45,
        freq: 650 + s.rng() * 250, freqEnd: 1700 + s.rng() * 700,
        gain: 0.045 * size, attack: 0.06, release: 0.08, pan: pan });
      var boom = t + 0.45;
      // ...boom: filtered noise body + sub thump.
      noise(s, { group: 'happy', bus: bus, t: boom, dur: 0.9,
        filterType: 'lowpass', filterFreq: 950, filterFreqEnd: 75,
        gain: 0.5 * size, attack: 0.004, decay: true, pan: pan, reverb: 0.5 });
      tone(s, { group: 'happy', bus: bus, type: 'sine', t: boom, dur: 0.8,
        freq: 135, freqEnd: 38, gain: 0.42 * size, attack: 0.004,
        decay: true, pan: pan });
      // Crackles raining down.
      var n = Math.round(10 + size * 8);
      for (var i = 0; i < n; i++) {
        noise(s, { group: 'happy', bus: bus,
          t: boom + 0.12 + s.rng() * 0.85, dur: 0.03 + s.rng() * 0.05,
          filterType: 'highpass', filterFreq: 2600 + s.rng() * 2200,
          gain: 0.05 + s.rng() * 0.05, attack: 0.002, decay: true,
          pan: Math.max(-0.85, Math.min(0.85, pan + (s.rng() - 0.5))) });
      }
    }

    function brass(s, t, freq, dur, gain) {
      [-6, 6].forEach(function (detune) {
        tone(s, { group: 'happy', bus: s.happyBus, type: 'sawtooth',
          t: t, dur: dur, freq: freq, detune: detune, gain: gain / 2,
          attack: 0.035, release: Math.min(0.25, dur * 0.5),
          filterType: 'lowpass', filterFreq: 2100, filterFreqEnd: 1200,
          reverb: 0.35 });
      });
    }

    function glock(s, t, freq, gain) {
      tone(s, { group: 'happy', bus: s.happyBus, type: 'sine', t: t,
        dur: 0.9, freq: freq, gain: gain, attack: 0.003, decay: true,
        reverb: 0.45 });
      tone(s, { group: 'happy', bus: s.happyBus, type: 'sine', t: t,
        dur: 0.35, freq: freq * 2.76, gain: gain * 0.32, attack: 0.002,
        decay: true, reverb: 0.3 });
    }

    var NOTE = { C2: 65.41, G2: 98.0, F2: 87.31, A2: 110.0,
      C4: 261.63, E4: 329.63, G4: 392.0, A4: 440.0, B4: 493.88,
      C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99,
      A5: 880.0, B5: 987.77, C6: 1046.5, D6: 1174.66, E6: 1318.51,
      G6: 1567.98, C7: 2093.0 };

    function happyScore(s, t0, anticipation) {
      // Original fanfare in C major (written for this badge, no quotation).
      var stabs = [
        [0.00, [NOTE.C4, NOTE.E4, NOTE.G4]],
        [1.12, [NOTE.B4, NOTE.D5, NOTE.G4]],
        [2.24, [NOTE.A4, NOTE.C5, NOTE.E4]],
        [3.36, [NOTE.A4, NOTE.C5, NOTE.F5]],
        [4.96, [NOTE.C4, NOTE.E4, NOTE.G4, NOTE.C5]]
      ];
      stabs.forEach(function (stab, idx) {
        var last = idx === stabs.length - 1;
        stab[1].forEach(function (freq) {
          brass(s, t0 + stab[0], freq, last ? 1.7 : 0.85, last ? 0.075 : 0.06);
        });
      });

      var melody = [
        [0.00, NOTE.C5], [0.28, NOTE.E5], [0.56, NOTE.G5], [0.84, NOTE.C6],
        [1.60, NOTE.B5], [1.88, NOTE.G5], [2.16, NOTE.A5], [2.44, NOTE.G5],
        [2.72, NOTE.E5], [3.00, NOTE.F5], [3.28, NOTE.A5], [3.56, NOTE.C6],
        [4.40, NOTE.D6], [4.68, NOTE.B5], [4.96, NOTE.C6]
      ];
      melody.forEach(function (m, idx) {
        var last = idx === melody.length - 1;
        brass(s, t0 + m[0], m[1], last ? 1.6 : 0.42, 0.085);
        glock(s, t0 + m[0], m[1], 0.07);
      });

      // Bass pulse under the fanfare.
      var bassLine = [NOTE.C2, NOTE.G2, NOTE.C2, NOTE.G2,
        NOTE.F2, NOTE.G2, NOTE.C2, NOTE.G2, NOTE.C2];
      bassLine.forEach(function (freq, i) {
        tone(s, { group: 'happy', bus: s.happyBus, type: 'triangle',
          t: t0 + i * 0.56, dur: 0.5, freq: freq, gain: 0.16,
          attack: 0.01, release: 0.15 });
        tone(s, { group: 'happy', bus: s.happyBus, type: 'sine',
          t: t0 + i * 0.56, dur: 0.5, freq: freq / 2, gain: 0.1,
          attack: 0.01, release: 0.15 });
      });

      // Sparkle arpeggio over the final chord, decaying into the 6s mark.
      [NOTE.C6, NOTE.E6, NOTE.G6, NOTE.C7].forEach(function (freq, i) {
        glock(s, t0 + 5.05 + i * 0.22, freq, 0.055);
      });

      // Soft crowd-cheer wash at the open and at the final chord.
      [0, 4.9].forEach(function (off) {
        noise(s, { group: 'happy', bus: s.happyBus, t: t0 + off, dur: 1.6,
          filterType: 'bandpass', filterFreq: 1100, filterQ: 0.45,
          gain: 0.028, attack: 0.35, release: 0.7, reverb: 0.6 });
      });

      // Fireworks across the whole 6 seconds.
      var shots = [
        [0.05, 1.15, -0.25], [0.85, 0.8, 0.45], [1.65, 0.95, -0.55],
        [2.45, 0.75, 0.3], [3.25, 1.0, 0.6], [4.05, 0.8, -0.4],
        [4.85, 1.2, 0.0], [5.45, 0.7, 0.5]
      ];
      shots.forEach(function (shot) {
        firework(s, t0 + shot[0], shot[1], shot[2]);
      });

      if (anticipation) {
        // 6s-7s: the party dies down into a rising tone that the explosion
        // cuts dead. Only for 2027; 2026 badges just celebrate and fade.
        tone(s, { group: 'happy', bus: s.happyBus, type: 'sine',
          t: t0 + 5.7, dur: 1.3, freq: 220, freqEnd: 880, gain: 0.05,
          attack: 0.9, release: 0.05, reverb: 0.4 });
        noise(s, { group: 'happy', bus: s.happyBus, t: t0 + 5.7, dur: 1.3,
          filterType: 'highpass', filterFreq: 800, filterFreqEnd: 6000,
          gain: 0.02, attack: 0.9, release: 0.05 });
      }
    }

    /* ---------------- explosion + sinister phase (7-11s) ---------------- */

    function graveBell(s, t, baseFreq, gain, dur) {
      var partials = [[1, 1], [2.02, 0.6], [2.74, 0.38], [3.76, 0.2],
        [5.4, 0.1]];
      partials.forEach(function (p) {
        tone(s, { group: 'sinister', bus: s.sinisterBus, type: 'sine',
          t: t, dur: dur / (1 + (p[0] - 1) * 0.55), freq: baseFreq * p[0],
          gain: gain * p[1], attack: 0.004, decay: true, reverb: 0.8 });
      });
    }

    function whisper(s, t, dur) {
      var c = s.ctx;
      var src = c.createBufferSource();
      src.buffer = s.noiseBuffer; src.loop = true;
      src.playbackRate.value = 0.7;

      var bp = c.createBiquadFilter();
      bp.type = 'bandpass'; bp.Q.value = 6;
      bp.frequency.setValueAtTime(650, t);
      bp.frequency.exponentialRampToValueAtTime(2400, t + dur * 0.45);
      bp.frequency.exponentialRampToValueAtTime(500, t + dur);

      var env = c.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.055, t + 0.7);
      env.gain.setValueAtTime(0.055, t + dur - 0.8);
      env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      // Flutter: 7 Hz amplitude wobble, like breath / unintelligible speech.
      var flutter = c.createOscillator(); flutter.frequency.value = 7;
      var flutterDepth = c.createGain(); flutterDepth.gain.value = 0.03;
      flutter.connect(flutterDepth); flutterDepth.connect(env.gain);

      var head = bp;
      if (c.createStereoPanner) {
        var panner = c.createStereoPanner();
        var drift = c.createOscillator(); drift.frequency.value = 0.22;
        var driftDepth = c.createGain(); driftDepth.gain.value = 0.75;
        drift.connect(driftDepth); driftDepth.connect(panner.pan);
        drift.start(t); drift.stop(t + dur + 0.05);
        registerVoice(s, drift, env, 'sinister', t + dur);
        bp.connect(panner); head = panner;
      }
      src.connect(bp); head.connect(env); env.connect(s.sinisterBus);
      var send = c.createGain(); send.gain.value = 0.7;
      env.connect(send); send.connect(s.verbIn);

      src.start(t, s.rng() * 1.5); src.stop(t + dur + 0.05);
      flutter.start(t); flutter.stop(t + dur + 0.05);
      registerVoice(s, src, env, 'sinister', t + dur);
      registerVoice(s, flutter, env, 'sinister', t + dur);
    }

    function sinisterScore(s, t) {
      var bus = s.sinisterBus;
      var dur = TIMING.sinisterSeconds;

      // The bus fades itself out over the last 0.9s: no leak after close,
      // even if the caller forgets stopAll().
      bus.gain.setValueAtTime(1, t);
      bus.gain.setValueAtTime(1, t + dur - 0.9);
      bus.gain.linearRampToValueAtTime(0, t + dur);

      // --- the explosion that cuts the party ---
      tone(s, { group: 'sinister', bus: bus, type: 'sine', t: t, dur: 1.5,
        freq: 102, freqEnd: 26, gain: 0.85, attack: 0.003, decay: true });
      noise(s, { group: 'sinister', bus: bus, t: t, dur: 1.7,
        filterType: 'lowpass', filterFreq: 5200, filterFreqEnd: 55,
        gain: 0.75, attack: 0.002, decay: true, reverb: 0.6 });
      noise(s, { group: 'sinister', bus: bus, t: t, dur: 0.28,
        filterType: 'highpass', filterFreq: 1300, gain: 0.3,
        attack: 0.001, decay: true });
      // Twisted metal ringing inside the blast.
      [196, 296, 415.3, 587, 830.6].forEach(function (freq, i) {
        tone(s, { group: 'sinister', bus: bus, type: 'triangle', t: t,
          dur: 1.9 - i * 0.22, freq: freq, freqEnd: freq * 0.97,
          gain: 0.07, attack: 0.003, decay: true, reverb: 0.7,
          pan: (i % 2 ? 0.4 : -0.4) });
      });

      // --- organ drone: D against Eb, the dissonance that feels wrong ---
      [[55, 0.14], [73.42, 0.16], [110, 0.09], [146.83, 0.07],
       [155.56, 0.055], [220, 0.035]].forEach(function (d) {
        tone(s, { group: 'sinister', bus: bus, type: 'sine',
          t: t + 0.05, dur: dur - 0.05, freq: d[0], gain: d[1],
          attack: 0.85, release: 0.9, reverb: 0.5 });
        tone(s, { group: 'sinister', bus: bus, type: 'triangle',
          t: t + 0.05, dur: dur - 0.05, freq: d[0] * 2, gain: d[1] * 0.35,
          attack: 1.0, release: 0.9, reverb: 0.5 });
      });

      // --- detuned choir: Dm (with tritone Ab) sinking into Eb major ---
      function choir(start, freqs, length) {
        freqs.forEach(function (freq) {
          [-8, 8].forEach(function (detune) {
            tone(s, { group: 'sinister', bus: bus, type: 'sawtooth',
              t: start, dur: length, freq: freq, detune: detune,
              gain: 0.026, attack: 1.1, release: 0.8,
              filterType: 'lowpass', filterFreq: 680, filterFreqEnd: 420,
              reverb: 0.85 });
          });
        });
      }
      choir(t + 0.25, [146.83, 174.61, 207.65], 2.15); // D3 F3 Ab3
      choir(t + 2.05, [155.56, 185.0, 233.08], 1.9);   // Eb3 Gb3 Bb3

      // --- grave bell, twice ---
      graveBell(s, t + 0.14, 73.42, 0.24, 3.6);
      graveBell(s, t + 2.35, 73.42, 0.14, 1.7);

      // --- whisper that drifts ear to ear ---
      whisper(s, t + 0.45, dur - 0.6);

      // --- heartbeat under the eye ---
      [1.5, 1.86, 2.95, 3.28].forEach(function (off, i) {
        tone(s, { group: 'sinister', bus: bus, type: 'sine', t: t + off,
          dur: 0.2, freq: 66, freqEnd: 40, gain: i % 2 ? 0.22 : 0.34,
          attack: 0.006, decay: true });
      });

      // --- closing downward gliss as the badge shuts ---
      tone(s, { group: 'sinister', bus: bus, type: 'sine', t: t + 3.15,
        dur: 0.85, freq: 466.16, freqEnd: 110, gain: 0.05, attack: 0.08,
        release: 0.4, reverb: 0.8 });
      noise(s, { group: 'sinister', bus: bus, t: t + 3.15, dur: 0.85,
        filterType: 'bandpass', filterFreq: 2600, filterFreqEnd: 300,
        filterQ: 1.4, gain: 0.045, attack: 0.1, release: 0.45,
        reverb: 0.6 });
    }

    /* ---------------- public API ---------------- */

    // Start the 6s happy phase. Call inside the click that opens the badge.
    // opts: { at?: absolute ctx time, anticipation?: boolean (2027 only) }
    function startHappy(opts) {
      opts = opts || {};
      var c = ensureContext();
      clearTimers();
      if (session) { // reopening: silence the previous run first
        var now = c.currentTime;
        session.sessionGain.gain.cancelScheduledValues(now);
        session.sessionGain.gain.setTargetAtTime(0, now, 0.02);
        killGroup(session, 'happy', now, 0.05);
        killGroup(session, 'sinister', now, 0.05);
        scheduleGraphDispose(session, 200);
      }
      session = buildSession();
      var at = opts.at != null ? opts.at : c.currentTime + 0.03;
      happyScore(session, at, !!opts.anticipation);
      return {
        startedAt: at,
        happyEndsAt: at + TIMING.happySeconds,
        explodeAt: at + TIMING.explodeAtSeconds
      };
    }

    // Explosion at `at` (default: now) + ~4s sinister phase.
    // Kills the happy phase dead at that instant.
    function explodeToSinister(opts) {
      opts = opts || {};
      var c = ensureContext();
      if (!session || session.stopped) session = buildSession();
      if (session.exploded) { // second call must not stack a second blast
        return { explodedAt: session.explodedAt,
          sinisterEndsAt: session.explodedAt + TIMING.sinisterSeconds,
          alreadyExploded: true };
      }
      var at = opts.at != null ? opts.at : c.currentTime + 0.02;
      killGroup(session, 'happy', at, 0.03);
      session.happyBus.gain.setValueAtTime(1, Math.max(c.currentTime, at - 0.001));
      session.happyBus.gain.setTargetAtTime(0, at, 0.012);
      sinisterScore(session, at);
      session.exploded = true;
      session.explodedAt = at;
      return { explodedAt: at, sinisterEndsAt: at + TIMING.sinisterSeconds };
    }

    // Clean close: fade everything (including voices scheduled in the
    // future, e.g. an explosion that has not happened yet) and stop.
    // opts: { at?: absolute ctx time, fade?: seconds (default 0.35) }
    // Scheduling a future stopAll does NOT clear the visual callbacks;
    // calling stopAll() again for "now" (user closed early) does, and
    // re-fades immediately even if a future stop was already scheduled.
    function stopAll(opts) {
      opts = opts || {};
      var atCheck = opts.at != null ? opts.at : (ctx ? ctx.currentTime : 0);
      if (!ctx || atCheck <= ctx.currentTime + 0.1) pendingStart++;
      if (!session) { clearTimers(); return; }
      var c = session.ctx;
      var at = opts.at != null ? opts.at : c.currentTime;
      var fade = opts.fade != null ? opts.fade : 0.35;
      var immediate = at <= c.currentTime + 0.1;
      if (immediate) clearTimers();
      var g = session.sessionGain.gain;
      g.cancelScheduledValues(at);
      g.setValueAtTime(1, at);
      g.linearRampToValueAtTime(0, at + fade);
      killGroup(session, 'happy', at, fade);
      killGroup(session, 'sinister', at, fade);
      if (immediate) session.stopped = true;
      scheduleGraphDispose(session,
        (at - c.currentTime + fade) * 1000 + 150);
    }

    function later(ms, fn) {
      if (typeof fn !== 'function') return;
      timers.push(setTimeout(function () {
        try { fn(); } catch (e) { /* a visual hook must not break audio */ }
      }, ms));
    }

    function callHook(fn) {
      if (typeof fn !== 'function') return;
      try { fn(); } catch (e) { /* a visual hook must not break audio */ }
    }

    // Run `begin(t0)` once the context is actually running, so the visual
    // (started from onOpen) and the audio share the same zero. Falls back
    // to starting after 250ms if resume() never settles. A stopAll() in
    // the meantime cancels the pending start.
    function whenRunning(begin) {
      var c = ensureContext(); // inside the click: unlocks audio
      var token = ++pendingStart;
      var done = false;
      function go() {
        if (done || token !== pendingStart) return;
        done = true;
        begin(c.currentTime + 0.05);
      }
      if (isOffline(c) || c.state === 'running' || !c.resume) { go(); return; }
      var p = c.resume();
      if (p && p.then) p.then(go, go);
      setTimeout(go, 250);
    }

    // Full 2027 sequence with visual sync callbacks. Start the visual
    // animation inside onOpen; onExplode fires at 7s (swap number -> eye),
    // onClose at 11s (close badge, back to achievements).
    // hooks: { onOpen, onExplode, onClose }
    function play2027Sequence(hooks) {
      hooks = hooks || {};
      whenRunning(function (t0) {
        startHappy({ at: t0, anticipation: true });
        explodeToSinister({ at: t0 + TIMING.explodeAtSeconds });
        stopAll({ at: t0 + TIMING.total2027Seconds - 0.35, fade: 0.35 });
        // Timers first: a throwing onOpen must not orphan explode/close.
        later(TIMING.explodeAtSeconds * 1000 + 50, hooks.onExplode);
        later(TIMING.total2027Seconds * 1000 + 50, hooks.onClose);
        callHook(hooks.onOpen);
      });
    }

    // Full 2026 sequence: celebration only, no explosion, no eye.
    // hooks: { onOpen, onClose (at ~6.8s) }
    function play2026Sequence(hooks) {
      hooks = hooks || {};
      whenRunning(function (t0) {
        startHappy({ at: t0, anticipation: false });
        stopAll({ at: t0 + TIMING.total2026Seconds - 0.35, fade: 0.35 });
        later(TIMING.total2026Seconds * 1000 + 50, hooks.onClose);
        callHook(hooks.onOpen);
      });
    }

    // Create + resume the context inside a user gesture without playing
    // anything (e.g. pointerdown on the badge, or opening the achievements
    // tab). iOS Safari only unlocks audio from inside the gesture handler,
    // so call this synchronously there if the sequence itself starts later.
    function unlock() {
      var c = ensureContext();
      return { contextState: c.state };
    }

    function getState() {
      return {
        contextState: ctx ? ctx.state : 'not-created',
        hasSession: !!session,
        exploded: !!(session && session.exploded),
        stopped: !!(session && session.stopped),
        graphDisposed: !!(session && session.graphDisposed),
        activeVoices: session ? session.voices.size : 0,
        currentTime: ctx ? ctx.currentTime : 0
      };
    }

    function dispose() {
      stopAll();
      if (ownsContext && ctx && ctx.close) ctx.close();
      ctx = null; session = null;
    }

    return {
      startHappy: startHappy,
      explodeToSinister: explodeToSinister,
      stopAll: stopAll,
      play2027Sequence: play2027Sequence,
      play2026Sequence: play2026Sequence,
      unlock: unlock,
      getState: getState,
      dispose: dispose,
      TIMING: TIMING
    };
  }

  var api = { createNewYearAudio: createNewYearAudio, TIMING: TIMING };
  // Default singleton for the site: window.NewYearAudio.startHappy() etc.
  api.defaultInstance = null;
  ['startHappy', 'explodeToSinister', 'stopAll', 'play2027Sequence',
   'play2026Sequence', 'unlock', 'getState', 'dispose'].forEach(function (name) {
    api[name] = function () {
      if (!api.defaultInstance) api.defaultInstance = createNewYearAudio();
      return api.defaultInstance[name].apply(null, arguments);
    };
  });

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.NewYearAudio = api;
})(typeof window !== 'undefined' ? window : globalThis);
