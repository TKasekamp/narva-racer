// Everything is synthesised: engine, tyres, bumps, countdown. The co-driver uses the browser's speech voice.
(function () {
  let ctx, eng, eng2, eg, lp, tn, tg, wn, master; const A = NR.audio = { muted: false, voice: true };
  A.start = () => {
    if (ctx) { ctx.resume(); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ctx = new AC();
    master = ctx.createGain(); master.gain.value = A.muted ? 0 : .5; master.connect(ctx.destination);
    const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; A.buf = buf;
    const n = 32, re = new Float32Array(n), im = new Float32Array(n); for (let i = 1; i < n; i++) im[i] = (i % 4 === 0 ? 1 : i % 2 === 0 ? .55 : .22) / Math.pow(i, .75); const wave = ctx.createPeriodicWave(re, im);
    eng = ctx.createOscillator(); eng.setPeriodicWave(wave); eng2 = ctx.createOscillator(); eng2.setPeriodicWave(wave); eng2.detune.value = 14; lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 400; eg = ctx.createGain(); eg.gain.value = 0; eng.connect(lp); eng2.connect(lp); lp.connect(eg); eg.connect(master); eng.start(); eng2.start();
    const loop = (f, q, type) => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const g = ctx.createGain(); g.gain.value = 0; s.connect(b); b.connect(g); g.connect(master); s.start(); return [g, b]; };
    [tg, tn] = loop(900, 1.6, 'bandpass'); [wn] = loop(170, .7, 'lowpass');
  };
  A.update = (car, on) => { if (!ctx) return; const t = ctx.currentTime, f = 18 + car.rpm * 62; eng.frequency.setTargetAtTime(f, t, .03); eng2.frequency.setTargetAtTime(f * .5, t, .03); lp.frequency.setTargetAtTime(260 + car.rpm * 700 + car.thr * 900, t, .05); eg.gain.setTargetAtTime(on ? .13 + car.thr * .15 : 0, t, .06); tg.gain.setTargetAtTime(on ? car.slip * (car.grav ? .3 : .2) : 0, t, .05); tn.frequency.setTargetAtTime(car.grav ? 700 : 1150, t, .1); wn.gain.setTargetAtTime(on && !car.air ? Math.min(.6, car.speed * .02) : 0, t, .08); };
  A.beep = (f, l = .15) => { if (!ctx) return; const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime; o.frequency.value = f; o.type = 'triangle'; g.gain.setValueAtTime(.35, t); g.gain.exponentialRampToValueAtTime(.001, t + l); o.connect(g); g.connect(master); o.start(); o.stop(t + l); };
  A.thud = (v) => { if (!ctx) return; const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime; s.buffer = A.buf; b.type = 'lowpass'; b.frequency.value = 240 + v * 500; g.gain.setValueAtTime(.3 + v, t); g.gain.exponentialRampToValueAtTime(.001, t + .28); s.connect(b); b.connect(g); g.connect(master); s.start(t, Math.random()); s.stop(t + .3); };
  A.mute = () => { A.muted = !A.muted; if (master) master.gain.value = A.muted ? 0 : .5; return A.muted; };
  A.say = (t) => { if (!A.voice || A.muted || !window.speechSynthesis) return; if (speechSynthesis.pending) speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'en-GB'; u.rate = 1.35; speechSynthesis.speak(u); };
})();
