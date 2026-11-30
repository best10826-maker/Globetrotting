const itineraryCategories = ['景點', '餐飲', '交通', '購物', '體驗', '住宿', '集合'];
const itineraryFields = ['time', 'spot', 'category', 'note', 'address', 'addressAr', 'phone', 'lat', 'lng'];
let contactsDay = '';
let itinerarySaving = false;

function itineraryState() {
  const items = new Map(appData.Schedule.map(item => {
    const active = Object.fromEntries(itineraryFields.map(key => [key, String(item[key] ?? '')]));
    const revision = JSON.stringify([item.day, active]);
    return [item.id, { ...item, ...active, revision, activeRevision: '', backup: null, cancelled: false }];
  }));
  const conflicts = [];
  const dayChanges = new Map();
  const records = appData.Checklist.filter(row => row.section === PLAN_SECTION);
  for (const row of records) {
    if (!travelerIds.includes(row.owner)) continue;
    let event;
    try { event = JSON.parse(row.note); } catch { continue; }
    if (event?.type !== 'itinerary' || typeof event.id !== 'string') continue;
    const previous = items.get(event.id);
    const values = event.values;
    if (!values || !appData.Days.some(day => day.day === values.day) || typeof values.spot !== 'string' || !values.spot.trim()) continue;
    if (event.parent !== (previous?.revision ?? null)) {
      conflicts.push({ editor: row.owner, spot: values.spot, day: values.day });
      continue;
    }
    const activeChanged = !previous || ['day', 'cancelled', ...itineraryFields].some(key => previous[key] !== values[key]);
    if (activeChanged) {
      if (previous && !previous.cancelled) dayChanges.set(previous.day, row.id);
      if (!values.cancelled) dayChanges.set(values.day, row.id);
    }
    items.set(event.id, { ...values, id: event.id, revision: row.id,
      activeRevision: activeChanged ? row.id : previous.activeRevision, added_by: travelerNames[row.owner] });
  }
  return { items: [...items.values()], conflicts, dayChanges };
}

function itineraryNavigation(item) {
  const { address, spot, lat, lng } = item;
  const hasCoordinates = lat !== '' && lng !== '' && lat != null && lng != null &&
    Number.isFinite(Number(lat)) && Number.isFinite(Number(lng));
  const query = address || (hasCoordinates ? Number(lat) + ',' + Number(lng) : spot + ' Egypt');
  const link = node('a', 'nav-link', 'Google Maps 導航');
  link.href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(query);
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  return link;
}

function isDayContact(item) {
  return Boolean(item.address || item.addressAr || item.phone || ['住宿', '交通', '集合'].includes(item.category));
}

function renderDayContact(item) {
  const card = node('article', 'card');
  card.id = 'contact-for-' + item.id;
  card.tabIndex = -1;
  card.append(node('p', 'plan-meta', [item.time, item.category].filter(Boolean).join(' · ')), node('h3', '', item.spot));
  if (item.address) card.append(node('p', 'plan-copy', item.address));
  if (item.addressAr) {
    const address = node('p', 'ar-box', item.addressAr);
    address.lang = 'ar';
    address.dir = 'rtl';
    card.append(address);
  }
  const actions = node('div', 'copy-row');
  actions.append(itineraryNavigation(item));
  if (item.address || item.addressAr) actions.append(planButton('複製地址', () => copyText(item.addressAr || item.address)));
  if (item.phone && /^[+0-9 ()-]+$/.test(item.phone)) {
    const phone = node('a', 'mini-btn', '撥打 ' + item.phone);
    phone.href = 'tel:' + item.phone.replace(/[ ()-]/g, '');
    actions.append(phone);
  }
  actions.append(planButton('編輯行程', () => openItineraryEditor(item)));
  card.append(actions);
  return card;
}

function openItineraryContacts(item) {
  contactsDay = String(item.day);
  switchTab('contacts');
  const card = document.getElementById('contact-for-' + item.id);
  card?.focus();
}

function openItineraryEditor(item, suggestedBackup = null) {
  const backupEntry = suggestedBackup || item?.backup;
  const box = document.getElementById('modalContent');
  box.innerHTML = `<h3 id="itineraryFormTitle">${suggestedBackup ? '儲存行程備案' : item ? '編輯行程' : '新增行程'}</h3>
    <form method="post" aria-labelledby="itineraryFormTitle">
      <div class="form-group"><label for="f_spot">地點或活動</label><input id="f_spot" name="spot" required maxlength="120"></div>
      <div class="plan-form-grid">
        <div class="form-group"><label for="f_day">行程日</label><select id="f_day" name="day"></select></div>
        <div class="form-group"><label for="f_time">時間</label><input id="f_time" name="time" type="time"></div>
      </div>
      <div class="form-group"><label for="f_cat">分類</label><select id="f_cat" name="category"></select></div>
      <div class="form-group"><label for="f_note">備註</label><textarea id="f_note" name="note" maxlength="1200" rows="2"></textarea></div>
      <details class="budget-form-extra" id="itineraryContactFields"><summary>地址與電話</summary>
        <div class="form-group"><label for="itineraryAddress">導航地址</label><input id="itineraryAddress" name="address" maxlength="250"></div>
        <div class="form-group"><label for="itineraryAddressAr">阿拉伯文地址</label><input id="itineraryAddressAr" name="addressAr" dir="auto" maxlength="250"></div>
        <div class="form-group"><label for="itineraryPhone">公開電話</label><input id="itineraryPhone" name="phone" type="tel" maxlength="40"></div>
      </details>
      <details class="budget-form-extra" id="itineraryBackupFields"><summary>備案</summary>
        <div class="form-group"><label for="alternativeSpot">備案地點或活動</label><input id="alternativeSpot" name="backupSpot" maxlength="120"></div>
        <div class="plan-form-grid">
          <div class="form-group"><label for="alternativeTime">備案時間</label><input id="alternativeTime" name="backupTime" type="time"></div>
          <div class="form-group"><label for="alternativeCategory">備案分類</label><select id="alternativeCategory" name="backupCategory"></select></div>
        </div>
        <div class="form-group"><label for="alternativeAddress">備案導航地址</label><input id="alternativeAddress" name="backupAddress" maxlength="250"></div>
        <div class="form-group"><label for="alternativeAddressAr">備案阿拉伯文地址</label><input id="alternativeAddressAr" name="backupAddressAr" dir="auto" maxlength="250"></div>
        <div class="form-group"><label for="alternativePhone">備案公開電話</label><input id="alternativePhone" name="backupPhone" type="tel" maxlength="40"></div>
        <div class="form-group"><label for="alternativeNote">備案備註</label><textarea id="alternativeNote" name="backupNote" maxlength="1200" rows="2"></textarea></div>
      </details>
      <div class="form-group" id="itineraryMemberField"><label for="f_by">編輯者</label><select id="f_by" name="editor" required></select></div>
      <p class="plan-status" role="status"></p>
      <div class="modal-actions"><button type="button" class="icon-btn" onclick="closeModal()">返回</button><button type="submit" class="add-btn">${suggestedBackup ? '儲存備案' : '儲存行程'}</button></div>
    </form>`;
  const form = box.querySelector('form');
  const { tripStart } = planState();
  const categories = [...new Set([...itineraryCategories, item?.category, backupEntry?.category].filter(Boolean))];
  const categoryOptions = categories.map(value => [value, value]);
  setOptions(form.elements.day, appData.Days.map(day => [String(day.day), tripDayLabel(tripStart, day.day)]), String(item?.day || selectedSchedDay));
  setOptions(form.elements.category, categoryOptions, item?.category || '景點');
  setOptions(form.elements.backupCategory, categoryOptions, backupEntry?.category || item?.category || '景點');
  setOptions(form.elements.editor, [['', '選擇旅伴'], ...travelerIds.map(id => [id, travelerNames[id]])], traveler);
  document.getElementById('itineraryMemberField').hidden = Boolean(traveler);
  for (const field of ['spot', 'time', 'note', 'address', 'addressAr', 'phone']) form.elements[field].value = item?.[field] || '';
  const backupFields = { spot: 'backupSpot', time: 'backupTime', note: 'backupNote', address: 'backupAddress', addressAr: 'backupAddressAr', phone: 'backupPhone' };
  for (const [key, field] of Object.entries(backupFields)) form.elements[field].value = backupEntry?.[key] || '';
  if (suggestedBackup) {
    const fields = document.getElementById('itineraryBackupFields');
    fields.open = true;
    for (const element of [...form.children]) {
      if (element === fields) break;
      element.hidden = true;
    }
    for (const id of ['alternativeCategory', 'alternativeAddress', 'alternativeAddressAr', 'alternativePhone']) {
      document.getElementById(id).closest('.form-group').hidden = true;
    }
    const description = node('p', 'plan-copy', '對應行程：' + item.spot);
    description.append('。備案時間可留空，切換前再確認入場與交通。');
    if (item.backup) description.append('儲存後會取代原備案：' + item.backup.spot + '。');
    form.before(description);
  }
  const status = form.querySelector('[role="status"]');
  form.onsubmit = async event => {
    event.preventDefault();
    if (itinerarySaving) return;
    const data = new FormData(form);
    const values = suggestedBackup
      ? Object.fromEntries(itineraryFields.map(key => [key, item[key]]))
      : Object.fromEntries(itineraryFields.map(key => [key, String(data.get(key) ?? '').trim()]));
    const backup = Object.fromEntries(Object.entries(backupFields).map(([key, field]) => [key, String(data.get(field)).trim()]));
    if (!values.spot) { status.textContent = '請填寫地點或活動。'; return; }
    if (!backup.spot && Object.values(backup).some(Boolean)) { status.textContent = '請填寫備案的地點或活動名稱。'; return; }
    if ([values.phone, backup.phone].some(phone => phone && !/^[+0-9 ()-]+$/.test(phone))) {
      status.textContent = '電話請使用數字、空白、加號、括號或連字號。';
      return;
    }
    values.day = Number(data.get('day'));
    values.cancelled = item?.cancelled || false;
    if (values.spot === item?.spot && values.address === item?.address) {
      values.lat = item.lat;
      values.lng = item.lng;
    }
    if (!suggestedBackup) values.time ||= '彈性';
    const sameBackupPlace = backup.spot === backupEntry?.spot && backup.address === (backupEntry?.address || '');
    values.backup = backup.spot ? { ...backup, time: backup.time || '彈性', category: data.get('backupCategory'),
      lat: sameBackupPlace ? backupEntry.lat || '' : '', lng: sameBackupPlace ? backupEntry.lng || '' : '' } : null;
    const editor = data.get('editor');
    if (!travelerIds.includes(editor)) return;
    await commitItinerary(item, values, editor, status);
  };
  showModal();
  if (suggestedBackup) form.elements.backupSpot.focus();
}

async function commitItinerary(item, values, editor, status) {
  if (itinerarySaving) return;
  itinerarySaving = true;
  const out = status || document.getElementById('scheduleMessage');
  out.textContent = '正在檢查是否有更新…';
  try {
    if (navigator.onLine) await refreshTrip(true);
    const current = item && itineraryState().items.find(entry => entry.id === item.id);
    if (item && current?.revision !== item.revision) {
      out.textContent = '這筆行程已有新版本，請返回查看最新版後再修改。';
      return;
    }
    if (!traveler) {
      traveler = editor;
      writeStorage('egypt_traveler', traveler);
    }
    if (status) closeModal();
    const liveGuide = document.getElementById('view-guide').classList.contains('active');
    const message = document.getElementById(liveGuide ? 'guideMessage' : 'scheduleMessage');
    message.textContent = '正在同步行程…';
    const id = item?.id || 'S' + crypto.randomUUID();
    const record = { id: 'P' + crypto.randomUUID(), section: PLAN_SECTION, category: '行程版本',
      item: '四人行程紀錄', owner: editor, checked: false,
      note: JSON.stringify({ type: 'itinerary', id, parent: item?.revision ?? null, values, at: new Date().toISOString() }) };
    // The new revision references a stable ID. Each device replays the same append-only cloud rows.
    appData.Checklist.push(record);
    selectedSchedDay = values.day;
    if (document.getElementById('view-contacts').classList.contains('active')) contactsDay = String(values.day);
    renderSchedule();
    renderPlanner();
    renderContacts();
    if (liveGuide) renderHeritageGuide();
    const synced = await pushToGas({ action: 'append', tab: 'Checklist', record });
    const saved = itineraryState().items.find(entry => entry.id === id)?.revision === record.id;
    message.textContent = !saved ? '這筆行程已有較早同步的新版本，請查看最新版後再修改。'
      : synced ? '行程已同步。' : '行程已存本機，等待同步。';
  } finally {
    itinerarySaving = false;
  }
}

function changeItinerary(item, action) {
  if (!traveler) {
    document.getElementById('scheduleMessage').textContent = '請先在規劃台選擇你的旅伴身分。';
    return;
  }
  const values = { ...Object.fromEntries(itineraryFields.map(key => [key, item[key]])), day: item.day,
    cancelled: item.cancelled, backup: item.backup };
  if (action === 'backup') {
    if (!item.backup) return;
    const previous = Object.fromEntries(itineraryFields.map(key => [key, item[key]]));
    Object.assign(values, item.backup, { backup: previous });
  } else values.cancelled = !item.cancelled;
  void commitItinerary(item, values, traveler);
}
