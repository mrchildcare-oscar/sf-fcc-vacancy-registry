// Generate the static provider page: /providers/, /es/providers/, /zh/providers/.
//
// One page that explains the provider tools and hosts future ones (Oscar, 2026-12-03). Plan:
// docs/provider-page-plan.md. No sign-in needed — most providers list through the Jotform intake form.
//
// Scaffolding (style, header, footer) is copied from each language's reviewed financial-assistance page.
// Strings: REVIEWED ones are read from src/i18n/*.json at build time; everything in COPY below is NEW
// (2026-12-03) and needs review — Chinese by Oscar, Spanish by a Spanish-reading peer.
//
// Run: node scripts/generate-providers-page.mjs   (no network; safe to re-run)

import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { escapeHtml as esc } from './lib/html.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://familychildcaresf.com';
const INTAKE = 'https://form.jotform.com/261081404098151'; // = VITE_JOTFORM_NEW_INTAKE_URL (.env)

const LANGS = {
  en: { i18n: 'en', dir: 'public/providers', prefix: '', htmlLang: 'en', ogLocale: 'en_US', ogImage: '/og-image.png',
        scaffold: 'public/financial-assistance/index.html', intakeLang: 'en', spaLang: '' },
  es: { i18n: 'es', dir: 'public/es/providers', prefix: '/es', htmlLang: 'es', ogLocale: 'es_ES', ogImage: '/og-image-es.png',
        scaffold: 'public/es/financial-assistance/index.html', intakeLang: 'es', spaLang: '?lang=es' },
  zh: { i18n: 'zh-TW', dir: 'public/zh/providers', prefix: '/zh', htmlLang: 'zh-Hant', ogLocale: 'zh_TW', ogImage: '/og-image-zh.png',
        scaffold: 'public/zh/financial-assistance/index.html', intakeLang: 'zh', spaLang: '?lang=zh' },
};

// NEW copy (needs review).
const COPY = {
  en: {
    title: 'For Family Child Care Providers',
    subtitle: 'Tools from the Family Child Care Association of San Francisco to help families find your program.',
    listH: 'List or update your openings',
    listP: 'Families search familychildcaresf.com for licensed family child care programs with openings. Keep your listing up to date so families see the right information.',
    listTip: 'Update your listing whenever your openings change, including when you are full.',
    or: 'Already have an account?',
    widgetH: 'Show your openings on your own website',
    widgetP: 'Add a small box to your website that shows your current openings from familychildcaresf.com. When you update your listing here, the box on your website updates too.',
    step1: 'Enter your 9-digit license number.',
    step2: 'Pick a language for the box.',
    step3: 'Copy the code and paste it into your website. Most website builders have an "Embed" or "HTML" block for this.',
    language: 'Language',
    spots: 'Number of spots', spotsShow: 'Show', spotsHide: 'Hide', // NEW 2026-12-04
    spotsNote: 'Choose "Hide" if you would rather not show how many spots you have. Families still see which age groups and when.', // NEW
    preview: 'Show preview',
    badLicense: 'Please enter a 9-digit license number.',
    previewLabel: 'Preview',
    codeLabel: 'Code for your website',
    copy: 'Copy code',
    copied: 'Copied!',
    widgetNote: 'The box shows spot counts only while your listing is current. If your listing is out of date, it says "Contact for current availability".',
  },
  es: {
    title: 'Para proveedores de cuidado infantil familiar',
    subtitle: 'Herramientas de la Asociación de Cuidado Infantil Familiar de San Francisco para ayudar a las familias a encontrar su programa.',
    listH: 'Publique o actualice sus vacantes',
    listP: 'Las familias buscan en familychildcaresf.com programas de cuidado infantil familiar con licencia que tienen vacantes. Mantenga su información al día para que las familias vean los datos correctos.',
    listTip: 'Actualice su información cada vez que cambien sus vacantes, también cuando esté lleno.',
    or: '¿Ya tiene una cuenta?',
    widgetH: 'Muestre sus vacantes en su propio sitio web',
    widgetP: 'Agregue a su sitio web un pequeño recuadro que muestra sus vacantes actuales de familychildcaresf.com. Cuando actualice su información aquí, el recuadro de su sitio web también se actualiza.',
    step1: 'Escriba su número de licencia de 9 dígitos.',
    step2: 'Elija el idioma del recuadro.',
    step3: 'Copie el código y péguelo en su sitio web. La mayoría de los creadores de sitios web tienen un bloque de "Insertar" o "HTML" para esto.',
    language: 'Idioma',
    spots: 'Número de espacios', spotsShow: 'Mostrar', spotsHide: 'Ocultar', // NEW 2026-12-04
    spotsNote: 'Elija "Ocultar" si prefiere no mostrar cuántos espacios tiene. Las familias igual ven los grupos de edad y las fechas.', // NEW
    preview: 'Ver vista previa',
    badLicense: 'Escriba un número de licencia de 9 dígitos.',
    previewLabel: 'Vista previa',
    codeLabel: 'Código para su sitio web',
    copy: 'Copiar código',
    copied: '¡Copiado!',
    widgetNote: 'El recuadro muestra el número de espacios solo mientras su información esté al día. Si está desactualizada, dice "Comuníquese para confirmar la disponibilidad".',
  },
  zh: {
    title: '家庭托兒者專區',
    subtitle: '三藩市家庭托兒協會提供的工具，幫助家長找到您的托兒計畫。',
    listH: '刊登或更新空位',
    listP: '家長會在 familychildcaresf.com 搜尋有空位的持牌家庭托兒。資料保持最新，家長就能看到正確的資訊。',
    listTip: '空位有變動的時候，包括滿位，記得更新一下。',
    or: '已經有帳號？',
    widgetH: '在您自己的網站顯示空位',
    widgetP: '在您的網站加一個小方框，顯示您在 familychildcaresf.com 的最新空位。您在這裡更新資料，網站上的方框也會跟著更新。',
    step1: '輸入您的九位數執照號碼。',
    step2: '選擇方框的語言。',
    step3: '複製代碼，貼到您的網站。大部分網站工具都有「嵌入」或「HTML」區塊可以用。',
    language: '語言',
    spots: '空位數量', spotsShow: '顯示', spotsHide: '不顯示', // NEW 2026-12-04, needs Oscar's review
    spotsNote: '如果不想讓人看到有幾個空位，可以選「不顯示」。家長還是會看到收哪個年齡組、什麼時候開始。', // NEW, needs Oscar's review
    preview: '顯示預覽',
    badLicense: '請輸入九位數的執照號碼。',
    previewLabel: '預覽',
    codeLabel: '網站代碼',
    copy: '複製代碼',
    copied: '已複製！',
    widgetNote: '只有資料是最新的時候，方框才會顯示空位數量；資料過期的話，會顯示「請直接聯絡查詢最新空位」。',
  },
};

function t(obj, key) {
  const v = key.split('.').reduce((o, k) => o?.[k], obj);
  if (typeof v !== 'string') throw new Error(`missing i18n key: ${key}`);
  return v;
}

function buildPage(key, cfg) {
  const i18n = JSON.parse(readFileSync(path.join(ROOT, `src/i18n/${cfg.i18n}.json`), 'utf-8'));
  const scaffold = readFileSync(path.join(ROOT, cfg.scaffold), 'utf-8');
  const style = scaffold.match(/(<style>[\s\S]*?<\/style>)/)[1];
  const nav = scaffold.match(/(<header>[\s\S]*?<\/header>)/)[1].replace(/ class="active-page"/g, '');
  const footer = scaffold.match(/(<footer>[\s\S]*?<\/footer>)/)[1];
  const c = COPY[key];

  // REVIEWED strings
  const intakeTitle = t(i18n, 'auth.intakeBanner.title');
  const intakeBody = t(i18n, 'auth.intakeBanner.body');
  const intakeCta = t(i18n, 'auth.intakeBanner.cta');
  const signIn = t(i18n, 'common.signIn');
  const licenseLabel = t(i18n, 'publicListings.license');

  const canonical = `${SITE}${cfg.prefix}/providers/`;
  const pageTitle = `${c.title} | Family Child Care SF`;
  const intakeUrl = `${INTAKE}?language=${cfg.intakeLang}`;
  const signInUrl = `/list-your-vacancy${cfg.spaLang}`;
  const widgetLang = key === 'zh' ? 'zh' : key;

  // Strings the page script needs (escaped into a JSON blob).
  const js = JSON.stringify({ bad: c.badLicense, copy: c.copy, copied: c.copied, lang: widgetLang });

  return `<!DOCTYPE html>
<html lang="${cfg.htmlLang}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(pageTitle)}</title>
  <meta name="description" content="${esc(c.subtitle)}">
  <link rel="canonical" href="${canonical}">
  <link rel="alternate" hreflang="en" href="${SITE}/providers/">
  <link rel="alternate" hreflang="es" href="${SITE}/es/providers/">
  <link rel="alternate" hreflang="zh-Hant" href="${SITE}/zh/providers/">
  <link rel="alternate" hreflang="x-default" href="${SITE}/providers/">
  <meta property="og:type" content="website">
  <meta property="og:url" content="${canonical}">
  <meta property="og:title" content="${esc(pageTitle)}">
  <meta property="og:description" content="${esc(c.subtitle)}">
  <meta property="og:image" content="${SITE}${cfg.ogImage}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:type" content="image/png">
  <meta property="og:site_name" content="Family Child Care SF">
  <meta property="og:locale" content="${cfg.ogLocale}">

  ${style}
  <style>
    .tool-box { border: 1px solid #e2e8f0; border-radius: 10px; padding: 20px; background: #f8fafc; margin: 16px 0; }
    .tool-box h3 { margin-top: 0; }
    .tool-row { display: flex; gap: 12px; flex-wrap: wrap; align-items: flex-end; margin: 12px 0; }
    .tool-row label { display: flex; flex-direction: column; gap: 4px; font-size: 14px; font-weight: 600; color: #334155; }
    .tool-row input, .tool-row select { font-size: 16px; padding: 8px 10px; border: 1px solid #cbd5e1; border-radius: 6px; background: #fff; }
    .tool-row input { width: 11em; letter-spacing: 0.04em; }
    .tool-btn { font-size: 15px; font-weight: 600; padding: 9px 16px; border-radius: 6px; border: 0; background: #1e40af; color: #fff; cursor: pointer; }
    .tool-btn.secondary { background: #fff; color: #1e40af; border: 1px solid #1e40af; }
    .tool-error { color: #b91c1c; font-size: 14px; min-height: 1.2em; margin: 4px 0; }
    .tool-steps { padding-left: 1.4em; }
    .tool-steps li { margin: 6px 0; }
    #widget-code { width: 100%; box-sizing: border-box; font-family: ui-monospace, Consolas, monospace; font-size: 13px; padding: 10px; border: 1px solid #cbd5e1; border-radius: 6px; background: #fff; resize: vertical; }
    .tool-label { font-size: 13px; font-weight: 600; color: #64748b; margin: 16px 0 6px; text-transform: uppercase; letter-spacing: 0.04em; }
    .tool-note { font-size: 14px; color: #64748b; }
    .intake-actions { display: flex; gap: 16px; align-items: center; flex-wrap: wrap; margin-top: 12px; }
  </style>
  <link rel="stylesheet" href="/assets/audience-top-bar.css">
</head>
<body>
  <div id="audience-top-bar"></div>

  <!-- Header -->
  ${nav}

  <div class="hero">
    <div class="container">
      <h1>${esc(c.title)}</h1>
      <p class="subtitle">${esc(c.subtitle)}</p>
    </div>
  </div>

  <main>
    <div class="container">

      <div class="content-section" style="margin-top:24px;" id="list">
        <h2>${esc(c.listH)}</h2>
        <p>${esc(c.listP)}</p>
        <div class="tool-box">
          <h3>${esc(intakeTitle)}</h3>
          <p>${esc(intakeBody)}</p>
          <div class="intake-actions">
            <a class="tool-btn" style="text-decoration:none;" href="${esc(intakeUrl)}" target="_blank" rel="noopener">${esc(intakeCta)}</a>
            <span class="tool-note">${esc(c.or)} <a href="${signInUrl}">${esc(signIn)}</a></span>
          </div>
        </div>
        <p class="tool-note">${esc(c.listTip)}</p>
      </div>

      <div class="content-section" id="website">
        <h2>${esc(c.widgetH)}</h2>
        <p>${esc(c.widgetP)}</p>
        <ol class="tool-steps">
          <li>${esc(c.step1)}</li>
          <li>${esc(c.step2)}</li>
          <li>${esc(c.step3)}</li>
        </ol>
        <div class="tool-box">
          <form class="tool-row" id="widget-form" novalidate>
            <label>${esc(licenseLabel)}
              <input id="widget-license" inputmode="numeric" autocomplete="off" maxlength="12" placeholder="384xxxxxx">
            </label>
            <label>${esc(c.language)}
              <select id="widget-lang">
                <option value="en"${widgetLang === 'en' ? ' selected' : ''}>English</option>
                <option value="es"${widgetLang === 'es' ? ' selected' : ''}>Español</option>
                <option value="zh"${widgetLang === 'zh' ? ' selected' : ''}>中文</option>
              </select>
            </label>
            <label>${esc(c.spots)}
              <select id="widget-spots">
                <option value="show" selected>${esc(c.spotsShow)}</option>
                <option value="hide">${esc(c.spotsHide)}</option>
              </select>
            </label>
            <button class="tool-btn" type="submit">${esc(c.preview)}</button>
          </form>
          <div class="tool-error" id="widget-error" role="alert"></div>
          <div id="widget-result" hidden>
            <div class="tool-label">${esc(c.previewLabel)}</div>
            <div id="widget-preview"></div>
            <div class="tool-label">${esc(c.codeLabel)}</div>
            <textarea id="widget-code" rows="3" readonly></textarea>
            <p><button class="tool-btn secondary" type="button" id="widget-copy">${esc(c.copy)}</button></p>
          </div>
        </div>
        <p class="tool-note">${esc(c.spotsNote)}</p>
        <p class="tool-note">${esc(c.widgetNote)}</p>
      </div>

    </div>
  </main>

  ${footer}

  <script src="/assets/lang-switcher.js" defer></script>
  <script>
  (function () {
    var S = ${js};
    var form = document.getElementById('widget-form');
    var lic = document.getElementById('widget-license');
    var langSel = document.getElementById('widget-lang');
    var spotsSel = document.getElementById('widget-spots');
    var err = document.getElementById('widget-error');
    var result = document.getElementById('widget-result');
    var preview = document.getElementById('widget-preview');
    var code = document.getElementById('widget-code');
    var copyBtn = document.getElementById('widget-copy');

    function snippet(license, lang, hide) {
      var attrs = 'data-provider="' + license + '"' + (lang === 'en' ? '' : ' data-lang="' + lang + '"') + (hide ? ' data-spots="hide"' : '');
      return '<div id="fcc-vacancy-widget" ' + attrs + '></div>\\n' +
        '<script src="https://familychildcaresf.com/widget.js"></' + 'script>';
    }

    function show() {
      var license = lic.value.replace(/\\D/g, '');
      if (license.length !== 9) { err.textContent = S.bad; result.hidden = true; return; }
      err.textContent = '';
      var lang = langSel.value;
      // Fresh container + fresh script tag each time: widget.js renders once per load.
      preview.innerHTML = '';
      var box = document.createElement('div');
      box.id = 'fcc-vacancy-widget';
      box.setAttribute('data-provider', license);
      if (lang !== 'en') box.setAttribute('data-lang', lang);
      var hide = spotsSel.value === 'hide';
      if (hide) box.setAttribute('data-spots', 'hide');
      preview.appendChild(box);
      var s = document.createElement('script');
      s.src = '/widget.js?t=' + Date.now();
      preview.appendChild(s);
      code.value = snippet(license, lang, hide);
      copyBtn.textContent = S.copy;
      result.hidden = false;
    }

    form.addEventListener('submit', function (e) { e.preventDefault(); show(); });
    langSel.addEventListener('change', function () { if (!result.hidden) show(); });
    spotsSel.addEventListener('change', function () { if (!result.hidden) show(); });
    copyBtn.addEventListener('click', function () {
      code.select();
      var done = function () { copyBtn.textContent = S.copied; };
      if (navigator.clipboard) navigator.clipboard.writeText(code.value).then(done, function () { document.execCommand('copy'); done(); });
      else { document.execCommand('copy'); done(); }
    });
  })();
  </script>
</body>
</html>
`;
}

for (const [key, cfg] of Object.entries(LANGS)) {
  mkdirSync(path.join(ROOT, cfg.dir), { recursive: true });
  writeFileSync(path.join(ROOT, cfg.dir, 'index.html'), buildPage(key, cfg));
  console.log(`wrote ${cfg.dir}/index.html`);
}
