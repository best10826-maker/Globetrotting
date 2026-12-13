function initTripPwa() {
  const refresh = () => { if (!document.hidden) void refreshTrip(true); };
  window.addEventListener('focus', refresh);
  window.addEventListener('online', refresh);
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('offline', () => { document.getElementById('gasStatus').textContent = '離線'; });
  setInterval(refresh, 45000);

  const install = document.getElementById('installTrip');
  let promptEvent;
  const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  install.hidden = Boolean(standalone);
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    promptEvent = event;
  });
  window.addEventListener('appinstalled', () => { install.hidden = true; });
  install.onclick = async () => {
    closeTripMenu();
    if (promptEvent) {
      const event = promptEvent;
      promptEvent = null;
      await event.prompt();
      return;
    }
    const box = document.getElementById('modalContent');
    box.innerHTML = `<h3>安裝埃及旅誌</h3>
      <p class="plan-copy">iPhone：用 Safari 開啟，在「分享」選「加入主畫面」。</p>
      <p class="plan-copy">Android：在 Chrome 選單選「安裝應用程式」或「加到主畫面」。</p>
      <p class="plan-copy">第一次請連網開啟。之後離線可記帳，回到 App 並恢復連線時會同步。</p>
      <div class="modal-actions"><button type="button" class="icon-btn" onclick="closeModal()">關閉</button></div>`;
    showModal();
  };
  const check = document.getElementById('checkTripUpdate');
  if (!('serviceWorker' in navigator)) { check.hidden = true; return; }
  const banner = document.getElementById('tripUpdate');
  const text = document.getElementById('tripUpdateText');
  const apply = document.getElementById('applyTripUpdate');
  let applying = false;
  let timer;
  const show = (message, ready = false) => {
    clearTimeout(timer);
    text.textContent = message;
    apply.hidden = !ready;
    banner.hidden = false;
    if (!ready) timer = setTimeout(() => { banner.hidden = true; }, 4500);
  };
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (applying) location.reload();
    else if (!banner.hidden && !apply.hidden) show('旅誌已更新，下次開啟會使用新版。');
  });
  const registration = navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
  registration.then(reg => {
    const ready = () => {
      if (reg.waiting && navigator.serviceWorker.controller) show('新版旅誌已可使用', true);
    };
    const watch = () => {
      reg.installing?.addEventListener('statechange', ready);
      ready();
    };
    reg.addEventListener('updatefound', watch);
    watch();
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && navigator.onLine) void reg.update().catch(() => {});
    });
    apply.onclick = () => {
      if (!reg.waiting) return location.reload();
      applying = true;
      apply.disabled = true;
      text.textContent = '正在更新旅誌…';
      reg.waiting.postMessage('ACTIVATE_TRIP_UPDATE');
    };
  }).catch(error => console.warn('離線功能安裝失敗', error));
  check.onclick = async () => {
    closeTripMenu();
    try {
      if (!navigator.onLine) throw new Error('offline');
      const reg = await registration;
      await reg.update();
      if (reg.waiting && navigator.serviceWorker.controller) show('新版旅誌已可使用', true);
      else show(reg.installing ? '正在下載新版，完成後會顯示更新按鈕。' : '目前已是最新版。');
    } catch { show('暫時無法檢查更新，請連網後再試。'); }
  };
}
