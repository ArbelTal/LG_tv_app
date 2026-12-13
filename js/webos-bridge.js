/**
 * LG webOS TV Bridge
 * Automatically discovers installed TV apps via listLaunchPoints
 * and launches the matching dedicated channel app with zero user setup.
 */
(function (global) {
  'use strict';

  var cachedLaunchPoints = null;

  function isWebOS() {
    return Boolean(global.webOS || global.webOSSystem || global.PalmSystem);
  }

  function findMatchingLaunchPoint(launchPoints, channel) {
    var ids = channel.appIds || [];
    var keywords = channel.matchKeywords || [];

    // 1. Exact ID match
    for (var i = 0; i < ids.length; i++) {
      for (var j = 0; j < launchPoints.length; j++) {
        if (launchPoints[j].id === ids[i]) return launchPoints[j].id;
      }
    }

    // 2. Title / keyword match (e.g. "כאן BOX", "+12", "13+")
    for (var k = 0; k < launchPoints.length; k++) {
      var title = String(launchPoints[k].title || '').toLowerCase();
      var idLower = String(launchPoints[k].id || '').toLowerCase();
      for (var m = 0; m < keywords.length; m++) {
        var kw = keywords[m].toLowerCase();
        if (title.indexOf(kw) !== -1 || idLower.indexOf(kw) !== -1) {
          return launchPoints[k].id;
        }
      }
    }

    return null;
  }

  function tryLaunchIdsSequentially(ids, index, label, fallbackUrl, onStatus) {
    if (index >= ids.length) {
      if (onStatus) onStatus('האפליקציה ' + label + ' לא נמצאה מותקנת — פותח גרסת דפדפן');
      if (fallbackUrl) global.open(fallbackUrl, '_blank', 'noopener,noreferrer');
      return;
    }

    global.webOS.service.request('luna://com.webos.applicationManager', {
      method: 'launch',
      parameters: { id: ids[index] },
      onSuccess: function () {
        if (onStatus) onStatus('מפעיל את ' + label + '...');
      },
      onFailure: function () {
        tryLaunchIdsSequentially(ids, index + 1, label, fallbackUrl, onStatus);
      }
    });
  }

  /**
   * Automatically find and launch the dedicated LG webOS app for a channel.
   */
  function launchChannelApp(channel, onStatus) {
    var label = channel.appName || channel.name;
    var candidateIds = channel.appIds || [];

    if (global.webOS && global.webOS.service && typeof global.webOS.service.request === 'function') {
      if (cachedLaunchPoints) {
        var matchedId = findMatchingLaunchPoint(cachedLaunchPoints, channel);
        if (matchedId) {
          tryLaunchIdsSequentially([matchedId], 0, label, channel.webUrl, onStatus);
          return;
        }
      }

      // Auto-discover installed apps on the TV
      global.webOS.service.request('luna://com.webos.applicationManager', {
        method: 'listLaunchPoints',
        parameters: {},
        onSuccess: function (res) {
          var points = (res && res.launchPoints) || [];
          cachedLaunchPoints = points;
          var foundId = findMatchingLaunchPoint(points, channel);
          if (foundId) {
            tryLaunchIdsSequentially([foundId], 0, label, channel.webUrl, onStatus);
          } else {
            tryLaunchIdsSequentially(candidateIds, 0, label, channel.webUrl, onStatus);
          }
        },
        onFailure: function () {
          tryLaunchIdsSequentially(candidateIds, 0, label, channel.webUrl, onStatus);
        }
      });
      return;
    }

    if (global.PalmSystem && typeof global.PalmSystem.launch === 'function' && candidateIds[0]) {
      global.PalmSystem.launch(candidateIds[0]);
      if (onStatus) onStatus('מפעיל את ' + label + '...');
      return;
    }

    // Desktop / browser preview fallback
    if (onStatus) onStatus('פותח את ' + label + '...');
    if (channel.webUrl) {
      global.open(channel.webUrl, '_blank', 'noopener,noreferrer');
    }
  }

  function initHardwareKeys() {
    if (global.webOSSystem && typeof global.webOSSystem.stageReady === 'function') {
      global.webOSSystem.stageReady();
    }
  }

  global.WebOSBridge = {
    isWebOS: isWebOS,
    launchChannelApp: launchChannelApp,
    initHardwareKeys: initHardwareKeys
  };
})(window);
