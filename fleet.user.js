
// ==UserScript==
// @name         Fleet: обращение в поддержку по шаблону
// @namespace    https://github.com/AkzholKozhatai/fleet-userscript
// @version      1.0.9
// @description  Инструменты и шаблоны обращений для Yandex Fleet
// @match        https://fleet.yandex.kz/*
// @run-at       document-start
// @grant        none
// @updateURL    https://raw.githubusercontent.com/AkzholKozhatai/fleet-userscript/main/fleet.user.js
// @downloadURL  https://raw.githubusercontent.com/AkzholKozhatai/fleet-userscript/main/fleet.user.js
// ==/UserScript==
(function () {
  'use strict';
  const NEW_TAB = true;
  const DAYS = 30;
  const FAR_RIGHT = false;
  const START_SHOWN = false;
  const THEME = 'dark';
  const PALETTES = {
    dark: {
      text: '#F2F1EF', muted: '#9E9B98', line: '#4A4845', red: '#FF6B5A',
      sec: '#3A3937', secHover: '#4A4845', yellow: '#FCE000', yellowHover: '#F2D800',
      panel: '#2B2A28', field: '#21201F', onYellow: '#21201F',
    },
    light: {
      text: '#21201F', muted: '#9E9B98', line: '#E0DEDA', red: '#FA3E2C',
      sec: '#F2F1EF', secHover: '#E8E6E2', yellow: '#FCE000', yellowHover: '#F2D800',
      panel: '#FFFFFF', field: '#FFFFFF', onYellow: '#21201F',
    },
  };
  const C = PALETTES[THEME] || PALETTES.dark;

  const REASONS = [
    { label: 'АФ норм' },
    { label: 'Вывод недоступен' },
    { label: 'Другое', custom: true },
  ];

  const TOPICS = {
    drivers: { key: '_topics.nested.drivers', text: 'Вопросы об исполнителе' },
    orders:  { key: '_topics.nested.orders_and_bonuses', text: 'Вопрос по заказам и бонусам' },
  };
  const SUB = {
    no_orders: { key: '_topics.nested.drivers.simple.no_orders', text: 'Не поступают заказы' },
    yandex_id: { key: '_topics.nested.drivers.simple.yandex_id', text: 'Проблемы с Яндекс ID' },
    rating: { key: '_topics.nested.drivers.simple.rating', text: 'Рейтинг и показатели' },
    restrictions: { key: '_topics.nested.drivers.simple.restrictions', text: 'Ограничение доступа к сервису' },
    payment: { key: '_topics.nested.orders_and_bonuses.simple.about_payment', text: 'Вопрос по оплате заказа' },
    bonus: {
  key: '_topics.nested.orders_and_bonuses.nested.about_bonus',
  text: 'Вопрос про бонус'
},
    complaint: { key: '_topics.nested.orders_and_bonuses.simple.user_complaint', text: 'Жалоба на пользователя' },
    completing: {
      key: '_topics.nested.orders_and_bonuses.simple.help_with_completing_delivery_orders',
      text: 'Помощь с завершением заказа по тарифам Доставка/Курьер/Грузовой'
    },
  };
  const TEMPLATES = [
    { id: 'no_orders', page: 'driver', topic: 'drivers', sub: 'no_orders', title: 'Нет заказов',
      text: 'Здравствуйте! Водителю не поступают заказы. Просим проверить и помочь решить проблему. Спасибо!' },
    { id: 'unbind_id', page: 'driver', topic: 'drivers', sub: 'yandex_id', title: 'Отвязка Яндекс ID',
      text: 'Здравствуйте! Просим отвязать Яндекс ID водителя. Спасибо!' },
    { id: 'rating_drop', page: 'driver', topic: 'drivers', sub: 'rating', title: 'Снижение рейтинга',
      text: 'Здравствуйте! Просим уточнить, по какой причине снизился рейтинг водителя. По словам водителя, он не нарушал правила сервиса и выполнял все требования. Просим проверить ситуацию и предоставить разъяснения. Спасибо!' },
    { id: 'priority_drop', page: 'driver', topic: 'drivers', sub: 'rating', title: 'Снижение приоритета',
      text: 'Здравствуйте! Просим уточнить, по какой причине снизился приоритет водителя. Просим проверить ситуацию и предоставить разъяснения. Спасибо!' },
    { id: 'cargo_exception', page: 'driver', topic: 'drivers', sub: 'restrictions', needCar: true, title: 'Исключение Грузовой',
      text: 'Добрый день! 🖐️\nПросим сделать исключение и открыть доступ на Грузовой тариф с машиной {car} года выпуска.\nФото авто и СТС прилагается\nЗаранее спасибо. 💙' },
    { id: 'no_payment', page: 'order', topic: 'orders', sub: 'payment', title: 'Не поступила оплата',
      text: 'Здравствуйте! Водителю не поступили деньги за заказ, хотя он был успешно выполнен. Просим проверить ситуацию и начислить оплату водителю. Спасибо!' },
    { id: 'client_unpaid', page: 'order', topic: 'orders', sub: 'complaint', title: 'Клиент не оплатил заказ',
      text: 'Здравствуйте! Клиент не оплатил заказ. Просим принять меры и рассмотреть возможность выплаты компенсации водителю. Спасибо!' },
      { id: 'distant_orders', page: 'order', topic: 'orders', sub: 'payment', title: 'Дальние заказы',
  text: 'Здравствуйте! Водитель жалуется на частые заказы с дальней подачей. Просим по возможности предоставлять ему заказы с более близкой подачей, чтобы сократить расстояние до клиента и время ожидания. Спасибо!' },
      { id: 'cheap_orders', page: 'order', topic: 'orders', sub: 'payment', title: 'Дешёвые заказы',
  text: 'Здравствуйте! Водитель недоволен стоимостью заказа. Просим пересчитать стоимость заказа, так как она слишком низкая с учётом пройденного расстояния и времени, затраченного водителем на выполнение заказа. Спасибо!' },
    { id: 'client_cancel', page: 'order', topic: 'orders', sub: 'complaint', title: 'Отмена заказа клиентом',
      text: 'Здравствуйте! Водитель преодолел большое расстояние до места подачи, однако по его прибытии клиент отменил заказ. Просим проверить ситуацию и принять меры в отношении клиента. Спасибо!' },
    { id: 'complete_order', page: 'order', topic: 'orders', sub: 'completing', title: 'Завершение заказа',
      text: 'Здравствуйте! Водитель уже передал заказ клиенту, и клиент получил его. Просим завершить заказ. Спасибо!' },
    { id: 'client_unreachable', page: 'order', topic: 'orders', sub: 'completing', title: 'Клиент вне связи (доставка)',
      text: 'Здравствуйте! Клиент не выходит на связь, водитель уже ожидает на месте. Самостоятельно отменить заказ водитель не может. Просим отменить заказ со стороны сервиса. Спасибо!' },
          { id: 'photo_car', page: 'driver', topic: 'drivers', sub: 'restrictions', title: 'Фотоконтроль автомобиля',
      text: 'Здравствуйте! Водитель прошёл фотоконтроль автомобиля, однако проверка до сих пор не завершена. Просим по возможности ускорить процесс проверки, так как водитель ожидает подтверждения и не может полноценно пользоваться сервисом. Спасибо!' },
    { id: 'photo_passport', page: 'driver', topic: 'drivers', sub: 'restrictions', title: 'Фотоконтроль паспорта',
      text: 'Здравствуйте! Водитель прошёл фотоконтроль паспорта, однако проверка всё ещё находится в обработке. Просим по возможности ускорить проверку документов, чтобы водитель мог продолжить работу без лишнего ожидания. Спасибо!' },
    { id: 'photo_branding', page: 'driver', topic: 'drivers', sub: 'restrictions', title: 'Фотоконтроль брендинга',
      text: 'Здравствуйте! Водитель прошёл фотоконтроль брендинга автомобиля, однако результат проверки до сих пор не поступил. Просим по возможности ускорить процесс рассмотрения, чтобы водитель мог продолжить работу на линии. Спасибо!' },
          { id: 'client_no_show', page: 'order', topic: 'orders', sub: 'complaint', title: 'Клиент не вышел',
      text: 'Здравствуйте! Водитель прибыл на место подачи, однако клиент так и не вышел на связь и не подошёл к автомобилю. В результате водитель потратил своё время и топливо, чтобы добраться до места подачи, но поездка не состоялась. Просим проверить ситуацию и принять соответствующие меры в отношении клиента. Спасибо!' },
    { id: 'client_conflict', page: 'order', topic: 'orders', sub: 'complaint', title: 'Конфликтный клиент',
      text: 'Здравствуйте! Клиент без видимых причин начал конфликтовать с водителем и провоцировать ссору. Просим разобраться в ситуации и учесть поведение клиента. Также просим не принимать его жалобу на водителя без проверки обстоятельств и подтверждения вины водителя. Спасибо!' },
  ];

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  async function need(fn, what, timeout = 15000) {
    const t0 = Date.now();
    while (Date.now() - t0 < timeout) {
      const v = fn();
      if (v) return v;
      await sleep(150);
    }
    throw new Error('не найден элемент: ' + what);
  }

  function setValue(el, value) {
    const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    el.focus();
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }

   function selectButton(labelText, nth = 0) {
    const labs = [...document.querySelectorAll('label')]
      .filter((l) => l.id && l.textContent.trim() === labelText);
    const lab = labs[nth];
    return lab && document.querySelector(`button[aria-labelledby~="${CSS.escape(lab.id)}"]`);
  }

  async function pick(label, o, nth = 0) {
    const btn = await need(() => selectButton(label, nth), `список «${label}»`);
    btn.click();
    const opt = await need(
      () => document.querySelector(`li[role="option"][data-key="${o.key}"]`) ||
            [...document.querySelectorAll('li[role="option"]')].find((li) => li.textContent.trim() === o.text),
      `вариант «${o.text}»`);
    opt.click();
    await sleep(400);
  }

  const accessBox = () => document.querySelector('input[type="checkbox"][aria-label="Доступ: мне и моей роли"]');

  async function uncheckAccess() {
    await need(accessBox, 'галочка «Доступ: мне и моей роли»');
    for (const how of ['input', 'label', 'events']) {
      const cb = accessBox();
      if (!cb || !cb.checked) return;
      if (how === 'input') cb.click();
      else if (how === 'label') cb.closest('label')?.click();
      else ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'].forEach((type) =>
        cb.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, view: window })));
      await sleep(250);
    }
  }

  function keepAccessUnchecked(ms = 8000) {
    let stop = false;
    const onClick = (e) => {
      const lab = accessBox()?.closest('label');
      if (e.isTrusted && lab && lab.contains(e.target)) stop = true;
    };
    document.addEventListener('click', onClick, true);
    const t0 = Date.now();
    const iv = setInterval(() => {
      if (stop || Date.now() - t0 > ms) {
        clearInterval(iv);
        document.removeEventListener('click', onClick, true);
        return;
      }
      const cb = accessBox();
      if (cb && cb.checked) cb.click();
    }, 400);
  }

  async function fillForm(t, val) {
    await uncheckAccess();
    const topicBtn = await need(() => selectButton('Тема'), 'список «Тема»');
    if (topicBtn.textContent.trim() !== TOPICS[t.topic].text) await pick('Тема', TOPICS[t.topic]);
    await pick('Подтема', SUB[t.sub]);
    if (val) {
      const field = await need(() => document.querySelector('input[type="text"][aria-required="true"]'), 'поле ВУ');
      setValue(field, val);
    }
    const ta = await need(() => document.querySelector('textarea[aria-required="true"]'), 'поле текста обращения');
    setValue(ta, t.text);
    await uncheckAccess();
    keepAccessUnchecked();
  }

async function fillBonusDatePart(label, part, value) {
  const el = await need(
    () => [...document.querySelectorAll('[role="spinbutton"]')]
      .find((x) => (x.getAttribute('aria-label') || '').startsWith(`${part}, ${label},`)),
    `${part} — ${label}`
  );

  el.click();
  el.focus();
  await sleep(80);

  for (const digit of String(value)) {
    el.dispatchEvent(new InputEvent('beforeinput', {
      inputType: 'insertText',
      data: digit,
      bubbles: true,
      cancelable: true
    }));
    await sleep(80);
  }
}

async function fillBonusDate(label, iso) {
  const [year, month, day] = iso.split('-');

  await fillBonusDatePart(label, 'день', Number(day));
  await fillBonusDatePart(label, 'месяц', Number(month));
  await fillBonusDatePart(label, 'год', year);
}

async function fillBonusForm(data) {
  await uncheckAccess();

  const topicBtn = await need(() => selectButton('Тема'), 'список «Тема»');
  if (topicBtn.textContent.trim() !== TOPICS.orders.text) {
    await pick('Тема', TOPICS.orders);
  }

  // Первый уровень — «Вопрос про бонус»
  await pick('Подтема', SUB.bonus);

  // Второй уровень — «Бонус водителю за период»
   await pick('Подтема', {
    key: '_topics.nested.orders_and_bonuses.nested.about_bonus.simple.driver_bonus',
    text: 'Бонус водителю за период'
  }, 1);

  const vu = await need(
    () => document.querySelector('input[type="text"][aria-required="true"]'),
    'поле ВУ'
  );
  setValue(vu, data.val);

  await fillBonusDate('Дата начала', data.from);
  await fillBonusDate('Дата окончания', data.to);

  const ta = await need(
    () => document.querySelector('textarea[aria-required="true"]'),
    'поле текста обращения'
  );
  setValue(ta, data.text);

  await uncheckAccess();
  keepAccessUnchecked();
}

async function runBonusSupport(data) {
  const create = await need(() => {
    const b = document.querySelector('button[aria-label="Создать запрос в поддержку"]');
    return b && !b.disabled ? b : null;
  }, 'кнопка «Создать запрос в поддержку»', 30000);

  create.click();
  await sleep(500);

  await fillBonusForm(data);
}


const BONUS_MONTHS = {
  'января': 1, 'февраля': 2, 'марта': 3, 'апреля': 4,
  'мая': 5, 'июня': 6, 'июля': 7, 'августа': 8,
  'сентября': 9, 'октября': 10, 'ноября': 11, 'декабря': 12
};

function readBonusCard(a) {
  const href = new URL(a.href);
  const parkId = href.searchParams.get('park_id');

  const token = href.pathname.split('/subvention/')[1]?.split('/')[0];
  if (!token || !parkId) throw new Error('Не удалось определить карточку бонуса');

  let payload;
  try {
    payload = JSON.parse(atob(token.replace(/-/g, '+').replace(/_/g, '/')));
  } catch (e) {
    throw new Error('Не удалось прочитать данные карточки бонуса');
  }

  const M = 'января|февраля|марта|апреля|мая|июня|июля|августа|сентября|октября|ноября|декабря';
  const reRange  = new RegExp(`^(\\d{1,2})\\s*(${M})?\\s*[–—-]\\s*(\\d{1,2})\\s+(${M})$`, 'i'); // «4 – 8 декабря»
  const reSingle = new RegExp(`^(\\d{1,2})\\s+(${M})$`, 'i');                                  // «5 декабря»
  const clean = (s) => s.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();

  const periodEl = [...a.querySelectorAll('span')]
    .find(x => { const t = clean(x.textContent); return reRange.test(t) || reSingle.test(t); });
  if (!periodEl) throw new Error('Не найден период бонуса');
  const period = clean(periodEl.textContent);

  let startDay, startMonthName, endDay, endMonthName;
  let m = period.match(reRange);
  if (m) {
    startDay = Number(m[1]); endDay = Number(m[3]);
    endMonthName = m[4]; startMonthName = m[2] || m[4];
  } else {
    m = period.match(reSingle);
    startDay = endDay = Number(m[1]);
    startMonthName = endMonthName = m[2];
  }

  const startMonth = BONUS_MONTHS[startMonthName.toLowerCase()];
  const endMonth = BONUS_MONTHS[endMonthName.toLowerCase()];
  if (!startMonth || !endMonth || !payload.start_date) {
    throw new Error('Не удалось определить даты бонуса');
  }

  // start_date в UTC (19:00Z = полночь в Алматы), год берём по местному времени
  const year = new Date(Date.parse(payload.start_date) + 5 * 3600e3).getUTCFullYear();
  const endYear = endMonth < startMonth ? year + 1 : year;

  const iso = (y, mo, d) =>
    `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

  const progress = a.textContent.match(/(\d+)\s+из\s+(\d+)\s+заказов/i);
  if (!progress) throw new Error('Не найдено количество заказов');

  const amountEl = [...a.querySelectorAll('div')]
    .find(x => x.children.length === 0 && x.textContent.includes('₸'));

  const amount = amountEl?.textContent
    .replace(/\u00a0/g, ' ')
    .replace(/\s*₸/g, '')
    .trim();

  if (!amount) throw new Error('Не найдена сумма бонуса');

  return {
    parkId,
    val: '',
    period,
    from: iso(year, startMonth, startDay),
    to: iso(endYear, endMonth, endDay),
    done: progress[1],
    target: progress[2],
    amount
  };
}

function openBonusSupport(data, mode) {
  const period = data.period.replace(/\s*[–—-]\s*/, ' по ');   // «5–11 декабря» → «5 по 11 декабря»
  const facts =
    `Водитель выполнял заказы с ${period}. ` +
    `За указанный период он выполнил ${data.done} заказов ` +
    `на сумму ${data.amount} тенге.`;

  const text = mode === 'missing'
    ? `Здравствуйте! ${facts} Водитель выполнил условия бонусной программы и не нарушал правила сервиса, однако бонус до сих пор не поступил. Просим проверить начисление, произвести выплату бонуса и сообщить причину его непоступления. Спасибо!`
    : `Здравствуйте! ${facts}\nПричина обращения:.`;

  go(supportUrl(data.parkId, {
    fleetBonus: '1',
    mode,
    text,
    val: data.val,
    from: data.from,
    to: data.to,
    period: data.period,
    done: data.done,
    target: data.target,
    amount: data.amount
  }));
}

function openBonusMenu(anchor, data) {
  document.getElementById('tpl-bonus-menu')?.remove();

  const r = anchor.getBoundingClientRect();
  const panel = document.createElement('div');

  panel.id = 'tpl-bonus-menu';
  panel.style.cssText = `
    position:fixed;
    z-index:100001;
    top:${Math.min(r.bottom + 6, innerHeight - 130)}px;
    left:${Math.max(8, Math.min(r.left, innerWidth - 210))}px;
    width:190px;
    padding:10px;
    box-sizing:border-box;
    background:${C.panel};
    color:${C.text};
    border:1px solid ${C.line};
    border-radius:12px;
    box-shadow:0 8px 24px rgba(0,0,0,.3);
  `;

  const add = (label, callback) => {
    const b = makeButton(label, () => {
      panel.remove();
      callback();
    });
    b.style.cssText += 'display:block;width:100%;margin:4px 0;text-align:left;';
    panel.appendChild(b);
  };

  const choose = (mode) => async () => {
    try {
      data.val = await getVU();      // после выбора причины берём ВУ и сразу открываем обращение
      openBonusSupport(data, mode);
    } catch (err) {
      alert('Бонус: ' + err.message);
    }
  };

  add('Не поступил', choose('missing'));
  add('Другая', choose('other'));

  document.body.appendChild(panel);
}

const vuCache = {};
const vuNow = () => document.querySelector('input[name="driver_profile.driver_license.number"]')?.value?.trim() || '';
const vuKey = () => location.pathname.match(/^\/contractors\/([^/]+)/)?.[1] || '';

// запоминаем ВУ, пока открыта вкладка «Детали»
setInterval(() => {
  const v = vuNow(), k = vuKey();
  if (v && k) vuCache[k] = v;
}, 700);

async function getVU() {
  const k = vuKey();
  const v = vuNow();
  if (v) { vuCache[k] = v; return v; }
  if (vuCache[k]) return vuCache[k];

  // ВУ нет на вкладке бонусов: на секунду открываем «Детали», читаем и возвращаемся
  const tabs = [...document.querySelectorAll('nav[aria-label="Вкладки профиля"] [role="tab"]')];
  const cur = tabs.find((t) => t.getAttribute('aria-selected') === 'true');
  const det = tabs.find((t) => t.textContent.trim() === 'Детали');
  if (!det) throw new Error('Не найдено ВУ водителя (вкладка «Детали» не найдена)');
  det.click();
  const found = await need(vuNow, 'ВУ на вкладке «Детали»', 8000);
  vuCache[k] = found;
  cur?.click();
  return found;
}

function placeBonusButtons() {
  if (!/^\/contractors\/[^/]+/.test(location.pathname)) {
    document.querySelectorAll('.tpl-bonus-btn').forEach((x) => x.remove());
    return;
  }

   const cards = [...document.querySelectorAll('a[href*="/subvention/"]')]
    .filter((a) => /\d+\s+из\s+\d+\s+заказов/.test(a.textContent));

  cards.forEach((a) => {
    if (a.querySelector(':scope > .tpl-bonus-btn')) return;
    if (getComputedStyle(a).position === 'static') a.style.position = 'relative';

    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'tpl-bonus-btn';
    b.title = 'Создать обращение по бонусу';
    b.innerHTML =
      `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="${C.text}" stroke-width="2" ` +
      `stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>` +
      `<path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"></path></svg>`;

    // иконка поверх карточки, в потоке не участвует, размер карточки не меняется
    b.style.cssText = `
      position:absolute;
      right:14px;
      top:50%;
      transform:translateY(-50%);
      z-index:3;
      width:30px;
      height:30px;
      padding:0;
      display:flex;
      align-items:center;
      justify-content:center;
      border:1px solid ${C.line};
      border-radius:8px;
      background:${C.sec};
      cursor:pointer;
    `;
    b.addEventListener('mouseenter', () => { b.style.background = C.secHover; });
    b.addEventListener('mouseleave', () => { b.style.background = C.sec; });

    // чтобы клик по иконке не открывал саму карточку бонуса
    ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend']
      .forEach((t) => b.addEventListener(t, (e) => e.stopPropagation()));

    b.addEventListener('click', async (e) => {
      e.preventDefault();
      e.stopPropagation();
            try {
        const data = readBonusCard(a);            // читаем карточку, пока мы на «Бонусах»
        const r = b.getBoundingClientRect();      // запоминаем место для меню
        openBonusMenu({ getBoundingClientRect: () => r }, data);   // ВУ берём уже после выбора причины
      } catch (err) {
        alert('Бонус: ' + err.message);
      }
    });

    a.appendChild(b);
  });
}

  function supportUrl(parkId, hashObj) {
    const pad = (n) => String(n).padStart(2, '0');
    const fmt = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const to = new Date(), from = new Date(Date.now() - DAYS * 864e5);
    return `${location.origin}/support?status=all&from=${fmt(from)}&to=${fmt(to)}&page=1&park_id=${encodeURIComponent(parkId)}#${new URLSearchParams(hashObj)}`;
  }
  const go = (url) => (NEW_TAB ? window.open(url, '_blank') : (location.href = url));

  function findSupportButton() {
    const found = [...document.querySelectorAll('span')]
      .filter((s) => s.children.length === 0 && s.textContent.trim() === 'Поддержка')
      .map((s) => s.closest('button,[role="button"]') || s.closest('a'))
      .filter((el) => el && !el.closest('nav,aside'));
    return found.find((el) => el.closest('main')) || found[0] || null;
  }

  async function runOrder(t) {
    try {
      const sup = findSupportButton();
      if (!sup) return alert('Кнопка «Поддержка» на странице не найдена');
      sup.click();
      await fillForm(t, '');
    } catch (e) {
      alert('Шаблон: ' + e.message);
    }
  }

  function openSearch(kind) {
    const parkId = new URLSearchParams(location.search).get('park_id');
    const val = kind === 'order'
      ? decodeURIComponent(location.pathname.split('/')[2] || '')
      : document.querySelector('input[name="driver_profile.driver_license.number"]')?.value?.trim();
    if (!val) return alert(kind === 'order' ? 'ID заказа не найден в адресе' : 'ВУ не найдено, дождитесь загрузки карточки');
    if (!parkId) return alert('park_id не найден в адресе');
    go(supportUrl(parkId, { fleetFind: kind, val }));
  }

  async function runFind(kind, val) {
    const key = kind === 'order' ? 'order_id' : 'driver_license';
    const filt = await need(
      () => [...document.querySelectorAll('button,[role="button"]')].find((b) => b.textContent.trim() === 'Фильтры'),
      'кнопка «Фильтры»', 30000);
    filt.click();
    const item = await need(
      () => [...document.querySelectorAll('[role="menuitem"]')].find((m) => m.textContent.trim() === 'Поиск по'),
      'пункт «Поиск по»');
    item.click();
    const opt = await need(() => document.querySelector(`li[role="option"][data-key="${key}"]`),
      kind === 'order' ? 'вариант «ID заказа»' : 'вариант «Водительскому удостоверению»');
    opt.click();
    await sleep(400);
    const inp = await need(() => document.querySelector('input[role="searchbox"]'), 'поле поиска');
    setValue(inp, val);
    await sleep(200);
    ['keydown', 'keypress', 'keyup'].forEach((type) =>
      inp.dispatchEvent(new KeyboardEvent(type, { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true })));
  }

  function readField(label) {
    const lab = [...document.querySelectorAll('label')].find((l) => l.textContent.trim() === label);
    for (let el = lab?.parentElement; el && el !== document.body; el = el.parentElement) {
      const v = el.querySelector('.Select__single-value');
      if (v) return v.textContent.trim();
    }
    return '';
  }

  const tabLink = (name) =>
    [...document.querySelectorAll('nav[aria-label="Вкладки профиля"] [role="tab"]')].find((a) => a.textContent.trim() === name);

  async function readCar() {
    const carTab = tabLink('Автомобиль');
    if (!carTab) throw new Error('вкладка «Автомобиль» не найдена');
    carTab.click();
    const car = await need(() => {
      const a = [readField('Марка'), readField('Модель'), readField('Год')];
      return a.every(Boolean) ? a.join(' ') : null;
    }, 'марка, модель и год на вкладке «Автомобиль»', 8000);
    tabLink('Детали')?.click();
    return car;
  }

  async function openSupport(t) {
    const val = document.querySelector('input[name="driver_profile.driver_license.number"]')?.value?.trim();
    if (!val) return alert('ВУ не найдено, дождитесь загрузки карточки');
    const parkId = new URLSearchParams(location.search).get('park_id');
    if (!parkId) return alert('park_id не найден в адресе');
    const w = t.needCar && NEW_TAB ? window.open('', '_blank') : null;
    let car = '';
    if (t.needCar) {
      try { car = await readCar(); }
      catch (e) { w?.close(); return alert('Шаблон: ' + e.message); }
    }
    const url = supportUrl(parkId, car ? { fleetTpl: t.id, val, car } : { fleetTpl: t.id, val });
    w ? (w.location.href = url) : go(url);
  }

  const inputVal = (n) => document.querySelector(`input[name="${n}"]`)?.value?.trim() || '';

  function getName() {
    const parts = ['last_name', 'first_name', 'middle_name'].map((k) => inputVal('driver_profile.' + k)).filter(Boolean);
    if (parts.length >= 2) return parts.join(' ');
    const li = [...document.querySelectorAll('li')].find((l) => {
      const p = l.parentElement;
      if (!p || l !== p.lastElementChild || l.querySelector('a')) return false;
      const t = l.textContent.trim(), w = t.split(/\s+/).length;
      return [...p.children].some((x) => x !== l && x.querySelector('a')) && w >= 2 && w <= 4 && !/\d/.test(t);
    });
    return li ? li.textContent.trim() : '';
  }

  const getPhone = () => inputVal('driver_profile.phones[0]');

  function getCabinet() {
    for (const sp of document.querySelectorAll('span')) {
      const d = sp.querySelector(':scope > div');
      if (!d || sp.children.length !== 1) continue;
      const own = [...sp.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim();
      const av = sp.previousElementSibling?.textContent.trim();
      if (own && av && av.length <= 3) return own + ' ' + d.textContent.trim();
    }
    return '';
  }

  async function copyText(s) {
    try { await navigator.clipboard.writeText(s); return true; } catch (e) {}
    const a = document.createElement('textarea');
    a.value = s; document.body.appendChild(a); a.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) {}
    a.remove();
    return ok;
  }

  function toast(text) {
    const t = document.createElement('div');
    t.textContent = text;
    t.style.cssText = `position:fixed;z-index:100001;bottom:24px;left:50%;transform:translateX(-50%);background:${C.text};color:${C.panel};padding:10px 18px;border-radius:12px;font-size:14px;font-family:inherit;`;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 1800);
  }

  function openCopyPanel(anchor) {
    const old = document.getElementById('tpl-copy');
    if (old) return old.remove();
    const data = [['ФИО', getName()], ['Номер', getPhone()], ['Кабинет', getCabinet()]];
    const r = anchor.getBoundingClientRect();
    const p = document.createElement('div');
    p.id = 'tpl-copy';
    p.style.cssText = `position:fixed;z-index:100000;top:${r.bottom + 6}px;left:${Math.max(8, Math.min(r.left, innerWidth - 348))}px;width:330px;background:${C.panel};color:${C.text};border:1px solid ${C.line};border-radius:16px;box-shadow:0 8px 24px rgba(0,0,0,.3);padding:16px;font-size:14px;font-family:inherit;`;

    const info = document.createElement('div');
    info.style.cssText = 'margin-bottom:12px;line-height:1.5;word-break:break-word;';
    data.forEach(([k, v]) => {
      const row = document.createElement('div');
      row.textContent = `${k}: ${v || 'не найдено'}`;
      if (!v) row.style.color = C.red;
      info.appendChild(row);
    });

    const cap = document.createElement('div');
    cap.textContent = 'Причина';
    cap.style.cssText = `color:${C.muted};margin-bottom:6px;`;

    let chosen = null;
    const chipCss = (on) => `padding:6px 12px;border:none;border-radius:16px;cursor:pointer;font-size:14px;font-family:inherit;color:${on ? C.onYellow : C.text};background:${on ? C.yellow : C.sec};`;
    const chips = document.createElement('div');
    chips.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;';

    const ta = document.createElement('textarea');
    ta.rows = 3;
    ta.placeholder = 'Введите причину';
    ta.style.cssText = `display:none;width:100%;box-sizing:border-box;margin-top:10px;padding:8px 10px;border:1px solid ${C.line};border-radius:12px;font-size:14px;font-family:inherit;resize:vertical;color:${C.text};background:${C.field};outline:none;`;

    REASONS.forEach((rs) => {
      const c = document.createElement('button');
      c.type = 'button';
      c.textContent = rs.label;
      c.style.cssText = chipCss(false);
      c.addEventListener('click', (e) => {
        e.preventDefault(); e.stopPropagation();
        chosen = rs;
        [...chips.children].forEach((n) => (n.style.cssText = chipCss(n === c)));
        if (rs.custom) {
          ta.style.display = 'block';
          ta.style.borderColor = C.line;
          ta.focus();
        } else {
          ta.style.display = 'none';
        }
      });
      chips.appendChild(c);
    });

    const ok = makeButton('Копировать', async () => {
      const text = ta.value.trim();
      if (chosen && chosen.custom && !text) { ta.style.borderColor = C.red; ta.focus(); return; }
      const reason = !chosen ? '' : chosen.custom ? text : chosen.label;
      const lines = [...data.map((d) => d[1]), reason].filter(Boolean);
      if (await copyText(lines.join('\n'))) { p.remove(); toast('Скопировано'); }
      else alert('Не удалось скопировать в буфер обмена');
    }, true);
    const cancel = makeButton('Отмена', () => p.remove());
    const bar = document.createElement('div');
    bar.style.cssText = 'display:flex;gap:8px;margin-top:12px;';
    bar.append(ok, cancel);

    ta.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') p.remove();
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) ok.click();
    });
    p.append(info, cap, chips, ta, bar);
    document.body.appendChild(p);
  }

  const fmtAddr = (from, to) => `Откуда: ${from}\nКуда: ${to}`;

  function segmentButtons() {
    const h = [...document.querySelectorAll('h3')].find((x) => x.textContent.trim() === 'Сегменты');
    return h ? [...h.parentElement.querySelectorAll(':scope > button')] : [];
  }
  const segAddrs = (btn) => [...btn.querySelectorAll('span[title]')].map((s) => s.getAttribute('title'));


function routeAddrs() {
  const out = {};

  // Сначала ищем адреса внутри карточки с картой заказа
  const mapLink = [...document.querySelectorAll('a[href*="/map"]')]
    .find((a) => a.querySelector('span'));

  const root = mapLink || document;

  [...root.querySelectorAll('span')].forEach((label) => {
    const text = label.textContent
      .replace(/\u00a0/g, ' ')
      .trim();

    const address = label.previousElementSibling;
    if (!address) return;

    const value = address.textContent.trim();
    if (!value) return;

    if (/Откуда$/.test(text) && !out.from) {
      out.from = value;
    }

    if (/Куда$/.test(text) && !out.to) {
      out.to = value;
    }
  });

  return out;
}


  async function doCopy(text) {
    if (!text) return alert('Адреса не найдены');
    toast((await copyText(text)) ? 'Адреса скопированы' : 'Не удалось скопировать');
  }

  function copyOrderAddresses() {
    const segs = segmentButtons().map(segAddrs).filter((a) => a.length >= 2);
    if (segs.length) return doCopy(segs.map((a) => fmtAddr(a[0], a[a.length - 1])).join('\n\n'));
    const r = routeAddrs();
    doCopy(r.from && r.to ? fmtAddr(r.from, r.to) : '');
  }

  const COPY_ICON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>';

function getOrderDetail(label) {
  const dt = [...document.querySelectorAll('dt')]
    .find(el => el.textContent.trim() === label);

  return dt?.nextElementSibling?.textContent.trim() || '';
}

function getOrderDateTime() {
  const datePattern = /\d{1,2}\s+(января|февраля|марта|апреля|мая|июня|июля|августа|сентября|октября|ноября|декабря)\s+в\s+\d{1,2}:\d{2}/i;

  const elements = [...document.querySelectorAll('span, div, time')];

  const found = elements.find(el => {
    const text = el.textContent.trim();
    return text.length < 60 && datePattern.test(text);
  });

  return found?.textContent.trim().match(datePattern)?.[0] || '';
}

function getOrderCost() {
  const buttons = [...document.querySelectorAll('button')];

  const orderButton = buttons.find(button => {
    const label = [...button.querySelectorAll('span')]
      .some(span => span.textContent.trim() === 'Заказ');

    return label && /\d/.test(button.textContent);
  });

  const price = orderButton?.querySelector('span.VXlAgJfcNc');

  return price?.textContent
    .replace(/\u00a0/g, ' ')
    .trim() || '';
}

function getDoublePaymentData() {
  const addresses = routeAddrs();

  const driverLink = document.querySelector('a[href*="/contractors/"]');

const driverName = driverLink
  ?.querySelector('img[alt]')?.alt.trim() || '';

  const carElement = [...document.querySelectorAll('span, div')]
    .find(el => {
      if (el.children.length > 2) return false;
      return /^[A-ZА-Я0-9]{5,12}\s*·\s*.+$/i.test(el.textContent.trim());
    });

  const carInfo = carElement?.textContent.trim() || '';

  return {
    driverName,
    dateTime: getOrderDateTime(),
    from: addresses.from || '',
    to: addresses.to || '',
    cost: getOrderCost()
  };
}

function buildDoublePaymentText(data, language, payment) {
  const isKz = language === 'kz';
  const method = payment === 'cash'
    ? (isKz ? 'қолма-қол ақшамен' : 'наличными')
    : 'через Kaspi';

  if (isKz) {
    return `Сәлеметсіз бе, ${data.driverName}!

Сізге «Колёса» таксопаркінен жазып отырмыз. ${data.dateTime} болған тапсырыс бойынша:

📍 Қай жерден: ${data.from}
📍 Қай жерге: ${data.to}
💰 Тапсырыс құны: ${data.cost} теңге.

Бізге клиент хабарласты. Ол жол ақысын сізге ${method} төлегенін айтып отыр. Бірақ Яндекс жүйесінде төлем картамен жасалған деп тұр, сонымен қатар клиенттің Яндекс балансынан ақша тағы алынған.

Яғни клиент жол ақысын екі рет төлеп қойған болуы мүмкін.

Осы тапсырыста клиент сізге ${method} төледі ме? Есіңізде бар ма?`;
  }

  return `Здравствуйте, ${data.driverName}!

Вас беспокоит таксопарк «Колёса». По заказу от ${data.dateTime}:

📍 Откуда: ${data.from}
📍 Куда: ${data.to}
💰 Стоимость заказа: ${data.cost} тенге.

С нами связался клиент и сообщил, что оплатил поездку вам ${method}. Однако в системе Яндекс оплата по заказу осталась картой, и с клиента дополнительно списались средства с баланса Яндекса. Получается, клиент мог оплатить поездку дважды.

Подскажите, пожалуйста, действительно ли клиент передавал вам оплату ${method === 'наличными' ? 'наличными' : 'через Kaspi'}? Была ли такая ситуация?`;
}

function openDoublePaymentPanel(anchor) {
  document.getElementById('tpl-double-payment')?.remove();

  const r = anchor.getBoundingClientRect();
  const panel = document.createElement('div');

  panel.id = 'tpl-double-payment';
  panel.style.cssText = `
    position:fixed;
    z-index:100001;
    top:${Math.min(r.bottom + 6, innerHeight - 190)}px;
    left:${Math.max(8, Math.min(r.left, innerWidth - 290))}px;
    width:260px;
    box-sizing:border-box;
    background:${C.panel};
    color:${C.text};
    border:1px solid ${C.line};
    border-radius:16px;
    box-shadow:0 8px 24px rgba(0,0,0,.3);
    padding:12px;
    font-family:inherit;
  `;

  const title = document.createElement('div');
  title.style.cssText = 'font-size:14px;font-weight:600;margin:4px 4px 12px;';
  panel.appendChild(title);

  const addChoice = (label, callback) => {
    const b = makeButton(label, callback);
    b.style.width = '100%';
    b.style.textAlign = 'left';
    b.style.marginBottom = '6px';
    panel.appendChild(b);
  };

  const showPayment = language => {
    panel.replaceChildren();

    title.textContent = 'Клиент каким способом оплатил?';
    panel.appendChild(title);

    addChoice('Наличными', () => finish(language, 'cash'));
    addChoice('Kaspi', () => finish(language, 'kaspi'));

    addChoice('← Назад', showLanguage);
  };

  const showLanguage = () => {
    panel.replaceChildren();

    title.textContent = 'Выберите язык текста для водителя';
    panel.appendChild(title);

    addChoice('Русский', () => showPayment('ru'));
    addChoice('Қазақша', () => showPayment('kz'));
  };

  const finish = async (language, payment) => {
    const data = getDoublePaymentData();

    const missing = [];
    if (!data.driverName) missing.push('ФИО водителя');
    if (!data.dateTime) missing.push('дата и время');
    if (!data.from) missing.push('адрес подачи');
    if (!data.to) missing.push('адрес назначения');
    if (!data.cost) missing.push('стоимость заказа');

    if (missing.length) {
      alert('Не удалось найти данные заказа:\n' + missing.join('\n'));
      return;
    }

    const text = buildDoublePaymentText(data, language, payment);

    if (await copyText(text)) {
      panel.remove();
      toast('Обращение скопировано');
    } else {
      alert('Не удалось скопировать текст');
    }
  };

  showLanguage();
  document.body.appendChild(panel);

  setTimeout(() => {
    const closeOutside = e => {
      if (!panel.contains(e.target) && e.target !== anchor) {
        panel.remove();
        document.removeEventListener('click', closeOutside, true);
      }
    };

    document.addEventListener('click', closeOutside, true);
  }, 0);
}

  function placeSegCopy() {
    const old = [...document.querySelectorAll('.tpl-seg')];
    if (currentPage() !== 'order') { old.forEach((e) => e.remove()); return; }
    const btns = segmentButtons().filter((b) => segAddrs(b).length >= 2);
    old.filter((i) => !btns.includes(i._for)).forEach((i) => i.remove());

    btns.forEach((btn) => {
      const host = btn.parentElement;
      let ic = old.find((i) => i._for === btn);
      if (!ic) {
        ic = document.createElement('button');
        ic.type = 'button';
        ic.className = 'tpl-seg';
        ic._for = btn;
        ic.title = 'Копировать адреса';
        ic.setAttribute('aria-label', 'Копировать адреса');
        ic.innerHTML = COPY_ICON;
        ic.style.cssText = `position:absolute;z-index:5;width:28px;height:28px;padding:0;display:flex;align-items:center;justify-content:center;border:none;border-radius:8px;background:${C.sec};color:${C.text};cursor:pointer;`;
        ic.onmouseenter = () => (ic.style.background = C.secHover);
        ic.onmouseleave = () => (ic.style.background = C.sec);
        ic.addEventListener('click', (e) => {
          e.preventDefault(); e.stopPropagation();
          const a = segAddrs(btn);
          doCopy(a.length >= 2 ? fmtAddr(a[0], a[a.length - 1]) : '');
        });
        host.appendChild(ic);
      }
      if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
      const spans = btn.querySelectorAll('span[title]');
      const rg = document.createRange();
      rg.selectNodeContents(spans[spans.length - 1]);
      const tr = rg.getBoundingClientRect(), hr = host.getBoundingClientRect(), br = btn.getBoundingClientRect();
      const left = tr.width ? tr.right + 8 : br.right - 60;
      const midY = tr.height ? tr.top + tr.height / 2 : br.top + br.height / 2;
      ic.style.left = Math.min(left, br.right - 60) - hr.left + 'px';
      ic.style.top = midY - hr.top - 14 + 'px';
    });
  }

  const LS_KEY = 'tplShown';
  let shown = START_SHOWN;
  try { const s = localStorage.getItem(LS_KEY); if (s !== null) shown = s === '1'; } catch (e) {}
  const hideStyle = document.createElement('style');
  hideStyle.textContent = 'html:not([data-tpl-on]) #tpl-wrap, html:not([data-tpl-on]) #tpl-copybtn, html:not([data-tpl-on]) .tpl-seg { display: none !important; }';

  function applyShown() {
    const de = document.documentElement;
    if (!hideStyle.isConnected) (document.head || de).appendChild(hideStyle);
    if (shown) de.setAttribute('data-tpl-on', '1'); else de.removeAttribute('data-tpl-on');
  }
  applyShown();

  function setShown(v) {
    shown = v;
    try { localStorage.setItem(LS_KEY, v ? '1' : '0'); } catch (e) {}
    applyShown();
    if (!v) document.querySelectorAll('#tpl-menu,#tpl-copy').forEach((e) => e.remove());
    placeButton(); placeCopy(); placeSegCopy();
  }

  const HELP_ICON = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M15.783 7.902a2.724 2.724 0 0 0-.673-1 3.09 3.09 0 0 0-1.17-.66 7.62 7.62 0 0 0-1.95-.24 7.477 7.477 0 0 0-1.951.24 3.091 3.091 0 0 0-1.132.65 2.612 2.612 0 0 0-.673 1c-.151.426-.227 1.219-.224 1.672h2.194c-.004-.183.023-.708.079-.882.05-.176.145-.337.267-.47.411-.324.8-.462 1.453-.462s1.026.137 1.447.472c.122.133.234.294.285.47.051.175.078.357.078.54.014.315-.06.627-.214.9a2.49 2.49 0 0 1-.517.6c-.213.182-.438.35-.673.5-.25.151-.48.336-.683.55-.211.223-.386.48-.517.76a2.763 2.763 0 0 0-.209 1.13v.33h2v-.34a.874.874 0 0 1 .064-.33c.04-.104.1-.2.176-.28.167-.188.316-.353.524-.49l.722-.51c.268-.186.514-.404.732-.65.265-.29.472-.631.607-1.004a3.07 3.07 0 0 0 .183-1.166 3.88 3.88 0 0 0-.225-1.33ZM13.5 16.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z" fill="currentColor"></path><path fill-rule="evenodd" clip-rule="evenodd" d="M4.929 4.929A10 10 0 1 1 19.07 19.07 10 10 0 0 1 4.93 4.93ZM12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16Z" fill="currentColor"></path></svg>';

  function makeToggle() {
    const w = document.createElement('div');
    w.className = 'tpl-tgl';
    w.style.cssText = 'display:flex;align-items:center;flex:none;margin-left:4px;';
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', 'Кнопки скрипта');
    b.innerHTML = HELP_ICON;
    b.style.cssText = 'display:flex;padding:0;border:none;background:none;color:inherit;cursor:pointer;';
    b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); setShown(!shown); });
    w.appendChild(b);
    return w;
  }

  function toggleRows(page) {
    if (page === 'driver') {
      const lab = [...document.querySelectorAll('label')].find((l) => l.textContent.trim() === 'Серия и номер ВУ');
      const row = lab?.closest('span')?.parentElement?.parentElement;
      return row ? [row] : [];
    }
    if (page === 'order') {
      const s = [...document.querySelectorAll('span')].find((x) => x.children.length === 0 && x.textContent.trim() === 'Тип заказа');
      return s ? [s.parentElement] : [];
    }
    return [];
  }

  let toggleMiss = 0;
  function placeToggle() {
    const page = currentPage();
    const all = [...document.querySelectorAll('.tpl-tgl')];
    if (!page) { all.forEach((e) => e.remove()); toggleMiss = 0; return; }
    const rows = toggleRows(page);
    all.filter((e) => !e.dataset.float && !rows.includes(e.parentElement)).forEach((e) => e.remove());
    rows.forEach((row) => {
      let t = row.querySelector(':scope > .tpl-tgl');
      if (!t) { t = makeToggle(); row.appendChild(t); }
      else if (row.lastElementChild !== t) row.appendChild(t);
    });
    let fl = document.querySelector('.tpl-tgl[data-float]');
    if (rows.length) { toggleMiss = 0; fl?.remove(); }
    else if (++toggleMiss > 8 && !fl) {
      fl = makeToggle();
      fl.dataset.float = '1';
      fl.style.cssText += 'position:fixed;left:12px;bottom:12px;z-index:9999;';
      document.body.appendChild(fl);
    }
  }

  const currentPage = () => {
    const path = location.pathname;
    if (/^\/contractors\/[^/]+/.test(path)) {
      const tab = document.querySelector('nav[aria-label="Вкладки профиля"] [role="tab"][aria-selected="true"]');
      const onDetails = /\/details\/?$/.test(path) || tab?.textContent.trim() === 'Детали';
      return onDetails ? 'driver' : null;
    }
        return /^\/orders\/[^/]+\/?$/.test(path) ? 'order' : null;
  };

    const MENU_ICONS = {
    __arrow: '<path d="m9 18 6-6-6-6"/>',
    '← Назад': '<path d="m12 19-7-7 7-7M19 12H5"/>',
    'Нет заказов': '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
    'Отвязка Яндекс ID': '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    'Снижение рейтинга': '<path d="M22 17l-8.5-8.5-5 5L2 7"/><path d="M16 17h6v-6"/>',
    'Снижение приоритета': '<path d="m7 6 5 5 5-5"/><path d="m7 13 5 5 5-5"/>',
    'Исключение Грузовой': '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>',
    'Фотоконтроль': '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3"/>',
    'Фотоконтроль автомобиля': '<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>',
    'Фотоконтроль паспорта': '<path d="M16 10h2M16 14h2M6.17 15a3 3 0 0 1 5.66 0"/><circle cx="9" cy="11" r="2"/><rect x="2" y="5" width="20" height="14" rx="2"/>',
    'Фотоконтроль брендинга': '<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5" fill="currentColor"/>',
    'Дальние заказы': '<circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/>',
    'Завершение заказа': '<path d="M21.801 10A10 10 0 1 1 17 3.335"/><path d="m9 11 3 3L22 4"/>',
    'Клиент вне связи (доставка)': '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/>',
    'Обращение по оплате': '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
    'Не поступила оплата': '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
    'Клиент не оплатил заказ': '<rect width="20" height="14" x="2" y="5" rx="2"/><path d="M2 10h20"/>',
    'Дешёвые заказы': '<path d="M22 17l-8.5-8.5-5 5L2 7"/><path d="M16 17h6v-6"/>',
    'Жалобы на клиентов': '<path d="M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z"/><path d="M12 15h.01M12 7v4"/>',
    'Отмена заказа клиентом': '<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6M9 9l6 6"/>',
    'Клиент не вышел': '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="m17 8 5 5M22 8l-5 5"/>',
    'Конфликтный клиент': '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4M12 17h.01"/>',
  };
  const menuSvg = (path, cls) => path
    ? `<svg class="${cls}" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex:none;color:${C.muted}">${path}</svg>`
    : '';  function toggleMenu(anchor, page) {
  const old = document.getElementById('tpl-menu');
  if (old) return old.remove();

  const r = anchor.getBoundingClientRect();
  const m = document.createElement('div');
  m.id = 'tpl-menu';
  m.style.cssText = `position:fixed;z-index:100000;top:0;left:${Math.max(8, Math.min(r.left, innerWidth - 290))}px;background:${C.panel};border:1px solid ${C.line};border-radius:16px;box-shadow:0 8px 24px rgba(0,0,0,.3);padding:6px;min-width:270px;box-sizing:border-box;overflow-y:auto;`;
  const place = () => {
    if (!m.isConnected) return;
    const gap = 6, pad = 8;
    const below = innerHeight - r.bottom - gap - pad;
    const above = r.top - gap - pad;
    m.style.maxHeight = '';
    const h = m.offsetHeight;
    const down = h <= below || below >= above;
    const mh = Math.min(h, down ? below : above);
    m.style.maxHeight = mh + 'px';
    m.style.top = (down ? r.bottom + gap : r.top - gap - mh) + 'px';
  };
  new MutationObserver(place).observe(m, { childList: true });
  const addItem = (label, onClick, arrow = false) => {
       const item = document.createElement('div');
    item.style.cssText = `display:flex;align-items:center;gap:10px;padding:9px 12px;cursor:pointer;border-radius:10px;color:${C.text};font-size:14px;font-family:inherit;transition:background .12s,box-shadow .12s;`;
    item.innerHTML = menuSvg(MENU_ICONS[label], 'ic') + '<span style="flex:1;min-width:0"></span>' + (arrow ? menuSvg(MENU_ICONS.__arrow, 'ar') : '');
    item.querySelector('span').textContent = label;
    const ic = item.querySelector('.ic');
    item.onmouseenter = () => {
      item.style.background = C.sec;
      item.style.boxShadow = `inset 3px 0 0 ${C.yellow}`;
      if (ic) ic.style.color = C.yellow;
    };
    item.onmouseleave = () => {
      item.style.background = '';
      item.style.boxShadow = '';
      if (ic) ic.style.color = C.muted;
    };
    item.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      onClick();
    });
    m.appendChild(item);
  };

  const chooseTemplate = (t) => {
    m.remove();
    page === 'order' ? runOrder(t) : openSupport(t);
  };

  const renderPaymentMenu = () => {
    m.replaceChildren();
    addItem('← Назад', renderMainMenu);

    const paymentTemplates = ['no_payment', 'client_unpaid', 'cheap_orders']
      .map((id) => TEMPLATES.find((t) => t.id === id))
      .filter(Boolean);

    paymentTemplates.forEach((t) => addItem(t.title, () => chooseTemplate(t)));
  };
  const renderComplaintMenu = () => {
    m.replaceChildren();
    addItem('← Назад', renderMainMenu);

    const complaintTemplates = ['client_cancel', 'client_no_show', 'client_conflict']
      .map((id) => TEMPLATES.find((t) => t.id === id))
      .filter(Boolean);

    complaintTemplates.forEach((t) => addItem(t.title, () => chooseTemplate(t)));
  };

  const renderPhotoMenu = () => {
    m.replaceChildren();
    addItem('← Назад', renderMainMenu);

    const photoTemplates = ['photo_car', 'photo_passport', 'photo_branding']
      .map((id) => TEMPLATES.find((t) => t.id === id))
      .filter(Boolean);

    photoTemplates.forEach((t) => addItem(t.title, () => chooseTemplate(t)));
  };

  const renderMainMenu = () => {
    m.replaceChildren();

    const templates = TEMPLATES.filter((t) => t.page === page);

    if (page === 'order') {
      templates
                .filter((t) => !['no_payment', 'client_unpaid', 'cheap_orders', 'client_cancel', 'client_no_show', 'client_conflict'].includes(t.id))
        .forEach((t) => addItem(t.title, () => chooseTemplate(t)));

      addItem('Обращение по оплате', renderPaymentMenu, true);
      addItem('Жалобы на клиентов', renderComplaintMenu, true);
        } else {
      templates
        .filter((t) => !['photo_car', 'photo_passport', 'photo_branding'].includes(t.id))
        .forEach((t) => addItem(t.title, () => chooseTemplate(t)));

      addItem('Ускорение фотоконтроль', renderPhotoMenu, true);
    }
  };

  renderMainMenu();
  document.body.appendChild(m);
  place();
  setTimeout(() => {
    const closeOutside = (e) => {
      if (!m.contains(e.target)) {
        m.remove();
        document.removeEventListener('click', closeOutside, true);
      }
    };
    document.addEventListener('click', closeOutside, true);
  }, 0);
}

  function makeButton(text, onClick, primary = false) {
    const bg = primary ? C.yellow : C.sec, hv = primary ? C.yellowHover : C.secHover;
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    b.style.cssText = `padding:8px 14px;border:none;border-radius:12px;background:${bg};color:${primary ? C.onYellow : C.text};font-size:14px;font-family:inherit;font-weight:500;cursor:pointer;white-space:nowrap;`;
    b.onmouseenter = () => (b.style.background = hv);
    b.onmouseleave = () => (b.style.background = bg);
    b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); onClick(b); });
    return b;
  }

  const IC = {
    tpl: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/>',
    order: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2M12 11h4M12 16h4M8 11h.01M8 16h.01"/>',
    pin: '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>',
    wallet: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
        user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  };
  const ICON_ACC = THEME === 'dark' ? C.yellow : '#9A7B00';
  const svgIcon = (k, size, color) =>
    `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex:none">${IC[k]}</svg>`;

  function makeWide(text, icon, onClick) {
    const b = document.createElement('button');
    b.type = 'button';
    b.style.cssText = `display:flex;align-items:center;gap:10px;width:100%;box-sizing:border-box;height:48px;padding:0 16px;border:none;border-radius:14px;background:${C.sec};color:${C.text};font-size:15px;font-family:inherit;font-weight:600;cursor:pointer;text-align:left;transition:background .15s;`;
    b.innerHTML = svgIcon(icon, 18, ICON_ACC) +
      `<span style="flex:1">${text}</span>` + svgIcon('down', 18, C.muted);
    b.onmouseenter = () => (b.style.background = C.secHover);
    b.onmouseleave = () => (b.style.background = C.sec);
    b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); onClick(b); });
    return b;
  }

  function makeTile(text, icon, onClick, accent = false) {
    const bg = accent ? 'rgba(252,224,0,.16)' : C.sec;
    const hv = accent ? 'rgba(252,224,0,.26)' : C.secHover;
    const b = document.createElement('button');
    b.type = 'button';
    b.style.cssText = `display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;min-width:0;min-height:68px;padding:10px 6px;border:none;border-radius:14px;background:${bg};color:${C.text};font-size:12px;line-height:1.2;font-family:inherit;font-weight:600;cursor:pointer;text-align:center;transition:background .15s;`;
    b.innerHTML = svgIcon(icon, 18, accent ? ICON_ACC : C.text) + `<span>${text}</span>`;
    b.onmouseenter = () => (b.style.background = hv);
    b.onmouseleave = () => (b.style.background = bg);
    b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); onClick(b); });
    return b;
  }
  function makeCompact(text, icon, onClick, chevron = false) {
    const b = document.createElement('button');
    b.type = 'button';
    b.style.cssText = `display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 12px;border:1px solid ${C.line};border-radius:10px;background:${C.sec};color:${C.text};font-size:13px;font-family:inherit;font-weight:500;cursor:pointer;white-space:nowrap;transition:background .15s,border-color .15s;`;
    b.innerHTML = svgIcon(icon, 15, C.text) + `<span>${text}</span>` + (chevron ? svgIcon('down', 15, C.text) : '');
    b.querySelectorAll('svg').forEach((v) => (v.style.opacity = '.8'));
    b.onmouseenter = () => { b.style.background = C.secHover; b.style.borderColor = C.muted; };
    b.onmouseleave = () => { b.style.background = C.sec; b.style.borderColor = C.line; };
    b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); onClick(b); });
    return b;
  }
  function makeWrap(page) {
    const wrap = document.createElement('div');
    wrap.id = 'tpl-wrap';
    wrap.dataset.page = page;
    if (page === 'order') {
      wrap.style.cssText = 'display:flex;flex-direction:column;gap:8px;width:100%;box-sizing:border-box;';
      wrap.appendChild(makeWide('Обращение по шаблону', 'tpl', (b) => toggleMenu(b, page)));
      const row = document.createElement('div');
      row.style.cssText = 'display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;';
      row.appendChild(makeTile('Обращение по заказу', 'order', () => openSearch('order')));
      row.appendChild(makeTile('Копировать адреса', 'pin', copyOrderAddresses));
      row.appendChild(makeTile('Двойная оплата', 'wallet', openDoublePaymentPanel, true));
      wrap.appendChild(row);
      return wrap;
    }
    wrap.style.cssText = 'display:flex;gap:8px;align-items:center;flex-wrap:wrap;';
       wrap.appendChild(makeCompact('Обращение по шаблону', 'tpl', (b) => toggleMenu(b, page), true));
    wrap.appendChild(makeCompact('Обращение по водителю', 'user', () => openSearch('driver')));
    return wrap;
  }

  function findRouteAnchor() {
    const a = [...document.querySelectorAll('a[href*="/map"]')]
      .find((x) => /^\/orders\//.test(x.getAttribute('href') || ''));
    const link = a || (document.querySelector('[class*="MapPreview_info"]')?.closest('a') ?? null);
    if (!link) return null;
    const p = link.parentElement;
    const cs = p && getComputedStyle(p);
    return cs && /flex/.test(cs.display) && cs.flexDirection.startsWith('row') ? p : link;
  }

  let missing = 0;
  function placeButton() {
    const page = currentPage();
    if (!page) {
      document.getElementById('tpl-wrap')?.remove();
      missing = 0;
      return;
    }
    const head = page === 'driver'
      ? [...document.querySelectorAll('button[aria-label]')]
          .find((b) => /^(Свернуть|Развернуть) Детали$/.test(b.getAttribute('aria-label')))
      : null;
    const link = page === 'order' ? findRouteAnchor() : null;

    if (!head && !link && ++missing < 8) return;
    if (head || link) missing = 0;

    const host = head ? head.parentElement : link ? link.parentElement : document.body;
    let wrap = document.getElementById('tpl-wrap');
    if (wrap && (wrap.dataset.page !== page || wrap.parentElement !== host)) { wrap.remove(); wrap = null; }
    if (!wrap) {
      wrap = makeWrap(page);
      link ? link.insertAdjacentElement('afterend', wrap) : host.appendChild(wrap);
    }
    if (link && wrap.previousElementSibling !== link) link.insertAdjacentElement('afterend', wrap);

    if (head) {
      if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
      wrap.style.position = 'absolute';
      wrap.style.zIndex = '5';
      wrap.style.top = head.offsetTop + (head.offsetHeight - wrap.offsetHeight) / 2 + 'px';
      wrap.style.left = (FAR_RIGHT ? host.clientWidth - wrap.offsetWidth : head.offsetLeft + head.offsetWidth + 12) + 'px';
    } else if (link) {
      Object.assign(wrap.style, { position: 'static', margin: '12px 0', top: '', left: '', right: '', zIndex: '' });
    } else {
      Object.assign(wrap.style, { position: 'fixed', zIndex: '9999', top: '72px', right: '24px', left: 'auto' });
    }
  }

  function placeCopy() {
    let btn = document.getElementById('tpl-copybtn');
    if (currentPage() !== 'driver') { btn?.remove(); return; }
    const group = document.querySelector('[role="group"][aria-label="Информация об исполнителе"]');
    const host = group || document.getElementById('tpl-wrap');
    if (!host) return;
    if (btn && btn.parentElement !== host) { btn.remove(); btn = null; }
    if (!btn) {
      btn = makeButton('Копировать данные', openCopyPanel);
      btn.id = 'tpl-copybtn';
      if (group) btn.style.cssText += 'margin-left:12px;align-self:center;flex-shrink:0;';
    }
    if (host.lastElementChild !== btn) host.appendChild(btn);
  }

  setInterval(() => {
  applyShown();
  placeToggle();
  placeButton();
  placeCopy();
  placeSegCopy();
  placeBonusButtons();
}, 700);

  async function runSupport({ t, val, car }) {
    const create = await need(() => {
      const b = document.querySelector('button[aria-label="Создать запрос в поддержку"]');
      return b && !b.disabled ? b : null;
    }, 'кнопка «Создать запрос в поддержку»', 30000);
    create.click();
    await fillForm({ ...t, text: t.text.replace('{car}', car || '') }, val);
  }

  const PENDING = (() => {
    if (!location.pathname.startsWith('/support')) return null;
    const p = new URLSearchParams(location.hash.slice(1));
    const kind = p.get('fleetFind');
    if (kind === 'order' || kind === 'driver') {
      history.replaceState(null, '', location.pathname + location.search);
      return { kind, find: p.get('val') || '' };
    }
        if (p.get('fleetBonus') === '1') {
      history.replaceState(null, '', location.pathname + location.search);
      return {
        bonus: {
                    mode: p.get('mode'),
          text: p.get('text') || '',
          val: p.get('val') || '',
          from: p.get('from') || '',
          to: p.get('to') || '',
          period: p.get('period') || '',
          done: p.get('done') || '',
          target: p.get('target') || '',
          amount: p.get('amount') || '',
        }
      };
    }
    const t = TEMPLATES.find((x) => x.id === p.get('fleetTpl'));
    if (!t) return null;
    history.replaceState(null, '', location.pathname + location.search);
    return { t, val: p.get('val') || '', car: p.get('car') || '' };
  })();
   if (PENDING) {
    (
      PENDING.bonus
        ? runBonusSupport(PENDING.bonus)
        : PENDING.kind
          ? runFind(PENDING.kind, PENDING.find)
          : runSupport(PENDING)
    ).catch((e) => alert('Шаблон: ' + e.message));
  }




// ===== Перерегистрация водителя: копирование → вставка =====
const RR_KEY = 'fleetRereg';
const RR_TTL = 30 * 60 * 1000;
const RR_LABELS = {
  'driver_profile.last_name': 'Фамилия',
  'driver_profile.first_name': 'Имя',
  'driver_profile.middle_name': 'Отчество',
  'driver_profile.phones[0]': 'Телефон',
  'driver_profile.tax_identification_number': 'ИИН',
  'driver_profile.driver_license.number': 'Номер ВУ',
  'driver_profile.driver_license.issue_date': 'Дата выдачи ВУ',
  'driver_profile.driver_license.expiration_date': 'Действует до',
  'driver_profile.license_experience.total_since': 'Стаж с',
};

function rrSelectBox(label) {
  const lab = [...document.querySelectorAll('label')].find((l) => l.textContent.trim() === label);
  for (let el = lab?.parentElement; el && el !== document.body; el = el.parentElement) {
    const c = el.querySelector('.Select__control');
    if (c) return c.parentElement;
  }
  return null;
}
async function rrPick(box, value) {
  box.querySelector('.Select__control')
    .dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0 }));
  const inp = box.querySelector('input.Select__input');
  if (inp) { await sleep(100); setValue(inp, value); }
  const opt = await need(
    () => [...document.querySelectorAll('.Select__option')].find((o) => o.textContent.trim() === value),
    `вариант «${value}»`, 5000);
  opt.click();
  await sleep(300);
}

function rrCopy() {
  const d = { t: Date.now(), text: {}, country: '', deaf: false };
  Object.keys(RR_LABELS).forEach((n) => { const v = inputVal(n); if (v) d.text[n] = v; });
  if (!d.text['driver_profile.last_name'] || !d.text['driver_profile.driver_license.number'])
    return alert('Данные водителя не найдены, дождитесь загрузки карточки');
  d.country = rrSelectBox('Страна выдачи ВУ')?.querySelector('.Select__single-value')?.textContent.trim() || '';
  d.deaf = !!document.querySelector('input[type="checkbox"][aria-label="Слабослышащий водитель"]')?.checked;
  try {
    localStorage.setItem(RR_KEY, JSON.stringify(d));
    toast('Скопировано для перереги: ' + Object.keys(d.text).length + ' полей');
  } catch (e) { alert('Не удалось сохранить данные'); }
}

async function rrPaste() {
  let d = null;
  try { d = JSON.parse(localStorage.getItem(RR_KEY) || 'null'); } catch (e) {}
  if (!d || Date.now() - d.t > RR_TTL)
    return alert('Нет скопированных данных. Нажмите «Копировать для перереги» в карточке водителя (данные хранятся 30 минут)');
  const miss = [];
  for (const [n, v] of Object.entries(d.text)) {
    const f = document.querySelector(`input[name="${n}"]`);
    if (f) setValue(f, v); else miss.push(RR_LABELS[n]);
  }
  if (d.country) {
    const box = rrSelectBox('Страна выдачи ВУ');
    if (box && box.querySelector('.Select__single-value')?.textContent.trim() !== d.country) {
      try { await rrPick(box, d.country); } catch (e) { miss.push('Страна выдачи ВУ'); }
    }
  }
  const deaf = document.querySelector('input[type="checkbox"][aria-label="Слабослышащий водитель"]');
  if (deaf && deaf.checked !== d.deaf) deaf.click();
  if (miss.length) {
    alert('Не вставлено: ' + miss.join(', ') +
      (miss.includes('ИИН') ? '\nИИН есть только в форме «Парковый самозанятый», переключите тип и нажмите вставку ещё раз.' : ''));
  } else toast('Данные вставлены, проверьте и сохраните');
}

function rrPlace() {
  const wrap = document.getElementById('tpl-wrap');
  const cb = document.getElementById('tpl-rr-copy');
  if (wrap && wrap.dataset.page === 'driver') {
    if (!cb) {
      const b = makeCompact('Копировать для перереги', 'tpl', rrCopy);
      b.id = 'tpl-rr-copy';
      wrap.appendChild(b);
    }
  } else cb?.remove();

    const pb = document.getElementById('tpl-rr-paste');
  if (/^\/contractors\/create\/(driver|courier)/.test(location.pathname)) {
    const sec = document.querySelector('form button[aria-label$=" Детали"]')?.parentElement;
    if (sec && pb?.parentElement !== sec) {
      pb?.remove();
      if (getComputedStyle(sec).position === 'static') sec.style.position = 'relative';
      const row = document.createElement('div');
      row.id = 'tpl-rr-paste';
      row.style.cssText = 'position:absolute;z-index:5;top:16px;left:113px;';
      row.appendChild(makeCompact('Вставить данные перерегистрации', 'tpl', rrPaste));
      sec.appendChild(row);
    }
  } else pb?.remove();
}

let rrRaf = 0;
new MutationObserver(() => { cancelAnimationFrame(rrRaf); rrRaf = requestAnimationFrame(rrPlace); })
  .observe(document.documentElement, { childList: true, subtree: true });
// ===== Машина: копировать / вставить =====



// ===== Машина: копировать / вставить =====
const CR_KEY = 'fleetReregCar';
const CR_TTL = 30 * 60 * 1000;
const CR_TEXT = {
  number: 'Госномер', vin: 'VIN', body_number: 'Номер кузова', registration_cert: 'СТС', callsign: 'Позывной',
  'cargo_hold_dimensions.length': 'Длина кузова',
  'cargo_hold_dimensions.width': 'Ширина кузова',
  'cargo_hold_dimensions.height': 'Высота кузова',
  carrying_capacity: 'Грузоподъёмность'
};
const CR_SELECTS = ['Статус', 'Марка', 'Модель', 'Цвет', 'Год', 'Владелец автомобиля', 'КПП', 'Вид топлива'];
const CR_CHECKS = ['Оклейка', 'Lightbox'];

const crRoot = () => [...document.querySelectorAll('h4')]
  .find((h) => h.textContent.trim() === 'Выбор автомобиля')?.parentElement || null;
const crRadio = (label) => crRoot()?.querySelector(`input[type="radio"][aria-label="${label}"]`);
const crLabel = (text) => [...(crRoot()?.querySelectorAll('label') || [])].find((l) => l.textContent.trim() === text);

function crSelectBox(label) {
  const root = crRoot();
  for (let el = crLabel(label)?.parentElement; el && el !== root; el = el.parentElement) {
    const c = el.querySelector('.Select__control');
    if (c) return c.parentElement;
  }
  return null;
}
const crMulti = () => crRoot()?.querySelector('.Select__value-container--is-multi')
  ?.closest('.Select__control')?.parentElement || null;
const crVal = (box) => box?.querySelector('.Select__single-value')?.textContent.trim() || '';
const crOpen = (box) => box.querySelector('.Select__control')
  .dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0 }));
const crOption = (value) => [...document.querySelectorAll('.Select__option')]
  .find((o) => o.textContent.trim() === value);

async function crPick(box, value) {
  crOpen(box);
  const inp = box.querySelector('input.Select__input');
  if (inp) { await sleep(100); setValue(inp, value); }
  (await need(() => crOption(value), `«${value}»`, 6000)).click();
  await sleep(350);
}

function crCopy() {
  const root = crRoot();
  const d = { t: Date.now(), text: {}, sel: {}, chk: {}, tariffs: [] };
  Object.keys(CR_TEXT).forEach((n) => {
    const v = root.querySelector(`input[name="${n}"]`)?.value.trim();
    if (v) d.text[n] = v;
  });
  CR_SELECTS.forEach((l) => { const v = crVal(crSelectBox(l)); if (v) d.sel[l] = v; });
  CR_CHECKS.forEach((l) => { d.chk[l] = !!crLabel(l)?.querySelector('input[type="checkbox"]')?.checked; });
  d.tariffs = [...(crMulti()?.querySelectorAll('.Select__multi-value__label') || [])].map((x) => x.textContent.trim());
  if (!d.sel['Марка'] || !d.sel['Модель']) { alert('Данные авто не найдены, дождитесь загрузки формы'); return false; }
  try {
    localStorage.setItem(CR_KEY, JSON.stringify(d));
    toast(`Авто скопировано: ${d.sel['Марка']} ${d.sel['Модель']}`);
    return true;
  } catch (e) { alert('Не удалось сохранить данные'); return false; }
}

async function crPaste() {
  let d = null;
  try { d = JSON.parse(localStorage.getItem(CR_KEY) || 'null'); } catch (e) {}
  if (!d || Date.now() - d.t > CR_TTL)
    return alert('Нет скопированных данных авто. Нажмите «Копировать авто» в режиме «Существующий» (данные хранятся 30 минут)');
  try { await need(() => crRoot()?.querySelector('input[name="number"]'), 'форма нового авто', 8000); }
  catch (e) { return alert('Форма нового авто не найдена'); }

  const miss = [];
  for (const l of CR_SELECTS) {
    const want = d.sel[l];
    if (!want) continue;
    try {
      const box = await need(() => crSelectBox(l), `поле «${l}»`, 5000);
      if (crVal(box) === want) continue;
      if (box.querySelector('.Select__control--is-disabled')) { miss.push(l + ' (заблокировано)'); continue; }
      await crPick(box, want);
    } catch (e) { miss.push(l); }
  }
  for (const [n, v] of Object.entries(d.text)) {
    const f = crRoot()?.querySelector(`input[name="${n}"]`);
    if (f) setValue(f, v); else miss.push(CR_TEXT[n]);
  }
  for (const [l, want] of Object.entries(d.chk)) {
    const cb = crLabel(l)?.querySelector('input[type="checkbox"]');
    if (cb && cb.checked !== want) cb.click();
  }
  for (const t of d.tariffs) {
    const multi = crMulti();
    if (!multi) { miss.push('Тарифы'); break; }
    const have = [...multi.querySelectorAll('.Select__multi-value__label')].map((x) => x.textContent.trim());
    if (have.includes(t)) continue;
    try {
      crOpen(multi);
      (await need(() => crOption(t), `тариф «${t}»`, 5000)).click();
      await sleep(300);
    } catch (e) { miss.push('тариф ' + t); }
  }
  if (miss.length) alert('Не вставлено: ' + miss.join(', '));
  else toast('Авто вставлено, проверьте и сохраните');
}

function crPlace() {
  const root = crRoot();
  const cc = document.getElementById('tpl-car-copy');
  const pp = document.getElementById('tpl-car-paste');
  const tabs = root?.querySelector('[role="radiogroup"]')?.parentElement;
  if (!root || !tabs) { cc?.remove(); pp?.remove(); return; }
  const isNew = !!crRadio('Новый')?.checked;
  if (isNew) {
    cc?.remove();
    if (!pp) {
      const b = makeCompact('Вставить авто', 'tpl', crPaste);
      b.id = 'tpl-car-paste'; b.style.marginLeft = '12px';
      tabs.appendChild(b);
    }
  } else {
    pp?.remove();
    if (!cc) {
      const b = makeCompact('Копировать авто', 'tpl', crCopy);
      b.id = 'tpl-car-copy'; b.style.marginLeft = '12px';
      tabs.appendChild(b);
    }
  }
}

let crRaf = 0;
new MutationObserver(() => { cancelAnimationFrame(crRaf); crRaf = requestAnimationFrame(crPlace); })
  .observe(document.documentElement, { childList: true, subtree: true });

// ===== Перерегистрация авто одной кнопкой (использует блок выше) =====
let vehBusy = false;
async function vehRereg() {
  if (vehBusy) return;
  vehBusy = true;
  try {
    if (!crCopy()) return;
    crRadio('Новый').closest('label').click();
    await need(() => crRadio('Новый')?.checked, 'режим «Новый»', 5000);
    await sleep(800);
    await crPaste();
  } catch (e) {
    alert('Перерегистрация: ' + e.message);
  } finally {
    vehBusy = false;
  }
}

function vehPlaceBtn() {
  const root = crRoot();
  const ex = document.getElementById('tpl-vehbtn');
  if (!root || !crRadio('Существующий')?.checked) { ex?.remove(); return; }
  if (ex) return;
  const link = root.querySelector('a[href^="/vehicles/"]');
  if (!link) return;
  const b = makeButton('Перерегистрация', vehRereg);
  b.id = 'tpl-vehbtn';
  b.style.marginLeft = '12px';
  link.after(b);
}

let vehRaf = 0;
new MutationObserver(() => { cancelAnimationFrame(vehRaf); vehRaf = requestAnimationFrame(vehPlaceBtn); })
  .observe(document.documentElement, { childList: true, subtree: true });


// ===== Не показывать кнопки заказа, пока страница заказа не прогрузилась =====
const orderGateStyle = document.createElement('style');
orderGateStyle.textContent =
  'html:not([data-tpl-order-ready]) #tpl-wrap[data-page="order"] { display: none !important; }';
(document.head || document.documentElement).appendChild(orderGateStyle);

let ogPath = '', ogSince = 0, ogStart = 0;
setInterval(() => {
  const de = document.documentElement;
  if (location.pathname !== ogPath) {            // перешли на другую страницу, начинаем заново
    ogPath = location.pathname;
    ogSince = 0;
    ogStart = Date.now();
    de.removeAttribute('data-tpl-order-ready');
  }
  if (currentPage() !== 'order') return;

  // заказ считается прогруженным, когда есть ссылка на карту и адреса маршрута
  const loaded = !!findRouteAnchor() && (segmentButtons().length > 0 || !!routeAddrs().from);
  if (loaded) { if (!ogSince) ogSince = Date.now(); } else ogSince = 0;

  const stable = ogSince && Date.now() - ogSince >= 400;   // 0,4 с без пропаданий
  const timeout = Date.now() - ogStart > 8000;             // страховка: через 8 с показать в любом случае
  if (stable || timeout) de.setAttribute('data-tpl-order-ready', '1');
}, 200);

})();
// ==UserScript==
// @name         Fleet: обращение в поддержку по шаблону
// @namespace    https://github.com/AkzholKozhatai/fleet-userscript
// @version      1.0.6
// @description  Инструменты и шаблоны обращений для Yandex Fleet
// @match        https://fleet.yandex.kz/*
// @run-at       document-start
// @grant        none
// @updateURL    https://raw.githubusercontent.com/AkzholKozhatai/fleet-userscript/main/fleet.user.js
// @downloadURL  https://raw.githubusercontent.com/AkzholKozhatai/fleet-userscript/main/fleet.user.js
// ==/UserScript==
(function () {
  'use strict';
  const NEW_TAB = true;
  const DAYS = 30;
  const FAR_RIGHT = false;
  const START_SHOWN = false;
  const THEME = 'dark';
  const PALETTES = {
    dark: {
      text: '#F2F1EF', muted: '#9E9B98', line: '#4A4845', red: '#FF6B5A',
      sec: '#3A3937', secHover: '#4A4845', yellow: '#FCE000', yellowHover: '#F2D800',
      panel: '#2B2A28', field: '#21201F', onYellow: '#21201F',
    },
    light: {
      text: '#21201F', muted: '#9E9B98', line: '#E0DEDA', red: '#FA3E2C',
      sec: '#F2F1EF', secHover: '#E8E6E2', yellow: '#FCE000', yellowHover: '#F2D800',
      panel: '#FFFFFF', field: '#FFFFFF', onYellow: '#21201F',
    },
  };
  const C = PALETTES[THEME] || PALETTES.dark;

  const REASONS = [
    { label: 'АФ норм' },
    { label: 'Вывод недоступен' },
    { label: 'Другое', custom: true },
  ];

  const TOPICS = {
    drivers: { key: '_topics.nested.drivers', text: 'Вопросы об исполнителе' },
    orders:  { key: '_topics.nested.orders_and_bonuses', text: 'Вопрос по заказам и бонусам' },
  };
  const SUB = {
    no_orders: { key: '_topics.nested.drivers.simple.no_orders', text: 'Не поступают заказы' },
    yandex_id: { key: '_topics.nested.drivers.simple.yandex_id', text: 'Проблемы с Яндекс ID' },
    rating: { key: '_topics.nested.drivers.simple.rating', text: 'Рейтинг и показатели' },
    restrictions: { key: '_topics.nested.drivers.simple.restrictions', text: 'Ограничение доступа к сервису' },
    payment: { key: '_topics.nested.orders_and_bonuses.simple.about_payment', text: 'Вопрос по оплате заказа' },
    bonus: {
  key: '_topics.nested.orders_and_bonuses.nested.about_bonus',
  text: 'Вопрос про бонус'
},
    complaint: { key: '_topics.nested.orders_and_bonuses.simple.user_complaint', text: 'Жалоба на пользователя' },
    completing: {
      key: '_topics.nested.orders_and_bonuses.simple.help_with_completing_delivery_orders',
      text: 'Помощь с завершением заказа по тарифам Доставка/Курьер/Грузовой'
    },
  };
  const TEMPLATES = [
    { id: 'no_orders', page: 'driver', topic: 'drivers', sub: 'no_orders', title: 'Нет заказов',
      text: 'Здравствуйте! Водителю не поступают заказы. Просим проверить и помочь решить проблему. Спасибо!' },
    { id: 'unbind_id', page: 'driver', topic: 'drivers', sub: 'yandex_id', title: 'Отвязка Яндекс ID',
      text: 'Здравствуйте! Просим отвязать Яндекс ID водителя. Спасибо!' },
    { id: 'rating_drop', page: 'driver', topic: 'drivers', sub: 'rating', title: 'Снижение рейтинга',
      text: 'Здравствуйте! Просим уточнить, по какой причине снизился рейтинг водителя. По словам водителя, он не нарушал правила сервиса и выполнял все требования. Просим проверить ситуацию и предоставить разъяснения. Спасибо!' },
    { id: 'priority_drop', page: 'driver', topic: 'drivers', sub: 'rating', title: 'Снижение приоритета',
      text: 'Здравствуйте! Просим уточнить, по какой причине снизился приоритет водителя. Просим проверить ситуацию и предоставить разъяснения. Спасибо!' },
    { id: 'cargo_exception', page: 'driver', topic: 'drivers', sub: 'restrictions', needCar: true, title: 'Исключение Грузовой',
      text: 'Добрый день! 🖐️\nПросим сделать исключение и открыть доступ на Грузовой тариф с машиной {car} года выпуска.\nФото авто и СТС прилагается\nЗаранее спасибо. 💙' },
    { id: 'no_payment', page: 'order', topic: 'orders', sub: 'payment', title: 'Не поступила оплата',
      text: 'Здравствуйте! Водителю не поступили деньги за заказ, хотя он был успешно выполнен. Просим проверить ситуацию и начислить оплату водителю. Спасибо!' },
    { id: 'client_unpaid', page: 'order', topic: 'orders', sub: 'complaint', title: 'Клиент не оплатил заказ',
      text: 'Здравствуйте! Клиент не оплатил заказ. Просим принять меры и рассмотреть возможность выплаты компенсации водителю. Спасибо!' },
      { id: 'distant_orders', page: 'order', topic: 'orders', sub: 'payment', title: 'Дальние заказы',
  text: 'Здравствуйте! Водитель жалуется на частые заказы с дальней подачей. Просим по возможности предоставлять ему заказы с более близкой подачей, чтобы сократить расстояние до клиента и время ожидания. Спасибо!' },
      { id: 'cheap_orders', page: 'order', topic: 'orders', sub: 'payment', title: 'Дешёвые заказы',
  text: 'Здравствуйте! Водитель недоволен стоимостью заказа. Просим пересчитать стоимость заказа, так как она слишком низкая с учётом пройденного расстояния и времени, затраченного водителем на выполнение заказа. Спасибо!' },
    { id: 'client_cancel', page: 'order', topic: 'orders', sub: 'complaint', title: 'Отмена заказа клиентом',
      text: 'Здравствуйте! Водитель преодолел большое расстояние до места подачи, однако по его прибытии клиент отменил заказ. Просим проверить ситуацию и принять меры в отношении клиента. Спасибо!' },
    { id: 'complete_order', page: 'order', topic: 'orders', sub: 'completing', title: 'Завершение заказа',
      text: 'Здравствуйте! Водитель уже передал заказ клиенту, и клиент получил его. Просим завершить заказ. Спасибо!' },
    { id: 'client_unreachable', page: 'order', topic: 'orders', sub: 'completing', title: 'Клиент вне связи (доставка)',
      text: 'Здравствуйте! Клиент не выходит на связь, водитель уже ожидает на месте. Самостоятельно отменить заказ водитель не может. Просим отменить заказ со стороны сервиса. Спасибо!' },
          { id: 'photo_car', page: 'driver', topic: 'drivers', sub: 'restrictions', title: 'Фотоконтроль автомобиля',
      text: 'Здравствуйте! Водитель прошёл фотоконтроль автомобиля, однако проверка до сих пор не завершена. Просим по возможности ускорить процесс проверки, так как водитель ожидает подтверждения и не может полноценно пользоваться сервисом. Спасибо!' },
    { id: 'photo_passport', page: 'driver', topic: 'drivers', sub: 'restrictions', title: 'Фотоконтроль паспорта',
      text: 'Здравствуйте! Водитель прошёл фотоконтроль паспорта, однако проверка всё ещё находится в обработке. Просим по возможности ускорить проверку документов, чтобы водитель мог продолжить работу без лишнего ожидания. Спасибо!' },
    { id: 'photo_branding', page: 'driver', topic: 'drivers', sub: 'restrictions', title: 'Фотоконтроль брендинга',
      text: 'Здравствуйте! Водитель прошёл фотоконтроль брендинга автомобиля, однако результат проверки до сих пор не поступил. Просим по возможности ускорить процесс рассмотрения, чтобы водитель мог продолжить работу на линии. Спасибо!' },
          { id: 'client_no_show', page: 'order', topic: 'orders', sub: 'complaint', title: 'Клиент не вышел',
      text: 'Здравствуйте! Водитель прибыл на место подачи, однако клиент так и не вышел на связь и не подошёл к автомобилю. В результате водитель потратил своё время и топливо, чтобы добраться до места подачи, но поездка не состоялась. Просим проверить ситуацию и принять соответствующие меры в отношении клиента. Спасибо!' },
    { id: 'client_conflict', page: 'order', topic: 'orders', sub: 'complaint', title: 'Конфликтный клиент',
      text: 'Здравствуйте! Клиент без видимых причин начал конфликтовать с водителем и провоцировать ссору. Просим разобраться в ситуации и учесть поведение клиента. Также просим не принимать его жалобу на водителя без проверки обстоятельств и подтверждения вины водителя. Спасибо!' },
  ];

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  async function need(fn, what, timeout = 15000) {
    const t0 = Date.now();
    while (Date.now() - t0 < timeout) {
      const v = fn();
      if (v) return v;
      await sleep(150);
    }
    throw new Error('не найден элемент: ' + what);
  }

  function setValue(el, value) {
    const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    el.focus();
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }

   function selectButton(labelText, nth = 0) {
    const labs = [...document.querySelectorAll('label')]
      .filter((l) => l.id && l.textContent.trim() === labelText);
    const lab = labs[nth];
    return lab && document.querySelector(`button[aria-labelledby~="${CSS.escape(lab.id)}"]`);
  }

  async function pick(label, o, nth = 0) {
    const btn = await need(() => selectButton(label, nth), `список «${label}»`);
    btn.click();
    const opt = await need(
      () => document.querySelector(`li[role="option"][data-key="${o.key}"]`) ||
            [...document.querySelectorAll('li[role="option"]')].find((li) => li.textContent.trim() === o.text),
      `вариант «${o.text}»`);
    opt.click();
    await sleep(400);
  }

  const accessBox = () => document.querySelector('input[type="checkbox"][aria-label="Доступ: мне и моей роли"]');

  async function uncheckAccess() {
    await need(accessBox, 'галочка «Доступ: мне и моей роли»');
    for (const how of ['input', 'label', 'events']) {
      const cb = accessBox();
      if (!cb || !cb.checked) return;
      if (how === 'input') cb.click();
      else if (how === 'label') cb.closest('label')?.click();
      else ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'].forEach((type) =>
        cb.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, view: window })));
      await sleep(250);
    }
  }

  function keepAccessUnchecked(ms = 8000) {
    let stop = false;
    const onClick = (e) => {
      const lab = accessBox()?.closest('label');
      if (e.isTrusted && lab && lab.contains(e.target)) stop = true;
    };
    document.addEventListener('click', onClick, true);
    const t0 = Date.now();
    const iv = setInterval(() => {
      if (stop || Date.now() - t0 > ms) {
        clearInterval(iv);
        document.removeEventListener('click', onClick, true);
        return;
      }
      const cb = accessBox();
      if (cb && cb.checked) cb.click();
    }, 400);
  }

  async function fillForm(t, val) {
    await uncheckAccess();
    const topicBtn = await need(() => selectButton('Тема'), 'список «Тема»');
    if (topicBtn.textContent.trim() !== TOPICS[t.topic].text) await pick('Тема', TOPICS[t.topic]);
    await pick('Подтема', SUB[t.sub]);
    if (val) {
      const field = await need(() => document.querySelector('input[type="text"][aria-required="true"]'), 'поле ВУ');
      setValue(field, val);
    }
    const ta = await need(() => document.querySelector('textarea[aria-required="true"]'), 'поле текста обращения');
    setValue(ta, t.text);
    await uncheckAccess();
    keepAccessUnchecked();
  }

async function fillBonusDatePart(label, part, value) {
  const el = await need(
    () => [...document.querySelectorAll('[role="spinbutton"]')]
      .find((x) => (x.getAttribute('aria-label') || '').startsWith(`${part}, ${label},`)),
    `${part} — ${label}`
  );

  el.click();
  el.focus();
  await sleep(80);

  for (const digit of String(value)) {
    el.dispatchEvent(new InputEvent('beforeinput', {
      inputType: 'insertText',
      data: digit,
      bubbles: true,
      cancelable: true
    }));
    await sleep(80);
  }
}

async function fillBonusDate(label, iso) {
  const [year, month, day] = iso.split('-');

  await fillBonusDatePart(label, 'день', Number(day));
  await fillBonusDatePart(label, 'месяц', Number(month));
  await fillBonusDatePart(label, 'год', year);
}

async function fillBonusForm(data) {
  await uncheckAccess();

  const topicBtn = await need(() => selectButton('Тема'), 'список «Тема»');
  if (topicBtn.textContent.trim() !== TOPICS.orders.text) {
    await pick('Тема', TOPICS.orders);
  }

  // Первый уровень — «Вопрос про бонус»
  await pick('Подтема', SUB.bonus);

  // Второй уровень — «Бонус водителю за период»
   await pick('Подтема', {
    key: '_topics.nested.orders_and_bonuses.nested.about_bonus.simple.driver_bonus',
    text: 'Бонус водителю за период'
  }, 1);

  const vu = await need(
    () => document.querySelector('input[type="text"][aria-required="true"]'),
    'поле ВУ'
  );
  setValue(vu, data.val);

  await fillBonusDate('Дата начала', data.from);
  await fillBonusDate('Дата окончания', data.to);

  const ta = await need(
    () => document.querySelector('textarea[aria-required="true"]'),
    'поле текста обращения'
  );
  setValue(ta, data.text);

  await uncheckAccess();
  keepAccessUnchecked();
}

async function runBonusSupport(data) {
  const create = await need(() => {
    const b = document.querySelector('button[aria-label="Создать запрос в поддержку"]');
    return b && !b.disabled ? b : null;
  }, 'кнопка «Создать запрос в поддержку»', 30000);

  create.click();
  await sleep(500);

  await fillBonusForm(data);
}


const BONUS_MONTHS = {
  'января': 1, 'февраля': 2, 'марта': 3, 'апреля': 4,
  'мая': 5, 'июня': 6, 'июля': 7, 'августа': 8,
  'сентября': 9, 'октября': 10, 'ноября': 11, 'декабря': 12
};



function readBonusCard(a) {
  const href = new URL(a.href);
  const parkId = href.searchParams.get('park_id');

  const token = href.pathname.split('/subvention/')[1]?.split('/')[0];
  if (!token || !parkId) {
    throw new Error('Не удалось определить карточку бонуса');
  }

  let payload;
  try {
    const base64 = token.replace(/-/g, '+').replace(/_/g, '/');
    payload = JSON.parse(atob(base64));
  } catch (e) {
    throw new Error('Не удалось прочитать данные карточки бонуса');
  }

  // Получаем дату из конкретного элемента карточки
  const dateEl = a.querySelector(
    '.FrjJEqtbsd.GEXgVjzksc.ouVHkNixKe span'
  );

  const period = dateEl?.textContent
    .replace(/\u00a0/g, ' ')
    .trim();

  if (!period) {
    throw new Error('Не удалось найти дату бонуса в карточке');
  }

  const monthPattern =
    'января|февраля|марта|апреля|мая|июня|июля|августа|сентября|октября|ноября|декабря';

  const match = period.match(
    new RegExp(`^(\\d{1,2})\\s*(${monthPattern})$`, 'i')
  );

  if (!match) {
    throw new Error('Не удалось разобрать дату бонуса: ' + period);
  }

  const day = Number(match[1]);
  const monthName = match[2].toLowerCase();
  const month = BONUS_MONTHS[monthName];

  if (!month || !payload.start_date) {
    throw new Error('Не удалось определить даты бонуса');
  }

  const baseDate = new Date(payload.start_date);
  let year = baseDate.getFullYear();

  const iso = (y, m, d) =>
    `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

  const date = iso(year, month, day);

  const progress = a.textContent.match(
    /(\d+)\s+из\s+(\d+)\s+заказов/i
  );

  if (!progress) {
    throw new Error('Не найдено количество заказов');
  }

  const amountEl = [...a.querySelectorAll('div')]
    .find(x => x.children.length === 0 && x.textContent.includes('₸'));

  const amount = amountEl?.textContent
    .replace(/\u00a0/g, ' ')
    .replace(/\s*₸/g, '')
    .trim();

  if (!amount) {
    throw new Error('Не найдена сумма бонуса');
  }

  return {
    parkId,
    val: '',
    period,
    from: date,
    to: date,
    done: progress[1],
    target: progress[2],
    amount
  };
}



function openBonusSupport(data, mode) {
  const period = data.period.replace(/\s*[–—-]\s*/, ' по ');   // «5–11 декабря» → «5 по 11 декабря»
  const facts =
    `Водитель выполнял заказы с ${period}. ` +
    `За указанный период он выполнил ${data.done} заказов ` +
    `на сумму ${data.amount} тенге.`;

  const text = mode === 'missing'
    ? `Здравствуйте! ${facts} Водитель выполнил условия бонусной программы и не нарушал правила сервиса, однако бонус до сих пор не поступил. Просим проверить начисление, произвести выплату бонуса и сообщить причину его непоступления. Спасибо!`
    : `Здравствуйте! ${facts}\nПричина обращения:.`;

  go(supportUrl(data.parkId, {
    fleetBonus: '1',
    mode,
    text,
    val: data.val,
    from: data.from,
    to: data.to,
    period: data.period,
    done: data.done,
    target: data.target,
    amount: data.amount
  }));
}

function openBonusMenu(anchor, data) {
  document.getElementById('tpl-bonus-menu')?.remove();

  const r = anchor.getBoundingClientRect();
  const panel = document.createElement('div');

  panel.id = 'tpl-bonus-menu';
  panel.style.cssText = `
    position:fixed;
    z-index:100001;
    top:${Math.min(r.bottom + 6, innerHeight - 130)}px;
    left:${Math.max(8, Math.min(r.left, innerWidth - 210))}px;
    width:190px;
    padding:10px;
    box-sizing:border-box;
    background:${C.panel};
    color:${C.text};
    border:1px solid ${C.line};
    border-radius:12px;
    box-shadow:0 8px 24px rgba(0,0,0,.3);
  `;

  const add = (label, callback) => {
    const b = makeButton(label, () => {
      panel.remove();
      callback();
    });
    b.style.cssText += 'display:block;width:100%;margin:4px 0;text-align:left;';
    panel.appendChild(b);
  };

  const choose = (mode) => async () => {
    try {
      data.val = await getVU();      // после выбора причины берём ВУ и сразу открываем обращение
      openBonusSupport(data, mode);
    } catch (err) {
      alert('Бонус: ' + err.message);
    }
  };

  add('Не поступил', choose('missing'));
  add('Другая', choose('other'));

  document.body.appendChild(panel);
}

const vuCache = {};
const vuNow = () => document.querySelector('input[name="driver_profile.driver_license.number"]')?.value?.trim() || '';
const vuKey = () => location.pathname.match(/^\/contractors\/([^/]+)/)?.[1] || '';

// запоминаем ВУ, пока открыта вкладка «Детали»
setInterval(() => {
  const v = vuNow(), k = vuKey();
  if (v && k) vuCache[k] = v;
}, 700);

async function getVU() {
  const k = vuKey();
  const v = vuNow();
  if (v) { vuCache[k] = v; return v; }
  if (vuCache[k]) return vuCache[k];

  // ВУ нет на вкладке бонусов: на секунду открываем «Детали», читаем и возвращаемся
  const tabs = [...document.querySelectorAll('nav[aria-label="Вкладки профиля"] [role="tab"]')];
  const cur = tabs.find((t) => t.getAttribute('aria-selected') === 'true');
  const det = tabs.find((t) => t.textContent.trim() === 'Детали');
  if (!det) throw new Error('Не найдено ВУ водителя (вкладка «Детали» не найдена)');
  det.click();
  const found = await need(vuNow, 'ВУ на вкладке «Детали»', 8000);
  vuCache[k] = found;
  cur?.click();
  return found;
}

function placeBonusButtons() {
  if (!/^\/contractors\/[^/]+/.test(location.pathname)) {
    document.querySelectorAll('.tpl-bonus-btn').forEach((x) => x.remove());
    return;
  }

  const cards = [...document.querySelectorAll('a[href*="/subvention/"]')]
    .filter((a) => a.textContent.includes('Бонус за заказы'));

  cards.forEach((a) => {
    if (a.querySelector(':scope > .tpl-bonus-btn')) return;
    if (getComputedStyle(a).position === 'static') a.style.position = 'relative';

    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'tpl-bonus-btn';
    b.title = 'Создать обращение по бонусу';
    b.innerHTML =
      `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="${C.text}" stroke-width="2" ` +
      `stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>` +
      `<path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"></path></svg>`;

    // иконка поверх карточки, в потоке не участвует, размер карточки не меняется
    b.style.cssText = `
      position:absolute;
      right:14px;
      top:50%;
      transform:translateY(-50%);
      z-index:3;
      width:30px;
      height:30px;
      padding:0;
      display:flex;
      align-items:center;
      justify-content:center;
      border:1px solid ${C.line};
      border-radius:8px;
      background:${C.sec};
      cursor:pointer;
    `;
    b.addEventListener('mouseenter', () => { b.style.background = C.secHover; });
    b.addEventListener('mouseleave', () => { b.style.background = C.sec; });

    // чтобы клик по иконке не открывал саму карточку бонуса
    ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend']
      .forEach((t) => b.addEventListener(t, (e) => e.stopPropagation()));

    b.addEventListener('click', async (e) => {
      e.preventDefault();
      e.stopPropagation();
            try {
        const data = readBonusCard(a);            // читаем карточку, пока мы на «Бонусах»
        const r = b.getBoundingClientRect();      // запоминаем место для меню
        openBonusMenu({ getBoundingClientRect: () => r }, data);   // ВУ берём уже после выбора причины
      } catch (err) {
        alert('Бонус: ' + err.message);
      }
    });

    a.appendChild(b);
  });
}

  function supportUrl(parkId, hashObj) {
    const pad = (n) => String(n).padStart(2, '0');
    const fmt = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const to = new Date(), from = new Date(Date.now() - DAYS * 864e5);
    return `${location.origin}/support?status=all&from=${fmt(from)}&to=${fmt(to)}&page=1&park_id=${encodeURIComponent(parkId)}#${new URLSearchParams(hashObj)}`;
  }
  const go = (url) => (NEW_TAB ? window.open(url, '_blank') : (location.href = url));

  function findSupportButton() {
    const found = [...document.querySelectorAll('span')]
      .filter((s) => s.children.length === 0 && s.textContent.trim() === 'Поддержка')
      .map((s) => s.closest('button,[role="button"]') || s.closest('a'))
      .filter((el) => el && !el.closest('nav,aside'));
    return found.find((el) => el.closest('main')) || found[0] || null;
  }

  async function runOrder(t) {
    try {
      const sup = findSupportButton();
      if (!sup) return alert('Кнопка «Поддержка» на странице не найдена');
      sup.click();
      await fillForm(t, '');
    } catch (e) {
      alert('Шаблон: ' + e.message);
    }
  }

  function openSearch(kind) {
    const parkId = new URLSearchParams(location.search).get('park_id');
    const val = kind === 'order'
      ? decodeURIComponent(location.pathname.split('/')[2] || '')
      : document.querySelector('input[name="driver_profile.driver_license.number"]')?.value?.trim();
    if (!val) return alert(kind === 'order' ? 'ID заказа не найден в адресе' : 'ВУ не найдено, дождитесь загрузки карточки');
    if (!parkId) return alert('park_id не найден в адресе');
    go(supportUrl(parkId, { fleetFind: kind, val }));
  }

  async function runFind(kind, val) {
    const key = kind === 'order' ? 'order_id' : 'driver_license';
    const filt = await need(
      () => [...document.querySelectorAll('button,[role="button"]')].find((b) => b.textContent.trim() === 'Фильтры'),
      'кнопка «Фильтры»', 30000);
    filt.click();
    const item = await need(
      () => [...document.querySelectorAll('[role="menuitem"]')].find((m) => m.textContent.trim() === 'Поиск по'),
      'пункт «Поиск по»');
    item.click();
    const opt = await need(() => document.querySelector(`li[role="option"][data-key="${key}"]`),
      kind === 'order' ? 'вариант «ID заказа»' : 'вариант «Водительскому удостоверению»');
    opt.click();
    await sleep(400);
    const inp = await need(() => document.querySelector('input[role="searchbox"]'), 'поле поиска');
    setValue(inp, val);
    await sleep(200);
    ['keydown', 'keypress', 'keyup'].forEach((type) =>
      inp.dispatchEvent(new KeyboardEvent(type, { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true })));
  }

  function readField(label) {
    const lab = [...document.querySelectorAll('label')].find((l) => l.textContent.trim() === label);
    for (let el = lab?.parentElement; el && el !== document.body; el = el.parentElement) {
      const v = el.querySelector('.Select__single-value');
      if (v) return v.textContent.trim();
    }
    return '';
  }

  const tabLink = (name) =>
    [...document.querySelectorAll('nav[aria-label="Вкладки профиля"] [role="tab"]')].find((a) => a.textContent.trim() === name);

  async function readCar() {
    const carTab = tabLink('Автомобиль');
    if (!carTab) throw new Error('вкладка «Автомобиль» не найдена');
    carTab.click();
    const car = await need(() => {
      const a = [readField('Марка'), readField('Модель'), readField('Год')];
      return a.every(Boolean) ? a.join(' ') : null;
    }, 'марка, модель и год на вкладке «Автомобиль»', 8000);
    tabLink('Детали')?.click();
    return car;
  }

  async function openSupport(t) {
    const val = document.querySelector('input[name="driver_profile.driver_license.number"]')?.value?.trim();
    if (!val) return alert('ВУ не найдено, дождитесь загрузки карточки');
    const parkId = new URLSearchParams(location.search).get('park_id');
    if (!parkId) return alert('park_id не найден в адресе');
    const w = t.needCar && NEW_TAB ? window.open('', '_blank') : null;
    let car = '';
    if (t.needCar) {
      try { car = await readCar(); }
      catch (e) { w?.close(); return alert('Шаблон: ' + e.message); }
    }
    const url = supportUrl(parkId, car ? { fleetTpl: t.id, val, car } : { fleetTpl: t.id, val });
    w ? (w.location.href = url) : go(url);
  }

  const inputVal = (n) => document.querySelector(`input[name="${n}"]`)?.value?.trim() || '';

  function getName() {
    const parts = ['last_name', 'first_name', 'middle_name'].map((k) => inputVal('driver_profile.' + k)).filter(Boolean);
    if (parts.length >= 2) return parts.join(' ');
    const li = [...document.querySelectorAll('li')].find((l) => {
      const p = l.parentElement;
      if (!p || l !== p.lastElementChild || l.querySelector('a')) return false;
      const t = l.textContent.trim(), w = t.split(/\s+/).length;
      return [...p.children].some((x) => x !== l && x.querySelector('a')) && w >= 2 && w <= 4 && !/\d/.test(t);
    });
    return li ? li.textContent.trim() : '';
  }

  const getPhone = () => inputVal('driver_profile.phones[0]');

  function getCabinet() {
    for (const sp of document.querySelectorAll('span')) {
      const d = sp.querySelector(':scope > div');
      if (!d || sp.children.length !== 1) continue;
      const own = [...sp.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim();
      const av = sp.previousElementSibling?.textContent.trim();
      if (own && av && av.length <= 3) return own + ' ' + d.textContent.trim();
    }
    return '';
  }

  async function copyText(s) {
    try { await navigator.clipboard.writeText(s); return true; } catch (e) {}
    const a = document.createElement('textarea');
    a.value = s; document.body.appendChild(a); a.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) {}
    a.remove();
    return ok;
  }

  function toast(text) {
    const t = document.createElement('div');
    t.textContent = text;
    t.style.cssText = `position:fixed;z-index:100001;bottom:24px;left:50%;transform:translateX(-50%);background:${C.text};color:${C.panel};padding:10px 18px;border-radius:12px;font-size:14px;font-family:inherit;`;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 1800);
  }

  function openCopyPanel(anchor) {
    const old = document.getElementById('tpl-copy');
    if (old) return old.remove();
    const data = [['ФИО', getName()], ['Номер', getPhone()], ['Кабинет', getCabinet()]];
    const r = anchor.getBoundingClientRect();
    const p = document.createElement('div');
    p.id = 'tpl-copy';
    p.style.cssText = `position:fixed;z-index:100000;top:${r.bottom + 6}px;left:${Math.max(8, Math.min(r.left, innerWidth - 348))}px;width:330px;background:${C.panel};color:${C.text};border:1px solid ${C.line};border-radius:16px;box-shadow:0 8px 24px rgba(0,0,0,.3);padding:16px;font-size:14px;font-family:inherit;`;

    const info = document.createElement('div');
    info.style.cssText = 'margin-bottom:12px;line-height:1.5;word-break:break-word;';
    data.forEach(([k, v]) => {
      const row = document.createElement('div');
      row.textContent = `${k}: ${v || 'не найдено'}`;
      if (!v) row.style.color = C.red;
      info.appendChild(row);
    });

    const cap = document.createElement('div');
    cap.textContent = 'Причина';
    cap.style.cssText = `color:${C.muted};margin-bottom:6px;`;

    let chosen = null;
    const chipCss = (on) => `padding:6px 12px;border:none;border-radius:16px;cursor:pointer;font-size:14px;font-family:inherit;color:${on ? C.onYellow : C.text};background:${on ? C.yellow : C.sec};`;
    const chips = document.createElement('div');
    chips.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;';

    const ta = document.createElement('textarea');
    ta.rows = 3;
    ta.placeholder = 'Введите причину';
    ta.style.cssText = `display:none;width:100%;box-sizing:border-box;margin-top:10px;padding:8px 10px;border:1px solid ${C.line};border-radius:12px;font-size:14px;font-family:inherit;resize:vertical;color:${C.text};background:${C.field};outline:none;`;

    REASONS.forEach((rs) => {
      const c = document.createElement('button');
      c.type = 'button';
      c.textContent = rs.label;
      c.style.cssText = chipCss(false);
      c.addEventListener('click', (e) => {
        e.preventDefault(); e.stopPropagation();
        chosen = rs;
        [...chips.children].forEach((n) => (n.style.cssText = chipCss(n === c)));
        if (rs.custom) {
          ta.style.display = 'block';
          ta.style.borderColor = C.line;
          ta.focus();
        } else {
          ta.style.display = 'none';
        }
      });
      chips.appendChild(c);
    });

    const ok = makeButton('Копировать', async () => {
      const text = ta.value.trim();
      if (chosen && chosen.custom && !text) { ta.style.borderColor = C.red; ta.focus(); return; }
      const reason = !chosen ? '' : chosen.custom ? text : chosen.label;
      const lines = [...data.map((d) => d[1]), reason].filter(Boolean);
      if (await copyText(lines.join('\n'))) { p.remove(); toast('Скопировано'); }
      else alert('Не удалось скопировать в буфер обмена');
    }, true);
    const cancel = makeButton('Отмена', () => p.remove());
    const bar = document.createElement('div');
    bar.style.cssText = 'display:flex;gap:8px;margin-top:12px;';
    bar.append(ok, cancel);

    ta.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') p.remove();
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) ok.click();
    });
    p.append(info, cap, chips, ta, bar);
    document.body.appendChild(p);
  }

  const fmtAddr = (from, to) => `Откуда: ${from}\nКуда: ${to}`;

  function segmentButtons() {
    const h = [...document.querySelectorAll('h3')].find((x) => x.textContent.trim() === 'Сегменты');
    return h ? [...h.parentElement.querySelectorAll(':scope > button')] : [];
  }
  const segAddrs = (btn) => [...btn.querySelectorAll('span[title]')].map((s) => s.getAttribute('title'));


function routeAddrs() {
  const out = {};

  // Сначала ищем адреса внутри карточки с картой заказа
  const mapLink = [...document.querySelectorAll('a[href*="/map"]')]
    .find((a) => a.querySelector('span'));

  const root = mapLink || document;

  [...root.querySelectorAll('span')].forEach((label) => {
    const text = label.textContent
      .replace(/\u00a0/g, ' ')
      .trim();

    const address = label.previousElementSibling;
    if (!address) return;

    const value = address.textContent.trim();
    if (!value) return;

    if (/Откуда$/.test(text) && !out.from) {
      out.from = value;
    }

    if (/Куда$/.test(text) && !out.to) {
      out.to = value;
    }
  });

  return out;
}


  async function doCopy(text) {
    if (!text) return alert('Адреса не найдены');
    toast((await copyText(text)) ? 'Адреса скопированы' : 'Не удалось скопировать');
  }

  function copyOrderAddresses() {
    const segs = segmentButtons().map(segAddrs).filter((a) => a.length >= 2);
    if (segs.length) return doCopy(segs.map((a) => fmtAddr(a[0], a[a.length - 1])).join('\n\n'));
    const r = routeAddrs();
    doCopy(r.from && r.to ? fmtAddr(r.from, r.to) : '');
  }

  const COPY_ICON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>';

function getOrderDetail(label) {
  const dt = [...document.querySelectorAll('dt')]
    .find(el => el.textContent.trim() === label);

  return dt?.nextElementSibling?.textContent.trim() || '';
}

function getOrderDateTime() {
  const datePattern = /\d{1,2}\s+(января|февраля|марта|апреля|мая|июня|июля|августа|сентября|октября|ноября|декабря)\s+в\s+\d{1,2}:\d{2}/i;

  const elements = [...document.querySelectorAll('span, div, time')];

  const found = elements.find(el => {
    const text = el.textContent.trim();
    return text.length < 60 && datePattern.test(text);
  });

  return found?.textContent.trim().match(datePattern)?.[0] || '';
}

function getOrderCost() {
  const buttons = [...document.querySelectorAll('button')];

  const orderButton = buttons.find(button => {
    const label = [...button.querySelectorAll('span')]
      .some(span => span.textContent.trim() === 'Заказ');

    return label && /\d/.test(button.textContent);
  });

  const price = orderButton?.querySelector('span.VXlAgJfcNc');

  return price?.textContent
    .replace(/\u00a0/g, ' ')
    .trim() || '';
}

function getDoublePaymentData() {
  const addresses = routeAddrs();

  const driverLink = document.querySelector('a[href*="/contractors/"]');

const driverName = driverLink
  ?.querySelector('img[alt]')?.alt.trim() || '';

  const carElement = [...document.querySelectorAll('span, div')]
    .find(el => {
      if (el.children.length > 2) return false;
      return /^[A-ZА-Я0-9]{5,12}\s*·\s*.+$/i.test(el.textContent.trim());
    });

  const carInfo = carElement?.textContent.trim() || '';

  return {
    driverName,
    dateTime: getOrderDateTime(),
    from: addresses.from || '',
    to: addresses.to || '',
    cost: getOrderCost()
  };
}

function buildDoublePaymentText(data, language, payment) {
  const isKz = language === 'kz';
  const method = payment === 'cash'
    ? (isKz ? 'қолма-қол ақшамен' : 'наличными')
    : 'через Kaspi';

  if (isKz) {
    return `Сәлеметсіз бе, ${data.driverName}!

Сізге «Колёса» таксопаркінен жазып отырмыз. ${data.dateTime} болған тапсырыс бойынша:

📍 Қай жерден: ${data.from}
📍 Қай жерге: ${data.to}
💰 Тапсырыс құны: ${data.cost} теңге.

Бізге клиент хабарласты. Ол жол ақысын сізге ${method} төлегенін айтып отыр. Бірақ Яндекс жүйесінде төлем картамен жасалған деп тұр, сонымен қатар клиенттің Яндекс балансынан ақша тағы алынған.

Яғни клиент жол ақысын екі рет төлеп қойған болуы мүмкін.

Осы тапсырыста клиент сізге ${method} төледі ме? Есіңізде бар ма?`;
  }

  return `Здравствуйте, ${data.driverName}!

Вас беспокоит таксопарк «Колёса». По заказу от ${data.dateTime}:

📍 Откуда: ${data.from}
📍 Куда: ${data.to}
💰 Стоимость заказа: ${data.cost} тенге.

С нами связался клиент и сообщил, что оплатил поездку вам ${method}. Однако в системе Яндекс оплата по заказу осталась картой, и с клиента дополнительно списались средства с баланса Яндекса. Получается, клиент мог оплатить поездку дважды.

Подскажите, пожалуйста, действительно ли клиент передавал вам оплату ${method === 'наличными' ? 'наличными' : 'через Kaspi'}? Была ли такая ситуация?`;
}

function openDoublePaymentPanel(anchor) {
  document.getElementById('tpl-double-payment')?.remove();

  const r = anchor.getBoundingClientRect();
  const panel = document.createElement('div');

  panel.id = 'tpl-double-payment';
  panel.style.cssText = `
    position:fixed;
    z-index:100001;
    top:${Math.min(r.bottom + 6, innerHeight - 190)}px;
    left:${Math.max(8, Math.min(r.left, innerWidth - 290))}px;
    width:260px;
    box-sizing:border-box;
    background:${C.panel};
    color:${C.text};
    border:1px solid ${C.line};
    border-radius:16px;
    box-shadow:0 8px 24px rgba(0,0,0,.3);
    padding:12px;
    font-family:inherit;
  `;

  const title = document.createElement('div');
  title.style.cssText = 'font-size:14px;font-weight:600;margin:4px 4px 12px;';
  panel.appendChild(title);

  const addChoice = (label, callback) => {
    const b = makeButton(label, callback);
    b.style.width = '100%';
    b.style.textAlign = 'left';
    b.style.marginBottom = '6px';
    panel.appendChild(b);
  };

  const showPayment = language => {
    panel.replaceChildren();

    title.textContent = 'Клиент каким способом оплатил?';
    panel.appendChild(title);

    addChoice('Наличными', () => finish(language, 'cash'));
    addChoice('Kaspi', () => finish(language, 'kaspi'));

    addChoice('← Назад', showLanguage);
  };

  const showLanguage = () => {
    panel.replaceChildren();

    title.textContent = 'Выберите язык текста для водителя';
    panel.appendChild(title);

    addChoice('Русский', () => showPayment('ru'));
    addChoice('Қазақша', () => showPayment('kz'));
  };

  const finish = async (language, payment) => {
    const data = getDoublePaymentData();

    const missing = [];
    if (!data.driverName) missing.push('ФИО водителя');
    if (!data.dateTime) missing.push('дата и время');
    if (!data.from) missing.push('адрес подачи');
    if (!data.to) missing.push('адрес назначения');
    if (!data.cost) missing.push('стоимость заказа');

    if (missing.length) {
      alert('Не удалось найти данные заказа:\n' + missing.join('\n'));
      return;
    }

    const text = buildDoublePaymentText(data, language, payment);

    if (await copyText(text)) {
      panel.remove();
      toast('Обращение скопировано');
    } else {
      alert('Не удалось скопировать текст');
    }
  };

  showLanguage();
  document.body.appendChild(panel);

  setTimeout(() => {
    const closeOutside = e => {
      if (!panel.contains(e.target) && e.target !== anchor) {
        panel.remove();
        document.removeEventListener('click', closeOutside, true);
      }
    };

    document.addEventListener('click', closeOutside, true);
  }, 0);
}

  function placeSegCopy() {
    const old = [...document.querySelectorAll('.tpl-seg')];
    if (currentPage() !== 'order') { old.forEach((e) => e.remove()); return; }
    const btns = segmentButtons().filter((b) => segAddrs(b).length >= 2);
    old.filter((i) => !btns.includes(i._for)).forEach((i) => i.remove());

    btns.forEach((btn) => {
      const host = btn.parentElement;
      let ic = old.find((i) => i._for === btn);
      if (!ic) {
        ic = document.createElement('button');
        ic.type = 'button';
        ic.className = 'tpl-seg';
        ic._for = btn;
        ic.title = 'Копировать адреса';
        ic.setAttribute('aria-label', 'Копировать адреса');
        ic.innerHTML = COPY_ICON;
        ic.style.cssText = `position:absolute;z-index:5;width:28px;height:28px;padding:0;display:flex;align-items:center;justify-content:center;border:none;border-radius:8px;background:${C.sec};color:${C.text};cursor:pointer;`;
        ic.onmouseenter = () => (ic.style.background = C.secHover);
        ic.onmouseleave = () => (ic.style.background = C.sec);
        ic.addEventListener('click', (e) => {
          e.preventDefault(); e.stopPropagation();
          const a = segAddrs(btn);
          doCopy(a.length >= 2 ? fmtAddr(a[0], a[a.length - 1]) : '');
        });
        host.appendChild(ic);
      }
      if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
      const spans = btn.querySelectorAll('span[title]');
      const rg = document.createRange();
      rg.selectNodeContents(spans[spans.length - 1]);
      const tr = rg.getBoundingClientRect(), hr = host.getBoundingClientRect(), br = btn.getBoundingClientRect();
      const left = tr.width ? tr.right + 8 : br.right - 60;
      const midY = tr.height ? tr.top + tr.height / 2 : br.top + br.height / 2;
      ic.style.left = Math.min(left, br.right - 60) - hr.left + 'px';
      ic.style.top = midY - hr.top - 14 + 'px';
    });
  }

  const LS_KEY = 'tplShown';
  let shown = START_SHOWN;
  try { const s = localStorage.getItem(LS_KEY); if (s !== null) shown = s === '1'; } catch (e) {}
  const hideStyle = document.createElement('style');
  hideStyle.textContent = 'html:not([data-tpl-on]) #tpl-wrap, html:not([data-tpl-on]) #tpl-copybtn, html:not([data-tpl-on]) .tpl-seg { display: none !important; }';

  function applyShown() {
    const de = document.documentElement;
    if (!hideStyle.isConnected) (document.head || de).appendChild(hideStyle);
    if (shown) de.setAttribute('data-tpl-on', '1'); else de.removeAttribute('data-tpl-on');
  }
  applyShown();

  function setShown(v) {
    shown = v;
    try { localStorage.setItem(LS_KEY, v ? '1' : '0'); } catch (e) {}
    applyShown();
    if (!v) document.querySelectorAll('#tpl-menu,#tpl-copy').forEach((e) => e.remove());
    placeButton(); placeCopy(); placeSegCopy();
  }

  const HELP_ICON = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M15.783 7.902a2.724 2.724 0 0 0-.673-1 3.09 3.09 0 0 0-1.17-.66 7.62 7.62 0 0 0-1.95-.24 7.477 7.477 0 0 0-1.951.24 3.091 3.091 0 0 0-1.132.65 2.612 2.612 0 0 0-.673 1c-.151.426-.227 1.219-.224 1.672h2.194c-.004-.183.023-.708.079-.882.05-.176.145-.337.267-.47.411-.324.8-.462 1.453-.462s1.026.137 1.447.472c.122.133.234.294.285.47.051.175.078.357.078.54.014.315-.06.627-.214.9a2.49 2.49 0 0 1-.517.6c-.213.182-.438.35-.673.5-.25.151-.48.336-.683.55-.211.223-.386.48-.517.76a2.763 2.763 0 0 0-.209 1.13v.33h2v-.34a.874.874 0 0 1 .064-.33c.04-.104.1-.2.176-.28.167-.188.316-.353.524-.49l.722-.51c.268-.186.514-.404.732-.65.265-.29.472-.631.607-1.004a3.07 3.07 0 0 0 .183-1.166 3.88 3.88 0 0 0-.225-1.33ZM13.5 16.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z" fill="currentColor"></path><path fill-rule="evenodd" clip-rule="evenodd" d="M4.929 4.929A10 10 0 1 1 19.07 19.07 10 10 0 0 1 4.93 4.93ZM12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16Z" fill="currentColor"></path></svg>';

  function makeToggle() {
    const w = document.createElement('div');
    w.className = 'tpl-tgl';
    w.style.cssText = 'display:flex;align-items:center;flex:none;margin-left:4px;';
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', 'Кнопки скрипта');
    b.innerHTML = HELP_ICON;
    b.style.cssText = 'display:flex;padding:0;border:none;background:none;color:inherit;cursor:pointer;';
    b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); setShown(!shown); });
    w.appendChild(b);
    return w;
  }

  function toggleRows(page) {
    if (page === 'driver') {
      const lab = [...document.querySelectorAll('label')].find((l) => l.textContent.trim() === 'Серия и номер ВУ');
      const row = lab?.closest('span')?.parentElement?.parentElement;
      return row ? [row] : [];
    }
    if (page === 'order') {
      const s = [...document.querySelectorAll('span')].find((x) => x.children.length === 0 && x.textContent.trim() === 'Тип заказа');
      return s ? [s.parentElement] : [];
    }
    return [];
  }

  let toggleMiss = 0;
  function placeToggle() {
    const page = currentPage();
    const all = [...document.querySelectorAll('.tpl-tgl')];
    if (!page) { all.forEach((e) => e.remove()); toggleMiss = 0; return; }
    const rows = toggleRows(page);
    all.filter((e) => !e.dataset.float && !rows.includes(e.parentElement)).forEach((e) => e.remove());
    rows.forEach((row) => {
      let t = row.querySelector(':scope > .tpl-tgl');
      if (!t) { t = makeToggle(); row.appendChild(t); }
      else if (row.lastElementChild !== t) row.appendChild(t);
    });
    let fl = document.querySelector('.tpl-tgl[data-float]');
    if (rows.length) { toggleMiss = 0; fl?.remove(); }
    else if (++toggleMiss > 8 && !fl) {
      fl = makeToggle();
      fl.dataset.float = '1';
      fl.style.cssText += 'position:fixed;left:12px;bottom:12px;z-index:9999;';
      document.body.appendChild(fl);
    }
  }

  const currentPage = () => {
    const path = location.pathname;
    if (/^\/contractors\/[^/]+/.test(path)) {
      const tab = document.querySelector('nav[aria-label="Вкладки профиля"] [role="tab"][aria-selected="true"]');
      const onDetails = /\/details\/?$/.test(path) || tab?.textContent.trim() === 'Детали';
      return onDetails ? 'driver' : null;
    }
        return /^\/orders\/[^/]+\/?$/.test(path) ? 'order' : null;
  };

    const MENU_ICONS = {
    __arrow: '<path d="m9 18 6-6-6-6"/>',
    '← Назад': '<path d="m12 19-7-7 7-7M19 12H5"/>',
    'Нет заказов': '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
    'Отвязка Яндекс ID': '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    'Снижение рейтинга': '<path d="M22 17l-8.5-8.5-5 5L2 7"/><path d="M16 17h6v-6"/>',
    'Снижение приоритета': '<path d="m7 6 5 5 5-5"/><path d="m7 13 5 5 5-5"/>',
    'Исключение Грузовой': '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>',
    'Фотоконтроль': '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3"/>',
    'Фотоконтроль автомобиля': '<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>',
    'Фотоконтроль паспорта': '<path d="M16 10h2M16 14h2M6.17 15a3 3 0 0 1 5.66 0"/><circle cx="9" cy="11" r="2"/><rect x="2" y="5" width="20" height="14" rx="2"/>',
    'Фотоконтроль брендинга': '<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5" fill="currentColor"/>',
    'Дальние заказы': '<circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/>',
    'Завершение заказа': '<path d="M21.801 10A10 10 0 1 1 17 3.335"/><path d="m9 11 3 3L22 4"/>',
    'Клиент вне связи (доставка)': '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/>',
    'Обращение по оплате': '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
    'Не поступила оплата': '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
    'Клиент не оплатил заказ': '<rect width="20" height="14" x="2" y="5" rx="2"/><path d="M2 10h20"/>',
    'Дешёвые заказы': '<path d="M22 17l-8.5-8.5-5 5L2 7"/><path d="M16 17h6v-6"/>',
    'Жалобы на клиентов': '<path d="M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z"/><path d="M12 15h.01M12 7v4"/>',
    'Отмена заказа клиентом': '<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6M9 9l6 6"/>',
    'Клиент не вышел': '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="m17 8 5 5M22 8l-5 5"/>',
    'Конфликтный клиент': '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4M12 17h.01"/>',
  };
  const menuSvg = (path, cls) => path
    ? `<svg class="${cls}" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex:none;color:${C.muted}">${path}</svg>`
    : '';  function toggleMenu(anchor, page) {
  const old = document.getElementById('tpl-menu');
  if (old) return old.remove();

  const r = anchor.getBoundingClientRect();
  const m = document.createElement('div');
  m.id = 'tpl-menu';
  m.style.cssText = `position:fixed;z-index:100000;top:0;left:${Math.max(8, Math.min(r.left, innerWidth - 290))}px;background:${C.panel};border:1px solid ${C.line};border-radius:16px;box-shadow:0 8px 24px rgba(0,0,0,.3);padding:6px;min-width:270px;box-sizing:border-box;overflow-y:auto;`;
  const place = () => {
    if (!m.isConnected) return;
    const gap = 6, pad = 8;
    const below = innerHeight - r.bottom - gap - pad;
    const above = r.top - gap - pad;
    m.style.maxHeight = '';
    const h = m.offsetHeight;
    const down = h <= below || below >= above;
    const mh = Math.min(h, down ? below : above);
    m.style.maxHeight = mh + 'px';
    m.style.top = (down ? r.bottom + gap : r.top - gap - mh) + 'px';
  };
  new MutationObserver(place).observe(m, { childList: true });
  const addItem = (label, onClick, arrow = false) => {
       const item = document.createElement('div');
    item.style.cssText = `display:flex;align-items:center;gap:10px;padding:9px 12px;cursor:pointer;border-radius:10px;color:${C.text};font-size:14px;font-family:inherit;transition:background .12s,box-shadow .12s;`;
    item.innerHTML = menuSvg(MENU_ICONS[label], 'ic') + '<span style="flex:1;min-width:0"></span>' + (arrow ? menuSvg(MENU_ICONS.__arrow, 'ar') : '');
    item.querySelector('span').textContent = label;
    const ic = item.querySelector('.ic');
    item.onmouseenter = () => {
      item.style.background = C.sec;
      item.style.boxShadow = `inset 3px 0 0 ${C.yellow}`;
      if (ic) ic.style.color = C.yellow;
    };
    item.onmouseleave = () => {
      item.style.background = '';
      item.style.boxShadow = '';
      if (ic) ic.style.color = C.muted;
    };
    item.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      onClick();
    });
    m.appendChild(item);
  };

  const chooseTemplate = (t) => {
    m.remove();
    page === 'order' ? runOrder(t) : openSupport(t);
  };

  const renderPaymentMenu = () => {
    m.replaceChildren();
    addItem('← Назад', renderMainMenu);

    const paymentTemplates = ['no_payment', 'client_unpaid', 'cheap_orders']
      .map((id) => TEMPLATES.find((t) => t.id === id))
      .filter(Boolean);

    paymentTemplates.forEach((t) => addItem(t.title, () => chooseTemplate(t)));
  };
  const renderComplaintMenu = () => {
    m.replaceChildren();
    addItem('← Назад', renderMainMenu);

    const complaintTemplates = ['client_cancel', 'client_no_show', 'client_conflict']
      .map((id) => TEMPLATES.find((t) => t.id === id))
      .filter(Boolean);

    complaintTemplates.forEach((t) => addItem(t.title, () => chooseTemplate(t)));
  };

  const renderPhotoMenu = () => {
    m.replaceChildren();
    addItem('← Назад', renderMainMenu);

    const photoTemplates = ['photo_car', 'photo_passport', 'photo_branding']
      .map((id) => TEMPLATES.find((t) => t.id === id))
      .filter(Boolean);

    photoTemplates.forEach((t) => addItem(t.title, () => chooseTemplate(t)));
  };

  const renderMainMenu = () => {
    m.replaceChildren();

    const templates = TEMPLATES.filter((t) => t.page === page);

    if (page === 'order') {
      templates
                .filter((t) => !['no_payment', 'client_unpaid', 'cheap_orders', 'client_cancel', 'client_no_show', 'client_conflict'].includes(t.id))
        .forEach((t) => addItem(t.title, () => chooseTemplate(t)));

      addItem('Обращение по оплате', renderPaymentMenu, true);
      addItem('Жалобы на клиентов', renderComplaintMenu, true);
        } else {
      templates
        .filter((t) => !['photo_car', 'photo_passport', 'photo_branding'].includes(t.id))
        .forEach((t) => addItem(t.title, () => chooseTemplate(t)));

      addItem('Ускорение фотоконтроль', renderPhotoMenu, true);
    }
  };

  renderMainMenu();
  document.body.appendChild(m);
  place();
  setTimeout(() => {
    const closeOutside = (e) => {
      if (!m.contains(e.target)) {
        m.remove();
        document.removeEventListener('click', closeOutside, true);
      }
    };
    document.addEventListener('click', closeOutside, true);
  }, 0);
}

  function makeButton(text, onClick, primary = false) {
    const bg = primary ? C.yellow : C.sec, hv = primary ? C.yellowHover : C.secHover;
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    b.style.cssText = `padding:8px 14px;border:none;border-radius:12px;background:${bg};color:${primary ? C.onYellow : C.text};font-size:14px;font-family:inherit;font-weight:500;cursor:pointer;white-space:nowrap;`;
    b.onmouseenter = () => (b.style.background = hv);
    b.onmouseleave = () => (b.style.background = bg);
    b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); onClick(b); });
    return b;
  }

  const IC = {
    tpl: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/>',
    order: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2M12 11h4M12 16h4M8 11h.01M8 16h.01"/>',
    pin: '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>',
    wallet: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
        user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  };
  const ICON_ACC = THEME === 'dark' ? C.yellow : '#9A7B00';
  const svgIcon = (k, size, color) =>
    `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex:none">${IC[k]}</svg>`;

  function makeWide(text, icon, onClick) {
    const b = document.createElement('button');
    b.type = 'button';
    b.style.cssText = `display:flex;align-items:center;gap:10px;width:100%;box-sizing:border-box;height:48px;padding:0 16px;border:none;border-radius:14px;background:${C.sec};color:${C.text};font-size:15px;font-family:inherit;font-weight:600;cursor:pointer;text-align:left;transition:background .15s;`;
    b.innerHTML = svgIcon(icon, 18, ICON_ACC) +
      `<span style="flex:1">${text}</span>` + svgIcon('down', 18, C.muted);
    b.onmouseenter = () => (b.style.background = C.secHover);
    b.onmouseleave = () => (b.style.background = C.sec);
    b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); onClick(b); });
    return b;
  }

  function makeTile(text, icon, onClick, accent = false) {
    const bg = accent ? 'rgba(252,224,0,.16)' : C.sec;
    const hv = accent ? 'rgba(252,224,0,.26)' : C.secHover;
    const b = document.createElement('button');
    b.type = 'button';
    b.style.cssText = `display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;min-width:0;min-height:68px;padding:10px 6px;border:none;border-radius:14px;background:${bg};color:${C.text};font-size:12px;line-height:1.2;font-family:inherit;font-weight:600;cursor:pointer;text-align:center;transition:background .15s;`;
    b.innerHTML = svgIcon(icon, 18, accent ? ICON_ACC : C.text) + `<span>${text}</span>`;
    b.onmouseenter = () => (b.style.background = hv);
    b.onmouseleave = () => (b.style.background = bg);
    b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); onClick(b); });
    return b;
  }
  function makeCompact(text, icon, onClick, chevron = false) {
    const b = document.createElement('button');
    b.type = 'button';
    b.style.cssText = `display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 12px;border:1px solid ${C.line};border-radius:10px;background:${C.sec};color:${C.text};font-size:13px;font-family:inherit;font-weight:500;cursor:pointer;white-space:nowrap;transition:background .15s,border-color .15s;`;
    b.innerHTML = svgIcon(icon, 15, C.text) + `<span>${text}</span>` + (chevron ? svgIcon('down', 15, C.text) : '');
    b.querySelectorAll('svg').forEach((v) => (v.style.opacity = '.8'));
    b.onmouseenter = () => { b.style.background = C.secHover; b.style.borderColor = C.muted; };
    b.onmouseleave = () => { b.style.background = C.sec; b.style.borderColor = C.line; };
    b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); onClick(b); });
    return b;
  }
  function makeWrap(page) {
    const wrap = document.createElement('div');
    wrap.id = 'tpl-wrap';
    wrap.dataset.page = page;
    if (page === 'order') {
      wrap.style.cssText = 'display:flex;flex-direction:column;gap:8px;width:100%;box-sizing:border-box;';
      wrap.appendChild(makeWide('Обращение по шаблону', 'tpl', (b) => toggleMenu(b, page)));
      const row = document.createElement('div');
      row.style.cssText = 'display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;';
      row.appendChild(makeTile('Обращение по заказу', 'order', () => openSearch('order')));
      row.appendChild(makeTile('Копировать адреса', 'pin', copyOrderAddresses));
      row.appendChild(makeTile('Двойная оплата', 'wallet', openDoublePaymentPanel, true));
      wrap.appendChild(row);
      return wrap;
    }
    wrap.style.cssText = 'display:flex;gap:8px;align-items:center;flex-wrap:wrap;';
       wrap.appendChild(makeCompact('Обращение по шаблону', 'tpl', (b) => toggleMenu(b, page), true));
    wrap.appendChild(makeCompact('Обращение по водителю', 'user', () => openSearch('driver')));
    return wrap;
  }

  function findRouteAnchor() {
    const a = [...document.querySelectorAll('a[href*="/map"]')]
      .find((x) => /^\/orders\//.test(x.getAttribute('href') || ''));
    const link = a || (document.querySelector('[class*="MapPreview_info"]')?.closest('a') ?? null);
    if (!link) return null;
    const p = link.parentElement;
    const cs = p && getComputedStyle(p);
    return cs && /flex/.test(cs.display) && cs.flexDirection.startsWith('row') ? p : link;
  }

  let missing = 0;
  function placeButton() {
    const page = currentPage();
    if (!page) {
      document.getElementById('tpl-wrap')?.remove();
      missing = 0;
      return;
    }
    const head = page === 'driver'
      ? [...document.querySelectorAll('button[aria-label]')]
          .find((b) => /^(Свернуть|Развернуть) Детали$/.test(b.getAttribute('aria-label')))
      : null;
    const link = page === 'order' ? findRouteAnchor() : null;

    if (!head && !link && ++missing < 8) return;
    if (head || link) missing = 0;

    const host = head ? head.parentElement : link ? link.parentElement : document.body;
    let wrap = document.getElementById('tpl-wrap');
    if (wrap && (wrap.dataset.page !== page || wrap.parentElement !== host)) { wrap.remove(); wrap = null; }
    if (!wrap) {
      wrap = makeWrap(page);
      link ? link.insertAdjacentElement('afterend', wrap) : host.appendChild(wrap);
    }
    if (link && wrap.previousElementSibling !== link) link.insertAdjacentElement('afterend', wrap);

    if (head) {
      if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
      wrap.style.position = 'absolute';
      wrap.style.zIndex = '5';
      wrap.style.top = head.offsetTop + (head.offsetHeight - wrap.offsetHeight) / 2 + 'px';
      wrap.style.left = (FAR_RIGHT ? host.clientWidth - wrap.offsetWidth : head.offsetLeft + head.offsetWidth + 12) + 'px';
    } else if (link) {
      Object.assign(wrap.style, { position: 'static', margin: '12px 0', top: '', left: '', right: '', zIndex: '' });
    } else {
      Object.assign(wrap.style, { position: 'fixed', zIndex: '9999', top: '72px', right: '24px', left: 'auto' });
    }
  }

  function placeCopy() {
    let btn = document.getElementById('tpl-copybtn');
    if (currentPage() !== 'driver') { btn?.remove(); return; }
    const group = document.querySelector('[role="group"][aria-label="Информация об исполнителе"]');
    const host = group || document.getElementById('tpl-wrap');
    if (!host) return;
    if (btn && btn.parentElement !== host) { btn.remove(); btn = null; }
    if (!btn) {
      btn = makeButton('Копировать данные', openCopyPanel);
      btn.id = 'tpl-copybtn';
      if (group) btn.style.cssText += 'margin-left:12px;align-self:center;flex-shrink:0;';
    }
    if (host.lastElementChild !== btn) host.appendChild(btn);
  }

  setInterval(() => {
  applyShown();
  placeToggle();
  placeButton();
  placeCopy();
  placeSegCopy();
  placeBonusButtons();
}, 700);

  async function runSupport({ t, val, car }) {
    const create = await need(() => {
      const b = document.querySelector('button[aria-label="Создать запрос в поддержку"]');
      return b && !b.disabled ? b : null;
    }, 'кнопка «Создать запрос в поддержку»', 30000);
    create.click();
    await fillForm({ ...t, text: t.text.replace('{car}', car || '') }, val);
  }

  const PENDING = (() => {
    if (!location.pathname.startsWith('/support')) return null;
    const p = new URLSearchParams(location.hash.slice(1));
    const kind = p.get('fleetFind');
    if (kind === 'order' || kind === 'driver') {
      history.replaceState(null, '', location.pathname + location.search);
      return { kind, find: p.get('val') || '' };
    }
        if (p.get('fleetBonus') === '1') {
      history.replaceState(null, '', location.pathname + location.search);
      return {
        bonus: {
                    mode: p.get('mode'),
          text: p.get('text') || '',
          val: p.get('val') || '',
          from: p.get('from') || '',
          to: p.get('to') || '',
          period: p.get('period') || '',
          done: p.get('done') || '',
          target: p.get('target') || '',
          amount: p.get('amount') || '',
        }
      };
    }
    const t = TEMPLATES.find((x) => x.id === p.get('fleetTpl'));
    if (!t) return null;
    history.replaceState(null, '', location.pathname + location.search);
    return { t, val: p.get('val') || '', car: p.get('car') || '' };
  })();
   if (PENDING) {
    (
      PENDING.bonus
        ? runBonusSupport(PENDING.bonus)
        : PENDING.kind
          ? runFind(PENDING.kind, PENDING.find)
          : runSupport(PENDING)
    ).catch((e) => alert('Шаблон: ' + e.message));
  }




// ===== Перерегистрация водителя: копирование → вставка =====
const RR_KEY = 'fleetRereg';
const RR_TTL = 30 * 60 * 1000;
const RR_LABELS = {
  'driver_profile.last_name': 'Фамилия',
  'driver_profile.first_name': 'Имя',
  'driver_profile.middle_name': 'Отчество',
  'driver_profile.phones[0]': 'Телефон',
  'driver_profile.tax_identification_number': 'ИИН',
  'driver_profile.driver_license.number': 'Номер ВУ',
  'driver_profile.driver_license.issue_date': 'Дата выдачи ВУ',
  'driver_profile.driver_license.expiration_date': 'Действует до',
  'driver_profile.license_experience.total_since': 'Стаж с',
};

function rrSelectBox(label) {
  const lab = [...document.querySelectorAll('label')].find((l) => l.textContent.trim() === label);
  for (let el = lab?.parentElement; el && el !== document.body; el = el.parentElement) {
    const c = el.querySelector('.Select__control');
    if (c) return c.parentElement;
  }
  return null;
}
async function rrPick(box, value) {
  box.querySelector('.Select__control')
    .dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0 }));
  const inp = box.querySelector('input.Select__input');
  if (inp) { await sleep(100); setValue(inp, value); }
  const opt = await need(
    () => [...document.querySelectorAll('.Select__option')].find((o) => o.textContent.trim() === value),
    `вариант «${value}»`, 5000);
  opt.click();
  await sleep(300);
}

function rrCopy() {
  const d = { t: Date.now(), text: {}, country: '', deaf: false };
  Object.keys(RR_LABELS).forEach((n) => { const v = inputVal(n); if (v) d.text[n] = v; });
  if (!d.text['driver_profile.last_name'] || !d.text['driver_profile.driver_license.number'])
    return alert('Данные водителя не найдены, дождитесь загрузки карточки');
  d.country = rrSelectBox('Страна выдачи ВУ')?.querySelector('.Select__single-value')?.textContent.trim() || '';
  d.deaf = !!document.querySelector('input[type="checkbox"][aria-label="Слабослышащий водитель"]')?.checked;
  try {
    localStorage.setItem(RR_KEY, JSON.stringify(d));
    toast('Скопировано для перереги: ' + Object.keys(d.text).length + ' полей');
  } catch (e) { alert('Не удалось сохранить данные'); }
}

async function rrPaste() {
  let d = null;
  try { d = JSON.parse(localStorage.getItem(RR_KEY) || 'null'); } catch (e) {}
  if (!d || Date.now() - d.t > RR_TTL)
    return alert('Нет скопированных данных. Нажмите «Копировать для перереги» в карточке водителя (данные хранятся 30 минут)');
  const miss = [];
  for (const [n, v] of Object.entries(d.text)) {
    const f = document.querySelector(`input[name="${n}"]`);
    if (f) setValue(f, v); else miss.push(RR_LABELS[n]);
  }
  if (d.country) {
    const box = rrSelectBox('Страна выдачи ВУ');
    if (box && box.querySelector('.Select__single-value')?.textContent.trim() !== d.country) {
      try { await rrPick(box, d.country); } catch (e) { miss.push('Страна выдачи ВУ'); }
    }
  }
  const deaf = document.querySelector('input[type="checkbox"][aria-label="Слабослышащий водитель"]');
  if (deaf && deaf.checked !== d.deaf) deaf.click();
  if (miss.length) {
    alert('Не вставлено: ' + miss.join(', ') +
      (miss.includes('ИИН') ? '\nИИН есть только в форме «Парковый самозанятый», переключите тип и нажмите вставку ещё раз.' : ''));
  } else toast('Данные вставлены, проверьте и сохраните');
}

function rrPlace() {
  const wrap = document.getElementById('tpl-wrap');
  const cb = document.getElementById('tpl-rr-copy');
  if (wrap && wrap.dataset.page === 'driver') {
    if (!cb) {
      const b = makeCompact('Копировать для перереги', 'tpl', rrCopy);
      b.id = 'tpl-rr-copy';
      wrap.appendChild(b);
    }
  } else cb?.remove();

    const pb = document.getElementById('tpl-rr-paste');
  if (/^\/contractors\/create\/(driver|courier)/.test(location.pathname)) {
    const sec = document.querySelector('form button[aria-label$=" Детали"]')?.parentElement;
    if (sec && pb?.parentElement !== sec) {
      pb?.remove();
      if (getComputedStyle(sec).position === 'static') sec.style.position = 'relative';
      const row = document.createElement('div');
      row.id = 'tpl-rr-paste';
      row.style.cssText = 'position:absolute;z-index:5;top:16px;left:113px;';
      row.appendChild(makeCompact('Вставить данные перерегистрации', 'tpl', rrPaste));
      sec.appendChild(row);
    }
  } else pb?.remove();
}

let rrRaf = 0;
new MutationObserver(() => { cancelAnimationFrame(rrRaf); rrRaf = requestAnimationFrame(rrPlace); })
  .observe(document.documentElement, { childList: true, subtree: true });
// ===== Машина: копировать / вставить =====



// ===== Машина: копировать / вставить =====
const CR_KEY = 'fleetReregCar';
const CR_TTL = 30 * 60 * 1000;
const CR_TEXT = { number: 'Госномер', vin: 'VIN', body_number: 'Номер кузова', registration_cert: 'СТС', callsign: 'Позывной' };
const CR_SELECTS = ['Статус', 'Марка', 'Модель', 'Цвет', 'Год', 'Владелец автомобиля', 'КПП', 'Вид топлива'];
const CR_CHECKS = ['Оклейка', 'Lightbox'];

const crRoot = () => [...document.querySelectorAll('h4')]
  .find((h) => h.textContent.trim() === 'Выбор автомобиля')?.parentElement || null;
const crRadio = (label) => crRoot()?.querySelector(`input[type="radio"][aria-label="${label}"]`);
const crLabel = (text) => [...(crRoot()?.querySelectorAll('label') || [])].find((l) => l.textContent.trim() === text);

function crSelectBox(label) {
  const root = crRoot();
  for (let el = crLabel(label)?.parentElement; el && el !== root; el = el.parentElement) {
    const c = el.querySelector('.Select__control');
    if (c) return c.parentElement;
  }
  return null;
}
const crMulti = () => crRoot()?.querySelector('.Select__value-container--is-multi')
  ?.closest('.Select__control')?.parentElement || null;
const crVal = (box) => box?.querySelector('.Select__single-value')?.textContent.trim() || '';
const crOpen = (box) => box.querySelector('.Select__control')
  .dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0 }));
const crOption = (value) => [...document.querySelectorAll('.Select__option')]
  .find((o) => o.textContent.trim() === value);

async function crPick(box, value) {
  crOpen(box);
  const inp = box.querySelector('input.Select__input');
  if (inp) { await sleep(100); setValue(inp, value); }
  (await need(() => crOption(value), `«${value}»`, 6000)).click();
  await sleep(350);
}

function crCopy() {
  const root = crRoot();
  const d = { t: Date.now(), text: {}, sel: {}, chk: {}, tariffs: [] };
  Object.keys(CR_TEXT).forEach((n) => {
    const v = root.querySelector(`input[name="${n}"]`)?.value.trim();
    if (v) d.text[n] = v;
  });
  CR_SELECTS.forEach((l) => { const v = crVal(crSelectBox(l)); if (v) d.sel[l] = v; });
  CR_CHECKS.forEach((l) => { d.chk[l] = !!crLabel(l)?.querySelector('input[type="checkbox"]')?.checked; });
  d.tariffs = [...(crMulti()?.querySelectorAll('.Select__multi-value__label') || [])].map((x) => x.textContent.trim());
  if (!d.sel['Марка'] || !d.sel['Модель']) { alert('Данные авто не найдены, дождитесь загрузки формы'); return false; }
  try {
    localStorage.setItem(CR_KEY, JSON.stringify(d));
    toast(`Авто скопировано: ${d.sel['Марка']} ${d.sel['Модель']}`);
    return true;
  } catch (e) { alert('Не удалось сохранить данные'); return false; }
}

async function crPaste() {
  let d = null;
  try { d = JSON.parse(localStorage.getItem(CR_KEY) || 'null'); } catch (e) {}
  if (!d || Date.now() - d.t > CR_TTL)
    return alert('Нет скопированных данных авто. Нажмите «Копировать авто» в режиме «Существующий» (данные хранятся 30 минут)');
  try { await need(() => crRoot()?.querySelector('input[name="number"]'), 'форма нового авто', 8000); }
  catch (e) { return alert('Форма нового авто не найдена'); }

  const miss = [];
  for (const l of CR_SELECTS) {
    const want = d.sel[l];
    if (!want) continue;
    try {
      const box = await need(() => crSelectBox(l), `поле «${l}»`, 5000);
      if (crVal(box) === want) continue;
      if (box.querySelector('.Select__control--is-disabled')) { miss.push(l + ' (заблокировано)'); continue; }
      await crPick(box, want);
    } catch (e) { miss.push(l); }
  }
    for (const t of d.tariffs) {
    const multi = crMulti();
    if (!multi) { miss.push('Тарифы'); break; }
    const have = [...multi.querySelectorAll('.Select__multi-value__label')].map((x) => x.textContent.trim());
    if (have.includes(t)) continue;
    try {
      crOpen(multi);
      (await need(() => crOption(t), `тариф «${t}»`, 5000)).click();
      await sleep(300);
    } catch (e) { miss.push('тариф ' + t); }
  }

  // если копировали габариты, ждём, пока блок «Параметры грузового отсека» появится
  if (Object.keys(d.text).some((n) => n.startsWith('cargo_') || n === 'carrying_capacity')) {
    try { await need(() => crRoot()?.querySelector('input[name="carrying_capacity"]'), 'блок грузового отсека', 5000); }
    catch (e) {}
  }

  for (const [n, v] of Object.entries(d.text)) {
    const f = crRoot()?.querySelector(`input[name="${n}"]`);
    if (f) setValue(f, v); else miss.push(CR_TEXT[n]);
  }

  for (const [l, want] of Object.entries(d.chk)) {
    const cb = crLabel(l)?.querySelector('input[type="checkbox"]');
    if (cb && cb.checked !== want) cb.click();
  }
  if (miss.length) alert('Не вставлено: ' + miss.join(', '));
  else toast('Авто вставлено, проверьте и сохраните');
}

function crPlace() {
  const root = crRoot();
  const cc = document.getElementById('tpl-car-copy');
  const pp = document.getElementById('tpl-car-paste');
  const tabs = root?.querySelector('[role="radiogroup"]')?.parentElement;
  if (!root || !tabs) { cc?.remove(); pp?.remove(); return; }
  const isNew = !!crRadio('Новый')?.checked;
  if (isNew) {
    cc?.remove();
    if (!pp) {
      const b = makeCompact('Вставить авто', 'tpl', crPaste);
      b.id = 'tpl-car-paste'; b.style.marginLeft = '12px';
      tabs.appendChild(b);
    }
  } else {
    pp?.remove();
    if (!cc) {
      const b = makeCompact('Копировать авто', 'tpl', crCopy);
      b.id = 'tpl-car-copy'; b.style.marginLeft = '12px';
      tabs.appendChild(b);
    }
  }
}

let crRaf = 0;
new MutationObserver(() => { cancelAnimationFrame(crRaf); crRaf = requestAnimationFrame(crPlace); })
  .observe(document.documentElement, { childList: true, subtree: true });

// ===== Перерегистрация авто одной кнопкой (использует блок выше) =====
let vehBusy = false;
async function vehRereg() {
  if (vehBusy) return;
  vehBusy = true;
  try {
    if (!crCopy()) return;
    crRadio('Новый').closest('label').click();
    await need(() => crRadio('Новый')?.checked, 'режим «Новый»', 5000);
    await sleep(800);
    await crPaste();
  } catch (e) {
    alert('Перерегистрация: ' + e.message);
  } finally {
    vehBusy = false;
  }
}

function vehPlaceBtn() {
  const root = crRoot();
  const ex = document.getElementById('tpl-vehbtn');
  if (!root || !crRadio('Существующий')?.checked) { ex?.remove(); return; }
  if (ex) return;
  const link = root.querySelector('a[href^="/vehicles/"]');
  if (!link) return;
  const b = makeButton('Перерегистрация', vehRereg);
  b.id = 'tpl-vehbtn';
  b.style.marginLeft = '12px';
  link.after(b);
}

let vehRaf = 0;
new MutationObserver(() => { cancelAnimationFrame(vehRaf); vehRaf = requestAnimationFrame(vehPlaceBtn); })
  .observe(document.documentElement, { childList: true, subtree: true });


// ===== Не показывать кнопки заказа, пока страница заказа не прогрузилась =====
const orderGateStyle = document.createElement('style');
orderGateStyle.textContent =
  'html:not([data-tpl-order-ready]) #tpl-wrap[data-page="order"] { display: none !important; }';
(document.head || document.documentElement).appendChild(orderGateStyle);

let ogPath = '', ogSince = 0, ogStart = 0;
setInterval(() => {
  const de = document.documentElement;
  if (location.pathname !== ogPath) {            // перешли на другую страницу, начинаем заново
    ogPath = location.pathname;
    ogSince = 0;
    ogStart = Date.now();
    de.removeAttribute('data-tpl-order-ready');
  }
  if (currentPage() !== 'order') return;

  // заказ считается прогруженным, когда есть ссылка на карту и адреса маршрута
  const loaded = !!findRouteAnchor() && (segmentButtons().length > 0 || !!routeAddrs().from);
  if (loaded) { if (!ogSince) ogSince = Date.now(); } else ogSince = 0;

  const stable = ogSince && Date.now() - ogSince >= 400;   // 0,4 с без пропаданий
  const timeout = Date.now() - ogStart > 8000;             // страховка: через 8 с показать в любом случае
  if (stable || timeout) de.setAttribute('data-tpl-order-ready', '1');
}, 200);

// ===== Кнопки размера кузова (грузовой): S / M / L / XL / XXL =====
const CARGO_SIZES = {
  S:   { length: 170, width: 100, height: 90,  cap: 300 },
  M:   { length: 260, width: 130, height: 150, cap: 700 },
  L:   { length: 380, width: 180, height: 180, cap: 1400 },
  XL:  { length: 400, width: 190, height: 200, cap: 2000 },
  XXL: { length: 500, width: 200, height: 200, cap: 4000 },
};

function fillCargoSize(key) {
  const s = CARGO_SIZES[key];
  const fields = {
    'cargo_hold_dimensions.length': s.length,
    'cargo_hold_dimensions.width': s.width,
    'cargo_hold_dimensions.height': s.height,
    carrying_capacity: s.cap,
  };
  Object.entries(fields).forEach(([n, v]) => {
    const f = document.querySelector(`input[name="${n}"]`);
    if (f && !f.disabled) setValue(f, String(v));
  });
  toast(`Кузов ${key}: ${s.length}×${s.width}×${s.height} см, ${s.cap} кг`);
}

function cargoPlace() {
  const hdr = document.querySelector('button[aria-label$="Параметры грузового отсека"]');
  const host = hdr?.nextElementSibling;
  const ex = document.getElementById('tpl-cargo-sizes');
  if (!hdr || !host) { ex?.remove(); return; }
  if (ex && ex.parentElement === host) return;
  ex?.remove();

  const row = document.createElement('div');
  row.id = 'tpl-cargo-sizes';
  row.style.cssText = 'display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:0 0 12px;';

  const lab = document.createElement('span');
  lab.textContent = 'Размер кузова:';
  lab.style.cssText = `font-size:13px;color:${C.muted};margin-right:4px;`;
  row.appendChild(lab);

  Object.keys(CARGO_SIZES).forEach((k) => {
    const s = CARGO_SIZES[k];
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = k;
    b.title = `${s.length}×${s.width}×${s.height} см, ${s.cap} кг`;
    b.style.cssText = `height:30px;min-width:48px;padding:0 12px;border:1px solid ${C.line};border-radius:8px;background:${C.sec};color:${C.text};font-size:13px;font-family:inherit;font-weight:500;cursor:pointer;transition:background .15s,border-color .15s;`;
    b.onmouseenter = () => { b.style.background = C.secHover; b.style.borderColor = C.muted; };
    b.onmouseleave = () => { b.style.background = C.sec; b.style.borderColor = C.line; };
    b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); fillCargoSize(k); });
    row.appendChild(b);
  });

  host.prepend(row);
}

let cargoRaf = 0;
new MutationObserver(() => { cancelAnimationFrame(cargoRaf); cargoRaf = requestAnimationFrame(cargoPlace); })
  .observe(document.documentElement, { childList: true, subtree: true });
})();
