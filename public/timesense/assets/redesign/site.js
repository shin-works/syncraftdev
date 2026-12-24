/* Progressive enhancement: copy, navigation, FAQ and native audio work without JS. */
const messages = {
  it: ["Ascolta", "Ferma", "Riproduzione non riuscita. Riprova."],
  tr: ["Dinle", "Durdur", "Oynatılamadı. Tekrar deneyin."],
  ar: ["استمع", "إيقاف", "تعذر التشغيل. حاول مجددًا."],
  id: ["Putar", "Berhenti", "Gagal memutar. Coba lagi."],
  pl: ["Posłuchaj", "Zatrzymaj", "Nie udało się odtworzyć. Spróbuj ponownie."],
  ja: ['声をきく', '停止する', '再生できませんでした。もう一度お試しください。'],
  en: ['Listen', 'Stop', 'Could not play. Please try again.'],
  es: ['Escuchar', 'Detener', 'No se pudo reproducir. Inténtalo de nuevo.'],
  de: ['Anhören', 'Stoppen', 'Wiedergabe fehlgeschlagen. Bitte erneut versuchen.'],
  fr: ['Écouter', 'Arrêter', 'Lecture impossible. Veuillez réessayer.'],
  'pt-BR': ['Ouvir', 'Parar', 'Não foi possível reproduzir. Tente novamente.'],
  ko: ['목소리 듣기', '정지', '재생할 수 없습니다. 다시 시도해 주세요.'],
  'zh-Hant': ['聽聽聲音', '停止', '無法播放，請再試一次。'],
  'zh-Hans': ['听听声音', '停止', '无法播放，请重试。'],
};
const [listen, stop, errorMessage] = messages[document.documentElement.lang] || messages.en;
const players = [];
let requestVersion = 0;
let requestedAudio = null;
for (const card of document.querySelectorAll('.voice-item')) {
  const audio = card.querySelector('audio');
  if (!audio) continue;
  const character = [
    card.querySelector('.character-name')?.firstChild?.textContent.trim(),
    card.querySelector('.voice-scene-label')?.textContent.trim(),
  ].filter(Boolean).join(' · ') || card.dataset.character;
  const control = document.createElement('button');
  control.type = 'button';
  control.className = 'voice-control offset-button';
  const icon = document.createElement('span');
  icon.className = 'voice-control-icon';
  icon.setAttribute('aria-hidden', 'true');
  const label = document.createElement('span');
  control.append(icon, label);
  const progress = document.createElement('progress');
  progress.className = 'voice-progress';
  progress.max = 1;
  progress.value = 0;
  progress.hidden = true;
  progress.setAttribute('aria-label', character);
  const status = document.createElement('span');
  status.className = 'audio-status';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  const update = () => {
    const playing = !audio.paused && !audio.ended;
    card.classList.toggle('is-playing', playing);
    label.textContent = playing ? stop : listen;
    control.setAttribute('aria-label', `${character}: ${playing ? stop : listen}`);
    control.setAttribute('aria-pressed', String(playing));
    progress.hidden = !playing;
  };
  const reset = () => { audio.pause(); audio.currentTime = 0; update(); };
  players.push({audio, reset});
  control.addEventListener('click', async () => {
    const version = ++requestVersion;
    status.textContent = '';
    if (!audio.paused) { requestedAudio = null; reset(); return; }
    requestedAudio = audio;
    for (const player of players) if (player.audio !== audio) player.reset();
    try {
      await audio.play();
      if (version !== requestVersion) { reset(); return; }
      update();
    } catch (error) {
      if (version === requestVersion && error.name !== 'AbortError') status.textContent = errorMessage;
      update();
    }
  });
  audio.addEventListener('play', () => {
    if (requestedAudio !== audio) { reset(); return; }
    for (const player of players) if (player.audio !== audio) player.reset();
    update();
  });
  for (const event of ['pause', 'ended']) audio.addEventListener(event, update);
  audio.addEventListener('timeupdate', () => { progress.value = audio.duration ? audio.currentTime / audio.duration : 0; });
  audio.addEventListener('error', () => { status.textContent = errorMessage; update(); });
  audio.after(control, progress, status);
  audio.hidden = true;
  update();
}
// Leave native controls in place on browsers without dialog support.
const features = document.querySelector('#features');
if (features && typeof HTMLDialogElement !== 'undefined' && HTMLDialogElement.prototype.showModal) {
  const dialog = document.createElement('dialog');
  dialog.className = 'preview';
  const close = document.createElement('button');
  close.type = 'button';
  close.setAttribute('aria-label', features.dataset.close);
  close.textContent = '×';
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.append(close);
  document.body.append(dialog);

  const clearPreview = () => {
    const media = dialog.querySelector('video, img');
    if (media instanceof HTMLVideoElement) media.pause();
    media?.remove();
    dialog.querySelector('p')?.remove();
  };
  dialog.addEventListener('close', () => { if (!dialog.open) clearPreview(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) dialog.querySelector('video')?.pause();
  });

  for (const screen of document.querySelectorAll('.screen, .theme-item')) {
    const original = screen.querySelector('video, img');
    const isMovie = original instanceof HTMLVideoElement;
    const description = isMovie ? original.getAttribute('aria-label') : original.alt;
    const trigger = document.createElement('button');
    trigger.className = 'zoom';
    trigger.type = 'button';
    trigger.setAttribute('aria-haspopup', 'dialog');
    const thumb = isMovie ? document.createElement('img') : original;
    if (isMovie) {
      thumb.alt = description;
      thumb.loading = 'lazy';
      thumb.width = original.width;
      thumb.height = original.height;
      thumb.src = original.poster;
    }
    original.replaceWith(trigger);
    trigger.append(thumb);

    // Keep the localized screenshot available separately from the recording.
    trigger.addEventListener('click', () => {
      clearPreview();
      const image = thumb.cloneNode();
      image.loading = 'eager';
      dialog.setAttribute('aria-label', description);
      dialog.append(image);
      dialog.showModal();
    });
    if (!isMovie) continue;

    const action = screen.closest('article').querySelector('.demo-control');
    action.hidden = false;
    action.setAttribute('aria-haspopup', 'dialog');
    action.addEventListener('click', async () => {
      clearPreview();
      const media = original.cloneNode(true);
      media.removeAttribute('poster');
      const caption = document.createElement('p');
      caption.textContent = original.dataset.caption || description;
      media.addEventListener('error', () => { caption.textContent = action.dataset.error; });
      ++requestVersion;
      requestedAudio = null;
      for (const player of players) player.reset();
      dialog.setAttribute('aria-label', description);
      dialog.append(media, caption);
      dialog.showModal();
      try {
        await media.play();
      } catch (error) {
        if (error.name !== 'AbortError') caption.textContent = action.dataset.error;
      }
    });
  }
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { requestVersion++; requestedAudio = null; for (const player of players) player.reset(); }
});
for (const select of document.querySelectorAll('.language-toggle select')) {
  select.addEventListener('change', () => { if (select.value) location.assign(select.value); });
}

const header = document.querySelector('.site-header');
const nav = header.querySelector('nav');
const menu = document.createElement('button');
menu.type = 'button';
menu.className = 'menu';
menu.setAttribute('aria-label', nav.getAttribute('aria-label'));
nav.id = 'section-links';
menu.setAttribute('aria-controls', nav.id);
const closeMenu = () => menu.setAttribute('aria-expanded', 'false');
closeMenu();
header.append(menu);
menu.addEventListener('click', () => {
  if (menu.getAttribute('aria-expanded') === 'true') return closeMenu();
  menu.setAttribute('aria-expanded', 'true');
  nav.querySelector('a').focus({preventScroll: true});
});
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) closeMenu();
});
document.addEventListener('focusin', event => {
  if (!header.contains(event.target)) closeMenu();
});
header.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    menu.focus();
  }
});

// A quiet, user-controlled illustration: no autoplay, audio, or running clock.
const timerDemo = document.querySelector('.hero-timer-control');
if (timerDemo) {
  const remaining = {
    it: minutes => `Ancora ${minutes} minuti!`,
    tr: minutes => `${minutes} dakika kaldı!`,
    ar: minutes => `بقي ${minutes} دقيقة`,
    id: minutes => `${minutes} menit lagi!`,
    pl: minutes => `Zostało ${minutes} min!`,
    ja: minutes => `あと${minutes}分だよ`,
    en: minutes => `${minutes} minutes left!`,
    es: minutes => `¡Quedan ${minutes} minutos!`,
    de: minutes => `Noch ${minutes} Minuten!`,
    fr: minutes => `Encore ${minutes} minutes !`,
    'pt-BR': minutes => `Faltam ${minutes} minutos!`,
    ko: minutes => `${minutes}분 남았어요!`,
    'zh-Hant': minutes => `還有 ${minutes} 分鐘！`,
    'zh-Hans': minutes => `还有 ${minutes} 分钟！`,
  };
  const stages = [30, 15, 5];
  const bubble = document.querySelector('.hero-speech');
  const initialMessage = bubble.textContent;
  const describe = remaining[document.documentElement.lang] || remaining.en;
  let stage = 0;
  timerDemo.disabled = false;
  timerDemo.addEventListener('click', () => {
    stage = (stage + 1) % stages.length;
    const minutes = stages[stage];
    timerDemo.querySelector('.timer-sector').setAttribute('stroke-dasharray', `${minutes} 60`);
    timerDemo.querySelector('.timer-readout').textContent = `${String(minutes).padStart(2, '0')}:00`;
    bubble.textContent = stage === 0 ? initialMessage : describe(minutes);
  });
}

// Keep touch and trackpad scrolling native. The two copies provide room to scroll either way.
const reviewWindow = document.querySelector('.review-window');
if (reviewWindow) {
  const list = reviewWindow.querySelector('#review-list');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  function duplicate() {
    const copy = list.cloneNode(true);
    copy.removeAttribute('id');
    copy.setAttribute('aria-hidden', 'true');
    return copy;
  }
  list.before(duplicate());
  list.after(duplicate());
  reviewWindow.classList.add('flowing');
  reviewWindow.tabIndex = 0;
  reviewWindow.setAttribute('role', 'region');
  reviewWindow.setAttribute('aria-labelledby', 'reviews-title');

  let span = list.getBoundingClientRect().width;
  let position = span;
  let lastScroll = 0;
  let resumeAt = 0;
  let drag = null;
  let visible = true;
  let frame;
  let previous = 0;

  function move(next) {
    if (!span) return;
    // Keep the same card under the pointer when crossing a seam.
    position = next;
    if (position < span / 2) position += span;
    if (position > span * 1.5) position -= span;
    if (position !== reviewWindow.scrollLeft) reviewWindow.scrollLeft = position;
    lastScroll = reviewWindow.scrollLeft;
  }
  move(position);
  new ResizeObserver(() => {
    const width = list.getBoundingClientRect().width;
    const progress = span ? position / span : 1;
    span = width;
    move(progress * span);
  }).observe(list);

  function animate(now) {
    if (previous && now >= resumeAt && !drag && !reviewWindow.matches(':focus-visible, :active, .hovered')) {
      move(position + span * Math.min(now - previous, 50) / 155000);
    }
    previous = now;
    frame = requestAnimationFrame(animate);
  }
  function updateMotion() {
    cancelAnimationFrame(frame);
    previous = 0;
    if (visible && !motion.matches) frame = requestAnimationFrame(animate);
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      reviewWindow.classList.toggle('offscreen', !visible);
      updateMotion();
    }).observe(reviewWindow);
  }
  motion.addEventListener('change', updateMotion);
  updateMotion();

  function pause() { resumeAt = performance.now() + 6000; }
  reviewWindow.addEventListener('scroll', () => {
    const left = reviewWindow.scrollLeft;
    if (left === lastScroll) return;
    pause();
    move(left);
  });
  reviewWindow.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') reviewWindow.classList.add('hovered');
  });
  reviewWindow.addEventListener('pointerleave', () => reviewWindow.classList.remove('hovered'));
  reviewWindow.addEventListener('pointerdown', event => {
    pause();
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX };
    reviewWindow.setPointerCapture(event.pointerId);
    reviewWindow.classList.add('dragging');
  });
  reviewWindow.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    move(position + drag.x - event.clientX);
    drag.x = event.clientX;
  });
  reviewWindow.addEventListener('lostpointercapture', event => {
    if (drag?.id !== event.pointerId) return;
    drag = null;
    reviewWindow.classList.remove('dragging');
    pause();
  });
  reviewWindow.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const step = span / list.childElementCount;
    move(position + (event.key === 'ArrowRight' ? step : -step));
    pause();
  });
}
