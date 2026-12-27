/* Миллион шаров • Уральск — витрина-конструктор v2.2.12.
   Всё содержимое приходит из Google Таблицы через шлюз; в памяти телефона хранятся избранное, корзина, черновик заказа, тема и кэш каталога. */
(function () {
  'use strict';
  var VER = 'v2.3.3';
  var CFG = { gateway: '', booking: 'https://gints-zko.github.io/zko/', wa: '77774784418', apk: '', site: {} };
  var SITE_DEF = { addr: 'ул. Сарайшык, 27/1', place: 'ДК Зенит', floor: '1 этаж', hours: '09:00-22:00', rating: 4.9, rcount: 26, gis: '', gsc: '', ywm: '', domain: '', reviews: [], upsell: [{ title: 'Грузик для шара', price: 0 }, { title: 'Пакет для шаров', price: 0 }, { title: 'Обработка Hi-Float', price: 0 }, { title: 'Открытка', price: 0 }] };
  var PROJECTS = [
    { icon: '📖', title: 'Картотека ЗКО', text: 'Главный справочник области', url: 'https://zko-spravochnik.github.io/cartoteka/' },
    { icon: '✂️', title: 'ЗКО Онлайн-записи', text: 'Запись к мастерам и специалистам', url: 'https://gints-zko.github.io/zko/' },
    { icon: '🎈', title: 'Миллион шаров • Уральск', text: 'Шары, арки и фотозоны', url: 'https://gints-zko.github.io/shar/' }
  ];
  var S = {
    shop: null, tab: 'home', sub: '', cat: '', sub2: '', view: 'grid', hdr: false, q: '', color: '', budget: 'all', fsel: {}, fdraft: null, favs: [], cart: {}, addons: {}, singles: {}, err: '', rev: null, revErr: '', gal: null, galErr: '',
    form: { kind: 'pickup', gift: {} }, done: null, hl: '', promo: null, promoText: '', prize: null, game: { state: null, busy: 0, err: '' }, deep: ''
  };
  var PH = {}, PHP = {}, QUEUE = [], BUSY = 0, DEFERRED = null, TQ = [], TT = null, SEEN = {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  function esc(s) { return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ls(k, v) { try { if (v === undefined) { var x = localStorage.getItem('shar:' + k); return x ? JSON.parse(x) : null; } localStorage.setItem('shar:' + k, JSON.stringify(v)); } catch (e) { return null; } }
  function money(n) { return String(Math.round(+n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
  function price(p) { return p.price > 0 ? money(p.price) + ' ₸' : 'цена по запросу'; }
  function normPhone(raw) {
    var d = String(raw || '').replace(/\D/g, '');
    if (d.length === 11 && d.charAt(0) === '8') d = '7' + d.slice(1);
    if (d.length === 10) d = '7' + d;
    return (d.length === 11 && d.charAt(0) === '7') ? d : '';
  }
  function localDay() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  var ERR = {
    need_consent: 'Отметьте согласие на обработку персональных данных — без него отправить нельзя.', consent_required: 'Отметьте согласие на обработку персональных данных — без него отправить нельзя.',
    no_gateway: 'Витрина ещё не подключена к таблице: владельцу нужно подключить шлюз через Единый пульт «ГИНЦ ЗКО».',
    network: 'Нет связи с интернетом или сервером. Проверьте соединение и попробуйте ещё раз.',
    bad_reply: 'Сервер ответил не так, как ожидалось. Владельцу нужно проверить развёртывание скрипта (доступ «Все») и подключить шлюз через Единый пульт «ГИНЦ ЗКО».',
    sheet_error: 'Не удаётся открыть Google Таблицу магазина. Владельцу нужно проверить ссылку на таблицу и доступ к ней (пульт → «ВСЁ В ОДНОМ»).',
    server_error: 'Сервер временно не справился. Попробуйте через минуту или закажите в WhatsApp.',
    busy: 'Сейчас много запросов. Подождите минуту.', too_long: 'Сообщение слишком длинное — не больше 300 символов.', too_many: 'Слишком много обращений подряд. Подождите немного или напишите в WhatsApp.',
    bad_name: 'Укажите имя (не короче 2 букв).', bad_phone: 'Телефон указан неверно. Нужен номер вида +7 777 123 45 67.',
    need_address: 'Для доставки укажите адрес.', bad_date: 'Дата указана неверно.', bad_item: 'Одной из позиций уже нет в продаже. Обновите страницу и соберите корзину заново.',
    empty_cart: 'Корзина пуста.', bad_text: 'Напишите текст отзыва (не короче 3 знаков).', bad_rating: 'Поставьте оценку от 1 до 5 звёзд.',
    bad_vlink: 'Ссылка должна вести на Instagram Reels, TikTok или YouTube Shorts (начинаться с https://).', video_big: 'Видео тяжелее 19,9 МБ — обрежьте фрагмент.', bad_video: 'Видео не подошло (нужен MP4, MOV или WebM).', video_tg: 'Телеграм не принял видео, попробуйте ещё раз.', no_video: 'Видео не найдено.', video_unavailable: 'Видео сейчас недоступно, попробуйте позже.',
    bad_photo: 'Фото не подошло (нужен JPEG, PNG или WebP).', photo_big: 'Фото слишком большое, выберите другое.', no_photo: 'Фото не найдено.', photo_unavailable: 'Фото сейчас недоступно.',
    bad_master: 'Неверный пароль.', promo_bad: 'Такого промокода нет или он уже не действует.', promo_empty: 'Введите промокод.', bad_gift_name: 'Укажите имя получателя подарка.', bad_gift_phone: 'Телефон получателя указан неверно.'
  };
  Object.assign(ERR, {
    adm_bad: 'Пароль не подошёл.', adm_locked: 'Вход временно заблокирован.', adm_auth: 'Сессия закончилась — войдите снова.', adm_nopw: 'Пароль администратора ещё не записан в шлюз (пульт автора → «ОБНОВИТЬ ОБЛАЧНЫЙ ШЛЮЗ»).',
    not_empty: 'В плитке есть вложенные плитки или наборы — сначала перенесите или удалите их.', too_deep: 'Слишком много этажей.', too_short: 'Слишком коротко — минимум 2 знака.', no_stock: 'Позиция не найдена.', no_cat: 'Плитка не найдена.', no_product: 'Набор не найден.',
    no_photo_chat: 'Бот ещё не знает, куда слать фото: откройте бота и отправьте /start.', photo_tg: 'Телеграм не принял фото.', bad_qty: 'Введите число.',
    game_off: 'Игра сейчас выключена.', game_over: 'На сегодня попытки закончились — приходите завтра!', bad_cell: 'Эта карточка уже открыта.', bad_dev: 'Не удалось определить устройство. Обновите страницу.',
    prize_bad: 'Купон приза недействителен или уже использован — он убран из корзины.', duplicate_wait: 'Запрос уже обрабатывается — подождите несколько секунд.',
    no_photo_channel: 'Канал для фото не настроен: владельцу нужно указать «Канал фото» в админке (Единый пульт «ГИНЦ ЗКО»).', bad_channel: 'Номер канала указан неверно (нужен вид -100…).', game_noprize: 'Включите хотя бы один приз.',
    ai_off: 'ИИлона сейчас отдыхает — загляните позже или напишите нам в WhatsApp.', protected: 'Этот пункт защищён и не удаляется.', in_use: 'Пункт используется — сначала перенесите связанные записи.', bad_cat: 'Выберите категорию из списка.', dup_phone: 'Клиент с таким телефоном уже есть.', bad_sum: 'Проверьте сумму.', use_cancel: 'Для отмены нажмите «Отмена» и выберите исход.', no_cost: 'Укажите затраты.', already: 'Уже выполнено.', forbidden: 'Доступ запрещён.', locked: 'Слишком много попыток. Подождите.', bad_list: 'Неизвестный список.', too_many: 'Слишком много запросов. Подождите.', dup_name: 'Такое название уже есть.', bad_status: 'Неизвестный статус.', bad_date: 'Проверьте дату.', bad_price: 'Проверьте цену.',
    no_gemini_key: 'ИИ не подключён: ключ Gemini хранится в Свойствах скрипта шлюза. Автору нужно передать его через защищённую форму в админке.', gemini_fail: 'Сервис ИИ сейчас не ответил. Подождите минуту и повторите.', ai_bad: 'ИИ вернул непонятный ответ. Повторите попытку.',
    bad_price: 'Укажите цену набора в тенге (число больше нуля).', no_options: 'Дополнительных опций пока нет — создайте их в «➕ Дополнительные опции».', opts_off: 'Все дополнительные опции сейчас выключены — откройте «➕ Дополнительные опции», укажите цены и включите нужные.', no_filters: 'Меток для фильтра пока нет: создайте их в «🎛️ Фильтры витрины».', bad_mode: 'Действие не распознано. Обновите страницу и повторите.', nothing: 'Выбранные фото уже использованы или удалены — обновите «Склад фото».', no_items: 'Список позиций пуст.', busy: 'Слишком много обращений — подождите минуту.', bad_gemini: 'Ключ Gemini выглядит неверно.'
  });
  function errText(e) { return ERR[e && e.code] || 'Что-то пошло не так. Попробуйте ещё раз или напишите в WhatsApp.'; }
  function api(action, data, keep) {
    if (!CFG.gateway) return Promise.reject({ code: 'no_gateway' });
    return fetch(CFG.gateway, { method: 'POST', keepalive: !!keep, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ action: action }, data || {})) })
      .then(function (r) { return r.text(); }, function () { throw { code: 'network' }; })
      .then(function (t) { var j; try { j = JSON.parse(t); } catch (e) { throw { code: 'bad_reply' }; } if (!j || !j.ok) throw { code: (j && j.error) || 'server_error', wait: j && j.wait, left: j && j.left, kids: j && j.kids, sets: j && j.sets, detail: j && j.detail }; return j; });
  }
  /* ---------- тихая статистика ---------- */
  function track(k, p) { if (isAdminDev()) return; TQ.push(p ? { k: k, p: p } : { k: k }); clearTimeout(TT); TT = setTimeout(flush, 8000); }
  function flush() {
    if (isAdminDev()) { TQ.length = 0; return; }
    if (!TQ.length || !CFG.gateway) return;
    var ev = TQ.splice(0, 30); api('track', { events: ev, dev: devId() }, true).then(function () {}, function () {});
  }
  function seen(id) { if (SEEN[id]) return; SEEN[id] = 1; track('view', id); }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') flush(); });
  window.addEventListener('pagehide', flush);
  /* ---------- фото: ленивая загрузка с очередью ---------- */
  function loadPhoto(id) {
    if (PH[id]) return Promise.resolve(PH[id]);
    if (PHP[id]) return PHP[id];
    PHP[id] = pcGet(id).then(function (d) {
      if (d) { PH[id] = d; return d; }
      return new Promise(function (res, rej) { QUEUE.push({ id: id, res: res, rej: rej }); pump(); });
    });
    return PHP[id];
  }
  /* фото хранятся в кэше браузера (Cache Storage) по file_id: повторно со шлюза не скачиваются */
  function pcGet(id) { try { return caches.open('ph-v1').then(function (c) { return c.match('/__ph/' + encodeURIComponent(id)); }).then(function (r) { return r ? r.text() : null; }).catch(function () { return null; }); } catch (e) { return Promise.resolve(null); } }
  function pcPut(id, d) { try { caches.open('ph-v1').then(function (c) { return c.put('/__ph/' + encodeURIComponent(id), new Response(d)); }).catch(function () {}); } catch (e) {} }
  function pump() {
    while (BUSY < 3 && QUEUE.length) {
      (function (j) {
        BUSY++;
        api('photo', { id: j.id, t: S.admT || undefined }).then(function (r) { PH[j.id] = r.data; pcPut(j.id, r.data); j.res(r.data); }, function (e) { delete PHP[j.id]; j.rej(e); }).then(function () { BUSY--; pump(); });
      })(QUEUE.shift());
    }
  }
  var IO = null;
  function hydrate() {
    var els = document.querySelectorAll('[data-fid]:not([data-done])');
    if (!els.length) return;
    function go(el) { el.setAttribute('data-done', '1'); loadPhoto(el.getAttribute('data-fid')).then(function (d) { var im = document.createElement('img'); im.alt = ''; im.src = d; el.appendChild(im); }, function () {}); }
    if (!('IntersectionObserver' in window)) { els.forEach(go); return; }
    if (!IO) IO = new IntersectionObserver(function (en) { en.forEach(function (x) { if (x.isIntersecting) { IO.unobserve(x.target); go(x.target); } }); }, { rootMargin: '200px' });
    els.forEach(function (el) { IO.observe(el); });
  }
  /* ---------- данные ---------- */
  /* ---------- v2.2.12: данные сайта (адрес, график, рейтинг, 2ГИС) — из админки, иначе из config.json, иначе значения по умолчанию ---------- */
  function site() {
    var o = {}, k, a = SITE_DEF, b = CFG.site || {}, c = (S.shop && S.shop.settings && S.shop.settings.site) || {};
    for (k in a) o[k] = a[k];
    [b, c].forEach(function (x) { for (k in x) if (x[k] !== undefined && x[k] !== null && x[k] !== '') o[k] = x[k]; });
    if (c.upsell) o.upsell = c.upsell; if (c.reviews) o.reviews = c.reviews;
    return o;
  }
  var TR = { 'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'е': 'e', 'ё': 'e', 'ж': 'zh', 'з': 'z', 'и': 'i', 'й': 'y', 'к': 'k', 'л': 'l', 'м': 'm', 'н': 'n', 'о': 'o', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u', 'ф': 'f', 'х': 'kh', 'ц': 'ts', 'ч': 'ch', 'ш': 'sh', 'щ': 'shch', 'ъ': '', 'ы': 'y', 'ь': '', 'э': 'e', 'ю': 'yu', 'я': 'ya', 'қ': 'k', 'ғ': 'g', 'ә': 'a', 'ө': 'o', 'ү': 'u', 'ұ': 'u', 'һ': 'h', 'і': 'i', 'ң': 'n' };
  function slugify(t) { return String(t || '').toLowerCase().split('').map(function (ch) { return TR[ch] !== undefined ? TR[ch] : ch; }).join('').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60); }
  var SLUGS = null, SLUGN = -1;
  function slugMap() {
    var l = (S.shop && S.shop.products) || []; if (SLUGS && SLUGN === l.length) return SLUGS;
    var m = {}, used = {}; l.forEach(function (p) { var b = slugify(p.title) || 'item', k = b; if (used[k]) k = b + '-' + slugify(p.id); used[k] = 1; m[p.id] = k; });
    SLUGN = l.length; return (SLUGS = m);
  }
  function itemSlug(p) { return slugMap()[p.id] || slugify(p.title) || 'item'; }
  function findBySlug(k) { var l = (S.shop && S.shop.products) || [], m = slugMap(); return l.filter(function (p) { return m[p.id] === k; })[0] || null; }
  function seoItem(p) { var m = (S.shop && S.shop.settings && S.shop.settings.seo_items) || {}; return m[p.id] || {}; }
  function seoDesc(p) {
    var it = seoItem(p); if (it.d) return it.d;
    var c = compLines(p).slice(0, 3).join(', ').replace(/[.\s]+$/, ''), t = setLabel(p) + ' — воздушные шары в Уральске' + (c ? ': ' + c : '') + '. ' + (p.price > 0 ? 'Цена ' + money(p.price) + ' ₸. ' : '') + 'Заказ в WhatsApp.';
    return t.slice(0, 160);
  }
  function seoAlt(p) { return seoItem(p).a || (setLabel(p) + ' — композиция из воздушных шаров, Уральск'); }
  var SEO0 = null;
  function setMeta(sel, create, val) {
    var el = document.head.querySelector(sel); if (!el) { el = document.createElement(create[0]); for (var k in create[1]) el.setAttribute(k, create[1][k]); document.head.appendChild(el); }
    el.setAttribute(create[2] || 'content', val);
  }
  function setLd(id, obj) { var el = document.getElementById(id); if (!obj) { if (el) el.remove(); return; } if (!el) { el = document.createElement('script'); el.type = 'application/ld+json'; el.id = id; document.head.appendChild(el); } el.textContent = JSON.stringify(obj); }
  function seoBase() {
    if (!SEO0) SEO0 = { title: document.title, desc: (document.head.querySelector('meta[name=description]') || {}).content || '' };
    var st = site(), nm = setting('shop_name') || 'Миллион шаров', city = setting('city') || 'г. Уральск';
    if (st.gsc) setMeta('meta[name="google-site-verification"]', ['meta', { name: 'google-site-verification' }], st.gsc);
    if (st.ywm) setMeta('meta[name="yandex-verification"]', ['meta', { name: 'yandex-verification' }], st.ywm);
    var biz = { '@context': 'https://schema.org', '@type': 'LocalBusiness', name: nm, url: siteBase(), telephone: '+' + waNum(), address: { '@type': 'PostalAddress', streetAddress: st.addr + (st.place ? ', ' + st.place : '') + (st.floor ? ', ' + st.floor : ''), addressLocality: 'Уральск', addressCountry: 'KZ' }, openingHours: st.hours };
    if (+st.rcount > 0 && +st.rating > 0) biz.aggregateRating = { '@type': 'AggregateRating', ratingValue: +st.rating, reviewCount: +st.rcount };
    var sm = []; if (st.gis) sm.push(st.gis); if (setting('instagram')) sm.push(setting('instagram')); if (sm.length) biz.sameAs = sm;
    setLd('ld-biz', biz);
  }
  function applySeo(p) {
    seoBase(); var st = site(), nm = setting('shop_name') || 'Миллион шаров', url = setUrl(p), d = seoDesc(p), ti = setLabel(p) + (p.title && p.title !== setLabel(p) ? ' — ' + p.title : '') + ' • ' + nm + ', Уральск', img = photoUrl(p);
    var q = String(p.seoq || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean), kw = q.join(', ');
    if (q.length && d.length < 150) { var ad = q.slice(0, 2).join(', '); d = (d.replace(/\s+$/, '') + ' ' + ad.charAt(0).toUpperCase() + ad.slice(1) + '.').slice(0, 220); }   // поисковые запросы — только в мета-теги и микроразметку, на витрине их не видно
    document.title = ti; setMeta('meta[name=description]', ['meta', { name: 'description' }], d); if (kw) setMeta('meta[name=keywords]', ['meta', { name: 'keywords' }], kw);
    setMeta('meta[property="og:title"]', ['meta', { property: 'og:title' }], ti); setMeta('meta[property="og:description"]', ['meta', { property: 'og:description' }], d);
    setMeta('meta[property="og:url"]', ['meta', { property: 'og:url' }], url); setMeta('meta[property="og:type"]', ['meta', { property: 'og:type' }], 'product');
    if (img) setMeta('meta[property="og:image"]', ['meta', { property: 'og:image' }], img);
    setMeta('link[rel=canonical]', ['link', { rel: 'canonical' }, 'href'], url);
    var ld = { '@context': 'https://schema.org', '@type': 'Product', name: p.title, description: d, sku: String(p.id), brand: { '@type': 'Brand', name: nm } };
    if (img) ld.image = [img]; if (kw) ld.keywords = kw;
    if (p.price > 0) ld.offers = { '@type': 'Offer', priceCurrency: 'KZT', price: String(Math.round(p.price)), availability: 'https://schema.org/InStock', url: url };
    if (+st.rcount > 0 && +st.rating > 0) ld.aggregateRating = { '@type': 'AggregateRating', ratingValue: +st.rating, reviewCount: +st.rcount };
    setLd('ld-prod', ld);
  }
  function resetSeo() {
    if (SEO0) { document.title = SEO0.title; setMeta('meta[name=description]', ['meta', { name: 'description' }], SEO0.desc); }
    ['og:title', 'og:description', 'og:url', 'og:type', 'og:image'].forEach(function (k) { var e = document.head.querySelector('meta[property="' + k + '"]'); if (e) e.remove(); });
    var cn = document.head.querySelector('link[rel=canonical]'); if (cn) cn.remove(); var kk = document.head.querySelector('meta[name=keywords]'); if (kk) kk.remove(); setLd('ld-prod', null);
  }
  function setting(k) { return (S.shop && S.shop.settings && S.shop.settings[k]) || ''; }
  function waNum() { return normPhone(setting('whatsapp')) || CFG.wa; }
  function bookUrl() { return setting('booking_url') || CFG.booking || ''; }
  function prod(id) { return ((S.shop && S.shop.products) || []).filter(function (p) { return p.id === id; })[0]; }
  function catOf(p) { return ((S.shop && S.shop.categories) || []).filter(function (c) { return c.id === p.category; })[0]; }
  function cartCount() { var n = 0, k; for (k in S.cart) n += S.cart[k]; for (k in S.singles) n += S.singles[k]; return n; }
  function save() { ls('favs', S.favs); ls('cart', S.cart); ls('addons', S.addons); ls('singles', S.singles); }
  function saveDraft() { var f = S.form; ls('draft', { hdate: f.hdate, name: f.name, phone: f.phone, address: f.address, kind: f.kind, wish: f.wish, rname: f.rname, rphone: f.rphone, gift: f.gift }); }
  function loadShop() {
    return api('shop').then(function (r) { S.shop = r; S.err = ''; ls('shop', r); }, function (e) {
      if (S.shop) { S.err = 'Показана сохранённая версия витрины: ' + errText(e); } else { S.shop = null; S.err = errText(e); }
    });
  }
  function budgetOk(p) {
    var b = S.budget; if (b === 'all') return true;
    if (!(p.price > 0)) return false;
    return b === 'lt5' ? p.price < 5000 : b === 'mid' ? (p.price >= 5000 && p.price < 10000) : p.price >= 10000;
  }
  function cats() { return (S.shop && S.shop.categories) || []; }
  function catById(id) { return cats().filter(function (c) { return c.id === id; })[0]; }
  function subsOf(id) { return cats().filter(function (c) { return c.parent === id; }); }
  function topCats() { return cats().filter(function (c) { return !c.parent; }); }
  function descIds(id, d) { var out = [id]; if ((d || 0) < 8) subsOf(id).forEach(function (c) { out = out.concat(descIds(c.id, (d || 0) + 1)); }); return out; }
  function countIn(id) { var ids = descIds(id); return ((S.shop && S.shop.products) || []).filter(function (p) { return ids.indexOf(p.category) >= 0; }).length; }
  /* ----- v2.1.3: панель «🎛️ Фильтр» (категории задаёт администратор в админке) ----- */
  function fCats() { return ((S.shop && S.shop.filters) || []).filter(function (f) { return f.values && f.values.length; }); }
  function priceRange(label) {
    var t = String(label).toLowerCase(), n = (t.replace(/\s/g, '').match(/\d+/g) || []).map(Number);
    if (!n.length) return null;
    if (/^\s*до/.test(t)) return [0, n[0]];
    if (/^\s*от/.test(t)) return [n[0], Infinity];
    return n.length > 1 ? [n[0], n[1]] : [n[0], n[0]];
  }
  function fMatch(p, f, sel) {
    if (f.kind === 'price') {
      if (!(p.price > 0)) return false;
      return sel.some(function (v) { var r = priceRange(v); return r && p.price >= r[0] && (r[1] === Infinity ? true : (r[0] === 0 ? p.price < r[1] : p.price < r[1] || p.price === r[1] && r[0] === r[1])); });
    }
    var own = (p.filt && p.filt[f.id]) || [], hay = null;
    return sel.some(function (v) {
      var lv = v.toLowerCase();
      if (own.some(function (x) { return String(x).toLowerCase() === lv; })) return true;
      if (f.id === 'color' && (p.colors || []).some(function (c) { return String(c).toLowerCase() === lv; })) return true;
      if (hay === null) { var c = catOf(p); hay = (p.title + ' ' + (p.description || '') + ' ' + (p.compound || '') + ' ' + (c ? c.title : '') + ' ' + (p.colors || []).join(' ')).toLowerCase(); }
      var tk = lv.split(/[^a-zа-яё0-9]+/).filter(function (w) { return w.length > 3; });   // старые карточки без меток тоже находятся по тексту (по основам слов)
      return tk.length > 0 && tk.every(function (w) { return hay.indexOf(w.slice(0, -1)) >= 0; });
    });
  }
  function fCount() { var n = 0; fCats().forEach(function (f) { n += ((S.fsel[f.id] || []).length); }); return n; }
  function filtSel(list, sel) {
    var cs = fCats();
    return list.filter(function (p) {
      return cs.every(function (f) { var v = sel[f.id]; return !v || !v.length || fMatch(p, f, v); });
    });
  }
  function filt(list) { return filtSel(list, S.fsel); }
  function plNab(n) { var a = n % 10, b = n % 100; return a === 1 && b !== 11 ? 'набор' : (a >= 2 && a <= 4 && (b < 10 || b >= 20)) ? 'набора' : 'наборов'; }
  /* v2.2.2: живой счётчик — считаем по ВСЕМ категориям каталога (метки, название, описание, состав) */
  function fDraftN() { return filtSel((S.shop && S.shop.products) || [], S.fdraft || {}).length; }
  function fApplyBtn() {
    var n = fDraftN();
    return n > 0 ? '<button class="btn pri" data-act="fapply" type="button">Показать (' + n + ' ' + plNab(n) + ')</button>'
      : '<button class="btn pri dis" data-act="fnone" type="button" disabled>Найдено: 0 наборов</button><small class="fhint">Уберите один фильтр — и наборы появятся</small>';
  }
  function focusOn() { return (S.tab === 'home' || !S.tab) && !S.cat && fCount() > 0; }
  function fChips() {
    var h = '';
    fCats().forEach(function (f) { (S.fsel[f.id] || []).forEach(function (v) { h += '<button class="fchip" data-act="funsel" data-k="' + esc(f.id) + '" data-v="' + esc(v) + '" type="button">' + esc(v) + ' <b>×</b></button>'; }); });
    return '<div class="fchips">' + h + '<button class="fchip all" data-act="fall" type="button">Сбросить всё</button></div>';
  }
  function focusResults() { var l = filt(((S.shop && S.shop.products) || [])); return '<h2 id="fres">🔎 Найдено: ' + l.length + '</h2>' + (l.length ? viewSwitch(true) : '') + gridHTML(l); }
  function filterBtn() { var n = fCount(); return '<button class="fbtn' + (n ? ' on' : '') + '" data-act="fopen" type="button">🎛️ Фильтр' + (n ? '<i>' + n + '</i>' : '') + '</button>'; }
  function filterPanel() {
    var d = S.fdraft || {}, h = '<div class="fp-in"><div class="fp-head"><button class="btn back" data-act="fclose" type="button">← Назад</button><h2>🎛️ Фильтр</h2></div><div class="fp-body">';
    fCats().forEach(function (f) {
      h += '<h3>' + esc((f.icon ? f.icon + ' ' : '') + f.title) + '</h3><div class="chips">' + f.values.map(function (v) {
        return '<button class="chip' + ((d[f.id] || []).indexOf(v) >= 0 ? ' on' : '') + '" data-act="ftog" data-k="' + esc(f.id) + '" data-v="' + esc(v) + '" type="button">' + esc(v) + '</button>'; }).join('') + '</div>';
    });
    if (!fCats().length) h += '<div class="empty">Фильтры пока не настроены.</div>';
    return h + '</div><div class="fp-foot"><button class="btn" data-act="freset" type="button">Сбросить</button><span id="fp-apply">' + fApplyBtn() + '</span></div></div>';
  }
  function fOpen() {
    S.fdraft = JSON.parse(JSON.stringify(S.fsel)); var el = $('#fpanel');
    if (!el) { el = document.createElement('div'); el.id = 'fpanel'; el.className = 'fpanel'; document.body.appendChild(el); }
    el.innerHTML = filterPanel(); document.body.classList.add('fplock'); requestAnimationFrame(function () { el.classList.add('open'); });
  }
  function fClose() { var el = $('#fpanel'); if (el) { el.classList.remove('open'); setTimeout(function () { if (el.parentNode) el.remove(); }, 220); } document.body.classList.remove('fplock'); }
  function searchList() {
    var q = S.q.trim().toLowerCase(), d = q.replace(/[\s₸тг.]/g, ''), num = /^\d{3,7}$/.test(d) ? +d : 0, itn = (aiIntent(q).w || aiIntent(q).o) ? aiIntent(q) : null;
    var res = filt(((S.shop && S.shop.products) || []).filter(function (p) {
      var c = catOf(p), pa = c && c.parent ? catById(c.parent) : null;
      var ps = passOf(p), hay = (p.title + ' ' + p.description + ' ' + (p.compound || '') + ' ' + (c ? c.title : '') + ' ' + (pa ? pa.title : '') + ' ' + p.colors.join(' ') + ' ' + passWords(ps) + ' ' + (seoItem(p).d || '') + ' ' + (seoItem(p).a || '')).toLowerCase();
      if (itn && !aiAllowed(itn.w, itn.o, ps)) return false;   // строгие анти-конфликты и в обычном поиске
      if (hay.indexOf(q) >= 0) return true;
      return num > 0 && p.price > 0 && (p.price <= num * 1.15 || String(p.price).indexOf(d) >= 0);
    }));
    if (num) res.sort(function (a, b) { return Math.abs(a.price - num) - Math.abs(b.price - num); });
    return res;
  }
  function floorProducts() {
    var all = (S.shop && S.shop.products) || [];
    return filt(all.filter(function (p) { return S.sub2 ? p.category === S.sub2 : p.category === S.cat; }));
  }

  /* ---------- добавки ---------- */
  function ad(id) { return S.addons[id] || (S.addons[id] = {}); }
  function adPrice(k) { return +setting('addon_' + k) || 0; }
  function adList(id) {
    var a = S.addons[id] || {}, L = [];
    if (a.digit) L.push('Фольгированная цифра: ' + (a.digitVal || 'уточнить'));
    if (a.text) L.push('Надпись на шаре: ' + (a.textVal || 'уточнить'));
    if (a.card) L.push('Открытка с пожеланием');
    if (a.bag) L.push('Транспортировочный пакет');
    optsChosen(id).forEach(function (o) { L.push(o.title + (o.price > 0 ? ' (+' + money(o.price) + ' ₸)' : '')); });
    return L;
  }
  function optsFor(p) {   // v2.1.3: какие допопции показаны у набора: '' — общий список, '-' — никаких, иначе перечень
    var all = (S.shop && S.shop.options) || [], raw = String(p && p.opts || '');
    if (raw === '-') return []; if (!raw) return all;
    var ids = raw.split(','); return all.filter(function (o) { return ids.indexOf(o.id) >= 0; });
  }
  function optsChosen(id) { var p = prod(id), a = S.addons[id] || {}, o = a.o || {}; return optsFor(p).filter(function (x) { return o[x.id]; }); }
  function adCost(id) { var a = S.addons[id] || {}, c = (a.digit ? adPrice('digit') : 0) + (a.text ? adPrice('text') : 0) + (a.card ? adPrice('card') : 0) + (a.bag ? adPrice('bag') : 0); optsChosen(id).forEach(function (x) { c += +x.price || 0; }); return c; }
  function adHTML(id) {
    var a = S.addons[id] || {}, pr = function (k) { return adPrice(k) > 0 ? ' <small>(+' + money(adPrice(k)) + ' ₸)</small>' : ''; };
    return '<label class="chk"><input type="checkbox" data-ad="digit" data-id="' + esc(id) + '"' + (a.digit ? ' checked' : '') + '> Фольгированная цифра' + pr('digit') + '</label>' +
      (a.digit ? '<input class="adin" data-adv="digitVal" data-id="' + esc(id) + '" placeholder="Какая цифра?" maxlength="10" value="' + esc(a.digitVal || '') + '">' : '') +
      '<label class="chk"><input type="checkbox" data-ad="text" data-id="' + esc(id) + '"' + (a.text ? ' checked' : '') + '> Индивидуальная надпись на шаре' + pr('text') + '</label>' +
      (a.text ? '<input class="adin" data-adv="textVal" data-id="' + esc(id) + '" placeholder="Текст надписи" maxlength="60" value="' + esc(a.textVal || '') + '">' : '') +
      '<label class="chk"><input type="checkbox" data-ad="card" data-id="' + esc(id) + '"' + (a.card ? ' checked' : '') + '> Открытка с пожеланием' + pr('card') + '</label>' +
      '<label class="chk"><input type="checkbox" data-ad="bag" data-id="' + esc(id) + '"' + (a.bag ? ' checked' : '') + '> Транспортировочный пакет' + pr('bag') + '</label>' +
      optsFor(prod(id)).map(function (o) { return '<label class="chk"><input type="checkbox" data-ado="' + esc(o.id) + '" data-id="' + esc(id) + '"' + ((a.o || {})[o.id] ? ' checked' : '') + '> ' + esc(o.title) + (o.price > 0 ? ' <small>(+' + money(o.price) + ' ₸)</small>' : '') + (o.hint ? '<small class="oh"> — ' + esc(o.hint) + '</small>' : '') + '</label>'; }).join('');
  }
  /* ---------- ссылки WhatsApp ---------- */
  /* v2.2.2: защита от случайных нажатий — перед открытием WhatsApp всегда окно подтверждения */
  var waPass = false;
  function openWa(url) {
    var el = document.createElement('div'); el.className = 'wam';
    el.innerHTML = '<div class="wabox"><h3>Перейти в WhatsApp?</h3><p>Откроется мессенджер с готовым сообщением. Если нажали случайно — останьтесь на сайте.</p><button class="btn wa" data-w="go" type="button">🟢 Перейти в WhatsApp</button><button class="btn" data-w="stay" type="button">← Остаться на сайте</button></div>';
    el.addEventListener('click', function (e) { var w = e.target.getAttribute && e.target.getAttribute('data-w'); if (e.target === el || w === 'stay') return el.remove(); if (w === 'go') { el.remove(); window.open(url, '_blank'); } });
    document.body.appendChild(el);
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href*="wa.me/"]'); if (!a) return;
    if (waPass) { waPass = false; return; }
    e.preventDefault(); e.stopImmediatePropagation(); var href = a.href, el = document.createElement('div'); el.className = 'wam';
    el.innerHTML = '<div class="wabox"><h3>Перейти в WhatsApp?</h3><p>Откроется мессенджер с готовым сообщением. Если нажали случайно — останьтесь на сайте.</p><button class="btn wa" data-w="go" type="button">🟢 Перейти в WhatsApp</button><button class="btn" data-w="stay" type="button">← Остаться на сайте</button></div>';
    el.addEventListener('click', function (ev) { var w = ev.target.getAttribute && ev.target.getAttribute('data-w'); if (ev.target === el || w === 'stay') return el.remove(); if (w === 'go') { el.remove(); waPass = true; a.click(); setTimeout(function () { waPass = false; }, 0); } });
    document.body.appendChild(el);
  }, true);
  function waLink(text) { return 'https://wa.me/' + waNum() + '?text=' + encodeURIComponent(text); }
  /* ---------- отрисовка ---------- */
  function busyStrip() {
    var b = setting('busy'); if (!b) return '';
    var d = b === 'today' ? 'сегодня' : b === 'tomorrow' ? 'завтра' : 'сегодня и завтра';
    return '<div class="strip">⚠️ Высокая загруженность на ' + d + ': срочные заказы — только по согласованию. Напишите нам в WhatsApp.</div>';
  }
  function header() {
    var logo = setting('logo'), lid = logo ? logo.split('|')[0] : '', bu = bookUrl(), col = S.hdr || focusOn();
    return busyStrip() + '<div class="hdr' + (col ? ' col' : '') + '"><div class="hrow"><div class="logo' + (col ? ' sm' : '') + '"' + (lid ? ' data-fid="' + esc(lid) + '"' : '') + '>' + (lid ? '' : '<img src="icons/icon-192.png" alt="">') + '</div>' +
      '<div class="hname"><h1>' + esc(setting('shop_name') || 'Миллион шаров') + '</h1><small>' + esc(setting('city') || 'г. Уральск') + ' · <button class="vtag" data-act="admin" type="button">' + VER + '</button></small></div>' +
      '<button class="ib" data-act="theme" aria-label="Тема">🌓</button><button class="ib hb' + (col ? '' : ' pulse') + '" data-act="hdr" aria-label="' + (col ? 'Развернуть шапку' : 'Свернуть шапку') + '">' + (col ? '▼' : '▲') + '</button></div>' +
      (col ? '' : '<p class="hgreet">' + esc(setting('greeting')) + '</p>' + (bu && setting('booking_card') ? '<a class="book" href="' + esc(bu) + '" target="_blank" rel="noopener">📅 Забронировать дату в Онлайн-записях<i>VIP Premium</i></a>' : '')) + '</div>';
  }
  function priceBlock(p) {
    if (p.old_price > p.price && p.price > 0) return '<div class="price"><span class="old">' + money(p.old_price) + ' ₸</span> ' + money(p.price) + ' ₸</div>';
    return '<div class="price">' + price(p) + '</div>';
  }
  function saleOf(p) { return p.old_price > p.price && p.price > 0 ? Math.round((1 - p.price / p.old_price) * 100) : 0; }
  function cardBig(p, full) {
    var c = catOf(p), ph = p.photos[0], fav = S.favs.indexOf(p.id) >= 0, bu = bookUrl(), sale = saleOf(p);
    return '<div class="card' + (S.hl === p.id ? ' hl' : '') + '" data-card="' + esc(p.id) + '"><div class="ph" data-act="zoom" data-id="' + esc(p.id) + '" role="img" aria-label="' + esc(seoAlt(p)) + '"' + (ph ? ' data-fid="' + esc(ph.t) + '"' : '') + '>' + (ph ? '' : '🎈') +
      (p.hit ? '<span class="hit">🔥 Хит продаж</span>' : '') + (sale ? '<span class="sale">-' + sale + '%</span>' : '') + (p.photos.length > 1 ? '<span class="cnt">📷 ' + p.photos.length + '</span>' : '') + '</div>' +
      '<div class="cb"><h3>' + esc(p.title) + '</h3>' + priceBlock(p) +
      (p.colors.length ? '<div class="dots">' + p.colors.map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('') + '</div>' : '') +
      (full ? '<div class="zrow"><button class="btn blue" data-act="zoom" data-id="' + esc(p.id) + '" type="button">🔍 Увеличить</button><button class="btn blue" data-act="shareset" data-id="' + esc(p.id) + '" type="button">🔗 Поделиться товаром</button></div><div class="sost"><h3>📋 Состав</h3>' + (descHTML(p) || '<p class="pre">Состав уточняйте в WhatsApp.</p>') + '</div>' : (hasDesc(p) ? '<details data-seen="' + esc(p.id) + '"><summary>Описание / состав</summary>' + descHTML(p) + '</details>' : '')) +
      '<details data-seen="' + esc(p.id) + '"><summary>➕ Добавки к заказу</summary><div class="adbox" data-adbox="' + esc(p.id) + '">' + adHTML(p.id) + '</div></details>' +
      (full ? videoHTML(p) : '') + '<a class="btn wa" data-act="wa" data-id="' + esc(p.id) + '" href="' + esc(waProduct(p)) + '" target="_blank" rel="noopener">💬 Заказать / Спросить в WhatsApp в 1 клик</a>' +
      '<div class="row">' + (full ? '' : '<button class="btn" data-act="detail" data-id="' + esc(p.id) + '" type="button">Подробнее</button>') + cbHTML(p.id, '') + '<button class="btn fav ico' + (fav ? ' on' : '') + '" data-act="fav" data-id="' + esc(p.id) + '" aria-label="В избранное" type="button">' + (fav ? '❤️' : '🤍') + '</button><button class="shr" data-act="shareset" data-id="' + esc(p.id) + '" type="button" aria-label="Поделиться"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 10.5l6.8-4M8.6 13.5l6.8 4"/></svg></button></div>' +
      (c && c.booking && bu ? '<a class="btn bk" href="' + esc(bu) + '" target="_blank" rel="noopener">📅 Забронировать дату в Онлайн-записях</a>' : '') + (full ? similarHTML(p) : '') + '</div></div>';
  }
  function similarHTML(p) {
    var l = ((S.shop && S.shop.products) || []).filter(function (x) { return x.id !== p.id && x.category === p.category; }).slice(0, 6);
    if (!l.length) return '';
    return '<h3 class="simh">✨ Похожие наборы</h3><div class="topr">' + l.map(function (x) { var ph = x.photos[0]; return '<button class="topc" data-act="detail" data-id="' + esc(x.id) + '" type="button"><span class="tph"' + (ph ? ' data-fid="' + esc(ph.t) + '"' : '') + '>' + (ph ? '' : '🎈') + '</span><b>' + esc(setLabel(x)) + '</b><i>' + esc(price(x)) + '</i></button>'; }).join('') + '</div>';
  }
  function gridHTML(list) {
    if (!list.length) return '<div class="empty">🎈 Ничего не найдено.<br>Измените поиск или фильтр — или напишите нам в WhatsApp, подберём под ваш праздник!</div>';
    return '<div class="grid v-' + vm() + '">' + list.map(function (p) { return card(p); }).join('') + '</div>';
  }
  function topHTML() {
    var t = (S.shop.top || []).map(function (x, i) { return { p: prod(x.id), i: i }; }).filter(function (x) { return x.p; });
    if (!t.length) return '';
    return '<h2>🏆 ТОП-5 популярных наборов</h2><div class="topr">' + t.map(function (x) {
      var ph = x.p.photos[0];
      return '<button class="topc" data-act="top" data-id="' + esc(x.p.id) + '"><span class="gold">🏆 ТОП-' + (x.i + 1) + '</span><span class="tph"' + (ph ? ' data-fid="' + esc(ph.t) + '"' : '') + '>' + (ph ? '' : '🎈') + '</span><b>' + esc(x.p.title) + '</b><i>' + esc(price(x.p)) + '</i></button>';
    }).join('') + '</div>';
  }
  function tileHTML(c, act) {
    return '<button class="tile" data-act="' + act + '" data-id="' + esc(c.id) + '"><span class="tp"' + (c.cover ? ' data-fid="' + esc(c.cover) + '"' : '') + '>' + (c.cover ? '' : '<b>' + esc(c.emoji) + '</b>') + '</span><span class="tn"><i>' + esc(c.title) + '</i><em>' + countIn(c.id) + '</em></span></button>';
  }
  function chipsHTML() { return ''; }
  function chipsHTML_old() {
    var sh = S.shop, h = '<div class="chips">' + [['all', 'Все'], ['lt5', 'До 5 000 ₸'], ['mid', '5 000 – 10 000 ₸'], ['gt', 'От 10 000 ₸']].map(function (b) { return '<button class="chip bud' + (S.budget === b[0] ? ' on' : '') + '" data-act="budget" data-id="' + b[0] + '">' + b[1] + '</button>'; }).join('') + '</div>';
    if (sh.colors && sh.colors.length) h += '<div class="chips">' + sh.colors.map(function (c) { return '<button class="chip' + (S.color === c ? ' on' : '') + '" data-act="color" data-id="' + esc(c) + '">' + esc(c) + '</button>'; }).join('') + '</div>';
    return h;
  }
  function resultsHTML() { var l = searchList(); return '<h2>🔎 Найдено: ' + l.length + '</h2>' + (l.length ? viewSwitch(true) : '') + gridHTML(l); }
  function floorBar(cur) {
    return '<div class="fbar"><button class="btn back" data-act="back">← Назад</button><h2>' + esc(cur.emoji + ' ' + cur.title) + '</h2></div>';
  }
  function viewFloor() {
    var c = catById(S.cat); if (!c) { S.cat = ''; S.sub2 = ''; return viewHome(); }
    var cur = S.sub2 ? (catById(S.sub2) || c) : c, subs = subsOf(cur.id), h = floorBar(cur);
    if (subs.length) {
      h += '<div class="tiles">' + subs.map(function (x) { return tileHTML(x, 'subcat'); }).join('') + '</div>';
      var own = floorProducts(); if (own.length) h += '<h2>Ещё в этой категории</h2>' + gridHTML(own);
      return h;
    }
    return h + '<div class="search">' + filterBtn() + '</div>' + viewSwitch() + gridHTML(floorProducts());
  }
  function reelsOn() {
    if (S.tab !== 'home' || !S.cat || S.view !== 'reels' || !S.shop) return false;
    if (subsOf(S.sub2 || S.cat).length) return false;
    return floorProducts().length > 0;
  }
  function slide(p) {
    var fav = S.favs.indexOf(p.id) >= 0, sale = saleOf(p), ph = p.photos;
    return '<section class="slide" data-slide="' + esc(p.id) + '"><div class="rph"><div class="rtrack">' + (ph.length ? ph.map(function (x, i) { return '<div class="rs" data-fid="' + esc(x.t) + '" data-full="' + esc(x.f) + '" data-act="zoom" data-id="' + esc(p.id) + '" data-i="' + i + '"></div>'; }).join('') : '<div class="rs">🎈</div>') + '</div>' +
      (p.hit ? '<span class="hit">🔥 Хит продаж</span>' : '') + (sale ? '<span class="sale">-' + sale + '%</span>' : '') + (ph.length > 1 ? '<span class="rcnt">1 / ' + ph.length + '</span>' : '') + '</div>' +
      '<div class="rinfo"><h3>' + esc(p.title) + '</h3>' + priceBlock(p) +
      '<div class="rbtn"><button class="btn blue" data-act="zoom" data-id="' + esc(p.id) + '">🔍 Увеличить</button><button class="btn" data-act="comp" data-id="' + esc(p.id) + '">📋 Состав</button><button class="btn rb fav' + (fav ? ' on' : '') + '" data-act="fav" data-id="' + esc(p.id) + '">' + (fav ? '❤️' : '🤍') + '</button><button class="shr" data-act="shareset" data-id="' + esc(p.id) + '" type="button" aria-label="Поделиться"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 10.5l6.8-4M8.6 13.5l6.8 4"/></svg></button>' + cbHTML(p.id, 'rb') + '</div>' +
      videoHTML(p) + '<a class="btn wa" data-act="wa" data-id="' + esc(p.id) + '" href="' + esc(waProduct(p)) + '" target="_blank" rel="noopener">🟢 ЗАКАЗАТЬ В WHATSAPP</a></div>' +
      '<div class="sheet"><button class="btn" data-act="comp" data-id="' + esc(p.id) + '">✕ Закрыть</button><h3>' + esc(p.title) + '</h3>' + (descHTML(p) || '<p class="pre">Состав уточняйте в WhatsApp.</p>') + (p.colors.length ? '<div class="dots">' + p.colors.map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('') + '</div>' : '') + '<h3 style="margin-top:12px">➕ Добавки к заказу</h3><div class="adbox" data-adbox="' + esc(p.id) + '">' + adHTML(p.id) + '</div></div></section>';
  }
  function reelsHTML() {
    var cur = S.sub2 ? (catById(S.sub2) || catById(S.cat)) : catById(S.cat), list = floorProducts();
    return '<div class="reelsw"><div class="rbar"><button class="btn back" data-act="back">←</button><b>' + esc(cur.emoji + ' ' + cur.title) + '</b><span class="rn">' + list.length + '</span><button class="chip" data-act="vmode" data-id="grid">📋 Списком</button></div><div class="rscroll" id="rscroll">' + list.map(slide).join('') + '</div></div>';
  }

  /* ---------- блоки «Успей забрать» и «В наличии в студии» ---------- */
  function readyLeft(r) { if (!r.hide_at) return ''; var t = new Date(String(r.hide_at).replace(' ', 'T')).getTime() - Date.now(); if (!(t > 0)) return ''; var h = Math.floor(t / 36e5), m = Math.floor(t % 36e5 / 6e4); return '⏳ ещё ' + (h ? h + ' ч ' : '') + m + ' мин'; }
  function readyCard(r, blk) {
    var ph = r.photos && r.photos[0], pr = r.sale || r.price, msg = (blk === 'fast' ? '🔥 Хочу забрать готовое: ' : '🎈 Хочу из наличия в студии: ') + r.title + ' — ' + money(pr) + ' ₸';
    return '<div class="rdy"><div class="ph"' + (ph ? ' data-fid="' + esc(ph.t) + '"' : '') + '>' + (ph ? '' : '🎈') + '</div><div class="cb"><h3>' + esc(r.title) + '</h3>' +
      '<div class="price">' + (r.sale ? '<span class="old">' + money(r.price) + ' ₸</span> <b class="act">' + money(r.sale) + ' ₸</b>' : money(r.price) + ' ₸') + '</div>' +
      (r.description ? '<p class="muted">' + esc(r.description) + '</p>' : '') + (r.dprice ? '<p class="muted">🚚 Доставка: ' + money(r.dprice) + ' ₸' + (r.dnote ? ' · ' + esc(r.dnote) : '') + '</p>' : r.dnote ? '<p class="muted">🚚 ' + esc(r.dnote) + '</p>' : '') +
      (readyLeft(r) ? '<div class="tmr">' + readyLeft(r) + '</div>' : '') + '<a class="btn wa" href="' + esc(waLink(msg)) + '" target="_blank" rel="noopener">🟢 ЗАКАЗАТЬ В WHATSAPP</a></div></div>';
  }
  function readyHTML() {
    var rd = S.shop && S.shop.ready; if (!rd) return '';
    function one(k, title, sub) { var l = (rd.on && rd.on[k] === false) ? [] : (rd[k] || []).filter(function (r) { return !r.hide_at || new Date(String(r.hide_at).replace(' ', 'T')).getTime() > Date.now(); }); return l.length ? '<h2>' + title + '</h2><p class="muted">' + sub + '</p><div class="rdyr">' + l.map(function (r) { return readyCard(r, k); }).join('') + '</div>' : ''; }
    return one('fast', '⚡ Успей забрать • Готово прямо сейчас', 'Собранные наборы со скидкой — забирайте сегодня') + one('studio', '🎈 В наличии в студии (без ожидания)', 'Готовые композиции — можно забрать сразу');
  }
  function viewHome() {
    var sh = S.shop, h = '';
    if (!sh) return '<div class="err">' + esc(S.err) + '</div><button class="btn pri" data-act="retry">🔄 Повторить</button>';
    if (S.cat) return viewFloor();
    h += (S.err ? '<div class="err">' + esc(S.err) + '</div>' : '');
    var foc = focusOn();
    if (!foc) h += aiBtnHTML() + readyHTML() + topHTML();
    h += '<div class="search">' + filterBtn() + '<div class="sbox"><input id="q" type="search" enterkeyhint="search" placeholder="🔍 Поиск: название, состав, цена" value="' + esc(S.q) + '" autocomplete="off"><button class="qx' + (S.q ? '' : ' hid') + '" id="qclr" data-act="clearq" type="button" aria-label="Очистить поиск">×</button></div></div>';
    if (foc) return h + fChips() + '<div id="sres">' + (S.q.trim() ? resultsHTML() : focusResults()) + '</div>';
    h += chipsHTML();
    h += '<div id="tilesbox" class="' + (S.q.trim() ? 'hid' : '') + '"><div class="tiles">' + topCats().map(function (c) { return tileHTML(c, 'cat'); }).join('') + '</div></div><div id="sres">' + (S.q.trim() ? resultsHTML() : '') + '</div>';
    return h;
  }
  function viewFav() {
    var l = S.favs.map(prod).filter(Boolean);
    return (S.ret ? '<button class="btn" data-act="goback" type="button">' + esc(S.ret.label) + '</button>' : '') + '<h2>❤️ Избранное</h2>' + (l.length ? gridHTML(l) : '<div class="empty">Здесь будут товары, которые вы отметили ❤️</div>');
  }
  function cbInner(id, cls) {
    var q = S.cart[id] || 0, e = esc(id);
    if (!q) return '<button class="btn pri cbb ' + cls + '" data-act="cbadd" data-id="' + e + '" type="button" aria-label="В корзину">' + (cls === 'ico' ? '🛒' : '🛒 В корзину') + '</button>';
    return '<span class="cbw ' + cls + '"><button class="btn" data-act="cbdec" data-id="' + e + '" type="button" aria-label="Убавить">−</button><b>✅ В корзине: ' + q + '</b><button class="btn" data-act="cbinc" data-id="' + e + '" type="button" aria-label="Добавить">+</button></span>';
  }
  function cbHTML(id, cls) { return '<span class="cbs" data-cb="' + esc(id) + '" data-cls="' + cls + '">' + cbInner(id, cls) + '</span>'; }
  function cbRefresh(id) {
    Array.prototype.forEach.call(document.querySelectorAll('.cbs'), function (w) { if (w.getAttribute('data-cb') === String(id)) w.innerHTML = cbInner(id, w.getAttribute('data-cls') || ''); });
  }
  function upsellBox() {
    var l = (site().upsell || []).filter(function (x) { return x && x.title; }); if (!l.length) return '';
    return '<div class="box"><h3>🛍️ С этим часто берут</h3><div class="chips">' + l.map(function (x, i) { var on = !!S.upsell[i]; return '<button class="chip' + (on ? ' on' : '') + '" data-act="upsell" data-id="' + i + '" type="button">' + (on ? '✅ ' : '＋ ') + esc(x.title) + (x.price > 0 ? ' · ' + money(x.price) + ' ₸' : '') + '</button>'; }).join('') + '</div><small class="muted">Выбранное добавится в заявку — администратор подтвердит и посчитает точную сумму.</small></div>';
  }
  function extraWish() {
    var l = (site().upsell || []), a = Object.keys(S.upsell || {}).map(function (i) { return l[i] ? l[i].title : ''; }).filter(Boolean), t = '';
    if (a.length) t += 'С этим берут: ' + a.join(', ') + '. ';
    if (S.form.hdate) t += 'Дата праздника: ' + S.form.hdate + ' (напомнить за 3 дня со скидкой). ';
    return t;
  }
  function cartLines(all) { return Object.keys(S.cart).map(function (id) { return { p: prod(id), q: S.cart[id] }; }).filter(function (x) { return x.p && (all || !(S.off && S.off[x.p.id])); }); }
  function cartOff() { if (!S.off) S.off = ls('cartoff') || {}; return S.off; }
  function singleLines() { return ((S.shop && S.shop.singles) || []).map(function (x) { return { s: x, q: S.singles[x.id] || 0 }; }); }
  function cartTotal() {
    var t = 0; cartLines().forEach(function (x) { t += x.p.price * x.q + adCost(x.p.id); });
    singleLines().forEach(function (x) { t += x.s.price * x.q; }); return t;
  }
  var CADD = {};
  document.addEventListener('toggle', function (e) { var d = e.target, k = d && d.getAttribute && d.getAttribute('data-cadd'); if (k) CADD[k] = !!d.open; }, true);
  function viewCart() {
    cartOff(); var L = cartLines(true), SG = singleLines(), f = S.form, g = f.gift || {}, h = '';
    if (S.done) return '<div class="ok"><b>✅ Заказ ' + esc(S.done.id) + ' отправлен!</b><br>Мы свяжемся с вами по телефону, чтобы подтвердить детали. Сумма: ' + (S.done.total > 0 ? money(S.done.total) + ' ₸' : 'по запросу') + '</div><button class="btn pri" data-act="home">🎈 Вернуться к витрине</button>';
    h = (S.ret ? '<button class="btn" data-act="goback" type="button">' + esc(S.ret.label) + '</button>' : '') + '<h2>🛒 Корзина</h2>';
    if (SG.length) {
      h += '<div class="box"><h3>🎈 Быстрый прайс: шары поштучно</h3>' + SG.map(function (x) {
        return '<div class="ci"><div class="t"><b>' + esc(x.s.title) + '</b>' + money(x.s.price) + ' ₸ за 1 шт.</div><div class="qty"><button data-act="sdec" data-id="' + esc(x.s.id) + '">−</button><b>' + x.q + '</b><button data-act="sinc" data-id="' + esc(x.s.id) + '">+</button></div></div>';
      }).join('') + '</div>';
    }
    var anySingle = SG.some(function (x) { return x.q > 0; });
    if (!L.length && !anySingle) return h + '<div class="empty">Корзина пуста. Добавьте понравившееся с витрины 🎈</div>' + (SG.length ? '<div class="muted">…или выберите шары поштучно выше.</div>' : '');
    if (L.length) {
      var nSel = 0, qSel = 0, qAll = 0; L.forEach(function (x) { qAll += x.q; if (!S.off[x.p.id]) { nSel++; qSel += x.q; } });
      h += '<div class="box"><div class="cksel"><button class="btn" data-act="selall" type="button">☑️ Выбрать все</button><b>Выбрано к заказу: ' + qSel + ' из ' + qAll + ' шт.</b></div>';
      L.forEach(function (x) {
        var im = (x.p.photos && x.p.photos[0]) || x.p.photo || x.p.image || '';
        h += '<div class="ci wrap"><button class="ckb" data-act="cktog" data-id="' + esc(x.p.id) + '" aria-label="Выбрать к заказу" type="button">' + (S.off[x.p.id] ? '⬜' : '☑️') + '</button><button class="cth" data-act="aiview" data-id="' + esc(x.p.id) + '" type="button"' + fidAttr(x.p) + '>' + (fidAttr(x.p) ? '' : '🎈') + '</button><div class="t"><b>' + esc(setLabel(x.p)) + ' • ' + esc(price(x.p)) + '</b>' + (adList(x.p.id).length ? '<br><small>+ ' + esc(adList(x.p.id).join('; ')) + '</small>' : '') + '</div><div class="qty"><button data-act="dec" data-id="' + esc(x.p.id) + '">−</button><b>' + x.q + '</b><button data-act="inc" data-id="' + esc(x.p.id) + '">+</button></div><button class="btn" style="flex:0 0 40px;padding:8px" data-act="del" data-id="' + esc(x.p.id) + '">✕</button>' +
          '<details class="full" data-cadd="' + esc(x.p.id) + '"' + (CADD[x.p.id] || adList(x.p.id).length ? ' open' : '') + '><summary>➕ Добавки</summary><div class="adbox" data-adbox="' + esc(x.p.id) + '">' + adHTML(x.p.id) + '</div></details></div>';
      });
      h += '</div>';
    }
    var tot = cartTotal();
    var dsc = cartDisc();
    h += upsellBox() + prizeBox() + '<div class="box"><h3>🎟 Промокод</h3>' + (S.promo ? '<div class="ok">Промокод <b>' + esc(S.promo.code) + '</b> применён: −' + (S.promo.mode === 'pct' ? S.promo.value + '%' : money(S.promo.value) + ' ₸') + ' <button class="btn" data-act="promox" style="padding:4px 10px">✕ Убрать</button></div>' : '<div class="row"><div><input id="f_promo" placeholder="Например, ВЕСНА10" value="' + esc(S.promoText || '') + '" autocapitalize="characters" autocomplete="off"></div><div style="flex:0 0 auto"><button class="btn" data-act="promo">Применить</button></div></div><div id="perr"></div>') + '</div>';
    h += '<div class="box"><p style="font-size:18px;margin:0">' + (dsc ? '<small>Сумма: ' + money(tot) + ' ₸ · скидка −' + money(dsc) + ' ₸</small><br>' : '') + '<b>Итого: ' + (tot > 0 ? money(tot - dsc) + ' ₸' : 'по запросу') + '</b></p></div>';
    h += '<div class="box"><h3>Как получить заказ</h3><div class="seg"><button data-act="kind" data-id="delivery" class="' + (f.kind === 'delivery' ? 'on' : '') + '">🚚 Доставка</button><button data-act="kind" data-id="pickup" class="' + (f.kind === 'pickup' ? 'on' : '') + '">🏪 Самовывоз</button></div>';
    h += '<label>Ваше имя</label><input id="f_name" value="' + esc(f.name || '') + '" autocomplete="name"><label>Телефон</label><input id="f_phone" type="tel" placeholder="+7 777 123 45 67" value="' + esc(f.phone || '') + '" autocomplete="tel">';
    if (f.kind === 'delivery') h += '<label>Адрес доставки</label><input id="f_address" value="' + esc(f.address || '') + '"><div class="row"><div><label>Дата</label><input id="f_date" type="date" value="' + esc(f.date || '') + '"></div><div><label>Время</label><input id="f_time" type="time" value="' + esc(f.time || '') + '"></div></div>';
    h += '<label class="chk" style="margin-top:12px"><input type="checkbox" data-act="gift"' + (g.on ? ' checked' : '') + '> 🎁 Это подарок (доставка другому человеку)</label>';
    if (g.on) h += '<label>Имя получателя</label><input id="g_name" value="' + esc(g.name || '') + '"><label>Телефон получателя</label><input id="g_phone" type="tel" value="' + esc(g.phone || '') + '"><label class="chk"><input type="checkbox" id="g_photo"' + (g.photo ? ' checked' : '') + '> 📸 Прислать мне фотоотчёт вручения в WhatsApp</label>';
    h += '<label>Дата праздника (напомним за 3 дня со скидкой)</label><input id="f_hdate" type="date" value="' + esc(f.hdate || '') + '"><label>Пожелание</label><textarea id="f_wish" placeholder="Цвета, надпись, повод…">' + esc(f.wish || '') + '</textarea>';
    h += consBox('order') + '<div id="cerr"></div><button class="btn pri big" style="width:100%;margin-top:12px" data-act="sendsite">✅ Оформить заказ</button></div>';
    return h;
  }
  /* ----- вкладка «Ещё» ----- */
  var MORE = [['gallery', '📸', 'Наши оформления', 'Расчёт по фото'], ['delivery', '🚚', 'Доставка и оплата', ''], ['contacts', '📍', 'Контакты и как добраться', 'адрес · график · маршрут 2ГИС'], ['reviews', '💬', 'Отзывы покупателей', ''], ['faq', '❓', 'Частые вопросы', 'FAQ'], ['care', '💡', 'Памятка по уходу за шарами', ''], ['news', '✨', 'Что нового', 'шары, композиции, корзина, ИИлона'], ['game', '🎁', 'Счастливые карточки', '3 попытки в день'], ['projects', '🌐', 'Другие проекты ГИНЦ ЗКО', ''], ['install', '📲', 'Установить приложение', ''], ['stats', '📊', 'Статистика магазина', 'посещаемость и заказы']];
  function backBtn() { return '<button class="btn back" data-act="more">← Назад в «Ещё»</button>'; }
  function viewMore() {
    var bu = bookUrl();
    return '<h2>☰ Ещё</h2><div class="verbar">Версия приложения: <button class="vtag" data-act="admin" type="button">' + VER + '</button></div><div class="more"><button class="mi" data-act="refreshapp"><b>🔄</b><span>Обновить приложение и каталог<small>свежие файлы и данные</small></span><i>›</i></button>' + MORE.filter(function (m) { return m[0] !== 'game' || gameOn(); }).map(function (m) { return '<button class="mi" data-act="sub" data-id="' + m[0] + '"><b>' + m[1] + '</b><span>' + m[2] + (m[3] ? '<small>' + m[3] + '</small>' : '') + '</span><i>›</i></button>'; }).join('') +
      '<button class="mi" data-act="share"><b>📤</b><span>Поделиться приложением<small>отправить ссылку друзьям</small></span><i>›</i></button><button class="mi" data-act="privacy"><b>🛡️</b><span>Политика конфиденциальности</span><i>›</i></button>' + (bu && setting('booking_card') ? '<a class="mi" href="' + esc(bu) + '" target="_blank" rel="noopener"><b>📅</b><span>Забронировать дату в Онлайн-записях<small>профиль в «ЗКО Онлайн-записи» · VIP Premium</small></span><i>↗</i></a>' : '') +
      (setting('instagram') ? '<a class="mi" href="' + esc(setting('instagram')) + '" target="_blank" rel="noopener"><b>📷</b><span>Мы в Instagram</span><i>↗</i></a>' : '') + '</div>';
  }
  function viewGallery() {
    var h = backBtn() + '<h2>📸 Наши оформления</h2><p class="muted">Сложные фотозоны и арки считаем по фото: нажмите «Хочу так же» — расскажем цену в WhatsApp.</p><div class="box">' + consBox('calc') + '</div>';
    if (S.galErr) h += '<div class="err">' + esc(S.galErr) + '</div>';
    if (!S.gal) return h + (S.galErr ? '' : '<div class="empty">Загружаем фото…</div>');
    if (!S.gal.length) return h + '<div class="empty">Фото оформлений скоро появятся 🎈</div>';
    return h + '<div class="grid">' + S.gal.map(function (g) {
      var t = 'Здравствуйте! Хочу так же' + (g.caption ? ': ' + g.caption : '') + '. Фото: ' + siteBase() + '#g=' + g.id;
      return '<div class="card' + (S.hl === g.id ? ' hl' : '') + '" data-gal="' + esc(g.id) + '"><div class="ph" data-act="gzoom" data-id="' + esc(g.id) + '" data-fid="' + esc(g.photo.t) + '"></div><div class="cb">' + (g.caption ? '<h3>' + esc(g.caption) + '</h3>' : '') +
        '<a class="btn wa" data-need="calc" href="' + esc(waLink(t)) + '" target="_blank" rel="noopener">💬 Хочу так же — узнать цену в WhatsApp</a></div></div>';
    }).join('') + '</div>';
  }
  function shareAny(data, copyTxt, okMsg) {
    function legacy(t) { try { var ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); toastMsg(okMsg); } catch (e) { window.prompt('Скопируйте:', t); } }
    function copy() { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(copyTxt).then(function () { toastMsg(okMsg); }, function () { legacy(copyTxt); }); else legacy(copyTxt); }
    if (navigator.share) navigator.share(data).catch(function (e) { if (e && e.name !== 'AbortError') copy(); }); else copy();
  }
  function shareSet(p) {
    if (!p) return; var url = setUrl(p), pr = p.price > 0 ? money(p.price) + ' ₸' : 'цена по запросу';
    var tx = setLabel(p) + (p.title && p.title !== setLabel(p) ? ' — ' + p.title : '') + ' • ' + pr;
    shareAny({ title: setLabel(p), text: tx, url: url }, tx + '\n' + url, '✅ Ссылка скопирована!');
  }
  function shareChat() {
    var l = AIW ? (aiLastIds() || []).map(function (x) { return prod(x.id) || x; }) : null, base = siteBase(), t = '🎈 Подборка шаров — Миллион шаров • Уральск\n';
    if (l && l.length) t += l.map(function (x) { return '• ' + x.title + (x.price > 0 ? ' — ' + money(x.price) + ' ₸' : '') + '\n  ' + base + '#nabor-' + encodeURIComponent(setKey(x)); }).join('\n'); else t += base;
    shareAny({ title: 'Подборка шаров', text: t }, t, '✅ Скопировано!');
  }
  function shareApp() {
    var url = siteBase(), data = { title: 'Миллион шаров • Уральск', text: 'Шары и оформление в Уральске 🎈', url: url };
    function copy() {
      var ok = function () { toastMsg('Ссылка скопирована!'); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(ok, function () { legacy(); }); else legacy();
      function legacy() { try { var ta = document.createElement('textarea'); ta.value = url; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); ok(); } catch (e) { window.prompt('Скопируйте ссылку:', url); } }
    }
    if (navigator.share) navigator.share(data).catch(function (e) { if (e && e.name !== 'AbortError') copy(); }); else copy();
  }
  function toastMsg(t) {
    var el = document.createElement('div'); el.className = 'toastm'; el.textContent = t; document.body.appendChild(el);
    setTimeout(function () { el.classList.add('hide'); }, 2200); setTimeout(function () { el.remove(); }, 2700);
  }
  function viewInstall() {
    var standalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone;
    var ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    var h = backBtn() + '<h2>📲 Установить приложение</h2>';
    if (standalone) return h + '<div class="ok">✅ Приложение уже установлено и открыто без строки браузера.</div>';
    if (ios) h += '<div class="box"><h3>iPhone / iPad</h3><ol class="steps"><li>Откройте этот сайт в <b>Safari</b>.</li><li>Нажмите кнопку <b>«Поделиться» ⬆️</b> внизу экрана.</li><li>Выберите <b>«На экран “Домой”»</b> ➡️ <b>«Добавить»</b>.</li></ol><p class="muted">Значок «Миллион шаров» появится на экране телефона, сайт откроется как приложение — без строки браузера.</p></div>';
    else {
      h += '<div class="box"><h3>Android</h3>';
      if (DEFERRED) h += '<button class="btn pri" data-act="install">📲 Установить приложение</button>';
      else h += '<ol class="steps"><li>Откройте сайт в <b>Chrome</b>.</li><li>Нажмите меню <b>⋮</b> справа вверху.</li><li>Выберите <b>«Установить приложение»</b> (или «Добавить на главный экран»).</li></ol>';
      if (CFG.apk) h += '<a class="btn bk" href="' + esc(CFG.apk) + '" download>⬇️ Скачать APK-файл (Android)</a>';
      h += '</div><div class="box"><h3>iPhone</h3><p class="muted">В Safari: «Поделиться» ⬆️ ➡️ «На экран “Домой”».</p></div>';
    }
    return h;
  }
  function viewSub() { var v = viewSub0(); return S.sub && v !== viewMore() ? v + '<button class="btn back botback" data-act="more">← Назад в «Ещё»</button>' : v; }
  function viewSub0() {
    switch (S.sub) {
      case 'gallery': return viewGallery();
      case 'delivery': return backBtn() + '<h2>🚚 Доставка и оплата</h2><div class="box pre">' + esc(setting('delivery')) + '</div><a class="btn wa" href="' + esc(waLink('Здравствуйте! Хочу уточнить условия доставки.')) + '" target="_blank" rel="noopener">🟢 Спросить в WhatsApp</a>';
      case 'news': return backBtn() + whatsNewHTML();
      case 'faq': return backBtn() + '<h2>❓ Частые вопросы</h2><div class="box pre tail">' + esc(setting('faq')) + '</div>';
      case 'care': return backBtn() + '<h2>💡 Памятка по уходу за шарами</h2><div class="box pre tail">' + esc(setting('care')) + '</div>';
      case 'projects': return backBtn() + '<h2>🌐 Другие проекты ГИНЦ ЗКО</h2>' + PROJECTS.filter(function (p) { return p.url !== siteBase(); }).map(function (p) { return '<a class="box proj" href="' + esc(p.url) + '" target="_blank" rel="noopener"><b>' + p.icon + '</b><span><strong>' + esc(p.title) + '</strong><br>' + esc(p.text) + '</span><i>↗</i></a>'; }).join('');
      case 'install': return viewInstall();
      case 'stats': return backBtn() + viewStats();
      case 'game': return backBtn() + viewGame();
      case 'contacts': return backBtn() + viewContacts();
      case 'reviews': return backBtn() + viewReviews();
    }
    return viewMore();
  }
  var NEWS_OLD = ['🎛️ Новая панель «Фильтр»: цена, цвет, кому, тип шаров — выберите и нажмите «Применить».',
    '➕ Дополнительные опции к наборам (Hi-Float, грузик, открытка, доставка к точному времени) — в карточке и корзине.',
    '📤 «Поделиться приложением» — в «☰ Ещё». Кнопки «← Назад» и «↑ Вверх» теперь почти везде.',
    '📱 На iPhone в установленном приложении шапка больше не прячется под «чёлку».',
    '🛡️ «Политика конфиденциальности» — в «☰ Ещё» и внизу страницы; там же можно запросить удаление своих данных.',
    '☑️ Перед заказом, расчётом по фото, призом и отзывом нужно отметить согласие на обработку персональных данных.',
    '🎁 Мини-игра «Счастливые карточки»: 3 попытки в день, призы и скидки на 24 часа.',
    '▦ Переключатель вида каталога: сетка, список, крупные карточки и лента — выбор запоминается.',
    '📊 «Статистика магазина» открыта всем: посещаемость и заказы за день, неделю, месяц.',
    '📝 У наборов есть описание и состав, а в сообщении WhatsApp — ссылка на набор и фото.',
    '📲 Улучшенные фото: на iPhone больше нет обрезанных картинок в плитках.',
    '⬆️ Кнопка «Наверх» в длинных списках.'];
  var NEWS_LOG = window.SHAR_NEWS = [
    { v: 'v2.2.16', d: '14.12.2026', items: ['🎬 У наборов появился видеообзор: нажмите «🎬 Видеообзор» в карточке — ролик загрузится и запустится по кнопке Play.', '🎬 Кнопка «Смотреть видео вживую» ведёт на ролик студии в Instagram Reels, TikTok или YouTube Shorts.', '👩🏻‍🎨 Виртуальный декоратор теперь называется «ИИлона» (ИИ + Илона) — спросите её про цвета, фактуры и готовый набор.'] },
    { v: 'v2.2.15', d: '14.12.2026', items: ['🛒 Складывайте любимые шары и композиции в корзину и оформляйте заказ за пару касаний.', '🎈 Нижняя кнопка «Каталог» возвращает в самое начало: закрывает окна, чистит поиск и фильтры и поднимает страницу наверх.', '👩🏻‍🎨 Декоратор ИИлона подбирает шары и композиции под праздник и бюджет — просто напишите ей, что хотите.', '✨ Раздел «Что нового» стал живым: здесь коротко и по-человечески про всё, что появилось на витрине.'] },
    { v: 'v2.2.14', d: '12.12.2026', items: ['🔘 Админка: рабочие радиокнопки режима склада в «Помощи ИИ».', '🪪 Починен SEO-паспорт «Кому / Повод».', '✏️ Кнопка «Изменить» в каталоге.'] },
    { v: 'v2.2.13', d: '11.12.2026', items: ['👩🏻‍🎨 ИИлона стала живее: женский род, озорной тон, простые слова (термины — если гость заговорил первым).', '💌 «Подпись на открытку», 🎲 «Удиви меня!» и рабочее «🔁 Ещё варианты?»; кнопки чата настраиваются в Админке.', '🪪 SEO-паспорт карточки (Кому / Повод) и строгие анти-конфликты: мальчику — не «девочке», взрослому — не детское.'] },
    { v: 'v2.2.12', d: '10.12.2026', items: ['👩🏻‍🎨 ИИлона — виртуальный ИИ-декоратор шаров: знает все фактуры и палитры.', '🔗 ЧПУ-ссылки ?item=… и SEO карточек (Open Graph, Schema.org).', '💬 WhatsApp в 1 клик, похожие наборы, «С этим часто берут», контакты и отзывы по районам.'] },
    { v: 'v2.2.11', d: '08.12.2026', items: ['👤 Везде вместо прежнего обращения теперь слово «администратор».', '✨ Журнал версий убран с витрины и перенесён в Админку («⚙️ Настройки сайта и доп. модули» → «🛠️ Обновления админки»).', '📒 Книга учёта: контрастные режимы «Список», «Прайс», «Папки» в тёмной и светлой теме; починены «Папки»; в форме позиции — папка и свои колонки.'] },
    { v: 'v2.2.10', d: '08.12.2026', items: ['🧠 ИИ: главный движок Gemini 3.5 Flash Lite, тихий резерв — Gemini 4 Hydrogen.', '📒 Книга учёта: три режима «Список», «Прайс», «Папки», компактные кнопки внизу.', '📊 Прайс: себестоимость (видит только администратор), цена, % сборки, свои колонки.', '🤖 ИИ-помощник называет примерную стоимость индивидуального набора по прайсу (без себестоимости).'] },
    { v: 'v2.2.9', d: '07.12.2026', items: ['🧠 ИИ работает на одной модели — Google Gemini Flash (Latest); при сбое Google шлюз возвращает понятную причину.'] },
    { v: 'v2.2.8', d: '07.12.2026', items: ['💬 ИИ-чат: ручной ввод не падает в ошибку — ждём шлюз до 30 сек («⏳ Подбираю лучшие наборы...»), при задержке или потере сети сразу подбираем наборы из каталога без ИИ; строка ввода очищается в момент нажатия «➤».','👁️ «Смотреть набор» в карточке чата снова открывает полное окно набора.','🎁 Мини-игра: когда попытки кончились, через 0,8 сек показываем, где прятались призы.'] },
    { v: 'v2.2.7', d: '07.12.2026', items: ['💬 ИИ-чат: поле ввода на всю ширину, справа кнопка «➤» 44×44; подсказки сверху снова нажимаются и сразу запускают подбор.','🔥 Топ подсказок общий для всех покупателей: копится в Google Таблице, на старте — «Девочке», «Мальчику», «На выписку», «До 15 000 ₸».'] },
    { v: 'v2.2.6', d: '07.12.2026', items: ['🎈 Кнопка «Каталог» в нижнем меню закрывает любые окна и чат и возвращает в корень каталога.','💬 ИИ-чат — единое окно: сверху подсказки в 1 тап (Девочке, Мальчику, На выписку, До 15 000 ₸) и Топ частых запросов; строка ввода прижата к низу и поднимается над клавиатурой.','🖼️ В чате: тап по фото — зум, «Смотреть набор» — полное окно набора; лишняя строка названия убрана.','❤️ Квадратные кнопки «Избранное» и «Поделиться» без текста.','✅ В Корзине одна кнопка «Оформить заказ»: заявка сохраняется и открывается WhatsApp.'] },
    { v: 'v2.2.5', d: '07.12.2026', items: ['🖼️ ИИ-чат и Корзина: фото наборов грузятся тем же способом, что и на витрине; везде «Набор №N» вместо внутреннего кода.','🛒 Корзина: «Добавки» не сворачиваются при выборе галочек; название и цена — широкой строкой, кнопки «− 1 +» под ними; Корзина листается после ИИ-чата.','🔍 «Подробнее» во всех режимах; в окне набора — «🔍 Увеличить» и блок «📋 Состав».','📤 Кнопка «Поделиться» рядом с сердечком и в окне набора; «📤 Поделиться подборкой» вместо памятки .txt при закрытии ИИ-чата.'] },
    { v: 'v2.2.4', d: '07.12.2026', items: ['🛒 «В корзину» превращается в счётчик «− ✅ В корзине: N +», без мигания.', '☑️ В Корзине у каждой позиции чекбокс и мини-фото 60×60; «Выбрать все»; неотмеченные не идут в «Итого» и заказ.', '🎈 В ИИ-чате: нижнее меню всегда видно, карточки с фото, «👁️ Смотреть набор» и «🔄 Подобрать ещё варианты».', '⚠️ Понятное окно при закрытии чата: диалог и подобранные наборы можно сохранить на телефоне на 60 суток.', '← Кнопки «Назад» возвращают туда, откуда вы пришли.'] },
    { v: 'v2.2.3', d: '06.12.2026', items: ['🛠️ Исправления и улучшения работы магазина; подготовка к новым возможностям ИИ-подбора.'] },
    { v: 'v2.2.2', d: '04.12.2026', items: ['🎛️ Фильтр считает наборы на лету: кнопка «Показать (N наборов)»; если ничего не найдено — честно «Найдено: 0 наборов».', '🎯 После «Показать» главная переключается в режим показа найденного: сверху поиск, «🎛️ Фильтр» и выбранные теги с крестиками, ниже — карточки.', '🔍 Кнопка поиска на клавиатуре сворачивает клавиатуру и прокручивает к результатам.', '🛡️ Перед переходом в WhatsApp — подтверждение, чтобы не нажать случайно. В «Сетке» кнопка стала «Подробнее».', '🎈 ИИ-подбор: «Новый диалог», сохранение чата на телефоне до 60 суток, памятка подбора (.txt), продолжение оформления.'] },
    { v: 'v2.2.1', d: '04.12.2026', items: ['🎈 ИИ-помощник «Подобрать шары» (быстрый подбор и живой диалог).', '⚡ «Успей забрать» и 🎈 «В наличии в студии» — готовые наборы без ожидания.', '🔐 Вход в админку: ?admin=1#admin и по номеру версии.'] },
    { v: 'v2.2.0 и ранее', d: '', items: NEWS_OLD }
  ];
  var NEWS_PRIV = /админ|Админк|шлюз|Книг[аи] учёта|Прайс|себестоим|SEO|BYOK|CRM|журнал версий|паспорт|радиокнопк/i;   // v2.2.15: покупателям — только про шары, композиции, заказ и ИИлону
  function newsPub() {
    return NEWS_LOG.map(function (n) { return { v: n.v, d: n.d, items: n.items.filter(function (x) { return !NEWS_PRIV.test(x); }) }; }).filter(function (n) { return n.items.length; });
  }
  function newsLogHTML() {
    return newsPub().map(function (n, i) { return '<details class="nv"' + (i === 0 ? ' open' : '') + '><summary>' + (i === 0 ? '✨ ' : '') + 'Версия ' + esc(n.v) + (n.d ? ' • от ' + esc(n.d) : '') + '</summary><ul class="news">' + n.items.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></details>'; }).join('');
  }
  function whatsNewHTML() { return '<h2>✨ Что нового</h2><div class="box">' + newsLogHTML() + '</div>'; }
  function showNews() {
    var el = document.createElement('div'); el.className = 'lb news-lb';
    el.innerHTML = '<div class="nbox"><h2>✨ Что нового</h2>' + newsLogHTML() + '<button class="btn pri" data-act="newsok" type="button">Понятно</button></div>';
    document.body.appendChild(el);
  }
  function refreshApp() {
    var go = function () { try { ['shop', 'gallery', 'cfg'].forEach(function (k) { localStorage.removeItem('shar:' + k); }); } catch (e) {} location.reload(); };
    var jobs = [];
    if (window.caches && caches.keys) jobs.push(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== 'ph-v1'; }).map(function (k) { return caches.delete(k); })); }));
    if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) jobs.push(navigator.serviceWorker.getRegistrations().then(function (rs) { return Promise.all(rs.map(function (r) { return r.unregister(); })); }));
    Promise.all(jobs).then(go, go);
  }
  function gisUrl() { var st = site(); return st.gis || ('https://2gis.kz/uralsk/search/' + encodeURIComponent((st.addr || '') + ' ' + (st.place || ''))); }
  function liveReviewsHTML() {
    var l = (site().reviews || []).filter(function (x) { return x && x.text; }); if (!l.length) return '';
    var g = {}; l.forEach(function (x) { var d = x.district || 'Уральск'; (g[d] = g[d] || []).push(x); });
    return '<h2>🏘️ Живые отзывы клиентов по районам Уральска</h2>' + Object.keys(g).map(function (d) { return '<div class="box"><h3>📍 ' + esc(d) + '</h3>' + g[d].map(function (x) { return '<div class="rv"><b>' + esc(x.name) + '</b> · <span style="color:var(--gold)">' + '★'.repeat(Math.max(1, Math.min(5, +x.stars || 5))) + '</span><div class="pre">' + esc(x.text) + '</div></div>'; }).join('') + '</div>'; }).join('');
  }
  function viewContacts() {
    var st = site(), nm = setting('shop_name') || 'Миллион шаров', addr = (setting('city') || 'г. Уральск') + ', ' + st.addr + (st.place ? ', ' + st.place : '') + (st.floor ? ', ' + st.floor : '');
    return '<h2>📍 Контакты и как добраться</h2><div class="box"><b>' + esc(nm) + '</b><p class="pre">' + esc(addr) + '</p><p>🕘 График: ' + esc(st.hours) + '</p>' + (+st.rcount > 0 ? '<p>⭐ ' + esc(st.rating) + ' · ' + esc(st.rcount) + ' оценок</p>' : '') +
      '<a class="btn pri" href="' + esc(gisUrl()) + '" target="_blank" rel="noopener">🗺️ Маршрут в 2ГИС</a><a class="btn wa" href="' + esc(waLink('Здравствуйте! Хочу уточнить по заказу.')) + '" target="_blank" rel="noopener">💬 Написать в WhatsApp</a>' + (setting('instagram') ? '<a class="btn" href="' + esc(setting('instagram')) + '" target="_blank" rel="noopener">📷 Instagram</a>' : '') + '</div>' + liveReviewsHTML();
  }
  function viewReviews() {
    var r = S.rev, h = '<h2>💬 Отзывы покупателей</h2>' + liveReviewsHTML();
    if (S.revErr) h += '<div class="err">' + esc(S.revErr) + '</div>';
    if (r) {
      h += '<div class="box"><b style="font-size:20px">' + (r.count ? '⭐ ' + r.avg + ' · ' + r.count + ' отзыв(ов)' : 'Пока нет отзывов — будьте первым!') + '</b>';
      r.reviews.forEach(function (x) { h += '<div class="rv"><b>' + esc(x.name) + '</b> · <span style="color:var(--gold)">' + '★'.repeat(x.rating) + '</span> <small style="color:var(--mut)">' + esc(x.date) + '</small><div class="pre">' + esc(x.text) + '</div>' + (x.hasPhoto ? '<div data-rphoto="' + esc(x.id) + '"><button class="btn" data-act="rphoto" data-id="' + esc(x.id) + '">📷 Показать фото</button></div>' : '') + '</div>'; });
      h += '</div>';
    } else if (!S.revErr) h += '<div class="empty">Загружаем отзывы…</div>';
    var rt = S.form.rating || 0;
    h += '<div class="box"><h3>Оставить отзыв</h3><div class="stars">' + [1, 2, 3, 4, 5].map(function (i) { return '<button data-act="star" data-id="' + i + '" class="' + (i <= rt ? 'on' : '') + '">★</button>'; }).join('') + '</div>' +
      '<label>Ваше имя</label><input id="r_name" value="' + esc(S.form.rname || '') + '"><label>Телефон (на сайте не показывается — его видит только администратор при проверке)</label><input id="r_phone" type="tel" placeholder="+7 777 123 45 67" value="' + esc(S.form.rphone || '') + '"><label>Отзыв</label><textarea id="r_text">' + esc(S.form.rtext || '') + '</textarea>' +
      '<label>Фото (по желанию)</label><input id="r_photo" type="file" accept="image/*"><div id="rmsg"></div>' + consBox('review') + '<button class="btn pri" style="width:100%;margin-top:10px" data-act="sendrev">⭐ Отправить отзыв</button><p class="muted">Отзыв появится на сайте после проверки.</p></div>';
    return h;
  }
  function navHTML() {
    var nav = [['home', '🎈', 'Каталог'], ['fav', '❤️', 'Избранное'], ['cart', '🛒', 'Корзина'], ['more', '☰', 'Ещё']];
    return nav.map(function (n) { return '<button data-act="tab" data-id="' + n[0] + '" class="' + (S.tab === n[0] ? 'on' : '') + '"><b>' + n[1] + '</b>' + n[2] + (n[0] === 'cart' && cartCount() ? '<em>' + cartCount() + '</em>' : '') + (n[0] === 'fav' && S.favs.length ? '<em>' + S.favs.length + '</em>' : '') + '</button>'; }).join('');
  }
  function updNav() { var n = $('.nav'); if (n) n.innerHTML = navHTML(); }
  var RIO = null;
  function reelsInit() {
    var sc = $('#rscroll'); if (!sc) return;
    if (RIO) RIO.disconnect();
    RIO = ('IntersectionObserver' in window) ? new IntersectionObserver(function (en) {
      en.forEach(function (x) {
        if (!x.isIntersecting) return; var el = x.target; seen(el.getAttribute('data-slide'));
        el.querySelectorAll('.rs[data-full]').forEach(function (r) { if (r.getAttribute('data-up')) return; r.setAttribute('data-up', '1'); loadPhoto(r.getAttribute('data-full')).then(function (d) { var im = r.querySelector('img'); if (im) im.src = d; }, function () {}); });
      });
    }, { root: sc, threshold: 0.6 }) : null;
    sc.querySelectorAll('.slide').forEach(function (el) { if (RIO) RIO.observe(el); });
  }
  function render() { render0(); gameWidget(); }
  function render0() {
    var reels = reelsOn(), v = '';
    document.body.classList.toggle('noscroll', reels);
    if (reels) { $('#app').innerHTML = reelsHTML() + '<nav class="nav">' + navHTML() + '</nav>'; hydrate(); reelsInit(); return; }
    v = S.tab === 'fav' ? viewFav() : S.tab === 'cart' ? viewCart() : S.tab === 'more' ? viewSub() : viewHome();
    $('#app').innerHTML = header() + '<main>' + v + '</main><nav class="nav">' + navHTML() + '</nav>';
    hydrate();
    var qi = $('#q');
    if (qi) qi.addEventListener('input', function () {
      S.q = qi.value; var has = !!S.q.trim(), tb = $('#tilesbox'); if (tb) tb.classList.toggle('hid', has); var qc = $('#qclr'); if (qc) qc.classList.toggle('hid', !S.q); $('#sres').innerHTML = has ? resultsHTML() : (focusOn() ? focusResults() : ''); hydrate();
    });
    if (qi) qi.addEventListener('keydown', function (e) {   // 🔍 / Enter / «Поиск» на клавиатуре: клавиатура сворачивается, страница едет к «🔎 Найдено»
      if (e.key !== 'Enter') return; e.preventDefault(); qi.blur();
      var r = $('#sres'); if (r && S.q.trim()) setTimeout(function () { window.scrollTo({ top: Math.max(0, r.getBoundingClientRect().top + window.pageYOffset - 64), behavior: 'smooth' }); }, 60);
    });
  }
  function closeAllLayers() {   // v2.2.6: «🎈 Каталог» закрывает всё: чат, окна, оверлеи
    try { if (AIW) aiClose(); } catch (e) {}
    document.querySelectorAll('.aiw,.det,.pvw,.wam,.aicl,.lb,.modal,.toastm,.sheetbg').forEach(function (n) { n.remove(); });
    document.body.classList.remove('noscr', 'fplock', 'aikb'); S.ret = null;
    try { if (/^#nabor-/.test(location.hash) || /[?&]item=/.test(location.search)) history.replaceState(null, '', location.pathname); } catch (e) {}
    resetSeo();
  }
  function resetCatalog() {   // v2.2.15: нижняя кнопка «Каталог» — полный сброс в начало каталога
    try { closeAllLayers(); } catch (e) {}
    try { closeDetail(); } catch (e) {}
    try { fClose(); } catch (e) {}
    document.querySelectorAll('.lb,.det,.dom-lb,.ctor-lb,.calc-lb,.pp-lb,.ask-lb,.fdr.on,.fpanel,.news-lb').forEach(function (n) { if (n.id !== 'adm' && !n.closest('#adm')) n.remove(); });
    S.cat = ''; S.sub2 = ''; S.sub = ''; S.q = ''; S.hl = ''; S.color = ''; S.budget = 'all'; S.fsel = {}; S.fdraft = null; S.ret = null; S.done = null; S.tab = 'home';
    render(); window.scrollTo(0, 0); setTimeout(function () { window.scrollTo(0, 0); }, 0);
  }
  function tab(t) {
    if (t === 'home') return resetCatalog();
    S.tab = t; S.sub = t === 'more' ? S.sub : ''; if (t !== 'cart') S.done = null; render(); window.scrollTo(0, 0);
  }
  function openSub(sub) {
    S.tab = 'more'; S.sub = sub; render(); window.scrollTo(0, 0);
    if (sub === 'reviews' && !S.rev) api('reviews').then(function (r) { S.rev = r; S.revErr = ''; if (S.sub === 'reviews') render(); }, function (e) { S.revErr = errText(e); if (S.sub === 'reviews') render(); });
    if (sub === 'gallery') loadGallery();
    if (sub === 'stats') loadStats();
    if (sub === 'game') loadGame();
  }
  function loadGallery() {
    var c = ls('gallery'); if (c && !S.gal) { S.gal = c; }
    api('gallery').then(function (r) { S.gal = r.items; S.galErr = ''; ls('gallery', r.items); }, function (e) { if (!S.gal) S.galErr = errText(e); }).then(function () {
      if (S.sub === 'gallery') { render(); if (S.hl) { var el = document.querySelector('[data-gal="' + S.hl + '"]'); if (el) el.scrollIntoView({ block: 'center' }); } }
    });
  }

  /* ===== v2.0.1: режимы витрины, описание и состав, ссылка на набор, приз, игра, открытая статистика ===== */
  function vm() { return S.view === 'list' ? 'list' : S.view === 'big' ? 'big' : 'grid'; }
  function viewSwitch(noReels) {
    var m = [['grid', '▦', 'Сетка'], ['list', '☰', 'Список'], ['big', '▭', 'Крупно']]; if (!noReels) m.push(['reels', '🎞', 'Лента']);
    return '<div class="vsw" role="group" aria-label="Вид списка">' + m.map(function (x) { return '<button class="chip' + (S.view === x[0] ? ' on' : '') + '" data-act="vmode" data-id="' + x[0] + '">' + x[1] + ' ' + x[2] + '</button>'; }).join('') + '</div>';
  }
  function compLines(p) { return String(p.compound || '').split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function hasDesc(p) { return !!(p.description || compLines(p).length); }
  function descHTML(p) {
    var c = compLines(p);
    return (p.description ? '<p class="pre dsc"><b>Описание:</b> ' + esc(p.description) + '</p>' : '') + (c.length ? '<div class="cmp"><b>Состав:</b><ul>' + c.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' : '');
  }
  function phBlock(p) {
    var ph = p.photos[0], sale = saleOf(p);
    return '<div class="ph" data-act="zoom" data-id="' + esc(p.id) + '"' + (ph ? ' data-fid="' + esc(ph.t) + '"' : '') + '>' + (ph ? '' : '🎈') + (p.hit ? '<span class="hit">🔥 Хит</span>' : '') + (sale ? '<span class="sale">-' + sale + '%</span>' : '') + '</div>';
  }
  function cardGrid(p) {
    var fav = S.favs.indexOf(p.id) >= 0;
    return '<div class="card cg' + (S.hl === p.id ? ' hl' : '') + '" data-card="' + esc(p.id) + '">' + phBlock(p) + '<div class="cb"><h3 data-act="detail" data-id="' + esc(p.id) + '">' + esc(p.title) + '</h3>' + priceBlock(p) +
      '<div class="row"><button class="btn" data-act="detail" data-id="' + esc(p.id) + '" type="button">Подробнее</button><button class="btn fav ico' + (fav ? ' on' : '') + '" data-act="fav" data-id="' + esc(p.id) + '" aria-label="В избранное">' + (fav ? '❤️' : '🤍') + '</button><button class="shr" data-act="shareset" data-id="' + esc(p.id) + '" type="button" aria-label="Поделиться"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 10.5l6.8-4M8.6 13.5l6.8 4"/></svg></button></div></div></div>';
  }
  function cardList(p) {
    return '<div class="card cl' + (S.hl === p.id ? ' hl' : '') + '" data-card="' + esc(p.id) + '">' + phBlock(p) + '<div class="cb"><h3>' + esc(p.title) + '</h3>' + priceBlock(p) +
      '<div class="row"><button class="btn" data-act="detail" data-id="' + esc(p.id) + '">Подробнее</button>' + cbHTML(p.id, 'ico') + '<button class="shr" data-act="shareset" data-id="' + esc(p.id) + '" type="button" aria-label="Поделиться"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 10.5l6.8-4M8.6 13.5l6.8 4"/></svg></button></div></div></div>';
  }
  function card(p) { var m = vm(); return m === 'list' ? cardList(p) : m === 'big' ? cardBig(p, false) : cardGrid(p); }
  /* ---------- v2.2.16: видеообзор набора. Файл лежит в закрытом канале, шлюз отдаёт его кусками; браузер покупателя кэширует (Cache Storage) — GitHub и шлюз не нагружаются. Без автозапуска ---------- */
  var VV = {}, VP = {};
  function safeVlink(u) { u = String(u || '').trim(); return /^https:\/\/([a-z0-9\-]+\.)?(instagram\.com|tiktok\.com|youtube\.com|youtu\.be)\/\S+$/i.test(u) ? u : ''; }
  function videoHTML(p) {
    var h = '', u = safeVlink(p.vlink);
    if (p.video) h += '<button class="btn vid" data-act="vplay" data-id="' + esc(p.id) + '" type="button">🎬 Видеообзор</button><div class="vbox" hidden></div>';
    if (u) h += '<a class="btn vlive" data-act="vlive" data-id="' + esc(p.id) + '" href="' + esc(u) + '" target="_blank" rel="noopener noreferrer">🎬 Смотреть видео вживую</a>';
    return h ? '<div class="vrow">' + h + '</div>' : '';
  }
  function vcGet(id) { try { return caches.open('vid-v1').then(function (c) { return c.match('/__vid/' + encodeURIComponent(id)); }).then(function (r) { return r ? r.blob() : null; }).catch(function () { return null; }); } catch (e) { return Promise.resolve(null); } }
  function vcPut(id, b) { try { caches.open('vid-v1').then(function (c) { return c.put('/__vid/' + encodeURIComponent(id), new Response(b)); }).catch(function () {}); } catch (e) {} }
  function loadVideo(id, onp) {
    if (VV[id]) return Promise.resolve(VV[id]);
    if (VP[id]) return VP[id];
    VP[id] = vcGet(id).then(function (b) {
      if (b) { VV[id] = URL.createObjectURL(b); return VV[id]; }
      var parts = [], off = 0, mime = 'video/mp4';
      function step() {
        return api('video', { id: id, off: off, t: S.admT || undefined }).then(function (r) {
          var bin = atob(r.data), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
          parts.push(u); off += r.n; mime = r.mime || mime; if (onp) onp(r.total ? Math.min(100, Math.round(off * 100 / r.total)) : 0);
          if (r.n > 0 && off < r.total) return step();
        });
      }
      return step().then(function () { var blob = new Blob(parts, { type: mime }); vcPut(id, blob); VV[id] = URL.createObjectURL(blob); return VV[id]; });
    });
    VP[id].then(null, function () { delete VP[id]; });
    return VP[id];
  }
  function vplay(t, id) {
    var row = t.closest('.vrow'), box = row && row.querySelector('.vbox'), p = prod(id); if (!box || !p || !p.video) return;
    if (!box.hidden) { var v0 = box.querySelector('video'); if (v0) v0.pause(); box.hidden = true; t.textContent = '🎬 Видеообзор'; return; }
    box.hidden = false;
    if (box.getAttribute('data-ready')) { t.textContent = '✕ Свернуть видео'; return; }
    if (box.getAttribute('data-busy')) return; box.setAttribute('data-busy', '1');
    box.innerHTML = '<div class="vload">⏳ Загружаю видео… <b>0%</b></div>'; t.textContent = '✕ Свернуть видео';
    loadVideo(p.video, function (n) { var b = box.querySelector('b'); if (b) b.textContent = n + '%'; }).then(function (u) {
      box.innerHTML = '<video class="vplayer" controls playsinline preload="metadata" src="' + u + '"></video>'; box.setAttribute('data-ready', '1'); box.removeAttribute('data-busy');
    }, function () { box.removeAttribute('data-busy'); box.innerHTML = '<div class="vload">⚠️ Видео не загрузилось. Попробуйте позже или напишите нам в WhatsApp.</div>'; });
  }
  function openDetail(p) {
    if (!p) return; closeDetail(); seen(p.id);
    var el = document.createElement('div'); el.className = 'det';
    el.innerHTML = '<div class="dbox"><button class="x" data-act="dclose" aria-label="Закрыть">✕</button><button class="btn dback" data-act="dclose" type="button">' + (S.tab === 'fav' ? '← Назад в Избранное' : S.tab === 'cart' ? '← Назад в Корзину' : (S.q && S.q.trim()) ? '← Назад к результатам' : '← Назад в каталог') + '</button>' + cardBig(p, true) + '</div>';
    document.body.appendChild(el); hydrate(); try { applySeo(p); history.replaceState(null, '', '?item=' + encodeURIComponent(itemSlug(p))); } catch (e) {}
  }
  function closeDetail() {
    var d = $('.det'); if (d) d.remove();
    try { if (/^#nabor-/.test(location.hash) || /[?&]item=/.test(location.search)) history.replaceState(null, '', location.pathname); } catch (e) {}
    resetSeo();
  }
  document.addEventListener('click', function (e) { if (e.target && e.target.classList && e.target.classList.contains('det')) closeDetail(); });
  /* ссылка на набор: #nabor-<номер или id>; номер берётся из названия «Набор №N» */
  function setNo(p) { var m = /№\s*(\d+)/.exec(p.title || ''); return m ? m[1] : (/^\d{1,6}$/.test(String(p.id)) ? String(p.id) : ''); }
  function setLabel(p) { var n = setNo(p); return n ? 'Набор №' + n : (p.title || 'Набор'); }
  function fidAttr(p) { var ph = p.photos && p.photos[0]; return ph ? ' data-fid="' + esc(ph.t) + '"' : ''; }
  function setKey(p) { var m = /^Набор №(\d+)$/.exec(p.title); return m ? m[1] : p.id; }
  function findByKey(k) {
    var l = (S.shop && S.shop.products) || [];
    return l.filter(function (p) { return p.id === k; })[0] || (/^\d+$/.test(k) ? l.filter(function (p) { return p.title === 'Набор №' + k; })[0] : null);
  }
  function siteBase() { return (window.location.origin + window.location.pathname).replace(/[^\/]*$/, '').replace(/\/?$/, '/'); }   // без вшитого логина и без index.html
  function setUrl(p) { return siteBase() + '?item=' + encodeURIComponent(itemSlug(p)); }
  function photoUrl(p) { var ph = p.photos[0]; return ph && CFG.gateway ? CFG.gateway + (CFG.gateway.indexOf('?') >= 0 ? '&' : '?') + 'a=foto&id=' + encodeURIComponent(ph.f || ph.t) : ''; }
  function tryDeep(fin) {
    if (!S.deep || !S.shop) return;
    var p = findBySlug(S.deep) || findByKey(S.deep); if (p) { S.deep = ''; openDetail(p); } else if (fin) S.deep = '';
  }
  function waText(p) {
    var t = 'Здравствуйте! Хочу заказать / уточнить:\n' + p.title + ' — окончательная цена ' + price(p), L = adList(p.id), c = compLines(p), z = prizeOn();
    if (p.description) t += '\nОписание: ' + String(p.description).replace(/\s*\n+\s*/g, ' ');
    if (c.length) t += '\nСостав: ' + c.join(', ');
    if (L.length) t += '\nДобавки: ' + L.join('; ');
    if (z) t += '\nВыигранный приз: ' + z.text + ' (купон ' + z.code + ')';
    t += '\nСсылка на набор: ' + setUrl(p);
    var pu = photoUrl(p); if (pu) t += '\nФото товара: ' + pu;
    return t;
  }
  function waProduct(p) { return waLink(waText(p)); }
  /* ----- приз из игры: купон на 24 часа, скидки не суммируются (берётся большая) ----- */
  function prizeOn() { var z = S.prize; if (z && z.exp > Date.now()) return z; if (z) { S.prize = null; ls('prize', null); } return null; }
  function discCalc() {
    var t = cartTotal(), pr = 0, pz = 0; if (t <= 0) return { amt: 0, src: '' };
    if (S.promo) { pr = S.promo.mode === 'pct' ? Math.round(t * S.promo.value / 100) : S.promo.value; pr = Math.max(0, Math.min(pr, t)); }
    var z = prizeOn(); if (z && z.kind === 'pct') pz = Math.min(t, Math.round(t * z.value / 100));
    return pz > pr ? { amt: pz, src: 'prize' } : { amt: pr, src: pr ? 'promo' : '' };
  }
  function cartDisc() { return discCalc().amt; }
  function discSrc() { return discCalc().src; }
  function leftText(ms) { var m = Math.max(0, Math.floor(ms / 60000)); return Math.floor(m / 60) + ' ч ' + (m % 60) + ' мин'; }
  function prizeBox() {
    var z = prizeOn(); if (!z) return '';
    return '<div class="box prz"><h3>🎁 Ваш приз</h3><b>' + esc(z.text) + '</b><br><small>Купон ' + esc(z.code) + ' · действует ещё ' + leftText(z.exp - Date.now()) + '. ' +
      (z.kind === 'pct' ? (discSrc() === 'prize' ? 'Скидка применена к итогу.' : 'Выгоднее промокод — скидки не суммируются.') : 'Подарок добавим к заказу.') + '</small><br><button class="btn" data-act="prizex" style="padding:4px 10px;width:auto;display:inline-block">✕ Убрать</button></div>';
  }
  /* ----- анонимный номер устройства и признак «устройство админа» ----- */
  function devId() {
    var d = ls('dev'); if (typeof d === 'string' && /^dev_[a-z0-9]{8,32}$/.test(d)) return d;
    var cs = 'abcdefghijklmnopqrstuvwxyz0123456789', a = '', i, u;
    try { u = new Uint8Array(16); (window.crypto || window.msCrypto).getRandomValues(u); for (i = 0; i < 16; i++) a += cs.charAt(u[i] % 36); } catch (e) { a = ''; for (i = 0; i < 16; i++) a += cs.charAt(Math.floor(Math.random() * 36)); }
    d = 'dev_' + a; ls('dev', d); return d;
  }
  function isAdminDev() { return ls('is_admin_device') === 1; }
  /* ----- открытая статистика (без пароля) ----- */
  function viewStats() {
    var st = S.st || (S.st = { per: 'today', data: null, err: '' }), h = '<h2>📊 Статистика магазина</h2>';
    if (st.err) h += '<div class="err">' + esc(st.err) + '</div>';
    if (!st.data) return h + (st.err ? '<button class="btn pri" data-act="stload">🔄 Повторить</button>' : '<div class="empty">Загружаем цифры…</div>');
    var d = st.data.periods[st.per] || { visitors: 0, views: 0, wa: 0, orders: 0 }, names = st.data.names;
    h += '<div class="chips">' + Object.keys(names).map(function (k) { return '<button class="chip' + (st.per === k ? ' on' : '') + '" data-act="stper" data-id="' + k + '">' + esc(names[k]) + '</button>'; }).join('') + '</div>';
    h += '<div class="box stg"><div><b>' + d.visitors + '</b>👥 уникальных устройств</div><div><b>' + d.views + '</b>👁 просмотров</div><div><b>' + d.wa + '</b>🟢 клики WhatsApp</div><div><b>' + d.orders + '</b>🧾 заказов</div></div>';
    if (st.data.start) h += '<p class="muted">Отсчёт ведётся с ' + esc(st.data.start) + '.</p>';
    return h + '<button class="btn" data-act="stload">🔄 Обновить цифры</button>';
  }
  function loadStats() {
    var st = S.st || (S.st = { per: 'today', data: null, err: '' });
    api('stats').then(function (r) { st.data = r; st.err = ''; }, function (e) { st.err = errText(e); st.data = null; }).then(function () { if (S.sub === 'stats' && S.tab === 'more') render(); });
  }
  /* ----- мини-игра «Счастливые карточки 3×3» ----- */
  function gameOn() { return setting('game') === true; }
  function loadGame() {
    var g = S.game; g.err = '';
    api('game_state', { dev: devId() }).then(function (r) { g.state = r; g.err = ''; }, function (e) { g.state = null; g.err = errText(e); }).then(function () { if (S.sub === 'game' && S.tab === 'more') render(); });
  }
  function gameCells(st) {
    var picks = st.picks || [], hit = st.won ? picks[picks.length - 1] : -1, h = '', i, pi;
    for (i = 0; i < 9; i++) {
      pi = picks.indexOf(i);
      var gh = pi < 0 && !st.won && st.reveal ? (st.reveal.indexOf(i) >= 0 ? ' flip ghost pz' : ' flip ghost') : '';
      h += '<button class="gcell' + (pi < 0 ? gh : (i === hit ? ' flip hit' : ' flip miss')) + '" data-act="gpick" data-id="' + i + '"' + (pi >= 0 || st.won || !st.left ? ' disabled' : '') + ' aria-label="Карточка ' + (i + 1) + '"><span class="gin"><span class="gbk"><img src="icons/icon-192.png" alt=""><i>Миллион шаров • Уральск</i></span><span class="gfc">' + (i === hit || (gh && st.reveal.indexOf(i) >= 0) ? '🎁' : '😞') + '</span></span></button>';
    }
    return h;
  }
  function gameMeta() {
    var g = S.game, st = g.state, h = '';
    if (g.err) h += '<div class="err">' + esc(g.err) + '</div>';
    if (!st) return h;
    if (st.won) {
      var z = prizeOn(), applied = z && z.code === st.code, live = st.exp > Date.now();
      h += '<div class="gwin"><b>🎉 Поздравляем! Вы выиграли:</b><div class="gp">' + esc(st.prize.text) + '</div><small>Купон ' + esc(st.code) + ' · действует ещё <span id="gtm">' + leftText(st.exp - Date.now()) + '</span></small>' +
        (live ? (applied ? '<div class="ok">✅ Применён к заказу</div><button class="btn pri" data-act="gtocart">🛒 Перейти в корзину</button>' : '<button class="btn pri" data-act="gapply">✅ Применить к заказу</button>') : '<div class="err">Срок купона закончился.</div>') + '</div>';
    } else if (!st.left) h += '<div class="box">Попытки на сегодня закончились — вот где прятались призы! Приходите завтра за новыми 🎈</div>';
    else h += '<p class="muted">Выберите карточку: под одной из девяти спрятан приз. Попыток: ' + st.left + '.</p>';
    return h;
  }
  function viewGame() {
    var g = S.game, st = g.state, h = '<h2>🎁 Счастливые карточки</h2>';
    if (!gameOn()) return h + '<div class="empty">Игра сейчас выключена.</div>';
    if (!st) return h + (g.err ? '<div class="err">' + esc(g.err) + '</div><button class="btn pri" data-act="gretry">🔄 Повторить</button>' : '<div class="empty">Загружаем игру…</div>');
    return h + '<div class="box">' + consBox('game') + '<small class="muted">Согласие нужно, чтобы зафиксировать призовой код.</small></div><div class="gtop"><span class="gheart" id="gheart">❤️ ' + st.left + '</span></div><div class="ggrid" id="ggrid">' + gameCells(st) + '</div><div id="gmeta">' + gameMeta() + '</div>';
  }
  function gamePick(cell, el) {
    var g = S.game; if (g.busy || !g.state || g.state.won || !g.state.left) return;
    if (!CONS.game) { consHint('game', true); return; }
    g.busy = 1;
    api('game_pick', { dev: devId(), cell: cell, consent: true }).then(function (r) {
      g.busy = 0; g.state = r; g.err = '';
      if (el) { el.classList.add('flip', r.hit ? 'hit' : 'miss'); el.disabled = true; var f = el.querySelector('.gfc'); if (f) f.textContent = r.hit ? '🎁' : '😞'; }
      var hh = $('#gheart'); if (hh) hh.textContent = '❤️ ' + r.left;
      setTimeout(function () {
        var gg = $('#ggrid'); if (gg && (r.won || !r.left)) gg.querySelectorAll('.gcell').forEach(function (b) { b.disabled = true; });
        var m = $('#gmeta'); if (m) m.innerHTML = gameMeta(); if (r.hit) fireworks();
      }, 650);
      if (!r.won && !r.left && r.reveal) setTimeout(function () {   // v2.2.8: через 0,8 сек показываем, где прятались призы (без начисления)
        var g2 = $('#ggrid'); if (!g2) return;
        g2.querySelectorAll('.gcell:not(.flip)').forEach(function (b) { var i2 = +b.getAttribute('data-id'), pz = r.reveal.indexOf(i2) >= 0, f = b.querySelector('.gfc'); if (f) f.textContent = pz ? '🎁' : '😞'; b.classList.add('flip', 'ghost'); if (pz) b.classList.add('pz'); });
      }, 800);
    }, function (e) {
      g.busy = 0; g.err = errText(e); if (e && (e.code === 'game_over' || e.code === 'bad_cell')) return loadGame();
      var m = $('#gmeta'); if (m) m.innerHTML = gameMeta();
    });
  }
  function fireworks() {
    var cv = document.createElement('canvas'); cv.className = 'fxc'; cv.width = window.innerWidth; cv.height = window.innerHeight; document.body.appendChild(cv);
    var cx = cv.getContext('2d'), P = [], cols = ['#ff4d6d', '#ffd45e', '#4dd2ff', '#7bff8a', '#c77dff', '#ff9f1c'], t0 = Date.now();
    function burst(x, y) { for (var i = 0; i < 42; i++) { var a = Math.random() * 6.283, s = 2 + Math.random() * 5; P.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: 0.07, l: 70 + Math.random() * 30, c: cols[i % 6], r: 2 + Math.random() * 2.5, k: 0 }); } }
    function conf() { for (var i = 0; i < 6; i++) P.push({ x: Math.random() * cv.width, y: -10, vx: (Math.random() - 0.5) * 2, vy: 2 + Math.random() * 3, g: 0.02, l: 170, c: cols[Math.floor(Math.random() * 6)], r: 5, k: 1 }); }
    burst(cv.width * 0.5, cv.height * 0.35);
    (function loop() {
      var el = Date.now() - t0; if (el > 4800 || !cv.parentNode) { if (cv.parentNode) cv.remove(); return; }
      cx.clearRect(0, 0, cv.width, cv.height);
      if (el < 3600) { if (Math.random() < 0.08) burst(cv.width * (0.15 + Math.random() * 0.7), cv.height * (0.15 + Math.random() * 0.4)); if (Math.random() < 0.6) conf(); }
      P = P.filter(function (q) { q.x += q.vx; q.y += q.vy; q.vy += q.g; q.l--; if (q.l <= 0) return false; cx.globalAlpha = Math.min(1, q.l / 40); cx.fillStyle = q.c; if (q.k) cx.fillRect(q.x, q.y, q.r, q.r * 1.8); else { cx.beginPath(); cx.arc(q.x, q.y, q.r, 0, 6.283); cx.fill(); } return true; });
      requestAnimationFrame(loop);
    })();
  }
  /* плавающая кнопка «Выиграй приз!»: перетаскивается пальцем, закрывается крестиком (до завтра) */
  function gameWidget() {
    var el = $('#gw'), show = gameOn() && ls('gwx') !== localDay() && !(S.tab === 'more' && S.sub === 'game');
    if (!show) { if (el) el.remove(); return; }
    if (el) return;
    el = document.createElement('div'); el.id = 'gw'; el.className = 'gw';
    el.innerHTML = '<span class="gwb">🎁 Выиграй приз!</span><button class="gwx" data-gw="x" aria-label="Закрыть">×</button>';
    var pos = ls('gwpos'); if (pos && pos.x >= 0 && pos.y >= 0) { el.style.left = Math.min(pos.x, window.innerWidth - 150) + 'px'; el.style.top = Math.min(pos.y, window.innerHeight - 60) + 'px'; el.style.right = 'auto'; el.style.bottom = 'auto'; }
    document.body.appendChild(el);
    var sx = 0, sy = 0, ox = 0, oy = 0, mv = false, dn = false;
    el.addEventListener('pointerdown', function (e) {
      if (e.target.getAttribute('data-gw') === 'x') return;
      dn = true; mv = false; sx = e.clientX; sy = e.clientY; var r = el.getBoundingClientRect(); ox = r.left; oy = r.top; try { el.setPointerCapture(e.pointerId); } catch (x) {}
    });
    el.addEventListener('pointermove', function (e) {
      if (!dn) return; var dx = e.clientX - sx, dy = e.clientY - sy; if (!mv && Math.abs(dx) + Math.abs(dy) < 6) return; mv = true;
      el.style.left = Math.max(0, Math.min(window.innerWidth - el.offsetWidth, ox + dx)) + 'px'; el.style.top = Math.max(0, Math.min(window.innerHeight - el.offsetHeight, oy + dy)) + 'px'; el.style.right = 'auto'; el.style.bottom = 'auto';
    });
    el.addEventListener('pointerup', function () {
      if (!dn) return; dn = false;
      if (mv) { var r = el.getBoundingClientRect(); ls('gwpos', { x: Math.round(r.left), y: Math.round(r.top) }); } else openSub('game');
    });
    el.addEventListener('click', function (e) { if (e.target.getAttribute('data-gw') === 'x') { ls('gwx', localDay()); el.remove(); } });
  }
  setInterval(function () { var t = $('#gtm'); if (t && S.game.state && S.game.state.exp) t.textContent = leftText(S.game.state.exp - Date.now()); }, 30000);
  /* ----- кнопка «⬆️ Наверх»: появляется при длинной прокрутке ----- */
  function standaloneInit() { var st = false; try { st = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true; } catch (e) {} document.documentElement.classList.toggle('standalone', !!st); }
  function upInit() {
    standaloneInit();
    var b = document.createElement('button'), box = null; b.id = 'up'; b.className = 'upbtn'; b.type = 'button'; b.textContent = '↑ Вверх'; b.setAttribute('aria-label', 'Наверх');
    b.addEventListener('click', function () {
      var rm = false; try { rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
      try { (box || window).scrollTo({ top: 0, behavior: rm ? 'auto' : 'smooth' }); } catch (e2) { (box || window).scrollTo(0, 0); }
    });
    document.body.appendChild(b);
    var tk = false;
    function chk(tg) {
      tk = false; var y = window.pageYOffset || document.documentElement.scrollTop || 0; box = null;
      if (tg && tg !== document && tg.scrollTop !== undefined && tg.scrollTop > 500 && tg.scrollHeight > tg.clientHeight * 1.6) { box = tg; y = tg.scrollTop; }   // окна и админка с собственной прокруткой
      b.classList.toggle('show', y > 500 && !reelsOn());
    }
    document.addEventListener('scroll', function (e) { if (!tk) { tk = true; var tg = e.target; requestAnimationFrame(function () { chk(tg); }); } }, { passive: true, capture: true });
  }
  /* ---------- форма корзины ---------- */
  function readForm() {
    var g = function (id) { var e = $('#' + id); return e ? e.value : undefined; }, f = S.form;
    ['name', 'phone', 'address', 'date', 'time', 'wish', 'hdate'].forEach(function (k) { var v = g('f_' + k); if (v !== undefined) f[k] = v; });
    var pt = g('f_promo'); if (pt !== undefined) S.promoText = pt;
    f.gift = f.gift || {}; var gn = g('g_name'), gp = g('g_phone'); if (gn !== undefined) f.gift.name = gn; if (gp !== undefined) f.gift.phone = gp; if ($('#g_photo')) f.gift.photo = $('#g_photo').checked;
    ['name', 'phone', 'text'].forEach(function (k) { var v = g('r_' + k); if (v !== undefined) f['r' + k] = v; });
    saveDraft();
  }
  function itemsPayload() { return cartLines().map(function (x) { var a = S.addons[x.p.id] || {}; return { id: x.p.id, qty: x.q, addons: { digit: a.digit ? (a.digitVal || '*') : '', text: a.text ? (a.textVal || '*') : '', card: a.card ? 1 : 0, bag: a.bag ? 1 : 0 }, opts: optsChosen(x.p.id).map(function (o) { return o.id; }) }; }); }
  function singlesPayload() { return singleLines().filter(function (x) { return x.q > 0; }).map(function (x) { return { id: x.s.id, qty: x.q }; }); }
  function cartMsg() {
    var f = S.form, g = f.gift || {}, t = 'Здравствуйте! Хочу сделать заказ:\n';
    cartLines().forEach(function (x) {
      t += '• ' + x.p.title + ' × ' + x.q + (x.p.price > 0 ? ' = ' + money(x.p.price * x.q) + ' ₸' : ' (цена по запросу)') + '\n';
      adList(x.p.id).forEach(function (l) { t += '   + ' + l + '\n'; });
    });
    singleLines().forEach(function (x) { if (x.q > 0) t += '🎈 ' + x.s.title + ' × ' + x.q + ' = ' + money(x.s.price * x.q) + ' ₸\n'; });
    var tot = cartTotal();
    var dsc = cartDisc(), pz = prizeOn(), src = discSrc();
    if (dsc && src === 'promo') t += '\n🎟 Промокод ' + S.promo.code + ': −' + money(dsc) + ' ₸';
    if (pz) t += '\n🎁 Выигранный приз: ' + pz.text + ' (купон ' + pz.code + ')' + (dsc && src === 'prize' ? ': −' + money(dsc) + ' ₸' : '');
    t += '\nИтого: ' + (tot > 0 ? money(tot - dsc) + ' ₸' : 'по запросу') + '\n' + (f.kind === 'delivery' ? '🚚 Доставка: ' + (f.address || '') + (f.date ? '\n📅 ' + f.date + (f.time ? ' ' + f.time : '') : '') : '🏪 Самовывоз');
    t += '\n👤 ' + (f.name || '') + ', 📞 ' + (f.phone || '');
    if (g.on) t += '\n🎁 Подарок для: ' + (g.name || '') + ', ' + (g.phone || '') + (g.photo ? '\n📸 Прошу прислать фотоотчёт вручения' : '');
    if (extraWish()) t += '\n🛍️ ' + extraWish();
    if (f.wish) t += '\n💬 ' + f.wish;
    return t;
  }
  /* ---------- v2.1.2: согласие на обработку персональных данных и Политика ---------- */
  var CONS = { order: false, calc: false, game: false, review: false };   // только в памяти: при каждом открытии галочка СТРОГО пустая
  function consBox(k) {
    return '<label class="chk cons"><input type="checkbox" data-cons="' + k + '"' + (CONS[k] ? ' checked' : '') + '><span>Я согласен на обработку персональных данных согласно <a href="#" data-act="privacy">Политике конфиденциальности</a></span></label><div class="cons-hint" id="cons-' + k + '"></div>';
  }
  function consHint(k, on) { var h = $('#cons-' + k); if (h) h.innerHTML = on ? '<div class="err">' + esc(ERR.need_consent) + '</div>' : ''; }
  var POLICY = [
    ['1. Оператор', 'Оператор персональных данных — сервис «Миллион шаров • Уральск» (экосистема «ГИНЦ ЗКО», автор проекта: v9o9v9a9n). Политика составлена в соответствии с Законом Республики Казахстан «О персональных данных и их защите» (в редакции, действующей в 2026 году). Редакция от ноября 2026 года.'],
    ['2. Какие данные мы собираем', 'Только то, что нужно для выполнения заказа: имя, номер телефона, адрес доставки по Уральску и Западно-Казахстанской области, состав заказа, фото-пример оформления (если вы его присылаете) и призовой код из игры «Счастливые карточки». В отзыве — имя, телефон (на сайте не показывается), оценка, текст и по желанию фото.'],
    ['3. Чего мы НЕ собираем', 'Мы не запрашиваем и не храним ИИН, фотографии лиц, документы и данные банковских карт. Пожалуйста, не присылайте их ни через сайт, ни в WhatsApp.'],
    ['4. Зачем нужны данные', 'Чтобы принять и выполнить заказ, связаться с вами, доставить заказ, применить призовой код, опубликовать ваш отзыв после проверки и вести учёт заказов магазина.'],
    ['5. Кому передаются данные', 'Только исполнителю заказа — «Миллион шаров • Уральск». При заказе с доставкой имя, телефон и адрес передаются в сервис такси или доставки исключительно для вручения посылки по указанному адресу. Продажа данных и передача их для рекламы третьим лицам не осуществляются.'],
    ['6. Согласие', 'Перед заказом, расчётом по фото, получением приза и отзывом вы сами отмечаете пустую галочку согласия — без неё форма не отправляется. Факт согласия («Согласие ПД: Да», точная дата и время UTC+5) записывается в Google Таблицу магазина. Согласие можно отозвать в любой момент, запросив удаление данных.'],
    ['7. Хранение и защита', 'Данные хранятся в закрытой Google Таблице магазина и в закрытом Telegram-боте владелицы; доступ имеют только владелица и автор сервиса. Пароли и ключи на сайт не попадают. Фото из заказов и отзывов хранятся в закрытом канале и не публикуются без проверки.'],
    ['8. Ваши права и удаление', 'Вы вправе узнать, какие ваши данные хранятся, потребовать их исправления или удаления. Данные удаляются по запросу не позднее чем через 15 рабочих дней. Для этого нажмите кнопку «Запросить удаление моих данных» внизу окна и укажите телефон, который вы оставляли в заказе или отзыве. Также можно написать нам в WhatsApp.'],
    ['9. Изменения', 'Новая редакция Политики публикуется в этом окне; дата редакции указана в разделе 1.']
  ];
  function showPolicy() {
    if (document.querySelector('.pp-lb')) return;
    var el = document.createElement('div'); el.className = 'lb news-lb pp-lb';
    el.innerHTML = '<div class="nbox pp"><button class="x ppx" data-act="ppclose" aria-label="Закрыть">✕</button><h2>🛡️ Политика конфиденциальности</h2><p class="muted">Сервис «Миллион шаров • Уральск» · ГИНЦ ЗКО</p>' +
      POLICY.map(function (x) { return '<h3>' + esc(x[0]) + '</h3><p>' + esc(x[1]) + '</p>'; }).join('') +
      '<div class="ppdel"><button class="btn" data-act="ppdel">🗑️ Запросить удаление моих данных</button><div id="ppdelf" hidden><label>Ваш телефон</label><input id="pp_phone" type="tel" placeholder="+7 777 123 45 67" autocomplete="tel"><div id="ppmsg"></div><button class="btn pri" data-act="ppdelsend">📨 Отправить заявку на удаление</button></div></div>' +
      '<button class="btn" data-act="ppclose" style="margin-top:10px">Закрыть</button></div>';
    document.body.appendChild(el);
  }
  function sendDelReq(btn) {
    var ph = $('#pp_phone'), m = $('#ppmsg'); if (!ph || !m) return;
    if (!normPhone(ph.value)) { m.innerHTML = '<div class="err">' + esc(ERR.bad_phone) + '</div>'; return; }
    btn.disabled = true; m.innerHTML = '';
    api('delreq', { phone: ph.value }).then(function () {
      m.innerHTML = '<div class="ok">✅ Заявка принята. Данные будут удалены не позднее чем через 15 рабочих дней.</div>'; ph.value = '';
    }, function (e) { btn.disabled = false; m.innerHTML = '<div class="err">' + esc(errText(e)) + '</div>'; });
  }
  function checkForm() {
    var f = S.form, g = f.gift || {}, m = '';
    if (!cartLines().length && !singlesPayload().length) m = ERR.empty_cart;
    else if ((f.name || '').trim().length < 2) m = ERR.bad_name;
    else if (!normPhone(f.phone)) m = ERR.bad_phone;
    else if (f.kind === 'delivery' && (f.address || '').trim().length < 5) m = ERR.need_address;
    else if (g.on && (g.name || '').trim().length < 2) m = ERR.bad_gift_name;
    else if (g.on && !normPhone(g.phone)) m = ERR.bad_gift_phone;
    else if (!CONS.order) m = ERR.need_consent;
    var e = $('#cerr'); if (e) e.innerHTML = m ? '<div class="err">' + esc(m) + '</div>' : '';
    return !m;
  }
  function sendSite(btn) {
    var f = S.form, g = f.gift || {}; btn.disabled = true; btn.textContent = 'Отправляем…'; var waMsg = cartMsg();
    api('order', { name: f.name, phone: f.phone, kind: f.kind, address: f.address || '', date: f.date || '', time: f.time || '', wish: (extraWish() + (f.wish || '')).slice(0, 300), items: itemsPayload(), singles: singlesPayload(), promo: S.promo ? S.promo.code : '', prize: prizeOn() ? prizeOn().code : '', consent: !!CONS.order, gift: { on: !!g.on, name: g.name || '', phone: g.phone || '', photo: !!g.photo } }).then(function (r) {
      CONS.order = false; S.done = { id: r.id, total: r.total, wa: waLink('Заявка ' + r.id + '\n' + waMsg) }; S.prize = null; ls('prize', null); S.promo = null; S.promoText = ''; S.cart = {}; S.singles = {}; S.addons = {}; S.form = { kind: f.kind, name: f.name, phone: f.phone, address: f.address, gift: {} }; save(); saveDraft(); render(); openWa(S.done.wa);
    }, function (e) {
      if (e && e.code === 'prize_bad') { S.prize = null; ls('prize', null); }
      btn.disabled = false; btn.textContent = '✅ Оформить заказ';
      var c = $('#cerr'); if (c) c.innerHTML = '<div class="err">' + esc(errText(e)) + ' Попробуйте ещё раз или напишите нам в WhatsApp.</div>';
    });
  }
  /* ---------- отзыв: сжатие фото ---------- */
  function shrink(file) {
    return new Promise(function (res, rej) {
      var fr = new FileReader();
      fr.onerror = function () { rej({ code: 'bad_photo' }); };
      fr.onload = function () {
        var im = new Image();
        im.onerror = function () { rej({ code: 'bad_photo' }); };
        im.onload = function () {
          var side = 720, q = 0.7, out = '';
          for (var i = 0; i < 8; i++) {
            var k = Math.min(1, side / Math.max(im.width, im.height)), c = document.createElement('canvas');
            c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k));
            c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
            out = c.toDataURL('image/jpeg', q);
            if (out.length <= 44000) return res(out);
            side = Math.round(side * 0.8); q = Math.max(0.4, q - 0.05);
          }
          rej({ code: 'photo_big' });
        };
        im.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  }
  function sendReview(btn) {
    readForm();
    var f = S.form, msg = $('#rmsg'), fail = function (m) { msg.innerHTML = '<div class="err">' + esc(m) + '</div>'; btn.disabled = false; };
    if ((f.rname || '').trim().length < 2) return fail(ERR.bad_name);
    if (!normPhone(f.rphone)) return fail(ERR.bad_phone);
    if (!(f.rating >= 1)) return fail(ERR.bad_rating);
    if ((f.rtext || '').trim().length < 3) return fail(ERR.bad_text);
    if (!CONS.review) return fail(ERR.need_consent);
    btn.disabled = true;
    var file = $('#r_photo') && $('#r_photo').files[0];
    (file ? shrink(file) : Promise.resolve('')).then(function (photo) {
      return api('reviewSave', { name: f.rname, phone: f.rphone, rating: f.rating, text: f.rtext, photo: photo, consent: true });
    }).then(function () {
      CONS.review = false; S.form.rtext = ''; S.form.rating = 0; saveDraft(); render();
      $('#rmsg').innerHTML = '<div class="ok">✅ Спасибо! Отзыв отправлен и появится после проверки.</div>';
    }, function (e) { fail(errText(e)); });
  }
  /* ---------- просмотр фото на весь экран ---------- */
  function zoom(p, start) {
    if (!p || !p.photos.length) return;
    var i = start || 0, el = document.createElement('div'), sc = 1, tx = 0, ty = 0, im = null;
    el.className = 'lb';
    el.innerHTML = '<button class="x" aria-label="Закрыть">✕</button>' + (p.photos.length > 1 ? '<button class="p">‹</button><button class="n">›</button>' : '') + '<div class="c"></div>';
    document.body.appendChild(el);
    function apply() { if (im) im.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + sc + ')'; }
    function clamp() { sc = Math.max(1, Math.min(3, sc)); if (!im) return; var mx = (sc - 1) * im.clientWidth / 2, my = (sc - 1) * im.clientHeight / 2; tx = Math.max(-mx, Math.min(mx, tx)); ty = Math.max(-my, Math.min(my, ty)); if (sc === 1) { tx = 0; ty = 0; } }
    function show() {
      if (im) im.remove(); sc = 1; tx = 0; ty = 0;
      el.querySelector('.c').textContent = (i + 1) + ' / ' + p.photos.length + (p.title ? ' · ' + p.title : '') + ' · щипок — до 300%';
      var ph = p.photos[i], id = ph.f || ph.t, cur = PH[ph.t] || PH[id];
      im = document.createElement('img'); im.alt = ''; im.draggable = false; if (cur) im.src = cur; el.insertBefore(im, el.firstChild);
      var mine = im; loadPhoto(id).then(function (d) { if (el.parentNode && im === mine) im.src = d; }, function () {});
    }
    function go(d) { i = (i + d + p.photos.length) % p.photos.length; show(); }
    var d0 = 0, s0 = 1, lx = 0, ly = 0, sx = 0, sy = 0, moved = false, lastTap = 0;
    function dist(a, b) { return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); }
    el.addEventListener('touchstart', function (e) {
      if (e.target.tagName === 'BUTTON') return; moved = false;
      if (e.touches.length === 2) { d0 = dist(e.touches[0], e.touches[1]); s0 = sc; }
      else { lx = sx = e.touches[0].clientX; ly = sy = e.touches[0].clientY; }
    }, { passive: true });
    el.addEventListener('touchmove', function (e) {
      if (e.target.tagName === 'BUTTON') return; e.preventDefault(); moved = true;
      if (e.touches.length === 2 && d0) { sc = s0 * dist(e.touches[0], e.touches[1]) / d0; clamp(); apply(); }
      else if (e.touches.length === 1 && sc > 1) { tx += e.touches[0].clientX - lx; ty += e.touches[0].clientY - ly; lx = e.touches[0].clientX; ly = e.touches[0].clientY; clamp(); apply(); }
    }, { passive: false });
    el.addEventListener('touchend', function (e) {
      if (e.touches.length) return; d0 = 0;
      var c = e.changedTouches[0], dx = c.clientX - sx, dy = c.clientY - sy;
      if (sc === 1 && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) && p.photos.length > 1) return go(dx < 0 ? 1 : -1);
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8 && e.target.tagName === 'IMG') {   // двойное касание: 100% ↔ 250%
        var now = Date.now(); if (now - lastTap < 320) { sc = sc > 1 ? 1 : 2.5; clamp(); apply(); lastTap = 0; } else lastTap = now;
      }
    });
    el.addEventListener('wheel', function (e) { e.preventDefault(); sc *= Math.exp(-e.deltaY * 0.002); clamp(); apply(); }, { passive: false });
    el.addEventListener('click', function (e) {
      if (e.target.classList.contains('p')) go(-1); else if (e.target.classList.contains('n')) go(1);
      else if (e.target.classList.contains('x') || e.target === el) el.remove();
    });
    show();
  }
  /* счётчик «1 / 3» при горизонтальном свайпе ракурсов */
  document.addEventListener('scroll', function (e) {
    var t = e.target; if (!t || !t.classList || !t.classList.contains('rtrack')) return;
    var n = t.children.length, i = Math.round(t.scrollLeft / Math.max(1, t.clientWidth)), c = t.parentNode.querySelector('.rcnt'); if (c) c.textContent = (Math.min(n - 1, i) + 1) + ' / ' + n;
  }, true);
  /* ---------- события ---------- */
  function refreshAd(id) {
    var boxes = document.querySelectorAll('[data-adbox="' + id + '"]'), p = prod(id);
    boxes.forEach(function (b) { b.innerHTML = adHTML(id); });
    if (p) document.querySelectorAll('[data-card="' + id + '"] a[data-act=wa],[data-slide="' + id + '"] a[data-act=wa]').forEach(function (a) { a.setAttribute('href', waProduct(p)); });
  }
  document.addEventListener('change', function (e) {
    var t = e.target, k = t.getAttribute && t.getAttribute('data-ad');
    var ck = t.getAttribute && t.getAttribute('data-cons'); if (ck) { CONS[ck] = !!t.checked; if (t.checked) consHint(ck, false); return; }
    var ko = t.getAttribute && t.getAttribute('data-ado'); if (ko) { var oid = t.getAttribute('data-id'), oa = ad(oid); oa.o = oa.o || {}; oa.o[ko] = t.checked; save(); refreshAd(oid); if (S.tab === 'cart') render(); return; }
    if (k) { var id = t.getAttribute('data-id'), a = ad(id); a[k] = t.checked; save(); refreshAd(id); if (S.tab === 'cart') render(); return; }
    if (t.getAttribute && t.getAttribute('data-act') === 'gift') { readForm(); S.form.gift.on = t.checked; saveDraft(); render(); }
    if (t.id === 'g_photo') readForm();
  });
  document.addEventListener('input', function (e) {
    var t = e.target, k = t.getAttribute && t.getAttribute('data-adv');
    if (k) { var id = t.getAttribute('data-id'); ad(id)[k] = t.value; save(); var p = prod(id); if (p) document.querySelectorAll('[data-card="' + id + '"] a[data-act=wa],[data-slide="' + id + '"] a[data-act=wa]').forEach(function (a) { a.setAttribute('href', waProduct(p)); }); return; }
    if (/^(f_|g_|r_)/.test(t.id || '')) readForm();
  });
  document.addEventListener('toggle', function (e) { var d = e.target; if (d && d.open && d.getAttribute && d.getAttribute('data-seen')) seen(d.getAttribute('data-seen')); }, true);
  window.addEventListener('appinstalled', function () { if (ls('inst_sent')) return; ls('inst_sent', 1); track('install'); flush(); });
  window.addEventListener('hashchange', function () { var m = /^#nabor-(.+)$/.exec(location.hash); if (m) { S.deep = decodeURIComponent(m[1]); tryDeep(true); } });
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); DEFERRED = e; });
  document.addEventListener('click', function (e) {   // ссылки «Хочу так же» (расчёт по фото) не открываются без согласия
    var a = e.target.closest && e.target.closest('a[data-need]'); if (!a) return;
    var k = a.getAttribute('data-need'); if (!CONS[k]) { e.preventDefault(); e.stopPropagation(); consHint(k, true); }
  }, true);
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-act]'); if (!t) return;
    var act = t.getAttribute('data-act'), id = t.getAttribute('data-id');
    if (act === 'gift') return;
    if (S.tab === 'cart' || S.sub === 'reviews') readForm();
    switch (act) {
      case 'tab': if (id === 'home') { resetCatalog(); return; }
        document.body.classList.remove('noscr', 'fplock'); var aw = document.querySelector('.aiw'); if (aw && aw.style.display !== 'none') { aw.style.display = 'none'; S.ret = { label: '← Вернуться в чат с ИИ', kind: 'chat' }; } return tab(id);
      case 'goback': var aw2 = document.querySelector('.aiw'); if (S.ret && S.ret.kind === 'chat' && aw2) { aw2.style.display = ''; document.body.classList.add('noscr'); S.ret = null; render(); return; } S.ret = null; return tab('home');;
      case 'home': S.done = null; return tab('home');
      case 'more': S.sub = ''; return render();
      case 'sub': return openSub(id);
      case 'refreshapp': t.textContent = 'Обновляем…'; return refreshApp();
      case 'stload': return loadStats();
      case 'stper': S.st.per = id; return render();
      case 'vmode': S.view = id; ls('vmode', id); render(); return window.scrollTo(0, 0);
      case 'detail': return openDetail(prod(id));
      case 'vplay': return vplay(t, id);
      case 'dclose': return closeDetail();
      case 'gpick': return gamePick(+id, t);
      case 'gretry': return loadGame();
      case 'gapply': var gs = S.game.state; if (gs && gs.won && gs.exp > Date.now()) { S.prize = { code: gs.code, text: gs.prize.text, kind: gs.prize.kind, value: gs.prize.value, exp: gs.exp }; ls('prize', S.prize); var gm = $('#gmeta'); if (gm) gm.innerHTML = gameMeta(); } return;
      case 'gtocart': return tab('cart');
      case 'prizex': S.prize = null; ls('prize', null); return render();
      case 'privacy': e.preventDefault(); return showPolicy();
      case 'admin': e.preventDefault(); return;   // v2.2.4: вход только по удержанию 2 сек
      case 'aimorev': case 'aipop': case 'aisim': case 'aichip': case 'aiopen': case 'aiclose': case 'aimode': case 'aiq': case 'aifind': case 'aiadd': case 'aigo': case 'aiview': case 'aisendmsg': case 'aisend': case 'aireset': case 'airesume': e.preventDefault(); return aiAct(act, t, id);
      case 'ppclose': var pb = t.closest('.pp-lb'); if (pb) pb.remove(); return;
      case 'ppdel': var df = $('#ppdelf'); if (df) { df.hidden = !df.hidden; if (!df.hidden) { var pi = $('#pp_phone'); if (pi) pi.focus(); } } return;
      case 'ppdelsend': return sendDelReq(t);
      case 'newsok': var nb = t.closest('.news-lb'); if (nb) nb.remove(); return;
      case 'upd': if (S.waiting) { S.waiting.postMessage('SKIP_WAITING'); t.textContent = 'Обновляем…'; } else location.reload(); return;
      case 'retry': return loadShop().then(render);
      case 'theme': var d = document.documentElement, dark = d.getAttribute('data-theme') === 'dark' || (!d.getAttribute('data-theme') && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches); d.setAttribute('data-theme', dark ? 'light' : 'dark'); ls('theme', dark ? 'light' : 'dark'); return;
      case 'cat': S.cat = id; S.sub2 = ''; S.q = ''; render(); return window.scrollTo(0, 0);
      case 'subcat': S.sub2 = id; render(); return window.scrollTo(0, 0);
      case 'back': var bcu = S.sub2 && catById(S.sub2); if (bcu && bcu.parent && bcu.parent !== S.cat) S.sub2 = bcu.parent; else if (S.sub2) S.sub2 = ''; else S.cat = ''; render(); return window.scrollTo(0, 0);
      case 'hdr': S.hdr = !S.hdr; ls('hdr', S.hdr ? 1 : 0); return render();
      case 'fopen': return fOpen();
      case 'fclose': return fClose();
      case 'ftog': var fk = t.getAttribute('data-k'), fv = t.getAttribute('data-v'), fa = S.fdraft[fk] || (S.fdraft[fk] = []), fi = fa.indexOf(fv); if (fi >= 0) fa.splice(fi, 1); else fa.push(fv); t.classList.toggle('on', fi < 0); var fa2 = $('#fp-apply'); if (fa2) fa2.innerHTML = fApplyBtn(); return;
      case 'freset': S.fdraft = {}; S.fsel = {}; fClose(); return render();
      case 'fnone': return;
      case 'fapply': var nd = S.fdraft || {}; Object.keys(nd).forEach(function (k) { if (!nd[k].length) delete nd[k]; }); if (Object.keys(nd).length && !fDraftN()) return; S.fsel = nd; S.cat = ''; S.sub2 = ''; S.tab = 'home'; S.sub = ''; S.q = ''; fClose(); render(); return window.scrollTo(0, 0);
      case 'funsel': var uk = t.getAttribute('data-k'), uv = t.getAttribute('data-v'); S.fsel[uk] = (S.fsel[uk] || []).filter(function (x) { return x !== uv; }); if (!S.fsel[uk].length) delete S.fsel[uk]; return render();
      case 'fall': S.fsel = {}; render(); return window.scrollTo(0, 0);
      case 'share': return shareApp();
      case 'clearq': S.q = ''; return render();
      case 'comp': var sl = t.closest('.slide'); if (sl) sl.classList.toggle('open'); return;
      case 'color': S.color = S.color === id ? '' : id; return render();
      case 'budget': S.budget = id; return render();
      case 'top': var tp = prod(id), tc = tp && catOf(tp); S.q = ''; S.color = ''; S.budget = 'all'; S.fsel = {}; S.hl = id; seen(id);
        if (tc) { var rt = tc, g = 0; while (rt.parent && catById(rt.parent) && g++ < 9) rt = catById(rt.parent); S.cat = rt.id; S.sub2 = rt.id !== tc.id ? tc.id : ''; } else { S.cat = ''; S.q = tp ? tp.title : ''; }
        render(); var sc2 = $('#rscroll'), sl2 = sc2 && sc2.querySelector('[data-slide="' + id + '"]'); if (sl2) sc2.scrollTop = sl2.offsetTop; else { var c = document.querySelector('[data-card="' + id + '"]'); if (c) c.scrollIntoView({ block: 'center' }); }
        setTimeout(function () { S.hl = ''; var cc = document.querySelector('[data-card="' + id + '"]'); if (cc) cc.classList.remove('hl'); }, 2500); return;
      case 'wa': track('wa', id); return;
      case 'cbadd': case 'cbinc': S.cart[id] = Math.min(99, (S.cart[id] || 0) + 1); save(); updNav(); cbRefresh(id); if (act === 'cbadd') toastMsg('✅ Добавлено в корзину'); return;
      case 'cbdec': if ((S.cart[id] || 0) > 1) S.cart[id]--; else delete S.cart[id]; save(); updNav(); cbRefresh(id); return;
      case 'add': S.cart[id] = Math.min(99, (S.cart[id] || 0) + 1); save(); updNav(); var ot = t.textContent; t.textContent = '✅ Добавлено'; setTimeout(function () { t.textContent = ot; }, 1000); return;
      case 'fav': var k = S.favs.indexOf(id); if (k >= 0) S.favs.splice(k, 1); else { S.favs.push(id); track('fav', id); } save(); updNav();
        if (S.tab === 'fav') return render();
        document.querySelectorAll('[data-act=fav][data-id="' + id + '"]').forEach(function (b) { var on = S.favs.indexOf(id) >= 0; b.classList.toggle('on', on); b.textContent = (b.classList.contains('rb') || b.classList.contains('ico')) ? (on ? '❤️' : '🤍') : (on ? '❤️ В избранном' : '🤍 В избранное'); }); return;
      case 'shareset': return shareSet(prod(id));
      case 'ilx': var ih = $('.ilh'); if (ih) ih.remove(); return;
      case 'ilask': var ih2 = $('.ilh'); if (ih2) ih2.remove(); IH.chosen = true; return aiOpen();
      case 'upsell': var uk = id; if (S.upsell[uk]) delete S.upsell[uk]; else S.upsell[uk] = 1; ls('upsell', S.upsell); return render();
      case 'zoom': seen(id); return zoom(prod(id), +t.getAttribute('data-i') || 0);
      case 'gzoom': var gi = (S.gal || []).filter(function (x) { return x.id === id; })[0]; return gi && zoom({ photos: [gi.photo], title: gi.caption });
      case 'cktog': cartOff(); if (S.off[id]) delete S.off[id]; else S.off[id] = 1; ls('cartoff', S.off); return render();
      case 'selall': S.off = {}; ls('cartoff', S.off); return render();
      case 'inc': S.cart[id] = Math.min(99, (S.cart[id] || 0) + 1); save(); return render();
      case 'dec': if ((S.cart[id] || 0) > 1) S.cart[id]--; else delete S.cart[id]; save(); return render();
      case 'del': delete S.cart[id]; save(); return render();
      case 'sinc': S.singles[id] = Math.min(500, (S.singles[id] || 0) + 1); save(); return render();
      case 'sdec': if ((S.singles[id] || 0) > 1) S.singles[id]--; else delete S.singles[id]; save(); return render();
      case 'promo':
        var pc = (S.promoText || '').trim(), pe = $('#perr');
        if (!pc) { if (pe) pe.innerHTML = '<div class="err">' + esc(ERR.promo_empty) + '</div>'; return; }
        t.disabled = true; t.textContent = 'Проверяем…';
        return api('promo', { code: pc }).then(function (r) { S.promo = { code: r.code, mode: r.mode, value: +r.value || 0 }; S.promoText = ''; render(); }, function (e) { t.disabled = false; t.textContent = 'Применить'; var pe2 = $('#perr'); if (pe2) pe2.innerHTML = '<div class="err">' + esc(errText(e)) + '</div>'; });
      case 'promox': S.promo = null; return render();
      case 'kind': S.form.kind = id; saveDraft(); return render();
      case 'sendwa': if (!checkForm()) return; cartLines().forEach(function (x) { track('wa', x.p.id); }); openWa(waLink(cartMsg())); return;
      case 'sendsite': if (!checkForm()) return; cartLines().forEach(function (x) { track('wa', x.p.id); }); return sendSite(t);
      case 'star': S.form.rating = +id; return render();
      case 'sendrev': return sendReview(t);
      case 'install': if (DEFERRED) { DEFERRED.prompt(); DEFERRED = null; } return;
      case 'rphoto': t.disabled = true; t.textContent = 'Загружаем…'; return api('reviewPhoto', { id: id }).then(function (r) { var h = document.querySelector('[data-rphoto="' + id + '"]'); if (h) h.innerHTML = '<img alt="" src="' + r.data + '">'; }, function (er) { t.disabled = false; t.textContent = '📷 Показать фото'; alert(errText(er)); });
    }
  });
  /* ---------- запуск: сначала кэш (мгновенно), потом свежие данные ---------- */
  function applyConfig(c) {
    if (!c) return;
    CFG.gateway = c['адресШлюза'] || CFG.gateway; CFG.booking = c['ссылкаЗаписи'] || CFG.booking; CFG.wa = normPhone(c['ватсапАдмина']) || CFG.wa; CFG.apk = c['apkUrl'] || CFG.apk;
    if (c['сайт'] && typeof c['сайт'] === 'object') { var cs = c['сайт']; CFG.site = { addr: cs['адрес'], place: cs['место'], floor: cs['этаж'], hours: cs['график'], rating: cs['рейтинг'], rcount: cs['оценок'], gis: cs['ссылка2гис'] }; }
  }
  function showUpd(w) {
    S.waiting = w; if ($('.upd')) return;
    var b = document.createElement('button'); b.className = 'upd'; b.setAttribute('data-act', 'upd'); b.textContent = '🆕 Доступно обновление — Нажмите, чтобы обновить'; document.body.appendChild(b);
  }
  function watchSW() {
    if (!('serviceWorker' in navigator) || location.protocol.indexOf('http') !== 0) return;
    var reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () { if (reloaded || !S.waiting) return; reloaded = true; location.reload(); });
    navigator.serviceWorker.register('sw.js').then(function (reg) {
      if (reg.waiting && navigator.serviceWorker.controller) showUpd(reg.waiting);
      reg.addEventListener('updatefound', function () {
        var w = reg.installing; if (!w) return;
        w.addEventListener('statechange', function () { if (w.state === 'installed' && navigator.serviceWorker.controller) showUpd(w); });
      });
      var chk = function () { try { reg.update().catch(function () {}); } catch (e) {} };
      setInterval(chk, 30 * 60 * 1000);
      document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') chk(); });
    }).catch(function () {});
  }
  /* ---------- вход в админку: ?admin=1#admin, клик по номеру версии (вкладка «Ещё» и шапка) ---------- */
  (function () {   // удержание 2 секунды на номере версии
    var T = null; function stop() { if (T) { clearTimeout(T); T = null; } }
    document.addEventListener('pointerdown', function (e) { var v = e.target.closest && e.target.closest('.vtag'); if (!v) return; stop(); T = setTimeout(function () { T = null; openAdmin(); }, 2000); });
    ['pointerup', 'pointercancel', 'pointerleave', 'scroll'].forEach(function (n) { document.addEventListener(n, stop, true); });
    document.addEventListener('contextmenu', function (e) { if (e.target.closest && e.target.closest('.vtag')) e.preventDefault(); });
    /* вход № 2 (Создатель экосистемы): нажатие на «v9o9v9a9n» в едином подвале открывает окно мастер-PIN */
    function openCreator() {
      if (window.SHARADM) return window.SHARADM.creator();
      var sc = document.createElement('script'); sc.src = 'admin.js?v=' + VER; sc.onload = function () { if (window.SHARADM) window.SHARADM.creator(); }; document.head.appendChild(sc);
    }
    var crTaps = [];   /* тройной быстрый тап (3 нажатия за 1,5 сек), чтобы случайный клик не открывал окно PIN */
    document.addEventListener('click', function (e) {
      if (!(e.target.closest && e.target.closest('[data-act=creator]'))) return; e.preventDefault();
      var t = Date.now(); crTaps = crTaps.filter(function (x) { return t - x < 2000; }); crTaps.push(t);
      if (crTaps.length >= 5) { crTaps = []; openCreator(); }
    });
  })();
  function openAdmin() {
    if (window.SHARADM) return window.SHARADM.open();
    var sc = document.createElement('script'); sc.src = 'admin.js?v=' + VER;
    sc.onload = function () { if (window.SHARADM) window.SHARADM.open(); };
    document.head.appendChild(sc);
  }
  /* ---------- v2.2.1: «🎈 Подобрать шары (ИИ-помощник)»: быстрый подборщик без ключа + живой диалог через шлюз (Gemini) ---------- */
  var AIW = null;
  var AI_OCC = { 'День рождения': ['рожден', 'днюх', 'именин'], 'Свадьба': ['свад', 'невест', 'жених'], 'Выписка': ['выписк', 'роддом', 'новорожд', 'малыш'], 'Гендер-пати': ['гендер', 'пати', 'мальчик или девочка'], '8 Марта': ['8 март', 'женск', 'мам'], 'Юбилей': ['юбил'], 'Выпускной': ['выпуск', 'школ', 'садик', 'сад'] };
  var AI_WHO = { 'Девочке': ['девоч', 'принцесс', 'дочк'], 'Мальчику': ['мальчик', 'сын', 'машин'], 'Женщине': ['женщин', 'жен', 'мам', 'любим', 'бабуш'], 'Мужчине': ['мужчин', 'муж', 'пап', 'папа', 'дедушк'], 'Малышу': ['малыш', 'годик', '1 год', 'ребён', 'ребен'], 'Паре': ['пар', 'любов', 'сердц', 'свидани', 'свад'] };
  /* ---------- v2.2.13: SEO-паспорт карточки (Кому: g девочке / b мальчику / k ребёнку / a взрослому / x всем; Повод: b день рождения / d выписка / j юбилей / w свадьба) + жёсткая матрица анти-конфликтов ---------- */
  var REQ_W = { g: ['девоч', 'дочк', 'дочер', 'внучк', 'племянниц', 'принцесс'], b: ['мальчик', 'сын', 'внук', 'племянник'], a: ['мужчин', 'муж', 'жен', 'мам', 'пап', 'бабушк', 'дедушк', 'юбил', 'девушк', 'парн', 'любим', 'коллег', 'взросл', 'начальник', 'подруг', 'свад', 'невест', 'жених'], k: ['малыш', 'ребен', 'выписк', 'роддом', 'новорожд', 'годик', 'садик', 'детск'] };
  var REQ_O = [['j', ['юбил']], ['w', ['свад', 'невест', 'жених', 'помолвк']], ['d', ['выписк', 'роддом', 'новорожд']], ['b', ['рожден', 'днюх', 'день рожд']]];
  function aiIntent(text) {   // что просит гость: кому и повод — по первому упоминанию (то же правило и в шлюзе)
    var low = String(text || '').toLowerCase().replace(/ё/g, 'е'), best = -1, w = '', ob = -1, o = '';
    ['g', 'b', 'a', 'k'].forEach(function (k) { REQ_W[k].forEach(function (x) { var i = low.indexOf(x); if (i >= 0 && (best < 0 || i < best)) { best = i; w = k; } }); });
    REQ_O.forEach(function (c) { c[1].forEach(function (x) { var i = low.indexOf(x); if (i >= 0 && (ob < 0 || i < ob)) { ob = i; o = c[0]; } }); });
    return { w: w, o: o };
  }
  function aiAllowed(w, o, ps) {
    var ok = { g: 'gkx', b: 'bkx', a: 'ax', k: 'kgbx' }, pw = (ps && ps.w) || 'x', po = (ps && ps.o) || '';
    if (w && ok[w] && ok[w].indexOf(pw) < 0) return false;
    if (w === 'a' && po === 'd') return false;
    if ((w === 'g' || w === 'b' || w === 'k') && (po === 'j' || po === 'w')) return false;
    if (o === 'j' || o === 'w') { if (pw === 'g' || pw === 'b' || pw === 'k' || po === 'd') return false; }
    if (o === 'd') { if (pw === 'a' || po === 'j' || po === 'w') return false; }
    return true;
  }
  function passGuess(p) {   // запасной вариант, пока паспорт не заполнен кнопкой «⚡ Автозаполнить»: те же слова, что в шлюзе
    var kw = (S.shop && S.shop.settings && S.shop.settings.seo_kw) || {}, hay = aiHay(p), sc = { g: 0, b: 0, a: 0, k: 0 };
    ['g', 'b', 'a', 'k'].forEach(function (k) { (kw[k] || []).forEach(function (w) { var weak = w.charAt(0) === '~', st = weak ? w.slice(1) : w; if (hay.indexOf(st) >= 0) sc[k] += weak ? 0.5 : 1; }); });
    var kid = sc.g + sc.b + sc.k, w = sc.a > 0 && sc.a > kid ? 'a' : kid > 0 ? (sc.g > sc.b ? 'g' : sc.b > sc.g ? 'b' : 'k') : 'x';
    var o = /юбил/.test(hay) ? 'j' : /свад|невест|жених|помолвк|девичник/.test(hay) ? 'w' : /выписк|роддом|новорожд/.test(hay) ? 'd' : /рожден|днюх|годик/.test(hay) ? 'b' : '';
    if ((o === 'j' || o === 'w') && w !== 'a') w = 'a'; if (o === 'd' && (w === 'a' || w === 'x')) w = 'k';
    return { w: w, o: o, t: '' };
  }
  function passOf(p) {
    var m = (S.shop && S.shop.settings && S.shop.settings.seo_pass) || {}, v = m[p.id];
    if (v) { var q = String(v).split('|'); return { w: /^[gbkax]$/.test(q[0]) ? q[0] : 'x', o: /^[bdjw]$/.test(q[1]) ? q[1] : '', t: q[2] || '' }; }
    return passGuess(p);
  }
  function passWords(ps) { return ({ g: 'девочке девочка', b: 'мальчику мальчик', k: 'ребёнку малышу', a: 'взрослому', x: '' }[ps.w] || '') + ' ' + ({ b: 'день рождения', d: 'выписка', j: 'юбилей', w: 'свадьба' }[ps.o] || '') + ' ' + (ps.t || '').replace(/,/g, ' '); }
  function catIn(p, id) { return descIds(id).indexOf(p.category) >= 0; }
  function aiOn() { return !!(S.shop && S.shop.settings && S.shop.settings.ai); }
  function aiSaved() { var v = ls('aichat'); if (v && v.msgs && v.msgs.length && Date.now() - v.t < 60 * 864e5) return v; if (v) ls('aichat', null); return null; }
  function aiBtnHTML() { return aiOn() ? '<button class="aibtn ilona" data-act="aiopen" type="button">' + (aiSaved() ? '▶ Продолжить разговор с ИИлоной' : '👩🏻‍🎨 ИИлона • ИИ-декоратор шаров') + '</button>' : ''; }
  function aiHay(p) {
    var c = catOf(p), f = []; try { for (var k in (p.filt || {})) f = f.concat(p.filt[k]); } catch (e) {}
    return [p.title, p.description, p.compound, c ? c.title : '', (p.colors || []).join(' '), f.join(' ')].join(' ').toLowerCase().replace(/ё/g, 'е');
  }
  function aiParse(text) {   // разбор запроса: кому/повод (для анти-конфликтов), бюджет, ключевые слова
    var q = { occ: '', who: '', wc: '', oc: '', color: '', budget: '', text: '', cat: '', tag: '' }, low = String(text || '').toLowerCase().replace(/ё/g, 'е'), words = [];
    var m = /до\s*(\d[\d\s]*)\s*(тыс|т\b|к\b)?/.exec(low) || /(\d[\d\s]*)\s*(₸|тг|тенге|тыс)/.exec(low);
    if (m) { var n = parseInt(m[1].replace(/\s/g, ''), 10) || 0; if (m[2] && /тыс|т|к/.test(m[2]) && n < 1000) n *= 1000; if (n >= 500) q.budget = n; }
    var it = aiIntent(low); q.wc = it.w; q.oc = it.o;
    AI_TOPICS.forEach(function (t) { if (low.indexOf(t[0]) >= 0 && t[1]) words.push(t[1]); });
    q.text = words.join(' '); if (!q.budget && !q.wc && !q.oc && !q.text) q.text = text;
    return q;
  }
  function aiQuick(q, n) {   // подбор из каталога: СТРОГАЯ матрица анти-конфликтов по SEO-паспорту, затем баллы
    var list = ((S.shop && S.shop.products) || []).filter(function (p) { return (!q.budget || (p.price > 0 && p.price <= q.budget)) && (!q.cat || catIn(p, q.cat)) && aiAllowed(q.wc, q.oc, passOf(p)); });
    var free = String(q.text || '').toLowerCase().replace(/ё/g, 'е').split(/[^а-яa-z0-9]+/).filter(function (w) { return w.length >= 4; }).map(function (w) { return w.slice(0, 5); });
    var col = String(q.color || '').toLowerCase(), tg = String(q.tag || '').toLowerCase().replace(/ё/g, 'е');
    var any = !!(q.wc || q.oc || free.length || col || tg);
    var sc = list.map(function (p) {
      var h = aiHay(p) + ' ' + passWords(passOf(p)), ps = passOf(p), s = 0;
      if (q.oc && ps.o === q.oc) s += 4; if (q.wc && ps.w === q.wc) s += 3; if (col && h.indexOf(col) >= 0) s += 3; if (tg && h.indexOf(tg) >= 0) s += 3;
      free.forEach(function (w) { if (h.indexOf(w) >= 0) s += 2; }); if (p.hit) s += 0.5;
      return { p: p, s: s };
    });
    sc = sc.filter(function (x) { return !any || x.s >= 2; }).sort(function (a, b) { return b.s - a.s || a.p.price - b.p.price; });
    return sc.slice(0, n || 3).map(function (x) { return x.p; });
  }
  function aiCardHTML(p) {
    var im = (p.photos && p.photos[0]) || p.photo || p.image || '';
    var pr = p.price > 0 ? money(p.price) + ' ₸' : 'цена по запросу', inC = !!S.cart[p.id];
    return '<div class="aic"><span class="aip"' + fidAttr(p) + (fidAttr(p) ? ' data-act="zoom" data-id="' + esc(p.id) + '"' : '') + '>' + (fidAttr(p) ? '' : '🎈') + '</span><div style="flex:1;min-width:0"><div class="aitl"><span>' + esc(setLabel(p)) + '</span><span>• ' + pr + '</span></div>' +
      (p.title && p.title !== setLabel(p) ? '<small>' + esc(p.title) + '</small>' : '') + '<div class="aib">' + cbHTML(p.id, '') + '<button class="btn" data-act="aiview" data-id="' + esc(p.id) + '" type="button">👁️ Смотреть набор</button></div></div></div>';
  }
  function aiPreview(id) {
    var p = prod(id); if (!p) return; var old = document.querySelector('.pvw'); if (old) old.remove();
    var im = (p.photos && p.photos[0]) || p.photo || p.image || '';
    var el = document.createElement('div'); el.className = 'pvw';
    el.innerHTML = '<div class="pvc"><button class="chip" data-act="pvclose" type="button">✕ Закрыть</button>' + '<div class="pvph"' + fidAttr(p) + '></div><h3>' + esc(setLabel(p)) + ' • ' + (p.price > 0 ? money(p.price) + ' ₸' : 'цена по запросу') + '</h3><b>' + esc(p.title) + '</b><p>' + esc(p.description || p.compound || '') + '</p>' + cbHTML(p.id, '') + '</div>';
    document.body.appendChild(el); hydrate();
  }
  function aiMore() {
    var seen = AIW.seen = AIW.seen || {}; (AIW.shown || []).forEach(function (i) { seen[i] = 1; });
    var all = aiQuick(AIW.q) || [], nx = all.filter(function (p) { return !seen[p.id]; });
    if (!nx.length) { seen = AIW.seen = {}; nx = all; }
    AIW.res = nx.slice(0, 5); AIW.shown = AIW.res.map(function (p) { return p.id; });
  }
  function aiWaHTML(text, label) { return '<a class="btn aiwa" href="' + esc(waLink(text)) + '" target="_blank" rel="noopener">' + (label || '💬 Написать менеджеру в WhatsApp') + '</a>'; }
  function aiWish() { var u = (AIW.msgs || []).filter(function (m) { return m.role === 'user'; }).slice(-3).map(function (m) { return m.text; }).join('. '); return u.slice(0, 400); }
  function aiOrderHTML(o) {
    var tot = 0, lines = o.ids.map(function (id) { var p = prod(id); if (!p) return ''; tot += p.price || 0; return '<li>' + esc(p.title) + ' — ' + (p.price > 0 ? money(p.price) + ' ₸' : 'цена по запросу') + '</li>'; }).join('');
    return '<div class="aic aio"><b>🧾 Карточка заказа</b><ul>' + lines + '</ul>' + (tot ? '<p class="muted">Итого: ' + money(tot) + ' ₸</p>' : '') +
      '<label>Ваше имя</label><input class="aif" data-k="name" value="' + esc(o.name) + '" maxlength="60" autocomplete="name">' +
      '<label>Телефон</label><input class="aif" data-k="phone" type="tel" value="' + esc(o.phone) + '" placeholder="+7 7XX XXX XX XX" autocomplete="tel">' +
      '<label>Получение</label><select class="aif" data-k="kind"><option value="pickup"' + (o.kind === 'pickup' ? ' selected' : '') + '>🏪 Самовывоз</option><option value="delivery"' + (o.kind === 'delivery' ? ' selected' : '') + '>🚚 Доставка</option></select>' +
      (o.kind === 'delivery' ? '<label>Адрес доставки</label><input class="aif" data-k="address" value="' + esc(o.address) + '" maxlength="200">' : '') +
      '<label>Дата и время</label><div class="aiws"><input class="aif" data-k="date" type="date" value="' + esc(o.date) + '"><input class="aif" data-k="time" value="' + esc(o.time) + '" placeholder="Время" maxlength="20"></div>' +
      '<label>Пожелание</label><textarea class="aif" data-k="wish" rows="2" maxlength="300">' + esc(o.wish) + '</textarea>' +
      '<label class="chk cons"><input type="checkbox" id="ai-cons"><span>Я согласен(на) с <a href="#" data-act="privacy">Политикой конфиденциальности</a> и обработкой персональных данных</span></label>' +
      '<div id="ai-oerr" class="err" hidden></div><button class="btn pri dis" id="ai-send" data-act="aisend" type="button">✅ Сформировать заказ</button></div>';
  }
  var AI_START_DEF = [{ id: 'girl', label: 'Девочке', on: true, kind: 'ask', text: 'Шары девочке', who: 'g' }, { id: 'boy', label: 'Мальчику', on: true, kind: 'ask', text: 'Шары мальчику', who: 'b' }, { id: 'disch', label: 'На выписку', on: true, kind: 'ask', text: 'Шары на выписку', occ: 'd' }, { id: 'b15', label: 'До 15 000 ₸', on: true, kind: 'ask', text: 'Шары до 15000', budget: 15000 }, { id: 'card', label: '💌 Подпись на открытку', on: true, kind: 'card' }, { id: 'surp', label: '🎲 Удиви меня!', on: true, kind: 'surprise' }];
  function aiChipsCfg() { var l = S.shop && S.shop.settings && S.shop.settings.ai_chips; return (Array.isArray(l) && l.length ? l : AI_START_DEF).filter(function (c) { return c && c.on && c.label; }); }
  function aiStat(t) { var x = String(t || '').trim(); if (x.length >= 3 && x.length <= 40 && !/^(ещ[её]|другие)/i.test(x)) track('aiq', x); }   // «Ещё варианты?» в частые запросы не попадает
  function aiChipBarHTML() {
    var cfg = aiChipsCfg(), low = {}, h = '';
    cfg.forEach(function (c) { low[c.label.toLowerCase()] = 1; h += '<button class="chip" data-act="aichip" data-c="' + esc(c.id) + '" type="button">' + esc(c.label) + '</button>'; });
    var extra = 0; ((AIW && AIW.top) || []).forEach(function (k) { var l = String(k).toLowerCase(); if (extra < 2 && !low[l] && !/ещ[её]\s*вариант|^другие/.test(l)) { low[l] = 1; extra++; h += '<button class="chip" data-act="aichip" data-t="' + esc(k.charAt(0).toUpperCase() + k.slice(1)) + '" type="button">' + esc(k.charAt(0).toUpperCase() + k.slice(1)) + '</button>'; } });
    return h;
  }
  var AI_TOPICS = [['юбил', 'юбилей'], ['рожден', 'день рождения'], ['днюх', 'день рождения'], ['выпис', 'выписка'], ['роддом', 'выписка'], ['новорожд', 'выписка'], ['любим', 'любимой сердце'], ['сердц', 'любимой сердце'], ['цифр', 'цифра'], ['свад', 'свадьба'], ['девоч', ''], ['мальчик', '']];
  var AI_YES = ['Подобрала наборы из каталога — смотрите, что нашла! 🎈', 'Нашла для вас пару красивых вариантов ✨', 'Собрала подборку из нашего каталога — по-моему, получилось ярко! 💫'];
  function aiRemember(list) { var seen = AIW.seen = AIW.seen || {}; list.forEach(function (p) { seen[p.id] = 1; }); }
  function aiLocalAnswer(text, qo) {   // подбор из каталога без ИИ: по SEO-паспорту, с анти-конфликтами; запоминаем показанное для «Ещё варианты?»
    var q = qo || aiParse(text), res = aiQuick(q, 400) || [], first = res.slice(0, 3);
    AIW.q = q; AIW.lastText = text; AIW.seen = {}; aiRemember(first);
    if (!first.length) return aiNear('sim');
    AIW.msgs.push(first.length ? { role: 'model', text: aiNote(AI_YES[Math.floor(Math.random() * AI_YES.length)]), products: first.map(function (p) { return { id: p.id }; }), quick: true } : { role: 'model', text: 'Точных совпадений в каталоге нет 🙈 Уточните пожелание или напишите мастеру — подскажем и сделаем под заказ.', handoff: true, wish: text, quick: true });
  }
  var AI_NOTE = ' 🎨 Кстати, любой понравившийся набор можно собрать в нужной цветовой гамме и с вашей надписью.';
  function aiNote(t) { if (AIW && !AIW.noted) { AIW.noted = 1; return t + AI_NOTE; } return t; }
  function aiNear(kind) {   // точных совпадений нет: не обрываем диалог, предлагаем 2–3 близкие или популярные наборы
    var seen = AIW.seen = AIW.seen || {}, all = ((S.shop && S.shop.products) || []).slice(), last = null;
    (AIW.msgs || []).forEach(function (m) { (m.products || []).forEach(function (c) { last = prod(c.id) || last; }); });
    all.sort(function (p, q) { return (q.hit ? 1 : 0) - (p.hit ? 1 : 0); });
    var pool = all.filter(function (p) { return !seen[p.id]; }); if (kind === 'sim' && last) { var same = pool.filter(function (p) { return p.category === last.category; }); if (same.length) pool = same; }
    if (!pool.length) { seen = AIW.seen = {}; pool = all; if (kind === 'sim' && last) { var s2 = pool.filter(function (p) { return p.id !== last.id && p.category === last.category; }); if (s2.length) pool = s2; } }
    var pick = pool.slice(0, 3); aiRemember(pick);
    AIW.msgs.push({ role: 'model', text: pick.length ? 'Точных совпадений больше нет, но вот ' + (kind === 'pop' ? 'самые популярные' : 'близкие по стилю') + ' наборы 💫 Любой можно собрать в нужной цветовой гамме и с вашей надписью.' : 'Пока в каталоге больше нет наборов, но мастер соберёт особенный под заказ.', products: pick.map(function (p) { return { id: p.id }; }), quick: true, near: true, wish: AIW.lastText || '' });
  }
  function aiMoreIntent(t) { return t.length <= 30 && /^\s*(покажи\s+)?(ещ[её]|другие)(\s+вариант\S*)?\s*[?!.]*\s*$/i.test(t); }
  function aiMoreVariants() {   // «🔁 Ещё варианты?»: следующие подходящие наборы по ТОМУ ЖЕ запросу, уже показанные пропускаем
    var q = AIW.q || aiParse(AIW.lastText || ''); AIW.q = q;
    var seen = AIW.seen = AIW.seen || {}, all = aiQuick(q, 400), nx = all.filter(function (p) { return !seen[p.id]; });
    if (!nx.length) return aiNear('sim');
    var pick = nx.slice(0, 3); aiRemember(pick);
    AIW.msgs.push({ role: 'model', text: aiNote('Нашла ещё варианты по тому же запросу 💫'), products: pick.map(function (p) { return { id: p.id }; }), quick: true });
  }
  var AI_SIGN = {
    b: ['С днём рождения! Пусть жизнь будет яркой, как воздушные шарики, а мечты взлетают выше облаков 🎈', 'Поздравляю с днём рождения! Желаю море улыбок, тёплых объятий и чудес — каждый день!', 'С праздником! Пусть сегодня сбудется всё, о чём мечтается, а на торте свечи задует самое счастливое желание 🎂'],
    d: ['С рождением малыша! Пусть дом наполнится смехом, теплом и самыми сладкими снами 💛', 'Поздравляем с выпиской! Здоровья малышу, терпения и огромного счастья маме и папе!', 'Добро пожаловать домой, чудо! Пусть вас всегда окружает любовь 🎈'],
    j: ['С юбилеем! Пусть годы приносят только мудрость, радость и поводы для праздника 🎉', 'Поздравляем с юбилеем! Здоровья, тепла рядом и яркого настроения каждый день!', 'С юбилеем! Вы — пример того, как красиво и со вкусом жить. Пусть всё задуманное сбывается!'],
    w: ['С днём свадьбы! Любви вам на долгие годы, нежности каждый день и поводов улыбаться вместе 💍', 'Совет да любовь! Пусть ваша семья будет крепкой, как якорь, и лёгкой, как воздушный шар 🎈', 'Поздравляем молодожёнов! Пусть жизнь будет такой же красивой, как этот день!'],
    '': ['Пусть этот день будет ярким, как воздушные шарики, и подарит море улыбок! 🎈', 'Поздравляю! Желаю счастья, тепла и чудесных сюрпризов — сегодня и всегда 💖', 'С праздником! Пусть всё задуманное сбывается легко и весело ✨']
  };
  function aiSignLocal() { var l = AI_SIGN[(AIW.q && AIW.q.oc) || ''] || AI_SIGN['']; AIW.msgs.push({ role: 'model', text: 'Держите три варианта для открытки 💌\n\n1) ' + l[0] + '\n\n2) ' + l[1] + '\n\n3) ' + l[2], quick: true }); }
  function aiSurprise(c) {   // «🎲 Удиви меня!»: три яркие композиции из разных разделов; анти-конфликты и бюджет учитываются
    var q = { wc: (AIW.q && AIW.q.wc) || '', oc: (AIW.q && AIW.q.oc) || '', budget: c.budget || (AIW.q && AIW.q.budget) || '', cat: c.cat || '', tag: c.tag || '', text: '' };
    var all = aiQuick(q, 400); if (c.who) q.wc = c.who; if (c.occ) q.oc = c.occ; all = aiQuick(q, 400);
    if (!all.length) { AIW.msgs.push({ role: 'model', text: 'Сюрприз не получился — под такие условия в каталоге пусто 🙈 Напишите мастеру, придумаем что-нибудь особенное!', handoff: true, wish: 'Удивите меня', quick: true }); return; }
    var pool = all.slice().sort(function () { return Math.random() - 0.5; }).sort(function (a, b) { return (b.hit ? 1 : 0) - (a.hit ? 1 : 0); }).slice(0, 18), pick = [], cats = {};
    pool.forEach(function (p) { if (pick.length < 3 && !cats[p.category]) { cats[p.category] = 1; pick.push(p); } }); pool.forEach(function (p) { if (pick.length < 3 && pick.indexOf(p) < 0) pick.push(p); });
    AIW.q = q; AIW.seen = {}; aiRemember(pick); AIW.lastText = 'Удиви меня';
    AIW.msgs.push({ role: 'model', text: 'Держите сюрприз от ИИлоны! 🎲 Выбрала три яркие композиции — от самой смелой до самой нежной. Зажмурьтесь и выбирайте сердцем 💖', products: pick.map(function (p) { return { id: p.id }; }), quick: true });
  }
  function aiSignAI() {   // «💌 Подпись на открытку»: 3 поздравления от ИИлоны (ИИ), при сбое — готовые тёплые варианты
    var q = AIW.q || {}, occ = { b: 'день рождения', d: 'выписка из роддома', j: 'юбилей', w: 'свадьба' }[q.oc] || '', who = { g: 'девочке', b: 'мальчику', k: 'малышу', a: 'взрослому' }[q.wc] || '';
    var prompt = 'Напиши 3 коротких тёплых и чуть озорных варианта подписи на открытку' + (occ ? ', повод: ' + occ : ', повод не уточнён — сделай универсальные') + (who ? ', кому: ' + who : '') + '. Нумеруй 1), 2), 3). Наборы из каталога не предлагай, product_ids оставь пустым.';
    aiAsk('💌 Подпись на открытку', prompt, aiSignLocal, true);
  }
  function aiChipClick(id) {
    if (!AIW || AIW.busy) return; var c = aiChipsCfg().filter(function (x) { return x.id === id; })[0]; if (!c) return;
    AIW.msgs.push({ role: 'user', text: c.label });
    if (c.kind === 'card') return aiSignAI();
    if (c.kind === 'surprise') { aiSurprise(c); return aiDraw(); }
    aiStat(c.label);
    var q = aiParse(c.text || c.label); if (c.who) q.wc = c.who; if (c.occ) q.oc = c.occ; if (c.cat) q.cat = c.cat; if (c.tag) q.tag = c.tag; if (c.budget) q.budget = c.budget;
    aiLocalAnswer(c.text || c.label, q); aiDraw();
  }
  function aiChipRun(text) {
    if (!AIW || AIW.busy) return; aiStat(text);
    AIW.msgs.push({ role: 'user', text: text }); if (aiMoreIntent(text)) aiMoreVariants(); else aiLocalAnswer(text); aiDraw();
  }
  function aiBodyHTML() {
    var lastP = -1; AIW.msgs.forEach(function (m, i) { if (m.products && m.products.length) lastP = i; });
    var h = '<div class="aichipbar">' + aiChipBarHTML() + '</div><div class="aibody" id="aibody">';
    h += '<div class="aimsgs">' + (AIW.msgs.length ? '' : '<div class="aim bot">Здравствуйте! Я ИИлона, ИИ-декоратор студии «Миллион шаров» 👩🏻‍🎨 Подберу шарики для праздника и подскажу, какие цвета дружат между собой 💖 Нажмите подсказку сверху или просто напишите, какой праздник и для кого, — я всё найду! 🎨 Любой понравившийся набор можно собрать в нужной цветовой гамме и с вашей надписью.</div>') +
      AIW.msgs.map(function (m, mi) {
        var x = '<div class="aim ' + (m.role === 'user' ? 'usr' : 'bot') + '">' + esc(m.text) + '</div>';
        if (m.products && m.products.length) x += m.products.map(function (c) { var p = prod(c.id); return p ? aiCardHTML(p) : ''; }).join('') + (mi === lastP && !AIW.busy ? (m.near ? '<div class="aimore"><button class="chip" data-act="aipop" type="button">✨ Показать популярные</button><button class="chip" data-act="aisim" type="button">🎲 Похожие варианты</button></div>' + aiWaHTML('Здравствуйте! Хочу набор шаров: ' + (m.wish || aiWish() || 'нужна консультация')) : '<div class="aimore"><button class="chip" data-act="aimorev" type="button">🔁 Ещё варианты?</button></div>') : '');
        if (m.handoff) x += '<div class="aic"><small>Это лучше обсудить напрямую с менеджером (администратором).</small>' + aiWaHTML('Здравствуйте! Хочу индивидуальный заказ: ' + (m.wish || aiWish() || 'нужна консультация')) + '</div>';
        return x;
      }).join('') + (AIW.busy ? '<div class="aim bot aiwait">⏳ Подбираю лучшие наборы...</div>' : '') + '</div>' + (AIW.order ? aiOrderHTML(AIW.order) : aiResumeHTML()) +
      (AIW.err ? '<div class="err">' + esc(AIW.err) + '</div>' : '') + '</div>' +
      '<div class="aisend"><input id="ai-in" placeholder="Напишите, какие шары ищете..." maxlength="300" autocomplete="off" enterkeyhint="send"><button class="btn pri" data-act="aisendmsg" type="button" aria-label="Отправить">➤</button></div>';
    return h;
  }
  function aiDraw() { var b = document.querySelector('.aiw'); if (!b) return; var oi = b.querySelector('#ai-in'), ov = oi ? oi.value : '', of = oi && document.activeElement === oi; var keep = b.querySelector('.aibody'), st = keep ? keep.scrollTop : 0; b.querySelector('.aiin').innerHTML = aiBodyHTML(); var nb = b.querySelector('.aibody'); if (nb) { nb.scrollTop = nb.scrollHeight; } var ni = b.querySelector('#ai-in'); if (ni) { ni.value = ov; if (of) ni.focus(); } hydrate(); }
  function aiKb() { var w = document.querySelector('.aiw'), v = window.visualViewport; if (!w || !v || !document.body.classList.contains('aikb')) return; var kb = Math.max(0, window.innerHeight - v.height - v.offsetTop); w.style.bottom = kb > 80 ? kb + 'px' : ''; }
  if (window.visualViewport) { window.visualViewport.addEventListener('resize', aiKb); window.visualViewport.addEventListener('scroll', aiKb); }
  function aiOpen() {
    if (!aiOn() || document.querySelector('.aiw')) return;
    AIW = { mode: 'chat', q: { occ: '', who: '', color: '', budget: '', text: '' }, res: null, msgs: [], busy: false, order: null, err: '', sent: false, saved: false, resumed: false };
    var sv = aiSaved(); if (sv) { AIW.msgs = sv.msgs; AIW.resumed = true; AIW.saved = true; }
    var el = document.createElement('div'); el.className = 'aiw';
    el.innerHTML = '<div class="aihd"><b>👩🏻‍🎨 ИИлона • ИИ-декоратор</b><button class="chip" data-act="aireset" type="button">🗑️ Новый диалог</button><button class="chip" data-act="aiclose" aria-label="Закрыть" type="button">✕ Закрыть</button></div><div class="aicap">💾 Чат хранится на вашем телефоне не более 60 суток</div><div class="aiin"></div>';
    document.body.appendChild(el); document.body.classList.add('noscr'); aiDraw();
    api('ai_hints', {}, true).then(function (r) { if (AIW && r && r.top) { AIW.top = r.top; var cb = document.querySelector('.aichipbar'); if (cb) cb.outerHTML = aiBodyHTML().split('</div><div class="aibody"')[0] + '</div>'; } }, function () {});
    el.addEventListener('focusin', function (e) { if (e.target && e.target.id === 'ai-in') { document.body.classList.add('aikb'); aiKb(); setTimeout(function () { var bd = el.querySelector('.aibody'); if (bd) bd.scrollTop = bd.scrollHeight; }, 250); } });
    el.addEventListener('focusout', function (e) { if (e.target && e.target.id === 'ai-in') setTimeout(function () { if (document.activeElement !== e.target) { document.body.classList.remove('aikb'); var w = document.querySelector('.aiw'); if (w) w.style.bottom = ''; } }, 120); });
    el.addEventListener('input', function (e) {
      var t = e.target; if (!AIW) return;
      if (t.getAttribute && t.getAttribute('data-q')) { var k = t.getAttribute('data-q'); AIW.q[k] = k === 'budget' ? parseInt(t.value, 10) || '' : t.value; }
      if (t.classList && t.classList.contains('aif') && t.getAttribute('data-k') && AIW.order) AIW.order[t.getAttribute('data-k')] = t.value;
    });
    el.addEventListener('change', function (e) {
      var t = e.target; if (!AIW) return;
      if (t.id === 'ai-cons') { var b = document.getElementById('ai-send'); if (b) b.classList.toggle('dis', !t.checked); var er = document.getElementById('ai-oerr'); if (er && t.checked) er.hidden = true; }
      if (t.getAttribute && t.getAttribute('data-k') === 'kind' && AIW.order) { AIW.order.kind = t.value; aiDraw(); }
    });
    el.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.id === 'ai-in') { e.preventDefault(); aiSend(); } });
  }
  function aiLastIds() { for (var i = AIW.msgs.length - 1; i >= 0; i--) { var m = AIW.msgs[i]; if (m.products && m.products.length) return m.products; } return null; }
  function aiResumeHTML() {
    var l = AIW.resumed && !AIW.order && !AIW.sent ? aiLastIds() : null;
    return l ? '<div class="airesume">Вы остановились на подборе: <b>' + l.map(function (x) { return esc(x.title); }).join(', ') + '</b><button class="btn pri" data-act="airesume" type="button">✅ Оформить этот набор</button></div>' : '';
  }
  function aiMemo() {
    var t = 'ПАМЯТКА ПОДБОРА — Миллион шаров • Уральск\nДата: ' + new Date().toLocaleDateString('ru-RU') + '\n\n', l = aiLastIds();
    if (l) t += 'Подобранные наборы:\n' + l.map(function (x) { return '• ' + x.title + (x.price > 0 ? ' — ' + money(x.price) + ' ₸' : ''); }).join('\n') + '\n\n';
    t += 'Диалог:\n' + AIW.msgs.map(function (m) { return (m.role === 'user' ? 'Вы: ' : 'Помощник: ') + m.text; }).join('\n') + '\n\nЗаказать: откройте сайт и нажмите «Продолжить подбор» или напишите нам в WhatsApp.\n';
    return t;
  }
  function aiSaveChat() { if (AIW.res && AIW.res.length && !AIW.msgs.some(function (m) { return m.quick; })) AIW.msgs.push({ role: 'bot', text: 'Подобранные наборы (быстрый подбор):', products: AIW.res.map(function (p) { return { id: p.id }; }), quick: true }); ls('aichat', { t: Date.now(), msgs: AIW.msgs.slice(-20).map(function (m) { return { role: m.role, text: m.text, products: m.products || [], handoff: !!m.handoff, wish: m.wish || '' }; }) }); AIW.saved = true; }
  function aiCloseAsk() {
    var el = document.createElement('div'); el.className = 'aicl';
    el.innerHTML = '<div class="aicbox"><h3>⚠️ Внимание! Этот чат не сохранится, если вы закроете его без сохранения.</h3><p>Нажмите «Сохранить» — тогда при следующем визите на сайт ваш диалог и подобранные наборы автоматически возобновятся (хранятся на вашем телефоне не более 60 суток).</p>' +
      '<button class="btn pri" data-w="save" type="button">✅ Сохранить на телефоне (возобновится в течение 60 суток)</button><button class="btn" data-w="sh" type="button">📤 Поделиться подборкой</button><button class="btn" data-w="drop" type="button">🗑️ Закрыть без сохранения</button></div>';
    el.addEventListener('click', function (e) {
      var w = e.target.getAttribute && e.target.getAttribute('data-w'); if (!w) return;
      if (w === 'save') { aiSaveChat(); el.remove(); aiClose(); }
      else if (w === 'sh') { shareChat(); }
      else if (w === 'drop') { ls('aichat', null); el.remove(); aiClose(); }
    });
    document.body.appendChild(el);
  }
  /* v2.2.12: мягкая подсказка ИИлоны в углу — если каталог листают дольше 25 секунд и ничего не выбрано */
  var IH = { t0: Date.now(), chosen: false, shown: false, timer: null };
  function ilonaHintStart() {
    if (IH.timer) return;
    document.addEventListener('click', function (e) { var a = e.target && e.target.closest ? e.target.closest('[data-act]') : null; if ((a && /^(add|fav|wa|inc|detail|aiopen)$/.test(a.getAttribute('data-act'))) || (e.target && e.target.closest && e.target.closest('.cbs'))) IH.chosen = true; }, true);
    IH.timer = setInterval(function () {
      if (IH.shown || IH.chosen || !aiOn() || !S.shop || ls('ihint') === localDay()) return;
      if (S.tab !== 'home' || document.querySelector('.aiw,.det,.lb,.ilh') || Date.now() - IH.t0 < 25000) return;
      IH.shown = true; ls('ihint', localDay());
      var el = document.createElement('div'); el.className = 'ilh';
      el.innerHTML = '<button class="ilx" data-act="ilx" type="button" aria-label="Закрыть">✕</button><b>👩🏻‍🎨 ИИлона</b><span>Не можете выбрать? Подскажу сочетание цветов и фактур и подберу готовый набор!</span><button class="btn pri" data-act="ilask" type="button">Спросить ИИлону</button>';
      document.body.appendChild(el);
    }, 4000);
  }
  function aiClose() { S.ret = null; var el = document.querySelector('.aiw'); if (el) el.remove(); document.body.classList.remove('noscr'); AIW = null; }
  function aiSend() {
    var i = document.getElementById('ai-in'), t = i ? i.value.trim() : ''; if (!t || !AIW || AIW.busy) return;
    i.value = '';   // очищаем строку ввода сразу в момент нажатия «➤»
    if (aiMoreIntent(t)) { AIW.msgs.push({ role: 'user', text: t.slice(0, 300) }); aiMoreVariants(); return aiDraw(); }
    aiStat(t); aiAsk(t, t, function () { aiLocalAnswer(t); });
  }
  function aiAsk(shown, send, fb, skipPush) {   // живой диалог через шлюз; shown — что видит гость, send — что уходит ИИлоне; при сбое — локальный подбор
    if (!skipPush) AIW.msgs.push({ role: 'user', text: shown.slice(0, 300) });
    AIW.busy = true; AIW.err = ''; aiDraw();
    var done = false, tm = null, plain = send === shown;
    function fallback() { if (done) return; done = true; clearTimeout(tm); AIW.busy = false; AIW.err = ''; fb(); aiDraw(); }   // НИКОГДА без красной ошибки
    tm = setTimeout(fallback, 30000);
    var msgs = AIW.msgs.slice(-10).map(function (m) { return { role: m.role === 'user' ? 'user' : 'model', text: m.text }; }); msgs[msgs.length - 1].text = send.slice(0, 300);
    api('ai_chat', { dev: devId(), messages: msgs }).then(function (r) {
      if (done) return; done = true; clearTimeout(tm);
      if (!r || !r.reply) { done = false; return fallback(); }
      var q = plain ? aiParse(shown) : (AIW.q || {}), pr = (r.products || []).filter(function (x) { var p = prod(x.id); return p && aiAllowed(q.wc, q.oc, passOf(p)); });   // анти-конфликты и на клиенте
      AIW.busy = false; if (plain) { AIW.q = q; AIW.lastText = shown; AIW.seen = {}; } aiRemember(pr.map(function (x) { return prod(x.id); }));
      AIW.msgs.push({ role: 'model', text: pr.length ? aiNote(r.reply) : r.reply, products: pr, handoff: !!r.handoff, wish: aiWish() });
      if (r.want_order && pr.length) AIW.order = { ids: pr.map(function (x) { return x.id; }), name: '', phone: '', kind: 'pickup', address: '', date: '', time: '', wish: aiWish() };
      aiDraw();
    }, function () { fallback(); });
  }
  function aiOrderSend(btn) {
    var o = AIW.order, cons = document.getElementById('ai-cons'), er = document.getElementById('ai-oerr');
    if (!cons || !cons.checked) { if (er) { er.hidden = false; er.textContent = '⛔ Без согласия с Политикой конфиденциальности и обработкой персональных данных заказ будет отклонён. Отметьте галочку.'; } return; }
    btn.disabled = true; btn.textContent = 'Отправляем…';
    api('order', { name: o.name, phone: o.phone, kind: o.kind, address: o.kind === 'delivery' ? o.address : '', date: o.date, time: o.time, wish: ('💬 Через ИИ-помощника. ' + o.wish).slice(0, 300), items: o.ids.map(function (id) { return { id: id, qty: 1 }; }), consent: true, src: 'ai', gift: { on: false } }).then(function (r) {
      AIW.order = null; AIW.sent = true; ls('aichat', null); AIW.msgs.push({ role: 'model', text: '✅ Заявка ' + r.id + ' отправлена мастеру. Мы свяжемся с вами по указанному телефону.' }); aiDraw();
    }, function (e) { btn.disabled = false; btn.textContent = '✅ Сформировать заказ'; if (er) { er.hidden = false; er.textContent = errText(e); } });
  }
  function aiAct(act, t, id) {
    if (act === 'aiopen') return aiOpen();
    if (act === 'aiclose') { var aiAct = AIW && !AIW.sent && ((AIW.res && AIW.res.length) || AIW.msgs.length >= 1); if (aiAct && !AIW.saved) return aiCloseAsk(); if (aiAct && AIW.saved) aiSaveChat(); return aiClose(); }
    if (!AIW) return;
    if (act === 'aireset') { if (AIW.msgs.length && !confirm('Начать новый диалог? Текущий подбор будет очищен.')) return; AIW.msgs = []; AIW.order = null; AIW.res = null; AIW.sent = false; AIW.saved = false; AIW.resumed = false; AIW.err = ''; ls('aichat', null); return aiDraw(); }
    if (act === 'airesume') { var lp = aiLastIds(); if (!lp) return; AIW.order = { ids: lp.map(function (x) { return x.id; }), name: '', phone: '', kind: 'pickup', address: '', date: '', time: '', wish: aiWish() }; return aiDraw(); }
    if (act === 'aipop' || act === 'aisim') { if (AIW && !AIW.busy) { AIW.msgs.push({ role: 'user', text: act === 'aipop' ? 'Показать популярные' : 'Похожие варианты' }); aiNear(act === 'aipop' ? 'pop' : 'sim'); aiDraw(); } return; }
    if (act === 'aimorev') { if (AIW && !AIW.busy) { AIW.msgs.push({ role: 'user', text: 'Ещё варианты?' }); aiMoreVariants(); aiDraw(); } return; }
    if (act === 'aichip') { var cid = t.getAttribute('data-c'); return cid ? aiChipClick(cid) : aiChipRun(t.getAttribute('data-t')); }
    if (act === 'aiq') { var k = t.getAttribute('data-k'); AIW.q[k] = AIW.q[k] === id ? '' : id; return aiDraw(); }
    if (act === 'aifind') { AIW.res = aiQuick(AIW.q); AIW.shown = (AIW.res || []).map(function (p) { return p.id; }); aiDraw(); setTimeout(function () { var r = document.getElementById('ai-res'); if (r && r.scrollIntoView) r.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 30); return; }
    if (act === 'aiadd') { S.cart[id] = Math.min(99, (S.cart[id] || 0) + 1); save(); updNav(); var ot = t.getAttribute('data-ot') || t.textContent; t.setAttribute('data-ot', ot); t.textContent = '✅ Добавлено в корзину'; t.classList.add('ok'); setTimeout(function () { t.textContent = ot; t.classList.remove('ok'); }, 2000); return; }
    if (act === 'aiview') { openDetail(prod(id)); return; }
    if (act === 'pvclose') { var pv = document.querySelector('.pvw'); if (pv) pv.remove(); return; }
    if (act === 'aimore') { aiMore(); aiDraw(); setTimeout(function () { var r = document.getElementById('ai-res'); if (r && r.scrollIntoView) r.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 30); return; }
    if (act === 'aigo') { S.cart[id] = Math.max(1, S.cart[id] || 0); save(); aiClose(); return tab('cart'); }
    if (act === 'aisendmsg') return aiSend();
    if (act === 'aisend') return aiOrderSend(t);
  }

  window.SHAR = { S: S, api: api, ls: ls, esc: esc, money: money, errText: errText, ERR: ERR, VER: VER, hydrate: hydrate, loadPhoto: loadPhoto, render: render, loadShop: loadShop, subsOf: subsOf, itemSlug: itemSlug, siteBase: siteBase };
  function resetCaches() {   // v2.2.12: при смене версии сбрасываем кэш оболочки PWA (фото ph-v1 остаются)
    try { if (window.caches) caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== 'ph-v1'; }).map(function (k) { return caches.delete(k); })); }); } catch (e) {}
    try { if (navigator.serviceWorker) navigator.serviceWorker.getRegistrations().then(function (rs) { rs.forEach(function (r) { r.update(); }); }); } catch (e) {}
  }
  function lockWatch() {   // v2.2.12: пока открыто окно (карточка, лупа, фильтр, чат) — фон под ним не прокручивается
    try { var f = function () { document.body.classList.toggle('mlock', !!document.querySelector('.det,.lb,.fpanel,.aiw,.ilh.open')); }; new MutationObserver(f).observe(document.body, { childList: true }); } catch (e) {}
  }
  /* ---------- v2.2.15: локальный авто-вход из Единого Пульта (только localhost / 127.0.0.1; на боевом сайте молча выходит) ---------- */
  function localAutoLogin() {
    try {
      var m = /[?&]autologin=([A-Za-z0-9_\-]{8,80})/.exec(location.search); if (!m) return;
      var tok = m[1], pm = /[?&]pult=(\d{2,5})(?:&|$)/.exec(location.search);
      try { var u = new URL(location.href); u.searchParams.delete('autologin'); history.replaceState(null, '', u.pathname + (u.search || '') + u.hash); } catch (e) {}   // токен стирается из адреса сразу
      var h = location.hostname;
      if (location.protocol !== 'http:' || (h !== 'localhost' && h !== '127.0.0.1') || !pm) return;
      window.__SHAR_AUTO = true;
      fetch('http://127.0.0.1:' + pm[1] + '/__autologin_take?tok=' + encodeURIComponent(tok), { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
        if (!j || !j.ok || !j.pw) { window.__SHAR_AUTO = false; return; }
        var go = function () { if (window.SHARADM && window.SHARADM.autoLogin) window.SHARADM.autoLogin(j.pw); j = null; };
        if (window.SHARADM) return go();
        var sc = document.createElement('script'); sc.src = 'admin.js?v=' + VER; sc.onload = go; document.head.appendChild(sc);
      }).catch(function () { window.__SHAR_AUTO = false; });
    } catch (e) {}
  }
  function boot() {
    lockWatch();
    upInit();
    var th = ls('theme'); if (th) document.documentElement.setAttribute('data-theme', th);
    var vv = ls('vmode'); S.view = ['grid', 'list', 'big', 'reels'].indexOf(vv) >= 0 ? vv : 'grid'; S.hdr = ls('hdr') === 1;
    var pz0 = ls('prize'); S.prize = pz0 && pz0.exp > Date.now() ? pz0 : null;
    S.upsell = ls('upsell') || {}; S.favs = ls('favs') || []; S.cart = ls('cart') || {}; S.addons = ls('addons') || {}; S.singles = ls('singles') || {};
    var dr = ls('draft'); if (dr) { S.form = Object.assign({ kind: 'pickup' }, dr); S.form.gift = S.form.gift || {}; }
    applyConfig(ls('cfg'));
    var cached = ls('shop'); if (cached) S.shop = cached;
    if (/^#g=/.test(location.hash)) { S.hl = location.hash.slice(3); S.tab = 'more'; S.sub = 'gallery'; }
    if (location.hash === '#care') { S.tab = 'more'; S.sub = 'care'; }
    var dm = /^#nabor-(.+)$/.exec(location.hash); if (dm) S.deep = decodeURIComponent(dm[1]);
    var im = /[?&]item=([^&#]+)/.exec(location.search); if (im) { try { S.deep = decodeURIComponent(im[1]); } catch (e) { S.deep = im[1]; } }
    if (S.shop || S.hl) render(); else $('#app').innerHTML = '<div class="boot">🎈 Загружаем витрину…</div>';
    if (S.sub === 'gallery') { var cg = ls('gallery'); if (cg) S.gal = cg; }
    tryDeep();
    if (/[?&]admin=1/.test(location.search) || location.hash === '#admin') { try { history.replaceState(null, '', location.pathname); } catch (e) {} if (!window.__SHAR_AUTO) setTimeout(openAdmin, 50); }
    fetch('config.json', { cache: 'no-store' }).then(function (r) { return r.json(); }).catch(function () { return null; }).then(function (c) {
      if (c) { applyConfig(c); ls('cfg', c); }
      var day = localDay(); if (ls('visit') !== day && CFG.gateway) { ls('visit', day); track('visit'); }
      var fm = /[?&]from=([A-Za-z0-9_]+)/.exec(location.search); if (fm && CFG.gateway) { var fs = fm[1].toLowerCase(); if (!/^(instagram|2gis|whatsapp|google|yandex|telegram|tiktok)$/.test(fs)) fs = 'other'; if (ls('srcday') !== day + fs) { ls('srcday', day + fs); track('src', fs); } }
      return loadShop();
    }).then(function () {
      S.favs = S.favs.filter(prod); if (S.shop) { for (var k in S.cart) if (!prod(k)) delete S.cart[k]; }
      var ae = document.activeElement; if (!(ae && /INPUT|TEXTAREA/.test(ae.tagName))) render();
      if (S.sub === 'gallery') loadGallery();
      tryDeep(true);
      watchSW();
      var seenV = ls('seenVer'); if (seenV !== VER) { ls('seenVer', VER); resetCaches(); }
      seoBase(); ilonaHintStart();
    });
  }
  localAutoLogin();
  boot();
})();
