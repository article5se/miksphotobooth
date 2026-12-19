const video = document.getElementById('video');
const canvas = document.getElementById('captureCanvas');
const ctx = canvas.getContext('2d');
const placeholder = document.getElementById('cameraPlaceholder');
const countdownEl = document.getElementById('countdown');
const statusEl = document.getElementById('status');
const startCameraBtn = document.getElementById('startCamera');
const startSessionBtn = document.getElementById('startSession');
const retakeBtn = document.getElementById('retake');
const downloadBtn = document.getElementById('download');
const filterSelect = document.getElementById('filter');
const mirrorToggle = document.getElementById('mirror');
const stripEl = document.getElementById('strip');
const shotCount = document.getElementById('shotCount');

let stream = null;
let photos = [];
let busy = false;

const filters = {
  normal: 'none',
  warm: 'sepia(.22) saturate(1.2) contrast(1.03)',
  mono: 'grayscale(1) contrast(1.08)',
  vintage: 'sepia(.48) contrast(.92) saturate(.8)',
  soft: 'brightness(1.08) saturate(.78)'
};

function updatePreview() {
  video.style.filter = filters[filterSelect.value];
  video.classList.toggle('mirrored', mirrorToggle.checked);
}
filterSelect.addEventListener('change', updatePreview);
mirrorToggle.addEventListener('change', updatePreview);

async function enableCamera() {
  if (!navigator.mediaDevices?.getUserMedia) {
    statusEl.textContent = 'Camera access is unavailable here. Open this site over HTTPS or localhost in a modern browser.';
    return;
  }
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 960 } },
      audio: false
    });
    video.srcObject = stream;
    await video.play();
    video.style.display = 'block';
    placeholder.style.display = 'none';
    startSessionBtn.disabled = false;
    startCameraBtn.textContent = 'Camera ready ✓';
    statusEl.textContent = 'Camera ready! Choose your look, then start your session.';
    updatePreview();
  } catch (err) {
    statusEl.textContent = err.name === 'NotAllowedError'
      ? 'Camera permission was blocked. Allow camera access in your browser settings and try again.'
      : 'Could not start the camera. Check that no other app is using it, then try again.';
  }
}

function wait(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }

async function countdown() {
  for (let n = 3; n >= 1; n--) {
    countdownEl.textContent = n;
    await wait(850);
  }
  countdownEl.textContent = '✳';
  await wait(250);
  countdownEl.textContent = '';
}

function renderStrip() {
  shotCount.textContent = `${photos.length} / 3`;
  if (!photos.length) {
    stripEl.innerHTML = '<div class="strip-empty"><span>✳</span><b>Your moments<br>will appear here</b><small>3 snapshots · 1 strip</small></div>';
  } else {
    stripEl.innerHTML = '';
    photos.forEach(src => {
      const img = document.createElement('img');
      img.src = src;
      img.alt = 'Photo booth snapshot';
      stripEl.appendChild(img);
    });
    if (photos.length === 3) {
      const caption = document.createElement('div');
      caption.className = 'strip-caption';
      caption.textContent = 'LITTLE MOMENTS ✳';
      stripEl.appendChild(caption);
    }
  }
  retakeBtn.disabled = photos.length === 0 || busy;
  downloadBtn.disabled = photos.length !== 3 || busy;
}

function capturePhoto() {
  const width = video.videoWidth || 960;
  const height = video.videoHeight || 720;
  canvas.width = width;
  canvas.height = height;
  ctx.save();
  if (mirrorToggle.checked) {
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
  }
  ctx.filter = filters[filterSelect.value];
  ctx.drawImage(video, 0, 0, width, height);
  ctx.restore();
  return canvas.toDataURL('image/jpeg', .92);
}

async function startSession() {
  if (!stream || busy) return;
  busy = true;
  photos = [];
  renderStrip();
  startSessionBtn.disabled = true;
  retakeBtn.disabled = true;
  statusEl.textContent = 'Get ready! Your camera will take three photos.';
  try {
    for (let i = 0; i < 3; i++) {
      statusEl.textContent = `Photo ${i + 1} of 3 — get your pose ready!`;
      await countdown();
      photos.push(capturePhoto());
      renderStrip();
      if (i < 2) await wait(650);
    }
    statusEl.textContent = 'Your photo strip is ready. Download it or retake your session!';
  } catch (e) {
    statusEl.textContent = 'Something went wrong while capturing. Please try again.';
  } finally {
    busy = false;
    startSessionBtn.disabled = false;
    renderStrip();
  }
}

function retake() {
  if (busy) return;
  photos = [];
  renderStrip();
  statusEl.textContent = 'Ready when you are. Start a new photo session!';
}

function downloadStrip() {
  if (photos.length !== 3) return;
  const out = document.createElement('canvas');
  const width = 900, imageHeight = 675, pad = 54, gap = 24, footer = 105;
  out.width = width;
  out.height = pad * 2 + imageHeight * 3 + gap * 2 + footer;
  const c = out.getContext('2d');
  c.fillStyle = '#fffdf9';
  c.fillRect(0, 0, out.width, out.height);
  let loaded = 0;
  const imgs = photos.map(src => {
    const img = new Image();
    img.onload = () => {
      loaded++;
      if (loaded === 3) {
        imgs.forEach((im, i) => c.drawImage(im, pad, pad + i * (imageHeight + gap), width - pad * 2, imageHeight));
        c.fillStyle = '#887c70';
        c.textAlign = 'center';
        c.font = '22px monospace';
        c.fillText('L I T T L E   M O M E N T S  ✳', width / 2, out.height - 48);
        const link = document.createElement('a');
        link.download = 'my-little-moments-photo-strip.jpg';
        link.href = out.toDataURL('image/jpeg', .95);
        link.click();
      }
    };
    img.src = src;
    return img;
  });
}

startCameraBtn.addEventListener('click', enableCamera);
startSessionBtn.addEventListener('click', startSession);
retakeBtn.addEventListener('click', retake);
downloadBtn.addEventListener('click', downloadStrip);
renderStrip();

window.addEventListener('beforeunload', () => {
  stream?.getTracks().forEach(track => track.stop());
});
