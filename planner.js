const PLAN_SECTION = '四人規劃台 v1';
const planKinds = ['行前準備', '飯店住宿', '交通接駁', '行程體驗'];
const planStates = ['待決定', '待預訂', '已預訂', '已完成'];
const travelerNames = Object.freeze({ '1': 'Evan', '2': 'Summer', '3': 'Neo', '4': 'Tits' });
const travelerIds = Object.keys(travelerNames);
const planDefaults = [
  ['prep', '行前準備', '確認旅遊日期與出入境文件', '1', '', '四人先確認可出發日期，再核對各自證件。'],
  ['cairo', '飯店住宿', '開羅住宿與兩間雙人房', '2', '1', '比較地點、取消條款與含稅總價。'],
  ['luxor', '飯店住宿', '盧克索住宿與接駁', '2', '7', '確認下船後的入住與隔天清晨接駁。'],
  ['train', '交通接駁', '開羅至亞斯文夜臥火車', '3', '3', '確認車站、班次與兩間雙人包廂。'],
  ['cruise', '交通接駁', '尼羅河遊輪與上下船地點', '3', '5', '對齊靠岸日程、碼頭與住宿晚數。'],
  ['flight', '交通接駁', '盧克索飛開羅與行李額度', '3', '9', '確認四人票價、托運與機場接送。'],
  ['giza', '行程體驗', '金字塔、大埃及博物館與包車', '4', '2', '確認入場時段與停留時間。'],
  ['balloon', '行程體驗', '盧克索熱氣球與備案', '4', '8', '確認集合時間與天候取消條款。']
];
const planElement = id => document.getElementById(id);
let traveler = '';
let plannerMessage = '';
let planExpandedList = false;
let plannerTraveler = '';

function addCalendarDays(date, days = 0) {
  if (!/^[1-9]\d{3}-\d{2}-\d{2}$/.test(date)) return '';
  try {
    if (globalThis.Temporal?.PlainDate) return Temporal.PlainDate.from(date).add({ days }).toString();
    // Use UTC consistently on older browsers. The stored value is a calendar date.
    const [year, month, day] = date.split('-').map(Number);
    const utc = new Date(Date.UTC(year, month - 1, day));
    if (utc.toISOString().slice(0, 10) !== date) return '';
    utc.setUTCDate(utc.getUTCDate() + days);
    return utc.toISOString().slice(0, 10);
  } catch {
    return '';
  }
}

function tripDayDate(start, day) {
  const number = Number(day);
  return Number.isInteger(number) && number > 0 ? addCalendarDays(start, number - 1) : '';
}

function tripDayLabel(start, day) {
  const date = tripDayDate(start, day);
  return date ? 'Day ' + day + ' · ' + Number(date.slice(5, 7)) + '/' + Number(date.slice(8, 10)) : 'Day ' + day;
}

function planState() {
  const dailyPlans = appData.Days.map(d => ['day-' + d.day, '行程體驗', '確認 Day ' + d.day + ' 日程', '4', String(d.day), d.title]);
  const items = new Map([...planDefaults, ...dailyPlans].map(([id, kind, title, owner, day, details]) => [
    id, { id, kind, title, owner, day, details, status: '待決定', revision: 'base' }
  ]));
  const votes = new Map();
  let tripStart = '';
  // The sheet appends a row per edit. Separate vote rows let different travelers confirm independently.
  for (const row of appData.Checklist) {
    if (row.section !== PLAN_SECTION) continue;
    let entry;
    try { entry = JSON.parse(row.note); } catch { continue; }
    if (!entry || !travelerIds.includes(row.owner)) continue;
    if (entry.type === 'trip-date' && addCalendarDays(entry.date)) {
      tripStart = entry.date;
    } else if (entry.type === 'item' && typeof entry.id === 'string' && typeof entry.title === 'string' && planKinds.includes(entry.kind)) {
      const status = entry.status === '待比較' ? '待決定' : entry.status;
      if (planStates.includes(status)) items.set(entry.id, { ...entry, status, revision: row.id, editor: row.owner, updatedAt: entry.at });
    } else if (entry.type === 'vote' && typeof entry.revision === 'string') {
      votes.set(JSON.stringify([entry.id, entry.revision, row.owner]), entry.approved === true);
    }
  }
  const { items: schedule, dayChanges } = itineraryState();
  const revisionFor = item => item.id.startsWith('day-')
    ? JSON.stringify([item.revision, schedule.filter(s => !s.cancelled && String(s.day) === item.day)
      .map(s => [s.id, s.time, s.spot, s.note, ...(s.activeRevision ? [s.activeRevision] : [])])
      .sort((a, b) => String(a[0]).localeCompare(String(b[0]))), ...(dayChanges.has(Number(item.day)) ? [dayChanges.get(Number(item.day))] : [])])
    : item.revision;
  return { items: [...items.values()], names: travelerNames, revisionFor, tripStart,
    approved: (item, id) => votes.get(JSON.stringify([item.id, revisionFor(item), id])) === true };
}

function setOptions(select, values, chosen) {
  select.replaceChildren(...values.map(([value, title]) => new Option(title, value)));
  select.value = chosen;
}

function planButton(title, action, style = 'icon-btn') {
  const button = node('button', style, title);
  button.type = 'button';
  button.addEventListener('click', action);
  return button;
}

function renderPlanner() {
  const { items, names, approved, revisionFor } = planState();
  planElement('planMemberSummary').textContent = traveler ? plainText(names[traveler]) : '選擇身分';
  setOptions(planElement('planMember'), [['', '選擇旅伴'], ...travelerIds.map(id => [id, names[id]])], traveler);
  const scopeSelect = planElement('planScope');
  if (plannerTraveler !== traveler) {
    scopeSelect.value = traveler ? 'mine' : 'all';
    planExpandedList = false;
    plannerTraveler = traveler;
  }
  const summary = traveler ? [
    ['我負責', items.filter(item => item.owner === traveler && item.status !== '已完成').length + ' 項', 'mine'],
    ['待我確認', items.filter(item => !approved(item, traveler)).length + ' 項', 'pending']
  ] : [['規劃事項', items.length + ' 項', 'all']];
  planElement('planSummary').replaceChildren(...summary.map(([label, value, scope]) => {
    const card = planButton(label, () => {
      scopeSelect.value = scope;
      planExpandedList = false;
      renderPlanner();
      scopeSelect.focus();
    }, 'card plan-meta plan-summary-button');
    card.append(node('strong', '', value));
    return card;
  }));
  const kind = planElement('planKind').value;
  const scope = scopeSelect.value;
  const visible = items.filter(item => (!kind || item.kind === kind) &&
    (scope === 'all' || (traveler && (scope === 'mine' ? item.owner === traveler && item.status !== '已完成' : !approved(item, traveler)))))
    .sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999'));
  const list = planElement('planList');
  const openItems = new Set([...list.querySelectorAll('details[open]')].map(detail => detail.dataset.planId));
  const displayed = planExpandedList ? visible : visible.slice(0, 5);
  list.replaceChildren(...displayed.map(item => {
    const card = node('details', 'plan-card');
    card.dataset.planId = item.id;
    card.open = openItems.has(item.id);
    const summary = node('summary', 'plan-card-summary');
    const title = node('div', 'plan-row-title');
    title.append(node('span', 'plan-row-kind', item.kind), node('h3', '', item.title));
    const count = travelerIds.filter(id => approved(item, id)).length;
    const state = node('span', 'plan-row-status', item.id.startsWith('day-') ? (count === 4 ? '已確認' : count + '/4') : item.status);
    if (item.due) state.append(node('small', 'plan-due', '期限 ' + item.due));
    summary.append(title, state);
    const body = node('div', 'plan-card-body');
    const dates = [item.startDate, item.endDate].filter(Boolean).join(' 至 ');
    const details = [item.day && 'Day ' + item.day, dates, item.due && '期限 ' + item.due, item.amount && item.currency + ' ' + item.amount].filter(Boolean);
    body.append(node('p', 'plan-meta', [item.status, '負責人 ' + (names[item.owner] || '待認領'), ...details].join(' · ')));
    if (item.details) body.append(node('p', 'plan-copy', item.details));
    if (item.editor) body.append(node('p', 'plan-meta', '最近編輯 ' + names[item.editor]));
    const votes = node('div', 'plan-votes');
    for (const id of travelerIds) votes.append(node('span', approved(item, id) ? 'approved' : '', names[id] + (approved(item, id) ? ' · 已確認' : ' · 待確認')));
    const actions = node('div', 'plan-actions');
    actions.append(planButton('編輯', () => editPlan(item)));
    const linkUrl = safePlanLink(item.link);
    if (linkUrl) {
      const link = node('a', 'mini-btn', '查看方案');
      link.href = linkUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      actions.append(link);
    }
    if (traveler) {
      const myVote = approved(item, traveler);
      actions.append(planButton(myVote ? '撤回我的確認' : '確認這個版本',
        () => savePlanEvent({ type: 'vote', id: item.id, revision: revisionFor(item), approved: !myVote })));
    }
    if (item.day && appData.Days.some(day => String(day.day) === item.day)) {
      actions.append(planButton('看當日行程', () => { selectSchedDay(item.day); switchTab('schedule'); }));
    }
    body.append(votes, actions);
    card.append(summary, body);
    return card;
  }));
  if (!visible.length) list.append(node('p', 'plan-copy', traveler || scope === 'all' ? '這個篩選目前沒有事項。' : '請先選擇你的旅伴身分。'));
  const more = planElement('planMore');
  more.hidden = visible.length <= 5;
  more.textContent = planExpandedList ? '收起其餘事項' : '查看其餘 ' + (visible.length - 5) + ' 項';
  planElement('planMessage').textContent = plannerMessage;
}

function requireTraveler() {
  if (traveler) return true;
  plannerMessage = '請先選擇你的旅伴身分。';
  renderPlanner();
  planElement('planMember').closest('details').open = true;
  planElement('planMember').focus();
  return false;
}

let planWriting = false;
async function savePlanEvent(event) {
  if (!requireTraveler() || planWriting) return;
  planWriting = true;
  plannerMessage = '正在同步變更…';
  const record = {
    id: 'P' + crypto.randomUUID(), section: PLAN_SECTION, category: '規劃' + event.type,
    item: '四人規劃紀錄', owner: traveler, checked: false,
    note: JSON.stringify({ ...event, at: new Date().toISOString() })
  };
  appData.Checklist.push(record);
  renderPlanner();
  if (event.type === 'trip-date' || event.type === 'vote') renderSchedule();
  try {
    await pushToGas({ action: 'append', tab: 'Checklist', record });
    const saved = !pendingWrites.some(entry => entry.payload.record?.id === record.id);
    plannerMessage = saved ? '已同步，旅伴重新整理即可看到。' : '已保留在本機，等待雲端確認。';
  } finally {
    planWriting = false;
    renderPlanner();
    renderBudget();
  }
}

function openTripDates() {
  const box = planElement('modalContent');
  box.innerHTML = `<h3 id="tripDateTitle">設定行程日期</h3>
    <form method="post" aria-labelledby="tripDateTitle">
      <div class="form-group"><label for="tripDateInput">Day 1 的日期</label><input id="tripDateInput" name="date" type="date" required></div>
      <p class="plan-copy">請填第一天行程的日期。後續日期會依序計算，已記帳目的原日期會保留。</p>
      <div class="form-group" id="tripDateMemberField"><label for="tripDateMember">我的身分</label><select id="tripDateMember" name="member" required></select></div>
      <div class="modal-actions"><button class="icon-btn" type="button">取消</button><button class="add-btn" type="submit">儲存日期</button></div>
    </form>`;
  const form = box.querySelector('form');
  form.elements.date.value = planState().tripStart;
  setOptions(form.elements.member, [['', '選擇旅伴'], ...travelerIds.map(id => [id, travelerNames[id]])], traveler);
  planElement('tripDateMemberField').hidden = Boolean(traveler);
  form.querySelector('button[type="button"]').onclick = closeModal;
  form.onsubmit = event => {
    event.preventDefault();
    if (planWriting || !addCalendarDays(form.elements.date.value)) return;
    if (!traveler) {
      traveler = form.elements.member.value;
      writeStorage('egypt_traveler', traveler);
    }
    const date = form.elements.date.value;
    closeModal();
    if (date !== planState().tripStart) void savePlanEvent({ type: 'trip-date', date });
  };
  showModal();
}

function safePlanLink(value) {
  if (!value) return '';
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' && !url.username && !url.password) return url.href;
  } catch { /* An incomplete or invalid URL is not a link. */ }
  return '';
}

function editPlan(item) {
  if (!requireTraveler()) return;
  const original = item?.revision;
  const box = planElement('modalContent');
  box.innerHTML = `
    <h3 id="plannerEditTitle">編輯規劃</h3>
    <form method="post" aria-labelledby="plannerEditTitle">
      <div class="form-group"><label for="p_title">事項名稱（必填）</label><input id="p_title" name="title" required maxlength="100"></div>
      <div class="plan-form-grid">
        <div class="form-group"><label for="p_kind">類別</label><select id="p_kind" name="kind"></select></div>
        <div class="form-group"><label for="p_owner">負責人</label><select id="p_owner" name="owner"></select></div>
        <div class="form-group"><label for="p_status">進度</label><select id="p_status" name="status"></select></div>
        <div class="form-group"><label for="p_day">行程日</label><select id="p_day" name="day"></select></div>
        <div class="form-group"><label for="p_start">日期或入住日</label><input id="p_start" name="startDate" type="date"></div>
        <div class="form-group"><label for="p_end">退房或結束日</label><input id="p_end" name="endDate" type="date"></div>
        <div class="form-group"><label for="p_due">確認或取消期限</label><input id="p_due" name="due" type="date"></div>
        <div class="form-group"><label for="p_currency">報價幣別</label><select id="p_currency" name="currency"><option>TWD</option><option>USD</option><option>EGP</option></select></div>
      </div>
      <div class="form-group"><label for="p_amount">四人總報價</label><input id="p_amount" name="amount" type="number" min="0" max="100000000" step="0.01"></div>
      <div class="form-group"><label for="p_link">公開方案連結（HTTPS）</label><input id="p_link" name="link" type="url" maxlength="500"></div>
      <div class="form-group"><label for="p_details">地點、班次、候選方案與取消條款</label><textarea id="p_details" name="details" rows="3" maxlength="1200"></textarea></div>
      <p class="plan-meta">編輯後，四位旅伴需重新確認這個版本。</p>
      <p class="plan-status" role="status"></p>
      <div class="modal-actions"><button type="button" class="icon-btn">取消</button><button class="add-btn" type="submit">儲存規劃</button></div>
    </form>`;
  const form = box.querySelector('form');
  const names = planState().names;
  setOptions(form.elements.kind, planKinds.map(value => [value, value]), item?.kind || planKinds[0]);
  setOptions(form.elements.status, planStates.map(value => [value, value]), item?.status || planStates[0]);
  setOptions(form.elements.owner, [['', '待認領'], ...travelerIds.map(id => [id, names[id]])], item?.owner ?? traveler);
  setOptions(form.elements.day, [['', '未指定'], ...appData.Days.map(d => [String(d.day), 'Day ' + d.day])], item?.day || '');
  for (const name of ['title', 'due', 'amount', 'details', 'currency', 'startDate', 'endDate', 'link']) {
    if (item?.[name] != null) form.elements[name].value = item[name];
  }
  form.querySelector('button[type=button]').addEventListener('click', closeModal);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (planWriting) return;
    const values = Object.fromEntries(new FormData(form));
    values.title = values.title.trim();
    const status = form.querySelector('[role=status]');
    if (!values.title) { status.textContent = '請輸入事項名稱。'; return; }
    if (values.link && !safePlanLink(values.link)) { status.textContent = '請填寫有效的 HTTPS 方案網址。'; return; }
    if (values.startDate && values.endDate && values.endDate < values.startDate) {
      status.textContent = '結束日期不可早於開始日期。'; return;
    }
    if (item && planState().items.find(plan => plan.id === item.id)?.revision !== original) {
      status.textContent = '旅伴已更新此事項。請關閉後查看最新版再編輯。';
      return;
    }
    closeModal();
    await savePlanEvent({ ...values, type: 'item', id: item?.id || crypto.randomUUID() });
  });
  showModal();
}

function initPlanner() {
  const saved = readStorage('egypt_traveler');
  if (travelerIds.includes(saved)) traveler = saved;
  const member = planElement('planMember');
  member.addEventListener('change', () => {
    traveler = member.value;
    writeStorage('egypt_traveler', traveler);
    plannerMessage = '';
    renderPlanner();
    renderBudget();
  });
  setOptions(planElement('planKind'), [['', '全部類別'], ...planKinds.map(kind => [kind, kind])], '');
  for (const id of ['planKind', 'planScope']) planElement(id).addEventListener('change', () => {
    planExpandedList = false;
    renderPlanner();
  });
  planElement('planMore').addEventListener('click', () => {
    planExpandedList = !planExpandedList;
    renderPlanner();
  });
  planElement('planAdd').addEventListener('click', () => editPlan());
}

function expensePeople(value) {
  if (value === '全員4人') return travelerIds;
  return [...new Set(String(value).split('|').filter(id => travelerIds.includes(id)))];
}
