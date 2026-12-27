/* Миллион шаров • Уральск — «Режим администратора» v2.3.3 (модуль admin.js).
   Визуальный редактор витрины по этажам, наборы, фото в чат бота, черновик и публикация, «Книга учёта»,
   левая шторка «☰ Меню админа», безопасная очистка черновиков, «Управление каталогом».
   Сессия 12 часов хранится в localStorage (переживает перезапуск iPhone-приложения). Пароль администратора здесь НЕ хранится: он проверяется только на сервере (шлюз). Вход открывается долгим удержанием на плашке версии. */
(function () {
  'use strict';
  var H = window.SHAR; if (!H) return;
  var esc = H.esc, S = H.S, root = null, A = null, LOCAL = {}, TT = null;
  function $(s, r) { return (r || root).querySelector(s); }
  var SESS_MS = 12 * 3600 * 1000;
  function sload() { var v = H.ls('adm_sess'); if (v && v.t && v.exp > Date.now()) return v; if (v) H.ls('adm_sess', null); return null; }
  function ttlGet() { var v = H.ls('adm_ttl'); return (v === 12 || v === 168 || v === 720) ? v : 720; }   // v2.3.0: по умолчанию 30 суток, «без запоминания» больше нет   // часы; по умолчанию месяц
  function ssave(t, exp) { var h = ttlGet(); H.ls('is_admin_device', 1); H.ls('adm_sess', { t: t, exp: Date.now() + h * 3600 * 1000 }); }   // с этого устройства статистика больше не считается
  function rnd() {
    var cs = 'abcdefghijklmnopqrstuvwxyz0123456789', a = '', i, u;
    try { u = new Uint8Array(12); window.crypto.getRandomValues(u); for (i = 0; i < 12; i++) a += cs.charAt(u[i] % 36); } catch (e) { a = ''; for (i = 0; i < 12; i++) a += cs.charAt(Math.floor(Math.random() * 36)); }
    return a;
  }
  function pwField(id, ph) { return '<div class="pwrow"><input id="' + id + '" type="password" autocomplete="off" autocapitalize="off" placeholder="' + esc(ph || 'Пароль') + '"><button type="button" class="eye" data-a="eye" data-for="' + id + '" aria-label="Показать пароль">👁️</button></div>'; }
  function lock(b, txt) { if (b) { b.disabled = true; b.setAttribute('data-lk', b.textContent); b.textContent = txt || '⏳ Сохраняем...'; } }
  function unlock(b) { if (b && b.isConnected) { b.disabled = false; if (b.getAttribute('data-lk')) b.textContent = b.getAttribute('data-lk'); } }
  function call(action, data) {
    return H.api(action, Object.assign({ t: A && A.t }, data || {})).catch(function (e) {
      if (e && e.code === 'adm_auth') { drop(); toast('Сессия закончилась — войдите снова.'); setTimeout(open, 400); }
      throw e;
    });
  }
  function msg(e) {
    if (e && e.code === 'adm_bad') return 'Пароль не подошёл. Осталось попыток: ' + (e.left !== undefined ? e.left : '—') + '.';
    if (e && e.code === 'adm_locked') return 'Вход заблокирован на ' + (e.wait || 15) + ' мин. после неверных паролей. Подождите или попросите автора сбросить блокировку.';
    if (e && e.code === 'not_empty') return 'В плитке есть вложенные плитки (' + (e.kids || 0) + ') или наборы (' + (e.sets || 0) + ') — сначала перенесите или удалите их.';
    if (e && e.code === 'gemini_fail') return 'ИИ не ответил: ' + (e.detail || 'причина не указана') + '.';
    if (e && e.code === 'no_gemini_key') return 'ИИ не подключён: в «Свойствах скрипта» шлюза нет ключа GEMINI_API_KEY.';
    if (e && e.code === 'ai_timeout') return 'Нет ответа от ИИ за 20 секунд. Проверьте ключ GEMINI_API_KEY и развёртывание шлюза, затем повторите.';
    if (e && e.code === 'photo_tg') return 'Телеграм не принял фото' + (e.detail ? ': ' + e.detail : '') + '.';
    return H.errText(e);
  }
  function toast(t, ms) {
    if (!root) return; var el = $('.adm-toast'); el.textContent = t; el.className = 'adm-toast on'; clearTimeout(TT); TT = setTimeout(function () { el.className = 'adm-toast'; }, ms || 3200);
  }
  function drop() { S.admT = ''; DRW = false; H.ls('adm_sess', null); A = null; if (root) { root.remove(); root = null; document.body.style.overflow = ''; } }

  /* ---------- оболочка ---------- */
  /* ---------- v2.2.15: кружки справки «?» у каждого заголовка раздела и подраздела ---------- */
  var HQ = {
    floors: 'Здесь витрина «Миллиона шаров» по этажам: суперплитки (например, «Дни рождения» или «Фотозоны»), внутри — подкатегории и наборы шаров и композиций. Нажмите плитку, чтобы поменять фото и название или войти внутрь.',
    catalog: 'Список уже опубликованных наборов и композиций. Отсюда можно найти набор по номеру, поправить карточку или убрать набор навсегда.',
    ready: 'Два блока витрины: «⚡ Успей забрать» (шары уже надуты и ждут покупателя со скидкой) и «🎈 В наличии в студии». Здесь вы включаете блоки и правите их карточки.',
    stash: 'Склад фото и видео: сюда попадают снимки и видео (до 19,9 МБ) из закрытого канала. Выберите фото и соберите из них карточку набора или композиции.',
    stock: 'Книга учёта — остатки шаров, цифр, фольги, грузиков и упаковки. Нули и маячки 🔔 подсказывают, что пора докупить, а наборы без нужных шаров прячутся с витрины сами.',
    crm: 'Заявки и заказы покупателей, клиенты с праздниками (дни рождения, юбилеи — чтобы вовремя напомнить и предложить допродажу), календарь доставок, прибыль и расходы.',
    astats: 'Короткая статистика магазина: сколько зашло покупателей, какие наборы смотрят и заказывают чаще всего (ТОП-5).',
    filters: 'Фильтр витрины — кнопки «кому», «повод», «цвет» и другие метки. Покупатели с их помощью быстро находят нужные шары и композиции.',
    options: 'Дополнительные опции к наборам: гелий Hi-Float, грузики, открытка, доставка к точному времени. Это ваши допродажи — покупатель отмечает их при заказе.',
    texts: 'Тексты витрины и памятки: приветствие, условия доставки, уход за шарами. Что напишете здесь, то увидят покупатели.',
    seo: 'SEO — чтобы витрину находили в поиске: описание и подпись к фото для каждого набора, карта сайта и ключевые слова под тему праздника.',
    aiset: 'ИИлона — виртуальный декоратор. Здесь вы включаете её на витрине, задаёте разрешения и запреты, правила и проверяете, как она отвечает покупателям.',
    agame: 'Мини-игра «Счастливые карточки» для покупателей: вы выбираете призы и шансы выигрыша — скидки и подарки к заказу.',
    anews: 'Что появилось в Админке в каждой версии. Новости для покупателей живут отдельно — на витрине в «☰ Ещё → ✨ Что нового».',
    demo: 'Демо-тренажёр: безопасная копия Админки. Нажимайте кнопки, читайте, что они делают, — в магазине при этом ничего не меняется.',
    gloss: 'Глоссарий: все кнопки Админки простым языком — что это, что откроется и чем закончится. Можно скачать как инструкцию.'
  };
  var HQ2 = {
    floors: 'Раздел внутри выбранной плитки: здесь наборы шаров и композиций этого этажа.',
    stock: 'Подраздел Книги учёта: остатки и цены материалов для шаров.',
    crm: 'Подраздел заказов и клиентов: отметьте статус заявки, дату праздника или расходы.',
    aiset: 'Подраздел настроек ИИлоны: меняйте только то, что понимаете, — проверить можно кнопкой «🧪 Проверить».',
    seo: 'Подраздел SEO: готовые тексты для поиска и карты сайта.'
  };
  function hqText(h) {
    var nx = h.nextElementSibling, v = (A && A.view) || '';
    if (nx && nx.tagName === 'P' && nx.classList.contains('muted') && nx.textContent.length >= 70 && !/Загружаю/.test(nx.textContent)) { nx.classList.add('hq-src'); return nx.textContent; }
    return h.tagName === 'H2' ? (HQ[v] || 'Этот раздел Админки «Миллиона шаров». Нажмите «🎓 Демо-тренажёр» в меню, чтобы безопасно потренироваться.') : (HQ2[v] || 'Подраздел: кнопки внутри меняют только то, что описано в заголовке.');
  }
  var HQ_BUSY = false;
  function addHints() {
    var m = root && $('.adm-main'); if (!m || HQ_BUSY) return; HQ_BUSY = true;
    try {
      Array.prototype.forEach.call(m.querySelectorAll('h2,h3'), function (h) {
        if (h.querySelector('.hq') || h.closest('.dm-wrap') || /Загружаю|Вхожу/.test(h.textContent)) return;
        var txt = hqText(h);
        h.insertAdjacentHTML('beforeend', ' <button class="hq" data-a="hq" type="button" aria-expanded="false" aria-label="Подсказка">?</button>');
        h.insertAdjacentHTML('afterend', '<div class="hq-b" hidden>' + esc(txt) + '</div>');
      });
    } catch (e) {}
    HQ_BUSY = false;
  }
  function shell() {
    if (root) return;
    root = document.createElement('div'); root.id = 'adm';
    root.innerHTML = '<div class="adm-in"><div class="adm-top"></div><div class="adm-back"></div><div class="adm-ban"></div><div class="adm-main"></div></div><div class="adm-dim" data-a="drclose"></div><aside class="adm-drawer" aria-label="Меню админа"></aside><div class="adm-modal"></div><div class="adm-toast"></div>';
    document.body.appendChild(root); document.body.style.overflow = 'hidden';
    swipeInit(); root.addEventListener('click', onClick); root.addEventListener('input', onInput); root.addEventListener('change', onChange);
    var mm = $('.adm-main'); if (mm && window.MutationObserver) new MutationObserver(function () { addHints(); termify(); }).observe(mm, { childList: true, subtree: true });   // подсказки появляются и на асинхронных экранах
  }
  function modal(html) { var m = $('.adm-modal'); m.innerHTML = '<div class="adm-sheet"><button class="chip adm-mback" data-a="mclose" type="button">← Назад</button>' + html + '</div>'; m.className = 'adm-modal on'; m.scrollTop = 0; H.hydrate(); }
  function closeModal() { var m = $('.adm-modal'); m.className = 'adm-modal'; m.innerHTML = ''; }

  /* ---------- вход ---------- */
  function open() {
    shell();
    var sv = sload(), tk = (sv && sv.t) || S.admT;
    if (tk) { A = { t: tk, path: [], view: 'floors', q: '', flt: 'all', hide: false, stock: null }; S.admT = tk; return refresh().catch(blink); }
    loginUI();
  }
  function loginUI() {
    shell(); $('.adm-top').innerHTML = ''; $('.adm-back').innerHTML = ''; $('.adm-drawer').innerHTML = ''; setDrawer(false); $('.adm-ban').innerHTML = ''; $('.adm-main').innerHTML = '';
    modal('<h2>🔐 Вход для администратора</h2>' + pwField('adm-pw') + '<div id="adm-err" class="adm-err"></div><button class="btn pri" data-a="login">Войти</button><button class="btn" data-a="exit">Закрыть</button>');
    var i = $('#adm-pw'); if (i) { i.focus(); i.addEventListener('keydown', function (e) { if (e.key === 'Enter') doLogin(); }); }
  }
  function doLogin() {
    var pw = $('#adm-pw').value, er = $('#adm-err'), b = $('[data-a=login]');
    if (!pw) { er.textContent = 'Введите пароль.'; return; }
    b.disabled = true; er.textContent = '';
    H.api('adm_login', { pw: pw, ttl: ttlGet() }).then(function (r) {
      S.admT = r.token; ssave(r.token, r.expiresAt); A = { t: r.token, path: [], view: 'floors', q: '', flt: 'all', hide: false, stock: null };
      closeModal(); return refresh().catch(blink);
    }).catch(function (e) { b.disabled = false; er.textContent = msg(e); var i = $('#adm-pw'); if (i) { i.value = ''; } });
  }
  /* v2.3.0: сбой связи или шлюза НИКОГДА не выбрасывает на экран пароля. Только «Связь моргнула — нажмите Повторить». На пароль ведёт лишь настоящий отказ сессии (adm_auth). */
  function blink(e) {
    if (e && e.code === 'adm_auth') return;
    if (!A) return; shell(); setDrawer(false); closeModal();
    if (A.shop) { toast('Связь моргнула — нажмите Повторить', 5000); var bn = $('.adm-ban'); if (bn) bn.innerHTML = '<div class="adm-blink">📡 Связь моргнула. Вы в Админке, ничего не потеряно. <button class="chip" data-a="retry" type="button">🔄 Повторить</button></div>'; return; }
    $('.adm-top').innerHTML = ''; $('.adm-back').innerHTML = ''; $('.adm-drawer').innerHTML = ''; $('.adm-ban').innerHTML = '';
    $('.adm-main').innerHTML = '<div class="adm-blink"><h3>📡 Связь моргнула</h3><p class="muted">Вы по-прежнему в Админке, вход не сброшен. Нажмите «Повторить».</p><button class="btn pri" data-a="retry" type="button">🔄 Повторить</button></div>';
  }
  function retry() { if (!A) return; var bn = $('.adm-ban'); if (bn) bn.innerHTML = ''; return refresh().catch(blink); }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && A && !A.shop) retry(); });
  window.addEventListener('online', function () { if (A && !A.shop) retry(); });
  function refresh() {
    return baseLoad().then(function () { draw(); badgesLoad(); });
  }
  function baseLoad() {
    return call('adm_state').then(function (r) {
      A.shop = r.shop; A.dirty = r.dirty; A.qn = r.qn; A.deficit = r.deficit || []; A.nextSet = r.next_set; A.nextPhoto = r.next_photo; A.stockN = r.stock_n; A.pubAt = r.pub_at;
      if (!A.shown) { A.shown = true; A.hide = false; }
    });
  }

  /* ---------- данные ---------- */
  function cats() { return A.shop.categories; }
  function cat(id) { return cats().filter(function (c) { return c.id === id; })[0]; }
  function kids(id) { return cats().filter(function (c) { return (c.parent || '') === (id || ''); }); }
  function setsIn(id) { return A.shop.products.filter(function (p) { return p.category === id; }); }
  function cur() { return A.path.length ? A.path[A.path.length - 1] : ''; }
  function deepCount(id) { var n = setsIn(id).length; kids(id).forEach(function (c) { n += deepCount(c.id); }); return n; }
  function photoBox(fid, emoji, cls) { return '<span class="' + (cls || 'tp') + '"' + (fid ? ' data-fid="' + esc(fid) + '"' : '') + '>' + (fid ? '' : '<b>' + esc(emoji || '🎈') + '</b>') + '</span>'; }

  /* ---------- отрисовка ---------- */
  function draw() {
    if (!root || !A || !A.shop) return;
    aiFloatInit();
    var dirty = A.dirty > 0;
    var n = A.qn != null ? A.qn : (dirty ? 1 : 0);
    $('.adm-top').innerHTML = '<div class="adm-bar1"><button class="chip adm-menu" data-a="drawer" aria-label="Открыть меню админа">≡ Меню админа</button><b class="adm-title">🛠️ Админка</b><button class="chip adm-x" data-a="exit">✕ Закрыть</button></div>';
    $('.adm-back').innerHTML = '<div class="adm-bar2"><button class="chip adm-home" data-a="home" type="button">🏠 Главная</button><button class="adm-q' + (n > 0 ? ' on' : '') + '" data-a="dirtyq" type="button" title="Очередь неопубликованных правок">⏳ ' + n + '</button><span class="adm-r2"><button class="adm-rf" data-a="lvref" type="button" aria-label="Обновить">🔄</button><span id="lv-s" class="lv">…</span></span></div>';
    liveSet(A.lvOk !== false, A.lvTxt || '');
    drawDrawer();
    drawBanner();
    if (A.view === 'demo') drawDemo(); else if (A.view === 'gloss') drawGloss(); else if (A.view === 'stock') drawStock(); else if (A.view === 'astats') drawAStats(); else if (A.view === 'agame') drawAGame(); else if (A.view === 'anews') drawANews(); else if (A.view === 'catalog') drawCatalog(); else if (A.view === 'filters') drawFilters(); else if (A.view === 'options') drawOptions(); else if (A.view === 'texts') drawTexts(); else if (A.view === 'stash') drawStash(); else if (A.view === 'crm') drawCrm(); else if (A.view === 'ready') drawReady(); else if (A.view === 'aiset') drawAiSet(); else if (A.view === 'seo') drawSeo(); else drawFloors();
    H.hydrate();
  }

  /* ---------- левая шторка «☰ Меню админа» ---------- */
  var DRW = false;
  function setDrawer(on) { DRW = !!on; if (!root) return; root.classList.toggle('adm-dr-on', DRW); var d = $('.adm-drawer'); if (d) d.setAttribute('aria-hidden', DRW ? 'false' : 'true'); }
  function leftLabel() { var v = H.ls('adm_sess'), ms = v && v.exp ? v.exp - Date.now() : 0; if (ms <= 0) return '⏳ : 0'; var d = Math.ceil(ms / 86400000); if (ms >= 86400000) return '⏳ : ' + d + ' дн.'; var h = Math.ceil(ms / 3600000); return '⏳ : ' + (h >= 1 ? h + ' ч' : Math.max(1, Math.ceil(ms / 60000)) + ' мин'); }
  function ttlLabel(h) { return h === 0 ? 'выкл.' : h === 12 ? '12 ч' : h === 168 ? '7 дн.' : '30 дн.'; }
  function ttlBox() {
    var cur = A.ttlSel === undefined ? ttlGet() : A.ttlSel, open = !!A.ttlOpen;
    return '<button class="btn adm-dr-it adm-ttlbar' + (open ? ' on' : '') + '" data-a="ttlbox" type="button" aria-expanded="' + open + '">👑 Мой авто-вход (Администратор)<span class="adm-bdg ttlb">' + ttlLabel(ttlGet()) + '</span></button>' +
      (open ? '<div class="adm-ttl">' + [[12, '12 часов'], [168, 'Неделя (7 дней)'], [720, 'Месяц (30 дней)']].map(function (o) { return '<button class="chip' + (cur === o[0] ? ' on' : '') + '" data-a="ttlset" data-h="' + o[0] + '" type="button">' + o[1] + '</button>'; }).join('') + '<button class="btn" data-a="ttlsave" type="button">💾 Сохранить мой срок</button><small class="muted">«✕ Закрыть» только сворачивает админку, сессия остаётся. Полный выход — «🚪 Выйти».</small></div>' : '');
  }
  function drawDrawer() {
    var dirty = A.dirty > 0, v = A.view;
    function it(k, ico) { return '<button class="btn adm-dr-it' + (v === k ? ' on' : '') + '" data-a="' + k + '">' + ico + bdgFor(k) + '</button>'; }
    $('.adm-drawer').innerHTML = '<div class="adm-dr-h"><b>☰ Меню админа</b><span class="adm-bdg ttlb adm-left" title="Сколько осталось до конца сессии">' + leftLabel() + '</span><button class="chip" data-a="drclose" aria-label="Закрыть меню">✕</button></div>' +
      (dirty ? '<button class="adm-dr-st dirty" data-a="dirtyq" type="button">⏳ Есть неопубликованные правки (' + A.dirty + ')</button>' : '<div class="adm-dr-st">✅ Всё опубликовано</div>') +
      '<button class="btn pri' + (dirty ? '' : ' soft') + '" data-a="publish">🚀 Опубликовать изменения</button>' +
      '<div class="adm-dr-sec">Рабочие разделы</div>' +
      it('catalog', '🛍️ Управление каталогом') + it('ready', '⚡ Готовые наборы на витрине') + it('stash', '🖼️ Склад фото и видео') + it('stock', '📒 Книга учёта') + it('crm', '📋 Заказы • CRM и Финансы') + it('astats', '📊 Статистика') +
      '<button class="btn adm-dr-it adm-ttlbar' + (A.setOpen ? ' on' : '') + '" data-a="setbox" type="button" aria-expanded="' + !!A.setOpen + '">⚙️ Настройки сайта и доп. модули<span class="adm-bdg ttlb">' + (A.setOpen ? '▲' : '▼') + '</span></button>' +
      (A.setOpen ? '<div class="adm-setin"><button class="btn adm-dr-it gt-tog" data-a="gtog" type="button">' + gtLabel() + '</button><button class="btn adm-dr-it otk-tog" data-a="otktog" type="button">' + otkLabel() + '</button>' + it('filters', '🎛️ Фильтры витрины') + it('options', '➕ Дополнительные опции') + it('texts', '📝 Тексты витрины и памятки') + it('seo', '🚀 SEO и Продвижение') + it('aiset', '🤖 Настройка ИИ (ИИлона)') + ttlBox() + it('agame', '🎁 Настройка игры') + it('anews', '🛠️ Обновления админки') + '</div>' : '') +
      '<div class="adm-dr-sec">🎓 Обучение</div>' + it('demo', '🎓 Демо-тренажёр (Обучение)') + it('gloss', '📖 Глоссарий и сценарии') +
      '<div class="adm-dr-bot"><button class="btn" data-a="draftmenu">🧹 Очистить черновики</button><button class="btn" data-a="logout">🚪 Выйти</button></div>';
    root.classList.toggle('adm-dr-on', DRW);
  }
  function swipeInit() {   // свайп от левого края вправо — открыть; влево — закрыть
    var x0 = 0, y0 = 0, on = false, mode = '';
    root.addEventListener('touchstart', function (e) {
      var t = e.touches[0]; on = false; if (e.touches.length !== 1 || !A || !A.shop) return;
      var m = $('.adm-modal'); if (m && m.classList.contains('on')) return;
      if (!DRW && t.clientX <= 28) { on = true; mode = 'open'; } else if (DRW) { on = true; mode = 'close'; } else return;
      x0 = t.clientX; y0 = t.clientY;
    }, { passive: true });
    root.addEventListener('touchmove', function (e) {
      if (!on) return; var t = e.touches[0], dx = t.clientX - x0, dy = t.clientY - y0;
      if (Math.abs(dy) > 60 && Math.abs(dy) > Math.abs(dx)) { on = false; return; }
      if (mode === 'open' && dx > 55 && dx > Math.abs(dy)) { on = false; setDrawer(true); }
      else if (mode === 'close' && dx < -55 && -dx > Math.abs(dy)) { on = false; setDrawer(false); }
    }, { passive: true });
    root.addEventListener('touchend', function () { on = false; }, { passive: true });
    root.addEventListener('touchcancel', function () { on = false; }, { passive: true });
  }
  function drawBanner() {
    var el = $('.adm-ban'), d = A.deficit || [];
    if (!d.length || A.hide) { el.className = 'adm-ban'; el.innerHTML = ''; return; }
    var sets = {}; d.forEach(function (x) { x.sets.forEach(function (s) { sets[s.id] = s.title; }); });
    el.innerHTML = '<b>⚠️ Не хватает позиций на складе (0 шт):</b><div>' + d.slice(0, 12).map(function (x) { return '• ' + esc(x.title); }).join('<br>') + (d.length > 12 ? '<br>… и ещё ' + (d.length - 12) : '') + '</div>' +
      '<b>🙈 Из-за этого скрыты наборы:</b><div>' + Object.keys(sets).slice(0, 15).map(function (k) { return esc(sets[k]); }).join(', ') + '</div>' +
      '<div class="adm-row"><button class="btn pri" data-a="tostock">📒 Перейти в Книгу учёта</button><button class="btn" data-a="hideban">✖️ Скрыть это сообщение</button></div>';
    el.className = 'adm-ban on';
  }
  function drawFloors() {
    var id = cur(), c = id && cat(id), h = '';
    h += '<div class="adm-crumbs"><button class="chip" data-a="goto" data-i="-1">🏠 1-й этаж</button>' + A.path.map(function (p, i) { var x = cat(p); return '<button class="chip" data-a="goto" data-i="' + i + '">' + (i + 2) + '-й: ' + esc(x ? x.title : '?') + '</button>'; }).join('') + '</div>';
    h += '<h2>' + (c ? esc(c.emoji + ' ' + c.title) : '🎈 Суперплитки (1-й этаж)') + '</h2><p class="muted">Нажмите на плитку: измените фото и название, затем войдёте на этаж ниже.</p>';
    var ks = kids(id);
    h += '<div class="tiles adm-tiles">' + ks.map(function (k) {
      return '<button class="tile adm-tile' + (k.hidden ? ' off' : '') + '" data-a="tile" data-id="' + esc(k.id) + '">' + photoBox(k.cover, k.emoji) + '<span class="tn"><i>' + esc(k.title) + '</i><em>' + deepCount(k.id) + '</em></span>' + (k.hidden ? '<span class="adm-mark">Скрыта</span>' : '') + '</button>';
    }).join('') + '</div>';
    if (ks.length > 1) h += '<p class="adm-note">↕️ Чтобы поменять порядок, удерживайте плитку полсекунды и перетащите на нужное место.</p>';
    h += '<button class="btn pri" data-a="newtile">' + (id ? '➕ Создать подкатегорию' : '➕ Создать суперплитку') + '</button>';
    if (id) {
      var ps = setsIn(id);
      h += '<h2>Наборы здесь (' + ps.length + ')</h2><div class="adm-grid">' + ps.map(setCard).join('') + '</div><button class="btn pri" data-a="newset">➕ Создать набор</button>';
    }
    $('.adm-main').innerHTML = h; dragInit();
  }
  function setCard(p) {
    var ph = p.photos[0], off = p.hidden || (p.auto && p.auto.length), mark = p.hidden ? 'Скрыт' : (p.auto && p.auto.length ? 'Скрыт: нет на складе' : '');
    return '<div class="adm-card' + (off ? ' off' : '') + '" data-id="' + esc(p.id) + '"><button class="adm-ph" data-a="set" data-id="' + esc(p.id) + '">' + photoBox(ph && ph.t, '🎈', 'adm-pic') + (mark ? '<span class="adm-mark">' + esc(mark) + '</span>' : '') + '</button>' +
      '<div class="adm-ci"><b>' + esc(p.title) + '</b><span>' + (p.price > 0 ? H.money(p.price) + ' ₸' : 'цена по запросу') + (p.discount ? ' <i>−' + p.discount + '%</i>' : '') + '</span>' +
      (p.auto && p.auto.length ? '<small class="red">Нет на складе: ' + esc(p.auto.join(', ')) + '</small>' : '') +
      '<div class="adm-row"><button class="chip" data-a="set" data-id="' + esc(p.id) + '">✏️ Править</button><button class="chip" data-a="settoggle" data-id="' + esc(p.id) + '">' + (p.hidden ? '👁️ Показать на сайте' : '🙈 Скрыть с сайта') + '</button><button class="chip" data-a="sdupc" data-id="' + esc(p.id) + '">📋 Дублировать</button><button class="chip" data-a="aihelp" data-id="' + esc(p.id) + '">✨ Помощь ИИ</button></div></div></div>';
  }

  /* ---------- фото: сжатие и отправка в чат бота ---------- */
  function compress(file, forceJpeg) {
    return new Promise(function (res, rej) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var k = Math.min(1, 1280 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        var mt = forceJpeg ? 'image/jpeg' : 'image/webp', q = 0.82, d = c.toDataURL(mt, q);   // v2.2.12: лёгкий WebP, если браузер умеет, иначе JPEG
        if (d.indexOf('data:' + mt) !== 0) { mt = 'image/jpeg'; d = c.toDataURL(mt, q); }
        while (d.length > 1400000 && q > 0.4) { q -= 0.1; d = c.toDataURL(mt, q); }
        res(d);
      };
      img.onerror = function () { URL.revokeObjectURL(url); rej({ code: 'bad_photo' }); };
      img.src = url;
    });
  }
  function uploadFile(file, label) {
    var idHint = A.nextPhoto; A.nextPhoto++;
    toast('⏳ Фото №' + idHint + ': сжимаю и загружаю…', 8000);
    function up(d) { return call('adm_photoUp', { data: d, label: label || '' }).then(function (r) { LOCAL[r.t] = d; LOCAL[r.f] = d; if (+r.pid >= A.nextPhoto) A.nextPhoto = +r.pid + 1; toast('✅ Фото №' + r.pid + ' загружено (' + Math.round(d.length * 0.75 / 1024) + ' КБ)', 1800); return { t: r.t, f: r.f, pid: r.pid }; }); }
    return compress(file).then(function (d) { return up(d).catch(function (er) { if (d.indexOf('data:image/webp') === 0) return compress(file, true).then(up); throw er; }); });
  }
  function thumb(x, cls) { var d = LOCAL[x.t]; return d ? '<img class="' + (cls || '') + '" src="' + d + '" alt="">' : '<span class="adm-th"' + ' data-fid="' + esc(x.t) + '"></span>'; }

  /* ---------- редактор плитки ---------- */
  function tileEditor(id, isNew) {
    var k = id ? cat(id) : null, parent = isNew ? cur() : (k && k.parent) || '';
    A.ed = { kind: 'tile', nid: rnd(), id: id || '', parent: parent, cover: k ? (k.coverRaw || '') : '', hidden: k ? !!k.hidden : false, isNew: !!isNew };
    var e = A.ed, sib = kids(parent), idx = sib.map(function (x) { return x.id; }).indexOf(e.id);
    modal('<h2>' + (isNew ? (parent ? '➕ Новая подкатегория' : '➕ Новая суперплитка') : '✏️ Плитка') + '</h2>' +
      '<div class="adm-tp" id="adm-tpv">' + tilePrev() + '</div><label class="btn" for="adm-file">📷 ' + (e.cover ? 'Заменить фото' : 'Добавить фото') + '</label><input id="adm-file" type="file" accept="image/*" hidden>' +
      (e.cover ? '<button class="btn" data-a="tphx">🗑 Убрать фото</button>' : '') +
      '<label>Название</label><input id="ed-title" maxlength="50" value="' + esc(k ? k.title : '') + '" placeholder="Например: Для девочек">' +
      '<label>Эмодзи (если нет фото)</label><input id="ed-emoji" maxlength="4" value="' + esc(k ? k.emoji : '🎈') + '">' +
      (isNew ? '' : '<div class="adm-row"><button class="chip" data-a="tvis">' + (e.hidden ? '👁️ Показать на сайте' : '🙈 Скрыть с сайта') + '</button>' + '<button class="chip" data-a="tmove" data-d="-1"' + (idx > 0 ? '' : ' disabled') + '>⬅️ Раньше</button><button class="chip" data-a="tmove" data-d="1"' + (idx >= 0 && idx < sib.length - 1 ? '' : ' disabled') + '>➡️ Позже</button></div>') +
      '<div id="ed-err" class="adm-err"></div><button class="btn pri" data-a="tsave">💾 ' + (isNew ? 'Создать и войти' : 'Сохранить и войти на этаж') + '</button>' +
      (isNew ? '' : '<button class="btn" data-a="tenter">Войти без изменений</button><button class="btn danger" data-a="tdel">🗑 Удалить плитку</button>') + '<button class="btn" data-a="mclose">Отмена</button>');
  }
  function tilePrev() { var c = A.ed.cover, f = c.split('|')[0], t = ($('#ed-emoji') || {}).value || '🎈'; return f ? (LOCAL[f] ? '<img src="' + LOCAL[f] + '" alt="">' : '<span data-fid="' + esc(f) + '"></span>') : '<b>' + esc(t) + '</b>'; }
  function tileSave(enter) {
    var e = A.ed, er = $('#ed-err'), title = $('#ed-title').value.trim();
    if (title.length < 2) { er.textContent = 'Введите название (минимум 2 знака).'; return; }
    er.textContent = ''; var sb = $('[data-a=tsave]'); if (e.busy) return; e.busy = 1; lock(sb);
    call('adm_catSave', { nid: e.nid, id: e.id || undefined, parent: e.parent, title: title, emoji: $('#ed-emoji').value.trim(), cover: e.cover, hidden: e.hidden }).then(function (r) {
      closeModal(); return refresh().then(function () { A.path = pathTo(r.id); draw(); toast('Сохранено в черновик'); window.scrollTo(0, 0); });
    }).catch(function (x) { e.busy = 0; unlock(sb); er.textContent = msg(x); });
  }
  function pathTo(id) { var p = [], c = cat(id), g = 0; while (c && g++ < 12) { p.unshift(c.id); c = c.parent ? cat(c.parent) : null; } return p; }

  /* ---------- редактор набора ---------- */
  function ensureStock() { return A.stock ? Promise.resolve() : call('adm_stock').then(function (r) { A.stock = r.items; A.stAsm = r.asmDef || 0; A.stCols = r.cols || []; A.stockUse = r.use || {}; A.bookDone = r.done; A.bookTotal = r.total; }); }
  function setEditor(id, isNew, pre, preVid) {
    var p = id ? A.shop.products.filter(function (x) { return x.id === id; })[0] : null;
    A.ed = { kind: 'set', nid: rnd(), id: id || '', category: p ? p.category : cur(), photos: p ? p.photos.map(function (x) { return { t: x.t, f: x.f, pid: x.pid || '' }; }) : [], colors: p ? p.colors.slice() : [], parts: p ? p.parts.slice() : [], hidden: p ? !!p.hidden : false, hit: p ? !!p.hit : false, p: p, up: 0, filt: p && p.filt ? JSON.parse(JSON.stringify(p.filt)) : {}, opts: p ? String(p.opts || '') : '', video: p ? String(p.video || '') : '', vlink: p ? String(p.vlink || '') : '', vup: '' };
    if (pre && pre.length) A.ed.photos = pre;
    if (preVid) A.ed.video = preVid;
    ensureStock().then(function () { setForm(); }, function (e) { toast(msg(e)); });
  }
  function qtyOf(id) { var r = (A.stock || []).filter(function (x) { return x[0] === id; })[0]; return r ? r : null; }
  /* v2.2.12: автосейв черновика карточки (описание, состав, цена, скидка) — переживает сбой и перезагрузку */
  function cardDraftKey() { return A && A.ed && A.ed.kind === 'set' ? 'card_' + (A.ed.id || 'new') : ''; }
  function cardDraftSave(t) {
    var k = cardDraftKey(); if (!k || !t || !/^ed-(desc|comp|base|disc)$/.test(t.id || '')) return;
    var v = {}; ['ed-desc', 'ed-comp', 'ed-base', 'ed-disc'].forEach(function (id) { var el = $('#' + id); if (el) v[id] = el.value; }); v.t = Date.now();
    try { H.ls('cdraft', Object.assign(H.ls('cdraft') || {}, (function () { var o = {}; o[k] = v; return o; })())); } catch (x) {}
  }
  function cardDraftClear() { var k = cardDraftKey(); if (!k) return; try { var m = H.ls('cdraft') || {}; delete m[k]; H.ls('cdraft', m); } catch (x) {} }
  function cardDraftRestore() {
    var k = cardDraftKey(); if (!k) return; var m = H.ls('cdraft') || {}, v = m[k]; if (!v || Date.now() - v.t > 7 * 864e5) return;
    var n = 0; ['ed-desc', 'ed-comp', 'ed-base', 'ed-disc'].forEach(function (id) { var el = $('#' + id); if (el && v[id] !== undefined && el.value !== v[id]) { el.value = v[id]; n++; } });
    if (n) toast('♻️ Восстановлен несохранённый черновик карточки', 4000);
  }
  function setForm() { setForm0(); cardDraftRestore(); }
  function setForm0() {
    var e = A.ed, p = e.p;
    modal('<h2>' + (p ? '✏️ ' + esc(p.title) : '➕ Новый набор') + '</h2>' + (p ? '' : '<p class="muted">Название присвоится само: «Набор №' + A.nextSet + '». Номера идут только вперёд.</p>') +
      '<label>Фото (с телефона)</label><div id="ed-photos"></div><label class="btn" for="adm-file">📷 Добавить фото</label><input id="adm-file" type="file" accept="image/*" multiple hidden>' +
      '<label>🎬 Видеообзор набора</label><div id="ed-video"></div><button class="btn" data-a="vidup" type="button">🎬 Загрузить видео с телефона (до 19,9 МБ)</button><input id="adm-vfile" type="file" accept="video/*" hidden><button class="chip" data-a="vidstash" type="button">🎞️ Взять видео со склада</button>' +
      '<label>🎬 Ссылка на видео (Reels / TikTok / Shorts)</label><input id="ed-vlink" data-a="vlink" type="url" inputmode="url" maxlength="300" placeholder="https://www.instagram.com/reel/…" value="' + esc(e.vlink || '') + '">' +
      '<label>Описание</label><textarea id="ed-desc" placeholder="Коротко: повод, размер, что получит покупатель">' + esc(p ? p.description : '') + '</textarea>' +
      '<label>🔍 Поисковые запросы (SEO для Google и Яндекс)</label><textarea id="ed-seoq" placeholder="Заполняется ИИ: гелиевые шары Уральск с доставкой, фотозона на праздник…">' + esc(p ? (p.seoq || '') : '') + '</textarea><div class="muted">Скрыто с витрины: уходит только в мета-теги и микроразметку для поисковиков.</div>' +
      '<label>Состав (каждая позиция с новой строки)</label><textarea id="ed-comp" placeholder="Шары латексные — 30 шт.\nФольгированная цифра — 1 шт.\nГелий, доставка и монтаж">' + esc(p ? p.compound || '' : '') + '</textarea>' +
      '<div class="adm-two"><div><label>Цена, ₸</label><input id="ed-base" type="number" inputmode="numeric" min="0" value="' + (p ? p.base : '') + '"></div><div><label>Скидка, %</label><input id="ed-disc" type="number" inputmode="numeric" min="0" max="90" value="' + (p ? p.discount : 0) + '"></div></div><div id="ed-final" class="muted"></div>' +
      '<label>Цвет / фильтры</label><div id="ed-colors" class="chips wrap"></div><div class="adm-row"><input id="ed-newcol" placeholder="Новый цвет" maxlength="30"><button class="chip" data-a="addcol">＋</button></div>' +
      '<div id="ed-filt"></div><div id="ed-opts"></div>' +
      '<label>🔗 Штучные позиции из Книги учёта</label><div id="ed-parts" class="chips wrap"></div><input id="ed-pq" type="search" placeholder="Поиск позиции по первым буквам" autocomplete="off"><div id="ed-pres"></div>' +
      '<div class="adm-row"><button class="chip" data-a="svis" id="ed-vis"></button><button class="chip" data-a="shit" id="ed-hit"></button></div>' +
      '<div id="ed-err" class="adm-err"></div><button class="btn pri" data-a="ssave" id="ed-save">💾 Сохранить</button>' + (p ? '<button class="btn" data-a="sdup" type="button">📋 Дублировать товар</button><button class="btn ai-btn" data-a="aihelp" data-id="' + esc(p.id) + '" type="button">✨ Помощь ИИ</button><button class="btn" data-a="airedo" data-id="' + esc(p.id) + '" type="button">🔄 Переразобрать набор</button>' : '') + '<button class="btn" data-a="mclose">Закрыть</button>');
    setPhotosDraw(); setVideoDraw(); setColorsDraw(); setFiltDraw(); setOptsDraw(); setPartsDraw(); setVisDraw(); setFinalDraw(); taInit();
  }
  function setPhotosDraw() {
    var e = A.ed, el = $('#ed-photos'); if (!el) return;
    el.innerHTML = e.photos.length ? '<div class="adm-pg">' + e.photos.map(function (x, i) { return '<div class="adm-pt">' + thumb(x, 'adm-img') + '<small>' + (x.pid ? 'Фото №' + esc(x.pid) : 'Фото') + (i === 0 ? ' · главное' : '') + '</small><div class="adm-row">' + (i > 0 ? '<button class="chip" data-a="pmv" data-i="' + i + '">⬅️</button>' : '') + '<button class="chip" data-a="pdel" data-i="' + i + '">✕</button></div></div>'; }).join('') + '</div>' : '<p class="muted">Фото пока нет. Нажмите «Добавить фото»: номер присвоится сам.</p>';
    if (e.up) el.innerHTML += '<p class="muted">⏳ Загружается фото: ' + e.up + '…</p>';
    H.hydrate();
  }
  function setColorsDraw() {
    var e = A.ed, el = $('#ed-colors'); if (!el) return; var all = (A.shop.colors || []).slice(); e.colors.forEach(function (c) { if (all.indexOf(c) < 0) all.push(c); });
    el.innerHTML = all.map(function (c) { return '<button class="chip' + (e.colors.indexOf(c) >= 0 ? ' on' : '') + '" data-a="col" data-c="' + esc(c) + '">' + esc(c) + '</button>'; }).join('');
  }
  function setFiltDraw() {   // v2.1.3: метки по всем активным категориям фильтра (кроме цены — она считается сама)
    var e = A.ed, el = $('#ed-filt'); if (!el) return;
    el.innerHTML = (A.shop.filters || []).filter(function (f) { return f.kind !== 'price' && f.values.length; }).map(function (f) {
      var have = e.filt[f.id] || [];
      return '<label>' + esc((f.icon ? f.icon + ' ' : '') + f.title) + '</label><div class="chips wrap">' + f.values.map(function (v) { return '<button class="chip' + (have.indexOf(v) >= 0 ? ' on' : '') + '" data-a="ftag" data-k="' + esc(f.id) + '" data-v="' + esc(v) + '" type="button">' + esc(v) + '</button>'; }).join('') + '</div>';
    }).join('');
  }
  function optIds(e) { return e.opts && e.opts !== '-' ? e.opts.split(',') : []; }
  function setOptsDraw() {
    var e = A.ed, el = $('#ed-opts'), all = A.shop.options || []; if (!el) return;
    if (!all.length) { el.innerHTML = ''; return; }
    var common = !e.opts, ids = optIds(e);
    el.innerHTML = '<label>➕ Какие дополнительные опции показывать у этого набора</label><div class="chips wrap"><button class="chip' + (common ? ' on' : '') + '" data-a="optcommon" type="button">Общий список</button>' +
      all.map(function (o) { return '<button class="chip' + ((common || ids.indexOf(o.id) >= 0) ? ' on' : '') + (common ? ' dim' : '') + '" data-a="opttog" data-id="' + esc(o.id) + '" type="button">' + esc(o.title) + (o.price ? ' · ' + H.money(o.price) + ' ₸' : '') + '</button>'; }).join('') + '</div>' +
      '<p class="muted">«Общий список» — как у всех старых карточек. Нажмите на опцию, чтобы выбрать свои.</p>';
  }
  function setPartsDraw() {
    var e = A.ed, el = $('#ed-parts'); if (!el) return;
    el.innerHTML = e.parts.length ? e.parts.map(function (id) { var r = qtyOf(id); return '<button class="chip on' + (r && r[2] === 0 ? ' zero' : '') + '" data-a="pxdel" data-id="' + esc(id) + '">' + esc(r ? r[1] : id) + ' · ' + (r ? r[2] : '?') + ' шт ✕</button>'; }).join('') : '<span class="muted">Ничего не привязано — набор не зависит от склада.</span>';
  }
  function setVisDraw() { var e = A.ed; $('#ed-vis').textContent = e.hidden ? '👁️ Показать на сайте' : '🙈 Скрыть с сайта'; $('#ed-vis').classList.toggle('on', e.hidden); $('#ed-hit').textContent = e.hit ? '🔥 Хит продаж: да' : '🔥 Хит продаж: нет'; }
  function setFinalDraw() {
    var b = +($('#ed-base') || {}).value || 0, d = Math.max(0, Math.min(90, +($('#ed-disc') || {}).value || 0)), el = $('#ed-final'); if (!el) return;
    el.textContent = b ? (d ? 'Итоговая цена: ' + H.money(Math.round(b * (100 - d) / 100)) + ' ₸ (вместо ' + H.money(b) + ' ₸)' : 'Итоговая цена: ' + H.money(b) + ' ₸') : 'Цена не указана — на сайте будет «цена по запросу».';
  }
  function partsSearch() {
    var q = norm($('#ed-pq').value), el = $('#ed-pres'); if (!q) { el.innerHTML = ''; return; }
    var res = findStock(q).filter(function (r) { return A.ed.parts.indexOf(r[0]) < 0; }).slice(0, 8);
    el.innerHTML = res.length ? res.map(function (r) { return '<button class="adm-pr" data-a="padd" data-id="' + esc(r[0]) + '"><span>' + esc(r[1]) + '</span><b class="' + (r[2] === 0 ? 'red' : '') + '">' + r[2] + ' шт</b></button>'; }).join('') : '<p class="muted">Не найдено в Книге учёта.</p>';
  }
  function setPayload(over) {
    var e = A.ed, f = { id: e.id || undefined, category: e.category, base: +$('#ed-base').value || 0, discount: +$('#ed-disc').value || 0, nid: e.nid, description: $('#ed-desc').value, seoq: (($('#ed-seoq') || {}).value || '').trim(), compound: $('#ed-comp').value, colors: e.colors, parts: e.parts, photos: e.photos, hidden: e.hidden, hit: e.hit, filt: e.filt, opts: e.opts, video: e.video || '', vlink: (($('#ed-vlink') || {}).value !== undefined ? $('#ed-vlink').value : e.vlink || '').trim() };
    return Object.assign(f, over || {});
  }
  function setSave0() {
    var e = A.ed, er = $('#ed-err');
    if (e.up) { er.textContent = 'Дождитесь окончания загрузки фото.'; return; }
    var b = $('#ed-save'); if (e.busy) return; e.busy = 1; lock(b); er.textContent = '';
    call('adm_prodSave', setPayload()).then(function (r) { cardDraftClear();
      return refresh().then(function () {
        modal('<h2>✅ Сохранено</h2><p>«' + esc(r.title) + '» записан в черновик.' + (e.hidden ? ' Набор скрыт с сайта.' : '') + '</p><p class="muted">Чтобы покупатели увидели изменения, нажмите «✅ Опубликовать изменения».</p>' +
          '<button class="btn pri" data-a="newset">➕ Создать ещё один набор</button><button class="btn" data-a="mclose">Закрыть</button>');
      });
    }).catch(function (x) { e.busy = 0; unlock(b); er.textContent = msg(x); });
  }

  /* ---------- Книга учёта ---------- */
  function norm(s) { return String(s || '').toLowerCase().replace(/ё/g, 'е').trim(); }
  function findStock(q, flt) {
    var out = (A.stock || []).filter(function (r) {
      if (flt === 'low' && !isLow(r)) return false;
      if (flt === 'zero' && r[2] !== 0) return false;
      if (!q) return true;
      var t = norm(r[1]); if (t.indexOf(q) === 0) return true;
      return t.split(/[\s,.\-/()]+/).some(function (w) { return w.indexOf(q) === 0; });
    });
    if (q && !out.length) out = (A.stock || []).filter(function (r) { return norm(r[1]).indexOf(q) >= 0 && (!flt || flt === 'all' || (flt === 'low' ? isLow(r) : r[2] === 0)); });
    return out.sort(function (a, b) { return norm(a[1]) < norm(b[1]) ? -1 : 1; });
  }
  /* v2.2.10: три режима книги учёта — общая база, общие действия */
  var ST_MODES = [['list', '📋 Список'], ['price', '📊 Прайс'], ['dirs', '📁 Папки']];
  function stMode() { if (!A.stMode) { var m = ''; try { m = localStorage.getItem('ms_stmode') || ''; } catch (e) {} A.stMode = /^(list|price|dirs)$/.test(m) ? m : 'list'; } return A.stMode; }
  /* тип (папка) позиции хранится в пользовательском значении «_t»; по умолчанию — из названия */
  function bkKind(t, r) { var e = {}; try { e = r && r[7] ? JSON.parse(r[7]) : {}; } catch (x) {} if (e._t) return e._t; return stKindAuto(t); }
  var ST_TYPES = ['Цифры', 'Латекс', 'Фольга', 'Упаковка и грузики', 'Прочее'];
  function stExtraFields(r) {
    var e = {}; try { e = r[7] ? JSON.parse(r[7]) : {}; } catch (x) {}
    var f = [{ id: 'ed-k', v: bkKind(r[1], r), label: 'Папка (тип): ' + ST_TYPES.join(' / ') }];
    (A.stCols || []).forEach(function (c) { f.push({ id: 'ed-x-' + c.id, v: e[c.id] || '', label: c.name }); });
    return f;
  }
  function stExtraRead(r) {
    var e = {}; try { e = r[7] ? JSON.parse(r[7]) : {}; } catch (x) {} var o = {}, k = ($('#ed-k') || {}).value || '';
    k = ST_TYPES.filter(function (t) { return norm(t) === norm(k); })[0] || ''; if (k && k !== stKindAuto(r[1])) o._t = k;
    (A.stCols || []).forEach(function (c) { var el = $('#ed-x-' + c.id), v = el ? el.value.trim() : (e[c.id] || ''); if (v) o[c.id] = v; });
    return o;
  }
  function stKindAuto(t) {
    var n = norm(t);
    if (/(^|[^а-я])(цифр|цифра)/.test(n) || /^\d\s/.test(n)) return 'Цифры';
    if (/фольг|звезд|сердц|круг|фигур|ходяч/.test(n)) return 'Фольга';
    if (/латекс|гелиев|пастел|хром|агат|макарун|шар\s/.test(n) && !/фольг/.test(n)) return 'Латекс';
    if (/упаков|короб|лент|грузик|груз|палочк|насос|подставк|пакет|конфетти|нить|трубк/.test(n)) return 'Упаковка и грузики';
    return 'Прочее';
  }
  function drawStock() {
    var md = stMode();
    var h = '<h2>📒 Книга учёта</h2><div class="adm-cnt" id="st-cnt"></div><p class="muted">Штучные фольгированные шары и комплектующие. Склад видите только вы. Если позиция закончилась (0), наборы с ней скрываются с витрины.</p>' +
      '<input id="st-q" type="search" placeholder="🔍 Поиск по первым буквам" autocomplete="off" value="' + esc(A.q) + '">' +
      '<div class="chips st-modes" id="st-modes">' + ST_MODES.map(function (m) { return '<button class="chip' + (md === m[0] ? ' on' : '') + '" data-a="stmode" data-m="' + m[0] + '" type="button">' + m[1] + '</button>'; }).join('') + '</div>' +
      '<div class="chips" id="st-chips"></div><div id="st-list"></div>' +
      '<div class="adm-row st-foot"><button class="btn pri" data-a="stnew" type="button">+ Добавить позицию</button><div class="st-more"><button class="btn" data-a="stmore" type="button">⚙️ Ещё ▾</button><div class="st-menu" id="st-menu" hidden><button data-a="stimp" type="button">📥 Загрузить список</button><button data-a="aicat" type="button">🤖 Заполнить по каталогу (ИИ)</button></div></div></div>';
    $('.adm-main').innerHTML = h;
    if (!A.stock) { $('#st-list').innerHTML = '<p class="muted">⏳ Загружаю…</p>'; ensureStock().then(function () { if (A && A.view === 'stock') stockList(); }, function (e) { toast(msg(e)); }); return; }
    stockList();
  }
  function stActs(r) {
    var id = esc(r[0]);
    return '<button class="adm-b" data-a="stfind" data-id="' + id + '" title="Найти в наборах" type="button">🔗</button><button class="adm-b" data-a="stedit" data-id="' + id + '" title="Изменить" type="button">✏️</button><button class="adm-b" data-a="stdel" data-id="' + id + '" title="Удалить" type="button">🗑️</button>';
  }
  function stQty(r) {
    var id = esc(r[0]);
    return '<span class="st-qty"><button class="adm-b" data-a="adj" data-d="-1" data-id="' + id + '" type="button">−</button><button class="adm-q" data-a="stqty" data-id="' + id + '" type="button">' + r[2] + '</button><button class="adm-b" data-a="adj" data-d="1" data-id="' + id + '" type="button">+</button></span>';
  }
  function stBcn(r) {
    if (!(r[2] > 0)) return r[3] & 1 && r[2] === 0 ? '<small class="muted">справочная</small>' : '';
    return '<button class="adm-bcn ' + (r[3] & 2 ? 'off' : 'on') + '" data-a="stign" data-id="' + esc(r[0]) + '" title="' + (r[3] & 2 ? 'Контроль выключен — нажмите, чтобы включить' : 'Нажмите, чтобы отключить маячок') + '" type="button">' + (r[3] & 2 ? '🔕' : '🔔') + '</button>';
  }
  function stCls(r) { return r[2] === 0 ? (r[3] & 1 ? ' ref' : ' zero') : isLow(r) ? ' low' : ''; }
  function stLine(r) {
    var id = esc(r[0]);
    return '<div class="adm-st adm-st1' + stCls(r) + '" data-id="' + id + '"><div class="st-top"><button class="adm-sn" data-a="stedit" data-id="' + id + '" type="button">' + esc(r[1]) + '</button></div><div class="st-bot">' + stQty(r) + stBcn(r) + '<button class="adm-b" data-a="stfind" data-id="' + id + '" title="Найти в наборах" type="button">🔗</button><button class="adm-b" data-a="stedit" data-id="' + id + '" title="Изменить" type="button">✏️</button><button class="adm-b" data-a="stdel" data-id="' + id + '" title="Удалить" type="button">🗑️</button></div></div>';
  }
  function stCell(r, k, v, cls) { return '<td class="' + (cls || '') + '"><input class="st-in" type="text" inputmode="decimal" data-st="' + k + '" data-id="' + esc(r[0]) + '" value="' + esc(v === 0 || v === '' || v === undefined ? '' : v) + '" placeholder="—"></td>'; }
  function stTable(list) {
    var cols = A.stCols || [], ex = function (r) { try { return r[7] ? JSON.parse(r[7]) : {}; } catch (e) { return {}; } };
    var h = '<div class="st-def">% сборки по умолчанию: <input class="st-in st-defin" id="st-asm" type="text" inputmode="decimal" value="' + (A.stAsm || '') + '" placeholder="0"> %</div><div class="st-tw"><table class="st-tb"><thead><tr><th class="st-fix">Наименование</th><th>1. Себестоимость ₸</th><th>2. Цена (базовая) ₸</th><th>3. % работы / сборки</th><th>4. Окончательная цена ₸</th><th>Маржа</th>' +
      cols.map(function (c) { return '<th>' + esc(c.name) + ' <button class="st-x" data-a="stcoldel" data-c="' + esc(c.id) + '" title="Убрать колонку" type="button">×</button></th>'; }).join('') +
      '<th>Остаток</th><th></th><th></th></tr></thead><tbody>';
    list.forEach(function (r) {
      var e = ex(r);
      h += '<tr class="' + stCls(r).trim() + '"><td class="st-fix"><button class="adm-sn" data-a="stedit" data-id="' + esc(r[0]) + '" type="button">' + esc(r[1]) + '</button></td>' + stCell(r, 'cost', r[4]) + stCell(r, 'price', r[5]) + stCell(r, 'asm', r[6]) + stCell(r, 'fin', stFinOf(r)) + '<td class="st-mg muted">' + marginTxt(r[4], stFinOf(r)) + '</td>' +
        cols.map(function (c) { return stCell(r, 'x:' + c.id, e[c.id] || ''); }).join('') + '<td>' + stQty(r) + '</td><td>' + stBcn(r) + '</td><td class="st-ac">' + '<button class="adm-b" data-a="stfind" data-id="' + esc(r[0]) + '" title="Найти в наборах" type="button">🔗</button><button class="adm-b" data-a="stedit" data-id="' + esc(r[0]) + '" type="button">✏️</button><button class="adm-b" data-a="stdel" data-id="' + esc(r[0]) + '" type="button">🗑️</button></td></tr>';
    });
    return h + '</tbody></table></div><button class="chip" data-a="stcoladd" type="button">➕ Колонка</button>';
  }
  function stDirs(list) {
    var order = ['Цифры', 'Латекс', 'Фольга', 'Упаковка и грузики', 'Прочее'], g = {}; list.forEach(function (r) { var k0 = bkKind(r[1], r); (g[k0] = g[k0] || []).push(r); });
    A.stShut = A.stShut || {}; var q = !!norm(A.q);
    return order.filter(function (k) { return g[k]; }).map(function (k) {
      var shut = !q && A.stShut[k];
      return '<div class="st-dir"><button class="st-dh" data-a="stdir" data-k="' + esc(k) + '" type="button">' + (shut ? '▶' : '▼') + ' ' + k + ' <span class="muted">(' + g[k].length + ')</span></button>' + (shut ? '' : g[k].map(stLine).join('')) + '</div>';
    }).join('');
  }
  function stockList() {
    var q = norm(A.q), all = A.stock, z = 0, lo = 0; all.forEach(function (r) { if (r[2] === 0) z++; else if (isLow(r)) lo++; });
    var ch = $('#st-chips'); if (!ch) return; var cn = $('#st-cnt'); if (cn) cn.innerHTML = '📒 Разобрано наборов: <b>' + (A.bookDone || 0) + ' из ' + (A.bookTotal || 0) + '</b>';
    ch.innerHTML = [['all', 'Все (' + all.length + ')'], ['low', '🔔 Мало (< 5 шт) · ' + lo], ['zero', 'Закончились (0 шт) · ' + z]].map(function (f) { return '<button class="chip' + (A.flt === f[0] ? ' on' : '') + '" data-a="flt" data-f="' + f[0] + '">' + f[1] + '</button>'; }).join('');
    var md = stMode(), list = findStock(q, A.flt), lim = md === 'price' ? 100 : 150, shown = list.slice(0, lim), box = $('#st-list');
    var keep = box.querySelector('.st-tw'), sx = keep ? keep.scrollLeft : 0;
    box.innerHTML = (shown.length ? (md === 'price' ? stTable(shown) : md === 'dirs' ? stDirs(shown) : shown.map(stLine).join('')) : '<p class="muted">Ничего не найдено.</p>') + (list.length > lim ? '<p class="muted">Показано ' + lim + ' из ' + list.length + ' — уточните поиск.</p>' : '');
    var tw = box.querySelector('.st-tw'); if (tw) tw.scrollLeft = sx;
  }
  /* ---------- v2.2.12: 4-польный калькулятор Прайса: Цена · % работы · Окончательная цена (+ Себестоимость → маржа) ---------- */
  function nz(v) { v = String(v === undefined || v === null ? '' : v).replace(/\s/g, '').replace(',', '.'); return v === '' || isNaN(+v) ? null : +v; }
  function calc3(price, pct, fin, last, defPct) {   // last — две последние изменённые клавиши ('price' | 'pct' | 'fin'); третья считается
    var res = { price: price, pct: pct, fin: fin }, eff = pct === null ? (+defPct || 0) : pct, tgt;
    if (last.length >= 2) tgt = ['price', 'pct', 'fin'].filter(function (k) { return last.indexOf(k) < 0; })[0];
    else tgt = last[0] === 'fin' ? 'price' : 'fin';
    if (tgt === 'fin' && price !== null) res.fin = Math.round(price * (1 + eff / 100));
    else if (tgt === 'price' && fin !== null) res.price = Math.round(fin / (1 + eff / 100) * 100) / 100;
    else if (tgt === 'pct' && price > 0 && fin !== null) res.pct = Math.round((fin / price - 1) * 1000) / 10;
    res.tgt = tgt; return res;
  }
  function marginTxt(cost, fin) { return cost > 0 && fin > 0 ? (fin - cost >= 0 ? '+' : '') + H.money(fin - cost) + ' ₸' : '—'; }
  function stLive(t) {   // таблица Прайса: пересчёт строки по мере ввода
    var k = t.getAttribute('data-st'), key = { price: 'price', asm: 'pct', fin: 'fin' }[k], tr = t.closest ? t.closest('tr') : null;
    if (!tr) return false;
    var q = function (x) { return tr.querySelector('[data-st="' + x + '"]'); }, cost = nz((q('cost') || {}).value);
    if (k === 'cost') { var cm = tr.querySelector('.st-mg'); if (cm) cm.textContent = marginTxt(cost, nz(q('fin').value)); return true; }
    if (!key) return false;
    var last = (tr.getAttribute('data-last') || '').split(',').filter(Boolean).filter(function (x) { return x !== key; }); last.push(key); last = last.slice(-2); tr.setAttribute('data-last', last.join(','));
    var r = calc3(nz(q('price').value), nz(q('asm').value), nz(q('fin').value), last, A.stAsm);
    if (r.tgt === 'fin' && r.fin !== null) q('fin').value = r.fin; if (r.tgt === 'price' && r.price !== null) q('price').value = r.price; if (r.tgt === 'pct' && r.pct !== null) q('asm').value = r.pct;
    var mg = tr.querySelector('.st-mg'); if (mg) mg.textContent = marginTxt(cost, nz(q('fin').value));
    return true;
  }
  function stMdLive(t) {   // форма «Позиция»: те же правила
    var map = { 'ed-p': 'price', 'ed-a': 'pct', 'ed-f': 'fin' }, key = map[t.id]; if (!key && t.id !== 'ed-c') return false;
    A.edLast = A.edLast || [];
    var g = function (id) { return nz(($('#' + id) || {}).value); };
    if (key) { A.edLast = A.edLast.filter(function (x) { return x !== key; }); A.edLast.push(key); A.edLast = A.edLast.slice(-2); var r = calc3(g('ed-p'), g('ed-a'), g('ed-f'), A.edLast, A.stAsm); if (r.tgt === 'fin' && r.fin !== null) $('#ed-f').value = r.fin; if (r.tgt === 'price' && r.price !== null) $('#ed-p').value = r.price; if (r.tgt === 'pct' && r.pct !== null) $('#ed-a').value = r.pct; }
    var mg = $('#ed-mg'); if (mg) mg.textContent = '💰 Чистая маржа (Окончательная − Себестоимость): ' + marginTxt(g('ed-c'), g('ed-f'));
    return true;
  }
  function stFinOf(r) { var eff = r[6] === '' || r[6] === undefined ? (+A.stAsm || 0) : +r[6]; return r[5] > 0 ? Math.round(r[5] * (1 + eff / 100)) : ''; }
  function stCalcFields(r) {
    return [{ id: 'ed-f', num: 1, v: r ? stFinOf(r) : '', label: 'Окончательная цена, ₸ (её видит клиент и берёт ИИлона). Введите любые два из трёх: Цена · % · Окончательная — третье посчитается' }, { raw: '<div id="ed-mg" class="muted"></div>' }];
  }
  function stSaveCell(t) {
    var r = qtyOf(t.getAttribute('data-id')), k = t.getAttribute('data-st'); if (!r) return; var v = t.value.trim().replace(',', '.'), pl = { id: r[0], title: r[1] };
    if (v && isNaN(+v)) { toast('Введите число.'); t.value = ''; return; }
    var n = v === '' ? '' : Math.max(0, Math.round(+v * 100) / 100);
    if (k === 'cost') { pl.cost = n; r[4] = +n || 0; }
    else if (k === 'price' || k === 'asm' || k === 'fin') { var tr = t.closest('tr'), pv = nz(tr.querySelector('[data-st="price"]').value), av = nz(tr.querySelector('[data-st="asm"]').value); pl.price = pv === null ? '' : pv; pl.asm = av === null ? '' : av; r[5] = +pl.price || 0; r[6] = pl.asm; }
    else { var id = k.slice(2), e = {}; try { e = r[7] ? JSON.parse(r[7]) : {}; } catch (x) {} if (t.value.trim()) e[id] = t.value.trim().slice(0, 60); else delete e[id]; pl.extra = e; r[7] = Object.keys(e).length ? JSON.stringify(e) : ''; }
    call('adm_stockSave', pl).catch(function (er) { toast(msg(er)); });
  }
  function stColsSave(body) {
    return call('adm_stockCols', body).then(function (x) { A.stAsm = x.asmDef || 0; A.stCols = x.cols || []; if (A.view === 'stock') stockList(); }).catch(function (er) { toast(msg(er)); });
  }
  function stockAdj(id, d) {
    var r = qtyOf(id); if (!r) return; var prev = r[2]; r[2] = Math.max(0, prev + d); stockList();
    call('adm_stockAdj', { id: id, d: d }).then(function (a) {
      r[2] = a.qty; if (r[2] > 0) r[3] = (r[3] || 0) & ~1; A.bdT = 0; A.deficit = a.deficit; if (A.view === 'stock') stockList(); badgesLoad(); drawBanner(); stockNote(r, prev, a);
      if (a.changed) refresh();
    }).catch(function (e) { r[2] = prev; stockList(); toast(msg(e)); });
  }
  function stockNote(r, prev, a) {
    var names = a.sets.map(function (s) { return s.title; }).join(', ');
    if (r[2] === 0 && prev > 0 && a.sets.length) toast('⚠️ «' + r[1] + '» закончился. Скрыты наборы: ' + names, 5000);
    else if (prev === 0 && r[2] > 0 && a.sets.length) toast('👁️ Позиция снова есть. Наборы вернутся на витрину, если не хватает нечего другого: ' + names, 5000);
  }
  function ask(title, fields, onOk, extra) {
    modal('<h2>' + title + '</h2>' + fields.map(function (f) { if (f.raw) return f.raw; return (f.label ? '<label>' + f.label + '</label>' : '') + (f.area ? '<textarea id="' + f.id + '" placeholder="' + esc(f.ph || '') + '" style="min-height:160px">' + esc(f.v || '') + '</textarea>' : '<input id="' + f.id + '" ' + (f.num ? 'type="number" inputmode="numeric" min="0"' : '') + ' value="' + esc(f.v === undefined ? '' : f.v) + '" placeholder="' + esc(f.ph || '') + '">'); }).join('') +
      '<div id="ed-err" class="adm-err"></div><button class="btn pri" data-a="askok">Сохранить</button>' + (extra || '') + '<button class="btn" data-a="mclose">Отмена</button>');
    A.askOk = onOk;
  }

    /* ---------- сортировка плиток: долгое нажатие ~0,5 сек, затем перетаскивание ---------- */
  var DR = null, NOCLICK = 0;
  function dragInit() {
    var box = $('.adm-tiles'); if (!box || box.children.length < 2) return;
    var tm = null, sx = 0, sy = 0, auto = null;
    function mark(over) { box.querySelectorAll('.dropt').forEach(function (x) { x.classList.remove('dropt'); }); if (over) over.classList.add('dropt'); }
    function pick(x, y) {
      var u = document.elementFromPoint(x, y), t2 = u && u.closest && u.closest('.adm-tile');
      DR.over = t2 && t2 !== DR.el && box.contains(t2) ? t2 : null; mark(DR.over);
    }
    function move(e) {
      if (DR) { DR.x = e.clientX; DR.y = e.clientY; }
      if (!DR) { if (Math.abs(e.clientX - sx) + Math.abs(e.clientY - sy) > 10) clearTimeout(tm); return; }
      pick(e.clientX, e.clientY);
    }
    function fin() {
      clearTimeout(tm); clearInterval(auto); document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', fin); document.removeEventListener('pointercancel', fin);
      if (!DR) return; var d = DR; DR = null; NOCLICK = Date.now(); d.el.classList.remove('dragging'); box.classList.remove('sorting'); mark(null);
      if (!d.over) return;
      var kids2 = Array.prototype.slice.call(box.children), a = kids2.indexOf(d.el), b = kids2.indexOf(d.over);
      box.insertBefore(d.el, b > a ? d.over.nextSibling : d.over);
      var ids = Array.prototype.slice.call(box.children).map(function (x) { return x.getAttribute('data-id'); });
      call('adm_catOrder', { ids: ids }).then(function () { toast('Порядок сохранён в черновик', 1800); return refresh(); }).catch(function (x) { toast(msg(x)); refresh(); });
    }
    box.addEventListener('pointerdown', function (e) {
      var tl = e.target.closest('.adm-tile'); if (!tl) return; sx = e.clientX; sy = e.clientY; clearTimeout(tm);
      document.addEventListener('pointermove', move); document.addEventListener('pointerup', fin); document.addEventListener('pointercancel', fin);
      tm = setTimeout(function () {
        DR = { el: tl, over: null, x: sx, y: sy }; tl.classList.add('dragging'); box.classList.add('sorting');
        auto = setInterval(function () {   // у края экрана страница сама прокручивается
          if (!DR || !root) return; var h = window.innerHeight, dy = DR.y > h - 80 ? 14 : DR.y < 80 ? -14 : 0;
          if (dy) { root.scrollTop += dy; pick(DR.x, DR.y); }
        }, 30);
        try { tl.releasePointerCapture(e.pointerId); } catch (x) {} try { if (navigator.vibrate) navigator.vibrate(20); } catch (x2) {}
      }, 500);
    });
    box.addEventListener('touchmove', function (e) { if (DR) e.preventDefault(); }, { passive: false });
    box.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    box.addEventListener('click', function (e) { if (Date.now() - NOCLICK < 450) { e.stopPropagation(); e.preventDefault(); } }, true);
  }

  /* ---------- «🛠️ Обновления админки» — техническое для администратора (посетителям не показывается) ---------- */
  var ADM_NEWS = [
    ['v2.3.3', ['🧭 Двухэтажная шапка: «≡ Меню админа», «🛠️ Админка», «✕ Закрыть»; ниже «🏠 Главная», оранжевый «⏳ N», «🔄» и светофор со словами.', '☑️ В очереди правок у каждого набора галочка и «🚀 Опубликовать выбранные».', '📝 Поля «Описание», «Поисковые запросы», «Состав» сами подбирают высоту; справа «▲ Свернуть».', '👩🏻‍🎨 ИИлона напоминает про цветовую гамму и надпись, а когда точных вариантов нет — предлагает близкие и популярные наборы.', '🔐 Вход Создателя — 5 быстрых тапов за 2 секунды.']],
    ['v2.3.2', ['✨ Плавающая кнопка «ИИ» с чатом-наставником и вечной историей.', '🛡️ ИИ-контролёр проверяет карточку перед сохранением (можно выключить в настройках).', '🔐 Отдельный вход Создателя по нажатию на «v9o9v9a9n» в подвале.']],
    ['v2.3.1', ['🏠 Вместо «← К витрине» — кнопка «🏠 На главную админки»: из любой глубины ведёт на главный экран. «✕ Закрыть» сворачивает Админку, «🚪 Выйти» завершает сессию.','⏳ В «☰ Меню админа» — бейдж оставшегося срока сессии.','➕ Подсказка «Добавки к набору» стала кнопкой: если опций нет или все выключены, она ведёт прямо в «➕ Дополнительные опции».']],
    ['v2.3.0', ['🔐 Вход в Админку не сбрасывается: сессия хранится в памяти телефона 30 суток; при сбое связи вместо экрана пароля — «Связь моргнула — нажмите Повторить».','🌙 Исправлена читаемость в тёмной теме: карточка ИИлоны и плашка осмотра окна в тренажёре.','🔤 Подчёркнутых терминов стало 56.','➕ «Добавки к набору» работают по фото самого набора и понятно сообщают, если опций ещё нет.','🎓 Тренажёр: кнопки «← К списку сценариев», «← Предыдущий шаг», «👉 Перейти к следующему шагу →»; сценарий переименован в «Проверить и настроить ИИлону».']],
    ['v2.2.17', ['🛠️ Кнопки окна «✨ Помощь ИИ» снова работают: «Действие не распознано» больше не появляется.','🔤 Термины глоссария подчёркнуты на экранах Админки: тап — короткое объяснение и переход в «🎓 Демо-тренажёр» или «📖 Глоссарий». Перед переходом всё введённое сохраняется, «← Вернуться к работе» возвращает на то же место.','🔤 Подсветку терминов можно выключить в тренажёре, в глоссарии и в «⚙️ Настройки сайта».','🎓 В тренажёре кнопка «👉 Посмотреть, что откроется внутри» сразу ведёт на следующий шаг сценария; окно свободного осмотра получило свою подсказку.']],
    ['v2.2.16', ['🎬 Видео-модуль: в форме набора — «🎬 Загрузить видео с телефона (до 19,9 МБ)», «🎞️ Взять видео со склада» и поле «🎬 Ссылка на видео (Reels / TikTok / Shorts)».', '✂️ Встроенный резак: ролик тяжелее 19,9 МБ открывается в окне обрезки с ползунками «Начало — Конец» и живым счётчиком веса (зелёный — подходит, красный — тяжело).', '🖼️ «Склад фото и видео»: видео из закрытого канала до 19,9 МБ попадают на склад с пометкой 🎬, тяжелее — бот отвечает в канал понятным сообщением.', '👩🏻‍🎨 Виртуальный декоратор теперь «ИИлона».']],
    ['v2.2.15', ['🔐 Локальный авто-вход из Единого Пульта: только на этом компьютере, одноразово, на боевом сайте отключён.', '🎓 «Демо-тренажёр (Обучение)»: пошаговые сценарии («добавить композицию», «поставить маячок остатка», «настроить допродажу», «указать дату праздника», «назначить ИИлону на заказ», «опубликовать правки») и свободный режим.', '📖 «Глоссарий и сценарии»: все кнопки Админки простым языком, можно скачать инструкцию.', '❓ Кружки «?» у каждого заголовка раздела и подраздела.', '🧹 Из шапки убран дублирующий бейдж срока авто-входа (он остался в левом меню); кнопки на карточке каталога стали компактными и не обрезаются.']],
    ['v2.2.14', ['🔘 «Помощь ИИ»: режим учёта склада — настоящие кружки 🔘/⚪, выбор виден всем кнопкам.', '🪪 SEO-паспорт «Кому / Повод» больше не выбрасывает из админки.', '✏️ «Изменить» на каждой карточке набора в «Управлении каталогом».', '🎨 SEO-кнопки друг под другом; светлая шапка Прайса в тёмной теме.']],
    ['v2.2.13', ['🎨 Меню «Настройки сайта и доп. модули»: кнопки больше не слипаются (отступы 8 px).','📊 Прайс: колонка «Название» снова читается в тёмной и светлой теме.','🏆 Статистика: в ТОП-5 фото, название, цена и клик по строке открывает карточку набора.','👩🏻‍🎨 ИИлона говорит в женском роде, живее и проще; термины — только если гость заговорил на них первым.','🎛️ В «Настройке ИИ (ИИлона)» редактор кнопок и чипсов чата: Вкл/Выкл, текст, раздел, «Кому», «Повод», тег, бюджет.','🪪 SEO-паспорт карточки (Кому / Повод), «⚡ Автозаполнить SEO и теги поиска для всех карточек» и строгие анти-конфликты подбора.']],
    ['v2.2.12', ['👩🏻‍🎨 ИИлона — виртуальный ИИ-декоратор: фактуры и палитры шаров; в расчётах использует только «Окончательную цену ₸» из Прайса, себестоимости не видит.','📊 Прайс: 4 поля (Себестоимость, Цена, % работы, Окончательная цена), живой расчёт по любым двум значениям и чистая маржа.','✍️ Генератор карточек ИИ: поле «Правки и обязательные детали», чипсы фактур, «🔄 Пересобрать всё заново» и «✨ Переписать только описание».','🖼️ Фото сжимаются в лёгкий WebP прямо в браузере; черновик карточки сохраняется автоматически.','🚀 Новый раздел «SEO и Продвижение»: адрес, график, рейтинг, 2ГИС, коды вебмастеров, UTM-ссылки, sitemap.xml и robots.txt, отзывы по районам, допродажи.','📈 «Статистика» показывает источники переходов (?from=instagram / 2gis / whatsapp).']],
    ['v2.2.11', ['👤 Везде вместо прежнего обращения теперь слово «администратор».', '✨ Журнал версий убран с витрины и перенесён в Админку («⚙️ Настройки сайта и доп. модули» → «🛠️ Обновления админки»).', '📒 Книга учёта: контрастные режимы «Список», «Прайс», «Папки» в тёмной и светлой теме; починены «Папки»; в форме позиции — папка и свои колонки.']],
    ['v2.2.10', ['🧠 ИИ: главный движок Gemini 3.5 Flash Lite, тихий резерв — Gemini 4 Hydrogen.', '📒 Книга учёта: три режима «Список», «Прайс», «Папки», компактные кнопки внизу.', '📊 Прайс: себестоимость (видит только администратор), цена, % сборки, свои колонки.', '🤖 ИИ-помощник называет примерную стоимость индивидуального набора по прайсу (без себестоимости).', '🎛️ Совместимость с Единым пультом v1.1.1.']],
    ['v2.2.9', ['🧠 Единый движок ИИ — Google Gemini Flash (Latest); ключ только в «Свойствах скрипта».','🧪 «Тест ИИ»: ожидание до 20 секунд и реальная причина ошибки от шлюза.']],
    ['v2.2.8', ['📒 Книга учёта: понятная кнопка маячка — «🔕 Без маячка» (тёмно-серая с рамкой) и «🔔 Маячок <5» (изумрудная).']],
    ['v2.2.7', ['⚙️ Меню: сверху «Каталог», «Готовые наборы», «Склад фото», «Книга учёта», «Заказы», «Статистика»; в плашке настроек — только разовые разделы.','📒 Книга учёта: позиция в 2 этажа — название и «В N наборах» / «Найти в наборах» сверху, «−1 | число | +1» и маячок 🔔 / 🚫 снизу.','📊 Статистика: список частых запросов к ИИ-чату за 30 дней.']],
    ['v2.2.6', ['🗂️ Каталог: сворачиваемое дерево категорий (▶ / ▼).','👑 Остаток срока авто-входа — бейдж в шапке.','⚙️ Меню: сверху «Каталог», «Книга учёта», «Заказы»; остальное — в плашке «Настройки сайта и доп. модули».','❓ Длинные описания разделов спрятаны за значок «?».','🔗 Книга учёта: «Найти в наборах» для позиций без наборов и привязка в 1 клик.']],
    ['v2.2.5', ['👑 «Мой авто-вход» — компактная плашка со сроком; «🎁 Настройка игры» — в «🧩 Дополнительные модули».','📋 Очередь правок: мини-фото 64×64 слева.','🛍️ Мини-витрина: выпадающий список категорий с количеством.','✨ «Помощь ИИ»: выбор режима склада внутри окна (без ошибки); новая кнопка в «Фильтрах», «Опциях» и «Текстах» с «Было / Стало».','📒 Книга учёта: «Разобрано наборов: X из Y» по всем активным наборам.','📜 Паспорт правил — до 4000 символов со счётчиком.']],
    ['v2.2.4', ['🔑 Вход с витрины — удержанием номера версии 2 секунды; блок «👑 Мой авто-вход» со сроками; «✕ Закрыть» не сбрасывает сессию.', '⏳ Плашка правок открывает «📋 Очередь»: редактировать, убрать одну правку, добавить ещё; публикация — через подтверждение.', '🛍️ «Мини-витрина» в управлении каталогом: плитки, поиск, сетка 2 в ряд, «✨ ИИ» и «🗑️».', '📒 Книга учёта: разбор по 15 наборов, «📒 В учёте», счётчик «Разобрано наборов: X из Y», «🔄 Переразобрать набор», бейдж «🎈 В N наборах».']],
    ['v2.2.3', ['🔑 Принимаются новые ключи Google AI Studio вида «AQ.…» (и прежние «AIza…»).', '🔄 Одна кнопка «Обновить» и индикатор 🟢/🔴 — в шапке админки, в каждом разделе.', '🖼️ Склад фото: тап отмечает один кадр; серию из канала выделяет отдельная кнопка «🔗 Выделить серию».', '📒 Книга учёта: читаемые плашки маячка (тёмный текст на светлом фоне в обеих темах). Кнопка «✨ Помощь ИИ» больше не прячется под панелями.']],
    ['v2.2.2', ['✨ «Помощь ИИ» в каждой карточке каталога (в том числе опубликованной): описание, состав по фото, метки фильтра, добавки, полное улучшение — с предпросмотром «Было / Стало»; результат попадает в черновик.', '🧠 Раздел выбора ИИ-движка: активен Gemini 3 Flash, три платных движка серые («🔒 Не активен») с подключением своего ключа BYOK (шифрование AES-256 в браузере).', '📜 Журнал действий админов и еженедельный автобэкап таблицы на Google Диск; кнопка «💾 Сделать копию сейчас».', '🛡️ Лимиты шлюза: ИИ-чат до 12 сообщений/мин и 30/сутки с устройства, до 300 символов; заявки — до 3 в час.']],
    ['v2.2.1', ['📊 «CRM и Финансы»: заявки, клиенты и праздники, календарь доставок, прибыль, расходы; единое окно ➕/✏️/🗑️; статус «Требует подтверждения по телефону / WhatsApp»; кнопка «💬 WhatsApp» с чек-листом и памяткой по уходу.', '✅ «Выполнено» списывает шары из Книги учёта; «Отмена» — 4 исхода: вернуть на склад, гелий со скидкой, воздух по полной цене, брак в расходы.', '⚡ «Успей забрать» и 🎈 «В наличии в студии»: два независимых тумблера и редактор карточек.', '🔄 Кнопка «Обновить» и индикатор 🟢/🔴 с автоповтором; третий режим ИИ «🚫 Только на витрину»; «📋 Дублировать товар».', '📒 Книга учёта: позиции с остатком 0 — справочные; маячок при остатке < 5 шт. и кнопка 🔕 «Без контроля».', '🔴 Маячки с числом событий на разделах меню и вкладках CRM.', '🤖 Настройки ИИ: переключатель, разрешения, запреты, паспорт правил, «🧪 Тест ИИ».']],
    ['v2.2.0', ['✨ «Склад фото / Заготовки» → «✨ Заполнить с помощью ИИ»: отметьте ракурсы одной композиции, введите цену и режим учёта — ИИ (Gemini) предложит описание, состав, метки и раздел. Раздел подтверждается кнопкой «✅ Да, верно».', '🧾 Перед записью в «📒 Книгу учёта» ИИ показывает отчёт со списком позиций: «✅ Подтвердить», «✏️ Исправить» или «🚫 Отмена».', '🙈 Готовая карточка сохраняется ЧЕРНОВИКОМ — опубликуйте её кнопкой «🚀 Опубликовать изменения».', '🤖 В «📒 Книге учёта» — «Заполнить по каталогу (ИИ)»: штучные позиции из «Состава» всех карточек без дублей.']],
    ['v2.1.3', ['🖼️ «Склад фото / Заготовки»: снимки из закрытого канала, сборка набора в одну карточку.', '🎛️ «Фильтры витрины» — свой конструктор категорий и значений.', '➕ «Дополнительные опции» — справочник услуг и выбор опций в карточке набора.', '📝 «Тексты витрины и памятки» — доставка, FAQ, уход; переключатель карточки Онлайн-записи.', '↑ Кнопки «← Назад» и «↑ Вверх» во всех разделах; отступ под «чёлку» iPhone в установленном приложении.']],
    ['v2.1.2', ['🛡️ Политика конфиденциальности на сайте («☰ Ещё» и подвал) и кнопка «Запросить удаление моих данных»: заявка приходит в бот и в лист «Запросы удаления», срок исполнения — не более 15 рабочих дней.',
      '☑️ Пустая галочка согласия на обработку персональных данных: в корзине и «Расчёте по фото», в окне приза «Счастливых карточек» и в форме отзыва. Без галочки форма не отправляется; шлюз отклоняет запросы без согласия.',
      '📋 В листах «Заказы», «Отзывы» и «Игра» новый столбец «согласие_пд»: «Согласие ПД: Да, дата и время (UTC+5)».']],
    ['v2.1.1', ['☰ Сверху одна тонкая панель, все разделы — в левой шторке «☰ Меню админа» (кнопка или свайп от левого края; закрыть — по затемнению, крестиком или свайпом влево). Яркая точка на кнопке — есть неопубликованные правки.',
      '🧹 «Очистить черновики»: удалить последнее загруженное / за сегодня / за вчера. Только неопубликованное, с предпросмотром количества и паролем администратора. Кнопки «Сбросить черновик» и «Очистить тестовые наборы и фото» убраны.',
      '🗂️ «Управление каталогом»: список опубликованных наборов с поиском и поштучное окончательное удаление (🗑️) с паролем администратора. Склад и статистика не затрагиваются. В обычном редактировании кнопки удаления набора больше нет — для временного скрытия есть «🙈 Скрыть с сайта».']],
    ['v2.1.0', ['🌐 Адрес сайта определяется сам по тому, где открыта страница: после переезда на новый логин GitHub ссылки на наборы (#nabor-…) и кнопка «Поделиться» подхватят новый адрес без правок.',
      '⬆️ Кнопка «Наверх» в длинных списках; игра скрывает плавающую кнопку, пока открыта сама игра.',
      '✨ «Что нового» для покупателей теперь короткое; всё техническое — здесь.']],
    ['v2.0.1', ['🛡 Защита от дублей: кнопка «Сохранить» блокируется, повторный запрос шлюз отбрасывает.',
      '📷 Фото уходят только в закрытый канал (без звука); в личные чаты админов — никогда. Нужна строка «Канал фото | -100…» в secrets.txt и бот-администратор канала.',
      '🔐 Вход администратора держится 12 часов и переживает перезапуск приложения на iPhone; в полях пароля есть 👁️.',
      '↕️ Порядок плиток: удержание ~0,5 сек и перетаскивание или «⬅️ Раньше» / «➡️ Позже».',
      '📝 У набора «Описание» и отдельный «Состав» (по строкам).',
      '📊 Админская статистика: сумма заказов, избранное, ТОП-5, установки приложения; «🔄 Начать новый период отсчёта» (история сохраняется). Ваши устройства в счёт не попадают.',
      '🎁 «Настройка игры»: общий выключатель и список призов.',
      '🧹 «Очистить тестовые наборы и фото»: с паролем администратора (в v2.1.1 заменено на «Очистить черновики»).']]
  ];
  function drawANews() {
    var full = (window.SHAR_NEWS || []).map(function (n) { return '<details class="box"><summary><b>' + esc(n.v) + '</b> ' + esc(n.d || '') + '</summary><ul class="news">' + (Array.isArray(n.items) ? n.items : []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></details>'; }).join('');
    $('.adm-main').innerHTML = '<h2>🛠️ Обновления админки и журнал версий</h2>' + ADM_NEWS.map(function (v) { return '<div class="box"><h3>' + esc(v[0]) + '</h3><ul class="news">' + v[1].map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>'; }).join('') + '<h3>📜 Журнал версий</h3>' + full;
  }
  /* ---------- админская статистика ---------- */
  function drawAStats() {
    $('.adm-main').innerHTML = '<h2>📊 Статистика для администратора</h2><div id="as-body"><p class="muted">⏳ Загружаю…</p></div>';
    call('adm_stats').then(function (r) { A.st = r; A.stPer = A.stPer || 'today'; stBody(); }).catch(function (x) { var el = $('#as-body'); if (el) el.innerHTML = '<div class="err">' + esc(msg(x)) + '</div>'; });
  }
  function stBody() {
    var r = A.st, el = $('#as-body'); if (!r || !el) return; var d = r.periods[A.stPer] || r.periods.today;
    el.innerHTML = '<div class="chips">' + Object.keys(r.names).map(function (k) { return '<button class="chip' + (A.stPer === k ? ' on' : '') + '" data-a="asper" data-p="' + k + '">' + esc(r.names[k]) + '</button>'; }).join('') + '</div>' +
      '<div class="box stg"><div><b>' + d.visitors + '</b>👥 уникальных устройств</div><div><b>' + d.views + '</b>👁 просмотров</div><div><b>' + d.wa + '</b>🟢 клики WhatsApp</div><div><b>' + d.orders + '</b>🧾 заказов</div></div>' +
      '<div class="box"><b>Сумма заказов: ' + H.money(d.sum) + ' ₸</b><br><span class="muted">❤️ В избранное добавлено: ' + d.favs + '</span><br><span class="muted">📲 Установок приложения на телефон: ' + d.installs + '</span></div>' +
      '<div class="box"><h3>🏆 ТОП-5 наборов</h3>' + (d.top.length ? d.top.map(function (t, i) { return '<button class="adm-top5" data-a="top5open" data-id="' + esc(t.id || '') + '" type="button"><span class="t5p"' + (t.ph ? ' data-fid="' + esc(t.ph) + '"' : '') + '>' + (t.ph ? '' : '🎈') + '</span><span class="t5n"><b>' + (i + 1) + '. ' + esc(t.title) + '<span class="t5c">' + esc(t.id || '') + '</span></b><i>' + (t.price > 0 ? H.money(t.price) + ' ₸' : 'цена по запросу') + ' · ' + t.score + ' б. · кликов: ' + t.clicks + '</i></span></button>'; }).join('') : '<span class="muted">Пока нет данных.</span>') + '</div>' +
      '<div class="box"><h3>🔗 Источники переходов (30 дней)</h3>' + ((r.src || []).length ? r.src.map(function (t) { return '<div class="adm-st"><span class="adm-sn">' + esc({ instagram: '📷 Instagram', '2gis': '🗺️ 2ГИС', whatsapp: '🟢 WhatsApp', google: 'Google', yandex: 'Яндекс', telegram: 'Telegram', tiktok: 'TikTok', other: 'Другое' }[t.src] || t.src) + '</span><b>' + t.n + '</b></div>'; }).join('') : '<span class="muted">Пока пусто: раздайте ссылки с метками из «🚀 SEO и Продвижение».</span>') + '</div>' +
      '<div class="box"><h3>🤖 Частые запросы к ИИлоне (30 дней)</h3>' + ((r.aiq || []).length ? r.aiq.map(function (t, i) { return '<div class="adm-st"><span class="adm-sn">' + (i + 1) + '. ' + esc(t.q) + '</span><b>' + t.n + '</b></div>'; }).join('') : '<span class="muted">Пока нет запросов.</span>') + '</div>' +
      '<p class="muted">' + (r.start ? 'Отсчёт ведётся с ' + esc(r.start) + '.' : 'Отсчёт ведётся с самого начала.') + ' Ваши устройства (где вы входили в режим администратора) в статистику не попадают.</p>' +
      '<button class="btn danger" data-a="asreset">🔄 Начать новый период отсчёта</button>'; H.hydrate();
  }
  /* ---------- настройка игры ---------- */
  var TIERN = { 1: 'Лёгкий (70%)', 2: 'Средний (25%)', 3: 'Джекпот (5%)' };
  function drawAGame() {
    $('.adm-main').innerHTML = '<h2>🎁 Настройка игры «Счастливые карточки»</h2><div id="ag-body"><p class="muted">⏳ Загружаю…</p></div>';
    call('adm_game').then(function (r) {
      var el = $('#ag-body'); if (!el) return;
      el.innerHTML = '<label class="chk"><input type="checkbox" id="ag-on"' + (r.on ? ' checked' : '') + '> 🎮 Игра включена (плавающая кнопка и пункт в «Ещё»)</label><p class="muted">Призы: у посетителя 3 попытки в день, выигрыш один на девять карточек. Купон действует 24 часа.</p>' +
        r.prizes.map(function (z) { return '<div class="box"><label class="chk"><input type="checkbox" data-pz="' + esc(z.id) + '"' + (z.on ? ' checked' : '') + '> ' + TIERN[z.tier] + '</label><input data-pt="' + esc(z.id) + '" maxlength="60" value="' + esc(z.text) + '"></div>'; }).join('') +
        '<div id="ag-err" class="adm-err"></div><button class="btn pri" data-a="agsave">💾 Сохранить настройки игры</button>';
    }).catch(function (x) { var el = $('#ag-body'); if (el) el.innerHTML = '<div class="err">' + esc(msg(x)) + '</div>'; });
  }
  function gameSave(b) {
    var er = $('#ag-err'), pr = [];
    root.querySelectorAll('[data-pz]').forEach(function (c) { var id = c.getAttribute('data-pz'), t = root.querySelector('[data-pt="' + id + '"]'); pr.push({ id: id, on: c.checked, text: t ? t.value : '' }); });
    lock(b); er.textContent = '';
    call('adm_gameSave', { on: $('#ag-on').checked, prizes: pr }).then(function (r) {
      unlock(b); if (S.shop && S.shop.settings) S.shop.settings.game = !!r.on; H.render(); toast(r.on ? '✅ Игра включена' : '⏸ Игра выключена');
    }).catch(function (x) { unlock(b); er.textContent = msg(x); });
  }
  /* ---------- «🧹 Очистить черновики»: только неопубликованное, с предпросмотром и паролем администратора ---------- */
  function plural(n, a, b, c) { var m = n % 100, k = n % 10; return (m > 10 && m < 15) ? c : k === 1 ? a : (k > 1 && k < 5) ? b : c; }
  function cntText(r) {
    var a = []; if (r.sets) a.push(r.sets + ' ' + plural(r.sets, 'набор', 'набора', 'наборов')); if (r.photos) a.push(r.photos + ' фото');
    return a.join(' и ');
  }
  var DC_NAME = { last: '🗑️ Удалить последнее загруженное', today: '📅 Удалить черновики за сегодня', yesterday: '📆 Удалить черновики за вчера' };
  function draftMenu() {
    modal('<h2>🧹 Очистить черновики</h2><p class="muted">Удаляются <b>только ещё не опубликованные</b> наборы и фото. Опубликованный каталог не затрагивается никогда. Сначала вы увидите, сколько будет удалено.</p>' +
      '<button class="btn" data-a="dcmode" data-m="last">' + DC_NAME.last + '</button><button class="btn" data-a="dcmode" data-m="today">' + DC_NAME.today + '</button><button class="btn" data-a="dcmode" data-m="yesterday">' + DC_NAME.yesterday + '</button>' +
      '<div id="ed-err" class="adm-err"></div><button class="btn" data-a="mclose">Отмена</button>');
  }
  function draftPreview(mode, b) {
    lock(b, '⏳ Считаем...');
    call('adm_draftPreview', { mode: mode }).then(function (r) {
      A.dc = { mode: mode };
      if (r.empty || (!r.sets && !r.photos)) {
        modal('<h2>' + DC_NAME[mode] + '</h2><p>Неопубликованных наборов и фото для этого варианта нет — удалять нечего. Опубликованные товары не затронуты.</p><button class="btn" data-a="draftmenu">⬅️ Назад</button><button class="btn" data-a="mclose">Закрыть</button>');
        return;
      }
      modal('<h2>' + DC_NAME[mode] + '</h2><p><b>Будет удалено неопубликованных: ' + esc(cntText(r)) + '.</b> Опубликованные товары не затронутся.</p>' +
        (r.names && r.names.length ? '<p class="muted">' + r.names.map(esc).join(', ') + '</p>' : '') +
        '<label>Пароль администратора для подтверждения</label>' + pwField('dc-pw') + '<div id="ed-err" class="adm-err"></div><button class="btn danger" data-a="dcok" data-m="' + esc(mode) + '">🧹 Да, удалить</button><button class="btn" data-a="draftmenu">⬅️ Назад</button>');
    }).catch(function (x) { unlock(b); var er = $('#ed-err'); if (er) er.textContent = msg(x); });
  }
  function draftGo(b) {
    var pw = $('#dc-pw').value, er = $('#ed-err'), mode = b.getAttribute('data-m'); if (!pw) { er.textContent = 'Введите пароль.'; return; }
    lock(b, '⏳ Удаляем...'); er.textContent = '';
    call('adm_draftClean', { mode: mode, pw: pw }).then(function (r) {
      closeModal(); return refresh().then(function () { toast(r.deleted ? '🧹 Удалено неопубликованных: ' + cntText(r) : 'Удалять было нечего', 4500); });
    }).catch(function (x) { unlock(b); er.textContent = msg(x); });
  }

  /* ---------- «🗂️ Управление каталогом»: поштучное удаление опубликованных наборов ---------- */
  function setLabel(x) { var auto = 'Набор №' + x.no; return x.no ? (x.title === auto ? auto : auto + ' («' + x.title + '»)') : '«' + x.title + '»'; }
  function drawCatalog() {
    $('.adm-main').innerHTML = '<h2>🗂️ Управление каталогом · 🛍️ Мини-витрина</h2><p class="muted">Здесь только уже опубликованные наборы. Кнопка «🗑️» удаляет набор окончательно — по одному, с паролем администратора. Склад и статистика не затрагиваются. Чтобы лишь временно убрать набор у покупателей, используйте «🙈 Скрыть с сайта».</p>' +
      '<input id="cg-q" type="search" placeholder="Поиск: «№1» или название" autocomplete="off"><div id="cg-list"><p class="muted">⏳ Загружаю…</p></div>';
    call('adm_catalog').then(function (r) { A.cg = r.items; if (A.view === 'catalog') catList(); }).catch(function (x) { var el = $('#cg-list'); if (el) el.innerHTML = '<div class="err">' + esc(msg(x)) + '</div>'; });
  }
  function catDelAsk(id) {
    var x = (A.cg || []).filter(function (r) { return r.id === id; })[0]; if (!x) return;
    modal('<h2>🗑️ Удаление набора</h2><p>Удалить <b>' + esc(setLabel(x)) + '</b> из опубликованного каталога навсегда?</p><p class="muted">Набор исчезнет с витрины и из рабочего списка «Товары». Склад и статистика не затрагиваются.</p>' +
      '<label>Пароль администратора для подтверждения</label>' + pwField('cg-pw') + '<div id="ed-err" class="adm-err"></div><button class="btn danger" data-a="cgok" data-id="' + esc(id) + '">🗑️ Да, удалить навсегда</button><button class="btn" data-a="mclose">Отмена</button>');
  }
  function catDelGo(b) {
    var id = b.getAttribute('data-id'), pw = $('#cg-pw').value, er = $('#ed-err'); if (!pw) { er.textContent = 'Введите пароль.'; return; }
    lock(b, '⏳ Удаляем...'); er.textContent = '';
    call('adm_catalogDel', { id: id, pw: pw }).then(function (r) {
      A.cg = (A.cg || []).filter(function (x) { return x.id !== id; }); closeModal(); catList();
      return refresh().then(function () { return H.loadShop(); }).then(function () { H.render(); toast('🗑️ Удалено: ' + r.title); });
    }).catch(function (x) { unlock(b); er.textContent = msg(x); });
  }

  /* ---------- события ---------- */
  function onInput(e) {
    if (e.target && e.target.dataset && e.target.dataset.st && stLive(e.target)) return;
    if (e.target && /^ed-(c|p|a|f)$/.test(e.target.id || '') && $('#ed-mg') && stMdLive(e.target)) return;
    cardDraftSave(e.target);
    if (e.target && e.target.id === 'ai-pass') { var pc = $('#ai-pcnt'); if (pc) pc.textContent = e.target.value.length + ' / 4000 символов'; }
    var t = e.target;
    if (t.id === 'st-q') { A.q = t.value; stockList(); }
    else if (t.id === 'cg-q') catList();
    else if (t.id === 'ed-pq') partsSearch();
    else if (t.id === 'vt-a') vidTrimUpd('a'); else if (t.id === 'vt-b') vidTrimUpd('b');
    else if (t.id === 'ed-vlink' && A.ed) A.ed.vlink = t.value;
    else if (t.id === 'ed-base' || t.id === 'ed-disc') setFinalDraw();
    else if (t.id === 'ed-emoji' && A.ed && A.ed.kind === 'tile' && !A.ed.cover) { var v = $('#adm-tpv'); if (v) v.innerHTML = tilePrev(); }
  }
  function onChange(e) {
    var t = e.target; if (t.id === 'st-asm') return void stColsSave({ asmDef: t.value }); if (t.dataset && t.dataset.st) return stSaveCell(t); if (t.id === 'rd-file') return rdFile(t); if (t.dataset && t.dataset.a === 'cst') return crmStatus(t.getAttribute('data-id'), t.value, t); if (t.id === 'adm-vfile') return vidPicked(t); if (t.id !== 'adm-file' || !t.files || !t.files.length || !A.ed) return;
    var files = Array.prototype.slice.call(t.files); t.value = '';
    if (A.ed.kind === 'tile') {
      uploadFile(files[0], ($('#ed-title').value || '').trim() || 'плитка').then(function (x) { A.ed.cover = x.t + '|' + x.f + '|' + x.pid; var v = $('#adm-tpv'); if (v) v.innerHTML = tilePrev(); }).catch(function (er) { toast(msg(er)); });
      return;
    }
    var ed = A.ed; files = files.slice(0, Math.max(0, 8 - ed.photos.length));
    ed.up += files.length; setPhotosDraw();
    files.reduce(function (pr, f) { return pr.then(function () { return uploadFile(f, ed.p ? ed.p.title : 'Набор №' + A.nextSet).then(function (x) { ed.photos.push(x); }).catch(function (er) { toast(msg(er), 5000); }).then(function () { ed.up--; if (A.ed === ed) setPhotosDraw(); }); }); }, Promise.resolve());
  }
  function onClick(e) {
    var t = e.target.closest('[data-a]'); if (!t || !root.contains(t)) return;
    var a = t.getAttribute('data-a'), id = t.getAttribute('data-id'), ed = A && A.ed;
    if (Object.prototype.hasOwnProperty.call(EXT, a)) return EXT[a](t, id, e);
    switch (a) {
      case 'login': return doLogin();
      case 'exit': S.admT = S.admT; DRW = false; A = null; if (root) { root.remove(); root = null; document.body.style.overflow = ''; } return;
      case 'setbox': A.setOpen = !A.setOpen; return drawDrawer();
      case 'stfind': return stFind(t.getAttribute('data-id'), t);
      case 'stlink': return stLink(t);
      case 'ttlbox': A.ttlOpen = !A.ttlOpen; return drawDrawer();
      case 'ttlset': A.ttlSel = +t.getAttribute('data-h'); return drawDrawer();
      case 'ttlsave': var hh = A.ttlSel === undefined ? ttlGet() : A.ttlSel; H.ls('adm_ttl', hh); A.ttlSel = undefined; if (hh === 0) H.ls('adm_sess', null); else ssave(A.t); call('adm_sessTtl', { ttl: hh }).catch(function () {}); toast('Срок сохранён.'); return drawDrawer();
      case 'mclose': A && (A.ed = null); return closeModal();
      case 'logout': setDrawer(false); call('adm_logout').catch(function () {}).then(function () { toast('Вы вышли.'); drop(); }); return;
      case 'floors': A.view = 'floors'; return draw();
      case 'home': closeModal(); setDrawer(false); gtPopClose(); GT.snap = null; gtBar(); A.view = 'floors'; A.path = []; A.q = ''; A.flt = 'all'; A.hide = false; A.ed = null; window.scrollTo(0, 0); return draw();
      case 'stock': setDrawer(false); A.view = 'stock'; return draw();
      case 'tostock': setDrawer(false); A.view = 'stock'; A.flt = 'zero'; A.q = ''; return draw();
      case 'hideban': A.hide = true; return drawBanner();
      case 'goto': var i = +t.getAttribute('data-i'); A.path = i < 0 ? [] : A.path.slice(0, i + 1); return drawFloors();
      case 'tile': return tileEditor(id, false);
      case 'newtile': return tileEditor('', true);
      case 'tenter': A.path.push(ed.id); A.ed = null; closeModal(); drawFloors(); return window.scrollTo(0, 0);
      case 'tphx': ed.cover = ''; return tileEditor2();
      case 'tvis': ed.hidden = !ed.hidden; t.textContent = ed.hidden ? '👁️ Показать на сайте' : '🙈 Скрыть с сайта'; return;
      case 'tmove': call('adm_catMove', { id: ed.id, dir: +t.getAttribute('data-d') }).then(function () { return refresh(); }).then(function () { tileEditor(ed.id, false); }).catch(function (x) { toast(msg(x)); }); return;
      case 'tsave': return tileSave();
      case 'tdel': if (!confirm('Удалить плитку «' + ($('#ed-title').value) + '»? Это попадёт в черновик.')) return;
        call('adm_catDel', { id: ed.id }).then(function () { closeModal(); return refresh(); }).then(function () { A.path = A.path.filter(function (x) { return x !== ed.id; }); draw(); toast('Плитка удалена (в черновике)'); }).catch(function (x) { $('#ed-err').textContent = msg(x); }); return;
      case 'newset': A.ed = null; return setEditor('', true);
      case 'set': return setEditor(id, false);
      case 'settoggle': var p = A.shop.products.filter(function (x) { return x.id === id; })[0]; if (!p) return;
        call('adm_prodSave', { id: p.id, category: p.category, base: p.base, discount: p.discount, description: p.description, compound: p.compound || '', colors: p.colors, parts: p.parts, photos: p.photos, hit: p.hit, hidden: !p.hidden }).then(function () { return refresh(); }).then(function () { toast(p.hidden ? '👁️ Набор показан на сайте (в черновике)' : '🙈 Набор скрыт с сайта (в черновике)'); }).catch(function (x) { toast(msg(x)); }); return;
      case 'pmv': var k = +t.getAttribute('data-i'), ph = ed.photos; ph.splice(k - 1, 0, ph.splice(k, 1)[0]); return setPhotosDraw();
      case 'pdel': ed.photos.splice(+t.getAttribute('data-i'), 1); return setPhotosDraw();
      case 'col': var c = t.getAttribute('data-c'), ix = ed.colors.indexOf(c); if (ix >= 0) ed.colors.splice(ix, 1); else ed.colors.push(c); return setColorsDraw();
      case 'addcol': var nc = $('#ed-newcol').value.trim(); if (!nc) return; if (ed.colors.indexOf(nc) < 0) ed.colors.push(nc);
        if ((A.shop.colors || []).indexOf(nc) < 0) { A.shop.colors = (A.shop.colors || []).concat([nc]); call('adm_colors', { list: A.shop.colors }).catch(function () {}); }
        $('#ed-newcol').value = ''; return setColorsDraw();
      case 'padd': if (ed.parts.indexOf(id) < 0) ed.parts.push(id); $('#ed-pq').value = ''; $('#ed-pres').innerHTML = ''; return setPartsDraw();
      case 'pxdel': ed.parts = ed.parts.filter(function (x) { return x !== id; }); return setPartsDraw();
      case 'svis': ed.hidden = !ed.hidden; return setVisDraw();
      case 'shit': ed.hit = !ed.hit; return setVisDraw();
      case 'ssave': return setSave();
      case 'publish': setDrawer(false); return publishAsk(t);
      case 'pubback': A.pubOnly = null; closeModal(); return;
      case 'pubgo':
        t.disabled = true; t.textContent = '⏳ Публикуем…';
        call('adm_publish', A.pubOnly ? { only: A.pubOnly } : undefined).then(function () { var part = !!A.pubOnly; A.pubOnly = null; A.qsel = {}; closeModal(); toast(part ? '✅ Опубликовано выбранное — остальное осталось в черновике' : '✅ Опубликовано — покупатели видят новую витрину'); return refresh(); }).then(function () { return H.loadShop().then(function () { H.render(); }); }).catch(function (x) { t.disabled = false; toast(msg(x)); }); return;
      case 'dirtyq': setDrawer(false); return queueOpen();
      case 'qsel': A.qsel = A.qsel || {}; A.qsel[t.getAttribute('data-k') + ':' + id] = !!t.checked; return;
      case 'qpub': var ql = (A.queue && A.queue.items) || [], on = ql.filter(function (x) { return (A.qsel || {})[x.kind + ':' + x.id] !== false; });
        if (!on.length) return toast('Отметьте хотя бы один набор');
        if (on.length === ql.length) return publishAsk(t);
        A.pubOnly = on.map(function (x) { return x.kind + ':' + x.id; });
        modal('<h2>🚀 Опубликовать выбранные?</h2><p>Будет опубликовано: <b>' + on.length + ' из ' + ql.length + '</b>. Остальные останутся в черновике.</p><button class="btn pri" data-a="pubgo" type="button">✅ Да, опубликовать</button><button class="btn" data-a="pubback" type="button">Отмена</button>'); return;
      case 'qedit': return setEditor(id, false);
      case 'qdel': return queueDel(t.getAttribute('data-k'), id);
      case 'qadd': closeModal(); A.ed = null; return setEditor('', true);
      case 'stuse': return useModal(id);
      case 'cgcat': A.cgCat = t.getAttribute('data-c'); return catList();
      case 'stmode': A.stMode = t.getAttribute('data-m'); try { localStorage.setItem('ms_stmode', A.stMode); } catch (e0) {} var mb = $('#st-modes'); if (mb) mb.querySelectorAll('.chip').forEach(function (c) { c.classList.toggle('on', c.getAttribute('data-m') === A.stMode); }); return stockList();
      case 'stdir': A.stShut = A.stShut || {}; var dk = t.getAttribute('data-k'); A.stShut[dk] = !A.stShut[dk]; return stockList();
      case 'stmore': var mn = $('#st-menu'); if (mn) mn.hidden = !mn.hidden; return;
      case 'stcoladd': return ask('Новая колонка', [{ id: 'ed-t', label: 'Название колонки', ph: 'Например: Поставщик' }], function () {
        var nm = $('#ed-t').value.trim(); if (!nm) { $('#ed-err').textContent = 'Введите название.'; unlock($('[data-a=askok]')); return; }
        stColsSave({ cols: (A.stCols || []).concat([{ id: 'c' + rnd().slice(0, 6).replace(/[^a-z0-9]/gi, 'x'), name: nm }]) }).then(closeModal);
      });
      case 'stcoldel': var cid = t.getAttribute('data-c'); if (!confirm('Убрать колонку из Прайса? Значения в ней перестанут показываться.')) return; return void stColsSave({ cols: (A.stCols || []).filter(function (c) { return c.id !== cid; }) });
      case 'flt': A.flt = t.getAttribute('data-f'); return stockList();
      case 'adj': return stockAdj(id, +t.getAttribute('data-d'));
      case 'stqty': var r1 = qtyOf(id); return ask('Остаток: ' + esc(r1[1]), [{ id: 'ed-n', num: 1, v: r1[2], label: 'Сколько штук на складе' }], function () {
        var n = parseInt($('#ed-n').value, 10); if (isNaN(n) || n < 0) { $('#ed-err').textContent = 'Введите число от 0.'; return; }
        var prev = r1[2]; call('adm_stockAdj', { id: id, qty: n }).then(function (x) { r1[2] = x.qty; if (r1[2] > 0) r1[3] = (r1[3] || 0) & ~1; A.bdT = 0; A.deficit = x.deficit; closeModal(); stockList(); badgesLoad(); drawBanner(); stockNote(r1, prev, x); if (x.changed) refresh(); }).catch(function (er) { $('#ed-err').textContent = msg(er); });
      });
      case 'stedit': var r2 = qtyOf(id); ask('Позиция', [{ id: 'ed-t', v: r2[1], label: 'Название' }, { id: 'ed-c', num: 1, v: r2[4] || '', label: 'Себестоимость, ₸ (видите только вы)' }, { id: 'ed-p', num: 1, v: r2[5] || '', label: 'Цена, ₸' }, { id: 'ed-a', num: 1, v: r2[6], label: '% работы / сборки (пусто — по умолчанию)' }].concat(stCalcFields(r2), stExtraFields(r2)), function () {
        call('adm_stockSave', { id: id, title: $('#ed-t').value, cost: $('#ed-c').value, price: $('#ed-p').value, asm: $('#ed-a').value, extra: stExtraRead(r2) }).then(function () { r2[1] = $('#ed-t').value.trim(); r2[4] = +$('#ed-c').value || 0; r2[5] = +$('#ed-p').value || 0; r2[6] = $('#ed-a').value === '' ? '' : +$('#ed-a').value; r2[7] = JSON.stringify(stExtraRead(r2)) === '{}' ? '' : JSON.stringify(stExtraRead(r2)); closeModal(); stockList(); }).catch(function (er) { $('#ed-err').textContent = msg(er); });
      }, '<button class="btn danger" data-a="stdel" data-id="' + esc(id) + '">🗑 Удалить позицию</button>'); A.edLast = []; stMdLive({ id: 'ed-c' }); return;
      case 'stdel': if (!confirm('Удалить позицию из Книги учёта? Она отвяжется от наборов.')) return;
        call('adm_stockDel', { id: id }).then(function (x) { A.stock = A.stock.filter(function (r) { return r[0] !== id; }); A.deficit = x.deficit; closeModal(); stockList(); drawBanner(); refresh(); }).catch(function (er) { toast(msg(er)); }); return;
      case 'stnew': A.snid = rnd(); ask('Новая позиция', [{ id: 'ed-t', label: 'Название', ph: 'Например: Шар-сердце красный 45 см' }, { id: 'ed-n', num: 1, label: 'Сколько штук', v: 0 }, { id: 'ed-c', num: 1, label: 'Себестоимость, ₸' }, { id: 'ed-p', num: 1, label: 'Цена, ₸' }, { id: 'ed-a', num: 1, label: '% работы / сборки (пусто — по умолчанию)' }].concat(stCalcFields(null), [{ id: 'ed-k', label: 'Папка (тип): ' + ST_TYPES.join(' / '), ph: 'Пусто — определится по названию' }], (A.stCols || []).map(function (c) { return { id: 'ed-x-' + c.id, label: c.name }; })), function () {
        var nr = [null, $('#ed-t').value.trim(), 0, 0, 0, 0, '', ''], ex = stExtraRead(nr), exs = Object.keys(ex).length ? JSON.stringify(ex) : '';
        call('adm_stockSave', { nid: A.snid, title: $('#ed-t').value, qty: $('#ed-n').value, cost: $('#ed-c').value, price: $('#ed-p').value, asm: $('#ed-a').value, extra: ex }).then(function (x) { A.stock.push([x.id, $('#ed-t').value.trim(), Math.max(0, parseInt($('#ed-n').value, 10) || 0), (parseInt($('#ed-n').value, 10) || 0) > 0 ? 0 : 1, +$('#ed-c').value || 0, +$('#ed-p').value || 0, $('#ed-a').value === '' ? '' : +$('#ed-a').value, exs]); A.deficit = x.deficit; closeModal(); stockList(); A.bdT = 0; badgesLoad(); }).catch(function (er) { $('#ed-err').textContent = msg(er); });
      }); A.edLast = []; stMdLive({ id: 'ed-c' }); return;
      case 'stimp': return ask('Загрузить список', [{ id: 'ed-l', area: 1, label: 'Каждая позиция с новой строки: «Название; количество»', ph: 'Шар-сердце красный; 12\nЗвезда золото; 5' }], function () {
        call('adm_stockImport', { text: $('#ed-l').value }).then(function (x) { A.stock = null; return ensureStock().then(function () { closeModal(); stockList(); toast('Добавлено: ' + x.added + (x.skipped ? ', пропущено (дубли/пустые): ' + x.skipped : '')); refresh(); }); }).catch(function (er) { $('#ed-err').textContent = msg(er); });
      });
      case 'askok': if (!A.askOk) return; lock(t); A.askOk();
        [700, 2500, 7000].forEach(function (ms) { setTimeout(function () { if (!root || !t.isConnected) return; var er = $('#ed-err'); if (er && er.textContent) unlock(t); }, ms); }); return;
      case 'eye': var pi = $('#' + t.getAttribute('data-for')); if (pi) { var sh = pi.type === 'password'; pi.type = sh ? 'text' : 'password'; t.textContent = sh ? '🙈' : '👁️'; t.setAttribute('aria-label', sh ? 'Скрыть пароль' : 'Показать пароль'); } return;
      case 'astats': setDrawer(false); A.view = 'astats'; return draw();
      case 'agame': setDrawer(false); A.view = 'agame'; return draw();
      case 'anews': setDrawer(false); A.view = 'anews'; return draw();
      case 'asper': A.stPer = t.getAttribute('data-p'); return stBody();
      case 'asreset': if (!confirm('Начать новый период отсчёта? Цифры станут нулевыми, а вся история в таблице сохранится.')) return; lock(t);
        call('adm_statsReset').then(function () { toast('🔄 Новый период начат'); drawAStats(); }).catch(function (x) { unlock(t); toast(msg(x)); }); return;
      case 'agsave': return gameSave(t);
      case 'drawer': return setDrawer(true);
      case 'drclose': return setDrawer(false);
      case 'catalog': setDrawer(false); A.view = 'catalog'; return draw();
      case 'stash': case 'filters': case 'options': case 'texts': case 'seo': setDrawer(false); A.view = a; return draw();
      case 'ftag': var fk = t.getAttribute('data-k'), fv = t.getAttribute('data-v'), fa = ed.filt[fk] || (ed.filt[fk] = []), fx = fa.indexOf(fv); if (fx >= 0) fa.splice(fx, 1); else fa.push(fv); if (!fa.length) delete ed.filt[fk]; return setFiltDraw();
      case 'optcommon': ed.opts = ''; return setOptsDraw();
      case 'opttog': var oi = optIds(ed), ox = oi.indexOf(id); if (!ed.opts) oi = (A.shop.options || []).map(function (o) { return o.id; }), ox = oi.indexOf(id); if (ox >= 0) oi.splice(ox, 1); else oi.push(id); ed.opts = oi.length ? oi.join(',') : '-'; return setOptsDraw();
      case 'flnew': flHarvest(); A.fl.push({ id: '', title: 'Новая категория', icon: '🏷️', kind: 'tag', values: [] }); return drawFilters();
      case 'fldel': flHarvest(); var fq = +t.getAttribute('data-i'); if (!confirm('Удалить категорию «' + A.fl[fq].title + '»? Метки у наборов не пропадут, но фильтр исчезнет с витрины.')) return; A.fl.splice(fq, 1); return drawFilters();
      case 'flsave': flHarvest(); lock(t); call('adm_filtersSave', { filters: A.fl }).then(function (r) { A.fl = r.filters; unlock(t); toast('Фильтры сохранены.'); return refresh(); }).catch(function (er) { unlock(t); toast(msg(er)); }); return;
      case 'flreset': if (!confirm('Вернуть стандартные фильтры? Ваши категории фильтра будут заменены.')) return; call('adm_filtersSave', { reset: 1 }).then(function (r) { A.fl = r.filters; toast('Возвращены стандартные фильтры.'); return refresh(); }).catch(function (er) { toast(msg(er)); }); return;
      case 'opnew': A.onid = rnd(); return optAsk(null);
      case 'opedit': return optAsk(A.opItems.filter(function (o) { return o.id === id; })[0]);
      case 'opvis': var ov = A.opItems.filter(function (o) { return o.id === id; })[0]; call('adm_optionSave', { id: id, title: ov.title, price: ov.price, hint: ov.hint, hidden: ov.hidden ? 0 : 1 }).then(function () { return optsLoad(); }).catch(function (er) { toast(msg(er)); }); return;
      case 'opdel': var od = A.opItems.filter(function (o) { return o.id === id; })[0]; if (!confirm('Удалить опцию «' + od.title + '»? Из карточек наборов она пропадёт.')) return; call('adm_optionDel', { id: id }).then(function () { return optsLoad(); }).catch(function (er) { toast(msg(er)); }); return;
      case 'txsave': lock(t); call('adm_textsSave', { delivery: $('#tx-del').value, faq: $('#tx-faq').value, care: $('#tx-care').value, booking_card: $('#tx-book').checked ? 1 : 0 }).then(function () { unlock(t); toast('Тексты сохранены и уже на сайте.'); }).catch(function (er) { unlock(t); toast(msg(er)); }); return;
      case 'stpick': stToggle(id); return;
      case 'stdelsel': if (!A.stSel.length) return toast('Отметьте кадры.'); if (!confirm('Удалить отмеченные кадры (' + A.stSel.length + ') со склада? В канале Телеграма они останутся.')) return; call('adm_stashDel', { ids: A.stSel }).then(function () { A.stSel = []; return stashLoad(); }).catch(function (er) { toast(msg(er)); }); return;
      case 'stmake':
        if (!A.stSel.length) return toast('Отметьте кадры одного заказа.');
        var isV = function (k) { var it = A.stItems.filter(function (x) { return x.id === k; })[0]; return it && it.kind === 'video'; }, vsel = A.stSel.filter(isV), psel = A.stSel.filter(function (k) { return !isV(k); });
        if (vsel.length > 1) return toast('К набору можно привязать одно видео: оставьте отмеченным одно 🎬.');
        lock(t); Promise.all([psel.length ? call('adm_stashTake', { ids: psel }) : Promise.resolve({ photos: [] }), vsel.length ? call('adm_stashVid', { id: vsel[0] }) : Promise.resolve(null)]).then(function (rs) { A.stSel = []; unlock(t); A.ed = null; setEditor('', true, rs[0].photos.map(function (x) { return { t: x.t, f: x.f, pid: x.pid }; }), rs[1] ? rs[1].vid : ''); }).catch(function (er) { unlock(t); toast(msg(er)); }); return;
      case 'stai': return aiStart();
      case 'aimode': A.ai.mode = t.getAttribute('data-m'); document.querySelectorAll('.ai-mode').forEach(function (b) { b.classList.toggle('on', b === t); }); return;
      case 'airun': return aiRun();
      case 'aicatyes': return aiReport();
      case 'aicatno': return aiPick('Выберите раздел или подраздел одним нажатием.');
      case 'aicatset': A.ai.cat = id; return aiReport();
      case 'aiok': return aiOk(t);
      case 'aiedit': return aiEdit();
      case 'aireport': aiSync(); return aiReport();
      case 'aisave': aiSync(); aiClean(); return aiReport();
      case 'aiadd': aiSync(); A.ai.items.push({ name: '', qty: 1 }); return aiEdit();
      case 'aidel': aiSync(); A.ai.items.splice(+t.getAttribute('data-i'), 1); return aiEdit();
      case 'aicancel': A.ai = null; closeModal(); return toast('Отменено: Книга учёта не изменена.');
      case 'aicat': return aiCatalog();
      case 'airedo': return aiCatalog(id || (A.ed && A.ed.id));
      case 'cgdel': return catDelAsk(id);
      case 'cgok': return catDelGo(t);
      case 'draftmenu': setDrawer(false); return draftMenu();
      case 'dcmode': return draftPreview(t.getAttribute('data-m'), t);
      case 'dcok': return draftGo(t);
      default: return x2Click(a, t, id, e);
    }
  }
  /* ---------- v2.1.3: фильтры витрины ---------- */
  function drawFilters() {
    var m = $('.adm-main'); m.innerHTML = '<h2>🎛️ Фильтры витрины</h2><p class="muted">Названия, значки и значения можно менять. Каждое значение — с новой строки. Пустые списки на витрине скрыты. Для цены пишите «До 5 000 ₸», «5 000 – 10 000 ₸», «От 20 000 ₸».</p><div id="fl-box"><p class="muted">Загружаем…</p></div>';
    if (A.fl) return flDraw();
    call('adm_filters').then(function (r) { A.fl = r.filters; flDraw(); }).catch(function (e) { $('#fl-box').innerHTML = '<div class="err">' + esc(msg(e)) + '</div>'; });
  }
  function flDraw() {
    var el = $('#fl-box'); if (!el) return;
    el.innerHTML = A.fl.map(function (f, i) { return '<div class="box" data-fl="' + i + '"><div class="adm-row"><input class="fl-ic" value="' + esc(f.icon) + '" maxlength="4" style="max-width:64px" aria-label="Значок"><input class="fl-ti" value="' + esc(f.title) + '" maxlength="30" aria-label="Название"></div>' +
      '<textarea class="fl-va" style="min-height:120px" aria-label="Значения">' + esc(f.values.join('\n')) + '</textarea><button class="btn" data-a="fldel" data-i="' + i + '" type="button">🗑️ Удалить категорию</button></div>'; }).join('') +
      '<button class="btn ai-btn" data-a="aiblk" data-k="filters" type="button">✨ Помощь ИИ</button><button class="btn" data-a="flnew" type="button">➕ Добавить категорию фильтра</button><button class="btn pri" data-a="flsave" type="button">💾 Сохранить фильтры</button><button class="btn" data-a="flreset" type="button">↩️ Вернуть стандартные</button>';
  }
  function flHarvest() {
    document.querySelectorAll('[data-fl]').forEach(function (b) { var f = A.fl[+b.getAttribute('data-fl')]; if (!f) return; f.icon = b.querySelector('.fl-ic').value; f.title = b.querySelector('.fl-ti').value; f.values = b.querySelector('.fl-va').value.split('\n'); });
  }
  /* ---------- v2.1.3: дополнительные опции ---------- */
  function drawOptions() { $('.adm-main').innerHTML = '<h2>➕ Дополнительные опции</h2><p class="muted">Услуги к набору: название, цена и подсказка. Включённые опции видны покупателю у наборов (в карточке набора выбираете, какие показывать). Цена 0 — «без доплаты».</p><div id="op-box"><p class="muted">Загружаем…</p></div>'; optsLoad(true); }
  function optsLoad(skip) {
    return call('adm_options').then(function (r) {
      A.opItems = r.items; var el = $('#op-box'); if (!el) return;
      el.innerHTML = r.items.map(function (o) { return '<div class="box' + (o.hidden ? ' dimbox' : '') + '"><b>' + esc(o.title) + '</b> · ' + (o.price ? H.money(o.price) + ' ₸' : 'без доплаты') + (o.hint ? '<br><small class="muted">' + esc(o.hint) + '</small>' : '') +
        '<div class="adm-row"><button class="chip" data-a="opedit" data-id="' + esc(o.id) + '">✏️ Изменить</button><button class="chip" data-a="opvis" data-id="' + esc(o.id) + '">' + (o.hidden ? '👁️ Включить' : '🙈 Выключить') + '</button><button class="chip danger" data-a="opdel" data-id="' + esc(o.id) + '">🗑️</button></div></div>'; }).join('') +
        '<button class="btn ai-btn" data-a="aiblk" data-k="options" type="button">✨ Помощь ИИ</button><button class="btn pri" data-a="opnew">➕ Новая опция</button>';
      return skip ? 0 : refresh();
    }).catch(function (e) { var el = $('#op-box'); if (el) el.innerHTML = '<div class="err">' + esc(msg(e)) + '</div>'; });
  }
  function optAsk(o) {
    ask(o ? 'Опция' : 'Новая опция', [{ id: 'ed-t', label: 'Название', v: o ? o.title : '', ph: 'Например: Обработка Hi-Float' }, { id: 'ed-n', num: 1, label: 'Цена, ₸ (0 — без доплаты)', v: o ? o.price : 0 }, { id: 'ed-h', label: 'Подсказка покупателю', v: o ? o.hint : '' }], function () {
      call('adm_optionSave', { id: o ? o.id : undefined, nid: A.onid, title: $('#ed-t').value, price: $('#ed-n').value, hint: $('#ed-h').value, hidden: o ? (o.hidden ? 1 : 0) : 0 }).then(function () { closeModal(); return optsLoad(); }).catch(function (er) { var b = $('[data-a=askok]'); unlock(b); $('#ed-err').textContent = msg(er); });
    });
  }
  /* ---------- v2.1.3: тексты витрины и памятки ---------- */
  /* ---------- v2.2.12: «🚀 SEO и Продвижение» ---------- */
  function seoBase() { var d = (A.site && A.site.domain) || ''; return (d ? d.replace(/\/?$/, '/') : H.siteBase()); }
  function seoProducts() { return ((A.shop && A.shop.products) || []).filter(function (p) { return !p.hidden; }); }
  function xmlEsc(x) { return String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function seoSitemap() {
    var b = seoBase(), d = new Date().toISOString().slice(0, 10), u = [b].concat(seoProducts().map(function (p) { return b + '?item=' + encodeURIComponent(H.itemSlug(p)); }));
    return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + u.map(function (x, i) { return '  <url><loc>' + xmlEsc(x) + '</loc><lastmod>' + d + '</lastmod><priority>' + (i ? '0.7' : '1.0') + '</priority></url>'; }).join('\n') + '\n</urlset>\n';
  }
  function seoRobots() { return 'User-agent: *\nAllow: /\nDisallow: /gateway/\nSitemap: ' + seoBase() + 'sitemap.xml\n'; }
  function seoHeadSnippet() { var s0 = A.site || {}; return (s0.gsc ? '<meta name="google-site-verification" content="' + s0.gsc + '">\n' : '') + (s0.ywm ? '<meta name="yandex-verification" content="' + s0.ywm + '">\n' : ''); }
  function seoCopy(txt, ok) {
    function fb() { try { var ta = document.createElement('textarea'); ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); toast('✅ ' + ok); } catch (e) { window.prompt('Скопируйте:', txt); } }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(function () { toast('✅ ' + ok); }, fb); else fb();
  }
  function seoDownload() {
    [['sitemap.xml', seoSitemap(), 'application/xml'], ['robots.txt', seoRobots(), 'text/plain']].forEach(function (f, i) {
      setTimeout(function () { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([f[1]], { type: f[2] + ';charset=utf-8' })); a.download = f[0]; document.body.appendChild(a); a.click(); a.remove(); }, i * 400);
    });
    toast('⬇️ Скачиваются sitemap.xml и robots.txt — положите их в корень сайта (или это сделает Единый пульт при выгрузке)', 5000);
  }
  function seoTemplate(t) {   // запасной шаблон без ИИ: поисковое описание + Alt для наборов, у которых их ещё нет
    var have = (S.shop && S.shop.settings && S.shop.settings.seo_items) || {}, o = {}, n = 0;
    seoProducts().forEach(function (p) {
      if (have[p.id] && have[p.id].d) return; var c = String(p.compound || '').split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 3).join(', '), lab = /№/.test(p.title) ? p.title : p.title;
      o[p.id] = { d: (lab + ' — воздушные шары в Уральске' + (c ? ': ' + c : '') + '. ' + (p.price > 0 ? 'Цена ' + H.money(p.price) + ' ₸. ' : '') + 'Заказ в WhatsApp.').slice(0, 155), a: (lab + ' — композиция из воздушных шаров, Уральск').slice(0, 100) }; n++;
    });
    if (!n) return toast('У всех наборов SEO-описание уже есть.');
    lock(t, '⏳'); call('adm_seoSave', { items: o }).then(function (r) { unlock(t); toast('✅ Шаблон применён к наборам: ' + n + ' (всего в SEO: ' + r.n + ')'); H.loadShop(); }).catch(function (e) { unlock(t); toast(msg(e)); });
  }
  function seoSave(t) {
    var up = val('seo-up').split(/\n/).map(function (l) { var m = l.split('|'); return { title: (m[0] || '').trim(), price: parseInt(String(m[1] || '').replace(/\D/g, ''), 10) || 0 }; }).filter(function (x) { return x.title; });
    var rv = val('seo-rv').split(/\n/).map(function (l) { var m = l.split('|'); return { name: (m[0] || '').trim(), district: (m[1] || '').trim(), stars: parseInt(m[2], 10) || 5, text: m.slice(3).join('|').trim() }; }).filter(function (x) { return x.name && x.text; });
    var cfg = { addr: val('seo-addr'), place: val('seo-place'), floor: val('seo-floor'), hours: val('seo-hours'), rating: val('seo-rating'), rcount: val('seo-rcount'), gis: val('seo-gis').trim(), domain: val('seo-domain').trim(), gsc: val('seo-gsc').trim(), ywm: val('seo-ywm').trim(), upsell: up, reviews: rv };
    lock(t, '⏳ Сохраняем…'); call('adm_siteSave', { cfg: cfg }).then(function (r) { unlock(t); A.site = Object.assign(A.site || {}, r); toast('✅ Сохранено. Витрина обновится при следующем открытии.'); H.loadShop(); drawSeo(); }).catch(function (e) { unlock(t); toast(msg(e)); });
  }
  function drawSeo() {
    var m = $('.adm-main');
    if (!A.site) { m.innerHTML = '<h2>🚀 SEO и Продвижение</h2><p class="muted">⏳ Загружаю…</p>'; return call('adm_siteCfg').then(function (r) { A.site = r; if (A.view === 'seo') drawSeo(); }).catch(function (e) { m.innerHTML = '<h2>🚀 SEO и Продвижение</h2><div class="err">' + esc(msg(e)) + '</div>'; }); }
    var c = A.site, b = seoBase(), n = seoProducts().length;
    var utm = [['📷 Instagram', 'instagram'], ['🗺️ 2ГИС', '2gis'], ['🟢 WhatsApp', 'whatsapp']].map(function (x) { return '<button class="chip" data-a="seocopy" data-v="' + esc(b + '?from=' + x[1]) + '" data-ok="Ссылка для ' + x[0].slice(3) + ' скопирована" type="button">' + x[0] + '</button>'; }).join('');
    m.innerHTML = '<h2>🚀 SEO и Продвижение</h2><p class="muted">Здесь меняются адрес, график и контакты — при переезде всё обновится в 1 клик, без правки кода.</p>' +
      '<div class="box"><h3>📍 Адрес, режим, рейтинг</h3>' + fld('Улица и дом', 'seo-addr', c.addr) + fld('Место (ТЦ, ДК)', 'seo-place', c.place) + fld('Этаж', 'seo-floor', c.floor) + fld('График работы', 'seo-hours', c.hours) +
      '<div class="adm-two"><div>' + fld('Рейтинг (0–5)', 'seo-rating', c.rating) + '</div><div>' + fld('Число оценок', 'seo-rcount', c.rcount, 'number') + '</div></div>' + fld('Ссылка на 2ГИС (https://…, для кнопки маршрута)', 'seo-gis', c.gis) + fld('Адрес сайта (https://…/shar/) — для sitemap и UTM', 'seo-domain', c.domain, 'text', H.siteBase()) + '</div>' +
      '<div class="box"><h3>🔎 Коды вебмастеров</h3><p class="muted">Только значение из content (без тегов). Витрина сама вставит мета-теги в head.</p>' + fld('Google Search Console', 'seo-gsc', c.gsc) + fld('Яндекс Вебмастер', 'seo-ywm', c.ywm) + '<button class="chip" data-a="seohead" type="button">📋 Скопировать готовые теги для &lt;head&gt;</button></div>' +
      '<div class="box"><h3>🛍️ «С этим часто берут» (корзина)</h3><p class="muted">Каждая строка: Название | цена ₸ (цену можно не указывать)</p><textarea id="seo-up" rows="5">' + esc((c.upsell || []).map(function (x) { return x.title + (x.price ? ' | ' + x.price : ''); }).join('\n')) + '</textarea></div>' +
      '<div class="box"><h3>🏘️ Живые отзывы по районам Уральска</h3><p class="muted">Каждая строка: Имя | Район | Оценка 1–5 | Текст отзыва. Публикуйте только настоящие отзывы клиентов.</p><textarea id="seo-rv" rows="7">' + esc((c.reviews || []).map(function (x) { return [x.name, x.district, x.stars, x.text].join(' | '); }).join('\n')) + '</textarea></div>' +
      '<button class="btn pri" data-a="seosave" type="button">💾 Сохранить раздел</button>' +
      '<div class="box"><h3>🔗 Ссылки с метками (учёт источников в «Статистике»)</h3><div class="chips">' + utm + '</div><p class="muted">Пример: ' + esc(b + '?from=instagram') + '</p></div>' +
      '<div class="box"><h3>🗺️ sitemap.xml и robots.txt</h3><p class="muted">Наборов в карте сайта: ' + (n + 1) + '. Единый пульт при выгрузке сам кладёт эти файлы в корень.</p><div class="chips"><button class="chip" data-a="seomap" type="button">📄 sitemap.xml</button><button class="chip" data-a="seorobots" type="button">🤖 robots.txt</button><button class="chip" data-a="seodl" type="button">⬇️ Скачать оба</button></div></div>' +
      '<div class="box"><h3>⚡ SEO-паспорт и теги поиска</h3><p class="muted">Для каждой карточки проставляются «Кому» (девочке / мальчику / ребёнку / взрослому / всем), «Повод» (день рождения / выписка / юбилей / свадьба), теги, поисковое описание и Alt — по названию, описанию, составу и разделу. По этим меткам работают поиск и ИИлона, а мальчику не покажут «девочке», взрослому — детское и выписку. Вручную исправленные паспорта не затираются.</p><div class="chips adm-vstack"><button class="btn pri" data-a="seoauto" type="button">⚡ Автозаполнить SEO и теги поиска для всех карточек</button><button class="chip" data-a="seoautof" type="button">♻️ Пересчитать всё, включая ручные</button></div><div id="seo-auto-res" class="muted"></div></div>' +
      '<div class="box"><h3>✨ Авто-SEO карточек</h3><p class="muted">ИИлона пишет поисковое описание и Alt к фото для каждого набора («✨ Помощь ИИ» в карточке → «🔎 SEO-описание и Alt от ИИлоны»). Уже заполнено: ' + (c.seo_n || 0) + '.</p><button class="btn" data-a="seotpl" type="button">🧩 Заполнить шаблоном без ИИ (где пусто)</button></div>';
  }
  function drawTexts() {
    var m = $('.adm-main'); m.innerHTML = '<h2>📝 Тексты витрины и памятки</h2><p class="muted">Меняется сразу на сайте, публиковать не нужно.</p><div id="tx-box"><p class="muted">Загружаем…</p></div>';
    call('adm_texts').then(function (r) {
      $('#tx-box').innerHTML = '<label>🚚 Доставка и оплата (Уральск)</label><textarea id="tx-del" style="min-height:180px">' + esc(r.delivery) + '</textarea><label>❓ Частые вопросы</label><textarea id="tx-faq" style="min-height:220px">' + esc(r.faq) + '</textarea><label>💡 Памятка по уходу за шарами</label><textarea id="tx-care" style="min-height:220px">' + esc(r.care) + '</textarea>' +
        '<label class="chk"><input type="checkbox" id="tx-book"' + (r.booking_card ? ' checked' : '') + '> Показывать карточку «📅 Забронировать дату в Онлайн-записях» на главной и в «☰ Ещё»</label><button class="btn ai-btn" data-a="aiblk" data-k="texts" type="button">✨ Помощь ИИ</button><button class="btn pri" data-a="txsave">💾 Сохранить тексты</button>';
    }).catch(function (e) { $('#tx-box').innerHTML = '<div class="err">' + esc(msg(e)) + '</div>'; });
  }
  /* ---------- v2.1.3: склад фото / заготовки ---------- */
  function drawStash() { A.stSel = []; $('.adm-main').innerHTML = '<h2>🖼️ Склад фото и видео</h2><p class="muted">Сюда попадают снимки и видео из закрытого канала (без подписи); видео — только до 19,9 МБ, а тяжёлое бот отклонит понятным сообщением в канале. Отметьте кадры одного заказа (и при желании одно ролик 🎬) и соберите из них карточку — фото и видео сами встанут в форму нового набора. Использованные кадры убираются отсюда сами после «🚀 Опубликовать».</p>' + liveBar() + '<div id="st-box"><p class="muted">Загружаем…</p></div>'; live('stash', function () { return stashLoad().then(function () { A.bd = A.bd || {}; A.bd.stash = (A.stItems || []).length; drawDrawer(); }); }); }
  function stashLoad() {
    return call('adm_stash').then(function (r) {
      A.stItems = r.items; var el = $('#st-box'); if (!el) return;
      if (!r.items.length) { el.innerHTML = '<div class="empty">' + (r.channel ? 'Склад пуст. Отправьте фото в закрытый канал — они появятся здесь.' : 'Канал для фото не настроен.') + '</div>'; return; }
      el.innerHTML = '<div class="adm-pg" id="st-grid"></div><div class="adm-row"><span id="st-n" class="muted"></span><button class="chip" data-a="stser" type="button">🔗 Выделить серию</button></div><button class="btn pri ai-btn" data-a="stai" type="button">✨ Заполнить с помощью ИИ</button><button class="btn" data-a="stmake" type="button">🧩 Собрать в одну карточку (вручную)</button><button class="btn" data-a="stdelsel" type="button">🗑️ Удалить отмеченные</button>';
      stGrid();
    }).catch(function (e) { var el = $('#st-box'); if (el) el.innerHTML = '<div class="err">' + esc(msg(e)) + '</div>'; throw e; });
  }
  function stGrid() {
    var g = $('#st-grid'); if (!g) return;
    g.innerHTML = A.stItems.map(function (x) { var on = A.stSel.indexOf(x.id) >= 0; return '<button class="adm-pt' + (on ? ' on' : '') + '" data-a="stpick" data-id="' + esc(x.id) + '" type="button">' + (x.kind === 'video' ? '<span class="adm-vt">🎬<br>Видео' + (x.size ? '<br>' + vidMb(x.size) + ' МБ' : '') + '</span>' : thumb(x, 'adm-img')) + '<small>' + (on ? '☑️ ' : '⬜ ') + esc(String(x.created).slice(5, 16)) + '</small></button>'; }).join('');
    var n = $('#st-n'); if (n) n.textContent = 'Отмечено: ' + A.stSel.length + ' из ' + A.stItems.length; H.hydrate();
  }
  function stToggle(id) {
    var it = A.stItems.filter(function (x) { return x.id === id; })[0]; if (!it) return;
    var k = A.stSel.indexOf(id); if (k < 0) A.stSel.push(id); else A.stSel.splice(k, 1);   // v2.2.3: тап отмечает/снимает строго ОДИН кадр; серию целиком — кнопкой «Выделить серию»
    stGrid();
  }
  /* ---------- v2.2.0: «✨ Заполнить с помощью ИИ» (Склад фото) и «🤖 Заполнить по каталогу (ИИ)» (Книга учёта) ----------
     ИИ только предлагает. В таблицу и в Книгу учёта что-либо попадает после «✅ Подтвердить»; цена в ИИ не уходит. */
  function aiNorm(s) { return String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9]+/g, ' ').trim(); }
  function catPath(id) { var by = {}, a = [], c, k = 0; cats().forEach(function (x) { by[x.id] = x; }); c = by[id]; while (c && k++ < 8) { a.unshift((c.emoji ? c.emoji + ' ' : '') + c.title); c = c.parent ? by[c.parent] : null; } return a.join(' › '); }
  function catOk(id) { return cats().some(function (c) { return c.id === id && !c.booking; }); }
  var TEXTURES = ['Пастель', 'Макарунс', 'Хром', 'Кристалл', 'Ретро', 'Металлик'];
  function notesBlock(v) {   // v2.2.12: поле правок и быстрые чипсы фактур
    return '<label>✍️ Правки и обязательные детали для ИИ</label><textarea id="ai-notes" maxlength="500" rows="3" placeholder="Например: добавь хромовое золото, упомяни фотозону, пастель + макарунс">' + esc(v || '') + '</textarea><div class="chips">' + TEXTURES.map(function (x) { return '<button class="chip" data-a="nchip" data-v="' + x + '" type="button">+ ' + x + '</button>'; }).join('') + '</div>';
  }
  function aiBusy(txt) { modal('<h2>⏳ ' + esc(txt) + '</h2><p class="muted">Обычно 10–30 секунд. Не закрывайте окно.</p>'); }
  function aiFail(e) { modal('<h2>⚠️ ИИ не справился</h2><div class="adm-err" style="display:block">' + esc(msg(e)) + '</div><p class="muted">Ничего не записано.</p><button class="btn" data-a="mclose">Закрыть</button>'); }
  function aiStart() {
    if (!A.stSel.length) return toast('Отметьте 1, 2, 3 или больше кадров одной композиции.');
    A.ai = { kind: 'set', ids: A.stSel.slice(), mode: 'stock', price: '', nid: rnd() };
    modal('<h2>✨ Заполнить с помощью ИИ</h2><p class="muted">Ракурсов: ' + A.stSel.length + '. ИИ разберёт фото и предложит описание, состав, метки и раздел. Цену ИИ не видит и не меняет.</p>' +
      '<label>Цена набора, ₸ <b>(обязательно)</b></label><input id="ai-price" type="number" inputmode="numeric" min="1" placeholder="Например: 25000">' + notesBlock('') +
      '<label>Режим учёта склада</label><div class="ai-modes"><button class="chip ai-mode on" data-a="aimode" data-m="stock" type="button">📦 Набор в наличии (прибавить шары в Книгу учёта)</button><button class="chip ai-mode" data-a="aimode" data-m="none" type="button">🚫 Только на витрину — не добавлять в Книгу учёта</button><button class="chip ai-mode" data-a="aimode" data-m="order" type="button">📸 Фото с заказа (добавить позиции в Книгу учёта с остатком 0, без прибавления)</button></div>' +
      '<div id="ed-err" class="adm-err"></div><button class="btn pri ai-btn" data-a="airun" type="button">✨ Запустить ИИ</button><button class="btn" data-a="mclose" type="button">Отмена</button>');
  }
  function aiRun() {
    var pr = parseInt($('#ai-price').value, 10);
    if (!(pr > 0)) { $('#ed-err').textContent = 'Укажите цену набора в тенге — это обязательное поле.'; return; }
    A.ai.price = pr; A.ai.notes = val('ai-notes').trim().slice(0, 500); aiBusy('ИИлона разбирает фото…');
    call('adm_aiStash', { ids: A.ai.ids, notes: A.ai.notes }).then(function (r) {
      A.ai.res = r; A.ai.items = (r.items || []).map(function (x) { return { name: x.name, qty: x.qty }; }); A.ai.cat = catOk(r.category_id) ? r.category_id : '';
      if (A.ai.cat) aiCatStep(); else aiPick('ИИ не смог уверенно определить раздел — выберите его сами.');
    }).catch(aiFail);
  }
  function aiRedo() {   // «🔄 Пересобрать всё заново»: описание, состав, метки, раздел — с учётом правок; цена остаётся прежней
    A.ai.notes = val('ai-notes').trim().slice(0, 500); aiBusy('ИИлона пересобирает набор…');
    call('adm_aiStash', { ids: A.ai.ids, notes: A.ai.notes }).then(function (r) {
      var keep = A.ai.cat; A.ai.res = r; A.ai.items = (r.items || []).map(function (x) { return { name: x.name, qty: x.qty }; }); if (!catOk(keep)) keep = catOk(r.category_id) ? r.category_id : ''; A.ai.cat = keep;
      if (A.ai.cat) aiReport(); else aiPick('Выберите раздел.');
    }).catch(aiFail);
  }
  function aiDescOnly() {   // «✨ Переписать только описание»: состав и цена не меняются
    A.ai.notes = val('ai-notes').trim().slice(0, 500); aiBusy('ИИлона переписывает описание…');
    call('adm_aiStash', { ids: A.ai.ids, notes: A.ai.notes, only: 'desc' }).then(function (r) { A.ai.res.description = r.description || A.ai.res.description; aiReport(); }).catch(aiFail);
  }
  function aiCatStep() {
    modal('<h2>📂 Проверьте раздел</h2><p>ИИ считает, что этот набор относится к разделу:</p><p class="ai-cat">' + esc(catPath(A.ai.cat)) + '</p><p>Верно?</p>' +
      '<button class="btn pri" data-a="aicatyes" type="button">✅ Да, верно</button><button class="btn" data-a="aicatno" type="button">❌ Нет, выбрать другой</button>');
  }
  function aiPick(note) {   // окно строится из реально существующих разделов и подразделов сайта
    var kids = {}; cats().forEach(function (c) { if (c.booking) return; (kids[c.parent || ''] = kids[c.parent || ''] || []).push(c); });
    function walk(pid, d) { return (kids[pid] || []).map(function (c) { return '<button class="adm-pr ai-pick" style="padding-left:' + (12 + d * 18) + 'px" data-a="aicatset" data-id="' + esc(c.id) + '" type="button"><span>' + esc((c.emoji ? c.emoji + ' ' : '') + c.title) + '</span></button>' + (d < 8 ? walk(c.id, d + 1) : ''); }).join(''); }
    var h = walk('', 0);
    modal('<h2>📂 Выберите раздел</h2>' + (note ? '<p class="muted">' + esc(note) + '</p>' : '') + (h || '<p class="muted">Разделов пока нет.</p>') + '<button class="btn" data-a="mclose" type="button">Отмена</button>');
  }
  function aiLookup(name) { var k = aiNorm(name), r = (A.stock || []).filter(function (x) { return aiNorm(x[1]) === k; })[0]; return r || null; }
  function aiSync() {   // забрать правки из окна «Исправить»
    var ns = document.querySelectorAll('.ai-n'), qs = document.querySelectorAll('.ai-q'); if (!ns.length) return;
    A.ai.items = Array.prototype.map.call(ns, function (n, i) { return { name: n.value, qty: qs[i] ? qs[i].value : 1 }; });
  }
  function aiClean() {   // пустые строки — долой, одинаковые названия объединяются (без дублей)
    var out = [], idx = {};
    (A.ai.items || []).forEach(function (x) {
      var n = String(x.name || '').replace(/\s+/g, ' ').trim(), k = aiNorm(n), q = Math.max(1, Math.min(9999, parseInt(x.qty, 10) || 1)); if (n.length < 2 || !k) return;
      if (idx[k] !== undefined) { var o = out[idx[k]]; o.qty = A.ai.kind === 'book' ? Math.max(o.qty, q) : o.qty + q; return; } idx[k] = out.length; out.push({ name: n, qty: q });
    });
    A.ai.items = out; return out;
  }
  function aiReport() {
    var a = A.ai, set = a.kind === 'set', stockMode = set && a.mode === 'stock', items = aiClean(); if (set && a.mode === 'none') items = [];
    ensureStock().then(function () {
      var list = items.map(function (x) {
        var r = aiLookup(x.name), note = r ? ' <span class="muted">(уже в Книге: ' + r[2] + ' шт' + (stockMode ? ' → станет ' + Math.min(99999, r[2] + x.qty) : ', не меняется') + ')</span>' : ' <span class="muted">(новая позиция' + (stockMode ? '' : ', остаток 0') + ')</span>';
        return '<li><b>' + esc(x.name) + '</b> — ' + x.qty + ' шт.' + note + '</li>';
      }).join('');
      var head = set ? '<p class="muted">Набор №' + esc(a.res.set_no) + ' · ' + esc(catPath(a.cat)) + ' · ' + H.money(a.price) + ' ₸ · ' + (a.mode === 'none' ? '🚫 только на витрину: Книга учёта не меняется' : stockMode ? '📦 в наличии: штуки ПРИБАВЯТСЯ' : '📸 фото с заказа: новые позиции с остатком 0') + '</p>' + (a.res.description ? '<p class="ai-desc">' + esc(a.res.description) + '</p>' : '')
        : '<p class="muted"><b>Разобрано наборов: ' + (a.done || 0) + ' из ' + (a.total || 0) + '</b> · в этом пакете: ' + (a.cards || 0) + ' (по 15 за раз). Подтверждённые наборы получат значок «📒 В учёте» и привяжутся к найденным позициям.</p><p class="muted">Карточек в пакете: ' + (a.cards || 0) + (a.truncated ? ' (список очень длинный — разобрана только часть, повторите позже)' : '') + '. Новые позиции получат остаток 0, к карточкам они не привязываются (наборы не скроются сами).</p>';
      modal('<h2>🧾 Отчёт ИИ</h2>' + head + (items.length ? '<p><b>Добавить в Книгу учёта:</b></p><ul class="ai-list">' + list + '</ul><p><b>Вы подтверждаете?</b></p>' : '<p class="muted">Штучных позиций нет — в Книгу учёта ничего не добавится.</p>') +
        (set ? notesBlock(a.notes) + '<button class="btn" data-a="ai2redo" type="button">🔄 Пересобрать всё заново</button><button class="btn" data-a="ai2desc" type="button">✨ Переписать только описание</button>' : '') + '<div id="ed-err" class="adm-err"></div><button class="btn pri" data-a="aiok" type="button">✅ Подтвердить</button><button class="btn" data-a="aiedit" type="button">✏️ Исправить</button><button class="btn" data-a="aicancel" type="button">🚫 Отмена</button>');
    }).catch(aiFail);
  }
  function aiEdit() {
    var set = A.ai.kind === 'set';
    modal('<h2>✏️ Исправить список</h2><p class="muted">Название, ' + (set ? 'количество штук в наборе' : 'штук в наборе') + '. Строку можно удалить (✕) или добавить.</p><div id="ai-rows">' + (A.ai.items.length ? A.ai.items.map(function (x, i) {
      return '<div class="adm-row ai-row"><input class="ai-n" value="' + esc(x.name) + '" placeholder="Название" maxlength="80"><input class="ai-q" type="number" inputmode="numeric" min="1" value="' + esc(x.qty) + '"><button class="chip" data-a="aidel" data-i="' + i + '" type="button">✕</button></div>';
    }).join('') : '<p class="muted">Список пуст.</p>') + '</div><button class="chip" data-a="aiadd" type="button">➕ Добавить строку</button>' +
      '<div id="ed-err" class="adm-err"></div><button class="btn pri" data-a="aisave" type="button">💾 Сохранить</button><button class="btn" data-a="aireport" type="button">← К отчёту</button>');
  }
  function aiOk(t) {
    var a = A.ai; lock(t, '⏳ Записываем…');
    var done = function (r) { A.stock = null; A.ai = null; return refresh().then(function () { return r; }); };
    if (a.kind === 'set') {
      call('adm_aiSetSave', { nid: a.nid, ids: a.ids, price: a.price, mode: a.mode || 'none', category: a.cat, description: a.res.description, extra: a.res.extra, filt: a.res.filt, items: aiClean() }).then(done).then(function (r) {
        modal('<h2>✅ Готово</h2><p>«' + esc(r.title) + '» сохранён как <b>ЧЕРНОВИК</b> (🙈 скрыт с сайта) в разделе «' + esc(catPath(a.cat)) + '», фото: ' + (r.photos || 0) + '.</p>' +
          '<p>Книга учёта: новых позиций ' + (r.created || 0) + (a.mode === 'stock' ? ', прибавлено к существующим ' + (r.bumped || 0) : ', существующих не тронуто ' + (r.kept || 0)) + '; к карточке привязано позиций: ' + (r.linked || 0) + '.</p>' +
          '<p class="muted">Чтобы покупатели увидели набор, откройте «☰ Меню админа» и нажмите «🚀 Опубликовать изменения».</p><button class="btn pri" data-a="mclose" type="button">Закрыть</button>');
      }).catch(function (e) { unlock(t); $('#ed-err').textContent = msg(e); });
    } else {
      call('adm_aiBookSave', { items: aiClean(), pids: a.pids || [] }).then(done).then(function (r) {
        modal('<h2>✅ Готово</h2><p>В Книгу учёта добавлено новых позиций: ' + (r.created || 0) + (r.kept ? ' (уже были: ' + r.kept + ')' : '') + '. Остаток новых — 0: впишите реальный.</p><button class="btn pri" data-a="mclose" type="button">Закрыть</button>');
      }).catch(function (e) { unlock(t); $('#ed-err').textContent = msg(e); });
    }
  }
  function aiCatalog(redo) {
    A.ai = { kind: 'book', mode: 'order' }; aiBusy(redo ? 'ИИ заново разбирает набор…' : 'ИИ разбирает следующие 15 наборов…');
    call('adm_aiCatalog', redo ? { redo: redo } : {}).then(function (r) {
      var ai = A.ai; ai.items = (r.items || []).map(function (x) { return { name: x.name, qty: x.qty }; }); ai.cards = r.cards; ai.truncated = r.truncated; ai.pids = r.pids || []; ai.done = r.done; ai.total = r.total;
      if (!ai.pids.length) { modal('<h2>🤖 Разбор каталога</h2><p>✅ Все наборы разобраны: <b>' + (r.done || 0) + ' из ' + (r.total || 0) + '</b>.</p><button class="btn" data-a="mclose" type="button">Закрыть</button>'); A.ai = null; return; }
      if (!ai.items.length) { var pids = ai.pids; A.ai = null; call('adm_aiBookSave', { items: [], pids: pids }).then(function () { A.stock = null; modal('<h2>🤖 Разбор каталога</h2><p>В этом пакете штучных позиций не найдено — наборы отмечены «📒 В учёте». Нажмите «🤖 Разобрать» ещё раз для следующих.</p><button class="btn" data-a="mclose" type="button">Закрыть</button>'); }).catch(aiFail); return; }
      aiReport();
    }).catch(aiFail);
  }
  function tileEditor2() { var e = A.ed, ti = $('#ed-title').value, em = $('#ed-emoji').value; tileEditor(e.id, e.isNew); $('#ed-title').value = ti; $('#ed-emoji').value = em; A.ed.cover = ''; $('#adm-tpv').innerHTML = tilePrev(); }


  /* ================= v2.2.4 ================= */
  function stFind(id, btn) {
    btn.disabled = true; var r0 = qtyOf(id);
    call('adm_stockFind', { id: id }).then(function (r) {
      btn.disabled = false; var it = r.items || [];
      modal('<h2>🔗 Найти в наборах</h2><p class="muted">«' + esc(r0 ? r0[1] : '') + '» — совпадения по названию и составу. Отметьте наборы и привяжите.</p>' + (it.length ? '<div class="stf-list">' + it.map(function (x) { return '<label class="stf-it"><input type="checkbox" class="stf-ck" value="' + esc(x.id) + '"' + (x.score >= 2 ? ' checked' : '') + '><span class="mv-ph" style="width:48px;height:48px">' + photoBox(x.t, '🎈', 'adm-pic') + '</span><b>' + esc(x.title) + '</b></label>'; }).join('') + '</div><button class="btn pri" data-a="stlink" data-id="' + esc(id) + '" type="button">🔗 Привязать выбранные</button>' : '<p>Совпадений в каталоге не найдено.</p>') + '<button class="btn" data-a="mclose" type="button">Закрыть</button>'); H.hydrate();
    }).catch(function (e) { btn.disabled = false; toast(msg(e)); });
  }
  function stLink(t) {
    var id = t.getAttribute('data-id'), ids = []; document.querySelectorAll('.stf-ck').forEach(function (c) { if (c.checked) ids.push(c.value); });
    if (!ids.length) return toast('Отметьте хотя бы один набор');
    lock(t, '⏳ Привязываю…');
    call('adm_stockLink', { id: id, ids: ids }).then(function (r) {
      A.stockUse = A.stockUse || {}; A.stockUse[id] = (r.sets || []).map(function (x) { return x.id; });
      ids.forEach(function (pid) { var p = A.shop.products.filter(function (x) { return x.id === pid; })[0]; if (p && Array.isArray(p.parts) && p.parts.indexOf(id) < 0) p.parts.push(id); });
      closeModal(); stockList(); toast('✅ Привязано наборов: ' + ids.length + ' — не забудьте «🚀 Опубликовать»', 5000);
    }).catch(function (e) { unlock(t); toast(msg(e)); });
  }
  function useBadge(id) { var n = ((A.stockUse || {})[id] || []).length; return n ? '<button class="adm-use" data-a="stuse" data-id="' + esc(id) + '" type="button">🎈 ' + (n === 1 ? 'В 1 наборе' : 'В ' + n + ' наборах') + '</button>' : '<button class="adm-use find" data-a="stfind" data-id="' + esc(id) + '" type="button">🔗 Найти в наборах</button>'; }
  function miniCard(p, mode) {   // p: {id,title,price,t,hidden,book}
    return '<div class="mv-c' + (p.hidden ? ' off' : '') + '" data-id="' + esc(p.id) + '"><span class="mv-ph">' + photoBox(p.t, '🎈', 'adm-pic') + (p.book ? '<i class="mv-b">📒 В учёте</i>' : '') + '</span><b>' + esc(p.title) + '</b><span>' + (p.price > 0 ? H.money(p.price) + ' ₸' : 'по запросу') + '</span>' +
      (mode === 'view' ? '' : '<div class="adm-row"><button class="chip" data-a="aihelp" data-id="' + esc(p.id) + '" type="button">✨ ИИ</button><button class="chip" data-a="set" data-id="' + esc(p.id) + '" type="button">✏️ Изменить</button><button class="chip danger" data-a="cgdel" data-id="' + esc(p.id) + '" type="button" aria-label="Удалить">🗑️</button></div>') + '</div>';
  }
  function useModal(id) {
    var ids = (A.stockUse || {})[id] || [], r = qtyOf(id), sets = ids.map(function (i) { var p = A.shop.products.filter(function (x) { return x.id === i; })[0]; if (!p) return null; var ph = p.photos && p.photos[0]; return { id: p.id, title: p.title, price: p.price, t: ph && ph.t, hidden: p.hidden }; }).filter(Boolean);
    modal('<h2>🎈 ' + esc(r ? r[1] : 'Позиция') + '</h2><p class="muted">Наборы, где используется позиция: ' + sets.length + '</p><div class="mv-grid">' + sets.map(function (s) { return '<button class="mv-open" data-a="set" data-id="' + esc(s.id) + '" type="button">' + miniCard(s, 'view') + '</button>'; }).join('') + '</div>'); H.hydrate();
  }
  function catList() {
    var el = $('#cg-list'); if (!el || !A.cg) return;
    var q = (($('#cg-q') || {}).value || '').trim().toLowerCase(), num = /^№?\s*(\d+)$/.exec(q), qs = q.replace(/^№\s*/, ''), cats = {}, fc = A.cgCat || '';
    A.cg.forEach(function (x) { var k = x.cat || '—'; cats[k] = (cats[k] || 0) + 1; });
    var ls = A.cg.filter(function (x) { if (fc && (x.cat || '—') !== fc && String(x.cat || '—').indexOf(fc + ' › ') !== 0) return false; if (!q) return true; if (num) return x.no === +num[1]; return (x.title + ' ' + x.cat + ' №' + x.no).toLowerCase().indexOf(qs) >= 0; });
    var cnt = {}, kids = {}; Object.keys(cats).forEach(function (k) { var parts = k.split(' › '), pre = '', par = ''; parts.forEach(function (pt, i) { pre = i ? pre + ' › ' + pt : pt; cnt[pre] = (cnt[pre] || 0) + cats[k]; (kids[par] = kids[par] || {})[pre] = 1; par = pre; }); });
    A.cgOpen = A.cgOpen || {};
    function node(k, d) { var ch = Object.keys(kids[k] || {}).sort(), has = ch.length > 0, open = !!A.cgOpen[k], name = k.split(' › ').pop();
      return '<button class="cg-nd' + (fc === k ? ' on' : '') + '" style="padding-left:' + (8 + d * 18) + 'px" data-p="' + esc(k) + '" type="button"><i>' + (has ? (open ? '▼' : '▶') : '') + '</i><span>' + (has ? '' : '') + esc(name) + '</span><b>' + cnt[k] + '</b></button>' + (has && open ? ch.map(function (c) { return node(c, d + 1); }).join('') : ''); }
    el.innerHTML = '<div class="cg-tree"><button class="cg-nd' + (fc ? '' : ' on') + '" data-p="" type="button"><i>🏠</i><span>Все категории</span><b>' + A.cg.length + '</b></button>' + Object.keys(kids['']  || {}).sort().map(function (k) { return node(k, 0); }).join('') + '</div>' +
      (ls.length ? '<div class="mv-grid">' + ls.slice(0, 120).map(function (x) { return miniCard(x); }).join('') + '</div>' + (ls.length > 120 ? '<p class="muted">Показано 120 из ' + ls.length + ' — уточните поиск.</p>' : '') : '<p class="muted">' + (A.cg.length ? 'Ничего не найдено.' : 'Опубликованных наборов пока нет.') + '</p>');
    el.querySelectorAll('.cg-nd').forEach(function (n) { n.onclick = function () { var k = n.getAttribute('data-p'); if (!k) { A.cgCat = ''; A.cgOpen = {}; return catList(); } var hasKids = !!n.querySelector('i').textContent.trim(); if (hasKids && A.cgOpen[k] && A.cgCat === k) { delete A.cgOpen[k]; Object.keys(A.cgOpen).forEach(function (z) { if (z.indexOf(k + ' › ') === 0) delete A.cgOpen[z]; }); } else if (hasKids) A.cgOpen[k] = 1; A.cgCat = k; catList(); }; });
    H.hydrate();
  }
  function queueOpen() {
    modal('<h2>📋 Очередь неопубликованных правок</h2><div id="q-body"><p class="muted">⏳ Загружаю…</p></div>');
    call('adm_queue').then(function (r) { A.queue = r; queueDraw(); }).catch(function (x) { var b = $('#q-body'); if (b) b.innerHTML = '<div class="err">' + esc(msg(x)) + '</div>'; });
  }
  function queueDraw() {
    var b = $('#q-body'); if (!b || !A.queue) return; A.qsel = A.qsel || {}; A.qn = A.queue.items.length; var r = A.queue, OPS = { 'new': '🆕 Новый', edit: '✏️ Изменён', del: '🗑️ Удалён' };
    b.innerHTML = (r.items.length ? r.items.map(function (x) {
      return '<div class="box q-it"><label class="q-ck"><input type="checkbox" data-a="qsel" data-k="' + x.kind + '" data-id="' + esc(x.id) + '"' + (A.qsel[x.kind + ':' + x.id] === false ? '' : ' checked') + '></label><div class="q-ph"' + (x.ph ? ' data-fid="' + esc(x.ph) + '"' : '') + '>' + (x.ph ? '' : (x.kind === 'c' ? '🗂️' : '🎈')) + '</div><div class="q-bd"><b>' + (x.kind === 'c' ? '🗂️ ' : '🎈 ') + esc(x.title) + '</b> · ' + OPS[x.op] + (x.what.length ? '<div class="muted">Что: ' + esc(x.what.join(', ')) + '</div>' : '') +
        '<div class="adm-row">' + (x.op !== 'del' && x.kind === 'p' ? '<button class="chip" data-a="qedit" data-id="' + esc(x.id) + '" type="button">✏️ Редактировать / дополнить</button>' : '') + '<button class="chip danger" data-a="qdel" data-k="' + x.kind + '" data-id="' + esc(x.id) + '" type="button">🗑️ Удалить из очереди</button></div></div></div>';
    }).join('') : '<p class="muted">Правок по наборам и разделам нет.</p>') +
      (r.counter > r.items.length ? '<p class="muted">Есть и другие правки (фильтры, тексты, настройки): ' + (r.counter - r.items.length) + '.</p>' : '') +
      '<button class="btn" data-a="qadd" type="button">➕ Добавить ещё</button><button class="btn pri" data-a="qpub" type="button">🚀 Опубликовать выбранные</button><button class="btn" data-a="publish" type="button">🚀 Опубликовать всё</button><small class="muted">Снимите галочку с недоделанного набора — он останется в черновике и на витрину не попадёт.</small>';
    H.hydrate();
  }
  function queueDel(k, id) {
    if (!confirm('Отменить эту правку и вернуть опубликованную версию?')) return;
    call('adm_queueRevert', { kind: k, id: id }).then(function () { return refresh(); }).then(function () { return call('adm_queue'); }).then(function (r) { A.queue = r; queueDraw(); }).catch(function (x) { toast(msg(x)); });
  }
  function publishAsk(t) {
    A.pubOnly = null;
    modal('<h2>🚀 Опубликовать изменения на живом сайте?</h2><p>Будет опубликовано правок: <b>' + (A.dirty || 0) + ' шт.</b></p><button class="btn pri" data-a="pubgo" type="button">✅ Да, опубликовать</button><button class="btn" data-a="pubback" type="button">← Вернуться и проверить</button>');
  }

  /* ================= v2.2.1 ================= */
  function bdg(n, cls) { return n > 0 ? '<i class="bdg ' + (cls || 'warn') + '">' + (n > 99 ? '99+' : n) + '</i>' : ''; }
  function bdgFor(k) { var b = (A && A.bd) || {}; return k === 'stock' ? bdg(b.book, 'warn') : k === 'stash' ? bdg(b.stash, 'teal') : k === 'crm' ? bdg((b.cli || 0) + (b.req || 0) + (b.cal || 0), 'warn') : ''; }
  function isLow(r) { return r[2] > 0 && r[2] < 5 && !(r[3] & 3); }
  function siteUrl() { return (location.origin + location.pathname).replace(/[^\/]*$/, ''); }
  function num(v) { return Math.max(0, Math.round(+String(v || 0).replace(/\s/g, '')) || 0); }
  function val(id) { var e = $('#' + id); return e ? e.value : ''; }
  function fld(lbl, id, v, type, ph) { return '<label>' + lbl + '</label><input id="' + id + '" type="' + (type || 'text') + '" value="' + esc(v === undefined || v === null ? '' : v) + '"' + (ph ? ' placeholder="' + esc(ph) + '"' : '') + (type === 'number' ? ' inputmode="numeric" min="0"' : '') + '>'; }
  function sel(lbl, id, opts, cur) { return '<label>' + lbl + '</label><select id="' + id + '">' + opts.map(function (o) { var v = Array.isArray(o) ? o[0] : o, t = Array.isArray(o) ? o[1] : o; return '<option value="' + esc(v) + '"' + (String(v) === String(cur) ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('') + '</select>'; }
  function info(t, bad) { return '<div class="adm-err" style="display:block;' + (bad ? '' : 'background:#e8f5e9;color:#1b5e20;') + '">' + t + '</div>'; }

  /* ---- 🔄 Обновить + индикатор связи с автоповтором ---- */
  function liveBar() { return ''; }   // v2.2.3: единая панель «🔄 Обновить + 🟢 В сети» живёт в шапке админки (draw), внутри разделов её нет
  function lvAll() {
    var v = A.view;
    live(v, function () {
      return Promise.all([baseLoad(), v === 'crm' ? crmLoad() : v === 'stash' ? stashLoad() : v === 'stock' ? (A.stock = null, ensureStock().then(function () { if (A.view === 'stock') stockList(); })) : Promise.resolve()]).then(function () {
        if (!A) return; if (v === 'crm' || v === 'stash' || v === 'stock') { drawDrawer(); drawBanner(); } else draw(); badgesLoad(true);
      });
    });
  }
  function liveSet(ok, txt) { if (A) { A.lvOk = ok; A.lvTxt = txt; } var el = $('#lv-s'); if (el) { el.className = 'lv ' + (ok ? 'ok' : 'bad'); el.textContent = !ok ? '🔴 Нет связи' : (/обновл|провер/i.test(txt || '') ? '🟡 Проверка' : '🟢 В сети'); } }
  function live(view, fn) {
    clearTimeout(A.lvT); A.lvFn = fn; A.lvV = view; var n = 0;
    (function go() {
      if (!A || A.view !== view) return; liveSet(true, 'обновляю…');
      fn().then(function () { liveSet(true, new Date().toTimeString().slice(0, 5)); }).catch(function (e) {
        if (e && e.code === 'adm_auth') return; liveSet(false, 'повтор через 6 с'); if (++n < 30) A.lvT = setTimeout(go, 6000);
      });
    })();
  }
  window.addEventListener('online', function () { if (A && A.shop) lvAll(); });

  /* ---- маячки ---- */
  function daysTo(ds, today) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(ds || '')); if (!m) return { n: 999, nd: '' };
    var t = new Date(today + 'T00:00:00'), y = t.getFullYear(), d = new Date(y, +m[2] - 1, +m[3]); if (d < t) d = new Date(y + 1, +m[2] - 1, +m[3]);
    var p = function (x) { return ('0' + x).slice(-2); }; return { n: Math.round((d - t) / 864e5), nd: d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) };
  }
  function occList(d) {
    var out = []; d.clients.forEach(function (c) { var occ = []; try { occ = JSON.parse(c.occ || '[]'); } catch (e) {} (Array.isArray(occ) ? occ : []).forEach(function (o) { var x = daysTo(o.date, d.today); out.push({ c: c, o: o, n: x.n, nd: x.nd }); }); });
    return out.sort(function (a, b) { return a.n - b.n; });
  }
  function ackd(x) { var m = H.ls('crm_ack') || {}; return m[x.o.id] === x.nd; }
  function stKind(d, name) { var s = d.cfg.statuses.filter(function (x) { return x.name === name; })[0]; return s ? s.kind : 'open'; }
  function crmCounts(d) {
    var first = d.cfg.statuses[0].name;
    return { req: d.orders.filter(function (o) { return o.status === first; }).length, cal: d.orders.filter(function (o) { return o.date === d.today && stKind(d, o.status) === 'open'; }).length, cli: occList(d).filter(function (x) { return x.n <= 7 && !ackd(x); }).length };
  }
  function badgesLoad(force) {
    if (!A) return Promise.resolve(); if (!force && A.bdT && Date.now() - A.bdT < 20000) return Promise.resolve(); A.bdT = Date.now(); A.bd = A.bd || { cli: 0, req: 0, cal: 0, book: 0, stash: 0 };
    var a = call('adm_crmList').then(function (r) { A.crm = A.crm || { tab: 'req' }; A.crm.d = r; var c = crmCounts(r); A.bd.cli = c.cli; A.bd.req = c.req; A.bd.cal = c.cal; }).catch(function () {});
    var b = call('adm_stash').then(function (r) { A.bd.stash = (r.items || []).length; }).catch(function () {});
    var c = ensureStock().then(function () { A.bd.book = A.stock.filter(isLow).length; }).catch(function () {});
    return Promise.all([a, b, c]).then(function () { if (!A) return; drawDrawer(); if (A.view === 'crm') drawCrmTabs(); if (A.view === 'stock' && A.stock) stockList(); });
  }

  /* ---- 📊 CRM и Финансы ---- */
  var CTABS = [['req', '📋 Заявки'], ['cli', '👥 Клиенты и праздники'], ['cal', '🚚 Календарь доставок'], ['prof', '💰 Прибыль'], ['exp', '📉 Расходы']];
  function drawCrm() {
    A.crm = A.crm || { tab: 'req' };
    $('.adm-main').innerHTML = '<h2>📊 CRM и Финансы</h2>' + liveBar() + '<div class="adm-ctabs" id="cr-tabs"></div><div id="cr-body"><p class="muted">⏳ Загружаю…</p></div>';
    drawCrmTabs(); if (A.crm.d) drawCrmBody();
    live('crm', crmLoad);
  }
  function crmLoad() { return call('adm_crmList').then(function (r) { A.crm.d = r; var c = crmCounts(r); A.bd = A.bd || {}; A.bd.cli = c.cli; A.bd.req = c.req; A.bd.cal = c.cal; if (A.view === 'crm') { drawCrmTabs(); drawCrmBody(); } drawDrawer(); }); }
  function drawCrmTabs() {
    var el = $('#cr-tabs'); if (!el) return; var c = A.crm.d ? crmCounts(A.crm.d) : { req: 0, cli: 0, cal: 0 }, bm = { req: [c.req, 'warn'], cli: [c.cli, 'warn'], cal: [c.cal, 'teal'] };
    el.innerHTML = CTABS.map(function (t) { var b = bm[t[0]]; return '<button class="chip adm-ct' + (A.crm.tab === t[0] ? ' on' : '') + '" data-a="ctab" data-id="' + t[0] + '" type="button">' + t[1] + (b ? bdg(b[0], b[1]) : '') + '</button>'; }).join('');
  }
  function drawCrmBody() {
    var d = A.crm.d, el = $('#cr-body'); if (!el || !d) return; var t = A.crm.tab;
    el.innerHTML = t === 'req' ? crmReq(d) : t === 'cli' ? crmCli(d) : t === 'cal' ? crmCal(d) : t === 'prof' ? crmProf(d) : crmExp(d);
  }
  function money(n) { return H.money(n) + ' ₸'; }
  function orderCard(o, d, full) {
    var k = stKind(d, o.status);
    return '<div class="box crm-o ' + k + '"><div class="adm-row"><b>' + esc(o.id) + ' · ' + esc(o.name) + '</b><span class="crm-st">' + esc(o.status) + '</span></div>' +
      '<div class="muted">📞 ' + esc(o.phone) + ' · ' + esc(o.kind) + (o.date ? ' · 📅 ' + esc(o.date) + ' ' + esc(o.time) : '') + (o.src ? ' · ' + esc(o.src) : '') + '</div>' +
      (o.address ? '<div class="muted">📍 ' + esc(o.address) + '</div>' : '') + (o.items ? '<div>' + esc(o.items).replace(/\n/g, '<br>') + '</div>' : '') +
      '<div><b>' + money(num(o.total)) + '</b>' + (num(o.prepay) ? ' · предоплата ' + money(num(o.prepay)) : '') + '</div>' +
      '<div class="adm-row"><select data-a="cst" data-id="' + esc(o.id) + '">' + d.cfg.statuses.map(function (s) { return '<option' + (s.name === o.status ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('') + '</select>' +
      '<button class="chip" data-a="cwa" data-id="' + esc(o.id) + '" type="button">💬 WhatsApp</button><button class="chip" data-a="cedit" data-k="order" data-id="' + esc(o.id) + '" type="button">✏️ Исправить</button><button class="chip" data-a="cdel" data-k="order" data-id="' + esc(o.id) + '" type="button">🗑️ Удалить</button></div></div>';
  }
  function crmReq(d) {
    var f = A.crm.f || 'all', st = [['all', 'Все']].concat(d.cfg.statuses.map(function (s) { return [s.name, s.name]; }));
    var list = d.orders.filter(function (o) { return f === 'all' || o.status === f; }).sort(function (a, b) { return String(b.created).localeCompare(String(a.created)); });
    return '<button class="btn pri" data-a="cadd" data-k="order" type="button">➕ Добавить заявку</button><div class="chips wrap">' + st.map(function (s) { return '<button class="chip' + (f === s[0] ? ' on' : '') + '" data-a="cflt" data-id="' + esc(s[0]) + '" type="button">' + esc(s[1]) + '</button>'; }).join('') + '</div><button class="chip" data-a="ccfg" data-id="statuses" type="button">⚙️ Статусы</button><button class="chip" data-a="ccfg" data-id="fields" type="button">⚙️ Поля карточки</button>' +
      (list.length ? list.map(function (o) { return orderCard(o, d); }).join('') : '<p class="muted">Заявок нет.</p>');
  }
  function crmCli(d) {
    var up = occList(d).filter(function (x) { return x.n <= 7; });
    var h = '<button class="btn pri" data-a="cadd" data-k="client" type="button">➕ Добавить клиента</button>';
    h += '<h3>🎉 Ближайшие праздники (7 дней)</h3>' + (up.length ? up.map(function (x) {
      return '<div class="box"><b>' + esc(x.o.title) + '</b> — ' + esc(x.c.name) + ' · ' + (x.n === 0 ? 'сегодня' : 'через ' + x.n + ' дн.') + ' (' + esc(x.o.date.slice(5)) + ')' + (ackd(x) ? ' <span class="muted">✔ отмечено</span>' : '') +
        '<div class="adm-row"><button class="chip" data-a="cgreet" data-id="' + esc(x.o.id) + '" data-c="' + esc(x.c.id) + '" type="button">🎁 Поздравить / Напомнить</button><button class="chip" data-a="cedit" data-k="remind" data-c="' + esc(x.c.id) + '" data-id="' + esc(x.o.id) + '" type="button">✏️</button><button class="chip" data-a="cdel" data-k="remind" data-c="' + esc(x.c.id) + '" data-id="' + esc(x.o.id) + '" type="button">🗑️</button></div></div>';
    }).join('') : '<p class="muted">В ближайшие 7 дней праздников нет.</p>');
    h += '<h3>👥 Клиенты (' + d.clients.length + ')</h3>';
    h += d.clients.length ? d.clients.map(function (c) {
      var occ = []; try { occ = JSON.parse(c.occ || '[]'); } catch (e) {}
      var cnt = d.orders.filter(function (o) { return o.phone === c.phone; }).length;
      return '<div class="box"><b>' + esc(c.name) + '</b> · 📞 ' + esc(c.phone) + ' · заказов: ' + cnt + (c.note ? '<div class="muted">' + esc(c.note) + '</div>' : '') +
        (occ.length ? '<div class="muted">' + occ.map(function (o) { return '🎂 ' + esc(o.title) + ' ' + esc(o.date); }).join(' · ') + '</div>' : '') +
        '<div class="adm-row"><button class="chip" data-a="cedit" data-k="client" data-id="' + esc(c.id) + '" type="button">✏️ Исправить</button><button class="chip" data-a="cadd" data-k="remind" data-c="' + esc(c.id) + '" type="button">➕ Праздник</button><button class="chip" data-a="cdel" data-k="client" data-id="' + esc(c.id) + '" type="button">🗑️ Удалить</button></div></div>';
    }).join('') : '<p class="muted">Клиентов пока нет — они добавляются сами из заявок.</p>';
    return h;
  }
  function crmCal(d) {
    var act = d.orders.filter(function (o) { return o.date && o.date >= d.today && stKind(d, o.status) === 'open'; }).sort(function (a, b) { return (a.date + a.time).localeCompare(b.date + b.time); });
    if (!act.length) return '<p class="muted">Активных доставок и самовывозов на сегодня и дальше нет.</p>';
    var by = {}; act.forEach(function (o) { (by[o.date] = by[o.date] || []).push(o); });
    return Object.keys(by).map(function (dt) { return '<h3>' + (dt === d.today ? '🔔 Сегодня · ' : '📅 ') + esc(dt) + ' (' + by[dt].length + ')</h3>' + by[dt].map(function (o) { return orderCard(o, d); }).join(''); }).join('');
  }
  function periodOk(ds, per, today) { if (per === 'all') return true; var s = String(ds || '').slice(0, 10); if (!s) return false; if (per === 'month') return s.slice(0, 7) === today.slice(0, 7); var lim = new Date(new Date(today + 'T00:00:00') - 6 * 864e5), p = function (x) { return ('0' + x).slice(-2); }; return s >= lim.getFullYear() + '-' + p(lim.getMonth() + 1) + '-' + p(lim.getDate()) && s <= today; }
  function crmProf(d) {
    var per = A.crm.per || 'month', done = d.orders.filter(function (o) { return stKind(d, o.status) === 'done' && periodOk(o.date || o.created, per, d.today); }), ex = d.exp.filter(function (e) { return periodOk(e.date, per, d.today); });
    var rev = 0, cost = 0, exp = 0; done.forEach(function (o) { rev += num(o.total); cost += num(o.cost); }); ex.forEach(function (e) { exp += num(e.sum); });
    return '<div class="chips">' + [['month', 'Этот месяц'], ['week', '7 дней'], ['all', 'Всё время']].map(function (p) { return '<button class="chip' + (per === p[0] ? ' on' : '') + '" data-a="cper" data-id="' + p[0] + '" type="button">' + p[1] + '</button>'; }).join('') + '</div>' +
      '<div class="box"><div>💵 Выручка (выполненные): <b>' + money(rev) + '</b> · заказов ' + done.length + '</div><div>🧾 Затраты по заказам: <b>' + money(cost) + '</b></div><div>📉 Расходы: <b>' + money(exp) + '</b></div><h3>💰 Прибыль: ' + money(rev - cost - exp) + '</h3></div>' +
      '<div class="adm-row"><button class="btn pri" data-a="cadd" data-k="expense" type="button">➕ Добавить расход</button></div><h3>Выполненные заказы периода</h3>' +
      (done.length ? done.map(function (o) { return '<div class="box"><b>' + esc(o.id) + ' · ' + esc(o.name) + '</b> · ' + money(num(o.total)) + ' − затраты ' + money(num(o.cost)) + '<div class="adm-row"><button class="chip" data-a="cedit" data-k="order" data-id="' + esc(o.id) + '" type="button">✏️ Исправить</button><button class="chip" data-a="cdel" data-k="order" data-id="' + esc(o.id) + '" type="button">🗑️ Удалить</button></div></div>'; }).join('') : '<p class="muted">Нет выполненных заказов за период.</p>');
  }
  function crmExp(d) {
    var per = A.crm.per || 'month', ex = d.exp.filter(function (e) { return periodOk(e.date, per, d.today); }).sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); }), tot = {}, all = 0;
    ex.forEach(function (e) { tot[e.cat] = (tot[e.cat] || 0) + num(e.sum); all += num(e.sum); });
    return '<button class="btn pri" data-a="cadd" data-k="expense" type="button">➕ Добавить расход</button><button class="chip" data-a="ccfg" data-id="ecats" type="button">⚙️ Статьи расходов</button><div class="chips">' + [['month', 'Этот месяц'], ['week', '7 дней'], ['all', 'Всё время']].map(function (p) { return '<button class="chip' + (per === p[0] ? ' on' : '') + '" data-a="cper" data-id="' + p[0] + '" type="button">' + p[1] + '</button>'; }).join('') + '</div>' +
      '<div class="box"><b>Итого: ' + money(all) + '</b>' + Object.keys(tot).map(function (k) { return '<div class="muted">' + esc(k) + ': ' + money(tot[k]) + '</div>'; }).join('') + '</div>' +
      (ex.length ? ex.map(function (e) { return '<div class="box"><b>' + esc(e.date) + ' · ' + esc(e.cat) + ' · ' + money(num(e.sum)) + '</b>' + (e.note ? '<div class="muted">' + esc(e.note) + '</div>' : '') + '<div class="adm-row"><button class="chip" data-a="cedit" data-k="expense" data-id="' + esc(e.id) + '" type="button">✏️ Исправить</button><button class="chip" data-a="cdel" data-k="expense" data-id="' + esc(e.id) + '" type="button">🗑️ Удалить</button></div></div>'; }).join('') : '<p class="muted">Расходов за период нет.</p>');
  }
  function crmFind(k, id) { var d = A.crm.d; return (k === 'order' ? d.orders : k === 'client' ? d.clients : d.exp).filter(function (x) { return x.id === id; })[0]; }

  /* единое окно ➕ Добавить / ✏️ Исправить / 🗑️ Удалить */
  function crmWin(kind, id, cid) {
    var d = A.crm.d, o = null, occ = null, ttl = { order: 'заявку', client: 'клиента', remind: 'праздник', expense: 'расход' }[kind];
    if (id && kind === 'remind') { var c = d.clients.filter(function (x) { return x.id === cid; })[0], arr = []; try { arr = JSON.parse(c.occ || '[]'); } catch (e) {} occ = arr.filter(function (x) { return x.id === id; })[0]; o = occ; }
    else if (id) o = crmFind(kind, id);
    var h = '<h2>' + (id ? '✏️ Исправить ' : '➕ Добавить ') + ttl + '</h2>', v = function (k, dv) { return o && o[k] !== undefined ? o[k] : (dv === undefined ? '' : dv); };
    A.crm.win = { kind: kind, id: id || '', cid: cid || '', nid: rnd(), lines: o && kind === 'order' ? String(o.lines || '').split(';').filter(Boolean).map(function (x) { var q = x.split('*'); return { id: q[0], qty: +q[1] || 1 }; }) : [] };
    if (kind === 'order') {
      var cu = {}; try { cu = JSON.parse((o && o.custom) || '{}'); } catch (e) {}
      var sts = d.cfg.statuses.filter(function (s) { return s.kind !== 'cancel' || (o && o.status === s.name); }).map(function (s) { return s.name; });
      h += fld('Имя клиента', 'cw-name', v('name')) + fld('Телефон (WhatsApp)', 'cw-phone', v('phone'), 'tel', '8 7XX XXX XX XX') + sel('Получение', 'cw-kind', ['самовывоз', 'доставка'], v('kind', 'самовывоз')) + fld('Адрес (для доставки)', 'cw-address', v('address')) +
        '<div class="adm-two"><div>' + fld('Дата', 'cw-date', v('date'), 'date') + '</div><div>' + fld('Время', 'cw-time', v('time'), 'text', '14:00-15:00') + '</div></div>' +
        sel('Статус', 'cw-status', sts, v('status', sts[0])) + '<label>Что заказано (текст)</label><textarea id="cw-items" rows="3">' + esc(v('items')) + '</textarea>' +
        '<label>🔗 Наборы каталога (для автосписания шаров при «Выполнено»)</label><div id="cw-lines"></div><div class="adm-row"><select id="cw-prod">' + A.shop.products.map(function (p) { return '<option value="' + esc(p.id) + '">' + esc(p.title) + '</option>'; }).join('') + '</select><button class="chip" data-a="cwline" type="button">＋ Набор</button></div>' +
        '<div class="adm-two"><div>' + fld('Сумма, ₸', 'cw-total', v('total', 0), 'number') + '</div><div>' + fld('Предоплата, ₸', 'cw-prepay', v('prepay', 0), 'number') + '</div></div>' + fld('Затраты на заказ, ₸ (себестоимость)', 'cw-cost', v('cost', 0), 'number') + fld('Заметка', 'cw-note', v('note')) +
        d.cfg.fields.map(function (f) { return fld(esc(f.name), 'cw-cu-' + f.id, cu[f.id] || ''); }).join('');
    } else if (kind === 'client') h += fld('Имя', 'cw-name', v('name')) + fld('Телефон', 'cw-phone', v('phone'), 'tel') + fld('Заметка', 'cw-note', v('note'));
    else if (kind === 'remind') h += fld('Название (День рождения, годовщина…)', 'cw-title', v('title')) + fld('Дата (год можно любой)', 'cw-date', v('date'), 'date') + fld('Заметка', 'cw-note', v('note'));
    else h += fld('Дата', 'cw-date', v('date', d.today), 'date') + sel('Статья расходов', 'cw-cat', d.cfg.ecats.map(function (x) { return x.name; }), v('cat')) + fld('Сумма, ₸', 'cw-sum', v('sum'), 'number') + fld('Заметка', 'cw-note', v('note'));
    h += '<div id="cw-err" class="adm-err"></div><button class="btn pri" data-a="cwsave" type="button">💾 Сохранить</button>' + (id ? '<button class="btn" data-a="cdel" data-k="' + kind + '" data-c="' + esc(cid || '') + '" data-id="' + esc(id) + '" type="button">🗑️ Удалить</button>' : '') + '<button class="btn" data-a="mclose" type="button">Закрыть</button>';
    modal(h); cwLines();
  }
  function cwLines() {
    var el = $('#cw-lines'); if (!el) return; var w = A.crm.win;
    el.innerHTML = w.lines.length ? w.lines.map(function (l, i) { var p = A.shop.products.filter(function (x) { return x.id === l.id; })[0]; return '<div class="adm-row"><span>' + esc(p ? p.title : l.id) + ' × ' + l.qty + '</span><button class="chip" data-a="cwdel" data-i="' + i + '" type="button">✕</button></div>'; }).join('') : '<p class="muted">Не выбрано — шары автоматически не спишутся.</p>';
  }
  function cwData() {
    var w = A.crm.win, k = w.kind, g = function (s) { return val('cw-' + s); };
    if (k === 'order') { var cu = {}; A.crm.d.cfg.fields.forEach(function (f) { cu[f.id] = g('cu-' + f.id); }); return { name: g('name'), phone: g('phone'), kind: g('kind'), address: g('address'), date: g('date'), time: g('time'), status: g('status'), items: g('items'), total: g('total'), prepay: g('prepay'), cost: g('cost'), note: g('note'), custom: cu, lines: w.lines }; }
    if (k === 'client') return { name: g('name'), phone: g('phone'), note: g('note') };
    if (k === 'remind') return { title: g('title'), date: g('date'), note: g('note') };
    return { date: g('date'), cat: g('cat'), sum: g('sum'), note: g('note') };
  }
  function crmDone(r) {
    A.bdT = 0; return crmLoad().then(function () { badgesLoad(true); });
  }
  function lowAlert(r) {
    var m = (r && r.text ? r.text.replace(/<[^>]+>/g, '') : ''), low = (r && r.low) || [];
    if (!m && !low.length && !(r && r.note)) return false;
    modal('<h2>📒 Книга учёта</h2>' + (m ? '<pre class="adm-pre">' + esc(m) + '</pre>' : '') + (low.length ? info('⚠️ Остаток меньше 5 шт.:<br>' + low.map(esc).join('<br>') + '<br>Пора пополнить запас.', true) : '') + (r.note ? '<p class="muted">' + esc(r.note) + '</p>' : '') + '<button class="btn pri" data-a="mclose" type="button">Понятно</button>'); return true;
  }
  function crmSave(t) {
    var w = A.crm.win; lock(t, '⏳ Сохраняем…');
    var req = { kind: w.kind, data: cwData() }; if (w.id) req.id = w.id; else req.nid = w.nid; if (w.kind === 'remind') req.cid = w.cid;
    call('adm_crmSave', req).then(function (r) { A.crm.win = null; closeModal(); toast('✅ Сохранено'); return crmDone(r).then(function () { lowAlert(r); }); }).catch(function (e) { unlock(t); var el = $('#cw-err'); if (el) { el.style.display = 'block'; el.textContent = msg(e); } });
  }
  function crmDel(k, id, cid, t) {
    if (!confirm('Удалить безвозвратно?')) return; if (t) lock(t);
    call('adm_crmDel', { kind: k, id: id, cid: cid || '' }).then(function () { closeModal(); toast('🗑️ Удалено'); return crmDone(); }).catch(function (e) { if (t) unlock(t); toast(msg(e)); });
  }
  function crmStatus(id, name, selEl) {
    var d = A.crm.d, s = d.cfg.statuses.filter(function (x) { return x.name === name; })[0], o = crmFind('order', id);
    if (s && s.kind === 'cancel') { if (selEl && o) selEl.value = o.status; return crmCancelWin(id); }
    call('adm_crmStatus', { id: id, status: name }).then(function (r) { toast('Статус: ' + name); return crmDone(r).then(function () { lowAlert(r); }); }).catch(function (e) { toast(msg(e)); crmLoad(); });
  }
  function crmCancelWin(id) {
    var o = crmFind('order', id);
    modal('<h2>❌ Отмена заявки ' + esc(id) + '</h2><p class="muted">' + esc(o ? o.name + ' · ' + money(num(o.total)) : '') + '<br>Что делать с готовыми шарами?</p>' +
      '<button class="btn" data-a="ccx" data-m="return" data-id="' + esc(id) + '" type="button">📦 Вернуть шары на склад (в Книгу учёта)</button>' +
      '<label>Скидка для «Успей забрать»</label><select id="cx-disc"><option value="0">без скидки</option><option value="15">−15%</option><option value="25" selected>−25%</option><option value="30">−30%</option></select>' +
      '<button class="btn" data-a="ccx" data-m="fast" data-id="' + esc(id) + '" type="button">🎈 Надуто гелием → «⚡ Успей забрать» со скидкой</button>' +
      '<button class="btn" data-a="ccx" data-m="studio" data-id="' + esc(id) + '" type="button">💨 Надуто воздухом → «🎈 В наличии в студии» по полной цене</button>' +
      '<button class="btn" data-a="ccx" data-m="loss" data-id="' + esc(id) + '" type="button">🗑️ Брак / списание → в «📉 Расходы»</button><div id="cw-err" class="adm-err"></div><button class="btn" data-a="mclose" type="button">Закрыть без отмены</button>');
  }
  function crmWa(id) {
    var o = crmFind('order', id); if (!o) return; var tot = num(o.total), pre = num(o.prepay);
    var t = 'Здравствуйте, ' + o.name + '! 🎈 Подтверждаем ваш заказ ' + o.id + ':\n✅ Состав: ' + (o.items || '—').replace(/\n/g, '; ') + '\n✅ Сумма: ' + H.money(tot) + ' ₸' + (pre ? ' (предоплата ' + H.money(pre) + ' ₸, к оплате ' + H.money(Math.max(0, tot - pre)) + ' ₸)' : '') +
      '\n✅ Получение: ' + o.kind + (o.address ? ', ' + o.address : '') + '\n✅ Дата и время: ' + (o.date || 'уточним') + ' ' + (o.time || '') + (o.note ? '\n✅ Пожелания: ' + o.note : '') +
      '\n\n💡 Памятка по уходу за шарами: ' + siteUrl() + '#care\n\nПодскажите, пожалуйста, всё верно? Ждём подтверждения 🙏';
    window.open('https://wa.me/' + String(o.phone).replace(/\D/g, '') + '?text=' + encodeURIComponent(t), '_blank');
  }
  function crmGreet(oid, cid) {
    var x = occList(A.crm.d).filter(function (z) { return z.o.id === oid; })[0]; if (!x) return; var m = H.ls('crm_ack') || {}; m[oid] = x.nd; H.ls('crm_ack', m);
    var t = x.n <= 1 ? 'Здравствуйте, ' + x.c.name + '! 🎉 Поздравляем вас: ' + x.o.title + '! Желаем радости и ярких эмоций. Если нужны шары для праздника — «Миллион шаров • Уральск» всегда рядом 🎈' : 'Здравствуйте, ' + x.c.name + '! Совсем скоро ' + x.o.title + ' (' + x.o.date.slice(5) + '). Подготовим шары заранее? 🎈 Напишите — подберём и привезём.';
    window.open('https://wa.me/' + String(x.c.phone).replace(/\D/g, '') + '?text=' + encodeURIComponent(t), '_blank');
    var c = crmCounts(A.crm.d); A.bd.cli = c.cli; drawCrmTabs(); drawCrmBody(); drawDrawer();
  }
  function cfgModal(list) {
    var d = A.crm.d, a = d.cfg[list], ttl = { statuses: '⚙️ Статусы заявок', ecats: '⚙️ Статьи расходов', fields: '⚙️ Поля карточки заявки' }[list];
    modal('<h2>' + ttl + '</h2><p class="muted">Статусы «Выполнено» и «Отмена» защищены от удаления и переименования смысла.</p>' + a.map(function (x, i) {
      return '<div class="adm-row"><span style="flex:1">' + esc(x.name) + (x.kind === 'done' ? ' ✅' : x.kind === 'cancel' ? ' ❌' : '') + '</span><button class="chip" data-a="cfgmv" data-l="' + list + '" data-id="' + esc(x.id) + '" data-d="-1" type="button">↑</button><button class="chip" data-a="cfgmv" data-l="' + list + '" data-id="' + esc(x.id) + '" data-d="1" type="button">↓</button><button class="chip" data-a="cfgren" data-l="' + list + '" data-id="' + esc(x.id) + '" type="button">✏️</button>' + (x.kind === 'done' || x.kind === 'cancel' ? '' : '<button class="chip" data-a="cfgdel" data-l="' + list + '" data-id="' + esc(x.id) + '" type="button">🗑️</button>') + '</div>';
    }).join('') + '<div class="adm-row"><input id="cfg-new" placeholder="Новый пункт" maxlength="60"><button class="chip" data-a="cfgadd" data-l="' + list + '" type="button">➕ Добавить</button></div><div id="cw-err" class="adm-err"></div><button class="btn" data-a="mclose" type="button">Готово</button>');
  }
  function cfgDo(list, req, reopen) {
    return call(reopen === 'ai' ? 'adm_cfgSave' : 'adm_cfgSave', Object.assign({ list: list }, req)).then(function () { return aiOrCrmReload(list); }).catch(function (e) { var el = $('#cw-err'); if (el) { el.style.display = 'block'; el.textContent = msg(e); } else toast(msg(e)); });
  }
  function aiOrCrmReload(list) { if (list === 'allow' || list === 'deny') return aiLoad().then(function () { drawAiSet(); aiListModal(list); }); return crmLoad().then(function () { cfgModal(list); }); }

  /* ---- ⚡ Успей забрать / 🎈 В наличии в студии ---- */
  var RB = { fast: '⚡ Успей забрать • Готово прямо сейчас', studio: '🎈 В наличии в студии (без ожидания)' };
  function drawReady() {
    var rd = A.shop.ready || { fast: [], studio: [], on: { fast: true, studio: true } };
    $('.adm-main').innerHTML = '<h2>⚡ Готовые наборы на витрине</h2><p class="muted">Два независимых блока. Тумблер «Скрыт» полностью прячет блок с витрины, карточки при этом сохраняются. Блок без карточек тоже не показывается.</p>' + ['fast', 'studio'].map(function (k) {
      var on = !rd.on || rd.on[k] !== false;
      return '<div class="box"><h3>' + RB[k] + '</h3><div class="adm-row"><button class="chip' + (on ? ' on' : '') + '" data-a="rdtog" data-id="' + k + '" type="button">' + (on ? '👁️ Показан' : '🙈 Скрыт') + ' — нажмите, чтобы переключить</button></div>' +
        (rd[k] || []).map(function (r) { return '<div class="adm-card' + (r.hidden || r.expired ? ' off' : '') + '"><div class="adm-ci"><b>' + esc(r.title) + '</b><span>' + (r.sale ? '<s>' + money(r.price) + '</s> ' + money(r.sale) : money(r.price)) + (r.dprice ? ' · 🚚 ' + money(r.dprice) : '') + '</span>' + (r.hide_at ? '<small>⏳ до ' + esc(r.hide_at) + (r.expired ? ' (истёк)' : '') + '</small>' : '') + (r.hidden ? '<small class="red">Скрыта</small>' : '') +
          '<div class="adm-row"><button class="chip" data-a="rdedit" data-id="' + esc(r.id) + '" type="button">✏️ Исправить</button><button class="chip" data-a="rdvis" data-id="' + esc(r.id) + '" type="button">' + (r.hidden ? '👁️ Показать' : '🙈 Скрыть') + '</button><button class="chip" data-a="rddel" data-id="' + esc(r.id) + '" type="button">🗑️ Удалить</button></div></div></div>'; }).join('') +
        '<button class="btn pri" data-a="rdadd" data-id="' + k + '" type="button">➕ Добавить карточку</button></div>';
    }).join('');
    H.hydrate();
  }
  function rdFind(id) { var rd = A.shop.ready || {}; return (rd.fast || []).concat(rd.studio || []).filter(function (x) { return x.id === id; })[0]; }
  function rdWin(block, id) {
    var r = id ? rdFind(id) : null; A.rd = { id: id || '', nid: rnd(), block: r ? r.block : block, photos: r ? r.photos.map(function (x) { return { t: x.t, f: x.f, pid: x.pid || '' }; }) : [], hidden: r ? !!r.hidden : false };
    var b = A.rd.block, v = function (k, d) { return r && r[k] !== undefined && r[k] !== null ? r[k] : (d === undefined ? '' : d); };
    modal('<h2>' + (id ? '✏️ Исправить' : '➕ Добавить') + ' · ' + RB[b] + '</h2>' + fld('Название', 'rd-title', v('title')) + '<div class="adm-two"><div>' + fld('Цена, ₸', 'rd-price', v('price'), 'number') + '</div>' + (b === 'fast' ? '<div>' + fld('Акционная цена, ₸', 'rd-sale', v('sale') || '', 'number') + '</div>' : '') + '</div>' +
      '<div class="adm-two"><div>' + fld('Доставка, ₸', 'rd-dprice', v('dprice', 0), 'number') + '</div><div>' + fld('Условие доставки', 'rd-dnote', v('dnote'), 'text', 'Привезём за час') + '</div></div>' +
      '<label>Описание</label><textarea id="rd-desc" rows="3">' + esc(v('description')) + '</textarea><label>Состав</label><textarea id="rd-comp" rows="2">' + esc(v('compound')) + '</textarea>' +
      (b === 'fast' ? '<label>⏳ Автоскрытие (таймер)</label><input id="rd-hide" type="datetime-local" value="' + esc(String(v('hide_at')).replace(' ', 'T')) + '">' : '') +
      '<label>📷 Фото</label><div id="rd-ph" class="adm-pg"></div><div class="adm-row"><label class="chip">📎 Загрузить<input id="rd-file" type="file" accept="image/*" hidden></label><button class="chip" data-a="rdfromcat" type="button">🗂️ Из каталога</button><button class="chip" data-a="rdfromst" type="button">🖼️ Со склада фото</button></div><div id="rd-pick"></div>' +
      '<div id="rd-err" class="adm-err"></div><button class="btn pri" data-a="rdsave" type="button">💾 Сохранить</button><button class="btn" data-a="mclose" type="button">Закрыть</button>'); rdPh();
  }
  function rdPh() { var el = $('#rd-ph'); if (!el) return; el.innerHTML = A.rd.photos.length ? A.rd.photos.map(function (x, i) { return '<div class="adm-pt">' + thumb(x, 'adm-img') + '<button class="chip" data-a="rdphx" data-i="' + i + '" type="button">✕</button></div>'; }).join('') : '<p class="muted">Фото нет.</p>'; H.hydrate(); }
  function rdFile(t) { var f = t.files && t.files[0]; t.value = ''; if (!f || !A.rd) return; toast('⏳ Загружаем фото…'); uploadFile(f, val('rd-title') || 'готовый набор').then(function (x) { A.rd.photos.push(x); rdPh(); }).catch(function (e) { toast(msg(e)); }); }
  function rdPayload(over) { var r = A.rd, d = { block: r.block, title: val('rd-title'), price: val('rd-price'), sale: val('rd-sale'), dprice: val('rd-dprice'), dnote: val('rd-dnote'), description: val('rd-desc'), compound: val('rd-comp'), hide_at: val('rd-hide'), photos: r.photos, hidden: r.hidden }; return Object.assign(d, over || {}); }

  /* ---- 🤖 ИИ-помощник ---- */
  function aiLoad() { return call('adm_aiCfg').then(function (r) { A.aic = r; }); }
  function drawAiSet() { drawAiSet0(); if (A.aic) chipsBox(); }
  var CH_KIND = [['ask', '🔎 Подбор по запросу'], ['card', '💌 Подпись на открытку'], ['surprise', '🎲 Сюрприз-комбо']];
  var CH_WHO = [['', 'Кому: любой'], ['g', 'девочке'], ['b', 'мальчику'], ['k', 'ребёнку'], ['a', 'взрослому'], ['x', 'всем']];
  var CH_OCC = [['', 'Повод: любой'], ['b', 'день рождения'], ['d', 'выписка'], ['j', 'юбилей'], ['w', 'свадьба']];
  function chSel(f, i, opts, v) { return '<select data-cf="' + f + '" data-ci="' + i + '">' + opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(v || '') === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>'; }
  function chRow(c, i) {
    var cats = [['', 'Раздел: любой']].concat(((A.chips && A.chips.cats) || []).map(function (x) { return [x.id, x.title]; }));
    return '<div class="adm-chrow" data-ci="' + i + '"><button class="chip' + (c.on ? ' on' : '') + '" data-a="chtog" type="button">' + (c.on ? '🟢 Вкл' : '⚪ Выкл') + '</button><input data-cf="label" data-ci="' + i + '" value="' + esc(c.label) + '" maxlength="30" placeholder="Название кнопки">' + chSel('kind', i, CH_KIND, c.kind) + '<input data-cf="text" data-ci="' + i + '" value="' + esc(c.text || '') + '" maxlength="120" placeholder="Текст запроса (пусто — по названию)">' + chSel('cat', i, cats, c.cat) + chSel('who', i, CH_WHO, c.who) + chSel('occ', i, CH_OCC, c.occ) + '<input data-cf="tag" data-ci="' + i + '" value="' + esc(c.tag || '') + '" maxlength="30" placeholder="Тег (слово)"><input data-cf="budget" data-ci="' + i + '" type="number" inputmode="numeric" min="0" value="' + (c.budget || '') + '" placeholder="Бюджет до ₸"><button class="chip" data-a="chdel" type="button" aria-label="Удалить">🗑️</button></div>';
  }
  function chRead() {   // собираем состояние формы редактора обратно в A.chips.list
    var rows = document.querySelectorAll('#chbox .adm-chrow'), out = [];
    Array.prototype.forEach.call(rows, function (r) {
      var i = +r.getAttribute('data-ci'), c = Object.assign({}, (A.chips.list[i] || {})); c.on = /on/.test(r.querySelector('[data-a=chtog]').className);
      Array.prototype.forEach.call(r.querySelectorAll('[data-cf]'), function (el) { c[el.getAttribute('data-cf')] = el.value; });
      c.budget = parseInt(c.budget, 10) || 0; out.push(c);
    });
    return out;
  }
  function chDraw() {
    var b = $('#chbox'); if (!b) return;
    b.innerHTML = '<h3>🎛️ Кнопки и чипсы чата ИИлоны</h3><p class="muted">Верхняя лента быстрых кнопок в чате. Тумблер Вкл/Выкл, название, текст запроса и привязка: раздел каталога, «Кому», «Повод», тег и бюджет. Анти-конфликты (мальчику — не «девочке», взрослому — не детское) работают всегда.</p>' +
      A.chips.list.map(chRow).join('') + '<div class="adm-row"><button class="chip" data-a="chadd" type="button">➕ Добавить кнопку</button><button class="chip" data-a="chreset" type="button">↩️ Стандартный набор</button><button class="btn pri" data-a="chsave" type="button">💾 Сохранить кнопки</button></div>';
  }
  function chipsBox() {
    var m = $('.adm-main'); if (!m || $('#chbox')) { if ($('#chbox')) chDraw(); return; }
    var d = document.createElement('div'); d.className = 'box'; d.id = 'chbox'; d.innerHTML = '<p class="muted">⏳ Загружаю кнопки чата…</p>'; m.appendChild(d);
    if (A.chips) return chDraw();
    call('adm_aiChips', {}).then(function (r) { A.chips = { list: r.chips, cats: r.cats }; if (A.view === 'aiset') chDraw(); }).catch(function (e) { d.innerHTML = '<div class="err">' + esc(msg(e)) + '</div>'; });
  }
  function drawAiSet0() {
    var c = A.aic; if (!c) { $('.adm-main').innerHTML = '<h2>👩🏻‍🎨 ИИлона — ИИ-декоратор витрины</h2><p class="muted">⏳ Загружаю…</p>'; return aiLoad().then(function () { if (A.view === 'aiset') drawAiSet(); }).catch(function (e) { $('.adm-main').innerHTML = '<div class="err">' + esc(msg(e)) + '</div>'; }); }
    $('.adm-main').innerHTML = '<h2>👩🏻‍🎨 ИИлона — ИИ-декоратор витрины</h2><div class="box"><div class="adm-row"><button class="chip' + (c.on ? ' on' : '') + '" data-a="aitog" type="button">' + (c.on ? '🟢 Включён на витрине' : '⚪ Выключен') + '</button></div><p class="muted">🔑 Ключ Gemini: ' + (c.key ? 'подключён' : 'не подключён') + '. Отвечает только про шары и заказы; мат игнорирует без нравоучений; сложные заказы передаёт администратору в WhatsApp.</p></div>' +
      '<div class="box"><div class="adm-row"><button class="chip" data-a="ailist" data-id="allow" type="button">✅ Разрешения (' + c.allow.length + ')</button><button class="chip" data-a="ailist" data-id="deny" type="button">🚫 Запреты (' + c.deny.length + ')</button></div></div>' +
      '<div class="box"><h3>📜 Паспорт правил</h3><p class="muted">Дополнительные указания ИИлоне — виртуальному ИИ-декоратору (девушка, аэродизайнер из Уральска): о магазине, акциях, стиле. ИИлона знает фактуры Пастель, Макарунс, Хром, Металлик, Перламутр/Шёлк, Кристалл, Неон, Ретро и называет только «Окончательную цену ₸» из Прайса — себестоимость ей недоступна. Жёсткие правила безопасности выше этих указаний.</p><textarea id="ai-pass" rows="8" maxlength="4000">' + esc(c.passport) + '</textarea><small id="ai-pcnt" class="muted">' + String(c.passport || '').length + ' / 4000 символов</small><button class="btn pri" data-a="aipass" type="button">💾 Сохранить паспорт</button></div>' +
      '<div class="box"><h3>🧪 Тест ИИ</h3><p class="muted">Работает даже при выключенном помощнике — покупатели его не видят.</p><div class="adm-row"><input id="ai-tq" placeholder="Например: хочу арку на день рождения дочки" maxlength="300"><button class="chip" data-a="aitest" type="button">🧪 Проверить</button></div><div id="ai-tr"></div></div>' +
      engHTML() + auditBox() + '<div class="box"><h3>🔐 Ключи (хранятся только в «Свойствах скрипта»)</h3><p class="muted">Введите мастер-пароль шлюза и новый ключ. Ничего не сохраняется в браузере и не показывается после отправки.</p>' + pwField('sx-m', 'Мастер-пароль') + '<input id="sx-g" type="password" autocomplete="off" placeholder="Новый ключ Gemini API (необязательно)"><button class="btn" data-a="aikeys" type="button">🔐 Передать ключ шлюзу</button><div id="sx-r"></div></div>';
  }
  function aiListModal(list) {
    var a = A.aic[list], ttl = list === 'allow' ? '✅ Что ИИ разрешено' : '🚫 Что ИИ запрещено';
    modal('<h2>' + ttl + '</h2>' + a.map(function (x) { return '<div class="adm-row"><span style="flex:1">' + esc(x.name) + '</span><button class="chip" data-a="cfgren" data-l="' + list + '" data-id="' + esc(x.id) + '" type="button">✏️</button><button class="chip" data-a="cfgdel" data-l="' + list + '" data-id="' + esc(x.id) + '" type="button">🗑️</button></div>'; }).join('') + '<div class="adm-row"><input id="cfg-new" placeholder="Новое правило" maxlength="200"><button class="chip" data-a="cfgadd" data-l="' + list + '" type="button">➕ Добавить</button></div><div id="cw-err" class="adm-err"></div><button class="btn" data-a="mclose" type="button">Готово</button>');
  }

  function x2Click(a, t, id, e) {
    var D = A.crm && A.crm.d;
    if (/^(top5open|chtog|chadd|chdel|chreset|chsave|seoauto|seoautof|passopen|passsave|aihelp|aihmode|aihrun|aihok|aiblk|aiblkok|byok|byoksave|byokdel|auditload|backupnow|nchip|ai2redo|ai2desc|aiseo|seosave|seocopy|seomap|seorobots|seodl|seotpl|seohead)$/.test(a)) return x3Click(a, t, id);
    switch (a) {
      case 'crm': case 'ready': case 'aiset': case 'stash': setDrawer(false); A.view = a; return draw();
      case 'lvref': return lvAll();
      case 'stser': var gs = {}; A.stSel.forEach(function (i) { var it = A.stItems.filter(function (x) { return x.id === i; })[0]; if (it && it.group) gs[it.group] = 1; }); if (!Object.keys(gs).length) { toast('Сначала отметьте один кадр серии (альбома)'); return; } A.stItems.forEach(function (x) { if (x.group && gs[x.group] && A.stSel.indexOf(x.id) < 0) A.stSel.push(x.id); }); return stGrid();
      case 'ctab': A.crm.tab = id; drawCrmTabs(); return drawCrmBody();
      case 'cflt': A.crm.f = id; return drawCrmBody();
      case 'cper': A.crm.per = id; return drawCrmBody();
      case 'cadd': return crmWin(t.getAttribute('data-k'), '', t.getAttribute('data-c'));
      case 'cedit': return crmWin(t.getAttribute('data-k'), id, t.getAttribute('data-c'));
      case 'cdel': return crmDel(t.getAttribute('data-k'), id, t.getAttribute('data-c'), t);
      case 'cwsave': return crmSave(t);
      case 'cwline': var pid = val('cw-prod'); if (pid) { var ex = A.crm.win.lines.filter(function (l) { return l.id === pid; })[0]; if (ex) ex.qty++; else A.crm.win.lines.push({ id: pid, qty: 1 }); var it = $('#cw-items'); if (it && !it.value.trim()) it.value = A.shop.products.filter(function (x) { return x.id === pid; })[0].title + ' × 1'; } return cwLines();
      case 'cwdel': A.crm.win.lines.splice(+t.getAttribute('data-i'), 1); return cwLines();
      case 'cwa': return crmWa(id);
      case 'cgreet': return crmGreet(id, t.getAttribute('data-c'));
      case 'ccx': lock(t); return call('adm_crmCancel', { id: id, mode: t.getAttribute('data-m'), disc: +val('cx-disc') || 0 }).then(function (r) { toast('❌ Заявка отменена'); return crmDone(r).then(function () { if (!lowAlert(r)) closeModal(); if (r.ready) toast('Карточка ' + r.ready + ' добавлена на витрину (черновик не нужен — она живая)', 5000); return refresh(); }); }).catch(function (x) { unlock(t); var el = $('#cw-err'); if (el) { el.style.display = 'block'; el.textContent = msg(x); } });
      case 'ccfg': return cfgModal(id);
      case 'cfgadd': var nm = val('cfg-new').trim(); if (!nm) return; return cfgDo(t.getAttribute('data-l'), { name: nm });
      case 'cfgren': var l0 = t.getAttribute('data-l'), cur0 = ((l0 === 'allow' || l0 === 'deny') ? A.aic[l0] : D.cfg[l0]).filter(function (x) { return x.id === id; })[0], nn = prompt('Новое название:', cur0 ? cur0.name : ''); if (nn === null || !nn.trim()) return; return cfgDo(l0, { id: id, name: nn.trim() });
      case 'cfgmv': return cfgDo(t.getAttribute('data-l'), { id: id, move: +t.getAttribute('data-d') });
      case 'cfgdel': if (!confirm('Удалить пункт?')) return; var l1 = t.getAttribute('data-l'); return call('adm_cfgDel', { list: l1, id: id }).then(function () { return aiOrCrmReload(l1); }).catch(function (x) { var el = $('#cw-err'); if (el) { el.style.display = 'block'; el.textContent = msg(x); } else toast(msg(x)); });
      case 'rdtog': var on = !((A.shop.ready.on || {})[id] !== false), q = {}; q[id] = on; return call('adm_readySet', q).then(function () { return refresh(); }).then(function () { toast(on ? '👁️ Блок показан' : '🙈 Блок скрыт с витрины'); }).catch(function (x) { toast(msg(x)); });
      case 'rdadd': return rdWin(id, '');
      case 'rdedit': return rdWin('', id);
      case 'rdvis': var r1 = rdFind(id); A.rd = { photos: r1.photos, hidden: !r1.hidden, block: r1.block }; return call('adm_readySave', { id: id, data: { block: r1.block, title: r1.title, price: r1.price, sale: r1.sale, dprice: r1.dprice, dnote: r1.dnote, description: r1.description, compound: r1.compound, hide_at: r1.hide_at, photos: r1.photos, hidden: !r1.hidden } }).then(function () { return refresh(); }).catch(function (x) { toast(msg(x)); });
      case 'rddel': if (!confirm('Удалить карточку?')) return; return call('adm_readyDel', { id: id }).then(function () { return refresh(); }).then(function () { toast('🗑️ Удалено'); }).catch(function (x) { toast(msg(x)); });
      case 'rdphx': A.rd.photos.splice(+t.getAttribute('data-i'), 1); return rdPh();
      case 'rdfromcat': $('#rd-pick').innerHTML = '<select id="rd-cp">' + A.shop.products.filter(function (p) { return p.photos.length; }).map(function (p) { return '<option value="' + esc(p.id) + '">' + esc(p.title) + '</option>'; }).join('') + '</select><button class="chip" data-a="rdcatok" type="button">Взять фото</button>'; return;
      case 'rdcatok': var pp = A.shop.products.filter(function (p) { return p.id === val('rd-cp'); })[0]; if (pp) { pp.photos.slice(0, 4).forEach(function (x) { A.rd.photos.push({ t: x.t, f: x.f, pid: x.pid || '' }); }); A.rd.photos = A.rd.photos.slice(0, 8); } $('#rd-pick').innerHTML = ''; return rdPh();
      case 'rdfromst': return call('adm_stash').then(function (r) { A.rdSt = r.items || []; $('#rd-pick').innerHTML = A.rdSt.length ? '<div class="adm-pg">' + A.rdSt.map(function (x) { return '<button class="adm-pt" data-a="rdstok" data-id="' + esc(x.id) + '" type="button">' + thumb(x, 'adm-img') + '</button>'; }).join('') + '</div>' : '<p class="muted">Склад пуст.</p>'; H.hydrate(); }).catch(function (x) { toast(msg(x)); });
      case 'rdstok': var si = (A.rdSt || []).filter(function (x) { return x.id === id; })[0]; if (si) { A.rd.photos.push({ t: si.t, f: si.f || si.t, pid: si.pid || '' }); A.rd.photos = A.rd.photos.slice(0, 8); } return rdPh();
      case 'rdsave': var pl = rdPayload(); if (!val('rd-title').trim()) { $('#rd-err').textContent = 'Укажите название.'; return; } lock(t, '⏳ Сохраняем…'); var rq = { data: pl }; if (A.rd.id) rq.id = A.rd.id; else rq.nid = A.rd.nid; return call('adm_readySave', rq).then(function () { closeModal(); return refresh(); }).then(function () { toast('✅ Сохранено — карточка сразу на витрине'); }).catch(function (x) { unlock(t); $('#rd-err').textContent = msg(x); });
      case 'sdup': if (!A.ed || !A.ed.id) return; lock(t, '⏳ Копируем…'); return call('adm_prodDup', { id: A.ed.id, nid: rnd() }).then(function (r) { closeModal(); A.ed = null; return refresh().then(function () { toast('📋 Копия «' + r.title + '» создана как ЧЕРНОВИК'); setEditor(r.id, false); }); }).catch(function (x) { unlock(t); toast(msg(x)); });
      case 'sdupc': return call('adm_prodDup', { id: id, nid: rnd() }).then(function (r) { return refresh().then(function () { toast('📋 Копия «' + r.title + '» — в черновике (скрыта с сайта)'); }); }).catch(function (x) { toast(msg(x)); });
      case 'stign': var rr = qtyOf(id); if (!rr) return; var on2 = !(rr[3] & 2); return call('adm_stockFlag', { id: id, ign: on2 }).then(function () { rr[3] = on2 ? (rr[3] | 2) : (rr[3] & ~2); A.bdT = 0; stockList(); badgesLoad(true); toast(on2 ? '🔕 Без контроля: предупреждение «< 5 шт.» отключено' : '🔔 Контроль остатка включён'); }).catch(function (x) { toast(msg(x)); });
      case 'aitog': return call('adm_aiSet', { on: !A.aic.on }).then(function () { A.aic.on = !A.aic.on; drawAiSet(); toast(A.aic.on ? '🟢 ИИ-помощник включён' : '⚪ ИИ-помощник выключен'); return H.loadShop(); }).catch(function (x) { toast(msg(x)); });
      case 'ailist': return aiListModal(id);
      case 'aipass': return call('adm_aiSet', { passport: val('ai-pass') }).then(function () { A.aic.passport = val('ai-pass'); toast('✅ Паспорт сохранён'); }).catch(function (x) { toast(msg(x)); });
      case 'aitest': var q2 = val('ai-tq').trim(); if (!q2) return; lock(t, '⏳'); return Promise.race([call('ai_chat', { messages: [{ role: 'user', text: q2 }] }), new Promise(function (_, rj) { setTimeout(function () { rj({ code: 'ai_timeout' }); }, 20000); })]).then(function (r) { unlock(t); $('#ai-tr').innerHTML = '<div class="box"><b>Ответ:</b><br>' + esc(r.reply).replace(/\n/g, '<br>') + '<div class="muted">Наборов: ' + (r.products || []).map(function (p) { return esc(p.title) + ' — ' + H.money(p.price) + ' ₸'; }).join('; ') + (r.want_order ? ' · предложит оформить заказ' : '') + (r.handoff ? ' · передаст администратору в WhatsApp' : '') + '</div></div>'; }).catch(function (x) { unlock(t); $('#ai-tr').innerHTML = info(esc(msg(x)), true); });
      case 'aikeys': var mp = val('sx-m'), gk = val('sx-g').trim(); if (!mp || !gk) { $('#sx-r').innerHTML = info('Введите мастер-пароль и ключ.', true); return; } if (!/^[A-Za-z0-9_.\-]{20,160}$/.test(gk)) { $('#sx-r').innerHTML = info('Ключ Gemini: допустимы латиница, цифры, «_», «-» и «.» (форматы AIza… и AQ.…).', true); return; } lock(t); return call('sys_secrets', { master: mp, geminiKey: gk }).then(function (r) { unlock(t); $('#sx-m').value = ''; $('#sx-g').value = ''; A.aic = null; $('#sx-r').innerHTML = info('✅ Обновлено: ' + esc((r.updated || []).join(', '))); return aiLoad().then(function () { var m = $('#sx-r').innerHTML; drawAiSet(); $('#sx-r').innerHTML = m; }); }).catch(function (x) { unlock(t); $('#sx-r').innerHTML = info(esc(msg(x)), true); });
    }
  }

  /* ================= v2.2.2 ================= */
  var AIH = [['rebuild', '🔄 Пересобрать всё заново'], ['desc', '✨ Переписать только описание'], ['compound', '🧩 Состав по фото'], ['filt', '🏷️ Метки для фильтра'], ['opts', '➕ Добавки к набору'], ['full', '✨ Полное улучшение (всё сразу)']];
  var AIHM = [['none', 'Только на витрину'], ['stock', 'В наличии'], ['order', 'Фото с заказа']];
  function aihModeGet() { var b = document.querySelector('.aih-mode.on'); return (b && b.getAttribute('data-m')) || A.aihMode || 'none'; }
  function aiHelpWin(id) {
    var p = A.shop.products.filter(function (x) { return x.id === id; })[0]; if (!p) return;
    A.aihMode = 'none';
    modal('<h2>✨ Помощь ИИ</h2><label>Режим учёта склада</label><div class="ai-modes">' + AIHM.map(function (m) { return '<button class="chip aih-mode' + (m[0] === A.aihMode ? ' on' : '') + '" data-a="aihmode" data-m="' + m[0] + '" type="button">' + (m[0] === A.aihMode ? '🔘 ' : '⚪ ') + m[1] + '</button>'; }).join('') + '</div>' + '<p class="muted">«' + esc(p.title) + '». ИИлона только предлагает — до вашего подтверждения ничего не меняется. Результат попадёт в ЧЕРНОВИК, на сайт — после «🚀 Опубликовать».</p>' + notesBlock('') + AIH.map(function (t) { return '<button class="btn' + (t[0] === 'full' ? ' pri' : '') + '" data-a="aihrun" data-id="' + esc(id) + '" data-t="' + t[0] + '" type="button">' + t[1] + '</button>'; }).join('') + '<button class="btn" data-a="aiseo" data-id="' + esc(id) + '" type="button">🔎 SEO-описание и Alt от ИИлоны</button><button class="btn" data-a="passopen" data-id="' + esc(id) + '" type="button">🪪 SEO-паспорт: Кому / Повод</button><div id="aih-err" class="adm-err"></div><button class="btn" data-a="mclose" type="button">Закрыть</button>');
  }
  function aiFiltTxt(o, names) { return Object.keys(o || {}).map(function (k) { return (names[k] || k) + ': ' + o[k].join(', '); }).join('\n') || '—'; }
  function aiHelpCmp(id, r) {
    var fn = {}; (r.filters || []).forEach(function (f) { fn[f.id] = f.title; }); var on = {}; (r.options || []).forEach(function (o) { on[o.id] = o.title; });
    var optTxt = function (s) { return String(s || '').split(',').filter(Boolean).map(function (x) { return on[x] || x; }).join(', ') || '—'; }, rows = [];
    var row = function (k, lbl, was, now, off) { rows.push('<div class="box"><label class="chk"><input type="checkbox" class="aih-ck" data-k="' + k + '"' + (off ? '' : ' checked') + '> <b>' + lbl + '</b></label><div class="muted">Было:</div><div class="pre">' + esc(was || '—') + '</div><div class="muted">Стало:</div><div class="pre aih-new">' + esc(now) + '</div></div>'); };
    if (r.after.description !== undefined) row('description', 'Описание', r.before.description, r.after.description);
    if (r.after.seoq !== undefined) row('seoq', '🔍 Поисковые запросы (SEO для Google и Яндекс)', r.before.seoq, r.after.seoq);
    if (r.after.compound !== undefined) row('compound', 'Состав', r.before.compound, r.after.compound);
    if (r.after.filt !== undefined) row('filt', 'Метки фильтра', aiFiltTxt(r.before.filt, fn), aiFiltTxt(r.after.filt, fn));
    if (r.after.price !== undefined) row('price', 'Цена, ₸ (по окончательным ценам Прайса)', H.money(r.before.price) + ' ₸', H.money(r.after.price) + ' ₸ — ' + (r.priceNote || ''), true);
    if (r.after.opts !== undefined) row('opts', 'Добавки', optTxt(r.before.opts), optTxt(r.after.opts));
    if (!rows.length) { modal('<h2>✨ Помощь ИИ</h2><p>ИИ не предложил изменений.</p><button class="btn" data-a="mclose" type="button">Закрыть</button>'); return; }
    A.aih = { id: id, r: r };
    modal('<h2>✨ Было / Стало</h2><p class="muted">Снимите галочку у того, что менять не нужно.</p>' + rows.join('') + '<div id="aih-err" class="adm-err"></div><button class="btn pri" data-a="aihok" type="button">✅ Применить в черновик</button><button class="btn" data-a="mclose" type="button">🚫 Отмена — ничего не менять</button>');
  }
  function aiHelpApply(t) {
    var h = A.aih, p = A.shop.products.filter(function (x) { return x.id === h.id; })[0]; if (!p) return; var on = {}; document.querySelectorAll('.aih-ck').forEach(function (c) { if (c.checked) on[c.getAttribute('data-k')] = 1; });
    if (!Object.keys(on).length) return closeModal();
    var filt = JSON.parse(JSON.stringify(p.filt || {})); if (on.filt) Object.keys(h.r.after.filt || {}).forEach(function (k) { filt[k] = h.r.after.filt[k]; });
    var pl = { id: p.id, category: p.category, base: on.price ? h.r.after.price : p.base, discount: p.discount, description: on.description ? h.r.after.description : p.description, compound: on.compound ? h.r.after.compound : (p.compound || ''), seoq: on.seoq ? h.r.after.seoq : (p.seoq || ''), colors: p.colors, parts: p.parts, photos: p.photos, hit: p.hit, hidden: p.hidden, filt: filt };
    if (on.opts) pl.opts = h.r.after.opts || '';
    lock(t, '⏳ Сохраняем…');
    call('adm_prodSave', pl).then(function () { closeModal(); return refresh(); }).then(function () { toast('✅ Применено в ЧЕРНОВИК — нажмите «🚀 Опубликовать», чтобы увидели покупатели', 5000); }).catch(function (e) { unlock(t); var el = $('#aih-err'); if (el) { el.style.display = 'block'; el.textContent = msg(e); } });
  }

  /* ================= v2.2.5: «✨ Помощь ИИ» в фильтрах, опциях и текстах ================= */
  function aiBlkRow(i, lbl, was, now) { return '<div class="box"><label class="chk"><input type="checkbox" class="aib-ck" data-i="' + i + '" checked> <b>' + esc(lbl) + '</b></label><div class="muted">Было:</div><div class="pre">' + esc(was || '—') + '</div><div class="muted">Стало:</div><div class="pre aih-new">' + esc(now) + '</div></div>'; }
  function aiBlkRun(t, k) {
    if (k === 'filters') flHarvest();
    lock(t, '⏳ ИИ думает…');
    call('adm_aiBlock', { kind: k, filters: k === 'filters' ? A.fl : undefined }).then(function (r) { unlock(t); aiBlkShow(k, r); }).catch(function (e) { unlock(t); toast(msg(e), 5000); });
  }
  function aiBlkShow(k, r) {
    var rows = [], items = [];
    if (k === 'filters') {
      (r.items || []).forEach(function (x) { var f = A.fl.filter(function (y) { return y.id === x.id; })[0]; if (!f) return; var have = {}; f.values.forEach(function (v) { have[v.trim().toLowerCase()] = 1; }); var add = (x.add || []).map(function (v) { return String(v).trim(); }).filter(function (v) { return v && !have[v.toLowerCase()]; }); if (!add.length) return; items.push({ id: f.id, add: add }); rows.push(aiBlkRow(items.length - 1, f.icon + ' ' + f.title, f.values.filter(Boolean).join(', '), f.values.filter(Boolean).concat(add).join(', '))); });
    } else if (k === 'options') {
      var have2 = {}; (A.opItems || []).forEach(function (o) { have2[o.title.trim().toLowerCase()] = 1; });
      (r.items || []).forEach(function (x) { var ti = String(x.title || '').trim(); if (!ti || have2[ti.toLowerCase()]) return; items.push({ title: ti, hint: String(x.hint || '').trim() }); rows.push(aiBlkRow(items.length - 1, '➕ ' + ti, '(такой опции нет)', ti + (x.hint ? ' — ' + x.hint : ''))); });
    } else {
      [['delivery', '🚚 Доставка и оплата', 'tx-del'], ['faq', '❓ Частые вопросы', 'tx-faq'], ['care', '💡 Памятка по уходу', 'tx-care']].forEach(function (q) { var n = String((r.texts || {})[q[0]] || '').trim(), el = $('#' + q[2]); if (!n || !el || n === el.value.trim()) return; items.push({ f: q[2], v: n }); rows.push(aiBlkRow(items.length - 1, q[1], el.value, n)); });
    }
    if (!rows.length) { modal('<h2>✨ Помощь ИИ</h2><p>ИИ не предложил изменений.</p><button class="btn" data-a="mclose" type="button">Закрыть</button>'); return; }
    A.aib = { k: k, items: items };
    modal('<h2>✨ Было / Стало</h2><p class="muted">Снимите галочку у того, что менять не нужно. ' + (k === 'options' ? 'Новые опции создаются ВЫКЛЮЧЕННЫМИ с ценой 0 — проверьте и включите сами.' : 'Изменения встанут в форму — затем нажмите «💾 Сохранить».') + '</p>' + rows.join('') + '<button class="btn pri" data-a="aiblkok" type="button">✅ Применить</button><button class="btn" data-a="mclose" type="button">🚫 Отмена — ничего не менять</button>');
  }
  function aiBlkApply(t) {
    var h = A.aib; if (!h) return; var on = []; document.querySelectorAll('.aib-ck').forEach(function (c) { if (c.checked) on.push(h.items[+c.getAttribute('data-i')]); });
    if (!on.length) return closeModal();
    if (h.k === 'filters') { on.forEach(function (x) { var f = A.fl.filter(function (y) { return y.id === x.id; })[0]; if (f) f.values = f.values.filter(Boolean).concat(x.add); }); closeModal(); flDraw(); toast('✅ Значения добавлены в форму — нажмите «💾 Сохранить фильтры»', 5000); return; }
    if (h.k === 'texts') { on.forEach(function (x) { var el = $('#' + x.f); if (el) el.value = x.v; }); closeModal(); toast('✅ Тексты подставлены — нажмите «💾 Сохранить тексты»', 5000); return; }
    lock(t, '⏳ Создаём…');
    var chain = Promise.resolve(); on.forEach(function (x) { chain = chain.then(function () { return call('adm_optionSave', { nid: rnd(), title: x.title, price: 0, hint: x.hint, hidden: 1 }); }); });
    chain.then(function () { closeModal(); return optsLoad(); }).then(function () { toast('✅ Опции добавлены (выключены) — задайте цену и включите', 5000); }).catch(function (e) { unlock(t); toast(msg(e)); });
  }
  /* ---- движки ИИ и BYOK (AES-256-GCM в браузере) ---- */
  var ENG = [['gemini_pro', '💎 Google Gemini Pro + Nano Banana'], ['openai', '🟣 OpenAI GPT-4o'], ['claude', '🟠 Anthropic Claude Sonnet']];
  function engHTML() {
    var by = (A.aic && A.aic.byok) || {};
    return '<div class="box"><h3>🧠 ИИ-движок</h3><div class="box" style="border-color:#2e7d32"><b>🟢 Google Gemini 3.5 Flash Lite + 4 Hydrogen</b><div class="muted">Активен. Ключ хранится в «Свойствах скрипта».</div></div>' +
      ENG.map(function (e) { return '<div class="box" style="opacity:.6;filter:grayscale(1)"><b>' + e[1] + '</b><div class="muted">🔒 Не активен' + (by[e[0]] ? ' · 🔑 ключ сохранён (зашифрован)' : '') + '</div><div class="adm-row"><button class="chip" data-a="byok" data-id="' + e[0] + '" type="button">🔑 Подключить свой ключ (BYOK)</button>' + (by[e[0]] ? '<button class="chip" data-a="byokdel" data-id="' + e[0] + '" type="button">🗑️ Удалить ключ</button>' : '') + '</div></div>'; }).join('') +
      '<p class="muted">BYOK: ключ шифруется в вашем браузере (AES-256-GCM, ключ выводится из мастер-пароля) и уходит в шлюз только в зашифрованном виде. Платные движки пока не включены — ключ лишь хранится.</p></div>';
  }
  function b64(u8) { var s = ''; for (var i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); return btoa(s); }
  function byokEncrypt(pass, key) {
    var enc = new TextEncoder(), salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    return crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveKey']).then(function (km) {
      return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: salt, iterations: 200000, hash: 'SHA-256' }, km, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
    }).then(function (k) { return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, k, enc.encode(key)); }).then(function (ct) {
      var c = new Uint8Array(ct), all = new Uint8Array(16 + 12 + c.length); all.set(salt, 0); all.set(iv, 16); all.set(c, 28); return 'v1:' + b64(all);
    });
  }
  function auditBox() { return '<div class="box"><h3>📜 Журнал действий и копии</h3><div class="adm-row"><button class="chip" data-a="auditload" type="button">📜 Показать журнал</button><button class="chip" data-a="backupnow" type="button">💾 Сделать копию сейчас</button></div><p class="muted">Раз в неделю (воскресенье, ночью) таблица копируется на Google Диск владельца; хранятся 8 последних копий.</p><div id="aud-box"></div></div>'; }
  function x3Click(a, t, id) {
    switch (a) {
      case 'top5open': if (id && A.shop && A.shop.products.some(function (x) { return x.id === id; })) return setEditor(id, false); toast('Набор не найден (возможно, удалён)'); return;
      case 'chtog': t.className = 'chip' + (/on/.test(t.className) ? '' : ' on'); t.textContent = /on/.test(t.className) ? '🟢 Вкл' : '⚪ Выкл'; return;
      case 'chadd': A.chips.list = chRead(); A.chips.list.push({ id: '', label: 'Новая кнопка', on: true, kind: 'ask', text: '', cat: '', who: '', occ: '', tag: '', budget: 0 }); return chDraw();
      case 'chdel': var ci = +t.closest('.adm-chrow').getAttribute('data-ci'); A.chips.list = chRead(); A.chips.list.splice(ci, 1); return chDraw();
      case 'chreset': return call('adm_aiChips', { save: true, chips: [] }).then(function () { A.chips = null; $('#chbox').remove(); chipsBox(); toast('↩️ Возвращён стандартный набор кнопок'); }).catch(function (e) { toast(msg(e)); });
      case 'chsave': A.chips.list = chRead(); lock(t, '⏳'); return call('adm_aiChips', { save: true, chips: A.chips.list }).then(function (r) { unlock(t); A.chips = { list: r.chips, cats: r.cats }; chDraw(); toast('✅ Кнопки чата сохранены — витрина подхватит при следующем обновлении'); H.loadShop(); }).catch(function (e) { unlock(t); toast(msg(e)); });
      case 'seoauto': case 'seoautof': lock(t, '⏳ Размечаю все наборы…'); return call('adm_seoAuto', { force: a === 'seoautof' }).then(function (r) { unlock(t); var el = $('#seo-auto-res'), w = r.who || {}, o = r.occ || {}; if (el) el.innerHTML = '✅ Размечено наборов: <b>' + r.n + '</b> (ручных пропущено: ' + r.skipped + '; новых SEO-описаний: ' + r.seo_new + ').<br>Кому: девочке ' + (w.g || 0) + ' · мальчику ' + (w.b || 0) + ' · ребёнку ' + (w.k || 0) + ' · взрослому ' + (w.a || 0) + ' · всем ' + (w.x || 0) + '.<br>Повод: день рождения ' + (o.b || 0) + ' · выписка ' + (o.d || 0) + ' · юбилей ' + (o.j || 0) + ' · свадьба ' + (o.w || 0) + ' · без повода ' + (o.none || 0) + '.'; toast('✅ SEO-паспорт заполнен: ' + r.n); H.loadShop(); }).catch(function (e) { unlock(t); toast(msg(e)); });
      case 'passopen': lock(t, '⏳'); return call('adm_seoPass', { id: id }).then(function (r) { unlock(t); var sel = function (i, o, v) { return '<select id="' + i + '">' + o.map(function (x) { return '<option value="' + x[0] + '"' + (v === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select>'; };
        modal('<h2>🪪 SEO-паспорт набора</h2><p class="muted">' + (r.auto ? 'Сейчас определён автоматически. ' : r.m ? 'Исправлен вручную. ' : '') + 'После сохранения автозаполнение эту карточку не затрёт.</p><label>Кому</label>' + sel('ps-w', CH_WHO.slice(1), r.w) + '<label>Повод</label>' + sel('ps-o', [['', 'без повода']].concat(CH_OCC.slice(1)), r.o) + '<label>Теги поиска (через запятую)</label><input id="ps-t" value="' + esc(r.t || '') + '" maxlength="60"><div id="ed-err" class="adm-err"></div><button class="btn pri" data-a="passsave" data-id="' + esc(id) + '" type="button">💾 Сохранить</button>'); }).catch(function (e) { unlock(t); toast(msg(e)); });
      case 'passsave': return call('adm_seoPass', { id: id, save: true, w: val('ps-w'), o: val('ps-o'), tags: val('ps-t') }).then(function () { closeModal(); toast('✅ SEO-паспорт сохранён'); H.loadShop(); }).catch(function (e) { var el = $('#ed-err'); if (el) { el.style.display = 'block'; el.textContent = msg(e); } });
      case 'nchip': var nt = $('#ai-notes'); if (nt) { var w = t.getAttribute('data-v'); if (nt.value.toLowerCase().indexOf(w.toLowerCase()) < 0) nt.value = (nt.value ? nt.value.replace(/[\s,]+$/, '') + ', ' : '') + w.toLowerCase(); } return;
      case 'ai2redo': return aiRedo();
      case 'ai2desc': return aiDescOnly();
      case 'aiseo': lock(t, '⏳ ИИлона пишет SEO…'); return call('adm_aiSeo', { id: id }).then(function (r) { var o = {}; o[id] = r; return call('adm_seoSave', { items: o }).then(function () { unlock(t); var el = $('#aih-err'); if (el) { el.style.display = 'block'; el.style.color = 'inherit'; el.textContent = '✅ Сохранено. Описание: ' + r.d + ' | Alt: ' + r.a; } }); }).catch(function (e) { unlock(t); var el = $('#aih-err'); if (el) { el.style.display = 'block'; el.textContent = msg(e); } });
      case 'seosave': return seoSave(t);
      case 'seocopy': return seoCopy(t.getAttribute('data-v') || '', t.getAttribute('data-ok') || 'Скопировано');
      case 'seomap': return seoCopy(seoSitemap(), 'sitemap.xml скопирован');
      case 'seorobots': return seoCopy(seoRobots(), 'robots.txt скопирован');
      case 'seodl': return seoDownload();
      case 'seotpl': return seoTemplate(t);
      case 'seohead': return seoCopy(seoHeadSnippet(), 'Код для <head> скопирован');
      case 'aihelp': return aiHelpWin(id || (A.ed && A.ed.id));
      case 'aihrun': lock(t, '⏳ ИИ смотрит фото…'); return call('adm_aiHelp', { id: id, task: t.getAttribute('data-t'), mode: aihModeGet(), notes: val('ai-notes').trim().slice(0, 500) }).then(function (r) { closeModal(); aiHelpCmp(id, r); }).catch(function (e) { unlock(t); var el = $('#aih-err'); if (el) { el.style.display = 'block'; if (e && (e.code === 'no_options' || e.code === 'opts_off')) el.innerHTML = '<button class="btn" data-a="aihopts" type="button">' + esc(msg(e)) + ' 👉</button>'; else el.textContent = msg(e); } });
      case 'aihopts': closeModal(); A.view = 'options'; setDrawer(false); return draw();
      case 'aihmode': A.aihMode = t.getAttribute('data-m'); document.querySelectorAll('.aih-mode').forEach(function (b) { var on = b === t; b.classList.toggle('on', on); var l = ''; AIHM.forEach(function (m) { if (m[0] === b.getAttribute('data-m')) l = m[1]; }); b.textContent = (on ? '🔘 ' : '⚪ ') + l; }); return;
      case 'aiblk': return aiBlkRun(t, t.getAttribute('data-k'));
      case 'aiblkok': return aiBlkApply(t);
      case 'aihok': return aiHelpApply(t);
      case 'byok': A.byokE = id; modal('<h2>🔑 Свой ключ (BYOK)</h2><p class="muted">' + esc((ENG.filter(function (x) { return x[0] === id; })[0] || [])[1] || '') + '. Ключ будет зашифрован в браузере и сохранён в шлюзе без возможности прочитать его без вашего мастер-пароля.</p>' + pwField('by-m', 'Мастер-пароль (для шифрования)') + '<input id="by-k" type="password" autocomplete="off" placeholder="Ваш API-ключ"><div id="by-r"></div><button class="btn pri" data-a="byoksave" type="button">🔐 Зашифровать и сохранить</button><button class="btn" data-a="mclose" type="button">Закрыть</button>'); return;
      case 'byoksave': var mp = val('by-m'), k = val('by-k').trim(); if (mp.length < 6 || k.length < 10) { $('#by-r').innerHTML = info('Введите мастер-пароль и ключ.', true); return; } lock(t, '⏳'); return byokEncrypt(mp, k).then(function (blob) { return call('adm_byok', { engine: A.byokE, blob: blob }); }).then(function (r) { A.aic.byok = r.byok; $('#by-k').value = ''; $('#by-m').value = ''; closeModal(); drawAiSet(); toast('🔐 Ключ сохранён в зашифрованном виде'); }).catch(function (e) { unlock(t); $('#by-r').innerHTML = info(esc(msg(e)), true); });
      case 'byokdel': if (!confirm('Удалить сохранённый ключ?')) return; return call('adm_byok', { engine: id, del: true }).then(function (r) { A.aic.byok = r.byok; drawAiSet(); toast('🗑️ Ключ удалён'); }).catch(function (e) { toast(msg(e)); });
      case 'auditload': return call('adm_audit').then(function (r) { $('#aud-box').innerHTML = '<p class="muted">Последняя копия: ' + esc(r.backup_at || 'ещё не делалась') + (r.trigger ? ' · еженедельный автобэкап включён' : ' · автобэкап не включён (нажмите «Сделать копию сейчас»)') + '</p>' + (r.items.length ? r.items.map(function (x) { return '<div class="muted">' + esc(x.time) + ' · ' + esc(x.who) + ' · ' + esc(x.action) + (x.detail ? ' · ' + esc(x.detail) : '') + '</div>'; }).join('') : '<p class="muted">Журнал пока пуст.</p>'); }).catch(function (e) { $('#aud-box').innerHTML = info(esc(msg(e)), true); });
      case 'backupnow': lock(t, '⏳ Копирую…'); return call('adm_backupNow').then(function (r) { unlock(t); toast('💾 Копия создана: ' + r.name, 5000); }).catch(function (e) { unlock(t); toast(msg(e)); });
    }
  }

  /* ---------- v2.2.15: локальный авто-вход, защищённый глоссарий, «🎓 Демо-тренажёр», «📖 Глоссарий и сценарии» ---------- */
  function autoLogin(pw) {   // вызывается из app.js только на localhost / 127.0.0.1, пароль приходит из Единого Пульта одноразово и нигде не хранится
    shell(); $('.adm-top').innerHTML = ''; $('.adm-back').innerHTML = ''; $('.adm-drawer').innerHTML = ''; setDrawer(false); $('.adm-ban').innerHTML = ''; $('.adm-main').innerHTML = '';
    modal('<h2>⏳ Вхожу…</h2><p class="muted">Локальный вход из Единого Пульта.</p>');
    var p = pw; pw = null;
    return H.api('adm_login', { pw: p, ttl: ttlGet() }).then(function (r) {
      p = null; S.admT = r.token; ssave(r.token, r.expiresAt); A = { t: r.token, path: [], view: 'floors', q: '', flt: 'all', hide: false, stock: null };
      closeModal(); return refresh();
    }).catch(function () { p = null; loginUI(); var er = $('#adm-err'); if (er) er.textContent = 'Авто-вход не удался. Введите пароль вручную.'; });
  }
  /* ---------- v2.2.16: видео набора — загрузка с телефона (до 19,9 МБ) и встроенный визуальный резак ---------- */
  var VMAX = 19.9 * 1024 * 1024, VT = null;
  function vidMb(n) { return String(Math.round(n / 1048576 * 10) / 10).replace('.', ','); }
  function vidTime(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
  function setVideoDraw() {
    var e = A.ed, el = $('#ed-video'); if (!el || !e) return;
    el.innerHTML = (e.vup ? '<p class="muted">⏳ ' + esc(e.vup) + '</p>' : '') +
      (e.video ? '<div class="box">🎬 Видео привязано к набору. Покупатели увидят «🎬 Видеообзор» после «🚀 Опубликовать изменения».</div><button class="chip" data-a="viddel" type="button">🗑️ Убрать видео</button>' : '<p class="muted">Видео не привязано: загрузите ролик с телефона или возьмите со «Склада фото и видео».</p>') +
      '<div id="ed-vlist"></div>';
  }
  function vidPicked(inp) {
    var f = inp.files && inp.files[0]; inp.value = ''; if (!f || !A.ed) return;
    if (!/^video\//i.test(f.type || '') && !/\.(mp4|mov|m4v|webm)$/i.test(f.name || '')) return toast('Нужен видеофайл (MP4, MOV или WebM).');
    if (f.size <= VMAX) return vidSend(f, f.type || 'video/mp4');
    vidTrimOpen(f);   // тяжелее 19,9 МБ — открывается встроенный резак
  }
  function readDataUrl(blob) { return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(r.result); }; r.onerror = function () { rej({ code: 'bad_video' }); }; r.readAsDataURL(blob); }); }
  function vidSend(blob, mime) {
    var e = A.ed; if (!e) return Promise.resolve();
    if (blob.size > VMAX) { toast('Ролик всё ещё тяжелее 19,9 МБ — сократите фрагмент.'); return Promise.resolve(); }
    e.vup = 'Загружается видео (' + vidMb(blob.size) + ' МБ)…'; setVideoDraw();
    return readDataUrl(blob).then(function (d) {
      if (!/^data:video\//.test(d)) d = d.replace(/^data:[^,]*/, 'data:' + String(mime || 'video/mp4').split(';')[0] + ';base64');
      return call('adm_videoUp', { data: d, label: e.p ? e.p.title : '' });
    }).then(function (r) { e.video = r.vid; e.vup = ''; setVideoDraw(); toast('✅ Видео загружено — нажмите «💾 Сохранить»', 3500); }).catch(function (x) { e.vup = ''; setVideoDraw(); toast(msg(x)); });
  }
  function vidTrimOpen(file) {
    var e = A.ed, vl = $('#ed-vlink'); if (vl) e.vlink = vl.value;
    var url = URL.createObjectURL(file); VT = { file: file, url: url, dur: 0, a: 0, b: 1000, busy: false };
    modal('<h2>✂️ Резак видео (до 19,9 МБ)</h2><p class="muted">Ролик весит ' + vidMb(file.size) + ' МБ — больше лимита витрины (19,9 МБ). Выберите нужный фрагмент ползунками «Начало» и «Конец».</p>' +
      '<video id="vt-video" class="vt-video" controls playsinline preload="metadata" src="' + url + '"></video>' +
      '<label>Начало: <b id="vt-al">0:00</b></label><input id="vt-a" data-a="vta" type="range" min="0" max="1000" value="0">' +
      '<label>Конец: <b id="vt-bl">0:00</b></label><input id="vt-b" data-a="vtb" type="range" min="0" max="1000" value="1000">' +
      '<div id="vt-cnt" class="vt-cnt">⏳ Читаю ролик…</div><div id="vt-err" class="adm-err"></div><div id="vt-prog" class="muted"></div>' +
      '<button class="btn pri" data-a="vtgo" id="vt-go" type="button" disabled>✅ Обрезать и загрузить</button><button class="btn" data-a="vtcancel" type="button">← Отмена</button>');
    var v = $('#vt-video');
    function ready() {
      if (!isFinite(v.duration)) { v.onseeked = function () { v.onseeked = null; v.currentTime = 0; setTimeout(ready, 50); }; v.currentTime = 1e7; return; }   // WebM без длительности
      VT.dur = v.duration; vidTrimUpd();
    }
    v.onloadedmetadata = ready;
    v.onerror = function () { var er = $('#vt-err'); if (er) er.textContent = 'Браузер не смог открыть этот ролик. Отправьте его в Телеграм-канал: ролик до 19,9 МБ появится на складе.'; };
  }
  function vidTrimUpd(which) {
    if (!VT || !VT.dur) return;
    var a = $('#vt-a'), b = $('#vt-b'); if (!a || !b) return;
    var av = +a.value, bv = +b.value, gap = Math.min(900, Math.ceil(1000 * 0.5 / VT.dur));
    if (av > bv - gap) { if (which === 'a') { av = Math.max(0, bv - gap); a.value = av; } else { bv = Math.min(1000, av + gap); b.value = bv; } }
    VT.a = av; VT.b = bv; var seg = VT.dur * (bv - av) / 1000, est = VT.file.size * seg / VT.dur, ok = est <= VMAX;
    $('#vt-al').textContent = vidTime(VT.dur * av / 1000); $('#vt-bl').textContent = vidTime(VT.dur * bv / 1000);
    var c = $('#vt-cnt'); c.className = 'vt-cnt ' + (ok ? 'vt-ok' : 'vt-bad');
    c.textContent = (ok ? '🟢 ' : '🔴 ') + 'Фрагмент ' + vidTime(seg) + ' · примерно ' + vidMb(est) + ' МБ из 19,9 МБ' + (ok ? ' — подходит' : ' — слишком тяжёлый, сократите');
    $('#vt-go').disabled = !ok || VT.busy;
    var v = $('#vt-video'); if (v && !VT.busy && which) { try { v.currentTime = VT.dur * (which === 'a' ? av : bv) / 1000; } catch (x) {} }
  }
  function vidTrimClose(back) { if (VT && VT.url) { try { URL.revokeObjectURL(VT.url); } catch (x) {} } VT = null; if (back && A.ed) setForm(); }
  function vidTrimGo() {
    var T = VT, v = $('#vt-video'), er = $('#vt-err'), pr = $('#vt-prog'); if (!T || T.busy || !v) return;
    var cap = v.captureStream || v.mozCaptureStream;
    if (!cap || !window.MediaRecorder) { er.textContent = 'Этот браузер не умеет вырезать видео. Отправьте ролик в Телеграм-канал, обрежьте его ножницами в Телеграме или выберите ролик покороче.'; return; }
    var a = T.dur * T.a / 1000, b = T.dur * T.b / 1000, seg = b - a;
    var mts = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'], mt = '';
    for (var i = 0; i < mts.length; i++) { try { if (MediaRecorder.isTypeSupported(mts[i])) { mt = mts[i]; break; } } catch (x) {} }
    var vbps = Math.max(300000, Math.min(T.file.size * 8 / T.dur, 17.5 * 1048576 * 8 / seg - 128000));   // вес фрагмента не выходит за лимит
    T.busy = true; er.textContent = ''; $('#vt-go').disabled = true; $('#vt-a').disabled = true; $('#vt-b').disabled = true;
    var chunks = [], rec = null, done = false, tm = null;
    function fail(t) { if (done) return; done = true; clearTimeout(tm); try { v.pause(); } catch (x) {} T.busy = false; er.textContent = t; pr.textContent = ''; $('#vt-a').disabled = false; $('#vt-b').disabled = false; vidTrimUpd(); }
    function finish() {
      if (done) return; done = true; clearTimeout(tm); try { v.pause(); } catch (x) {}
      var type = String((rec && rec.mimeType) || mt || 'video/webm').split(';')[0], blob = new Blob(chunks, { type: type });
      if (!blob.size) { done = false; return fail('Не удалось вырезать фрагмент. Попробуйте другой фрагмент.'); }
      if (blob.size > VMAX) { done = false; return fail('Фрагмент получился ' + vidMb(blob.size) + ' МБ — всё ещё тяжелее 19,9 МБ. Сократите его ползунками.'); }
      vidTrimClose(false); VT = null; setForm(); vidSend(blob, type);
    }
    try {
      v.pause(); v.onseeked = function () {
        v.onseeked = null;
        try {
          var stream = cap.call(v); rec = new MediaRecorder(stream, mt ? { mimeType: mt, videoBitsPerSecond: vbps, audioBitsPerSecond: 96000 } : { videoBitsPerSecond: vbps });
          rec.ondataavailable = function (ev) { if (ev.data && ev.data.size) chunks.push(ev.data); };
          rec.onstop = finish; rec.onerror = function () { fail('Запись фрагмента не удалась.'); };
          rec.start(500); v.muted = false; v.ontimeupdate = function () { var k = Math.max(0, Math.min(1, (v.currentTime - a) / seg)); pr.textContent = '✂️ Вырезаю фрагмент… ' + Math.round(k * 100) + '%'; if (v.currentTime >= b - 0.05) { v.ontimeupdate = null; try { rec.stop(); } catch (x) { finish(); } } };
          v.onended = function () { try { rec.stop(); } catch (x) { finish(); } };
          var pp = v.play(); if (pp && pp.catch) pp.catch(function () { fail('Браузер не дал запустить воспроизведение. Нажмите «Обрезать и загрузить» ещё раз.'); });
          tm = setTimeout(function () { try { rec.stop(); } catch (x) { finish(); } }, (seg + 10) * 1000);
        } catch (x2) { fail('Этот браузер не смог вырезать видео. Отправьте ролик в Телеграм-канал или выберите ролик покороче.'); }
      };
      v.currentTime = a;
    } catch (x3) { fail('Не удалось начать обрезку.'); }
  }
  var DM = { sc: null, step: 0, scr: '', sel: '', list: false, back: [] };
  function dmReset() { DM = { sc: null, step: 0, scr: '', sel: '', list: false, back: [] }; }
  function loadGl() {
    if (A.gl) return Promise.resolve(A.gl);
    return call('adm_glossary').then(function (r) { A.gl = r; return r; });
  }
  function glScr(id) { var g = A.gl && A.gl.glossary; return g ? (g.screens.filter(function (x) { return x.id === id; })[0] || null) : null; }
  function glBtn(scr, k) { var s = glScr(scr); return s ? (s.b.filter(function (b) { return b.k === k; })[0] || null) : null; }
  function glFirst(scr) { var s = glScr(scr); return s && s.b.length ? s.b[0] : null; }
  function glFail(e) { var m = $('.adm-main'); if (m) m.innerHTML = '<h2>⚠️ Глоссарий не загрузился</h2><div class="adm-err" style="display:block">' + esc(msg(e)) + '</div><p class="muted">Глоссарий отдаёт только шлюз после входа по паролю. Загрузите свежий шлюз в Apps Script и сделайте новое развёртывание.</p>'; }
  function dmBlocks(b) {
    return '<div class="dm-blk"><b>1) Что это и зачем</b><p>' + esc(b.tip) + '</p></div><div class="dm-blk"><b>2) Что откроется после нажатия</b><p>' + esc(b.o) + '</p></div><div class="dm-blk"><b>3) Чем закончится</b><p>' + esc(b.e) + '</p></div>' +
      (b.i ? '<button class="btn pri" data-a="dmin" data-id="' + esc(b.i) + '" type="button">👉 Посмотреть, что откроется внутри</button>' : '');
  }
  function dmScreen(sid, hl, sel) {
    var s = glScr(sid); if (!s) return '<p class="muted">Экран не найден.</p>';
    return '<div class="dm-scr" data-scr="' + esc(sid) + '"><div class="dm-st">' + esc(s.t) + '</div><p class="muted">' + esc(s.d) + '</p><div class="dm-bs">' + s.b.map(function (b) {
      return '<button class="chip dm-b' + (hl === b.k ? ' dm-hl' : '') + (sel === b.k ? ' dm-sel' : '') + '" data-a="dmb" data-k="' + esc(b.k) + '" type="button">' + esc(b.l) + '</button>';
    }).join('') + '</div></div>';
  }
  function dmOut() {
    var g = A.gl.glossary, b = DM.sel ? glBtn(DM.scr, DM.sel) : null, h = '';
    if (!b) return '';
    if (DM.sc >= 0 && DM.back.length) { /* свободный осмотр окна — жёлтый баннер отключён */ } else if (DM.sc >= 0) { var st = g.scenarios[DM.sc].s[DM.step]; h += (st.btn && DM.scr === st.scr && DM.sel === st.btn) ? '<div class="ok dm-v">✅ Верно!</div>' : '<div class="dm-v dm-bad">ℹ️ Это другая кнопка — но вот что она делает. В этом шаге нужна подсвеченная.</div>'; }
    return h + '<div class="box dm-box"><b>' + esc(b.l) + '</b>' + dmBlocks(b) + '</div>';
  }
  function dmDraw() {
    var m = $('.adm-main'); if (!m || A.view !== 'demo') return;
    var g = A.gl.glossary, h = '<h2>🎓 Демо-тренажёр (Обучение)</h2><button class="chip gt-tog" data-a="gtog" type="button">' + gtLabel() + '</button><div class="dm-wrap"><div class="dm-note">🧪 Это безопасная копия Админки: ничего не отправляется и не меняется в магазине.</div>';
    if (DM.sc === null) {
      h += '<p class="muted">Выберите сценарий — тренажёр проведёт по шагам и подсветит нужную кнопку.</p>' + g.scenarios.map(function (s, i) { return '<button class="btn dm-sc" data-a="dmsc" data-id="' + i + '" type="button">' + esc(s.t) + ' <small>· ' + s.s.length + ' шаг.</small></button>'; }).join('') + '<button class="btn pri" data-a="dmfree" type="button">🧭 Свободный режим</button>';
    } else if (DM.sc >= 0) {
      var sc = g.scenarios[DM.sc], st = sc.s[DM.step], last = DM.step >= sc.s.length - 1;
      h += '<button class="chip" data-a="dmhome" type="button">← К списку</button><h3>' + esc(sc.t) + '</h3><div class="dm-step">Шаг ' + (DM.step + 1) + ' из ' + sc.s.length + '</div><div class="dm-txt">' + esc(st.t) + '</div>' +
        (DM.back.length ? '<p class="dm-free">🔍 Свободный осмотр окна. Нажимайте на любые кнопки для справки или вернитесь кнопкой «← Вернуться»</p>' : st.btn ? '<p class="muted">Нажмите подсвеченную кнопку на экране ниже.</p>' : '<p class="muted">Здесь просто прочитайте — нажимать ничего не нужно.</p>') +
        (DM.back.length ? '<button class="chip" data-a="dmbk" type="button">← Вернуться</button>' : '') +
        dmScreen(DM.scr, DM.scr === st.scr ? st.btn : '', DM.sel) + '<div id="dm-out">' + dmOut() + '</div>' +
        '<div class="adm-row">' + (DM.step ? '<button class="btn" data-a="dmprev" type="button">← Предыдущий шаг</button>' : '<button class="btn" data-a="dmhome" type="button">← К списку сценариев</button>') + '<button class="btn pri" data-a="dmnext" type="button">' + (last ? '🏁 Завершить' : (sc.s[DM.step + 1].scr !== st.scr ? '👉 Перейти к следующему шагу →' : 'Дальше →')) + '</button></div>';
    } else {
      h += '<button class="chip" data-a="dmhome" type="button">← К списку</button><h3>🧭 Свободный режим</h3><p class="muted">Выберите экран Админки и нажимайте на любые кнопки: тренажёр объяснит каждую.</p><div class="chips wrap">' +
        g.screens.map(function (s) { return '<button class="chip' + (DM.scr === s.id ? ' on' : '') + '" data-a="dmscr" data-id="' + esc(s.id) + '" type="button">' + esc(s.t) + '</button>'; }).join('') + '</div>';
      if (DM.scr) {
        var cs = glScr(DM.scr);
        h += (DM.back.length ? '<button class="chip" data-a="dmbk" type="button">← Вернуться</button>' : '') + dmScreen(DM.scr, '', DM.sel) + '<p class="muted">Первая кнопка уже описана ниже. Нажмите на любую другую — увидите её описание.</p><div id="dm-out">' + dmOut() + '</div>' +
          '<button class="chip' + (DM.list ? ' on' : '') + '" data-a="dmlist" type="button">📋 Показать описания всех кнопок списком</button>' +
          (DM.list && cs ? '<div class="dm-all">' + cs.b.map(function (b) { return '<div class="box dm-box"><b>' + esc(b.l) + '</b>' + dmBlocks(b) + '</div>'; }).join('') + '</div>' : '');
      }
    }
    m.innerHTML = h + '</div>';
  }
  function dmStep() { var st = A.gl.glossary.scenarios[DM.sc].s[DM.step]; DM.scr = st.scr || ''; DM.sel = ''; DM.back = []; }
  function drawDemo() {
    $('.adm-main').innerHTML = '<h2>🎓 Демо-тренажёр (Обучение)</h2><p class="muted">⏳ Загружаю…</p>';
    loadGl().then(function () { dmDraw(); }).catch(glFail);
  }
  function glText(b) { return '<div class="box dm-box"><b>' + esc(b.l) + '</b>' + dmBlocks(b).replace(/<button[\s\S]*?<\/button>/, '') + '</div>'; }
  function drawGloss() {
    $('.adm-main').innerHTML = '<h2>📖 Глоссарий и сценарии</h2><p class="muted">⏳ Загружаю…</p>';
    loadGl().then(function () {
      if (A.view !== 'gloss') return;
      var g = A.gl.glossary; A.glo = A.glo || {};
      var h = '<h2>📖 Глоссарий и сценарии</h2><div class="adm-row"><button class="chip gt-tog" data-a="gtog" type="button">' + gtLabel() + '</button><button class="btn pri" data-a="glsave" type="button">⬇️ Скачать инструкцию (.txt)</button></div><p class="muted">Всего описано кнопок: ' + g.n + '. Нажмите на название экрана, чтобы раскрыть описания кнопок.</p>';
      h += '<h3>🎬 Сценарии</h3>' + g.scenarios.map(function (s, i) { var id = 'sc' + i, o = !!A.glo[id]; return '<button class="btn dm-sc" data-a="glopen" data-id="' + id + '" type="button">' + (o ? '▼ ' : '▶ ') + esc(s.t) + '</button>' + (o ? '<ol class="dm-ol">' + s.s.map(function (x) { return '<li>' + esc(x.t) + '</li>'; }).join('') + '</ol>' : ''); }).join('');
      h += '<h3>🧩 Экраны и кнопки</h3>' + g.screens.map(function (s) { var o = !!A.glo[s.id]; return '<button class="btn dm-sc" data-a="glopen" data-id="' + esc(s.id) + '" type="button">' + (o ? '▼ ' : '▶ ') + esc(s.t) + ' <small>· ' + s.b.length + '</small></button>' + (o ? '<p class="muted">' + esc(s.d) + '</p>' + s.b.map(glText).join('') : ''); }).join('');
      $('.adm-main').innerHTML = h;
    }).catch(glFail);
  }
  /* ---------- v2.2.17: подчёркнутые термины глоссария, прыжок и возврат с автосохранением ---------- */
  var GT = { rx: null, list: [], snap: null, busy: false };
  function gtOn() { var v = ''; try { v = localStorage.getItem('ms_glterms') || ''; } catch (e) {} return v !== '0'; }
  function gtLabel() { return '🔤 Подсветка терминов: ' + (gtOn() ? 'Вкл' : 'Выкл'); }
  function gtBuild() {
    if (!A || !A.gl || !A.gl.glossary || !A.gl.glossary.terms) return false;
    if (GT.rx) return true;
    GT.list = A.gl.glossary.terms; var parts = [];
    GT.list.forEach(function (t, i) { parts.push('(' + t.rx + ')'); });
    try { GT.rx = new RegExp('(?<![A-Za-zА-Яа-яЁё0-9_-])(?:' + parts.join('|') + ')', 'i'); GT.each = GT.list.map(function (t) { return new RegExp('^(?:' + t.rx + ')$', 'i'); }); } catch (e) { GT.rx = null; return false; }
    return true;
  }
  function termify() {
    if (GT.busy || !root || !A || A.view === 'demo' || A.view === 'gloss') return;
    if (!gtOn()) return;
    if (!A.gl) { if (!A.glTry) { A.glTry = true; loadGl().then(function () { termify(); }).catch(function () {}); } return; }
    if (!gtBuild()) return;
    GT.busy = true;
    try {
      var m = $('.adm-main'); if (!m) { GT.busy = false; return; }
      Array.prototype.forEach.call(m.querySelectorAll('h2,h3,p.muted,.hq-b,label,.dm-note'), function (el) {
        if (el.querySelector('.gt') || el.closest('button,.dm-wrap,textarea,select')) return;
        var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null), n, done = false;
        while (!done && (n = w.nextNode())) {
          var p = n.parentNode; if (!p || p.closest('button,textarea,select,input,a,.gt,.hq')) continue;
          var mt = GT.rx.exec(n.nodeValue); if (!mt || !mt[0]) continue;
          var idx = -1; for (var i = 0; i < GT.each.length; i++) if (GT.each[i].test(mt[0])) { idx = i; break; }
          if (idx < 0) continue;
          var r = n.splitText(mt.index); r.splitText(mt[0].length);
          var sp = document.createElement('span'); sp.className = 'gt'; sp.setAttribute('data-a', 'gterm'); sp.setAttribute('data-i', idx); sp.setAttribute('role', 'button'); sp.setAttribute('tabindex', '0'); sp.textContent = r.nodeValue;
          r.parentNode.replaceChild(sp, r); done = true;
        }
      });
    } catch (e) {}
    GT.busy = false;
  }
  function gtUnwrap() {
    var m = $('.adm-main'); if (!m) return;
    GT.busy = true; Array.prototype.forEach.call(m.querySelectorAll('.gt'), function (s) { var p = s.parentNode; p.replaceChild(document.createTextNode(s.textContent), s); p.normalize(); }); GT.busy = false;
  }
  function gtPopClose() { var p = $('#gt-pop'); if (p) p.remove(); }
  function gtSave() {
    var mn = $('.adm-main'), md = $('.adm-modal'), fm = document.createDocumentFragment(), fd = document.createDocumentFragment();
    var sn = { view: A.view, main: fm, modal: fd, mcls: md ? md.className : 'adm-modal', y: mn ? mn.scrollTop : 0, my: md ? md.scrollTop : 0, wy: window.scrollY || 0, ry: root ? root.scrollTop : 0, sh: [] };
    sn.sh = Array.prototype.map.call(document.querySelectorAll('#adm .adm-sheet'), function (e) { return e.scrollTop; });
    while (mn && mn.firstChild) fm.appendChild(mn.firstChild);
    while (md && md.firstChild) fd.appendChild(md.firstChild);
    if (md) md.className = 'adm-modal';
    GT.snap = sn;
  }
  function gtBar() {
    var b = $('#gt-ret'); if (!GT.snap) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement('div'); b.id = 'gt-ret'; b.innerHTML = '<button class="btn pri" data-a="gback" type="button">← Вернуться к работе</button>'; root.appendChild(b); }
  }
  function gtJump(i, where) {
    var t = GT.list[i]; if (!t || !A.gl) return;
    gtPopClose(); setDrawer(false);
    if (GT.snap) { GT.snap = null; }
    gtSave();
    if (where === 'demo') {
      dmReset(); DM.sc = -1; DM.scr = t.scr; var f = glFirst(t.scr); DM.sel = f ? f.k : ''; A.view = 'demo'; draw();
    } else {
      A.glo = A.glo || {}; A.glo[t.scr] = true; A.view = 'gloss'; draw();
      setTimeout(function () { var el = document.querySelector('#adm .adm-main [data-a=glopen][data-id="' + t.scr + '"]'); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'start' }); }, 80);
    }
    gtBar();
  }
  function gtBack() {
    var sn = GT.snap; if (!sn) return; GT.snap = null; gtBar();
    var mn = $('.adm-main'), md = $('.adm-modal'); A.view = sn.view; DM.sc = null;
    drawDrawer();
    if (mn) { mn.innerHTML = ''; mn.appendChild(sn.main); mn.scrollTop = sn.y; }
    if (md) { md.innerHTML = ''; md.appendChild(sn.modal); md.className = sn.mcls; md.scrollTop = sn.my; }
    setTimeout(function () { if (mn) mn.scrollTop = sn.y; if (md) md.scrollTop = sn.my; var sh = document.querySelectorAll('#adm .adm-sheet'); Array.prototype.forEach.call(sh, function (e, k) { e.scrollTop = sn.sh[k] || 0; }); window.scrollTo(0, sn.wy); if (root) root.scrollTop = sn.ry; }, 30);
    toast('Вы вернулись к работе — всё на месте.', 2500);
  }
  function gtTog(inGl) {
    var on = !gtOn(); try { localStorage.setItem('ms_glterms', on ? '1' : '0'); } catch (e) {}
    if (!on) gtUnwrap(); else termify();
    drawDrawer(); var b = document.querySelectorAll('#adm .gt-tog'); Array.prototype.forEach.call(b, function (x) { x.textContent = gtLabel(); });
    toast(on ? '🔤 Подсветка терминов включена' : '🔤 Подсветка терминов выключена', 2000);
  }
  var EXT = {
    retry: function () { retry(); },
    gterm: function (t) {
      var i = +t.getAttribute('data-i'), x = GT.list[i]; if (!x) return; gtPopClose();
      var p = document.createElement('div'); p.id = 'gt-pop'; p.innerHTML = '<div class="gt-in"><b>' + esc(x.w) + '</b><p>' + esc(x.t) + '</p><button class="btn" data-a="gtdm" data-i="' + i + '" type="button">🎓 Показать в тренажёре</button><button class="btn" data-a="gtgl" data-i="' + i + '" type="button">📖 Открыть в глоссарии</button><button class="chip" data-a="gtclose" type="button">✕ Закрыть</button></div>';
      root.appendChild(p);
    },
    gtdm: function (t) { gtJump(+t.getAttribute('data-i'), 'demo'); },
    gtgl: function (t) { gtJump(+t.getAttribute('data-i'), 'gloss'); },
    gtclose: function () { gtPopClose(); },
    gback: function () { gtBack(); },
    gtog: function () { gtTog(); },
    vidup: function () { var f = $('#adm-vfile'); if (f) f.click(); },
    viddel: function () { if (!A.ed) return; A.ed.video = ''; setVideoDraw(); },
    vidstash: function () {
      var el = $('#ed-vlist'); if (!el) return; el.innerHTML = '<p class="muted">⏳ Ищу видео на складе…</p>';
      call('adm_stash').then(function (r) {
        var vs = (r.items || []).filter(function (x) { return x.kind === 'video'; });
        A.stVids = vs; el.innerHTML = vs.length ? vs.map(function (x) { return '<button class="chip" data-a="vidpick" data-id="' + esc(x.id) + '" type="button">🎬 Видео · ' + esc(String(x.created).slice(5, 16)) + (x.size ? ' · ' + vidMb(x.size) + ' МБ' : '') + '</button>'; }).join('') : '<p class="muted">На складе нет видео. Отправьте ролик до 19,9 МБ в закрытый канал.</p>';
      }).catch(function (er) { el.innerHTML = '<div class="err">' + esc(msg(er)) + '</div>'; });
    },
    vidpick: function (t, id) { call('adm_stashVid', { id: id }).then(function (r) { if (A.ed) { A.ed.video = r.vid; setVideoDraw(); toast('✅ Видео привязано — нажмите «💾 Сохранить»', 3000); } }).catch(function (er) { toast(msg(er)); }); },
    vtgo: function () { vidTrimGo(); },
    vtcancel: function () { vidTrimClose(true); },
    hq: function (t) { var b = t.parentNode && t.parentNode.nextElementSibling; if (!b || !b.classList.contains('hq-b')) return; var on = b.hasAttribute('hidden'); if (on) b.removeAttribute('hidden'); else b.setAttribute('hidden', ''); t.setAttribute('aria-expanded', on ? 'true' : 'false'); },
    demo: function () { setDrawer(false); A.view = 'demo'; draw(); },
    gloss: function () { setDrawer(false); A.view = 'gloss'; draw(); },
    glopen: function (t, id) { A.glo = A.glo || {}; A.glo[id] = !A.glo[id]; drawGloss(); },
    glsave: function () {
      if (!A.gl) return;
      var bl = new Blob(['﻿' + A.gl.text], { type: 'text/plain;charset=utf-8' }), u = URL.createObjectURL(bl), a = document.createElement('a');
      a.href = u; a.download = 'инструкция_админка_Миллион_шаров.txt'; document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); URL.revokeObjectURL(u); }, 1500);
    },
    dmsc: function (t, id) { dmReset(); DM.sc = +id; dmStep(); dmDraw(); },
    dmfree: function () { dmReset(); DM.sc = -1; var s0 = A.gl.glossary.screens[0]; DM.scr = s0 ? s0.id : ''; var f = glFirst(DM.scr); DM.sel = f ? f.k : ''; dmDraw(); },
    dmhome: function () { dmReset(); dmDraw(); },
    dmnext: function () { var sc = A.gl.glossary.scenarios[DM.sc]; if (DM.step >= sc.s.length - 1) { dmReset(); return dmDraw(); } DM.step++; dmStep(); dmDraw(); },
    dmprev: function () { if (DM.step > 0) { DM.step--; dmStep(); dmDraw(); } },
    dmb: function (t) { DM.sel = t.getAttribute('data-k'); dmDraw(); },
    dmscr: function (t, id) { DM.scr = id; DM.back = []; DM.list = false; var f = glFirst(id); DM.sel = f ? f.k : ''; dmDraw(); },
    dmlist: function () { DM.list = !DM.list; dmDraw(); },
    dmin: function (t, id) { if (!glScr(id)) return;
      if (DM.sc >= 0) { var scn = A.gl.glossary.scenarios[DM.sc], cur = scn.s[DM.step], nx = scn.s[DM.step + 1]; if (nx && cur && DM.scr === cur.scr && DM.sel === cur.btn && nx.scr === id) { DM.step++; dmStep(); return dmDraw(); } }   // v2.2.17: шаг сценария происходит внутри этого окна — сразу на следующий шаг
      DM.back.push({ scr: DM.scr, sel: DM.sel }); DM.scr = id; var f = glFirst(id); DM.sel = DM.sc === -1 ? (f ? f.k : '') : ''; dmDraw(); },
    dmbk: function () { var p = DM.back.pop(); if (!p) return; DM.scr = p.scr; var f = glFirst(p.scr); DM.sel = DM.sc === -1 ? (f ? f.k : '') : ''; dmDraw(); }
  };
  /* ---------- v2.3.3: ИИ-контролёр (ОТК), плавающий «✨ ИИ» с вечной историей, вход Создателя ---------- */
  function sxShow(html) { var ov = $('#sx-ov'); if (ov) ov.remove(); ov = document.createElement('div'); ov.id = 'sx-ov'; ov.className = 'sx-ov'; ov.innerHTML = '<div class="sx-in">' + html + '</div>'; root.appendChild(ov); }
  function sxClose() { var ov = $('#sx-ov'); if (ov) ov.remove(); }
  function otkOn() { return H.ls('otk') !== 0; }
  function otkLabel() { return '🛡️ Проверка карточки ИИ перед публикацией: ' + (otkOn() ? 'Вкл' : 'Выкл'); }
  EXT.otktog = function () { H.ls('otk', otkOn() ? 0 : 1); [].forEach.call(root.querySelectorAll('.otk-tog'), function (b) { b.textContent = otkLabel(); }); toast(otkOn() ? '🛡️ Проверка карточки включена.' : 'Проверка карточки выключена.'); };
  function otkKey(x) { x = String(x).toLowerCase(); return /опечат/.test(x) ? 'typo' : /фото|изображ/.test(x) ? 'photo' : /описани|текст/.test(x) ? 'desc' : /фильтр|метк|тег/.test(x) ? 'filt' : /противореч|состав/.test(x) ? 'comp' : x.replace(/[^a-zа-яё0-9]+/g, ' ').trim(); }
  function otkMerge(list) { var seen = {}, out = []; list.forEach(function (x) { var k = otkKey(x); if (!seen[k]) { seen[k] = 1; out.push(x); } }); return out; }
  function otkLocal(c) {   // быстрые локальные проверки: цена, срок и название не проверяются (0 ₸ = «цена по запросу» — это норма)
    var l = []; if (!c.photos) l.push('Нет ни одного фото.'); if (String(c.description || '').trim().length < 30) l.push('Описание слишком короткое или пустое.'); return l;
  }
  function setSave(skip) {
    var e = A.ed, er = $('#ed-err');
    if (e.up) { er.textContent = 'Дождитесь окончания загрузки фото.'; return; }
    if (skip === true || !otkOn() || e.busy) return setSave0();
    var b = $('#ed-save'), f = setPayload(); e.busy = 1; lock(b, '🛡️ Проверяю карточку…'); er.textContent = '';
    var card = { base: f.base, discount: f.discount, description: f.description, compound: f.compound, colors: f.colors, filt: f.filt, photos: (f.photos || []).length, hasVideo: !!(f.video || f.vlink) };
    var done = false;
    function finish(r) {
      if (done) return; done = true; clearTimeout(tm); e.busy = 0; unlock(b);
      var loc = otkLocal(card), issues = otkMerge(loc.concat((r && r.issues) || []));
      if ((!r || r.pass) && !loc.length) return setSave0();   // всё в порядке (или ИИ недоступен, а локальных замечаний нет) — тихо сохраняем
      if (!issues.length && !(r && r.fix)) return setSave0();
      A.otk = { issues: issues, tips: (r && r.tips) || [], fix: (r && r.fix) || '' };
      var h = '<h3>🛡️ Проверка карточки</h3><p class="muted">ИИ-контролёр нашёл, что можно улучшить перед публикацией:</p><ul class="sx-l">' + issues.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
        (A.otk.tips.length ? '<div class="sx-tip">💡 ' + A.otk.tips.map(esc).join('<br>💡 ') + '</div>' : '') +
        (A.otk.fix ? '<label>Исправленное описание</label><div class="sx-fix">' + esc(A.otk.fix) + '</div>' : '') +
        '<button class="btn" data-a="otkback" type="button">✏️ Вернуться и отредактировать</button>' + (A.otk.fix ? '<button class="btn pri" data-a="otkfix" type="button">✨ Применить исправления ИИ</button>' : '') + '<button class="btn" data-a="otkgo" type="button">🚀 Опубликовать как есть</button>';
      sxShow(h);
    }
    var tm = setTimeout(function () { finish(null); }, 9000);
    call('adm_aiCheck', { card: card }).then(finish).catch(function () { finish(null); });
  }
  EXT.otkback = function () { sxClose(); };
  EXT.otkfix = function () { var f = A.otk && A.otk.fix; if (f && $('#ed-desc')) $('#ed-desc').value = f; taAll(); sxClose(); toast('✨ Исправления подставлены в форму. Проверьте и нажмите «💾 Сохранить».', 6000); };
  EXT.otkgo = function () { sxClose(); setSave(true); };

  /* плавающая кнопка «✨ ИИ» и окошко чата */
  var AIQ = ['Как добавить новый набор?', 'Как опубликовать изменения?', 'Как загрузить видео?', 'Как работает ИИ-помощь по фото?'];
  function aiHist() { var h = H.ls('ai_chat'); return Array.isArray(h) ? h : []; }
  function aiHistPush(r, t) { var h = aiHist(); h.push({ r: r, t: String(t).slice(0, 2000), ts: Date.now() }); if (h.length > 400) h = h.slice(-400); H.ls('ai_chat', h); }
  function aiMsgHtml(m) { return '<div class="ai-m ' + (m.r === 'u' ? 'u' : 'a') + '">' + esc(m.t).replace(/\*\*/g, '').replace(/\n/g, '<br>') + '</div>'; }
  function aiFabPos(fab) {
    var pos = H.ls('ai_fab') || { s: 'r', y: 0.62 }, h = window.innerHeight, y = Math.max(8, Math.min(h - 64, Math.round(pos.y * h)));
    fab.style.top = y + 'px'; fab.style.left = pos.s === 'l' ? '8px' : ''; fab.style.right = pos.s === 'l' ? '' : '8px';
  }
  function aiH() { var v = +H.ls('ai_h'); return v >= 25 && v <= 75 ? v : 35; }
  function aiFloatInit() {
    if (!root || root.querySelector('#ai-fab')) return;
    var fab = document.createElement('button'); fab.id = 'ai-fab'; fab.type = 'button'; fab.className = 'ai-fab'; fab.textContent = '✨ ИИ'; fab.setAttribute('aria-label', 'ИИ-помощник Админки'); root.appendChild(fab); aiFabPos(fab);
    var win = document.createElement('div'); win.id = 'ai-win'; win.className = 'ai-win'; win.hidden = true;
    win.innerHTML = '<div class="ai-top" id="ai-top" title="Потяните вверх или вниз, чтобы изменить высоту"><span class="ai-grip"></span></div><div class="ai-head"><b>✨ ИИ-наставник</b><button class="chip" id="ai-clr" type="button">🗑️ Очистить</button><button class="chip" id="ai-min" type="button">Свернуть</button></div><div class="ai-body" id="ai-body"></div><div class="ai-chips" id="ai-chips"></div><div class="ai-in"><input id="ai-q" type="text" maxlength="600" placeholder="Спросите, куда нажать…" autocomplete="off"><button class="btn pri" id="ai-send" type="button">➤</button></div>';
    root.appendChild(win);
    var body = win.querySelector('#ai-body'), chips = win.querySelector('#ai-chips'), inp = win.querySelector('#ai-q'), busy = false;
    function paint() {
      var h = aiHist(); body.innerHTML = h.length ? h.map(aiMsgHtml).join('') : '<div class="ai-m a">Здравствуйте! Я подскажу по шагам, куда нажать в Админке «Миллион шаров». Спросите своими словами или выберите вопрос ниже.</div>'; body.scrollTop = body.scrollHeight;
    }
    function setChips(a) { chips.innerHTML = (a && a.length ? a : AIQ).map(function (x) { return '<button class="chip" type="button" data-q="' + esc(x) + '">' + esc(x) + '</button>'; }).join(''); }
    function openWin() { win.style.height = '35vh'.replace('35', aiH()); win.hidden = false; fab.hidden = true; paint(); setChips(); }
    function closeWin() { win.hidden = true; fab.hidden = false; aiFabPos(fab); }
    function ask(q) {
      q = String(q || '').trim(); if (!q || busy) return; busy = true; inp.value = ''; aiHistPush('u', q); paint();
      var wait = document.createElement('div'); wait.className = 'ai-m a'; wait.textContent = '⏳ Думаю…'; body.appendChild(wait); body.scrollTop = body.scrollHeight;
      call('adm_aiChat', { q: q, hist: aiHist().slice(-7, -1) }).then(function (r) { aiHistPush('a', r.a); setChips(r.chips); }).catch(function (x) { aiHistPush('a', '😔 Не получилось ответить: ' + msg(x) + ' Попробуйте ещё раз.'); }).then(function () { busy = false; paint(); });
    }
    chips.addEventListener('click', function (e) { var q = e.target.getAttribute && e.target.getAttribute('data-q'); if (q) ask(q); });
    win.querySelector('#ai-send').addEventListener('click', function () { ask(inp.value); });
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') ask(inp.value); });
    win.querySelector('#ai-min').addEventListener('click', closeWin);
    win.querySelector('#ai-clr').addEventListener('click', function () { H.ls('ai_chat', []); paint(); setChips(); });
    /* высота окошка: тянем за верхнюю планку, от 25% до 70% экрана */
    var top = win.querySelector('#ai-top'), rs = false;
    top.addEventListener('pointerdown', function (e) { if (e.target.closest('button')) return; rs = true; try { top.setPointerCapture(e.pointerId); } catch (x) {} });
    top.addEventListener('pointermove', function (e) { if (!rs) return; var v = Math.max(25, Math.min(75, (window.innerHeight - e.clientY) / window.innerHeight * 100)); win.style.height = v + 'vh'; win.setAttribute('data-h', v); });
    ['pointerup', 'pointercancel'].forEach(function (n) { top.addEventListener(n, function () { if (!rs) return; rs = false; var v = +win.getAttribute('data-h'); if (v) H.ls('ai_h', Math.round(v)); }); });
    /* перетаскивание кнопки с прилипанием к левому или правому краю */
    var dr = null;
    fab.addEventListener('pointerdown', function (e) { dr = { x: e.clientX, y: e.clientY, moved: false, t: fab.offsetTop, l: fab.offsetLeft }; try { fab.setPointerCapture(e.pointerId); } catch (x) {} });
    fab.addEventListener('pointermove', function (e) {
      if (!dr) return; var dx = e.clientX - dr.x, dy = e.clientY - dr.y; if (!dr.moved && Math.abs(dx) + Math.abs(dy) < 8) return; dr.moved = true;
      fab.style.right = ''; fab.style.left = Math.max(0, Math.min(window.innerWidth - fab.offsetWidth, dr.l + dx)) + 'px'; fab.style.top = Math.max(8, Math.min(window.innerHeight - 56, dr.t + dy)) + 'px';
    });
    function endDrag() {
      if (!dr) return; var d = dr; dr = null;
      if (!d.moved) return openWin();
      var cx = fab.offsetLeft + fab.offsetWidth / 2; H.ls('ai_fab', { s: cx < window.innerWidth / 2 ? 'l' : 'r', y: fab.offsetTop / window.innerHeight }); aiFabPos(fab);
    }
    fab.addEventListener('pointerup', endDrag); fab.addEventListener('pointercancel', function () { dr = null; aiFabPos(fab); });
    window.addEventListener('resize', function () { if (!fab.hidden) aiFabPos(fab); });
  }
  /* вход Создателя: мастер-PIN (хранится только в свойствах шлюза), технические настройки и диагностика */
  var CR = null;
  function crCall(action, data) { return H.api(action, Object.assign({}, data || {}, { ct: CR && CR.ct })); }
  function crMsg(e) { var m = { bad_pin: 'Неверный PIN.', no_creator_pin: 'В свойствах шлюза не задан CREATOR_PIN.', too_many: 'Слишком много попыток. Подождите 10 минут.', cr_auth: 'Вход Создателя закончился — войдите заново.' }; return (e && m[e.code]) || (typeof msg === 'function' ? msg(e) : 'Ошибка'); }
  function crShow(html) { var ov = document.getElementById('cr-ov'); if (!ov) { ov = document.createElement('div'); ov.id = 'cr-ov'; ov.className = 'cr-ov'; document.body.appendChild(ov); } ov.innerHTML = '<div class="cr-in">' + html + '</div>'; ov.onclick = crClick; return ov; }
  function crClose() { var ov = document.getElementById('cr-ov'); if (ov) ov.remove(); }
  function crLogin() {
    crShow('<h3>🔐 Вход Создателя</h3><p class="muted">Мастер-доступ экосистемы «ГИНЦ ЗКО». Введите мастер-PIN Создателя.</p><input id="cr-pin" type="password" inputmode="numeric" autocomplete="off" placeholder="Мастер-PIN"><div id="cr-err" class="adm-err"></div><button class="btn pri" data-c="go" type="button">Войти</button><button class="btn" data-c="x" type="button">Закрыть</button>');
    var i = document.getElementById('cr-pin'); if (i) { i.focus(); i.addEventListener('keydown', function (e) { if (e.key === 'Enter') crGo(); }); }
  }
  function crGo() {
    var pin = (document.getElementById('cr-pin') || {}).value || '', er = document.getElementById('cr-err'); if (!pin) { if (er) er.textContent = 'Введите PIN.'; return; }
    H.api('cr_login', { pin: pin }).then(function (r) { CR = { ct: r.ct }; crPanel(); }).catch(function (x) { if (er) er.textContent = crMsg(x); });
  }
  function crPanel(extra) {
    crShow('<h3>🛠️ Панель Создателя</h3><p class="muted">Версия сайта: ' + esc(H.VER || 'v2.3.3') + '. Здесь технические настройки шлюза, скрытые от хозяина сайта.</p>' +
      '<button class="btn" data-c="diag" type="button">🩺 Диагностика шлюза</button><button class="btn" data-c="exp" type="button">📦 Экспорт конфига (без секретов)</button><button class="btn" data-c="reset" type="button">♻️ Сбросить входы админов и журнал ошибок</button>' +
      '<div id="cr-out" class="cr-out">' + (extra || '') + '</div><button class="btn" data-c="out" type="button">🚪 Выйти из режима Создателя</button>');
  }
  function crClick(e) {
    var c = e.target.getAttribute && e.target.getAttribute('data-c'); if (!c) return;
    if (c === 'x') return crClose(); if (c === 'go') return crGo();
    if (c === 'out') { var t = CR; CR = null; if (t) H.api('cr_out', { ct: t.ct }).catch(function () {}); return crClose(); }
    var o = document.getElementById('cr-out'), fail = function (x) { if (x && x.code === 'cr_auth') { CR = null; crLogin(); } else if (o) o.textContent = crMsg(x); };
    if (c === 'diag') { if (o) o.textContent = '⏳ Проверяю…'; crCall('cr_diag').then(function (r) {
      var fl = Object.keys(r.props).map(function (k) { if (k === 'ADMIN_CHATS' && (r.admins > 0 || r.props[k])) return '<li>Уведомления админов: ✅ работают (админов в таблице: ' + (r.admins || 0) + ')</li>'; return '<li>' + esc(k) + ': ' + (r.props[k] ? '✅ задано' : '⚠️ не задано') + '</li>'; }).join(''), sh = r.sheets.map(function (x) { return esc(x.name) + ' — ' + x.rows; }).join('; ');
      if (o) o.innerHTML = '<b>Шлюз ' + esc(r.version) + '</b> • ' + esc(r.time) + ' • ' + esc(r.tz || '') + '<ul>' + fl + '</ul><div><b>Таблицы (строк):</b> ' + sh + '</div><div><b>Последняя ошибка:</b> ' + esc(r.lastErr) + '</div><div><b>Модели ИИ:</b> ' + esc((r.models || []).join(', ')) + '</div>'; }).catch(fail); }
    if (c === 'exp') crCall('cr_export').then(function (r) { var bl = new Blob(['﻿' + JSON.stringify(r, null, 2)], { type: 'application/json;charset=utf-8' }), u = URL.createObjectURL(bl), a = document.createElement('a'); a.href = u; a.download = 'shar_config_' + r.version + '.json'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 3000); if (o) o.textContent = '✅ Конфиг скачан (пароли, токены и ключи в него не входят).'; }).catch(fail);
    if (c === 'reset') { if (o) o.innerHTML = '<b>Сбросить входы всех админов и журнал ошибок?</b><div class="muted">Администраторам придётся войти заново.</div><button class="btn" data-c="rno" type="button">Отмена</button><button class="btn pri" data-c="ryes" type="button">Да, сбросить</button>'; return; }
    if (c === 'rno') { if (o) o.textContent = ''; return; }
    if (c === 'ryes') crCall('cr_reset').then(function () { if (o) o.textContent = '✅ Входы админов и журнал ошибок сброшены.'; }).catch(fail);
  }
  /* v2.3.3: автовысота длинных полей формы и кнопка «▲ Свернуть» */
  var GROW = ['ed-desc', 'ed-seoq', 'ed-comp'];
  function taFit(el) { if (!el) return; el.style.overflow = 'hidden'; el.style.resize = 'none'; el.style.height = 'auto'; var sm = el.getAttribute('data-sm') === '1'; el.style.height = sm ? '3.4em' : (el.scrollHeight + 2) + 'px'; }
  function taAll() { GROW.forEach(function (id) { taFit($('#' + id)); }); }
  function taInit() {
    GROW.forEach(function (id) {
      var el = $('#' + id); if (!el || el.getAttribute('data-ta')) return; el.setAttribute('data-ta', '1');
      el.addEventListener('input', function () { taFit(el); });
      var lb = el.previousElementSibling; if (lb && lb.tagName === 'LABEL' && !lb.querySelector('.ta-fold')) { lb.classList.add('ta-lb'); var b = document.createElement('button'); b.type = 'button'; b.className = 'ta-fold'; b.setAttribute('data-a', 'tafold'); b.setAttribute('data-t', id); b.textContent = '▲ Свернуть'; lb.appendChild(b); }
    }); taAll(); setTimeout(taAll, 150);
  }
  EXT.tafold = function (t) { var el = $('#' + t.getAttribute('data-t')); if (!el) return; var sm = el.getAttribute('data-sm') === '1'; el.setAttribute('data-sm', sm ? '0' : '1'); t.textContent = sm ? '▲ Свернуть' : '▼ Развернуть'; taFit(el); };
  window.SHARADM = { open: open, autoLogin: autoLogin, creator: crLogin };
})();
