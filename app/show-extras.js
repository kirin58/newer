import { SHOW_PERIOD } from "./gala-score";

const clamp = value => Math.max(0, Math.min(1, value));
const smooth = value => {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
};

export function createDrones(canvas) {
  const ctx = canvas.getContext("2d");
  const mask = document.createElement("canvas");
  mask.width = 720;
  mask.height = 180;
  const m = mask.getContext("2d", { willReadFrequently: true });

  function formation(label, color, draw) {
    m.clearRect(0, 0, mask.width, mask.height);
    m.fillStyle = m.strokeStyle = "white";
    m.lineWidth = 13;
    m.lineCap = m.lineJoin = "round";
    if (draw) {
      draw(m);
    } else {
      m.textAlign = "center";
      m.textBaseline = "middle";
      m.font = `900 108px system-ui, sans-serif`;
      const measured = m.measureText(label).width;
      if (measured > 690) m.font = `900 ${108 * 690 / measured}px system-ui, sans-serif`;
      m.fillText(label, 360, 90);
    }
    const pixels = m.getImageData(0, 0, mask.width, mask.height).data;
    const points = [];
    for (let y = 3; y < mask.height; y += 5) {
      for (let x = 3; x < mask.width; x += 5) {
        if (pixels[(y * mask.width + x) * 4 + 3] > 140) points.push({ x, y });
      }
    }
    // Match drones in spatial order so the formations can morph with short flight paths.
    points.sort((a, b) => a.x - b.x || a.y - b.y);
    return { points, color };
  }
  const forms = [
    formation("HAPPY NEW YEAR", "#8ce7ff"),
    formation("2027", "#ffd275"),
    formation("", "#ff8cba", c => {
      c.beginPath();
      c.moveTo(360, 159);
      c.bezierCurveTo(100, 65, 300, -15, 360, 58);
      c.bezierCurveTo(420, -15, 620, 65, 360, 159);
      c.stroke();
    }),
    formation("HELLO 2027", "#89ffe2"),
    formation("", "#ffd275", c => {
      for (let n = 0; n < 3; n++) {
        const cx = 195 + n * 165;
        const cy = n === 1 ? 75 : 100;
        const radius = n === 1 ? 66 : 48;
        c.beginPath();
        for (let k = 0; k < 10; k++) {
          const angle = -Math.PI / 2 + k * Math.PI / 5;
          const r = radius * (k % 2 ? .46 : 1);
          const x = cx + Math.cos(angle) * r;
          const y = cy + Math.sin(angle) * r;
          if (k === 0) c.moveTo(x, y); else c.lineTo(x, y);
        }
        c.closePath();
        c.stroke();
      }
    }),
    formation("NEW BEGINNINGS", "#cfadff"),
    formation("", "#89ddff", c => {
      // Two expansive fans of illuminated drones arranged in curved rays.
      for (let i = 0; i < 11; i++) {
        const a = Math.PI * (1.10 + .80 * i / 10);
        const startX = 360 + Math.cos(a) * 50;
        const endX = 360 + Math.cos(a) * 300;
        c.beginPath();
        c.moveTo(startX, 154);
        c.quadraticCurveTo(endX * .8 + 72, 108, endX, 154 - Math.abs(Math.sin(a)) * 135);
        c.stroke();
      }
    }),
    formation("MAKE A WISH", "#ffb4a5"),
    formation("2027", "#ffd275"),
  ];
  const count = Math.min(680, Math.max(...forms.map(form => form.points.length)));
  for (const form of forms) {
    const points = form.points;
    form.targets = Array.from({ length: count }, (_, i) => points[Math.floor(i * points.length / count)]);
    // Reuse small illuminated sprites for each formation's color.
    const sprite = document.createElement("canvas");
    sprite.width = sprite.height = 32;
    const c = sprite.getContext("2d");
    const halo = c.createRadialGradient(16, 16, 0, 16, 16, 15);
    halo.addColorStop(0, "#ffffff");
    halo.addColorStop(.15, form.color);
    halo.addColorStop(.34, form.color + "66");
    halo.addColorStop(1, form.color + "00");
    c.fillStyle = halo;
    c.fillRect(0, 0, 32, 32);
    form.sprite = sprite;
  }

  let width = 0, height = 0;
  // Cycle smoothly 4 times across the 6.5-minute show (~10.8s per formation).
  const dronePeriod = SHOW_PERIOD / 4;
  const interval = dronePeriod / forms.length;
  return t => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (width !== w || height !== h) {
      width = w;
      height = h;
      const dpr = Math.min(devicePixelRatio, 1.5);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    ctx.clearRect(0, 0, width, height);
    const localT = t % dronePeriod;
    const index = Math.floor(localT / interval) % forms.length;
    const current = forms[index];
    const next = forms[(index + 1) % forms.length];
    const age = localT % interval;
    const progress = smooth((age - interval + 2.2) / 2.2);
    // Leave the central sky open for the largest fireworks.
    const size = Math.min(width * .90 / 720, height * .21 / 180);
    const origin = (width - 720 * size) / 2;
    const top = height * .015;
    const diameter = Math.max(3, 9 * size);
    for (let i = 0; i < count; i++) {
      const a = current.targets[i], b = next.targets[i];
      const stagger = smooth(progress + Math.sin(i * 2.17) * progress * (1 - progress) * .34);
      const x = origin + (a.x + (b.x - a.x) * stagger) * size;
      const y = top + (a.y + (b.y - a.y) * stagger + Math.sin(Math.PI * stagger) * Math.sin(i * .78) * 20) * size;
      ctx.globalAlpha = .95 + .05 * Math.sin(t * 3.5 + i);
      ctx.drawImage(stagger < .5 ? current.sprite : next.sprite, x - diameter / 2, y - diameter / 2, diameter, diameter);
    }
    ctx.globalAlpha = 1;
  };
}

export function createFireworkAudio(cues, onStatus = () => {}) {
  let audio, master, lastTime = null, enabled = false, closed = false;
  let unlockError = "";
  let boom, crackle, launch;
  const events = cues.flatMap(cue => {
    const [time, x, , strength, , , secondary, , pattern, , flight = 3.42] = cue;
    const burst = { t: time, x, strength, pattern, type: "boom" };
    if (secondary) return [burst];
    return [{ t: (time - flight + SHOW_PERIOD) % SHOW_PERIOD,
      x, strength, type: "launch" }, burst];
  }).sort((a, b) => a.t - b.t);

  function sample(seconds, type) {
    const rate = audio.sampleRate;
    const buffer = audio.createBuffer(1, Math.ceil(seconds * rate), rate);
    const data = buffer.getChannelData(0);
    let low = 0, middle = 0, snap = 0;
    for (let i = 0; i < data.length; i++) {
      const t = i / rate;
      const noise = Math.random() * 2 - 1;
      low += .038 * (noise - low);
      middle += .19 * (noise - middle);
      if (Math.random() < .004) snap = Math.random();
      snap *= .982;
      if (type === "boom") {
        const impact = Math.sin(2 * Math.PI * (67 * t - 8 * t * t)) * .62 * Math.exp(-t * 6);
        const tail = (low * 3.1 + middle * .6 + noise * .25) * Math.exp(-t * 2.7);
        data[i] = Math.tanh((impact + tail) * 1.55) * Math.min(1, t * 1200);
      } else if (type === "launch") {
        data[i] = (noise - middle * .76) * .56 * Math.sin(Math.PI * Math.min(1, t / seconds)) ** 2;
      } else {
        if (Math.random() < .006) snap = Math.max(snap, Math.random());
        data[i] = Math.tanh((noise - middle * .65) * snap * 1.95 * Math.exp(-t * 1.05));
      }
    }
    return buffer;
  }
  function play(buffer, at, volume, pitch, x = .5) {
    const source = audio.createBufferSource();
    const gain = audio.createGain();
    source.buffer = buffer;
    source.playbackRate.value = pitch;
    gain.gain.value = volume;
    source.connect(gain);
    if (audio.createStereoPanner) {
      const pan = audio.createStereoPanner();
      pan.pan.value = (x - .5) * 1.4;
      gain.connect(pan).connect(master);
    } else gain.connect(master);
    source.start(at);
  }
  const isRunning = () => !closed && enabled && audio?.state === "running";
  function report() {
    if (isRunning()) unlockError = "";
    onStatus(Boolean(isRunning()), unlockError);
  }
  function playConfirmation() {
    const at = audio.currentTime;
    play(boom, at + .015, .75, .98);
    play(crackle, at + .11, .42, 1);
  }
  function checkSound() {
    if (!isRunning()) return false;
    playConfirmation();
    return true;
  }
  function unlockHardware() {
    // Playing a tiny silent sample inside a gesture unlocks Web Audio on iOS Safari
    // without triggering an artificial explosion on page load.
    const buffer = audio.createBuffer(1, 1, audio.sampleRate);
    const source = audio.createBufferSource();
    source.buffer = buffer;
    source.connect(audio.destination);
    source.start(0);
  }
  function initialize() {
    if (audio) return true;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return false;
    audio = new AudioContext();
    master = audio.createGain();
    master.gain.value = 0;
    const limiter = audio.createDynamicsCompressor();
    limiter.threshold.value = -6;
    limiter.ratio.value = 3.5;
    master.connect(limiter).connect(audio.destination);
    audio.onstatechange = () => {
      if (enabled && audio.state === "interrupted") {
        unlockError = "Sound was interrupted. Tap Enable sound to resume.";
      }
      report();
    };
    boom = sample(1.75, "boom");
    crackle = sample(1.8, "crackle");
    launch = sample(.75, "launch");
    return true;
  }
  async function enable({ confirm = false } = {}) {
    if (closed) return false;
    if (isRunning()) return true;
    unlockError = "";
    try {
      // Safari can route a playback audio session to the device's media output.
      if (navigator.audioSession) {
        try { navigator.audioSession.type = "playback"; } catch {}
      }
      if (!initialize()) {
        unlockError = "Sound is unavailable in this browser.";
        report();
        return false;
      }
      enabled = true;
      const at = audio.currentTime;
      master.gain.cancelScheduledValues(at);
      master.gain.setValueAtTime(.96, at);
      // Start a real audio source before awaiting the resume promise. Safari's
      // user activation may expire at the asynchronous boundary.
      const resumed = audio.resume();
      if (confirm) playConfirmation();
      else unlockHardware();
      await resumed;
      if (!isRunning()) {
        unlockError = "Sound is paused by the browser. Tap Enable sound to retry.";
        report();
        return false;
      }
      report();
      return true;
    } catch (error) {
      enabled = false;
      unlockError = "Could not start sound. Tap Enable sound to retry.";
      console.warn("Firework sound could not start", error);
      report();
      return false;
    }
  }
  function disable() {
    enabled = false;
    unlockError = "";
    const now = audio.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setTargetAtTime(0, now, .025);
    report();
    return false;
  }
  return {
    enable,
    checkSound,
    isRunning,
    toggle() { return isRunning() ? disable() : enable(); },
    tick(t) {
      const previous = lastTime;
      lastTime = t;
      if (!isRunning()) return;
      const isStart = previous === null && t < .25;
      if (previous === null && !isStart) return;
      const elapsed = isStart ? t : (t - previous + SHOW_PERIOD) % SHOW_PERIOD;
      // Handle a slow rendering frame without firing a backlog of old explosions.
      const windowStart = isStart ? -1e-6 : elapsed > 2.5 ? (t - .45 + SHOW_PERIOD) % SHOW_PERIOD : previous;
      const crossed = events.filter(event => windowStart <= t
        ? event.t > windowStart && event.t <= t : event.t > windowStart || event.t <= t);
      if (!crossed.length) return;
      const launches = crossed.filter(event => event.type === "launch");
      if (launches.length) {
        play(launch, audio.currentTime + .02, Math.min(.37, .15 + launches.length * .055), .87, launches[0].x);
      }
      const bursts = crossed.filter(event => event.type === "boom");
      if (!bursts.length) return;
      const weight = Math.max(...bursts.map(event => event.strength));
      const x = bursts.reduce((sum, event) => sum + event.x, 0) / bursts.length;
      const volume = Math.min(1, .35 + weight * 1.2 + bursts.length * .035);
      const at = audio.currentTime + .025;
      play(boom, at, volume, 1.15 - weight * .85 + Math.random() * .12, x);
      play(crackle, at + .10, .40 + volume * .42, .83 + Math.random() * .25, x);
      const isGrandFinale = bursts.some(event => event.pattern === "grandFinale");
      if (isGrandFinale) {
        // Massive stereo layered thunder & extended rain shimmer for the final colossal shell.
        play(boom, at + .03, 1.0, .62, .25);
        play(boom, at + .07, 1.0, .54, .75);
        play(boom, at + .16, .88, .48, .50);
        play(crackle, at + .35, .85, .82, .35);
        play(crackle, at + .78, .75, .70, .65);
        play(crackle, at + 1.35, .62, .62, .50);
        play(crackle, at + 2.05, .48, .55, .45);
        return;
      }
      if (weight > .28 || bursts.some(event => event.pattern === "crackle" || event.pattern === "willow")) {
        play(crackle, at + .48, volume * .48, .66 + Math.random() * .20, x);
      }
      if (weight > .35 || bursts.some(event => event.pattern === "willow")) {
        play(crackle, at + 1.05, volume * .34, .58 + Math.random() * .16, x);
      }
    },
    close() {
      closed = true;
      enabled = false;
      if (audio) {
        audio.onstatechange = null;
        audio.close().catch(() => {});
      }
    },
  };
}
