'use strict';
(function(){
  const Q = new URLSearchParams(location.search);
  const id = Number(Q.get('i'));
  const dag = Q.get('m') === 'dag';
  const still = Q.has('still');
  const syncMode = Q.has('sync');
  const cv = document.getElementById('v');
  const W = 1280, H = 720;

  // Shared real-time WebAudio studio synthesizer & acoustic engine (identical for LLM & DAG)
  class StudioAudio {
    constructor() {
      this.muted = Q.has('mute');
      this.ctx = null;
      this.master = null;
      this.analyser = null;
      this.delay = null;
      this.delayFb = null;
      this.delayWet = null;
      this.waveBuf = new Float32Array(256);
      this.level = 0;
      this.params = { cutoff: 0.65, flutter: 0.25, reverb: 0.38, tempo: 0.48 };
      this.lastNoteFreq = 261.63;
      this.lastTriggerAt = -10;
    }
    ensure() {
      if (this.muted) return false;
      if (this.ctx) {
        if (this.ctx.state === 'suspended') this.ctx.resume().catch(()=>{});
        return true;
      }
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return false;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.42;
        this.analyser = this.ctx.createAnalyser();
        this.analyser.fftSize = 512;
        this.analyser.smoothingTimeConstant = 0.72;

        // Warm stereo tape delay / shimmer reverb bus
        this.delay = this.ctx.createDelay(1.0);
        this.delay.delayTime.value = 0.27;
        this.delayFb = this.ctx.createGain();
        this.delayFb.gain.value = 0.34;
        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 2600;
        this.delayWet = this.ctx.createGain();
        this.delayWet.gain.value = 0.28;

        this.delay.connect(lp);
        lp.connect(this.delayFb);
        this.delayFb.connect(this.delay);
        lp.connect(this.delayWet);
        this.delayWet.connect(this.master);

        this.master.connect(this.analyser);
        this.analyser.connect(this.ctx.destination);
        return true;
      } catch {
        return false;
      }
    }
    setParams(p) {
      Object.assign(this.params, p);
      if (this.delayWet && this.ctx) {
        const t = this.ctx.currentTime;
        this.delayWet.gain.setTargetAtTime(0.05 + this.params.reverb * 0.48, t, 0.04);
        this.delayFb.gain.setTargetAtTime(0.15 + this.params.reverb * 0.42, t, 0.04);
      }
    }
    playSynthNote(midi, dur = 0.48, vel = 0.75) {
      const freq = 440 * Math.pow(2, (midi - 69) / 12);
      this.lastNoteFreq = freq;
      this.lastTriggerAt = performance.now() / 1000;
      if (!this.ensure()) return;
      const t = this.ctx.currentTime;
      const o1 = this.ctx.createOscillator();
      const o2 = this.ctx.createOscillator();
      o1.type = 'sawtooth';
      o2.type = 'triangle';
      const flut = this.params.flutter;
      o1.frequency.setValueAtTime(freq, t);
      o2.frequency.setValueAtTime(freq * (1.003 + flut * 0.008), t);
      if (flut > 0.02) {
        const lfo = this.ctx.createOscillator();
        const lfoG = this.ctx.createGain();
        lfo.frequency.value = 4.2 + flut * 3.8;
        lfoG.gain.value = freq * flut * 0.012;
        lfo.connect(lfoG);
        lfoG.connect(o1.frequency);
        lfoG.connect(o2.frequency);
        lfo.start(t);
        lfo.stop(t + dur + 0.25);
      }
      const flt = this.ctx.createBiquadFilter();
      flt.type = 'lowpass';
      const baseCut = 260 + Math.pow(this.params.cutoff, 2) * 5800;
      flt.frequency.setValueAtTime(Math.min(11000, baseCut * 2.1), t);
      flt.frequency.exponentialRampToValueAtTime(Math.max(160, baseCut), t + 0.14);
      flt.Q.value = 1.8 + this.params.cutoff * 3.6;

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.24 * vel, t + 0.014);
      env.gain.exponentialRampToValueAtTime(0.08 * vel, t + dur * 0.6);
      env.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.18);

      o1.connect(flt);
      o2.connect(flt);
      flt.connect(env);
      env.connect(this.master);
      env.connect(this.delay);
      o1.start(t); o2.start(t);
      o1.stop(t + dur + 0.22); o2.stop(t + dur + 0.22);
    }
    playDrum(kind) {
      this.lastTriggerAt = performance.now() / 1000;
      if (!this.ensure()) return;
      const t = this.ctx.currentTime;
      if (kind === 'kick') {
        const o = this.ctx.createOscillator(), g = this.ctx.createGain();
        o.frequency.setValueAtTime(145, t);
        o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
        g.gain.setValueAtTime(0.45, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
        o.connect(g).connect(this.master);
        o.start(t); o.stop(t + 0.24);
      } else {
        const len = Math.floor(this.ctx.sampleRate * (kind === 'snare' ? 0.14 : 0.045));
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.28));
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        const flt = this.ctx.createBiquadFilter();
        flt.type = kind === 'snare' ? 'bandpass' : 'highpass';
        flt.frequency.value = kind === 'snare' ? 1600 : 6200;
        const g = this.ctx.createGain();
        g.gain.value = kind === 'snare' ? 0.24 : 0.12;
        src.connect(flt).connect(g).connect(this.master);
        src.start(t);
      }
    }
    playChime(freq, dur = 0.9, bell = false, vel = 0.7) {
      this.lastNoteFreq = freq;
      this.lastTriggerAt = performance.now() / 1000;
      if (!this.ensure()) return;
      const t = this.ctx.currentTime;
      const partials = bell ? [1, 2.0, 2.76, 4.07] : [1, 2.0, 3.01];
      const amps = bell ? [0.22, 0.11, 0.07, 0.04] : [0.26, 0.08, 0.03];
      partials.forEach((mul, idx) => {
        const o = this.ctx.createOscillator(), g = this.ctx.createGain();
        o.type = idx === 0 ? 'sine' : 'triangle';
        o.frequency.setValueAtTime(freq * mul, t);
        const decay = dur / (1 + idx * 0.75);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(amps[idx] * vel, t + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
        o.connect(g);
        g.connect(this.master);
        g.connect(this.delay);
        o.start(t);
        o.stop(t + decay + 0.04);
      });
    }
    playStoneClick() {
      if (!this.ensure()) return;
      const t = this.ctx.currentTime;
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(220, t);
      o.frequency.exponentialRampToValueAtTime(88, t + 0.065);
      g.gain.setValueAtTime(0.18, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.075);
      o.connect(g).connect(this.master);
      o.start(t); o.stop(t + 0.08);
    }
    playChord(freqs, dur = 1.6) {
      freqs.forEach((f, idx) => setTimeout(() => this.playChime(f, dur, false, 0.55), idx * 55));
    }
    sampleWave(timeSec, activeAmp = 0.0) {
      if (this.analyser && this.ctx && this.ctx.state === 'running') {
        this.analyser.getFloatTimeDomainData(this.waveBuf);
        let sum = 0;
        for (let i = 0; i < this.waveBuf.length; i++) sum += this.waveBuf[i] * this.waveBuf[i];
        const rms = Math.sqrt(sum / this.waveBuf.length);
        this.level = this.level * 0.78 + Math.min(1, rms * 4.5) * 0.22;
        if (rms > 0.003) return this.waveBuf;
      }
      // Smooth analytic waveform when muted/silent so OLED always looks alive and synced
      const age = Math.max(0, performance.now() / 1000 - this.lastTriggerAt);
      const env = Math.max(activeAmp, Math.exp(-age * 2.4) * 0.85);
      this.level = this.level * 0.82 + env * 0.18;
      const cycles = 2.6 + this.params.cutoff * 3.2;
      const w = this.params.flutter;
      for (let i = 0; i < this.waveBuf.length; i++) {
        const u = i / (this.waveBuf.length - 1);
        const ph = u * Math.PI * 2 * cycles + timeSec * (2.6 + this.params.tempo * 3.5);
        const harm = Math.sin(ph) * 0.76 + Math.sin(ph * 2 + 0.5) * (0.18 * this.params.cutoff) + Math.sin(ph * 3) * (0.08 * w);
        this.waveBuf[i] = harm * (0.28 + 0.62 * env);
      }
      return this.waveBuf;
    }
  }

  window.DAGAudio = new StudioAudio();
  window.DAGApp = {
    id, dag, still, syncMode, cv, W, H,
    mount(api) {
      window._flagship = api;
      let paused = false;
      let lastReading = '';
      const emitReading = () => {
        if (!api.reading) return;
        const r = api.reading();
        if (r !== lastReading) {
          lastReading = r;
          parent.postMessage({ reading: r, id, dag }, '*');
        }
      };

      const dispatch = (d) => {
        if (!d) return;
        if (d.type === 'frame') {
          if (!paused) api.step?.(d.dt);
          if (!d.hide) api.draw?.();
          emitReading();
          parent.postMessage({ ack: d.seq, id }, '*');
          return;
        }
        if (d.type === 'mouse') {
          if (d.k === 'down') window.DAGAudio.ensure();
          api.pointer?.(d.k, d.x, d.y, d.btn || 0);
          api.draw?.();
          emitReading();
          return;
        }
        if (d.type === 'key') {
          if (d.down) window.DAGAudio.ensure();
          api.key?.(d.key, d.down);
          api.draw?.();
          emitReading();
          return;
        }
        if (d.type === 'go') {
          window.DAGAudio.ensure();
          api.action?.(d.i);
          api.draw?.();
          emitReading();
          return;
        }
        if (d.type === 'weather') {
          api.weather?.(d.value);
          api.draw?.();
          emitReading();
          return;
        }
        if (d.type === 'set') {
          api.set?.(d.params || d);
          api.draw?.();
          emitReading();
          return;
        }
        if (d.type === 'tour') {
          window.DAGAudio.ensure();
          api.tour?.();
          api.draw?.();
          emitReading();
          return;
        }
        if (d.type === 'pause') { paused = !!d.value; return; }
        if (d.type === 'mute') { window.DAGAudio.muted = !!d.value; if (window.DAGAudio.master && window.DAGAudio.ctx) window.DAGAudio.master.gain.value = d.value ? 0 : 0.42; return; }
        if (d.type === 'clear') { api.clear?.(); return; }
        if (d.type === 'hi') { api.hi?.(d.value); api.draw?.(); return; }
        if (d.type === 'refresh') { api.draw?.(); return; }
      };

      window.onmessage = (e) => {
        if (e.source !== parent) return;
        dispatch(e.data);
      };

      // Direct local pointer & keyboard support when NOT driven by parent sync (e.g., standalone or modal iframe)
      if (!syncMode) {
        const pt = (e) => {
          const r = cv.getBoundingClientRect();
          return [(e.clientX - r.left) * W / Math.max(1, r.width), (e.clientY - r.top) * H / Math.max(1, r.height)];
        };
        cv.addEventListener('contextmenu', e => e.preventDefault());
        cv.addEventListener('pointerdown', e => {
          cv.focus({ preventScroll: true });
          try { cv.setPointerCapture(e.pointerId); } catch {}
          const [x, y] = pt(e);
          dispatch({ type: 'mouse', k: 'down', x, y, btn: e.button });
        });
        cv.addEventListener('pointermove', e => {
          const [x, y] = pt(e);
          dispatch({ type: 'mouse', k: 'move', x, y, btn: e.buttons });
        });
        cv.addEventListener('pointerup', e => {
          const [x, y] = pt(e);
          dispatch({ type: 'mouse', k: 'up', x, y, btn: e.button });
        });
        cv.addEventListener('pointercancel', e => {
          const [x, y] = pt(e);
          dispatch({ type: 'mouse', k: 'up', x, y, btn: e.button });
        });
        window.addEventListener('keydown', e => {
          if (e.code === 'KeyR') { e.preventDefault(); dispatch({ type: 'go', i: -1 }); return; }
          if (e.code === 'Space') { e.preventDefault(); dispatch({ type: 'go', i: 0 }); return; }
          dispatch({ type: 'key', key: e.code, down: true });
        });
        window.addEventListener('keyup', e => {
          dispatch({ type: 'key', key: e.code, down: false });
        });
      }

      api.init?.();
      api.draw?.();
      emitReading();
      window.ready = true;
      parent.postMessage({ ready: true, id, dag }, '*');

      if (!still && !syncMode) {
        let last = 0;
        const loop = (now) => {
          const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
          last = now;
          if (!paused && dt > 0) {
            api.step?.(dt);
            api.draw?.();
            emitReading();
          }
          requestAnimationFrame(loop);
        };
        requestAnimationFrame(loop);
      }
    }
  };
})();
