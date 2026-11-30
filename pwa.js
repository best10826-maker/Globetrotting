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
    document.getElementById('moreNav').open = false;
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
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' })
      .catch(error => console.warn('離線功能安裝失敗', error));
  }
}
