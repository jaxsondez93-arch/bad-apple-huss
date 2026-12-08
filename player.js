const film = document.querySelector('#film');
const projector = document.querySelector('#projector');
const canvas = document.querySelector('#picture');
const draw = canvas.getContext('2d', { alpha: false });
const start = document.querySelector('#start');
const transport = document.querySelector('#transport');
const seek = document.querySelector('#seek');
const position = document.querySelector('#position');
const duration = document.querySelector('#duration');
const mute = document.querySelector('#mute');
const fullscreen = document.querySelector('#fullscreen');
const status = document.querySelector('#status');

const columns = 120;
const rows = 50;
const width = canvas.width / columns;
const height = canvas.height / rows;
const letters = 'HUSS';
const shades = ['#574d44', '#918374', '#c4b8a7', '#f6f3ec'];
const background = '#0b0a09';
const sample = document.createElement('canvas');
sample.width = columns;
sample.height = rows;
const sampler = sample.getContext('2d', { willReadFrequently: true, alpha: false });
const atlas = document.createElement('canvas');
atlas.width = width * letters.length;
atlas.height = height * shades.length;
const font = atlas.getContext('2d');
font.font = 'bold 16px monospace';
font.textAlign = 'center';
font.textBaseline = 'middle';
for (let tone = 0; tone < shades.length; ++tone) {
  font.fillStyle = shades[tone];
  for (let i = 0; i < letters.length; ++i) {
    font.fillText(letters[i], (i + 0.5) * width, (tone + 0.5) * height);
  }
}

function drawGlyphs() {
  const { data } = sampler.getImageData(0, 0, columns, rows);
  draw.fillStyle = background;
  draw.fillRect(0, 0, canvas.width, canvas.height);
  for (let y = 0; y < rows; ++y) {
    const destY = y * height;
    for (let x = 0; x < columns; ++x) {
      const p = 4 * (y * columns + x);
      const light = (54 * data[p] + 183 * data[p + 1] + 19 * data[p + 2]) >> 8;
      const tone = (light >> 5) - 4;
      if (tone < 0) continue;
      draw.drawImage(atlas, ((x + (y & 1) * 2) & 3) * width, tone * height,
        width, height, x * width, destY, width, height);
    }
  }
}

function paintFrame() {
  if (film.readyState < 2) return;
  sampler.drawImage(film, 0, 0, columns, rows);
  drawGlyphs();
}

function showPoster() {
  sampler.fillStyle = '#fff';
  sampler.fillRect(0, 0, columns, rows);
  sampler.fillStyle = '#000';
  sampler.beginPath();
  sampler.ellipse(60, 25, 19, 17, 0, 0, Math.PI * 2);
  sampler.fill();
  drawGlyphs();
}

function formatTime(seconds) {
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

let started = false;
let scheduled = false;
let lastTime = -1;
const nextFrame = 'requestVideoFrameCallback' in film
  ? callback => film.requestVideoFrameCallback(callback)
  : callback => requestAnimationFrame(callback);

function queueFrame() {
  if (scheduled || film.paused || film.ended) return;
  scheduled = true;
  nextFrame(() => {
    scheduled = false;
    if (lastTime !== film.currentTime) {
      paintFrame();
      lastTime = film.currentTime;
    }
    queueFrame();
  });
}

function report(message) {
  status.textContent = message;
  status.hidden = !message;
}

async function togglePlayback() {
  if (!film.paused && !film.ended) {
    film.pause();
    return;
  }
  report('');
  try {
    await film.play();
  } catch (error) {
    if (error.name !== 'AbortError') report('Playback could not start. Reload the page to try again.');
  }
}

start.addEventListener('click', togglePlayback);
document.querySelector('#toggle').addEventListener('click', togglePlayback);
function loadDuration() {
  if (!Number.isFinite(film.duration)) return;
  seek.max = film.duration;
  seek.disabled = false;
  duration.textContent = formatTime(film.duration);
}
film.addEventListener('loadedmetadata', loadDuration);
loadDuration();
film.addEventListener('playing', () => {
  started = true;
  start.hidden = true;
  transport.textContent = 'Pause';
  paintFrame();
  queueFrame();
});
film.addEventListener('pause', () => { transport.textContent = 'Play'; });
film.addEventListener('ended', () => {
  start.hidden = false;
  transport.textContent = 'Replay';
  showPoster();
});
film.addEventListener('seeked', () => {
  if (!started) start.hidden = true;
  paintFrame();
});
film.addEventListener('timeupdate', () => {
  seek.value = film.currentTime;
  position.textContent = formatTime(film.currentTime);
});
film.addEventListener('error', () => report('The video file could not be loaded.'));
if (film.error) report('The video file could not be loaded.');
seek.addEventListener('input', () => { film.currentTime = Number(seek.value); });
mute.addEventListener('click', () => { film.muted = !film.muted; });
film.addEventListener('volumechange', () => {
  mute.textContent = film.muted ? 'Unmute' : 'Mute';
  mute.setAttribute('aria-pressed', String(film.muted));
});
fullscreen.hidden = !document.fullscreenEnabled;
fullscreen.addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await projector.requestFullscreen();
  } catch {
    report('Fullscreen is not available in this browser.');
  }
});
showPoster();
