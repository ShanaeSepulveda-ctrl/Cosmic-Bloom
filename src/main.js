import p5 from 'p5';
import './style.css';
import { fetchGaiaDR4, GAIA_DR4_METADATA } from './data/gaia.js';

let gaiaStars = [];
let gaiaLoadState = 'loading';
let audioContext, analyser, audioData, micStream;
let audioLevel = 0;
let geometryControl = 7;
let driftControl = 0.28;
let resonanceControl = 0.45;
let depthControl = 55;
let showGaia = true;
let activeMode = 'bloom';
let sketchInstance;

const $ = (id) => document.getElementById(id);

function setDataStatus(title, detail) {
  $('data-status').textContent = title;
  $('data-detail').textContent = detail;
}

async function loadGaia() {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 35000);
  try {
    setDataStatus('Connecting to ESA Gaia DR4…', 'Requesting a capped sample from the official Gaia Archive.');
    gaiaStars = await fetchGaiaDR4({ signal: controller.signal });
    gaiaLoadState = 'loaded';
    setDataStatus(`Gaia DR4 connected · ${gaiaStars.length.toLocaleString()} sources`,
      `${GAIA_DR4_METADATA.table} · reference epoch ${GAIA_DR4_METADATA.referenceEpoch} · bright-star sample, not a complete sky census.`);
  } catch (error) {
    gaiaLoadState = 'fallback';
    console.error('Gaia DR4 query failed:', error);
    setDataStatus('Gaia archive unavailable in this browser session',
      'A labelled procedural field is active instead. The archive may block browser requests or be temporarily unavailable.');
  } finally {
    clearTimeout(timeout);
  }
}

async function toggleMicrophone() {
  if (analyser) {
    micStream?.getTracks().forEach((track) => track.stop());
    await audioContext?.close();
    analyser = audioContext = audioData = undefined;
    $('sound-button').textContent = 'Enable microphone';
    $('audio-status').textContent = 'Audio is off. Microphone access is optional.';
    return;
  }
  try {
    micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const source = audioContext.createMediaStreamSource(micStream);
    analyser = audioContext.createAnalyser();
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = 0.84;
    audioData = new Uint8Array(analyser.frequencyBinCount);
    source.connect(analyser);
    $('sound-button').textContent = 'Disable microphone';
    $('audio-status').textContent = 'Microphone active · sound is analyzed locally, never recorded or uploaded.';
  } catch (error) {
    $('audio-status').textContent = 'Microphone permission unavailable. Cosmic Bloom works without it.';
  }
}

function measureAudio() {
  if (!analyser || !audioData) return 0;
  analyser.getByteFrequencyData(audioData);
  let total = 0;
  for (const value of audioData) total += value;
  return total / audioData.length / 255;
}

function projectSky(ra, dec, width, height) {
  return { x: (ra / 360) * width, y: ((90 - dec) / 180) * height };
}

function starHue(bpRp) {
  if (bpRp === null) return 43;
  return Math.max(5, Math.min(285, 220 - bpRp * 65));
}

const sketch = (p) => {
  let time = 0;
  let proceduralStars = [];
  let wavePhase = 0;

  function seedBackground() {
    proceduralStars = Array.from({ length: 850 }, () => ({
      x: p.random(p.width), y: p.random(p.height),
      size: p.random(0.35, 1.65), phase: p.random(p.TWO_PI),
      depth: p.random(0.15, 1)
    }));
  }

  p.setup = () => {
    const canvas = p.createCanvas(window.innerWidth, window.innerHeight);
    canvas.parent('canvas-root');
    p.pixelDensity(Math.min(window.devicePixelRatio || 1, 2));
    p.colorMode(p.HSB, 360, 100, 100, 100);
    p.noiseDetail(3, 0.5);
    seedBackground();
  };

  p.draw = () => {
    p.background(247, 62, 7, 100);
    time += 0.003 + driftControl * 0.008;
    wavePhase += 0.012 + audioLevel * 0.04;
    audioLevel = measureAudio();

    // Background points are procedural decoration, not catalogue measurements.
    p.noStroke();
    for (const star of proceduralStars) {
      const shimmer = 0.25 + 0.65 * (0.5 + 0.5 * Math.sin(time * 2 + star.phase));
      const parallax = Math.sin(time * 0.45 + star.phase) * depthControl * 0.006 * star.depth;
      p.fill(260 - star.depth * 25, 18, 100, shimmer * 58);
      p.circle(star.x + parallax, star.y, star.size * (0.7 + star.depth * 0.6));
    }

    if (showGaia && gaiaStars.length) {
      p.push();
      for (const star of gaiaStars) {
        const point = projectSky(star.ra, star.dec, p.width, p.height);
        const mag = star.gMagnitude ?? 12;
        const diameter = p.constrain(p.map(mag, 14, 0, 0.9, 5.2), 0.8, 5.2);
        const hue = starHue(star.bpMinusRp);
        const twinkle = 0.88 + 0.12 * Math.sin(time * 1.7 + Number(star.sourceId.slice(-4)));
        p.noStroke();
        p.fill(hue, 48, 100, 78 * twinkle);
        p.circle(point.x, point.y, diameter);
        if (star.pmraMasYr !== null && star.pmdecMasYr !== null &&
            Math.abs(star.pmraMasYr) + Math.abs(star.pmdecMasYr) > 80) {
          const scale = 0.018;
          p.stroke(hue, 35, 95, 30);
          p.strokeWeight(0.7);
          p.line(point.x, point.y, point.x + star.pmraMasYr * scale, point.y - star.pmdecMasYr * scale);
        }
      }
      p.pop();
    } else if (!gaiaStars.length) {
      p.noStroke();
      proceduralStars.forEach((star, i) => {
        p.fill(190 + (i % 100), 25, 100, 65);
        p.circle(star.x, star.y, star.size + 0.3);
      });
    }

    const cx = p.width * 0.5;
    const cy = p.height * 0.51;
    const unit = Math.min(p.width, p.height) * 0.105;
    const pulse = Math.sin(time * 2.2) * 3 + audioLevel * resonanceControl * 34;
    const rotation = time * (0.2 + driftControl);
    const sides = Math.round(geometryControl);

    p.push();
    p.translate(cx, cy);
    p.rotate(rotation);
    p.noFill();

    if (activeMode === 'bloom') drawBloom(p, unit, pulse, sides, time, audioLevel);
    if (activeMode === 'spiral') drawSpiral(p, unit, pulse, time, audioLevel);
    if (activeMode === 'interference') drawInterference(p, unit, pulse, time, audioLevel);

    // Shared luminous core.
    p.noStroke();
    p.fill(44, 28, 100, 96);
    p.circle(0, 0, 8 + pulse * 0.45);
    p.fill(44, 35, 100, 13);
    p.circle(0, 0, 34 + pulse * 2);
    p.pop();

    p.resetMatrix();
    p.noStroke();
    p.fill(45, 18, 92, 65);
    p.textFont('monospace');
    p.textSize(9);
    p.textAlign(p.LEFT, p.BOTTOM);
    p.text(gaiaStars.length && showGaia ? `GAIA DR4 · ${gaiaStars.length.toLocaleString()} SOURCES` : 'PROCEDURAL FIELD · NOT CATALOGUE DATA', 22, p.height - 18);
    p.textAlign(p.RIGHT, p.BOTTOM);
    p.text(`${activeMode.toUpperCase()} / AUDIO ${Math.round(audioLevel * 100)}%`, p.width - 22, p.height - 18);
  };

  function drawBloom(p, r, pulse, sides, time, sound) {
    for (let ring = 1; ring <= 5; ring++) {
      p.stroke(43 + ring * 14, 48, 96, 13 + ring * 2);
      p.strokeWeight(ring === 1 ? 1.3 : 0.7);
      p.circle(0, 0, r * ring * 1.08 * 2 + pulse);
    }
    // Flower-of-Life-inspired overlapping circles.
    for (let ring = 0; ring <= 2; ring++) {
      const count = ring === 0 ? 1 : 6 * ring;
      for (let i = 0; i < count; i++) {
        const a = p.TWO_PI * i / count + (ring % 2) * 0.1;
        const d = ring * r * 0.72;
        p.stroke(174 + ring * 37, 48, 95, 43);
        p.strokeWeight(0.9);
        p.circle(Math.cos(a) * d, Math.sin(a) * d, r * 1.45 + pulse * 0.35);
      }
    }
    drawRays(p, r, sides, time, sound);
  }

  function drawRays(p, r, sides, time, sound) {
    for (let i = 0; i < sides * 18; i++) {
      const a = p.TWO_PI * i / (sides * 18);
      const inner = r * 1.55;
      const outer = r * (2.45 + sound * resonanceControl);
      p.stroke(280 + 28 * Math.sin(a * 3 + time), 48, 100, 36);
      p.line(Math.cos(a) * inner, Math.sin(a) * inner, Math.cos(a) * outer, Math.sin(a) * outer);
      p.noStroke();
      p.fill(45, 44, 100, 82);
      p.circle(Math.cos(a) * outer, Math.sin(a) * outer, 2 + sound * 3);
    }
  }

  function drawSpiral(p, r, pulse, time, sound) {
    // Logarithmic-spiral-inspired curves, mirrored into a multi-arm system.
    for (let arm = 0; arm < 3; arm++) {
      p.noFill();
      p.beginShape();
      for (let i = 0; i < 720; i++) {
        const a = i * 0.085 + time + arm * p.TWO_PI / 3;
        const radius = 0.7 * Math.exp(0.00235 * i) * (1 + sound * resonanceControl * 0.08);
        p.stroke(155 + arm * 65 + (i % 80) * 0.55, 52, 100, 48);
        p.vertex(Math.cos(a) * radius, Math.sin(a) * radius);
      }
      p.endShape();
    }
    for (let ring = 1; ring <= 4; ring++) {
      p.stroke(45, 35, 100, 18);
      p.circle(0, 0, r * ring * 1.5 + pulse);
    }
  }

  function drawInterference(p, r, pulse, time, sound) {
    // Artistic wave-interference field: overlapping radial waves, not quantum data.
    const rings = 8;
    for (let source = 0; source < 3; source++) {
      const a = source * p.TWO_PI / 3 + time * 0.2;
      const sx = Math.cos(a) * r * 0.72;
      const sy = Math.sin(a) * r * 0.72;
      for (let k = 1; k <= rings; k++) {
        const radius = k * r * 0.36 + pulse * 0.16;
        p.stroke(175 + source * 48, 52, 100, 26 - k * 1.7);
        p.strokeWeight(0.8 + sound * 1.1);
        p.circle(sx, sy, radius * 2);
      }
    }
    // Radial sampling creates a luminous nodal-lattice motif.
    p.noFill();
    for (let ring = 1; ring <= 5; ring++) {
      p.beginShape();
      for (let i = 0; i <= 360; i += 2) {
        const a = p.radians(i);
        const wave = Math.sin(5 * a + time * 1.8) * Math.cos(3 * a - time);
        const radius = r * (ring * 0.44 + wave * 0.11 + sound * resonanceControl * 0.12);
        p.stroke(42 + ring * 34, 48, 100, 35);
        p.vertex(Math.cos(a) * radius, Math.sin(a) * radius);
      }
      p.endShape();
    }
  }

  p.windowResized = () => {
    p.resizeCanvas(window.innerWidth, window.innerHeight);
    seedBackground();
  };
};

sketchInstance = new p5(sketch);

for (const [id, outputId, setter] of [
  ['geometry', 'geometry-value', (v) => geometryControl = Number(v)],
  ['drift', 'drift-value', (v) => driftControl = Number(v) / 100],
  ['resonance', 'resonance-value', (v) => resonanceControl = Number(v) / 100],
  ['depth', 'depth-value', (v) => depthControl = Number(v)]
]) {
  const input = $(id);
  input.addEventListener('input', () => {
    $(outputId).value = input.value;
    setter(input.value);
  });
}
$('mode').addEventListener('change', (event) => { activeMode = event.target.value; });
$('show-stars').addEventListener('change', (event) => { showGaia = event.target.checked; });
$('sound-button').addEventListener('click', toggleMicrophone);
$('reset-button').addEventListener('click', () => {
  timeReset();
});
$('save-button').addEventListener('click', () => {
  sketchInstance.saveCanvas('cosmic-bloom-living-geometry', 'png');
});

function timeReset() {
  sketchInstance.remove();
  sketchInstance = new p5(sketch);
}
loadGaia();
