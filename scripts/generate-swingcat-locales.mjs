// Run with node scripts/generate-swingcat-locales.mjs after editing the landing page or copy.
import { readFile, writeFile } from 'node:fs/promises';

const out = new URL('../public/swingcat/', import.meta.url);
const locales = JSON.parse(await readFile(new URL('./swingcat/locales.json', import.meta.url), 'utf8'));
const word = (await readFile(new URL('assets/lp/word.svg', out), 'utf8')).trim();
// Keep the original letter shapes intact. Mobile uses the single line version.
const letters = word.match(/<g>.*?<\/g>/g);
const masthead = word.slice(0, word.indexOf('<g>')).replace('742 164', '448 274')
  + letters.slice(0, 5).join('')
  + '<g transform="translate(-451 146)">' + letters.slice(5).join('') + '</g></svg>';
const scene = await readFile(new URL('./swingcat/stage.svg', import.meta.url), 'utf8');
const tracks = ['Mellow Meow', 'Soft Pawprints', 'Sneaky Whiskers', 'Whisker Daydreams', 'Warm Analog Arpeggios'];
const cats = ['buchi', 'chabuchi', 'grey', 'kuro'];
const url = code => '/swingcat/' + (code === 'ja' ? '' : code + '/');
const images = '/swingcat/assets/lp/';
const paths = {
  globe: '<circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.5" ry="10"/><path d="M2 12h20"/>',
  down: '<path d="M5 9l7 7 7-7"/>',
  arrow: '<path d="M12 2v19m-7-7 7 7 7-7"/>',
  play: '<path fill="currentColor" d="M7 4v16l13-8z"/>',
  pause: '<path stroke-width="4" d="M8 5v14M16 5v14"/>',
};
const icon = name => `<svg aria-hidden="true" class="icon ${name}" viewBox="0 0 24 24">${paths[name]}</svg>`;
const player = icon('play') + icon('pause');
const logo = '<a class="logo" href="#top"><img src="/swingcat/assets/swingcat_logo_texticonl.png" alt="SwingCat"></a>';

function template(code, t) {
  const badge = code === 'ja' ? 'ja' : 'en';
  const stores = `<div class="stores">
    <a href="https://apps.apple.com/app/id6800948890"><img src="${images}apple-${badge}.svg" alt="App Store"></a>
    <a href="https://play.google.com/store/apps/details?id=dev.syncraft.swingcat"><img src="${images}play-${badge}.png" alt="Google Play"></a>
  </div>`;
  const trial = `<div class="trial-scene">
          ${['focus','jump','fall','success'].map(name => `<video ${name === 'focus' ? 'loop' : 'hidden'} class="${name}" muted playsinline preload="none" poster="${images}${name}.webp" src="${images}${name}.mp4"></video>`).join('')}
        </div>
        <strong role="timer">25:00</strong>
        <button class="trial pill" data-stop="${t.stop}" data-again="${t.again}">${t.try}</button>`;
  const heading = text => code === 'ja' ? text.replace(/[、。](?=.)/, '$&<wbr>') : text;
  const features = [
    [t.timer, t.timerTitle, t.aboutText, trial],
    [t.houseLabel, t.houseTitle, t.house, `<video class="house" aria-label="${t.houseLabel}" muted loop playsinline preload="none" poster="${images}house.webp" src="${images}house.mp4"></video>`],
    [t.activityLabel, t.activityTitle, t.activity, `<img loading="lazy" src="${images}activity.webp" alt="${t.activityLabel}">`]
  ];
  return `<!doctype html>
<html lang="${code}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${t.title}</title>
  <meta name="description" content="${t.description}">
  <link rel="canonical" href="https://syncraft.dev${url(code)}">
  ${[...Object.keys(locales),'x-default'].map(lang=>`<link rel="alternate" hreflang="${lang}" href="https://syncraft.dev${url(lang==='x-default'?'ja':lang)}">`).join('\n  ')}
  <meta property="og:title" content="${t.title}">
  <meta property="og:description" content="${t.description}">
  <meta property="og:type" content="website">
  <meta property="og:url" content="https://syncraft.dev${url(code)}">
  <meta property="og:image" content="https://syncraft.dev${images}social.png">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="${images}buchi.svg">
  <link rel="stylesheet" href="/swingcat/landing.css">
  <script defer src="/swingcat/landing.js"></script>
</head>
<body id="top">
<main>
  <section class="hero">
    <header>
      ${logo}
      <nav id="nav">
        <a href="#about">${t.about}</a>
        <a href="#music">SwingCat Radio</a>
        <a href="#pro">SwingCat Pro</a>
        <a href="#faq">FAQ</a>
      </nav>
      <label class="lang">${icon('globe')}${t.short}${icon('down')}
        <select aria-label="${t.name}">${Object.entries(locales).map(([lang,item])=>`<option value="${url(lang)}"${lang===code?' selected':''}>${item.name}</option>`).join('')}</select>
      </label>
      <a class="pill" href="#download">${t.download}${icon('arrow')}</a>
      <button class="menu" aria-label="Menu" aria-expanded="false" aria-controls="nav"><i></i><i></i></button>
    </header>
    <div class="hero-copy">
      <h1 aria-label="SwingCat">${masthead}<img src="${images}word.svg" alt=""></h1>
      <div class="hero-info">
        <h2>${t.intro}<span>${t.hook}</span></h2>
        <p>${t.sub}</p>
        ${stores}
        <small>${t.guest}</small>
      </div>
    </div>
    <div class="stage">
      <button class="pendulum" aria-label="${t.swing}">${scene}</button>
    </div>
    <div class="console">
      <a class="scroll" href="#about">SCROLL${icon('arrow')}</a>
      <div class="picker">
        ${cats.map((c,i)=>`<button data-cat="${i}" aria-label="${c}" aria-pressed="${!i}"><img src="${images}${c}.svg" alt=""></button>`).join('')}
      </div>
    </div>
  </section>
  <section id="about" aria-label="${t.about}">
    <div class="about-heading">
      <h2>${heading(t.freeTitle)}</h2>
      <p>${t.guest}</p>
    </div>
    <div id="features">
${features.map(([label,title,body,media],i)=>`
      <article>
        <div class="feature-label">
          <img src="${images}${['timer','house','activity'][i]}-icon.png" alt="">${label}
        </div>
        <div class="screen">${media}</div>
        <h3>${title}</h3>
        <p>${body}</p>
      </article>`).join('')}
    </div>
  </section>
  <section id="music" class="split">
    <div class="copy">
      <p class="label">SwingCat Radio</p>
      <h2>${heading(t.musicTitle)}</h2><p>${t.musicBody}</p>
      <div class="tracks">${tracks.map((name,i)=>`
        <button data-src="${images}${name.replaceAll(' ','-')}.mp3" aria-pressed="false"><span>0${i+1}</span><b>${name}</b>${player}</button>`).join('')}
      </div>
      <small>${t.preview}</small><span class="error" role="status" hidden>${t.error}</span>
    </div>
    <div class="turntable">
      <div class="record" aria-hidden="true">
        <div class="vinyl"><img src="${images}buchi.svg" alt=""></div>
        <img loading="lazy" src="${images}sleep.svg" alt="">
      </div>
      <div class="transport">
        <button class="disc-toggle" aria-label="${t.play}" data-play="${t.play}" data-pause="${t.pause}">${player}</button>
        <span class="elapsed">0:00</span>
        <input type="range" min="0" max="30" step="0.1" value="0" aria-label="${t.preview}">
        <span>0:30</span>
      </div>
    </div>
    <audio preload="none"></audio>
  </section>
  <section id="pro" aria-labelledby="pro-title">
    <h2 id="pro-title"><img src="/swingcat/assets/swingcatpro_text.png" alt="SwingCat Pro" width="2134" height="418" loading="lazy"></h2>
    <div class="pro-features">
      <article id="custom">
        <video class="custom-cats" aria-label="${t.customExamples}" muted loop playsinline preload="none" poster="${images}custom-cats.webp" src="${images}custom-cats.mp4"></video>
        <div class="copy">
          <p class="label">${t.custom}</p>
          <h3>${heading(t.customTitle)}</h3>
          <p>${t.customBody}</p>
        </div>
      </article>
      <article id="sync">
        <img loading="lazy" src="${images}sync.webp" alt="">
        <div class="copy">
          <p class="label">${t.sync}</p>
          <h3>${heading(t.syncTitle)}</h3>
          <p>${t.syncBody}</p>
          <small>${t.google}</small>
        </div>
      </article>
    </div>
  </section>
  <section id="faq">
    <p class="label">FAQ</p><h2>${t.faq}</h2>
    ${t.questions.map((question,i)=>`<details><summary>${question}</summary><p>${t.answers[i]}</p></details>`).join('\n    ')}
  </section>
  <section id="download">
    <img src="${images}walk.svg" alt="" loading="lazy">
    <h2>${t.closing}</h2>
    ${stores}
  </section>
</main>
<footer>
  ${logo}
  <a href="privacy/">${t.privacy}</a>
  <a href="terms/">${t.terms}</a>
  <a href="mailto:hello@syncraft.dev">${t.contact}</a>
  <a href="https://syncraft.dev/">© Syncraft</a>
</footer>
</body>
</html>
`;
}

for (const [code, t] of Object.entries(locales)) {
  await writeFile(new URL((code === 'ja' ? '' : code + '/') + 'index.html', out), template(code, t));
}
