let heritageDay = 1;
let heritageSite = '';
let heritageRenderedRevision = '';

function itineraryHeritageKey(item) {
  if (!['景點', '體驗', '購物'].includes(item.category)) return '';
  return Object.keys(egyptGuide).find(key => egyptGuide[key].match.test(item.spot)) || '';
}

function heritageLink(label, url) {
  const link = node('a', '', label);
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  return link;
}

function heritagePictureLink(key) {
  const site = egyptGuide[key];
  const photo = egyptGuidePhotos[key];
  const link = node('a', 'journey-place');
  link.href = tripRoute('guide', 0, key);
  const image = node('img');
  image.src = photo.file;
  image.alt = '';
  image.width = photo.width;
  image.height = photo.height;
  image.loading = 'lazy';
  image.decoding = 'async';
  const label = node('div', 'journey-place-label');
  label.append(node('strong', '', site.title), node('small', '', site.region));
  link.append(image, label);
  return link;
}

const heritageRegions = ['全部', '開羅與吉薩', '亞斯文與努比亞', '盧克索'];
let heritageRegion = 0;

function heritageGallery(keys, choices) {
  const filters = node('div', 'journey-filters');
  filters.setAttribute('aria-label', '依地區瀏覽');
  const grid = node('div', 'journey-gallery');
  const show = () => {
    grid.replaceChildren(...keys.filter(key => {
      const region = egyptGuide[key].region;
      const index = /亞斯文|努比亞|尼羅河遊輪/.test(region) ? 2 : region.includes('盧克索') ? 3 : 1;
      return heritageRegion === 0 || index === heritageRegion;
    }).map(heritagePictureLink));
  };
  heritageRegions.forEach((name, index) => {
    const button = planButton(name, () => {
      heritageRegion = index;
      [...filters.children].forEach((filter, number) => filter.setAttribute('aria-pressed', String(number === index)));
      show();
    }, 'icon-btn');
    button.setAttribute('aria-pressed', String(index === heritageRegion));
    filters.append(button);
  });
  choices.append(filters, grid);
  show();
}

function openHeritageGuide(day, key = '', options) {
  heritageDay = Number(day);
  heritageSite = key;
  document.getElementById('guideAlternatives').open = false;
  switchTab('guide', options);
}

function initHeritageGuide() {
  document.getElementById('guideDay').onchange = event => {
    heritageDay = Number(event.target.value);
    heritageSite = '';
    document.getElementById('guideAlternatives').open = false;
    renderHeritageGuide();
    rememberTripRoute(tripRoute('guide', heritageDay || null));
  };
  document.getElementById('guideBack').onclick = () => {
    if (heritageDay) selectSchedDay(heritageDay);
    switchTab('schedule');
  };
}

function renderHeritageGuide(onlyWhenChanged = false) {
  const { tripStart } = planState();
  const stops = itineraryState().items.filter(item => !item.cancelled && item.day === heritageDay)
    .sort((a, b) => a.time.localeCompare(b.time));
  const days = appData.Days.map(day => [String(day.day), tripDayLabel(tripStart, day.day)]);
  const revision = JSON.stringify([days, stops.map(item => [item.id, item.revision])]);
  if (onlyWhenChanged && revision === heritageRenderedRevision) return;
  heritageRenderedRevision = revision;
  setOptions(document.getElementById('guideDay'), [...days, ['0', '全部景點']], String(heritageDay));
  document.getElementById('guideBack').hidden = !heritageDay;
  document.getElementById('guideStory').textContent = heritageDay ? egyptDayStory[heritageDay] || '' : '';
  const keys = heritageDay ? [...new Set(stops.map(itineraryHeritageKey).filter(Boolean))] : Object.keys(egyptGuide);
  const alternatives = egyptGuideAlternatives[heritageDay] || [];
  const validKeys = [...keys, ...alternatives.map(([key]) => key)];
  if (!validKeys.includes(heritageSite)) heritageSite = heritageDay ? keys[0] || '' : '';
  document.getElementById('guideGalleryBack').hidden = Boolean(heritageDay || !heritageSite);
  document.querySelector('#view-guide .guide-layout').classList.toggle('journey-guide-full', !heritageDay);
  const choices = document.getElementById('guideSites');
  choices.replaceChildren();
  const selectSite = key => {
    heritageSite = key;
    renderHeritageGuide();
    rememberTripRoute(tripRoute('guide', heritageDay, key));
    document.getElementById('guideArticleTitle')?.focus();
  };
  if (!heritageDay && !heritageSite) heritageGallery(keys, choices);
  for (const key of heritageDay ? keys : []) {
    const site = egyptGuide[key];
    const button = planButton(site.title, () => selectSite(key), 'guide-site-button');
    button.setAttribute('aria-pressed', String(key === heritageSite));
    choices.append(button);
  }
  if (!keys.length) {
    choices.append(node('p', 'plan-meta', '這天目前沒有已排入的導覽景點。'),
      planButton('瀏覽全部景點', () => openHeritageGuide(0)));
  }
  const alternativesPanel = document.getElementById('guideAlternatives');
  alternativesPanel.hidden = !heritageDay;
  const alternativesList = document.getElementById('guideAlternativesList');
  alternativesList.replaceChildren();
  if (!alternatives.length) {
    alternativesList.append(node('p', '', heritageDay === 6
      ? '遊輪停靠由船方安排。若停留縮短，優先看當站神廟主殿，並和船方確認集合及開船時間。'
      : '這天以抵達、入住或送機為主，建議保留交通與休息時間。'));
  }
  for (const [key, replaces, reason] of alternatives) {
    const site = egyptGuide[key];
    const current = stops.find(item => itineraryHeritageKey(item) === replaces);
    const card = node('section', 'guide-alternative');
    card.append(node('h3', '', site.title), node('p', '', reason));
    const actions = node('div', 'plan-actions');
    actions.append(planButton('看景點', () => selectSite(key)));
    if (current?.backup?.spot === site.title) {
      card.append(node('p', 'plan-meta', '已存為備案'));
    } else if (current && !keys.includes(key)) {
      actions.append(planButton('存成備案', () => openItineraryEditor(current, {
        spot: site.title, category: '景點', note: reason,
        lat: String(site.point[0]), lng: String(site.point[1])
      })));
      card.append(node('p', 'plan-meta', '對應行程：' + current.spot));
    }
    card.append(actions);
    alternativesList.append(card);
  }
  renderHeritageArticle();
}

function renderHeritageArticle() {
  const article = document.getElementById('guideArticle');
  article.replaceChildren();
  article.hidden = !heritageSite;
  if (!heritageSite) return;
  const site = egyptGuide[heritageSite];
  const title = node('h3', '', site.title);
  title.id = 'guideArticleTitle';
  title.tabIndex = -1;
  const meta = node('p', 'guide-meta', [site.region, site.era].join('｜'));
  article.append(title, meta);
  const photo = egyptGuidePhotos[heritageSite];
  if (photo) {
    const figure = node('figure', 'guide-photo');
    const image = node('img');
    image.src = photo.file;
    image.alt = site.title + '的實景照片';
    image.width = photo.width;
    image.height = photo.height;
    image.decoding = 'async';
    image.addEventListener('error', () => { figure.hidden = true; });
    const credit = node('figcaption', '', '照片：' + photo.credit + ' · ');
    credit.append(photo.licenseUrl ? heritageLink(photo.license, photo.licenseUrl) : document.createTextNode(photo.license));
    credit.append(' · ', heritageLink('Wikimedia Commons 原圖', photo.source), ' · 已縮放與轉檔');
    figure.append(image, credit);
    article.append(figure);
  }
  const field = node('section', 'guide-note');
  field.append(node('h4', '', '到現場看什麼'), node('p', '', site.look));
  article.append(field);
  const history = node('details', 'guide-history');
  history.append(node('summary', '', '考古、歷史與剪影'));
  const silhouette = node('figure', 'guide-silhouette');
  const shape = node('div', 'guide-shape');
  shape.dataset.shape = site.shape;
  shape.setAttribute('aria-hidden', 'true');
  silhouette.append(shape, node('figcaption', '', '地標剪影示意'));
  const sourceList = node('ul', 'guide-sources');
  for (const [label, url] of site.sources) {
    const line = node('li');
    line.append(heritageLink(label, url));
    sourceList.append(line);
  }
  history.append(node('p', '', site.history), silhouette, sourceList);
  article.append(history);
  const visit = node('section', 'guide-note');
  visit.append(node('h4', '', '安排這一站'), node('p', '', site.visit));
  const actions = node('div', 'guide-map-actions');
  if (map) actions.append(planButton('衛星鳥瞰', () => openHeritageMap(site), 'add-btn'));
  actions.append(itineraryNavigation({ spot: site.english, lat: site.point[0], lng: site.point[1] }));
  article.append(visit, actions);
}
