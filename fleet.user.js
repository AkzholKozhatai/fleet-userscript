
// ==UserScript==
// @name         Fleet: обращение в поддержку по шаблону
// @namespace    https://github.com/AkzholKozhatai/fleet-userscript
// @version      1.0.0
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
    { id: 'client_cancel', page: 'order', topic: 'orders', sub: 'complaint', title: 'Отмена заказа клиентом',
      text: 'Здравствуйте! Водитель преодолел большое расстояние до места подачи, однако по его прибытии клиент отменил заказ. Просим проверить ситуацию и принять меры в отношении клиента. Спасибо!' },
    { id: 'complete_order', page: 'order', topic: 'orders', sub: 'completing', title: 'Завершение заказа',
      text: 'Здравствуйте! Водитель уже передал заказ клиенту, и клиент получил его. Просим завершить заказ. Спасибо!' },
    { id: 'client_unreachable', page: 'order', topic: 'orders', sub: 'completing', title: 'Клиент вне связи (доставка)',
      text: 'Здравствуйте! Клиент не выходит на связь, водитель уже ожидает на месте. Самостоятельно отменить заказ водитель не может. Просим отменить заказ со стороны сервиса. Спасибо!' },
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

  function selectButton(labelText) {
    const lab = [...document.querySelectorAll('label')]
      .find((l) => l.id && l.textContent.trim() === labelText);
    return lab && document.querySelector(`button[aria-labelledby~="${CSS.escape(lab.id)}"]`);
  }

  async function pick(label, o) {
    const btn = await need(() => selectButton(label), `список «${label}»`);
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
    document.querySelectorAll('[class*="OrderRoute_route"]').forEach((r) => {
      const sp = [...r.querySelectorAll(':scope > span')];
      if (sp.length < 3) return;
      const label = sp[sp.length - 1].textContent, addr = sp[sp.length - 2].textContent.trim();
      if (/Откуда/.test(label)) out.from = addr;
      else if (/Куда/.test(label)) out.to = addr;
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
    return /^\/orders\/[^/]+/.test(path) ? 'order' : null;
  };

  function toggleMenu(anchor, page) {
    const old = document.getElementById('tpl-menu');
    if (old) return old.remove();
    const r = anchor.getBoundingClientRect();
    const m = document.createElement('div');
    m.id = 'tpl-menu';
    m.style.cssText = `position:fixed;z-index:100000;top:${r.bottom + 6}px;left:${Math.min(r.left, innerWidth - 270)}px;background:${C.panel};border:1px solid ${C.line};border-radius:16px;box-shadow:0 8px 24px rgba(0,0,0,.3);padding:6px;min-width:250px;`;
    TEMPLATES.filter((t) => t.page === page).forEach((t) => {
      const i = document.createElement('div');
      i.textContent = t.title;
      i.style.cssText = `padding:9px 12px;cursor:pointer;border-radius:10px;color:${C.text};font-size:14px;font-family:inherit;`;
      i.onmouseenter = () => (i.style.background = C.sec);
      i.onmouseleave = () => (i.style.background = '');
      i.onclick = () => { m.remove(); page === 'order' ? runOrder(t) : openSupport(t); };
      m.appendChild(i);
    });
    document.body.appendChild(m);
    setTimeout(() => document.addEventListener('click', () => m.remove(), { once: true }), 0);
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

  function makeWrap(page) {
    const wrap = document.createElement('div');
    wrap.id = 'tpl-wrap';
    wrap.dataset.page = page;
    wrap.style.cssText = 'display:flex;gap:8px;align-items:center;flex-wrap:wrap;';
    wrap.appendChild(makeButton('Обращение по шаблону ▾', (b) => toggleMenu(b, page)));
    wrap.appendChild(page === 'order'
      ? makeButton('Обращение по заказу', () => openSearch('order'))
      : makeButton('Обращение по водителю', () => openSearch('driver')));
    if (page === 'order') wrap.appendChild(makeButton('Копировать адреса', copyOrderAddresses));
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

  setInterval(() => { applyShown(); placeToggle(); placeButton(); placeCopy(); placeSegCopy(); }, 700);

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
    const t = TEMPLATES.find((x) => x.id === p.get('fleetTpl'));
    if (!t) return null;
    history.replaceState(null, '', location.pathname + location.search);
    return { t, val: p.get('val') || '', car: p.get('car') || '' };
  })();
  if (PENDING) {
    (PENDING.kind ? runFind(PENDING.kind, PENDING.find) : runSupport(PENDING))
      .catch((e) => alert('Шаблон: ' + e.message));
  }
})();
