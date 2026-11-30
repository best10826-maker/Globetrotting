function checklistProgress() {
  const personal = new Map();
  const team = new Map();
  const owners = new Map();
  for (const row of appData.Checklist) {
    if (row.section !== PLAN_SECTION || !travelerIds.includes(row.owner)) continue;
    let event;
    try { event = JSON.parse(row.note); } catch { continue; }
    if (!event || typeof event.itemId !== 'string') continue;
    if (event.type === 'personal-check') personal.set(JSON.stringify([event.itemId, row.owner]), event.checked === true);
    if (event.type === 'team-check') team.set(event.itemId, event.checked === true);
    if (event.type === 'team-owner' && (event.assignee === '' || travelerIds.includes(event.assignee))) owners.set(event.itemId, event.assignee);
  }
  return { personal, team, owners };
}

function changeChecklist(event) {
  if (!traveler) return;
  const record = { id: 'P' + crypto.randomUUID(), section: PLAN_SECTION, category: '清單更新',
    item: '四人清單紀錄', owner: traveler, checked: false, note: JSON.stringify(event) };
  appData.Checklist.push(record);
  void pushToGas({ action: 'append', tab: 'Checklist', record });
  renderChecklist();
}

function pickChecklistOwner(item, assigned) {
  if (!traveler) return;
  const box = document.getElementById('modalContent');
  box.innerHTML = `<h3 id="assignChecklistTitle">指派共用事項</h3>
    <form method="post" aria-labelledby="assignChecklistTitle">
      <p class="plan-copy" id="assignedChecklistItem"></p>
      <div class="form-group"><label for="assignChecklistOwner">負責人</label><select id="assignChecklistOwner" name="owner"></select></div>
      <div class="modal-actions"><button class="icon-btn" type="button" onclick="closeModal()">取消</button><button class="add-btn" type="submit">儲存負責人</button></div>
    </form>`;
  document.getElementById('assignedChecklistItem').textContent = item.item;
  const form = box.querySelector('form');
  setOptions(form.elements.owner, [['', '未指派'], ...travelerIds.map(id => [id, travelerNames[id]])], assigned);
  form.onsubmit = event => {
    event.preventDefault();
    closeModal();
    changeChecklist({ type: 'team-owner', itemId: item.id, assignee: form.elements.owner.value });
  };
  showModal();
}

function renderChecklist() {
  const member = document.getElementById('checklistMember');
  setOptions(member, [['', '選擇旅伴'], ...travelerIds.map(id => [id, travelerNames[id]])], traveler);
  const { personal, team, owners } = checklistProgress();
  const renderRow = (item, mine) => {
    const key = JSON.stringify([item.id, traveler]);
    const checked = mine ? personal.get(key) === true : (team.get(item.id) ?? item.checked);
    const entry = node('div', 'checklist-entry');
    const row = node('label', 'chk-item' + (checked ? ' done' : ''));
    const toggle = node('input');
    toggle.type = 'checkbox';
    toggle.checked = checked;
    toggle.disabled = !traveler;
    toggle.addEventListener('change', () => changeChecklist({ type: mine ? 'personal-check' : 'team-check',
      itemId: item.id, checked: toggle.checked }));
    const details = node('div');
    const fallback = travelerIds.find(id => id === item.owner || travelerNames[id] === item.owner) || '';
    const owner = owners.get(item.id) ?? fallback;
    details.append(node('div', 'chk-title', item.item));
    if (!mine && owner) details.append(node('p', 'chk-note', '負責人 ' + travelerNames[owner]));
    if (item.note) details.append(node('p', 'chk-note', item.note));
    row.append(toggle, details);
    entry.append(row);
    if (!mine && traveler) entry.append(planButton(owner ? '改指派' : '指派', () => pickChecklistOwner(item, owner), 'ledger-action'));
    return entry;
  };
  const items = appData.Checklist.filter(item => item.section !== PLAN_SECTION);
  const isPersonal = item => item.owner === '個人' || item.owner.startsWith('個人:');
  const mine = items.filter(item => item.owner === '個人' || (traveler && item.owner === '個人:' + traveler));
  const teamItems = items.filter(item => !isPersonal(item));
  document.getElementById('checklistHint').textContent = traveler ? '' : '選擇身分後即可勾選或指派。';
  document.getElementById('packingList').replaceChildren(...mine.map(item => renderRow(item, true)));
  document.getElementById('noticeList').replaceChildren(...teamItems.map(item => renderRow(item, false)));
}

function initChecklist() {
  document.getElementById('checklistMember').onchange = event => {
    traveler = event.target.value;
    writeStorage('egypt_traveler', traveler);
    renderChecklist();
    renderPlanner();
    renderBudget();
  };
}

const RATE_KEY = 'egypt_rate_settings_v1';
const rateDateFormat = new Intl.DateTimeFormat('zh-TW', { year: 'numeric', month: 'numeric', day: 'numeric' });
let lastCurrencySource = '';

function renderRateDate(date) {
  const timestamp = date ? Date.parse(date) : NaN;
  const label = Number.isFinite(timestamp) ? '手動設定於 ' + rateDateFormat.format(timestamp) : '預設參考匯率';
  document.getElementById('rateUpdated').textContent = label;
  document.getElementById('toolsRateUpdated').textContent = label;
}

function initTripTools() {
  let saved;
  try { saved = JSON.parse(readStorage(RATE_KEY) || 'null'); } catch { /* Old settings may be incomplete. */ }
  if (saved?.rates) {
    for (const [currency, id] of [['USD','rateUsd'], ['EGP','rateEgp']]) {
      if (Number.isFinite(saved.rates[currency]) && saved.rates[currency] > 0) document.getElementById(id).value = saved.rates[currency];
    }
  }
  renderRateDate(saved?.date);
}

function saveTripRates() {
  const date = new Date().toISOString();
  writeStorage(RATE_KEY, JSON.stringify({ rates: getRates(), date }));
  renderRateDate(date);
  renderBudget();
  if (lastCurrencySource) convertCurrency(lastCurrencySource);
}

function renderTravelTools() {
  const list = document.getElementById('toolAddresses');
  document.getElementById('toolAddressTitle').textContent = tripDayLabel(planState().tripStart, selectedSchedDay) + ' 地址大字卡';
  const visits = itineraryState().items.filter(item => item.day === selectedSchedDay && !item.cancelled && (item.addressAr || item.address));
  list.replaceChildren(...visits.map(item => planButton(item.spot, () => {
    const box = document.getElementById('modalContent');
    const address = node('p', 'showable-address', item.addressAr || item.address);
    if (item.addressAr) { address.lang = 'ar'; address.dir = 'rtl'; }
    const actions = node('div', 'modal-actions');
    actions.append(planButton('關閉', closeModal));
    box.replaceChildren(node('h3', '', item.spot), address, actions);
    showModal();
  })));
  if (!visits.length) list.append(node('p', 'plan-copy', '這天還沒有行程地址。可在當日行程的「地址與電話」新增。'));
}
