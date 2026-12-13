/**
 * Israeli TV Channels Configuration (11 Kan Box, 12 Keshet, 13 Reshet)
 * Zero-config: includes candidate webOS App IDs and title keywords
 * for automatic detection on LG Smart TVs.
 */
(function (global) {
  'use strict';

  var LOGOS = {
    '11': {
      badge: '<img src="assets/logos/kan11.png" alt="כאן 11" class="ch-logo-img ch-logo-wide" />',
      app: '<img src="assets/logos/kan11.png" alt="כאן BOX" class="app-logo-img" />'
    },
    '12': {
      badge: '<img src="assets/logos/keshet12.png" alt="קשת 12" class="ch-logo-img" />',
      app: '<img src="assets/logos/keshet12.png" alt="12+ קשת" class="app-logo-img" />'
    },
    '13': {
      badge: '<img src="assets/logos/reshet13.png" alt="רשת 13" class="ch-logo-img" />',
      app: '<img src="assets/logos/reshet13.png" alt="רשת 13" class="app-logo-img" />'
    }
  };

  var CHANNELS = [
    {
      id: '11',
      number: '11',
      name: 'כאן 11',
      appName: 'כאן BOX',
      appIds: ['com.kan.tv', 'il.org.kan.kanbox', 'com.kan.box', 'il.co.kan.app'],
      matchKeywords: ['כאן', 'kan'],
      streamUrl: 'https://kancdn.medonecdn.net/livehls/oil/kancdn-live/live/kan11/live.livx/playlist.m3u8',
      webUrl: 'https://www.kan.org.il/live/',
      accent: '#18c97e',
      cardBg: 'linear-gradient(135deg, rgba(16, 48, 36, 0.82), rgba(10, 16, 14, 0.95))',
      dockBg: 'linear-gradient(135deg, #18c97e, #0d9460)',
      tagline: 'שידור חי • תאגיד השידור הישראלי'
    },
    {
      id: '12',
      number: '12',
      name: 'קשת 12',
      appName: '12+ קשת',
      appIds: ['com.keshet.mako', 'com.keshet.12plus', 'il.co.mako.tv', 'com.mako.tv', 'com.keshet.tv12'],
      matchKeywords: ['12+', '+12', 'קשת', 'mako', 'keshet'],
      streamUrl: 'https://r.il.cdn-redge.media/livehls/oil/freetv/live/keshet_12/live.livx/playlist.m3u8',
      webUrl: 'https://www.mako.co.il/mako-vod-live-tv/VOD-6540b8dcb64fd31006.htm',
      accent: '#18c97e',
      cardBg: 'linear-gradient(135deg, rgba(16, 48, 36, 0.82), rgba(10, 16, 14, 0.95))',
      dockBg: 'linear-gradient(135deg, #18c97e, #0d9460)',
      tagline: 'שידור חי • קשת 12 וחדשות 12'
    },
    {
      id: '13',
      number: '13',
      name: 'רשת 13',
      appName: '13+ רשת',
      appIds: ['com.reshet.tv', 'com.reshet.13plus', 'il.co.reshet.tv', 'com.reshet.13'],
      matchKeywords: ['13+', 'רשת', 'reshet'],
      streamUrl: 'https://r.il.cdn-redge.media/livehls/oil/freetv/live/reshet_13/live.livx/playlist.m3u8',
      webUrl: 'https://13tv.co.il/live/',
      accent: '#18c97e',
      cardBg: 'linear-gradient(135deg, rgba(16, 48, 36, 0.82), rgba(10, 16, 14, 0.95))',
      dockBg: 'linear-gradient(135deg, #18c97e, #0d9460)',
      tagline: 'שידור חי • רשת 13 וחדשות 13'
    }
  ];

  function getChannels() {
    return CHANNELS.map(function (ch) {
      return Object.assign({}, ch, {
        logoBadge: LOGOS[ch.id] ? LOGOS[ch.id].badge : ch.number,
        logoApp: LOGOS[ch.id] ? LOGOS[ch.id].app : ch.number
      });
    });
  }

  function getChannelById(id) {
    var list = getChannels();
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === String(id)) return list[i];
    }
    return list[0];
  }

  global.TVChannels = {
    getAll: getChannels,
    getById: getChannelById
  };
})(window);
