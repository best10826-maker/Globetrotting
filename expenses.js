const EXPENSE_NOTE_PREFIX = '旅誌記帳 v1 ';
const expenseCategories = ['住宿', '交通', '餐飲', '門票與活動', '購物', '小費', '其他'];
let expenseView = 'estimates';
let remoteExpenses = [];
let inboxUrl = '';

function localExpenseDate() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function expenseDetails(expense) {
  const note = expense.note || '';
  if (!note.startsWith(EXPENSE_NOTE_PREFIX)) return { note };
  try {
    const details = JSON.parse(note.slice(EXPENSE_NOTE_PREFIX.length));
    if (details && typeof details === 'object') return details;
  } catch { /* Leave older or manually edited notes readable. */ }
  return { note };
}

function actualExpense(expense) {
  return expense.phase !== '行前預算' && !/^E0[89]$/.test(expense.id);
}

function twdMoney(value) { return 'NT$ ' + value.toLocaleString('zh-TW'); }

function expenseDateKey(details) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(details.date)) return details.date;
  return 'undated';
}

function expenseDateLabel(key) {
  return key === 'undated' ? '未標日期' : key;
}

function recordExpenseInbox(url, records) {
  inboxUrl = url;
  remoteExpenses = records.filter(expense => actualExpense(expense) && expenseDetails(expense).createdAt);
}

function renderExpenseInbox(names) {
  const seenKey = 'egypt_expenses_seen:' + inboxUrl;
  let seen;
  try { seen = new Set(JSON.parse(readStorage(seenKey) || '[]')); } catch { seen = new Set(); }
  const unread = remoteExpenses.filter(expense => !seen.has(expense.id) && expenseDetails(expense).author !== traveler)
    .sort((a, b) => String(expenseDetails(b).createdAt).localeCompare(String(expenseDetails(a).createdAt)));
  document.getElementById('expenseUnread').textContent = unread.length ? unread.length + ' 筆未讀' : '';
  const badge = document.getElementById('budgetNavUnread');
  badge.hidden = !unread.length;
  badge.textContent = unread.length ? String(unread.length) : '';
  if (unread.length) badge.setAttribute('aria-label', unread.length + ' 筆未讀支出');
  const updates = document.getElementById('expenseUpdates');
  updates.replaceChildren(...unread.map(expense => {
    const details = expenseDetails(expense);
    const row = node('div', 'exp-row');
    row.append(node('div', 'exp-title', expense.item + ' · ' + (names[details.author] || '旅伴')),
      node('span', 'exp-meta', details.date || expenseDateLabel(expenseDateKey(details))),
      node('strong', 'exp-twd', expense.amount + ' ' + expense.currency));
    return row;
  }));
  if (!unread.length) updates.append(node('p', 'plan-copy', '目前沒有新的旅伴支出。'));
  const button = document.getElementById('expenseRead');
  button.hidden = !unread.length;
  button.onclick = () => {
    unread.forEach(expense => seen.add(expense.id));
    writeStorage(seenKey, JSON.stringify([...seen]));
    renderExpenseInbox(names);
  };
}

function budgetRow(row, label) {
  const { expense, details, twd, pending } = row;
  const element = node('div', 'ledger-row');
  const main = node('div');
  main.append(node('div', 'exp-title', expense.item));
  const meta = [label, expenseCategories.includes(expense.category) && expense.category, pending && '待同步'].filter(Boolean).join(' · ');
  if (meta) main.append(node('div', 'exp-meta', meta));
  if (details.note) {
    const note = node('details', 'ledger-note');
    note.append(node('summary', '', '備註'), node('p', 'exp-meta', details.note));
    main.append(note);
  }
  const amount = node('div', 'ledger-amount', expense.currency === 'TWD' ? twdMoney(twd)
    : expense.currency + ' ' + expense.amount.toLocaleString('zh-TW'));
  if (expense.currency !== 'TWD') amount.append(node('div', 'exp-meta', '約 ' + twdMoney(twd)));
  element.append(main, amount);
  return element;
}

function renderBudget() {
  const rates = { TWD: 1, ...getRates() };
  const { names, tripStart } = planState();
  const byId = id => document.getElementById(id);
  const personal = expenseView === 'personal';
  const showAll = byId('budgetShowAll').checked || !traveler;
  const member = byId('budgetMember');
  const options = [['', '選擇旅伴'], ...travelerIds.map(id => [id, names[id]])];
  const signature = JSON.stringify(options);
  if (member.dataset.options !== signature) {
    setOptions(member, options, traveler);
    member.dataset.options = signature;
  } else member.value = traveler;

  byId('budgetAdd').textContent = personal ? '記一筆' : '新增預算';
  byId('budgetScopeLabel').hidden = personal || !traveler;
  byId('budgetShared').hidden = !personal || !traveler;
  byId('budgetDayFilter').hidden = !personal || !traveler;
  const pendingIds = new Set(pendingWrites.filter(entry => entry.url === GAS_URL && entry.payload.tab === 'Expenses')
    .map(entry => entry.payload.record?.id));
  const rows = appData.Expenses.map(expense => {
    const details = expenseDetails(expense);
    const actual = actualExpense(expense);
    const rate = Number(details.rate || expense.rate_to_twd);
    const twd = Math.round(expense.amount * (actual && rate > 0 ? rate : rates[expense.currency]));
    const owner = details.owner || details.author;
    return { expense, details, actual, twd, owner, pending: pendingIds.has(expense.id) };
  });
  const list = byId('expenseList');
  list.replaceChildren();

  if (personal) {
    const paid = rows.filter(row => traveler && row.actual && row.expense.payer === traveler);
    const dates = new Map(appData.Days.map(day => [tripDayDate(tripStart, day.day), tripDayLabel(tripStart, day.day)]));
    const dateLabel = date => dates.get(date) || expenseDateLabel(date);
    const today = localExpenseDate();
    const filter = byId('budgetDay');
    const recorded = [...new Set(paid.map(row => expenseDateKey(row.details)))].filter(date => date !== today).sort().reverse();
    const options = [['all', '所有日期'], [today, '今天' + (dates.has(today) ? ' · ' + dates.get(today) : '')],
      ...recorded.map(date => [date, dateLabel(date)])];
    const chosen = options.some(([value]) => value === filter.value) ? filter.value : 'all';
    const optionSignature = JSON.stringify(options);
    if (filter.dataset.options !== optionSignature) {
      setOptions(filter, options, chosen);
      filter.dataset.options = optionSignature;
    }
    const visible = chosen === 'all' ? paid : paid.filter(row => expenseDateKey(row.details) === chosen);
    byId('expenseListTitle').textContent = chosen === 'all' ? '我已付款' : '所選日期已付款';
    byId('budgetTotal').textContent = traveler ? twdMoney(visible.reduce((sum, row) => sum + row.twd, 0)) : '—';
    const groups = new Map();
    visible.sort((a, b) => String(b.details.date || '').localeCompare(String(a.details.date || '')) ||
      String(b.details.createdAt || '').localeCompare(String(a.details.createdAt || '')));
    for (const row of visible) {
      const date = expenseDateKey(row.details);
      if (!groups.has(date)) groups.set(date, []);
      groups.get(date).push(row);
    }
    for (const [date, entries] of groups) {
      const section = node('section', 'ledger-section');
      const heading = node('div', 'ledger-date');
      heading.append(node('h4', '', date === today ? '今天 · ' + dateLabel(date) : dateLabel(date)),
        node('span', '', twdMoney(entries.reduce((sum, row) => sum + row.twd, 0))));
      section.append(heading, ...entries.map(row => budgetRow(row, row.details.day ? 'Day ' + row.details.day : '')));
      list.append(section);
    }
    if (!visible.length) list.append(node('p', 'ledger-empty', !traveler ? '選擇旅伴身分後，即可查看自己的花費。'
      : chosen === 'all' ? '還沒有自己的支出。' : '這天沒有你的支出。'));
    renderSharedExpenses(rows.filter(row => row.actual), names);
  } else {
    const estimates = rows.filter(row => !row.actual && (showAll || row.owner === traveler));
    const paidByEstimate = new Map();
    for (const row of rows) {
      if (!row.actual || !row.details.estimateId) continue;
      paidByEstimate.set(row.details.estimateId, (paidByEstimate.get(row.details.estimateId) || 0) + row.twd);
    }
    byId('expenseListTitle').textContent = showAll ? '全團預估' : '我負責的預算';
    byId('budgetTotal').textContent = twdMoney(estimates.reduce((sum, row) => sum + row.twd, 0));
    const section = node('div', 'ledger-section');
    estimates.reverse().forEach(row => {
      const paid = paidByEstimate.get(row.expense.id);
      const difference = (paid ?? 0) - row.twd;
      const label = [showAll && (names[row.owner] || '未指定負責人'), paid != null && ('實支 ' + twdMoney(paid) + ' · ' +
        (difference === 0 ? '符合預估' : (difference > 0 ? '超出 ' : '低於 ') + twdMoney(Math.abs(difference))))].filter(Boolean).join(' · ');
      const entry = budgetRow(row, label);
      entry.firstElementChild.append(planButton(paid == null ? '記實支' : '再記實支',
        () => openBudgetEntry(row.expense), 'ledger-action'));
      section.append(entry);
    });
    list.append(section);
    if (!estimates.length) list.append(node('p', 'ledger-empty', '還沒有負責的預算項目。'));
  }
  renderExpenseInbox(names);
}

function renderSharedExpenses(rows, names) {
  const summary = document.getElementById('splitSummary');
  const balances = new Map(travelerIds.map(id => [id, 0]));
  let owes = 0;
  let paid = 0;
  let share = 0;
  let excluded = 0;
  const entries = [];
  for (const row of rows) {
    const people = expensePeople(row.expense.split_among);
    if (!people.length || (people.length === 1 && people[0] === row.expense.payer)) continue;
    const payer = row.expense.payer;
    const shareFor = index => Math.floor(row.twd / people.length) + (index < row.twd % people.length ? 1 : 0);
    if (!row.pending && balances.has(payer)) {
      balances.set(payer, balances.get(payer) + row.twd);
      people.forEach((id, index) => balances.set(id, balances.get(id) - shareFor(index)));
    } else if (payer !== '公費') excluded++;
    const index = people.indexOf(traveler);
    const myShare = index < 0 ? 0 : shareFor(index);
    if (index < 0 && row.expense.payer !== traveler) continue;
    share += myShare;
    if (row.expense.payer === traveler) paid += row.twd;
    if (row.expense.payer !== '公費') owes += myShare;
    entries.push(budgetRow(row, '我分攤 ' + twdMoney(myShare) + ' · 墊付 ' + (names[row.expense.payer] || row.expense.payer)));
  }
  const net = paid - owes;
  const transfers = suggestTransfers(balances);
  const heading = node('h4', '', '轉帳建議');
  const list = node('ul', 'settlement-list');
  for (const { from, to, amount } of transfers) {
    const item = node('li', 'ledger-row');
    item.append(node('span', '', names[from] + ' 付給 ' + names[to]), node('strong', 'ledger-amount', twdMoney(amount)));
    list.append(item);
  }
  const status = node('p', 'plan-copy', '以已同步的旅伴墊付計算。公費另計。'
    + (excluded ? ' 另有 ' + excluded + ' 筆待同步或未指定旅伴墊付。' : ''));
  const detail = node('details', 'budget-form-extra');
  detail.open = Boolean(summary.querySelector('details[open]'));
  detail.append(node('summary', '', '我的分攤明細'), node('p', 'plan-copy', '共同分攤 ' + twdMoney(share)
    + ' · 已墊付 ' + twdMoney(paid) + ' · ' + (net >= 0 ? '應收 ' : '應補 ') + twdMoney(Math.abs(net))), ...entries);
  summary.replaceChildren(heading, transfers.length ? list : node('p', 'plan-copy', '目前沒有需要互相轉帳的款項。'), status, detail);
}

function suggestTransfers(balances) {
  const debtors = [];
  const creditors = [];
  for (const [id, balance] of balances) {
    if (balance < 0) debtors.push({ id, amount: -balance });
    if (balance > 0) creditors.push({ id, amount: balance });
  }
  const transfers = [];
  while (debtors.length && creditors.length) {
    debtors.sort((a, b) => b.amount - a.amount);
    creditors.sort((a, b) => b.amount - a.amount);
    // Clear exact matches first, so a balanced pair can settle independently.
    const exact = debtors.find(debtor => creditors.some(creditor => debtor.amount === creditor.amount));
    const debtor = exact || debtors[0];
    const creditor = exact ? creditors.find(entry => entry.amount === exact.amount) : creditors[0];
    const amount = Math.min(debtor.amount, creditor.amount);
    transfers.push({ from: debtor.id, to: creditor.id, amount });
    debtor.amount -= amount;
    creditor.amount -= amount;
    if (!debtor.amount) debtors.splice(debtors.indexOf(debtor), 1);
    if (!creditor.amount) creditors.splice(creditors.indexOf(creditor), 1);
  }
  return transfers;
}

function openBudgetEntry(sourceEstimate = null) {
  const estimate = !sourceEstimate && expenseView === 'estimates';
  const title = estimate ? '新增預算' : sourceEstimate ? '登記預算實支' : '記一筆花費';
  const box = document.getElementById('modalContent');
  box.innerHTML = `<h3 id="budgetEntryTitle">${title}</h3>
    <form method="post" aria-labelledby="budgetEntryTitle">
      <div class="form-group"><label for="e_item">項目</label><input id="e_item" name="item" required maxlength="120"></div>
      <div class="plan-form-grid">
        <div class="form-group"><label for="e_amt">${estimate ? '預估金額' : '金額'}</label><input id="e_amt" name="amount" type="number" inputmode="decimal" min="0.01" max="100000000" step="0.01" required></div>
        <div class="form-group"><label for="e_cur">幣別</label><select id="e_cur" name="currency"><option>TWD</option><option>EGP</option><option>USD</option></select></div>
      </div>
      ${estimate ? '<div class="form-group"><label for="e_member">負責人</label><select id="e_member" name="member" required></select></div>' :
        '<div class="plan-form-grid"><div class="form-group"><label for="e_date">日期</label><input id="e_date" name="date" type="date" required></div><div class="form-group"><label for="e_day">行程日</label><select id="e_day" name="day" aria-describedby="expenseDayHelp"></select></div></div><div id="expenseDayHelp" class="budget-date-help"></div><div class="form-group" id="expenseMemberField"><label for="e_member">付款人</label><select id="e_member" name="member" required></select></div>'}
      <details class="budget-form-extra"><summary>${estimate ? '分類與備註' : '分類、分攤與備註'}</summary>
        <div class="form-group"><label for="e_category">分類（選填）</label><select id="e_category" name="category"></select></div>
        ${estimate ? '' : '<fieldset id="splitPeople"><legend>一起分攤的旅伴</legend><button id="splitAll" class="icon-btn" type="button">四人均分</button></fieldset>'}
        <div class="form-group"><label for="e_note">備註</label><input id="e_note" name="note" maxlength="500"></div>
      </details>
      <p class="plan-status" role="status"></p>
      <div class="modal-actions"><button type="button" class="icon-btn">取消</button><button type="submit" class="add-btn">儲存</button></div>
    </form>`;
  const form = box.querySelector('form');
  const members = form.elements.member;
  const { names, tripStart } = planState();
  setOptions(members, [['', '選擇旅伴'], ...travelerIds.map(id => [id, names[id]])], traveler);
  const category = expenseCategories.includes(sourceEstimate?.category) ? sourceEstimate.category : '';
  setOptions(form.elements.category, [['', '未分類'], ...expenseCategories.map(value => [value, value])], category);
  form.elements.namedItem('item').value = sourceEstimate?.item || '';
  form.elements.currency.value = sourceEstimate?.currency || (estimate ? 'TWD' : 'EGP');
  if (!estimate) {
    form.elements.date.value = localExpenseDate();
    document.getElementById('expenseMemberField').hidden = Boolean(traveler) && !sourceEstimate;
    const dateInput = form.elements.date;
    const dayInput = form.elements.day;
    const tripDates = new Map(appData.Days.map(day => [String(day.day), tripDayDate(tripStart, day.day)]));
    setOptions(dayInput, [['', '未指定'], ...appData.Days.map(day => [String(day.day), tripDayLabel(tripStart, day.day)])], '');
    const selectDayForDate = () => {
      if (tripStart) dayInput.value = [...tripDates].find(([, date]) => date === dateInput.value)?.[0] || '';
    };
    dateInput.addEventListener('change', selectDayForDate);
    dayInput.addEventListener('change', () => {
      const selectedDate = tripDates.get(dayInput.value);
      if (selectedDate) dateInput.value = selectedDate;
    });
    selectDayForDate();
    if (!tripStart) {
      document.getElementById('expenseDayHelp').textContent = '在「行程 → 行程日期」設定 Day 1 後，選單會顯示日期。';
    }
    const group = document.getElementById('splitPeople');
    for (const id of travelerIds) {
      const label = node('label', '', names[id]);
      const input = node('input');
      input.type = 'checkbox';
      input.name = 'people';
      input.value = id;
      input.checked = id === traveler;
      label.prepend(input);
      group.append(label);
    }
    members.addEventListener('change', () => {
      for (const input of group.querySelectorAll('input')) input.checked = input.value === members.value;
    });
    document.getElementById('splitAll').onclick = () => {
      for (const input of group.querySelectorAll('input')) input.checked = true;
    };
  }
  form.querySelector('.modal-actions button[type="button"]').onclick = closeModal;
  form.onsubmit = event => {
    event.preventDefault();
    const values = new FormData(form);
    const item = String(values.get('item')).trim();
    const id = String(values.get('member'));
    const people = estimate ? [] : values.getAll('people');
    if (!item || !travelerIds.includes(id) || (!estimate && !people.length)) {
      form.querySelector('[role="status"]').textContent = '請填寫項目，並確認旅伴身分與分攤對象。';
      return;
    }
    const currency = values.get('currency');
    const amount = Number(values.get('amount'));
    const rate = ({TWD:1, ...getRates()})[currency];
    const record = {
      id: 'E' + crypto.randomUUID(), item, amount, currency,
      phase: estimate ? '行前預算' : '實際支出', category: values.get('category') || '未分類',
      payer: estimate ? '公費' : id, split_among: people.join('|'),
      rate_to_twd: rate, twd_total: Math.round(amount * rate),
      note: EXPENSE_NOTE_PREFIX + JSON.stringify({
        author: traveler || id, ...(estimate ? { owner: id } : { date: values.get('date'), day: values.get('day') }),
        ...(sourceEstimate ? { estimateId: sourceEstimate.id } : {}),
        rate, createdAt: new Date().toISOString(), note: String(values.get('note')).trim()
      })
    };
    if (!traveler) {
      traveler = id;
      writeStorage('egypt_traveler', traveler);
      renderPlanner();
    }
    if (estimate && traveler !== id) document.getElementById('budgetShowAll').checked = true;
    appData.Expenses.push(record);
    closeModal();
    void pushToGas({ action: 'append', tab: 'Expenses', record });
  };
  showModal();
}

function initExpenses() {
  const localOnly = new Set(pendingWrites.map(entry => entry.payload.record?.id));
  recordExpenseInbox(GAS_URL, appData.Expenses.filter(expense => !localOnly.has(expense.id)));
  if (readStorage('egypt_budget_view') === 'personal') expenseView = 'personal';
  const views = document.querySelectorAll('[data-budget-view]');
  for (const button of views) {
    button.setAttribute('aria-pressed', String(button.dataset.budgetView === expenseView));
    button.onclick = () => {
      expenseView = button.dataset.budgetView;
      writeStorage('egypt_budget_view', expenseView);
      for (const option of views) option.setAttribute('aria-pressed', String(option === button));
      renderBudget();
    };
  }
  document.getElementById('budgetAdd').onclick = () => openBudgetEntry();
  document.getElementById('budgetShowAll').onchange = renderBudget;
  document.getElementById('budgetDay').onchange = renderBudget;
  document.getElementById('budgetMember').onchange = event => {
    traveler = event.target.value;
    writeStorage('egypt_traveler', traveler);
    renderPlanner();
    renderBudget();
  };
}
