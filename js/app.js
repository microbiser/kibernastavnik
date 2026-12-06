

(() => {
  'use strict';

  const CARDS = window.KIBER_CARDS || [];
  const LEARN = window.KIBER_LEARN || [];
  const FLAG_META = window.KIBER_FLAG_META || {};
  const TOPICS = window.KIBER_TOPICS || {};
  const STORAGE_KEY = 'kibernastavnik.v1';
  const TOTAL_CARDS = 3;
  const SECONDS = 25;

  const LEVELS = [
    { min: 0, name: 'Новичок', difficulty: 1, next: 200, hint: 'Простые ситуации. Ошибка стоит −50.' },
    { min: 200, name: 'Стажёр', difficulty: 2, next: 500, hint: 'Добавляются средние ситуации.' },
    { min: 500, name: 'Практик', difficulty: 3, next: 900, hint: 'Всё больше сложных схем.' },
    { min: 900, name: 'Эксперт', difficulty: 4, next: 1400, hint: 'Сложные звонки и переписки.' },
    { min: 1400, name: 'Продвинутый', difficulty: 5, next: null, hint: 'Максимальная сложность. Держитесь.' }
  ];

  function getLevel(score) {
    let current = LEVELS[0];
    for (const level of LEVELS) if (score >= level.min) current = level;
    return current;
  }
  const VIEWS = ['home', 'learn', 'play', 'result', 'progress'];

  const TIPS = [
    'Совет: адрес ссылки важнее её текста.',
    'Совет: срочность — любимый инструмент мошенника.',
    'Совет: код из СМС не называют никому. Даже банку.',
    'Совет: если просят установить программу — это тревожный знак.',
    'Совет: сравнивайте цену с обычной. Слишком дешёво — повод проверить.',
    'Совет: не переводите предоплату незнакомым людям.',
    'Совет: проверяйте, с какого аккаунта вам пишут.',
    'Совет: настоящая поддержка не просит код в переписке.',
    'Совет: не все сообщения — мошенничество. Обычные карточки тоже нужны.'
  ];

  const SAFE_LABELS = {
    sms: 'Обычное сообщение',
    call: 'Обычный звонок',
    chat: 'Обычное сообщение',
    ad: 'Обычное объявление'
  };

  const TRICK_VISUALS = {
    'sms-bank-writeoff': { label: 'Страх + срочность', icon: 'clock' },
    'sms-gosuslugi-payment': { label: 'Обещание выплаты', icon: 'gift' },
    'sms-parcel-fee': { label: 'Мелкая сумма', icon: 'box' },
    'call-bank-security': { label: 'Авторитет банка', icon: 'bank' },
    'call-mom-trouble': { label: 'Страх за близкого', icon: 'heart' },
    'call-police-app': { label: 'Секретность + страх', icon: 'badge' },
    'chat-fake-teacher': { label: 'Знакомое имя + секрет', icon: 'mask' },
    'chat-skin-bot': { label: 'Редкий скин', icon: 'gamepad' },
    'chat-fake-friend-account': { label: 'Друг просит пароль', icon: 'users' },
    'chat-telegram-support': { label: 'Фейковая поддержка', icon: 'robot' },
    'ad-iphone-prepay': { label: 'Слишком дёшево', icon: 'tag' },
    'ad-dropper-job': { label: 'Лёгкие деньги', icon: 'briefcase' },
    'ad-fake-buyer': { label: 'Фейковая доставка', icon: 'box' }
  };

  const ACTION_VISUALS = {
    'sms-bank-writeoff': { label: 'Открой банк сам', icon: 'shield' },
    'sms-gosuslugi-payment': { label: 'Проверь на Госуслугах', icon: 'search' },
    'sms-parcel-fee': { label: 'Проверь трек на почте', icon: 'box' },
    'call-bank-security': { label: 'Сбрось и перезвони 900', icon: 'phone-off' },
    'call-mom-trouble': { label: 'Перезвони маме сам', icon: 'phone' },
    'call-police-app': { label: 'Заверши и позвони 102', icon: 'badge' },
    'chat-fake-teacher': { label: 'Спроси учителя лично', icon: 'users' },
    'chat-skin-bot': { label: 'Обмен только в Steam', icon: 'gamepad' },
    'chat-fake-friend-account': { label: 'Позвони другу', icon: 'phone' },
    'chat-telegram-support': { label: 'Не отправляй код', icon: 'lock' },
    'ad-iphone-prepay': { label: 'Без предоплаты', icon: 'x' },
    'ad-dropper-job': { label: 'Откажись и расскажи', icon: 'alert' },
    'ad-fake-buyer': { label: 'Только внутри площадки', icon: 'shield' }
  };

  function getTrickInfo(card) {
    return TRICK_VISUALS[card.id] || { label: 'Давление и выгода', icon: 'target' };
  }

  function getActionInfo(card) {
    return ACTION_VISUALS[card.id] || { label: card.fraud ? 'Проверь и не спеши' : 'Можно ответить', icon: card.fraud ? 'shield' : 'check' };
  }

  function getFlagIcon(text) {
    const value = String(text).toLowerCase();
    if (/ссылк|домен|адрес|сайт|переход/.test(value)) return 'link';
    if (/код|парол|логин|вход|steam|2fa/.test(value)) return 'key';
    if (/деньг|перевод|карт|предоплат|сумм|оплат|счёт|счет|наличн/.test(value)) return 'card';
    if (/срочн|время|тороп|дедлайн|до вечера|сегодня|минут|очеред/.test(value)) return 'clock';
    if (/секрет|никому|родител|скрыва|тайна/.test(value)) return 'eye-off';
    if (/номер|звон|перезвон|трубк/.test(value)) return 'phone';
    if (/аккаунт|профил|взлом/.test(value)) return 'user';
    if (/бот|поддержк/.test(value)) return 'robot';
    if (/цен|дешев|выгод|дорог/.test(value)) return 'tag';
    if (/работ|подработ|оформлен|договор|вакансия/.test(value)) return 'briefcase';
    if (/банк|сотрудник/.test(value)) return 'bank';
    if (/полиц|следовател|мвд|уголовн|закон/.test(value)) return 'badge';
    if (/друг|знаком|имя|мама|родствен|дружб/.test(value)) return 'users';
    if (/игр|скин|нож/.test(value)) return 'gamepad';
    if (/посылк|доставк|курьер|заказ/.test(value)) return 'box';
    if (/выигр|выплат|приз|подарок|бонус/.test(value)) return 'gift';
    if (/установ|программ|доступ|экран/.test(value)) return 'download';
    if (/страх|пуга|авар|бед|блокир|угроз/.test(value)) return 'alert';
    return 'flag';
  }

  function splitFlagText(text) {
    const words = String(text).trim().split(/\s+/);
    if (words.length <= 2) return { head: text, tail: '' };
    return { head: words.slice(0, 2).join(' '), tail: words.slice(2).join(' ') };
  }

  const FLAG_VISUALS = [
    [/госуслуг/i, 'gosuslugi'],
    [/редкий скин|скин/i, 'skin'],
    [/обмен только в steam|вход через steam|steam/i, 'platform'],
    [/бот/i, 'bot'],
    [/школьн.*чат|чат класса/i, 'school-chat'],
    [/без денег и кодов|без денег|без кодов|нет.*деньг.*код|нет.*код.*деньг/i, 'no-money-code'],
    [/спросить учителя|уточнить у учителя/i, 'teacher'],
    [/проверить в школе|школ/i, 'school'],
    [/фейков.*достав|фейковая доставка/i, 'fake-delivery'],
    [/внутри площадки|только внутри|площадк/i, 'platform'],
    [/курьер|доставка сегодня|приедет сегодня/i, 'courier'],
    [/дедлайн|ограниченн.*срок/i, 'deadline'],
    [/перезвон|перезван/i, 'no-call'],
    [/можно ответить/i, 'answer-phone'],
    [/срочно нужны деньги|срочно.*деньг/i, 'urgent-money'],
    [/нет предоплат/i, 'no-prepay'],
    [/цена ниже|ниже рыноч|слишком д[её]шев|цена выглядит обычной/i, 'price-down'],
    [/предоплат/i, 'prepay'],
    [/договор/i, 'contract'],
    [/оплата после смены|после смены/i, 'shift-pay'],
    [/понятная работа|работа и ставка|подработ|вакан/i, 'briefcase'],
    [/осмотр и оплата|оплата при встрече/i, 'handshake'],
    [/можно посмотреть товар|осмотр/i, 'inspect'],
    [/нет ссылок|нет ссылки|без ссылок/i, 'no-link'],
    [/ссылка ведёт на настоящий|настоящий домен/i, 'link-check'],
    [/знакомый номер|сохранённого номера/i, 'known-phone'],
    [/близк|мам|родств|страх|друж|семейн/i, 'heart'],
    [/код|парол|логин/i, 'code'],
    [/ссыл|домен|адрес|сайт/i, 'link'],
    [/незнаком|номер|звон|телефон/i, 'phone'],
    [/деньг|сумм|оплат|перевод|карт|наличн|выплат/i, 'money'],
    [/полици/i, 'police'],
    [/установить программу|установк|программ/i, 'install'],
    [/тайна от родителей|тайн|секрет|родител/i, 'secret'],
    [/уголовное дело|уголов/i, 'case'],
    [/срочн|таймер|тороп|очеред/i, 'clock'],
    [/пуга|угроз/i, 'mask'],
    [/аккаунт|блокир|поддержк|вход/i, 'lock'],
    [/цен|стоим|дорог/i, 'price-down']
  ];

  function getFlagImage(text, safe = false) {
    for (const [regex, name] of FLAG_VISUALS) if (regex.test(text)) return `images/flags/${name}.svg`;
    return `images/flags/${safe ? 'shield' : 'mask'}.svg`;
  }

  function makeFlagTile(text, safe = false) {
    const meta = FLAG_META[text] || { short: splitFlagText(text).head, icon: getFlagIcon(text) };
    return `<div class="flag-tile" title="${escapeHtml(text)}">
      <span class="flag-tile__icon flag-tile__icon--pic"><img src="${getFlagImage(text, safe)}" alt=""></span>
      <b>${escapeHtml(meta.short)}</b>
    </div>`;
  }

  const TYPE_ICONS = { sms: 'message', call: 'phone', chat: 'chat', ad: 'tag' };
  const TYPE_NAMES = { sms: 'СМС', call: 'Звонок', chat: 'Чат', ad: 'Объявление' };

  const PERSONAS = {
    bank: { label: 'Лжесотрудник банка', img: 'images/personas/bank.svg' },
    courier: { label: 'Лжекурьер', img: 'images/personas/courier.svg' },
    police: { label: 'Лжеполицейский', img: 'images/personas/police.svg' },
    gamer: { label: 'Скамер-геймер', img: 'images/personas/gamer.svg' },
    seller: { label: 'Лжепродавец', img: 'images/personas/seller.svg' },
    friend: { label: 'Лжеблизкий', img: 'images/personas/friend.svg' },
    recruiter: { label: 'Вербовщик', img: 'images/personas/recruiter.svg' }
  };

  const CARD_PERSONAS = {
    'sms-bank-writeoff': ['bank', 'Лжесотрудник банка'],
    'sms-gosuslugi-payment': ['bank', 'Лжегосуслуги'],
    'sms-parcel-fee': ['courier', 'Лжекурьер'],
    'call-bank-security': ['bank', 'Лжесотрудник банка'],
    'call-mom-trouble': ['friend', 'Лжеблизкий'],
    'call-police-app': ['police', 'Лжеполицейский'],
    'chat-fake-teacher': ['bank', 'Лжеучитель'],
    'chat-skin-bot': ['gamer', 'Скамер-геймер'],
    'chat-fake-friend-account': ['gamer', 'Угонщик аккаунта'],
    'chat-telegram-support': ['gamer', 'Фейк-поддержка'],
    'ad-iphone-prepay': ['seller', 'Лжепродавец'],
    'ad-fake-buyer': ['seller', 'Лжепокупатель'],
    'ad-dropper-job': ['recruiter', 'Вербовщик']
  };

  const TOPIC_PERSONAS = {
    links: 'bank',
    calls: 'bank',
    games: 'gamer',
    ads: 'seller',
    jobs: 'recruiter',
    everyday: 'friend'
  };

  function findPersona(card) {
    if (!card || !card.fraud) return null;
    const override = CARD_PERSONAS[card.id];
    const key = override ? override[0] : (TOPIC_PERSONAS[card.topic] || 'bank');
    const base = PERSONAS[key] || PERSONAS.bank;
    return { key, label: override ? override[1] : base.label, img: base.img };
  }

  function getResultTone(result) {
    if (!result || result.timeout || result.unsure) return 'neutral';
    return result.correct ? 'ok' : 'bad';
  }

  function getResultStatus(result) {
    const tone = getResultTone(result);
    return tone === 'ok' ? 'check' : tone === 'bad' ? 'x' : 'eye';
  }

  function makePersonaCircle(card, result, size = 'sm') {
    const persona = findPersona(card);
    const tone = getResultTone(result);
    const status = getResultStatus(result);
    if (!persona) {
      return `<span class="persona-medallion persona-medallion--${size} persona-medallion--safe persona-medallion--${tone}">
        <span class="persona-medallion__safe">${icon('shield')}</span>
        <span class="persona-medallion__status persona-medallion__status--${tone}">${icon(status)}</span>
      </span>`;
    }
    return `<span class="persona-medallion persona-medallion--${size} persona-medallion--${tone}">
      <img src="${persona.img}" alt="">
      <span class="persona-medallion__status persona-medallion__status--${tone}">${icon(status)}</span>
    </span>`;
  }

  const state = {
    view: 'home',
    game: null,
    result: null,
    user: null,
    autoPaused: false,
    exitPromptOpen: false,
    pendingRoute: null,
    confirmCallback: null,
    confirmCancel: null,
    demo: null,
    notifTimer: null,
  };

  let modalType = null;
  let toastTimer = null;
  let pausedRemaining = null;
  let callScriptTimer = null;

  function readData() {
    const fallback = { history: [], study: [], user: null };
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return {
        history: Array.isArray(parsed.history) ? parsed.history : [],
        study: Array.isArray(parsed.study) ? parsed.study : [],
        user: parsed.user && typeof parsed.user === 'object' ? parsed.user : null
      };
    } catch (e) {
      return fallback;
    }
  }

  const store = readData();

  function saveData() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch (e) {

    }
  }

  function addPlayerPoints(entry) {
    if (!state.user) return;
    const points = Math.max(0, (state.user.points || 0) + Math.max(0, entry.score || 0));
    const level = getLevel(points);
    savePlayer({
      ...state.user,
      points,
      games: (state.user.games || 0) + 1,
      bestGameScore: Math.max(state.user.bestGameScore || 0, entry.score || 0),
      bestStreak: Math.max(state.user.bestStreak || 0, entry.bestStreak || 0),
      level: level.name,
      difficulty: level.difficulty,
      next: level.next
    });
  }

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, ch => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
  }

  function mixArray(array) {
    const copy = array.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function addEnding(n, forms) {
    const abs = Math.abs(n) % 100;
    const last = abs % 10;
    if (abs > 10 && abs < 20) return forms[2];
    if (last > 1 && last < 5) return forms[1];
    if (last === 1) return forms[0];
    return forms[2];
  }

  function getInitials(name) {
    return String(name || '?')
      .replace(/[«»"]/g, '')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(word => word[0].toUpperCase())
      .join('');
  }

  function formatDate(iso) {
    try {
      return new Intl.DateTimeFormat('ru-RU', {
        day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'
      }).format(new Date(iso));
    } catch (e) {
      return '—';
    }
  }

  function icon(name) {
    return `<svg aria-hidden="true"><use href="#i-${name}"></use></svg>`;
  }

  function showMessage(message) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-visible'), 3200);
  }

  async function copyToClipboard(text) {
    try {
      await navigator.clipboard.writeText(text);
      showMessage('Результат скопирован');
    } catch (e) {
      try {
        const area = document.createElement('textarea');
        area.value = text;
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        document.execCommand('copy');
        area.remove();
        showMessage('Результат скопирован');
      } catch (err) {
        showMessage('Не удалось скопировать — выделите текст вручную');
      }
    }
  }

  function setAddress(route) {
    if (location.hash.slice(1) !== route) location.hash = route;
  }

  function showPage(route) {
    if (!VIEWS.includes(route)) route = 'home';
    state.view = route;
    document.body.classList.toggle('playing', route === 'play');
    VIEWS.forEach(name => {
      const section = $(`#view-${name}`);
      if (section) section.hidden = name !== route;
    });
    $$('.site-nav a, .mobile-nav a').forEach(link => {
      link.classList.toggle('is-active', link.dataset.route === route);
    });
    const titles = {
      home: 'Кибернаставник — тренажёр по защите от мошенников',
      learn: 'Обучение: 6 приёмов — Кибернаставник',
      play: 'Тренировка — Кибернаставник',
      result: 'Результат — Кибернаставник',
      progress: 'Прогресс — Кибернаставник',
    };
    document.title = titles[route] || titles.home;
    window.scrollTo(0, 0);

    if (route === 'home') showHomeLearn();
    if (route === 'learn') showLearn();
    if (route === 'progress') showProgress();
    if (route === 'result') showResult();
  }

  function gameIsRunning() {
    return !!(state.game && !state.result);
  }

  function stopGame() {
    stopClock();
    stopCallText();
    clearInterval(state.game && state.game.callClock);
    clearTimeout(state.notifTimer);
    state.game = null;
    state.result = null;
    state.autoPaused = false;
    state.exitPromptOpen = false;
    state.pendingRoute = null;
    pausedRemaining = null;
    closeModal();
  }

  function askStopTraining(target) {
    state.exitPromptOpen = true;
    state.pendingRoute = target;
    askConfirm({
      title: 'Остановить тренировку?',
      text: 'Таймер и текущий прогресс сбросятся. Точно выйти?',
      confirmLabel: 'Остановить',
      danger: true,
      onConfirm: () => {
        const next = state.pendingRoute || 'home';
        stopGame();
        openPage(next);
      },
      onCancel: () => {
        state.exitPromptOpen = false;
        state.pendingRoute = null;
      }
    });
  }

  function askExitTraining(target) {
    if (!gameIsRunning()) return false;
    if (state.exitPromptOpen) return true;
    askStopTraining(target);
    return true;
  }

  function openPage(route) {
    if (route === 'result' && !state.result) route = 'home';
    setAddress(route);
    showPage(route);
  }

  function goToPage(route) {
    if (route === 'play') {
      if (!state.game) {
        startGame();
        return;
      }
      setAddress('play');
      showPage('play');
      return;
    }
    if (route === 'result' && !state.result) route = 'home';
    if (state.exitPromptOpen) return;
    if (askExitTraining(route)) return;
    openPage(route);
  }

  function handleMenu() {
    const route = location.hash.slice(1) || 'home';
    if (route === 'play') {
      if (!state.game) startGame();
      else showPage('play');
      return;
    }
    if (route === 'result' && !state.result) {
      setAddress('home');
      showPage('home');
      return;
    }
    if (gameIsRunning()) {
      if (state.exitPromptOpen) {
        try {
          history.replaceState(null, '', '#play');
        } catch (error) {

        }
        showPage('play');
        return;
      }
      try {
        history.replaceState(null, '', '#play');
      } catch (error) {

      }
      showPage('play');
      askStopTraining(route);
      return;
    }
    if (VIEWS.includes(route)) showPage(route);
    else {
      setAddress('home');
      showPage('home');
    }
  }

  function makeStatusBar(light, time) {
    return `<div class="statusbar ${light ? 'statusbar--light' : 'statusbar--dark'}">
      <span>${escapeHtml(time || '9:41')}</span>
      <span class="statusbar__icons"><i class="sb-signal"></i><i class="sb-wifi"></i><i class="sb-battery"></i></span>
    </div>`;
  }

  function makeBubble(message) {
    if (!message.link) return escapeHtml(message.text);
    return `${escapeHtml(message.text)}<a class="bubble__link" href="#" data-link="1">${escapeHtml(message.link.label)}</a>`;
  }

  function showChatStatus(card) {
    if (card.id.includes('bot')) return 'бот';
    if (card.id.includes('support')) return 'не подтверждён';
    if (card.id.includes('teacher')) return 'новый контакт';
    if (card.id.includes('class')) return '5 участников';
    if (card.id.includes('fake-friend')) return 'новый аккаунт';
    return 'в сети';
  }

  function showSMS(card) {
    const msgs = (card.messages || []).map(message => `
      <div class="bubble">${makeBubble(message)}</div>
    `).join('');
    return `<div class="screen screen--sms">
      ${makeStatusBar(false, card.time)}
      <div class="appbar">
        <span class="appbar__back">‹</span>
        <span class="appbar__avatar">${escapeHtml(getInitials(card.sender))}</span>
        <div class="appbar__title"><b>${escapeHtml(card.sender)}</b><span>СМС</span></div>
        <span class="appbar__spacer"></span>
        <span class="appbar__back" style="opacity:.35">ⓘ</span>
      </div>
      <div class="sms-thread">
        <div class="sms-time">Сегодня, ${escapeHtml(card.time)}</div>
        ${msgs}
      </div>
      <div class="sms-input"><span>Сообщение</span><i>↑</i></div>
      <div class="phone-homebar"></div>
    </div>`;
  }

  function showChat(card) {
    const msgs = (card.messages || []).map(message => `
      <div class="chat-msg">
        ${message.author ? `<div class="chat-msg__author">${escapeHtml(message.author)}</div>` : ''}
        <div class="chat-bubble">${escapeHtml(message.text)}</div>
      </div>
    `).join('');
    return `<div class="screen screen--chat">
      ${makeStatusBar(false, card.time)}
      <div class="chat-head">
        <span class="appbar__back">‹</span>
        <span class="chat-head__avatar">${escapeHtml(getInitials(card.sender))}</span>
        <div class="chat-head__name"><b>${escapeHtml(card.sender)}</b><span>${escapeHtml(showChatStatus(card))}</span></div>
        <span class="appbar__spacer"></span>
        <span class="appbar__back" style="opacity:.35">⋯</span>
      </div>
      <div class="chat-thread">${msgs}</div>
      <div class="chat-input"><span>Сообщение</span><i>➤</i></div>
      <div class="phone-homebar"></div>
    </div>`;
  }

  function showAd(card) {
    const ad = card.ad || {};
    return `<div class="screen screen--ad">
      ${makeStatusBar(false, card.time)}
      <div class="ad-photo" style="background:${escapeHtml(ad.gradient || 'linear-gradient(135deg,#29304a,#0c1020)')}">
        <span class="ad-badge">${escapeHtml(ad.badge || 'Объявление')}</span>
        ${icon(ad.icon || 'tag')}
      </div>
      <div class="ad-body">
        <div class="ad-price">${escapeHtml(ad.price || '')}</div>
        <div class="ad-title">${escapeHtml(ad.title || card.short)}</div>
        <div class="ad-seller">
          <span class="ad-seller__avatar">${escapeHtml(getInitials(ad.seller || card.sender))}</span>
          <div><b>${escapeHtml(ad.seller || card.sender)}</b><span>${escapeHtml(ad.city || 'Москва')}</span></div>
        </div>
        <p class="ad-desc">${escapeHtml(ad.description || '')}</p>
      </div>
      <div class="ad-cta"><span>${ad.badge === 'Покупатель' ? 'Написать покупателю' : 'Написать продавцу'}</span></div>
    </div>`;
  }

  function showIncomingCall(card, mode = 'game') {
    const call = card.call || {};
    const action = mode === 'demo' ? 'data-demo-action' : 'data-call-action';
    return `<div class="screen screen--call">
      ${makeStatusBar(true, card.time)}
      <div class="call-top">входящий звонок</div>
      <div class="call-person">
        <div class="call-avatar call-avatar--rings">${escapeHtml(call.avatar || getInitials(card.sender))}</div>
        <div class="call-name">${escapeHtml(call.name || card.sender)}</div>
        <div class="call-number">${escapeHtml(call.number || '')}</div>
        <div class="call-sub">${escapeHtml(call.subtitle || 'мобильный')}</div>
      </div>
      <div class="call-actions">
        <button class="call-action call-action--decline" type="button" ${action}="decline">${icon('phone-off')}<span>Сбросить</span></button>
        <button class="call-action call-action--accept" type="button" ${action}="accept">${icon('phone')}<span>Ответить</span></button>
      </div>
      <div class="phone-homebar phone-homebar--light"></div>
    </div>`;
  }

  function showActiveCall(card, options = {}) {
    const call = card.call || {};
    const declined = !!options.declined;
    const demo = !!options.demo;
    const action = demo ? 'data-demo-action' : 'data-call-action';
    return `<div class="screen screen--call">
      ${makeStatusBar(true, card.time)}
      <div class="call-active">
        <div class="call-active__top">
          <div class="call-active__name">${escapeHtml(call.name || card.sender)}</div>
          <div class="call-active__timer" id="call-timer">00:00</div>
        </div>
        <div class="call-avatar call-active__avatar">${escapeHtml(call.avatar || getInitials(card.sender))}</div>
        <div class="call-subtitles" id="call-subtitles"></div>
        <div class="call-wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
        ${declined ? '' : `<div class="call-actions" style="margin-top:0;padding:0 0 4px">
          <button class="call-action call-action--decline" type="button" ${action}="hangup">${icon('phone-off')}<span>Завершить</span></button>
        </div>`}
      </div>
      <div class="phone-homebar phone-homebar--light"></div>
    </div>`;
  }

  function showNotification(card) {
    const screen = $('#phone-screen');
    if (!screen) return;
    const old = $('.notif', screen);
    if (old) old.remove();
    const notif = document.createElement('div');
    notif.className = 'notif';
    notif.innerHTML = `
      <span class="notif__icon">${icon(card.type === 'sms' ? 'message' : 'chat')}</span>
      <div class="notif__body">
        <div class="notif__title">${escapeHtml(card.sender)}</div>
        <div class="notif__text">${escapeHtml(card.preview || '')}</div>
      </div>
      <span class="notif__time">сейчас</span>`;
    screen.appendChild(notif);
    clearTimeout(state.notifTimer);
    state.notifTimer = setTimeout(() => {
      notif.classList.add('is-out');
      setTimeout(() => notif.remove(), 380);
    }, 2600);
  }

  function showPhone(card) {
    const screen = $('#phone-screen');
    if (!screen) return;
    if (card.type === 'call') screen.innerHTML = showIncomingCall(card);
    if (card.type === 'sms') screen.innerHTML = showSMS(card);
    if (card.type === 'chat') screen.innerHTML = showChat(card);
    if (card.type === 'ad') screen.innerHTML = showAd(card);
  }

  const CIRCUMFERENCE = 213.6;

  function getClockParts() {
    return {
      card: $('#timer-card'),
      value: $('#timer-value'),
      label: $('#timer-label'),
      circle: $('#timer-circle')
    };
  }

  function drawClock(remaining, total) {
    const el = getClockParts();
    if (!el.card) return;
    const left = Math.max(0, Math.min(total, remaining));
    const progress = total > 0 ? left / total : 0;
    if (el.value) el.value.textContent = String(Math.ceil(left));
    if (el.label) {
      const sec = Math.ceil(left);
      el.label.textContent = `${sec} ${addEnding(sec, ['секунда', 'секунды', 'секунд'])}`;
    }
    if (el.circle) el.circle.style.strokeDashoffset = String(CIRCUMFERENCE * (1 - progress));
    el.card.classList.toggle('is-warning', left <= 7 && left > 3);
    el.card.classList.toggle('is-danger', left <= 3 && left > 0);
  }

  function stopClockTick() {
    const game = state.game;
    if (!game || !game.timer || !game.timer.id) return;
    clearInterval(game.timer.id);
    game.timer.id = null;
  }

  function stopClock() {
    stopClockTick();
  }

  function startClock(seconds) {
    const game = state.game;
    if (!game) return;
    stopClockTick();
    game.timer = {
      total: seconds,
      remaining: seconds,
      deadline: performance.now() + seconds * 1000,
      id: null,
      pausedLeft: null
    };
    const el = getClockParts();
    if (el.card) el.card.classList.remove('is-paused');
    drawClock(seconds, seconds);
    game.timer.id = setInterval(() => {
      const current = state.game;
      if (!current || !current.timer) return;
      const left = Math.max(0, (current.timer.deadline - performance.now()) / 1000);
      current.timer.remaining = left;
      drawClock(left, current.timer.total);
      if (left <= 0) {
        stopClockTick();
        checkAnswer(null, 'timeout');
      }
    }, 100);
  }

  function showClockPaused(label) {
    const game = state.game;
    if (game) {
      stopClockTick();
      game.timer = null;
    }
    const el = getClockParts();
    if (!el.card) return;
    el.card.classList.remove('is-warning', 'is-danger');
    el.card.classList.add('is-paused');
    if (el.value) el.value.textContent = String(SECONDS);
    if (el.label) el.label.textContent = label || 'Пауза';
    if (el.circle) el.circle.style.strokeDashoffset = '0';
  }

  function pauseClock() {
    const game = state.game;
    if (!game || !game.timer || !game.timer.id) return;
    pausedRemaining = Math.max(0, (game.timer.deadline - performance.now()) / 1000);
    stopClockTick();
    const el = getClockParts();
    if (el.card) el.card.classList.add('is-paused');
    if (el.label) el.label.textContent = 'Пауза';
  }

  function pauseWhenTabHidden() {
    const game = state.game;
    if (!game || !game.timer || !game.timer.id) return;
    state.autoPaused = true;
    pauseClock();
  }

  function resumeWhenTabVisible() {
    if (!state.autoPaused) return;
    state.autoPaused = false;
    resumeClock();
  }

  function resumeClock() {
    const game = state.game;
    if (!game || !game.timer || pausedRemaining == null) return;
    const el = getClockParts();
    if (el.card) el.card.classList.remove('is-paused');
    game.timer.deadline = performance.now() + pausedRemaining * 1000;
    pausedRemaining = null;
    game.timer.id = setInterval(() => {
      const current = state.game;
      if (!current || !current.timer) return;
      const left = Math.max(0, (current.timer.deadline - performance.now()) / 1000);
      current.timer.remaining = left;
      drawClock(left, current.timer.total);
      if (left <= 0) {
        stopClockTick();
        checkAnswer(null, 'timeout');
      }
    }, 100);
  }

  function showHint(text) {
    const el = $('#stage-hint span');
    if (el) el.textContent = text;
  }

  function allowAnswers(enabled) {
    $$('[data-answer]').forEach(btn => { btn.disabled = !enabled; });
    const unsure = $('#unsure-btn');
    if (unsure) unsure.disabled = !enabled || (state.game && state.game.unsureUsed);
  }

  function setSafeAnswer(type) {
    const safe = $('.answer--safe .answer__text b');
    if (safe) safe.textContent = SAFE_LABELS[type] || 'Всё нормально';
  }

  function showLevel() {
    const game = state.game;
    if (!game) return;
    const total = (state.user?.points || 0) + Math.max(0, game.score || 0);
    const level = getLevel(total);
    const badge = $('#game-level');
    if (badge) {
      badge.textContent = level.name;
      badge.dataset.level = String(level.difficulty);
    }
    const score = $('#game-score');
    if (score) score.textContent = String(total);
    const fill = $('#level-progress-fill');
    if (fill) {
      const percent = level.next
        ? Math.max(0, Math.min(100, ((total - level.min) / (level.next - level.min)) * 100))
        : 100;
      fill.style.width = `${percent}%`;
    }
    const hint = $('#level-hint');
    if (hint) hint.textContent = level.hint;
    const streakLine = $('#streak-line');
    if (streakLine) {
      streakLine.hidden = !game.streak;
      const streak = $('#streak-count');
      if (streak) streak.textContent = String(game.streak);
    }
  }

  function startGame(force = false) {
    if (state.game && !force) {
      goToPage('play');
      return;
    }
    closeModal();
    stopCallText();
    clearInterval(state.game && state.game.callClock);
    clearTimeout(state.notifTimer);
    state.autoPaused = false;

    const userLevel = state.user?.difficulty || 1;
    const difficultyPattern = userLevel >= 4 ? [2, 3, 3] : userLevel === 3 ? [2, 2, 3] : userLevel === 2 ? [1, 2, 2] : [1, 1, 2];
    const used = new Set();
    const cards = [];
    for (const difficulty of difficultyPattern) {
      const pool = mixArray(CARDS.filter(card => card.difficulty === difficulty && !used.has(card.id)));
      const card = pool[0] || mixArray(CARDS.filter(item => !used.has(item.id)))[0];
      if (card) {
        cards.push(card);
        used.add(card.id);
      }
    }

    if (cards.length && !cards.some(card => !card.fraud)) {
      const replacement = mixArray(CARDS.filter(card => !card.fraud && card.difficulty <= 2 && !used.has(card.id)))[0];
      if (replacement) cards[cards.length - 1] = replacement;
    }
    if (cards.length && !cards.some(card => card.fraud)) {
      const replacement = mixArray(CARDS.filter(card => card.fraud && !used.has(card.id)))[0];
      if (replacement) cards[cards.length - 1] = replacement;
    }

    state.result = null;
    state.game = {
      cards,
      index: 0,
      score: 0,
      results: [],
      streak: 0,
      bestStreak: 0,
      unsureUsed: false,
      answered: false,
      timer: null,
      callStarted: false,
      callSession: 0,
      callClock: null,
      awaitingCall: false
    };

    setAddress('play');
    showPage('play');
    showCard();
  }

  function showCard() {
    const game = state.game;
    if (!game) return;
    const card = game.cards[game.index];
    if (!card) {
      endGame();
      return;
    }

    closeModal();
    stopCallText();
    clearInterval(game.callClock);
    game.callClock = null;
    game.answered = false;
    state.autoPaused = false;
    game.callStarted = false;
    game.awaitingCall = card.type === 'call';
    game.callSession++;
    showLevel();

    const counter = $('#game-counter');
    if (counter) counter.textContent = `Карточка ${game.index + 1} из ${game.cards.length}`;
    const topic = $('#game-topic');
    if (topic) topic.textContent = (TOPICS[card.topic] || {}).short || 'Ситуация';
    const fill = $('#game-progress-fill');
    if (fill) fill.style.width = `${((game.index + 1) / game.cards.length) * 100}%`;

    const unsure = $('#unsure-btn');
    if (unsure) {
      unsure.disabled = game.unsureUsed;
      unsure.querySelector('span').textContent = game.unsureUsed
        ? 'Шанс «не уверен» использован'
        : 'Не уверен — показать ответ';
    }

    setSafeAnswer(card.type);
    const tip = $('#game-tip');
    if (tip) tip.textContent = TIPS[game.index % TIPS.length];

    showPhone(card);

    const callQuick = $('#call-quick');
    if (callQuick) callQuick.hidden = card.type !== 'call';

    if (card.type === 'call') {
      allowAnswers(false);
      showClockPaused('После ответа');
      showHint('Ответьте на звонок, чтобы услышать разговор');
    } else {
      allowAnswers(true);
      startClock(SECONDS);
      showHint('Смотрите на отправителя, адрес и срочность');
      if (card.type === 'ad') {
      } else {
        showNotification(card);
      }
    }
  }

  function startCallTimer(startedAt) {
    const game = state.game;
    if (!game) return;
    clearInterval(game.callClock);
    game.callClock = setInterval(() => {
      const el = $('#call-timer');
      if (!el) return;
      const seconds = Math.max(0, Math.floor((Date.now() - startedAt) / 1000));
      const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
      const ss = String(seconds % 60).padStart(2, '0');
      el.textContent = `${mm}:${ss}`;
    }, 500);
  }

  function addCallLine(text, muted = false) {
    const box = $('#call-subtitles');
    if (!box) return;
    $$('.call-line', box).forEach(line => line.classList.add('call-line--muted'));
    const line = document.createElement('div');
    line.className = 'call-line' + (muted ? ' call-line--muted' : '');
    line.textContent = text;
    box.appendChild(line);
    box.scrollTop = box.scrollHeight;
  }

  function stopCallText() {
    clearTimeout(callScriptTimer);
    callScriptTimer = null;
  }

  function showCallLine(card, index, text, options, onend) {
    const delay = Math.max(900, Math.min(4500, 700 + text.length * 35));
    callScriptTimer = setTimeout(onend, delay);
  }

  function answerCall() {
    const game = state.game;
    if (!game || game.answered || game.callStarted) return;
    const card = game.cards[game.index];
    game.callStarted = true;
    game.callSession++;
    const quick = $('#call-quick');
    if (quick) quick.hidden = true;
    const screen = $('#phone-screen');
    if (screen) screen.innerHTML = showActiveCall(card);
    startCallTimer(Date.now());
    showHint('Слушайте разговор и смотрите на субтитры');
    showCallText(card);
  }

  function declineCall() {
    const game = state.game;
    if (!game || game.answered || game.callStarted) return;
    const card = game.cards[game.index];
    game.callStarted = true;
    game.awaitingCall = false;
    game.callSession++;
    const quick = $('#call-quick');
    if (quick) quick.hidden = true;
    const screen = $('#phone-screen');
    if (screen) screen.innerHTML = showActiveCall(card, { declined: true });
    addCallLine('Вы сбросили звонок.');
    addCallLine('Теперь примите решение: это был мошенник или обычный звонок?');
    showHint('Время пошло — примите решение');
    startClock(SECONDS);
    allowAnswers(true);
  }

  function hangupCall() {
    const game = state.game;
    if (!game || game.answered) return;
    stopCallText();
    game.callSession++;
    game.awaitingCall = false;
    clearInterval(game.callClock);
    game.callClock = null;
    addCallLine('Вы завершили разговор.', true);
    showHint('Время пошло — примите решение');
    if (!game.timer || !game.timer.id) startClock(SECONDS);
    allowAnswers(true);
  }

  function showCallText(card) {
    const game = state.game;
    if (!game) return;
    const script = (card.call && card.call.script) || [];
    const session = game.callSession;
    let index = 0;

    const next = () => {
      const current = state.game;
      if (!current || current !== game || current.answered) return;
      if (current.callSession !== session) return;
      if (index >= script.length) {
        current.awaitingCall = false;
        allowAnswers(true);
        showHint('Разговор закончен — примите решение');
        startClock(SECONDS);
        return;
      }
      const line = script[index];
      addCallLine(line.text);
      showCallLine(card, index, line.text, {
        pitch: line.pitch || 1,
        rate: 0.97
      }, next);
      index++;
    };

    if (!script.length) {
      game.awaitingCall = false;
      allowAnswers(true);
      startClock(SECONDS);
      return;
    }
    next();
  }

  function sendAnswer(kind) {
    const game = state.game;
    if (!game || game.answered || game.awaitingCall) return;
    checkAnswer(kind, 'answer');
  }

  function checkAnswer(choice, reason) {
    const game = state.game;
    if (!game || game.answered) return;
    const card = game.cards[game.index];
    if (!card) return;

    game.answered = true;
    state.autoPaused = false;
    stopClock();
    stopCallText();
    clearInterval(game.callClock);
    game.callClock = null;

    let correct = null;
    let points = 0;
    let unsure = false;
    let timeout = false;

    if (reason === 'timeout') {
      timeout = true;
      game.streak = 0;
    } else if (reason === 'unsure') {
      unsure = true;
      game.streak = 0;
    } else {
      correct = (choice === 'fraud') === card.fraud;
      points = correct ? 100 : -50;
      game.streak = correct ? game.streak + 1 : 0;
      game.bestStreak = Math.max(game.bestStreak, game.streak);
    }

    game.score += points;
    showLevel();
    const result = {
      cardId: card.id,
      correct,
      points,
      unsure,
      timeout,
      choice: choice || null
    };
    game.results.push(result);

    allowAnswers(false);
    const unsureBtn = $('#unsure-btn');
    if (unsureBtn) unsureBtn.disabled = true;

    showDebrief(card, result);
  }

  function useNotSure() {
    const game = state.game;
    if (!game || game.answered || game.awaitingCall || game.unsureUsed) return;
    game.unsureUsed = true;
    const unsure = $('#unsure-btn');
    if (unsure) {
      unsure.disabled = true;
      const label = unsure.querySelector('span');
      if (label) label.textContent = 'Шанс «не уверен» использован';
    }
    checkAnswer(null, 'unsure');
  }

  function showDebrief(card, result) {
    let verdictClass = 'neutral';
    let verdictIcon = 'eye';
    let title = 'Разбор без оценки';
    let subtitle = 'Разберём без оценки.';
    let pillClass = 'score-pill--zero';
    let pillText = '0';

    if (result.timeout) {
      verdictClass = 'bad';
      verdictIcon = 'timer';
      title = 'Время вышло';
      subtitle = 'Мошенник не ждёт.';
      pillClass = 'score-pill--zero';
      pillText = '0';
    } else if (result.unsure) {
      verdictClass = 'neutral';
      verdictIcon = 'eye';
      title = 'Без оценки';
      subtitle = 'Разберём признак.';
      pillClass = 'score-pill--zero';
      pillText = '0';
    } else if (result.correct) {
      verdictClass = 'ok';
      verdictIcon = 'check';
      title = 'Верно!';
      subtitle = card.fraud ? 'Признак замечен.' : 'Обмана не было.';
      pillClass = 'score-pill--plus';
      pillText = `+${result.points}`;
    } else {
      verdictClass = 'bad';
      verdictIcon = 'x';
      title = 'Ошибка';
      subtitle = card.fraud ? 'Так и попадаются.' : 'Это была нормальная ситуация.';
      pillClass = 'score-pill--minus';
      pillText = `−${Math.abs(result.points)}`;
    }

    const signs = card.fraud ? (card.flags || []) : (card.safe || []);
    const trick = getTrickInfo(card);
    const action = getActionInfo(card);
    const last = state.game && state.game.index >= state.game.cards.length - 1;
    const persona = findPersona(card);
    const tone = getResultTone(result);
    const personaBlock = `
      <div class="persona-result persona-result--${tone}">
        ${makePersonaCircle(card, result, 'lg')}
        <div class="persona-result__copy">
          <span>${persona ? 'Кто причина' : 'Причина'}</span>
          <b>${persona ? escapeHtml(persona.label) : 'Обмана нет'}</b>
          <p>${persona ? `Приём: ${escapeHtml(trick.label)}` : 'Признаков мошенничества не было — это обычная ситуация.'}</p>
        </div>
      </div>`;

    const html = `
      <div class="modal-backdrop" data-modal-static="1">
        <div class="modal modal--debrief" role="dialog" aria-modal="true" aria-labelledby="debrief-title">
          <div class="modal__head">
            <span class="verdict-icon verdict-icon--${verdictClass}">${icon(verdictIcon)}</span>
            <div class="modal__headtext">
              <h2 id="debrief-title">${title}</h2>
              <p>${subtitle}</p>
            </div>
            <span class="score-pill ${pillClass}">${pillText}</span>
            <button class="btn btn--primary btn--sm modal__next" type="button" data-next="1">
              ${last ? 'К результату' : 'Дальше'} ${icon('arrow-right')}
            </button>
          </div>
          <div class="modal__body">
            ${personaBlock}
            ${signs.length ? `<div class="flag-grid ${card.fraud ? '' : 'flag-grid--safe'}">${signs.map(item => makeFlagTile(item, !card.fraud)).join('')}</div>` : ''}
            <div class="debrief-pair">
              ${card.fraud ? `<div class="trick-banner">
                <span class="trick-banner__icon trick-banner__icon--pic"><img src="${getFlagImage(trick.label)}" alt=""></span>
                <span class="trick-banner__text"><span>Приём мошенника</span><b>${escapeHtml(trick.label)}</b></span>
              </div>` : ''}
              <div class="action-tile">
                <span class="action-tile__icon action-tile__icon--pic"><img src="${getFlagImage(action.label)}" alt=""></span>
                <span class="action-tile__text"><span>Как надо было</span><b>${escapeHtml(action.label)}</b></span>
              </div>
            </div>
            <details class="more-details">
              <summary>Подробнее текстом ${icon('chevron-down')}</summary>
              <div class="more-details__body">
                <p><b>Как действовать:</b> ${escapeHtml(card.action)}</p>
                <p><b>Почему:</b> ${escapeHtml(card.explain)}</p>
                ${card.law ? `<div class="law-box"><b>Закон:</b> ${escapeHtml(card.law)}</div>` : ''}
              </div>
            </details>
          </div>
        </div>
      </div>`;

    openModal(html, 'debrief');
  }

  function goNextCard() {
    const game = state.game;
    if (!game) {
      closeModal();
      return;
    }
    closeModal();
    game.index++;
    if (game.index >= game.cards.length) endGame();
    else showCard();
  }

  function endGame() {
    const game = state.game;
    if (!game) return;
    state.autoPaused = false;
    stopCallText();
    stopClock();
    clearInterval(game.callClock);

    const results = game.results.slice();
    const correct = results.filter(result => result.correct === true).length;
    const total = results.length || game.cards.length;
    const accuracy = total ? Math.round((correct / total) * 100) : 0;
    const topics = {};

    results.forEach(result => {
      const card = CARDS.find(item => item.id === result.cardId);
      if (!card) return;
      if (!topics[card.topic]) topics[card.topic] = { total: 0, correct: 0 };
      topics[card.topic].total++;
      if (result.correct === true) topics[card.topic].correct++;
    });

    const entry = {
      id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      date: new Date().toISOString(),
      score: game.score,
      correct,
      total,
      accuracy,
      bestStreak: game.bestStreak || 0,
      level: getLevel((state.user?.points || 0) + Math.max(0, game.score)).name,
      topics,
      results
    };

    store.history.unshift(entry);
    store.history = store.history.slice(0, 30);
    saveData();
    addPlayerPoints(entry);

    state.game = null;
    state.result = entry;
    setAddress('result');
    showPage('result');
  }

  function bestGameScore() {
    return store.history.reduce((best, item) => Math.max(best, item.score || 0), 0);
  }

  function showResult() {
    const root = $('#result-root');
    if (!root) return;
    const result = state.result;
    if (!result) {
      goToPage('home');
      return;
    }

    const accuracy = Math.round(result.accuracy || 0);
    const results = result.results || [];
    const bestStreak = result.bestStreak || 0;
    const best = Math.max(bestGameScore(), result.score || 0);
    const circumference = 628;

    let title = 'Пока легко попасться';
    if (accuracy >= 90) title = 'Отличная тренировка';
    else if (accuracy >= 70) title = 'Хороший результат';
    else if (accuracy >= 50) title = 'Есть над чем поработать';

    let insight;
    if (accuracy >= 80) {
      insight = `Вы хорошо различаете опасные и обычные ситуации. Лучшая серия — ${bestStreak}. Теперь важно не потерять эту привычку в реальном разговоре.`;
    } else if (bestStreak >= 2) {
      insight = 'Серия была, но сложные карточки сбили. Смотрите не на текст, а на адрес, отправителя и просьбу о коде или деньгах.';
    } else {
      insight = 'Главное — не угадывать, а находить признак: адрес, отправителя, просьбу о коде или переводе. Начните с этих четырёх.';
    }

    const topicKeys = Object.keys(result.topics || {}).filter(key => result.topics[key].total > 0);
    topicKeys.sort((a, b) => {
      const aa = result.topics[a].correct / result.topics[a].total;
      const bb = result.topics[b].correct / result.topics[b].total;
      return aa - bb;
    });

    const topicRows = topicKeys.map(key => {
      const topic = result.topics[key];
      const topicInfo = TOPICS[key] || { label: key, icon: 'target' };
      const percent = Math.round((topic.correct / topic.total) * 100);
      const topicPersona = PERSONAS[TOPIC_PERSONAS[key] || 'bank'] || PERSONAS.bank;
      return `<div class="topic-row ${percent < 60 ? 'is-weak' : ''}">
        <span class="topic-row__name"><span class="topic-avatar"><img src="${topicPersona.img}" alt=""></span>${escapeHtml(topicInfo.label)}</span>
        <div class="topic-bar"><span style="width:${percent}%"></span></div>
        <span class="topic-row__value">${topic.correct}/${topic.total}</span>
      </div>`;
    }).join('');

    const heroPersonas = [];
    const heroKeys = new Set();
    results.forEach(item => {
      const card = CARDS.find(entry => entry.id === item.cardId);
      const persona = findPersona(card);
      if (persona && !heroKeys.has(persona.key)) {
        heroKeys.add(persona.key);
        heroPersonas.push(persona);
      }
    });

    const reviewRows = results.map(item => {
      const card = CARDS.find(entry => entry.id === item.cardId);
      const short = card ? card.short : 'Карточка';
      const type = card ? TYPE_NAMES[card.type] : 'Ситуация';
      const status = item.correct === true ? 'ok' : item.correct === false ? 'bad' : 'neutral';
      const statusIcon = status === 'ok' ? 'check' : status === 'bad' ? 'x' : 'eye';
      const label = item.timeout ? 'Время вышло' : item.unsure ? 'Без оценки' : item.correct ? 'Верно' : 'Ошибка';
      const score = item.points > 0 ? `+${item.points}` : item.points < 0 ? `−${Math.abs(item.points)}` : '0';
      const persona = findPersona(card);
      const reason = persona ? persona.label : 'Обмана нет';
      return `<div class="review-item">
        ${makePersonaCircle(card, item, 'sm')}
        <div class="review-item__body"><b>${escapeHtml(short)}</b><span>${escapeHtml(type)} · ${label} · ${escapeHtml(reason)}</span></div>
        <span class="review-item__score ${item.points > 0 ? 'pos' : item.points < 0 ? 'neg' : ''}">${score}</span>
      </div>`;
    }).join('');

    root.innerHTML = `
      <div class="result-wrap">
        <section class="result-hero">
          <div class="score-orb">
            <svg viewBox="0 0 236 236" aria-hidden="true">
              <defs>
                <linearGradient id="scoreGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stop-color="#3ee6c1"></stop>
                  <stop offset="0.55" stop-color="#5bd7ff"></stop>
                  <stop offset="1" stop-color="#8b7cff"></stop>
                </linearGradient>
              </defs>
              <circle class="score-orb__bg" cx="118" cy="118" r="100"></circle>
              <circle class="score-orb__fg" id="score-circle" cx="118" cy="118" r="100"></circle>
            </svg>
            <div class="score-orb__inner">
              <span class="score-orb__value">${result.score}</span>
              <span class="score-orb__label">очков</span>
            </div>
          </div>
          <div class="result-copy">
            <span class="kicker">Тренировка завершена · ${escapeHtml(result.level || getLevel(result.score).name)}</span>
            <h1>${title}</h1>
            <p>Вы верно определили <b>${result.correct} из ${result.total}</b> ситуаций. Ниже — что получилось, где просели и что стоит запомнить.</p>
            <div class="result-stats">
              <div class="result-stat"><b>${result.correct}/${result.total}</b><span>верных ответов</span></div>
              <div class="result-stat"><b>${accuracy}%</b><span>точность</span></div>
              <div class="result-stat"><b>${best}</b><span>лучший счёт</span></div>
              <div class="result-stat"><b>${bestStreak}</b><span>лучшая серия</span></div>
            </div>
            <div class="insight">${icon('spark')}<span>${insight}</span></div>
            ${heroPersonas.length ? `<div class="result-cast">
              <span class="result-cast__label">Кто тебе попался</span>
              <div class="result-cast__row">${heroPersonas.map(persona => `<span class="persona-face" title="${escapeHtml(persona.label)}"><img src="${persona.img}" alt=""></span>`).join('')}</div>
            </div>` : ''}
            <div class="result-actions">
              <button class="btn btn--primary" type="button" data-action="restart">${icon('refresh')} Ещё тренировка</button>
              <button class="btn btn--ghost" type="button" data-action="review">${icon('eye')} Разобрать ошибки</button>
              <button class="btn btn--ghost" type="button" data-action="share">${icon('share')} Скопировать</button>
            </div>
          </div>
        </section>

        ${topicRows ? `<section class="result-section">
          <h2>По темам</h2>
          <div class="topic-list">${topicRows}</div>
        </section>` : ''}

        <section class="result-section" id="result-review">
          <h2>Все карточки по порядку</h2>
          <div class="review-list">${reviewRows}</div>
        </section>
      </div>`;

    requestAnimationFrame(() => {
      const circle = $('#score-circle');
      if (circle) circle.style.strokeDashoffset = String(circumference * (1 - accuracy / 100));
    });

  }

  function copyResult() {
    const result = state.result;
    if (!result) return;
    const text = `Я прошёл тренировку «Кибернаставник»: ${result.correct} из ${result.total}, ${result.score} очков. Проверь, сможешь ли ты заметить мошенника.`;
    copyToClipboard(text);
  }

  function countLearned() {
    const ids = new Set(LEARN.map(item => item.id));
    return store.study.filter(id => ids.has(id)).length;
  }

  function showHomeLearn() {
    const grid = $('#home-learn-grid');
    if (!grid) return;
    grid.innerHTML = LEARN.map(item => `
      <button class="learn-mini" type="button" data-learn="${escapeHtml(item.id)}" aria-label="Приём ${escapeHtml(item.num)}: ${escapeHtml(item.title)}">
        <img class="learn-img" src="${escapeHtml(item.imageLight || item.image)}" alt="" loading="lazy">
        <span class="learn-mini__num">${escapeHtml(item.num)}</span>
        <span class="learn-mini__title">${escapeHtml(item.title)}</span>
      </button>
    `).join('');
  }

  function showLearn() {
    const grid = $('#learn-grid');
    if (!grid) return;
    const count = countLearned();
    const value = $('#learn-progress-value');
    if (value) value.textContent = `${count} / ${LEARN.length}`;
    const fill = $('#learn-progress-fill');
    if (fill) fill.style.width = `${LEARN.length ? (count / LEARN.length) * 100 : 0}%`;

    grid.innerHTML = LEARN.map(item => {
      const done = store.study.includes(item.id);
      const persona = PERSONAS[item.persona] || PERSONAS.bank;
      return `<button class="learn-card" type="button" data-learn="${escapeHtml(item.id)}">
        <div class="learn-card__media">
          <img class="learn-img" src="${escapeHtml(item.imageLight || item.image)}" alt="" loading="lazy">
          <span class="learn-persona" title="${escapeHtml(persona.label)}"><img src="${persona.img}" alt=""></span>
        </div>
        <span class="learn-card__num">${escapeHtml(item.num)}</span>
        ${done ? `<span class="learn-card__done">${icon('check')} изучено</span>` : ''}
        <div class="learn-card__body">
          <span class="learn-card__kicker">${escapeHtml(item.kicker)}</span>
          <h3>${escapeHtml(item.title)}</h3>
          <p>${escapeHtml(item.line)}</p>
          <span class="learn-card__cta">Смотреть ${icon('arrow-right')}</span>
        </div>
      </button>`;
    }).join('');
  }

  function makeLearnTiles(items, variant = '') {
    return `<div class="learn-tiles ${variant}">
      ${items.map(item => `<div class="learn-tile">
        <span class="learn-tile__icon">${icon(item.icon)}</span>
        <b>${escapeHtml(item.label)}</b>
      </div>`).join('')}
    </div>`;
  }

  function showLearnItem(id) {
    const index = LEARN.findIndex(entry => entry.id === id);
    if (index < 0) return;
    const item = LEARN[index];
    const next = LEARN[index + 1] || null;
    if (!store.study.includes(item.id)) {
      store.study.push(item.id);
      saveData();
    }
    showLearn();

    const progress = LEARN.map((_, dot) => `<span class="${dot <= index ? 'is-filled' : ''}"></span>`).join('');
    const persona = PERSONAS[item.persona] || PERSONAS.bank;

    const html = `
      <div class="modal-backdrop" data-modal-close="1">
        <div class="modal learn-modal" role="dialog" aria-modal="true" aria-labelledby="learn-title">
          <button class="modal-x" type="button" data-modal-close="1" aria-label="Закрыть">${icon('x')}</button>
          <div class="learn-modal__media">
            <img class="learn-img" src="${escapeHtml(item.imageLight || item.image)}" alt="Иллюстрация приёма ${escapeHtml(item.title)}">
            <span class="learn-persona learn-persona--modal" title="${escapeHtml(persona.label)}"><img src="${persona.img}" alt=""></span>
          </div>
          <div class="learn-modal__content">
            <div class="learn-modal__progress">${progress}</div>
            <span class="kicker">Приём ${escapeHtml(item.num)} · ${escapeHtml(item.kicker)} · ${index + 1} из ${LEARN.length}</span>
            <h2 id="learn-title">${escapeHtml(item.title)}</h2>
            <p class="learn-modal__line">${escapeHtml(item.line)}</p>
            <div class="learn-section">
              <div class="learn-section__label">Как выглядит</div>
              ${makeLearnTiles(item.look)}
            </div>
            <div class="learn-section">
              <div class="learn-section__label">Что делать</div>
              ${makeLearnTiles(item.do, 'learn-tiles--do')}
            </div>
            <div class="learn-remember">${escapeHtml(item.remember)}</div>
            <div class="learn-modal__actions">
              <button class="btn btn--ghost" type="button" data-modal-close="1">Понятно</button>
              ${next
                ? `<button class="btn btn--primary" type="button" data-learn="${escapeHtml(next.id)}">Следующий приём ${icon('arrow-right')}</button>`
                : `<button class="btn btn--primary" type="button" data-action="start">${icon('play')} Проверить себя</button>`}
            </div>
          </div>
        </div>
      </div>`;
    openModal(html, 'learn');
  }

  function showProgress() {
    const root = $('#progress-root');
    if (!root) return;
    const history = store.history;

    if (!history.length) {
      root.innerHTML = `<div class="empty-state">
        ${icon('chart')}
        <h3>Пока нет тренировок</h3>
        <p>Пройдите первую игру — здесь появятся счёт, точность и слабые темы.</p>
        <button class="btn btn--primary" type="button" data-action="start" style="margin-top:16px">${icon('play')} Начать тренировку</button>
      </div>`;
      return;
    }

    const games = history.length;
    const best = Math.max(...history.map(item => item.score || 0));
    const avgAccuracy = Math.round(history.reduce((sum, item) => sum + (item.accuracy || 0), 0) / games);
    const totalCards = history.reduce((sum, item) => sum + (item.total || 0), 0);

    const aggregate = {};
    history.forEach(item => {
      Object.entries(item.topics || {}).forEach(([key, value]) => {
        if (!aggregate[key]) aggregate[key] = { total: 0, correct: 0 };
        aggregate[key].total += value.total || 0;
        aggregate[key].correct += value.correct || 0;
      });
    });

    const topicKeys = Object.keys(aggregate).filter(key => aggregate[key].total > 0);
    topicKeys.sort((a, b) => (aggregate[a].correct / aggregate[a].total) - (aggregate[b].correct / aggregate[b].total));

    const topicRows = topicKeys.map(key => {
      const value = aggregate[key];
      const info = TOPICS[key] || { label: key, icon: 'target' };
      const percent = Math.round((value.correct / value.total) * 100);
      return `<div class="topic-row ${percent < 60 ? 'is-weak' : ''}">
        <span class="topic-row__name">${icon(info.icon)} ${escapeHtml(info.label)}</span>
        <div class="topic-bar"><span style="width:${percent}%"></span></div>
        <span class="topic-row__value">${percent}%</span>
      </div>`;
    }).join('');

    const historyRows = history.slice(0, 12).map(item => `
      <div class="history-row">
        <span class="history-row__date">${formatDate(item.date)}</span>
        <span class="history-row__score">${item.score} очк.</span>
        <span class="history-row__acc">${item.accuracy}%</span>
        <span class="history-row__badge"><span>${item.correct}/${item.total}</span></span>
      </div>
    `).join('');

    root.innerHTML = `<div class="progress-wrap">
      <div class="progress-grid">
        <div class="stat-tile stat-tile--accent"><b>${games}</b><span>${addEnding(games, ['тренировка', 'тренировки', 'тренировок'])}</span></div>
        <div class="stat-tile"><b>${best}</b><span>лучший счёт</span></div>
        <div class="stat-tile"><b>${avgAccuracy}%</b><span>средняя точность</span></div>
        <div class="stat-tile"><b>${totalCards}</b><span>карточек пройдено</span></div>
      </div>

      <section class="progress-section">
        <h2>По темам</h2>
        <div class="topic-list">${topicRows || '<p class="muted">Пока нет данных по темам.</p>'}</div>
      </section>

      <section class="progress-section">
        <h2>Последние тренировки</h2>
        <div class="history">${historyRows}</div>
        <div class="progress-actions">
          <button class="btn btn--danger btn--sm" type="button" data-action="reset-progress">${icon('refresh')} Сбросить прогресс</button>
        </div>
      </section>
    </div>`;
  }

  function openModal(html, type = 'default') {
    const root = $('#modal-root');
    if (!root) return;
    root.innerHTML = html;
    modalType = type;
    document.body.classList.add('modal-open');
    const focusTarget = root.querySelector('[data-next], .btn, button');
    if (focusTarget) setTimeout(() => focusTarget.focus(), 60);
  }

  function closeModal() {
    const root = $('#modal-root');
    if (!root) return;
    stopCallText();
    if (state.demo) state.demo = null;
    root.innerHTML = '';
    modalType = null;
    document.body.classList.remove('modal-open');
  }

  function askConfirm({ title, text, confirmLabel = 'Продолжить', danger = false, onConfirm, onCancel }) {
    const resume = !!(state.game && state.game.timer && state.game.timer.id);
    if (resume) pauseClock();
    state.confirmCallback = onConfirm || null;
    state.confirmCancel = onCancel || null;
    state.confirmResume = resume;
    const html = `
      <div class="modal-backdrop" data-modal-close="1">
        <div class="modal modal--narrow" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
          <div class="modal__head">
            <span class="verdict-icon ${danger ? 'verdict-icon--bad' : 'verdict-icon--neutral'}">${icon(danger ? 'alert' : 'target')}</span>
            <div class="modal__headtext"><h2 id="confirm-title">${escapeHtml(title)}</h2><p>${escapeHtml(text)}</p></div>
          </div>
          <div class="modal__foot">
            <button class="btn btn--ghost" type="button" data-confirm="no">Отмена</button>
            <button class="btn ${danger ? 'btn--danger' : 'btn--primary'}" type="button" data-confirm="yes">${escapeHtml(confirmLabel)}</button>
          </div>
        </div>
      </div>`;
    openModal(html, 'confirm');
  }

  function answerConfirm(yes) {
    const callback = state.confirmCallback;
    const cancel = state.confirmCancel;
    const resume = !!state.confirmResume;
    state.confirmCallback = null;
    state.confirmCancel = null;
    state.confirmResume = false;
    closeModal();
    if (yes) {
      if (callback) callback();
    } else {
      if (resume) resumeClock();
      if (cancel) cancel();
    }
  }

  function getDemoCard() {
    return CARDS.find(card => card.id === 'call-bank-security') || CARDS.find(card => card.type === 'call');
  }

  function showDemo() {
    state.demo = { session: 0, started: false };
    const html = `
      <div class="modal-backdrop" data-modal-close="1">
        <div class="modal modal--phone" role="dialog" aria-modal="true" aria-label="Демонстрация звонка">
          <button class="modal-x" type="button" data-modal-close="1" aria-label="Закрыть">${icon('x')}</button>
          <div class="demo-modal-inner">
            <div class="phone demo-modal-phone">
              <div class="phone__frame">
                <div class="phone__island"></div>
                <div class="phone__screen" id="demo-phone-screen"></div>
              </div>
            </div>
            <div class="demo-modal-note">Демонстрация. Голос синтезирован, номер вымышлен.</div>
            <div id="demo-footer"></div>
          </div>
        </div>
      </div>`;
    openModal(html, 'demo');
    showDemoPhone('ring');
  }

  function showDemoPhone(mode, options = {}) {
    const screen = $('#demo-phone-screen');
    if (!screen) return;
    const card = getDemoCard();
    if (!card) return;
    if (mode === 'ring') {
      screen.innerHTML = showIncomingCall(card, 'demo');
      return;
    }
    screen.innerHTML = showActiveCall(card, { ...options, demo: true });
  }

  function showDemoFooter(html) {
    const footer = $('#demo-footer');
    if (footer) footer.innerHTML = html;
  }

  function acceptDemoCall() {
    if (!state.demo) return;
    state.demo.started = true;
    showDemoPhone('active');
    const card = getDemoCard();
    const startedAt = Date.now();
    const timer = setInterval(() => {
      const el = $('#call-timer');
      if (!el) return;
      const seconds = Math.max(0, Math.floor((Date.now() - startedAt) / 1000));
      el.textContent = `00:${String(seconds % 60).padStart(2, '0')}`;
    }, 500);
    showDemoText(card, timer);
  }

  function showDemoText(card, clock) {
    const session = ++state.demo.session;
    let index = 0;
    const script = (card.call && card.call.script) || [];
    const next = () => {
      if (!state.demo || state.demo.session !== session) {
        clearInterval(clock);
        return;
      }
      if (index >= script.length) {
        clearInterval(clock);
        const el = $('#call-timer');
        if (el) el.textContent = '00:00';
        showDemoResult();
        return;
      }
      const line = script[index];
      addCallLine(line.text);
      showCallLine(card, index, line.text, {
        pitch: line.pitch || 1,
        rate: 0.97
      }, next);
      index++;
    };
    next();
  }

  function showDemoResult() {
    showDemoFooter(`<div class="demo-result">
      <span class="verdict-icon verdict-icon--bad">${icon('alert')}</span>
      <h2>Это мошенник</h2>
      <p>Банк не просит код из СМС. Код подтверждает перевод, а номер на экране можно подменить. Правильно — сбросить и перезвонить по 900.</p>
      <div class="demo-result__actions">
        <button class="btn btn--ghost" type="button" data-demo-action="replay">${icon('refresh')} Ещё раз</button>
        <button class="btn btn--primary" type="button" data-demo-action="start">${icon('play')} Пройти тренировку</button>
      </div>
    </div>`);
  }

  function declineDemoCall() {
    if (!state.demo) return;
    stopCallText();
    state.demo.session++;
    showDemoFooter(`<div class="demo-result">
      <span class="verdict-icon verdict-icon--ok">${icon('check')}</span>
      <h2>Сбросить — правильно</h2>
      <p>Вы не стали разговаривать с неизвестным номером. Хотите посмотреть, что обычно пишут в таком разговоре?</p>
      <div class="demo-result__actions">
        <button class="btn btn--ghost" type="button" data-demo-action="listen">${icon('chat')} Показать разговор</button>
        <button class="btn btn--primary" type="button" data-demo-action="start">${icon('play')} Пройти тренировку</button>
      </div>
    </div>`);
  }

  function showDemoConversation() {
    if (!state.demo) return;
    showDemoFooter('');
    showDemoPhone('active');
    const card = getDemoCard();
    const startedAt = Date.now();
    const timer = setInterval(() => {
      const el = $('#call-timer');
      if (!el) return;
      const seconds = Math.max(0, Math.floor((Date.now() - startedAt) / 1000));
      el.textContent = `00:${String(seconds % 60).padStart(2, '0')}`;
    }, 500);
    showDemoText(card, timer);
  }

  function doDemoAction(action) {
    if (action === 'accept') acceptDemoCall();
    if (action === 'decline') declineDemoCall();
    if (action === 'hangup') {
        if (state.demo) state.demo.session++;
      showDemoResult();
    }
    if (action === 'listen') showDemoConversation();
    if (action === 'replay') {
      stopCallText();
      state.demo = { session: 0, started: false };
      showDemoFooter('');
      showDemoPhone('ring');
    }
    if (action === 'start') {
      closeModal();
      startGame();
    }
    if (action === 'close') closeModal();
  }

  function doAction(action, element) {
    if (action === 'start') {
      if (state.game) {
        goToPage('play');
        showMessage('Тренировка уже идёт');
      } else {
        startGame();
      }
      return;
    }
    if (action === 'demo-call') { showDemo(); return; }
    if (action === 'quit') {
      askConfirm({
        title: 'Выйти из тренировки?',
        text: 'Результат этой игры не сохранится. Можно вернуться и пройти заново.',
        confirmLabel: 'Выйти',
        danger: true,
        onConfirm: () => {
          stopCallText();
          stopClock();
          state.game = null;
          goToPage('home');
          showMessage('Тренировка прервана');
        }
      });
      return;
    }
    if (action === 'restart') { startGame(true); return; }
    if (action === 'review') {
      const errors = (state.result && state.result.results || []).filter(item => item.correct === false).length;
      const target = $('#result-review');
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      showMessage(errors ? `Ошибок: ${errors}. Посмотрите разбор ниже.` : 'Ошибок нет — отличная работа!');
      return;
    }
    if (action === 'share') { copyResult(); return; }
    if (action === 'home') { goToPage('home'); return; }
    if (action === 'reset-progress') {
      askConfirm({
        title: 'Сбросить прогресс?',
        text: 'История тренировок удалится из этого браузера. Карточки не изменятся.',
        confirmLabel: 'Сбросить',
        danger: true,
        onConfirm: () => {
          store.history = [];
          saveData();
          showProgress();
          showMessage('Прогресс сброшен');
        }
      });
      return;
    }
    if (action === 'demo-close') { closeModal(); return; }
    if (action === 'close') { closeModal(); return; }
    if (element && element.dataset.action === 'close') closeModal();
  }

  function onPageClick(event) {
    const routeLink = event.target.closest('[data-route]');
    if (routeLink) {
      event.preventDefault();
      goToPage(routeLink.dataset.route);
      return;
    }

    const learnEl = event.target.closest('[data-learn]');
    if (learnEl) {
      event.preventDefault();
      showLearnItem(learnEl.dataset.learn);
      return;
    }

    const link = event.target.closest('[data-link]');
    if (link) {
      event.preventDefault();
      showMessage('Ссылки в тренажёре отключены — так безопаснее');
      return;
    }

    const closeEl = event.target.closest('[data-modal-close]');
    if (closeEl) {
      const isBackdrop = closeEl.classList.contains('modal-backdrop');
      if (!isBackdrop || event.target === closeEl) {
        if (modalType === 'confirm') answerConfirm(false);
        else closeModal();
        return;
      }

    }

    const confirmEl = event.target.closest('[data-confirm]');
    if (confirmEl) {
      answerConfirm(confirmEl.dataset.confirm === 'yes');
      return;
    }

    const nextEl = event.target.closest('[data-next]');
    if (nextEl) { goNextCard(); return; }

    const demoEl = event.target.closest('[data-demo-action]');
    if (demoEl) { doDemoAction(demoEl.dataset.doDemoAction); return; }

    const answerEl = event.target.closest('[data-answer]');
    if (answerEl) { sendAnswer(answerEl.dataset.answer); return; }

    const callEl = event.target.closest('[data-call-action]');
    if (callEl) {
      const action = callEl.dataset.callAction;
      if (action === 'accept') answerCall();
      if (action === 'decline') declineCall();
      if (action === 'hangup') hangupCall();
      return;
    }

    const unsureEl = event.target.closest('#unsure-btn');
    if (unsureEl) { useNotSure(); return; }

    const actionEl = event.target.closest('[data-action]');
    if (actionEl) { doAction(actionEl.dataset.action, actionEl); return; }

    if (event.target.classList.contains('modal-backdrop') && modalType !== 'debrief') {
      if (modalType === 'confirm') answerConfirm(false);
      else closeModal();
    }
  }

  function onKey(event) {
    const tag = (event.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

    if (event.key === 'Escape') {
      if (modalType === 'confirm') { answerConfirm(false); return; }
      if (modalType && modalType !== 'debrief') { closeModal(); return; }
      return;
    }

    if (modalType) {
      if ((event.key === ' ' || event.key === 'Enter') && modalType === 'debrief') {
        const next = $('[data-next]');
        if (next) {
          event.preventDefault();
          next.click();
        }
      }
      return;
    }

    if (state.view !== 'play' || !state.game) return;
    if (event.repeat) return;

    const key = event.key.toLowerCase();
    if (key === 'a' || key === 'ф' || key === 'arrowleft') {
      event.preventDefault();
      sendAnswer('fraud');
      return;
    }
    if (key === 'd' || key === 'в' || key === 'arrowright') {
      event.preventDefault();
      sendAnswer('safe');
      return;
    }
    if (key === 'u' || key === 'г') {
      useNotSure();
    }
  }

  function showUserChip() {
    const chip = $('#user-chip');
    if (!chip) return;
    if (!state.user) {
      chip.hidden = true;
      return;
    }
    chip.hidden = false;
    chip.innerHTML = `<b>${escapeHtml(state.user.name)}</b> · ${escapeHtml(state.user.level)}`;
  }

  function savePlayer(user) {
    state.user = user || null;
    store.user = state.user;
    saveData();
    showUserChip();
    showLevel();
  }

  function readPlayer() {
    if (store.user) {
      savePlayer(store.user);
      return;
    }
    const gate = $('#name-gate');
    if (gate) {
      gate.hidden = false;
      setTimeout(() => $('#name-input')?.focus(), 100);
    }
  }

  function saveName(event) {
    event.preventDefault();
    const input = $('#name-input');
    const hint = $('#name-hint');
    const name = (input?.value || '').trim();
    if (name.length < 2) {
      if (hint) hint.textContent = 'Введите хотя бы 2 символа.';
      return;
    }
    const level = getLevel(0);
    savePlayer({
      name,
      points: 0,
      games: 0,
      bestGameScore: 0,
      bestStreak: 0,
      level: level.name,
      difficulty: level.difficulty,
      next: level.next
    });
    if (hint) hint.textContent = '';
    const gate = $('#name-gate');
    if (gate) gate.hidden = true;
    showMessage(`Привет, ${name}! Уровень: ${level.name}`);
  }

  function init() {

    document.addEventListener('click', onPageClick);
    document.addEventListener('keydown', onKey);
    window.addEventListener('hashchange', handleMenu);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) pauseWhenTabHidden();
      else resumeWhenTabVisible();
    });


    const nameForm = $('#name-form');
    if (nameForm) nameForm.addEventListener('submit', saveName);

    readPlayer();

    handleMenu();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
