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

  function formation(label, color, draw, motion = "") {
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
    return { points, color, graphic: Boolean(draw), motion };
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
    }, "heart"),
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
    formation("", "#eaa3ff", c => {
      // Butterfly with four curved wing panels, body and curled antennae.
      c.lineWidth = 8;
      for (const side of [-1, 1]) {
        c.save();
        c.translate(360, 94);
        c.scale(side, 1);
        c.beginPath();
        c.moveTo(3, 0);
        c.bezierCurveTo(68, -104, 224, -90, 175, -23);
        c.bezierCurveTo(142, 12, 59, 14, 3, 0);
        c.moveTo(3, 0);
        c.bezierCurveTo(160, -5, 169, 89, 77, 67);
        c.bezierCurveTo(37, 57, 21, 12, 3, 0);
        c.moveTo(15, -31);
        c.quadraticCurveTo(29, -73, 60, -74);
        c.stroke();
        c.beginPath();
        c.ellipse(105, -33, 23, 15, -.35, 0, Math.PI * 2);
        c.stroke();
        c.restore();
      }
      c.beginPath();
      c.ellipse(360, 94, 6, 36, 0, 0, Math.PI * 2);
      c.fill();
    }, "butterfly"),
    formation("", "#ffd68c", c => {
      // A banded planet framed by two tilted orbital rings and a small moon.
      c.lineWidth = 8;
      c.beginPath();
      c.arc(360, 90, 64, 0, Math.PI * 2);
      c.stroke();
      for (const y of [57, 90, 123]) {
        const dx = Math.sqrt(64 ** 2 - (y - 90) ** 2);
        c.beginPath();
        c.moveTo(360 - dx, y);
        c.quadraticCurveTo(360, y + 15, 360 + dx, y);
        c.stroke();
      }
      c.beginPath();
      c.ellipse(360, 90, 170, 30, -.20, 0, Math.PI * 2);
      c.ellipse(360, 90, 190, 44, -.20, 0, Math.PI * 2);
      c.stroke();
      c.beginPath();
      c.arc(586, 53, 13, 0, Math.PI * 2);
      c.fill();
    }, "saturn"),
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
    }, "fan"),
    formation("", "#ff91bb", c => {
      // Five lotus petals along a mirrored curved base.
      c.lineWidth = 9;
      for (let i = -2; i <= 2; i++) {
        const x = 360 + i * 105;
        const y = 17 + Math.abs(i) * 28;
        c.beginPath();
        c.moveTo(360, 149);
        c.quadraticCurveTo(x - 65, y + 36, x, y);
        c.quadraticCurveTo(x + 65, y + 36, 360, 149);
        c.stroke();
      }
      c.beginPath();
      c.moveTo(160, 158);
      c.quadraticCurveTo(360, 178, 560, 158);
      c.stroke();
    }, "lotus"),
    formation("", "#9dfbce", c => {
      // A flowing horizontal infinity symbol.
      c.lineWidth = 14;
      c.beginPath();
      for (let i = 0; i <= 160; i++) {
        const a = i / 160 * Math.PI * 2;
        const x = 360 + 233 * Math.sin(a);
        const y = 90 + 114 * Math.sin(a) * Math.cos(a);
        if (i === 0) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.closePath();
      c.stroke();
    }, "infinity"),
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
  function pose(point, motion, t) {
    const x = point.x - 360, y = point.y - 90;
    if (motion === "heart") {
      const pulse = 1 + .045 * Math.sin(t * 2.9);
      return [x * pulse, y * pulse];
    }
    if (motion === "butterfly") {
      const wing = Math.max(0, Math.abs(x) - 8);
      return [
        Math.sign(x) * (Math.abs(x) - wing * (.23 - .23 * Math.cos(t * 3.6))),
        y + wing * .11 * Math.sin(t * 3.6),
      ];
    }
    if (motion === "saturn" && Math.hypot(x - 226, y + 37) <= 15) {
      const orbit = t * .92 - .72;
      return [x - 226 + 230 * Math.cos(orbit), y + 37 + 69 * Math.sin(orbit)];
    }
    if (motion === "lotus") {
      // Keep the curved base still as the petals open around it.
      const heightAboveBase = Math.max(0, 59 - y);
      const openness = .84 + .16 * Math.sin(t * 1.35);
      return [x * (1 - (1 - openness) * smooth(heightAboveBase / 65)), y + heightAboveBase * (1 - openness) * .22];
    }
    if (motion === "fan") {
      const spread = .92 + .08 * Math.sin(t * 1.6);
      return [x * (1 - (1 - spread) * smooth((64 - y) / 130)), y];
    }
    if (motion === "infinity") return [x, y + 8 * Math.sin(t * 2.4 + x * .019) * smooth(Math.abs(x) / 45)];
    // Keep lettering, numbers, the stars and the planet itself rigid.
    return [x, y];
  }
  // Give the new motifs ample hold time while maintaining continuous flight.
  const dronePeriod = SHOW_PERIOD / 3;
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
    const progress = smooth((age - interval + 3.6) / 3.6);
    const phase = 2 * Math.PI * localT / dronePeriod;
    const flight = Math.sin(progress * Math.PI);
    const figure = (current.graphic ? 1 - progress : 0) + (next.graphic ? progress : 0);
    const size = Math.min(width * .8 / 720, height * .17 / 180)
      * (1 + .18 * figure);
    const span = Math.max(0, width / 2 - size * (360 - 36 * figure) - 5);
    const cx = width / 2 + Math.min(span, width * .18) * Math.sin(phase * 3);
    const cy = height * (.185 - .035 * Math.cos(phase * 4) + .15 * flight + .08 * figure);
    const flying = motion => motion === "butterfly";
    const banking = (flying(current.motion) ? 1 - progress : 0) + (flying(next.motion) ? progress : 0);
    const tilt = .09 * banking * Math.sin(phase * 8);
    const cos = Math.cos(tilt), sin = Math.sin(tilt);
    const diameter = Math.max(3, 9 * size);
    for (let i = 0; i < count; i++) {
      const a = current.targets[i], b = next.targets[i];
      const stagger = smooth(progress + Math.sin(i * 2.17) * progress * (1 - progress) * .34);
      const [ax, ay] = pose(a, current.motion, t);
      const [bx, by] = pose(b, next.motion, t);
      const u = ax + (bx - ax) * stagger;
      const v = ay + (by - ay) * stagger;
      // Staggered spirals separate the flights before they converge on the next glyph.
      const angle = 6.283 * (i / count * 2 + stagger) + (i % 3) * 2.094;
      const orbit = Math.sin(Math.PI * stagger) * (.55 + .45 * Math.sin(i * 3.72));
      const dx = u * (1 - .48 * flight) + 142 * orbit * Math.cos(angle);
      const dy = v + 115 * orbit * Math.sin(angle);
      const x = cx + size * (dx * cos - dy * sin);
      const y = cy + size * (dy * cos + dx * sin);
      ctx.globalAlpha = .83 + .17 * Math.sin(phase * 35 - u * .022);
      ctx.drawImage(stagger < .5 ? current.sprite : next.sprite, x - diameter / 2, y - diameter / 2, diameter, diameter);
    }
    ctx.globalAlpha = 1;
  };
}

export function createFireworkAudio(cues) {
  let audio, master, lastTime = null, enabled = false, closed = false;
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
    boom = sample(1.75, "boom");
    crackle = sample(1.8, "crackle");
    launch = sample(.75, "launch");
    return true;
  }
  async function enable() {
    if (closed) return false;
    if (isRunning()) return true;
    try {
      // Safari can route a playback audio session to the device's media output.
      if (navigator.audioSession) {
        try { navigator.audioSession.type = "playback"; } catch {}
      }
      if (!initialize()) {
        return false;
      }
      enabled = true;
      const at = audio.currentTime;
      master.gain.cancelScheduledValues(at);
      master.gain.setValueAtTime(.96, at);
      // Start a real audio source before awaiting the resume promise. Safari's
      // user activation may expire at the asynchronous boundary.
      const resumed = audio.resume();
      unlockHardware();
      await resumed;
      if (!isRunning()) {
        return false;
      }
      return true;
    } catch (error) {
      enabled = false;
      console.warn("Firework sound could not start", error);
      return false;
    }
  }
  function disable() {
    enabled = false;
    const now = audio.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setTargetAtTime(0, now, .025);
    return false;
  }
  return {
    enable,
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
