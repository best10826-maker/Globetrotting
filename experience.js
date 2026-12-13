const tripMenu = document.getElementById('moreNavMenu');
const tripMenuButton = document.getElementById('moreNavLabel');

function closeTripMenu(restoreFocus = true) {
  if (restoreFocus && tripMenu.contains(document.activeElement)) tripMenuButton.focus();
  tripMenu.hidden = true;
  tripMenuButton.setAttribute('aria-expanded', 'false');
}

function tripRoute(tab, day, site) {
  return '#' + [tab, day, site].filter(value => value !== '' && value != null).join('/');
}

function rememberTripRoute(route) {
  if (location.hash !== route) history.pushState(null, '', route);
}

function showTripRoute(focus = true) {
  const [tab, day, site] = location.hash.slice(1).split('/');
  const validDay = appData.Days.some(item => String(item.day) === day);
  if (tab === 'guide') {
    openHeritageGuide(validDay ? Number(day) : 0, Object.hasOwn(egyptGuide, site) ? site : '', { route: false, focus });
    return;
  }
  if (validDay && ['schedule', 'map', 'contacts'].includes(tab)) selectSchedDay(Number(day), false);
  switchTab(document.getElementById('view-' + tab)?.classList.contains('view-pane') ? tab : 'home', { route: false, focus });
}

function renderTripHome() {
  const { tripStart } = planState();
  const todayParts = new Intl.DateTimeFormat('en', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' })
    .formatToParts(new Date());
  const datePart = type => todayParts.find(part => part.type === type).value;
  const today = ['year', 'month', 'day'].map(datePart).join('-');
  const tripToday = appData.Days.find(day => tripDayDate(tripStart, day.day) === today);
  const day = tripToday || appData.Days.find(day => day.day === selectedSchedDay) || appData.Days[0];
  if (!day) return;
  const end = tripDayDate(tripStart, appData.Days.length);
  document.getElementById('homeDates').textContent = tripStart ? tripStart + ' 至 ' + end : '埃及 · 四人十日';
  document.getElementById('homeDayLabel').textContent = (tripToday ? '埃及今天 · ' : '') + tripDayLabel(tripStart, day.day);
  document.getElementById('homeDayTitle').textContent = day.title;
  document.getElementById('homeDayLink').href = tripRoute('schedule', day.day);
  document.getElementById('homeMapLink').href = tripRoute('map', day.day);
  const stops = itineraryState().items.filter(stop => stop.day === day.day && !stop.cancelled)
    .sort((a, b) => a.time.localeCompare(b.time)).slice(0, 3);
  document.getElementById('homeStops').replaceChildren(...stops.map(stop => {
    const row = node('li');
    row.append(node('span', '', stop.time || '彈性'), node('strong', '', stop.spot));
    return row;
  }));
}

function initTripExperience() {
  const chapters = ['giza', 'philae', 'karnak'];
  document.getElementById('homeChapters').append(...chapters.map(heritagePictureLink));
  document.getElementById('homePhotoCredits').append(...['hatshepsut', ...chapters].map(key => {
    const photo = egyptGuidePhotos[key];
    const item = node('li');
    item.append(egyptGuide[key].title + ' · ', heritageLink(photo.credit, photo.source), ' · ',
      photo.licenseUrl ? heritageLink(photo.license, photo.licenseUrl) : photo.license, ' · 已縮放，部分版面裁切');
    return item;
  }));
  tripMenuButton.onclick = () => {
    if (!tripMenu.hidden) closeTripMenu();
    else {
      tripMenu.hidden = false;
      tripMenuButton.setAttribute('aria-expanded', 'true');
    }
  };
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !tripMenu.hidden) closeTripMenu();
  });
  document.addEventListener('pointerdown', event => {
    if (!document.getElementById('moreNav').contains(event.target)) closeTripMenu(false);
  });
  window.addEventListener('hashchange', () => showTripRoute());
  showTripRoute(false);
}
