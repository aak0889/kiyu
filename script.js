/* КИЮ: статический сайт без сервера, трекеров и сбора персональных данных.
   Для кнопки MAX вставьте фактическую ссылку профиля в CONFIG.maxProfileUrl. */
(() => {
  'use strict';
  document.documentElement.classList.add('js');
  const CONFIG = {
    phone: '+79250029295',
    phoneInternational: '79250029295',
    // Только реальная ссылка, скопированная из приложения MAX: https://max.ru/u/...
    maxProfileUrl: ''
  };
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const numberRU = (v) => new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 }).format(v);
  const rub = (v) => `${numberRU(Math.round(v))} ₽`;
  const clamp = (x, min, max) => Math.max(min, Math.min(max, x));
  const safeNumber = (input, fallback = 0) => {
    const raw = String(input.value).trim().replace(',', '.');
    const x = raw === '' ? fallback : Number(raw);
    return Number.isFinite(x) ? clamp(x, Number(input.min || 0), Number(input.max || 1e7)) : fallback;
  };
  const toast = $('#toast');
  let toastTimer;
  function notify(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2500);
  }
  $('#year').textContent = new Date().getFullYear();

  // Mobile navigation
  const menuToggle = $('#menuToggle');
  const mobileMenu = $('#mobileMenu');
  menuToggle.addEventListener('click', () => {
    const next = menuToggle.getAttribute('aria-expanded') !== 'true';
    menuToggle.setAttribute('aria-expanded', String(next));
    menuToggle.setAttribute('aria-label', next ? 'Закрыть меню' : 'Открыть меню');
    mobileMenu.hidden = !next;
  });
  $$('#mobileMenu a').forEach((link) => link.addEventListener('click', () => {
    mobileMenu.hidden = true;
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Открыть меню');
  }));

  document.addEventListener('keydown', event => { if (event.key === 'Escape') { mobileMenu.hidden = true; menuToggle.setAttribute('aria-expanded', 'false'); menuToggle.setAttribute('aria-label', 'Открыть меню'); } });

  // Reveals are purely decorative, with a no-IntersectionObserver fallback.
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const observer = new IntersectionObserver((entries, obs) => {
      for (const entry of entries) if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        obs.unobserve(entry.target);
      }
    }, { rootMargin: '0px 0px -40px 0px', threshold: 0.08 });
    $$('.reveal').forEach(node => observer.observe(node));
  } else {
    $$('.reveal').forEach(node => node.classList.add('is-visible'));
  }

  // Budget calculator: the user can change their own illustrative rates.
  const areaNumber = $('#areaNumber'), areaRange = $('#areaRange');
  const workPrice = $('#workPrice'), materialPrice = $('#materialPrice');
  function updateBudget() {
    const area = safeNumber(areaNumber, 65);
    const work = area * safeNumber(workPrice, 10000);
    const materials = area * safeNumber(materialPrice, 7000);
    const buffer = (work + materials) * .10;
    $('#budgetWork').textContent = rub(work);
    $('#budgetMaterials').textContent = rub(materials);
    $('#budgetBuffer').textContent = rub(buffer);
    $('#budgetTotal').textContent = rub(work + materials + buffer);
    const msg = `Здравствуйте, Иван! Интересует ремонт. Площадь: ${area} м². Хочу обсудить смету и сроки. (Расчёт на сайте был ориентировочным.)`;
    $('#budgetCTA').href = `https://wa.me/${CONFIG.phoneInternational}?text=${encodeURIComponent(msg)}`;
  }
  areaRange.addEventListener('input', () => { areaNumber.value = areaRange.value; updateBudget(); });
  areaNumber.addEventListener('input', () => { areaRange.value = String(clamp(safeNumber(areaNumber, 65), 10, 500)); updateBudget(); });
  [workPrice, materialPrice].forEach(el => el.addEventListener('input', updateBudget));
  updateBudget();

  // Paint calculator assumes 10 m2 per litre per coat, plus 10% waste.
  const paintInputs = [$('#wallPerimeter'), $('#roomHeight'), $('#openings'), $('#paintCoats'), $('#paintCoverage')];
  function updatePaint() {
    const perimeter = safeNumber($('#wallPerimeter'), 20);
    const height = safeNumber($('#roomHeight'), 2.7);
    const opening = safeNumber($('#openings'), 5);
    const coats = Number($('#paintCoats').value);
    const wallArea = Math.max(0, perimeter * height - opening);
    const coverage = safeNumber($('#paintCoverage'), 10);
    const paint = Math.max(0, Math.ceil((wallArea * coats / coverage * 1.10 - 1e-9) * 10) / 10);
    $('#paintCoverRate').textContent = `${coverage.toLocaleString('ru-RU')} м²/л на слой`;
    $('#paintWallArea').textContent = `${wallArea.toLocaleString('ru-RU', {maximumFractionDigits:1, minimumFractionDigits:1})} м²`;
    $('#paintTotal').textContent = `${paint.toLocaleString('ru-RU', {maximumFractionDigits:1, minimumFractionDigits:1})} л`;
  }
  paintInputs.forEach(el => el.addEventListener('input', updatePaint));
  updatePaint();
  $$('input[type=number]').forEach(input => input.addEventListener('change', () => { input.value = String(safeNumber(input, Number(input.defaultValue))); if(input === areaNumber) areaRange.value = input.value; updateBudget(); updatePaint(); }));
  const tabs = $$('.calc-tab');
  const panels = [$('#panel-budget'), $('#panel-paint')];
  function switchCalc(tab) {
    tabs.forEach((el, i) => {
      const selected = el === tab;
      el.classList.toggle('is-selected', selected);
      el.setAttribute('aria-selected', String(selected));
      el.tabIndex = selected ? 0 : -1;
      panels[i].hidden = !selected;
    });
  }
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => switchCalc(tab));
    tab.addEventListener('keydown', (event) => {
      if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (i + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
      tabs[next].focus(); switchCalc(tabs[next]);
    });
  });

  // Portfolio category filters and an accessible native dialog lightbox.
  const cards = $$('.work-card');
  const filterButtons = $$('.filter-btn');
  const lightbox = $('#lightbox'), lbImage = $('#lightboxImage'), lbCaption = $('#lightboxCaption'), lbCounter = $('#lightboxCounter');
  let visibleCards = cards, currentCard = 0, lightboxOrigin = null;
  filterButtons.forEach(btn => btn.addEventListener('click', () => {
    const filter = btn.dataset.filter;
    filterButtons.forEach(b => { b.classList.toggle('is-active', b === btn); b.setAttribute('aria-pressed', String(b === btn)); });
    cards.forEach(card => { card.hidden = filter !== 'all' && card.dataset.category !== filter; });
    visibleCards = cards.filter(card => !card.hidden);
  }));
  function showLightboxItem(index) {
    if (!visibleCards.length) return;
    currentCard = (index + visibleCards.length) % visibleCards.length;
    const card = visibleCards[currentCard];
    lbImage.src = card.dataset.image;
    lbImage.alt = card.querySelector('img').alt;
    lbCaption.textContent = card.dataset.caption;
    lbCounter.textContent = `${currentCard + 1} / ${visibleCards.length}`;
  }
  cards.forEach(card => card.addEventListener('click', () => {
    lightboxOrigin = card;
    showLightboxItem(visibleCards.indexOf(card));
    if (typeof lightbox.showModal === 'function') lightbox.showModal();
    else lightbox.setAttribute('open', '');
    document.body.classList.add('is-locked');
  }));
  function closeLightbox() {
    if (lightbox.open) lightbox.close();
    document.body.classList.remove('is-locked');
    lbImage.removeAttribute('src');
    lightboxOrigin?.focus();
  }
  $('#lightboxClose').addEventListener('click', closeLightbox);
  $('#lightboxNext').addEventListener('click', () => showLightboxItem(currentCard + 1));
  $('#lightboxPrev').addEventListener('click', () => showLightboxItem(currentCard - 1));
  lightbox.addEventListener('click', event => { if (event.target === lightbox) closeLightbox(); });
  lightbox.addEventListener('close', () => { document.body.classList.remove('is-locked'); lightboxOrigin?.focus(); });
  document.addEventListener('keydown', event => {
    if (!lightbox.open) return;
    if (event.key === 'ArrowRight') showLightboxItem(currentCard + 1);
    if (event.key === 'ArrowLeft') showLightboxItem(currentCard - 1);
  });

  // Expand supplied client reviews without inventing names or ratings.
  $$('.expand-review').forEach(btn => btn.addEventListener('click', () => {
    const card = btn.closest('.review-card');
    const next = !card.classList.contains('is-expanded');
    card.classList.toggle('is-expanded', next);
    btn.setAttribute('aria-expanded', String(next));
    btn.innerHTML = next ? 'Свернуть отзыв <span>↑</span>' : 'Читать полностью <span>↓</span>';
  }));

  const baseGreeting = 'Здравствуйте, Иван! Хочу обсудить ремонт. Подскажите, пожалуйста, как связаться и что нужно прислать для расчёта.';
  $('#whatsappLink').href = `https://wa.me/${CONFIG.phoneInternational}?text=${encodeURIComponent(baseGreeting)}`;
  $('#telegramLink').href = `https://t.me/+${CONFIG.phoneInternational}`;

  // MAX does not offer reliable phone-number deep links. Use a real profile URL when available.
  const maxDialog = $('#maxDialog');
  $('#maxLink').addEventListener('click', () => {
    if (/^https:\/\/max\.ru\/u\/[A-Za-z0-9_-]+(?:[?#].*)?$/.test(CONFIG.maxProfileUrl)) {
      window.open(CONFIG.maxProfileUrl, '_blank', 'noopener,noreferrer');
    } else if (typeof maxDialog.showModal === 'function') {
      maxDialog.showModal();
    } else {
      notify(`Найдите в MAX номер ${CONFIG.phone}`);
    }
  });
  $('#maxClose').addEventListener('click', () => maxDialog.close());
  maxDialog.addEventListener('click', e => { if (e.target === maxDialog) maxDialog.close(); });
  $('#maxCopy').addEventListener('click', async () => {
    try {
      if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(CONFIG.phone);
      else { // Fallback for offline file:// preview and plain HTTP.
        const ta = document.createElement('textarea'); ta.value = CONFIG.phone; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); if (!ok) throw new Error('copy failed');
      }
      notify('Номер скопирован. Добавьте Ивана в контакты телефона и откройте MAX.');
    } catch(e) { notify(`Номер для поиска в MAX: ${CONFIG.phone}`); }
  });
})();
