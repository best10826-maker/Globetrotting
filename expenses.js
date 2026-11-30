const EXPENSE_NOTE_PREFIX = '旅誌記帳 v1 ';
let expenseView = 'all';
const expenseFilters = { day: 'all', person: '', grouping: 'date' };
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

function expenseDateKey(details, grouping) {
  if (grouping === 'day') return /^(?:[1-9]|10)$/.test(details.day) ? 'day-' + details.day : 'no-day';
  if (/^\d{4}-\d{2}-\d{2}$/.test(details.date)) return details.date;
  return 'undated';
}

function expenseDateLabel(key) {
  if (key.startsWith('day-')) return 'Day ' + key.slice(4);
  if (key === 'no-day') return '未指定行程日';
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

function renderBudget() {
  const rates = { TWD: 1, ...getRates() };
  const { names } = planState();
  const balances = Object.fromEntries(travelerIds.map(id => [id, { share: 0, paid: 0 }]));
  const pendingIds = new Set(pendingWrites.filter(entry => entry.url === GAS_URL && entry.payload.tab === 'Expenses')
    .map(entry => entry.payload.record?.id));
  let budget = 0, spent = 0, common = 0;
  const daily = new Map(expenseFilters.grouping === 'day'
    ? appData.Days.map(day => ['day-' + day.day, { total: 0, count: 0 }]) : []);
  const rows = appData.Expenses.map(expense => {
    const details = expenseDetails(expense);
    const actual = actualExpense(expense);
    const rate = Number(details.rate || expense.rate_to_twd);
    const twd = Math.round(expense.amount * (actual && rate > 0 ? rate : rates[expense.currency]));
    const people = expensePeople(expense.split_among);
    const shares = Object.fromEntries(people.map((id, index) => [
      id, Math.floor(twd / people.length) + (index < twd % people.length ? 1 : 0)
    ]));
    const day = expenseDateKey(details, expenseFilters.grouping);
    if (actual) {
      spent += twd;
      people.forEach(id => { balances[id].share += shares[id]; });
      if (travelerIds.includes(expense.payer)) balances[expense.payer].paid += twd;
      if (expense.payer === '公費') common += twd;
      const tally = daily.get(day) || { total: 0, count: 0 };
      daily.set(day, { total: tally.total + twd, count: tally.count + 1 });
    } else budget += twd;
    return { expense, details, actual, twd, people, shares, day };
  });

  const select = document.getElementById('budgetSelection');
  const filter = document.getElementById('budgetFilter');
  const breakdown = document.getElementById('budgetBreakdown');
  filter.hidden = breakdown.hidden = expenseView === 'all';
  document.getElementById('budgetDayGrouping').hidden = expenseView !== 'day';
  document.getElementById('budgetDayGroupingLabel').hidden = expenseView !== 'day';
  document.getElementById('budgetLedgerToggle').hidden = expenseView !== 'all';
  let visible = rows.filter(row => row.actual);
  if (expenseView === 'all') {
    const actual = document.getElementById('budgetLedger').value === 'actual';
    visible = rows.filter(row => row.actual === actual);
    document.getElementById('expenseListTitle').textContent = actual ? '實支明細' : '預估項目';
  } else if (expenseView === 'day') {
    document.getElementById('budgetSelectionLabel').textContent = '日期或行程日';
    setOptions(select, [['all', '全部'], ...[...daily.keys()].map(key => [key, expenseDateLabel(key)])], expenseFilters.day);
    if (expenseFilters.day !== 'all') visible = visible.filter(row => row.day === expenseFilters.day);
    document.getElementById('expenseListTitle').textContent = '每日實支明細';
    const entries = expenseFilters.day === 'all' ? [...daily.entries()] : [...daily].filter(([key]) => key === expenseFilters.day);
    if (expenseFilters.grouping === 'date') entries.sort(([a], [b]) => a === 'undated' ? 1 : b === 'undated' ? -1 : b.localeCompare(a));
    breakdown.replaceChildren(node('h3', '', '每日實支'), ...entries.map(([key, value]) => {
      const row = node('div', 'exp-row');
      const name = node('button', 'icon-btn', expenseDateLabel(key));
      name.type = 'button';
      name.onclick = () => { expenseFilters.day = key; renderBudget(); };
      row.append(name, node('span', 'exp-meta', value.count + ' 筆'), node('strong', 'exp-twd', twdMoney(value.total)));
      return row;
    }));
  } else {
    const id = expenseFilters.person || traveler || travelerIds[0];
    document.getElementById('budgetSelectionLabel').textContent = '旅伴';
    setOptions(select, travelerIds.map(value => [value, names[value]]), id);
    visible = visible.filter(row => row.people.includes(id) || row.expense.payer === id);
    const { share, paid } = balances[id];
    breakdown.replaceChildren(node('h3', '', names[id] + '的實支'),
      node('p', 'budget-person-total', '個人分攤 ' + twdMoney(share)),
      node('p', 'plan-copy', '已墊付 ' + twdMoney(paid) + ' · ' + (paid >= share ? '應收 ' : '應補 ') + twdMoney(Math.abs(paid - share))));
    document.getElementById('expenseListTitle').textContent = '與我相關的實支';
  }
  visible.sort((a, b) => String(b.details.date || '').localeCompare(String(a.details.date || '')) ||
    String(b.details.createdAt || '').localeCompare(String(a.details.createdAt || '')));
  const list = document.getElementById('expenseList');
  list.replaceChildren(...visible.map(({ expense, details, twd, people, shares }) => {
    const row = node('div', 'exp-row');
    const label = [details.date, details.day && 'Day ' + details.day, '墊付 ' + (names[expense.payer] || expense.payer),
      details.author && '記帳 ' + (names[details.author] || '旅伴'), pendingIds.has(expense.id) && '本機待同步'].filter(Boolean);
    if (expenseView === 'person') label.push('個人分攤 ' + twdMoney(shares[select.value] || 0));
    else if (people.length) label.push('分攤 ' + people.map(id => names[id]).join('、'));
    const text = node('div');
    text.append(node('div', 'exp-title', expense.item), node('div', 'exp-meta', label.join(' · ')));
    if (details.note) text.append(node('p', 'exp-meta', details.note));
    const cost = node('div', 'exp-amt');
    cost.append(node('div', 'exp-twd', twdMoney(twd)), node('div', 'exp-orig', expense.amount.toLocaleString() + ' ' + expense.currency));
    row.append(text, cost);
    return row;
  }));
  if (!visible.length) list.append(node('p', 'plan-copy', '這個視圖目前沒有紀錄。'));
  document.getElementById('statTotalTwd').textContent = twdMoney(spent);
  document.getElementById('statPerPerson').textContent = twdMoney(budget);
  document.getElementById('statSplitRatio').textContent = twdMoney(budget - spent);
  document.getElementById('splitSummary').replaceChildren(...travelerIds.map(id => {
    const { share, paid } = balances[id];
    const row = node('div', 'exp-row');
    const net = paid - share;
    row.append(node('strong', 'exp-title', names[id]),
      node('span', 'exp-meta', '分攤 ' + twdMoney(share) + ' · 墊付 ' + twdMoney(paid) + ' · ' + (net >= 0 ? '應收 ' : '應補 ') + twdMoney(Math.abs(net))));
    return row;
  }), node('p', 'plan-meta', '已由公費支付 ' + twdMoney(common) + '。'));
  renderExpenseInbox(names);
}

function initExpenses() {
  const localOnly = new Set(pendingWrites.map(entry => entry.payload.record?.id));
  recordExpenseInbox(GAS_URL, appData.Expenses.filter(expense => !localOnly.has(expense.id)));
  for (const button of document.querySelectorAll('[data-budget-view]')) {
    button.onclick = () => {
      expenseView = button.dataset.budgetView;
      for (const option of document.querySelectorAll('[data-budget-view]')) option.setAttribute('aria-pressed', String(option === button));
      renderBudget();
    };
  }
  document.getElementById('budgetLedger').onchange = renderBudget;
  document.getElementById('budgetDayGrouping').onchange = event => {
    expenseFilters.grouping = event.target.value;
    expenseFilters.day = 'all';
    renderBudget();
  };
  document.getElementById('budgetSelection').onchange = event => {
    expenseFilters[expenseView] = event.target.value;
    renderBudget();
  };
}
