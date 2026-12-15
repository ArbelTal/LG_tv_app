/**
 * Main Application Controller
 * Connects Hero Banner, Live Channel Cards, EPG Schedule, Dedicated App Dock,
 * HLS Live Player, Modals, and LG webOS Remote Keys.
 */
(function (global) {
  'use strict';

  var activeChannelId = localStorage.getItem('israel_tv_default_ch') || '11';
  var epgChannelId = activeChannelId;
  var hlsInstance = null;
  var previewHlsInstance = null;
  var previewActiveChannelId = null;
  var toastTimer = null;
  var hudHideTimer = null;

  function showToast(msg) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.hidden = true;
    }, 3500);
  }

  function updateHero(channelId) {
    activeChannelId = String(channelId);
    var appEl = document.getElementById('app');
    appEl.setAttribute('data-channel', activeChannelId);

    var ch = global.TVChannels.getById(activeChannelId);
    var epg = global.TVEpg.getSchedule(activeChannelId);

    var heroBadge = document.getElementById('hero-channel-badge');
    heroBadge.className = 'channel-logo-wrap';
    heroBadge.innerHTML = ch.logoBadge;
    document.getElementById('hero-channel-name').textContent = ch.name;
    document.getElementById('hero-program-title').textContent = epg.current.title;
    document.getElementById('hero-program-desc').textContent = epg.current.desc;
    document.getElementById('hero-program-time').textContent = epg.current.start + ' - ' + epg.current.end;
    document.getElementById('hero-progress-bar').style.width = epg.current.progress + '%';
    document.getElementById('hero-next-up').textContent = 'הבא בתור: ' + epg.next.title + ' (' + epg.next.start + ')';

    // Update left-side live program preview
    var previewLogo = document.getElementById('hero-preview-logo');
    if (previewLogo) previewLogo.innerHTML = ch.logoBadge;
    startHeroPreviewStream(ch);

    // Highlight selected card
    var cards = document.querySelectorAll('.channel-card');
    cards.forEach(function (c) {
      c.classList.toggle('is-selected', c.getAttribute('data-channel-id') === activeChannelId);
    });
  }

  function attachStreamToVideo(video, streamUrl, onFail) {
    function tryHlsJs() {
      if (global.Hls && global.Hls.isSupported()) {
        var hls = new global.Hls({ enableWorker: false });
        hls.loadSource(streamUrl);
        hls.attachMedia(video);
        hls.on(global.Hls.Events.MANIFEST_PARSED, function () {
          video.play().catch(function () {});
        });
        hls.on(global.Hls.Events.ERROR, function (ev, data) {
          if (data && data.fatal) {
            hls.destroy();
            if (onFail) onFail();
          }
        });
        return hls;
      }
      if (onFail) onFail();
      return null;
    }

    // On LG webOS TV or Safari, native <video src="...m3u8"> bypasses XHR/CORS & worker issues
    if (global.WebOSBridge.isWebOS() || video.canPlayType('application/vnd.apple.mpegurl')) {
      video.onerror = function () {
        video.onerror = null;
        tryHlsJs();
      };
      video.src = streamUrl;
      var p = video.play();
      if (p && typeof p.catch === 'function') {
        p.catch(function () {});
      }
      return null;
    }

    return tryHlsJs();
  }

  function stopHeroPreviewStream() {
    var video = document.getElementById('hero-preview-video');
    if (previewHlsInstance) {
      previewHlsInstance.destroy();
      previewHlsInstance = null;
    }
    previewActiveChannelId = null;
    if (video) {
      video.onerror = null;
      video.pause();
      video.removeAttribute('src');
      video.style.display = 'none';
    }
  }

  function startHeroPreviewStream(ch) {
    var overlay = document.getElementById('player-overlay');
    if (overlay && !overlay.hidden) {
      stopHeroPreviewStream();
      return;
    }
    var video = document.getElementById('hero-preview-video');
    if (!video) return;

    // Avoid restarting the same preview stream on periodic 60s EPG refreshes
    if (previewActiveChannelId === ch.id && video.style.display === 'block') {
      return;
    }

    stopHeroPreviewStream();
    if (!ch.streamUrl) return;

    previewActiveChannelId = ch.id;
    video.style.display = 'block';
    previewHlsInstance = attachStreamToVideo(video, ch.streamUrl, function () {
      previewActiveChannelId = null;
      video.style.display = 'none';
    });
  }

  function renderLiveCards() {
    var container = document.getElementById('live-cards-row');
    if (!container) return;
    container.innerHTML = '';

    var channels = global.TVChannels.getAll();
    channels.forEach(function (ch) {
      var epg = global.TVEpg.getSchedule(ch.id);
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'channel-card focusable' + (ch.id === activeChannelId ? ' is-selected' : '');
      btn.setAttribute('data-channel-id', ch.id);
      btn.style.setProperty('--card-accent', ch.accent);
      btn.style.setProperty('--card-bg', ch.cardBg);

      btn.innerHTML =
        '<div class="channel-card-top">' +
        '  <div class="channel-card-brand">' +
        '    <span class="channel-logo-wrap">' + ch.logoBadge + '</span>' +
        '    <span class="channel-card-name">' + ch.name + '</span>' +
        '  </div>' +
        '  <span class="live-badge"><span class="live-pulse"></span>LIVE</span>' +
        '</div>' +
        '<div>' +
        '  <div class="channel-card-show">' + epg.current.title + '</div>' +
        '  <div class="channel-card-time">' + epg.current.start + ' - ' + epg.current.end + '</div>' +
        '  <div class="channel-card-progress"><div style="width:' + epg.current.progress + '%"></div></div>' +
        '  <div class="channel-card-next">הבא: ' + epg.next.title + ' (' + epg.next.start + ')</div>' +
        '</div>';

      btn.addEventListener('focus', function () {
        updateHero(ch.id);
      });
      btn.addEventListener('click', function () {
        updateHero(ch.id);
        openPlayer(ch.id);
      });

      container.appendChild(btn);
    });
  }

  function renderEpgView() {
    var tabsEl = document.getElementById('epg-channel-tabs');
    var gridEl = document.getElementById('epg-schedule-grid');
    if (!tabsEl || !gridEl) return;

    var wasFocusInTabs = tabsEl.contains(document.activeElement);
    tabsEl.innerHTML = '';
    var activeTabEl = null;
    var channels = global.TVChannels.getAll();
    channels.forEach(function (ch) {
      var tab = document.createElement('button');
      tab.type = 'button';
      var isActive = ch.id === epgChannelId;
      tab.className = 'epg-ch-tab focusable' + (isActive ? ' active' : '');
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-selected', isActive ? 'true' : 'false');
      tab.innerHTML =
        '<span class="channel-logo-wrap">' + ch.logoBadge + '</span>' +
        '<span>' + ch.name + '</span>';

      tab.addEventListener('click', function () {
        epgChannelId = ch.id;
        renderEpgView();
      });
      if (isActive) activeTabEl = tab;
      tabsEl.appendChild(tab);
    });

    if (wasFocusInTabs && activeTabEl && global.SpatialNav) {
      global.SpatialNav.focusElement(activeTabEl);
    }

    var activeCh = global.TVChannels.getById(epgChannelId);
    var epg = global.TVEpg.getSchedule(epgChannelId);
    gridEl.innerHTML = '';

    epg.slots.forEach(function (slot) {
      var card = document.createElement('button');
      card.type = 'button';
      card.className = 'epg-wide-card focusable' + (slot.isLive ? ' is-live' : '');
      card.innerHTML =
        '<div class="epg-wide-top">' +
        '  <span class="epg-wide-time">' + slot.start + ' - ' + slot.end + '</span>' +
        (slot.isLive ? '<span class="live-badge"><span class="live-pulse"></span>משודר עכשיו</span>' : '') +
        '</div>' +
        '<div class="epg-wide-title">' + slot.title + '</div>' +
        '<div class="epg-wide-desc">' + slot.desc + '</div>' +
        (slot.isLive
          ? '<div class="channel-card-progress"><div style="width:' + slot.progress + '%"></div></div>'
          : '');

      card.addEventListener('click', function () {
        if (slot.isLive) {
          openPlayer(activeCh.id);
        } else {
          showToast(activeCh.name + ' • ' + slot.title + ' (' + slot.start + ')');
        }
      });
      gridEl.appendChild(card);
    });
  }

  function switchTab(tabName) {
    var tabs = document.querySelectorAll('.nav-pill[data-tab]');
    tabs.forEach(function (t) {
      var active = t.getAttribute('data-tab') === tabName;
      t.classList.toggle('active', active);
      t.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    var views = {
      live: document.getElementById('view-live'),
      epg: document.getElementById('view-epg')
    };

    Object.keys(views).forEach(function (key) {
      if (views[key]) views[key].hidden = key !== tabName;
    });
  }

  function destroyHls() {
    if (hlsInstance) {
      hlsInstance.destroy();
      hlsInstance = null;
    }
  }

  function openPlayer(channelId) {
    activeChannelId = String(channelId);
    var ch = global.TVChannels.getById(activeChannelId);
    var epg = global.TVEpg.getSchedule(activeChannelId);

    var overlay = document.getElementById('player-overlay');
    var video = document.getElementById('live-video');
    var fallback = document.getElementById('player-fallback');

    document.getElementById('player-channel-name').textContent = ch.name;
    document.getElementById('player-program-title').textContent = epg.current.title;
    document.getElementById('player-program-time').textContent = epg.current.start + ' - ' + epg.current.end;
    var fbBadge = document.getElementById('fallback-channel-badge');
    fbBadge.className = 'channel-logo-wrap';
    fbBadge.innerHTML = ch.logoApp;
    document.getElementById('fallback-title').textContent = ch.name + ' • ' + epg.current.title;

    document.querySelectorAll('.switch-ch-btn').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-switch-ch') === activeChannelId);
    });

    stopHeroPreviewStream();
    overlay.hidden = false;
    showPlayerHud();
    destroyHls();
    video.removeAttribute('src');

    if (!ch.streamUrl) {
      fallback.hidden = false;
      global.SpatialNav.focusElement(document.getElementById('fallback-retry-btn'));
      return;
    }

    fallback.hidden = true;
    hlsInstance = attachStreamToVideo(video, ch.streamUrl, function () {
      fallback.hidden = false;
      global.SpatialNav.focusElement(document.getElementById('fallback-retry-btn'));
    });

    global.SpatialNav.focusElement(document.getElementById('player-back-btn'));
  }

  function showPlayerHud() {
    var overlay = document.getElementById('player-overlay');
    if (!overlay || overlay.hidden) return;
    overlay.classList.remove('hud-hidden');
    clearTimeout(hudHideTimer);
    hudHideTimer = setTimeout(function () {
      var fallback = document.getElementById('player-fallback');
      if (!overlay.hidden && (!fallback || fallback.hidden)) {
        overlay.classList.add('hud-hidden');
      }
    }, 4000);
  }

  function closePlayer() {
    var overlay = document.getElementById('player-overlay');
    var video = document.getElementById('live-video');
    clearTimeout(hudHideTimer);
    overlay.classList.remove('hud-hidden');
    destroyHls();
    video.pause();
    video.removeAttribute('src');
    overlay.hidden = true;
    global.SpatialNav.focusElement(document.getElementById('hero-watch-btn'));
    startHeroPreviewStream(global.TVChannels.getById(activeChannelId));
  }

  function openModal(id) {
    var el = document.getElementById(id);
    if (!el) return;
    if (id === 'weather-modal') global.TVWidgets.renderWeatherModal();
    if (id === 'settings-modal') renderSettingsForm();
    el.hidden = false;
    var firstFocusable = el.querySelector('.focusable');
    if (firstFocusable) global.SpatialNav.focusElement(firstFocusable);
  }

  function closeModal(id) {
    var el = document.getElementById(id);
    if (el) el.hidden = true;
    global.SpatialNav.focusElement(document.getElementById('hero-watch-btn'));
  }

  function renderSettingsForm() {
    var container = document.getElementById('settings-fields');
    if (!container) return;
    container.innerHTML = '';

    var defaultCh = localStorage.getItem('israel_tv_default_ch') || '11';
    var chRow = document.createElement('div');
    chRow.innerHTML = '<div style="font-size:24px;font-weight:800;margin-bottom:14px;">ערוץ פתיחה בהפעלת האפליקציה</div>';
    var chBtns = document.createElement('div');
    chBtns.className = 'city-selector';

    global.TVChannels.getAll().forEach(function (ch) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'city-btn focusable' + (ch.id === defaultCh ? ' active' : '');
      btn.textContent = ch.number + ' • ' + ch.name;
      btn.addEventListener('click', function () {
        localStorage.setItem('israel_tv_default_ch', ch.id);
        updateHero(ch.id);
        renderSettingsForm();
        showToast('ערוץ הפתיחה עודכן ל-' + ch.name);
      });
      chBtns.appendChild(btn);
    });

    chRow.appendChild(chBtns);
    container.appendChild(chRow);

    var weatherBtn = document.createElement('button');
    weatherBtn.type = 'button';
    weatherBtn.className = 'btn-secondary focusable';
    weatherBtn.style.alignSelf = 'flex-start';
    weatherBtn.textContent = 'בחר עיר לתחזית מזג אוויר';
    weatherBtn.addEventListener('click', function () {
      closeModal('settings-modal');
      openModal('weather-modal');
    });
    container.appendChild(weatherBtn);
  }

  function bindEvents() {
    // Top nav tabs
    document.querySelectorAll('.nav-pill[data-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        switchTab(btn.getAttribute('data-tab'));
      });
    });

    // Global action buttons
    document.addEventListener('click', function (e) {
      var closeBtn = e.target.closest('[data-close-modal]');
      if (closeBtn) {
        closeModal(closeBtn.getAttribute('data-close-modal'));
        return;
      }

      var switchBtn = e.target.closest('[data-switch-ch]');
      if (switchBtn) {
        openPlayer(switchBtn.getAttribute('data-switch-ch'));
        return;
      }

      var actionEl = e.target.closest('[data-action]');
      if (!actionEl) return;

      var action = actionEl.getAttribute('data-action');
      var ch = global.TVChannels.getById(activeChannelId);

      if (action === 'watch-hero') openPlayer(activeChannelId);
      else if (action === 'epg-watch-live') openPlayer(epgChannelId);
      else if (action === 'player-retry') openPlayer(activeChannelId);
      else if (action === 'close-player') closePlayer();
      else if (action === 'open-weather') openModal('weather-modal');
      else if (action === 'open-settings') openModal('settings-modal');
      else if (action === 'refresh-all') {
        renderLiveCards();
        renderEpgView();
        updateHero(activeChannelId);
        global.TVWidgets.fetchWeather();
        showToast('הנתונים עודכנו');
      }
    });

    // Auto-hide player HUD on inactivity; wake on any remote key or pointer activity
    var playerOverlay = document.getElementById('player-overlay');
    ['mousemove', 'click', 'touchstart'].forEach(function (evtName) {
      playerOverlay.addEventListener(evtName, showPlayerHud);
    });

    // LG Remote Hardware Keys (Back = 461, Ch+ = 427, Ch- = 428, 1/2/3)
    document.addEventListener('keydown', function (e) {
      var playerOpen = !document.getElementById('player-overlay').hidden;
      if (playerOpen) showPlayerHud();

      if (e.key === 'Escape' || e.keyCode === 461) {
        var openModals = document.querySelectorAll('.modal-backdrop:not([hidden])');
        if (openModals.length > 0) {
          e.preventDefault();
          closeModal(openModals[openModals.length - 1].id);
          return;
        }
        if (playerOpen) {
          e.preventDefault();
          closePlayer();
          return;
        }
      }

      // Direct channel keys 1, 2, 3
      if (!e.target.matches('input, textarea')) {
        if (e.key === '1') {
          updateHero('11');
          if (playerOpen) openPlayer('11');
        } else if (e.key === '2') {
          updateHero('12');
          if (playerOpen) openPlayer('12');
        } else if (e.key === '3') {
          updateHero('13');
          if (playerOpen) openPlayer('13');
        } else if (e.keyCode === 427 || e.key === 'PageUp') {
          var order = ['11', '12', '13'];
          var nextId = order[(order.indexOf(activeChannelId) + 1) % order.length];
          updateHero(nextId);
          if (playerOpen) openPlayer(nextId);
        } else if (e.keyCode === 428 || e.key === 'PageDown') {
          var orderRev = ['11', '12', '13'];
          var prevId = orderRev[(orderRev.indexOf(activeChannelId) + orderRev.length - 1) % orderRev.length];
          updateHero(prevId);
          if (playerOpen) openPlayer(prevId);
        }
      }
    });
  }

  function init() {
    global.WebOSBridge.initHardwareKeys();
    global.TVWidgets.startClock();
    global.TVWidgets.fetchWeather();
    global.TVWidgets.initWeatherSearch();

    renderLiveCards();
    renderEpgView();
    updateHero(activeChannelId);

    bindEvents();
    global.SpatialNav.init(document.body);

    // Refresh EPG progress bars every 60s (skip preview stream changes while fullscreen player is open)
    setInterval(function () {
      var overlay = document.getElementById('player-overlay');
      if (overlay && !overlay.hidden) return;
      renderLiveCards();
      updateHero(activeChannelId);
    }, 60000);
  }

  document.addEventListener('DOMContentLoaded', init);
})(window);
