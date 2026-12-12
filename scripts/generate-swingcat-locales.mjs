// Run with node scripts/generate-swingcat-locales.mjs after editing the landing page or copy.
import { readFile, writeFile } from 'node:fs/promises';

const out = new URL('../public/swingcat/', import.meta.url);
const locales = JSON.parse(await readFile(new URL('./swingcat/locales.json', import.meta.url), 'utf8'));
const word = (await readFile(new URL('assets/lp/word.svg', out), 'utf8')).trim();
// Keep the original letter shapes intact. The share card uses the single line version.
const letters = word.match(/<g>.*?<\/g>/g);
const masthead = word.slice(0, word.indexOf('<g>')).replace('742 164', '448 274')
  + letters.slice(0, 5).join('')
  + '<g transform="translate(-451 146)">' + letters.slice(5).join('') + '</g></svg>';
const scene = await readFile(new URL('./swingcat/stage.svg', import.meta.url), 'utf8');
const sitter = (await readFile(new URL('assets/lp/sit.svg', out), 'utf8')).replace('<svg id="cat"', '<svg class="sit" x="306" y="285" width="468" height="825"');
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
  link: '<path d="M9 15l6-6m-4-2 3-3a4.95 4.95 0 0 1 7 7l-3 3M6 10l-3 3a4.95 4.95 0 0 0 7 7l3-3"/>',
  pen: '<path d="M4 20l1-5L17 3q1-1 3 1t1 3L9 19zM15 5l4 4M5 15l4 4"/>'
};
const icon = name => `<svg aria-hidden="true" class="icon ${name}" viewBox="0 0 24 24">${paths[name]}</svg>`;
const player = icon('play') + icon('pause');
const logo = '<a class="logo" href="#top"><img src="/swingcat/assets/swingcat_logo_texticonl.png" alt="SwingCat"></a>';
// Keep the print self-contained so the same SVG can be saved as a full resolution PNG.
const print = `<svg class="print" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1350" width="1080" height="1350" aria-hidden="true">
  <rect width="1080" height="1350" fill="#f1f1f1"/>
  ${word.replace('<svg ', '<svg x="90" y="82" width="900" height="199" ')}
  <ellipse cx="540" cy="1080" rx="269" ry="24" fill="#171717" opacity=".07"/>
  ${sitter}
  <g font-family="Helvetica, Arial, sans-serif" font-size="32" fill="#171717">
    <circle cx="108" cy="1232" r="22" fill="var(--mark, #334360)"/>
    <text x="150" y="1243" font-weight="700" letter-spacing="2">#334360</text>
    <text x="993" y="1243" text-anchor="end">syncraft.dev/swingcat</text>
  </g>
</svg>`;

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
  const heading = text => code === 'ja' ? text.replace('、','、<wbr>') : text;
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
        <a href="#custom" aria-label="${t.custom} · SwingCat Pro">${icon('pen')}</a>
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
      <p class="label">SwingCat Radio <b>${t.free}</b></p>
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
        <div class="copy">
          <p class="label">${t.custom}</p>
          <h3>${heading(t.customTitle)}</h3><p>${t.customBody}</p>
          <div class="colors" role="group" aria-label="${t.coat}">
            ${['#334360','#df8a48','#746054','#9d968e','#393638','#eb9092'].map((color,i)=>`<button style="--color:${color}" aria-label="${t.coat} ${i+1}" aria-pressed="${!i}"></button>`).join('')}
            <label>${icon('pen')}<input type="color" aria-label="${t.coat}" value="#334360"></label>
          </div>
          <div class="patterns options" role="group" aria-label="${t.pattern}">
            ${[t.spots,t.stripes,t.siamese].map((name,i)=>`<button aria-pressed="${!i}">${name}</button>`).join('')}
          </div>
          <div class="souvenirs">
            <button class="save pill">${icon('arrow')}${t.save}</button>
            <button class="share" data-copied="${t.copied}">${icon('link')}<span role="status">${t.share}</span></button>
          </div>
          <input class="share-url" readonly hidden aria-label="URL">
        </div>
        <div class="portraits">
          <a href="#top" aria-label="${t.swing}" class="portrait">${print}</a>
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
