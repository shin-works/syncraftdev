const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const menu = $('.menu');
const nav = $('#nav');

function openMenu(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', open);
}
menu.onclick = () => openMenu(!nav.classList.contains('open'));
document.addEventListener('click', e => {
  if (!menu.contains(e.target)) openMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('open')) {
    openMenu(false);
    menu.focus();
  }
});
$('.lang select').onchange = e => {
  location.href = e.target.value + location.search;
};

const stage = $('.stage');
const swing = $('.pendulum');
const faces = ['buchi','hachi','grey','tora','kuro'];

// Keep the portrait, pendulum and share URL in sync. The URL contains only a palette or RGB value.
const portrait = $('.print');
const choices = all('.picker button');
const swatches = all('.colors button');
const color = $('.colors input');
const patterns = all('.patterns button');
const presets = [
  ['#334360','#f7f2e9'], ['#df8a48','#f7f2e9'],
  ['#627384','#627384'], ['#222926','#222926']
];
const query = new URLSearchParams(location.search).get('cat');
const custom = /^([a-f0-9]{6})-([012])$/i.exec(query);
let preset = /^[0-3]$/.test(query) ? Number(query) : -1;
let mark = custom ? '#' + custom[1] : presets[Math.max(0, preset)][0];
let pattern = custom ? Number(custom[2]) : 0;

function select(items, active) {
  items.forEach((item,i) => item.setAttribute('aria-pressed', i === active));
}
function coatFor(id) {
  const [mark,fur] = presets[id];
  return {id,mark,fur,pattern:0};
}
function currentCoat() {
  if (preset >= 0) return coatFor(preset);
  const id = pattern === 0 ? presets.findIndex(([m,f]) => mark === m && f === '#f7f2e9') : -1;
  return {id,mark,pattern,fur:'#f7f2e9'};
}
function applyCoat(el, {mark,fur,pattern}) {
  const [r,g,b] = mark.slice(1).match(/../g).map(hex => parseInt(hex, 16));
  const dark = pattern === 2 && .299*r + .587*g + .114*b < 110;
  el.style.setProperty('--features', dark ? 'white' : 'black');
  el.style.setProperty('--fur', fur);
  el.style.setProperty('--mark', mark);
  [1,4,2].forEach((id,i) => el.style.setProperty('--pattern' + id, i === pattern ? 'inline' : 'none'));
}
function paint() {
  const coat = currentCoat();
  for (const el of [portrait,swing]) applyCoat(el, coat);
  select(choices, coat.id);
  select(swatches, swatches.findIndex(b => b.style.getPropertyValue('--color') === mark));
  select(patterns, pattern);
  portrait.querySelector('text').textContent = mark.toUpperCase();
  color.value = mark;
  $('.share-url').hidden = true;
}
choices.forEach((button,i) => button.onclick = () => {
  preset = i;
  mark = presets[i][0];
  pattern = 0;
  paint();
});
function changeCoat(value, style) {
  preset = -1;
  mark = value;
  pattern = style;
  paint();
}
swatches.forEach(button => button.onclick = () => {
  changeCoat(button.style.getPropertyValue('--color'), pattern);
});
color.oninput = () => changeCoat(color.value, pattern);
patterns.forEach((button,i) => button.onclick = () => {
  changeCoat(mark, i);
});

// A half-swing takes two seconds in the app. Keep that rhythm after a drag:
// infer the release phase from position and velocity, then ease the amplitude back.
function setupSwing() {
  const rider = $('.rider');
  const omega = Math.PI / 2;
  const clamp = (n, max) => Math.max(-max, Math.min(max, n));
  let phase = -1.05, amplitude, normal, limit, angle, speed, pivot;
  let last = 0, frame, visible = false, drag;
  function draw() {
    rider.setAttribute('transform', 'rotate(' + angle + ' 0 ' + pivot + ')');
    rider.style.setProperty('--tail', clamp(-angle*.94 - speed*.63, 42) + 'deg');
    rider.style.setProperty('--blink', !reduced.matches && phase > 3 && phase < 3.18 ? .15 : 1);
  }
  function measure() {
    const size = stage.getBoundingClientRect();
    const mobile = innerWidth <= 740;
    const center = size.left + size.width/2;
    const clearance = Math.min(innerWidth-center, mobile ? center : center - $('h1').getBoundingClientRect().right);
    const above = size.top - $('.hero').getBoundingClientRect().top;
    pivot = -above * 1000 / size.height;
    const reach = (clearance - size.height*.1) / (size.height + above);
    limit = Math.min(31, Math.asin(Math.max(.12, Math.min(.8,reach))) * 180 / Math.PI);
    normal = Math.min(20,limit*.85);
    amplitude = normal;
    angle = amplitude * Math.sin(phase);
    speed = amplitude * omega * Math.cos(phase);
    draw();
  }
  function tick(now) {
    const dt = last ? Math.min(.05, (now-last)/1000) : 0;
    last = now;
    phase = (phase + dt*omega) % (Math.PI*2);
    amplitude = normal + (amplitude-normal)*Math.exp(-dt*.85);
    angle = amplitude*Math.sin(phase);
    speed = amplitude*omega*Math.cos(phase);
    draw();
    frame = requestAnimationFrame(tick);
  }
  function schedule() {
    cancelAnimationFrame(frame);
    last = 0;
    if (!visible || document.hidden || drag) return;
    if (!reduced.matches) frame = requestAnimationFrame(tick);
    else {
      angle = -normal*.65;
      speed = 0;
      draw();
    }
  }
  function release(velocity) {
    const tangent = clamp(velocity/omega, Math.sqrt(Math.max(0,limit**2-angle**2)));
    amplitude = Math.hypot(angle,tangent);
    phase = Math.atan2(angle,tangent);
    drag = null;
    stage.classList.remove('dragging');
    schedule();
  }
  function nudge() {
    if (reduced.matches) {
      angle = angle > 0 ? -normal*.65 : normal*.65;
      draw();
    } else release((speed < 0 ? -1 : 1) * omega * limit);
  }
  swing.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0 || drag) return;
    const box = stage.getBoundingClientRect();
    drag = {id:e.pointerId, x:e.clientX, radius:Math.max(80, e.clientY-box.top-pivot*box.height/1000), angle, time:e.timeStamp};
    swing.setPointerCapture(e.pointerId);
    stage.classList.add('dragging');
    schedule();
  };
  swing.onpointermove = e => {
    if (drag?.id !== e.pointerId) return;
    const dx = e.clientX-drag.x;
    if (!drag.moved && Math.abs(dx) < 3) return;
    drag.moved = true;
    const next = clamp(drag.angle - Math.atan(dx/drag.radius)*180/Math.PI,limit);
    speed = clamp((next-angle)*1000/Math.max(12,e.timeStamp-drag.time),55);
    drag.time = e.timeStamp;
    angle = next;
    draw();
  };
  swing.onpointerup = e => {
    if (drag?.id !== e.pointerId) return;
    if (drag.moved) release(e.timeStamp-drag.time > 100 ? 0 : speed);
    else {
      drag = null;
      stage.classList.remove('dragging');
      nudge();
    }
  };
  swing.onlostpointercapture = e => { if (drag?.id === e.pointerId) release(0); };
  swing.onclick = e => { if (e.detail === 0 && !drag) nudge(); };
  measure();
  const layout = new ResizeObserver(measure);
  layout.observe(stage);
  layout.observe($('.hero'));
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  }).observe(stage);
  document.addEventListener('visibilitychange', schedule);
  reduced.addEventListener('change', schedule);
}
setupSwing();
paint();

const share = $('.share');
const shareText = $('.share span');
const original = shareText.textContent;
let reset;
share.onclick = async () => {
  const url = new URL(location.pathname, location.origin);
  url.searchParams.set('cat', preset >= 0 ? preset : mark.slice(1) + '-' + pattern);
  try {
    await navigator.clipboard.writeText(url.href);
    shareText.textContent = share.dataset.copied;
    clearTimeout(reset);
    reset = setTimeout(() => shareText.textContent = original, 2100);
  } catch {
    const field = $('.share-url');
    field.hidden = false;
    field.value = url.href;
    field.select();
  }
};

// Export only the selected coat and pattern. No account, upload or remote renderer.
$('.save').onclick = async () => {
  const link = document.createElement('a');
  const svg = new XMLSerializer().serializeToString(portrait);
  const source = URL.createObjectURL(new Blob([svg], {type:'image/svg+xml'}));
  let imageUrl;
  try {
    const img = new Image();
    img.src = source;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1350;
    canvas.getContext('2d').drawImage(img, 0, 0);
    const png = await new Promise(resolve => canvas.toBlob(resolve));
    if (png) imageUrl = URL.createObjectURL(png);
  } catch {
    // Browsers without canvas export can still save the vector original.
  }
  link.href = imageUrl || source;
  link.download = 'SwingCat-' + mark.slice(1) + (imageUrl ? '.png' : '.svg');
  link.click();
  setTimeout(() => {
    URL.revokeObjectURL(source);
    if (imageUrl) URL.revokeObjectURL(imageUrl);
  }, 30000);
};

const house = $('.house');
const rooms = new IntersectionObserver(([entry]) => {
  if (entry.isIntersecting && !reduced.matches) house.play().catch(() => {});
  else house.pause();
});
rooms.observe(house);
reduced.addEventListener('change', () => {
  rooms.unobserve(house);
  rooms.observe(house);
});

// The preview starts mid-session. Playing the demo restarts the original sit,
// jump and catch sequence before continuing with the matching four-second loop.
const trial = $('.trial');
const timer = $('.screen strong');
const focus = $('.trial-scene .focus');
const jump = $('.trial-scene .jump');
const demoSeconds = 15;
const previewSeconds = 25 * 60;
let clip = focus;
let previewStart;
let end;
let ticker;
let inView = false;

function updatePlayback() {
  const active = inView && !document.hidden;
  if (active && !reduced.matches) {
    clip.play().catch(() => {}); // Keep the matching poster if autoplay is blocked.
  } else clip.pause();
  clearInterval(ticker);
  if (active && (end || (clip === focus && !reduced.matches))) {
    previewStart ??= Date.now();
    updateTimer();
    if (end || clip === focus) ticker = setInterval(updateTimer, 200);
  }
}
function showClip(next) {
  clip.pause();
  clip.hidden = true;
  clip = next;
  clip.hidden = false;
  clip.currentTime = 0;
  updatePlayback();
}
function updateTimer() {
  const seconds = end ? Math.max(0, Math.ceil((end - Date.now())/1000))
    : previewSeconds - Math.floor((Date.now()-previewStart)/1000) % previewSeconds;
  const time = [Math.floor(seconds/60), seconds%60].map(n=>String(n).padStart(2,'0')).join(':');
  if (timer.textContent !== time) timer.textContent = time;
  if (!seconds) finishTrial(true);
}
function finishTrial(success) {
  end = null;
  trial.classList.remove('running');
  trial.textContent = trial.dataset.again;
  showClip($(success ? '.success' : '.fall'));
}
trial.onclick = () => {
  if (end) return finishTrial(false);
  end = Date.now() + demoSeconds*1000;
  trial.classList.add('running');
  trial.textContent = trial.dataset.stop;
  showClip(reduced.matches ? focus : jump);
};
jump.onended = jump.onerror = () => {
  if (clip === jump) showClip(focus);
};
new IntersectionObserver(([entry]) => {
  inView = entry.isIntersecting;
  updatePlayback();
}).observe($('.trial-scene'));
document.addEventListener('visibilitychange',updatePlayback);
reduced.addEventListener('change',updatePlayback);

// No request for audio before a user gesture.
const audio = $('audio');
const tracks = all('.tracks button');
const deck = $('.disc-toggle');
const seek = $('.transport input');
const elapsed = $('.elapsed');
function seekUpdate() {
  const value = Math.min(30, audio.currentTime);
  seek.value = value;
  elapsed.textContent = '0:' + String(Math.floor(value)).padStart(2, '0');
}
audio.ontimeupdate = seekUpdate;
seek.oninput = () => {
  if (!audio.src) audio.src = tracks[index].dataset.src;
  audio.currentTime = Number(seek.value);
  seekUpdate();
};
deck.onclick = () => play(index);
const error = $('.error');
let index = 0;
function updateAudio() {
  const active = !audio.paused && !audio.ended && !audio.error;
  document.body.classList.toggle('playing', active);
  deck.setAttribute('aria-label', active ? deck.dataset.pause : deck.dataset.play);
  select(tracks, active ? index : -1);
}
async function play(i) {
  if (i === index && !audio.paused) {
    audio.pause();
    return;
  }
  error.hidden = true;
  if (!audio.src || audio.error || i !== index) {
    index = i;
    $('.vinyl img').src = '/swingcat/assets/lp/' + faces[i] + '.svg';
    audio.src = tracks[i].dataset.src;
  }
  try {
    await audio.play();
  } catch (err) {
    if (err.name !== 'AbortError') error.hidden = false;
  }
  updateAudio();
}
audio.onplay = audio.onpause = audio.onended = audio.onerror = updateAudio;
tracks.forEach((button,i) => button.onclick = () => play(i));
