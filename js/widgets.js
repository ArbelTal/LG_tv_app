/**
 * Live Clock, Weather Forecast (Open-Meteo) & Random Hebrew Wikipedia Widget
 * Uses ES5 + Promise .then() for full compatibility with all LG webOS TV versions.
 */
(function (global) {
  'use strict';

  var CITIES = [
    { id: 'tel-aviv', name: 'תל אביב', lat: 32.0853, lon: 34.7818 },
    { id: 'jerusalem', name: 'ירושלים', lat: 31.7683, lon: 35.2137 },
    { id: 'haifa', name: 'חיפה', lat: 32.794, lon: 34.9896 },
    { id: 'beer-sheva', name: 'באר שבע', lat: 31.2518, lon: 34.7913 },
    { id: 'eilat', name: 'אילת', lat: 29.5577, lon: 34.9519 }
  ];

  var SVG_ICONS = {
    sun:
      '<svg viewBox="0 0 64 64" aria-hidden="true">' +
      '<circle cx="32" cy="32" r="14" fill="#fbbf24"/>' +
      '<g stroke="#fbbf24" stroke-width="4" stroke-linecap="round">' +
      '<line x1="32" y1="6" x2="32" y2="13"/><line x1="32" y1="51" x2="32" y2="58"/>' +
      '<line x1="6" y1="32" x2="13" y2="32"/><line x1="51" y1="32" x2="58" y2="32"/>' +
      '<line x1="13.6" y1="13.6" x2="18.6" y2="18.6"/><line x1="45.4" y1="45.4" x2="50.4" y2="50.4"/>' +
      '<line x1="50.4" y1="13.6" x2="45.4" y2="18.6"/><line x1="18.6" y1="45.4" x2="13.6" y2="50.4"/>' +
      '</g></svg>',
    partly:
      '<svg viewBox="0 0 64 64" aria-hidden="true">' +
      '<circle cx="24" cy="24" r="11" fill="#fbbf24"/>' +
      '<g stroke="#fbbf24" stroke-width="3.2" stroke-linecap="round">' +
      '<line x1="24" y1="5" x2="24" y2="10"/><line x1="5" y1="24" x2="10" y2="24"/>' +
      '<line x1="10.5" y1="10.5" x2="14" y2="14"/><line x1="37.5" y1="10.5" x2="34" y2="14"/>' +
      '</g>' +
      '<path d="M22 48h24a10 10 0 0 0 1-20 13 13 0 0 0-25-3 11 11 0 0 0 0 23z" fill="#e2e8f0"/>' +
      '</svg>',
    cloud:
      '<svg viewBox="0 0 64 64" aria-hidden="true">' +
      '<path d="M18 48h28a11 11 0 0 0 2-21.8A14 14 0 0 0 21 22a12 12 0 0 0-3 26z" fill="#cbd5e1"/>' +
      '</svg>',
    fog:
      '<svg viewBox="0 0 64 64" aria-hidden="true">' +
      '<path d="M18 36h28a10 10 0 0 0 2-19.8A13 13 0 0 0 22 13a11 11 0 0 0-4 23z" fill="#94a3b8"/>' +
      '<g stroke="#cbd5e1" stroke-width="4" stroke-linecap="round">' +
      '<line x1="14" y1="44" x2="50" y2="44"/><line x1="18" y1="52" x2="46" y2="52"/>' +
      '</g></svg>',
    rain:
      '<svg viewBox="0 0 64 64" aria-hidden="true">' +
      '<path d="M18 40h28a10 10 0 0 0 2-19.8A13 13 0 0 0 22 16a11 11 0 0 0-4 24z" fill="#cbd5e1"/>' +
      '<g stroke="#38bdf8" stroke-width="4" stroke-linecap="round">' +
      '<line x1="22" y1="46" x2="19" y2="55"/><line x1="32" y1="46" x2="29" y2="55"/><line x1="42" y1="46" x2="39" y2="55"/>' +
      '</g></svg>',
    storm:
      '<svg viewBox="0 0 64 64" aria-hidden="true">' +
      '<path d="M18 38h28a10 10 0 0 0 2-19.8A13 13 0 0 0 22 14a11 11 0 0 0-4 24z" fill="#94a3b8"/>' +
      '<polygon points="34,40 24,52 31,52 28,60 40,47 33,47" fill="#fbbf24"/>' +
      '</svg>'
  };

  var WMO_MAP = {
    0: { svg: SVG_ICONS.sun, text: 'בהיר' },
    1: { svg: SVG_ICONS.partly, text: 'בהיר בעיקר' },
    2: { svg: SVG_ICONS.partly, text: 'מעונן חלקית' },
    3: { svg: SVG_ICONS.cloud, text: 'מעונן' },
    45: { svg: SVG_ICONS.fog, text: 'ערפל' },
    48: { svg: SVG_ICONS.fog, text: 'ערפל' },
    51: { svg: SVG_ICONS.rain, text: 'טפטוף קל' },
    53: { svg: SVG_ICONS.rain, text: 'טפטוף' },
    55: { svg: SVG_ICONS.rain, text: 'טפטוף חזק' },
    61: { svg: SVG_ICONS.rain, text: 'גשם קל' },
    63: { svg: SVG_ICONS.rain, text: 'גשם' },
    65: { svg: SVG_ICONS.storm, text: 'גשם חזק' },
    80: { svg: SVG_ICONS.rain, text: 'ממטרים קלים' },
    81: { svg: SVG_ICONS.rain, text: 'ממטרים' },
    82: { svg: SVG_ICONS.storm, text: 'ממטרים חזקים' },
    95: { svg: SVG_ICONS.storm, text: 'סופת רעמים' },
    96: { svg: SVG_ICONS.storm, text: 'סופת רעמים' },
    99: { svg: SVG_ICONS.storm, text: 'סופת רעמים' }
  };

  var selectedCityId = localStorage.getItem('israel_tv_city') || 'tel-aviv';
  var customCity = null;
  try {
    customCity = JSON.parse(localStorage.getItem('israel_tv_city_obj_v1') || 'null');
  } catch (e) {
    customCity = null;
  }
  var latestWeather = null;
  var latestWiki = null;

  function getWeatherInfo(code) {
    return WMO_MAP[code] || { svg: SVG_ICONS.partly, text: 'נאה' };
  }

  function startClock() {
    var timeEl = document.getElementById('clock-time');
    var dateEl = document.getElementById('clock-date');

    function pad(n) {
      return n < 10 ? '0' + n : String(n);
    }

    function tick() {
      var now = new Date();
      try {
        timeEl.textContent = now.toLocaleTimeString('he-IL', {
          timeZone: 'Asia/Jerusalem',
          hour: '2-digit',
          minute: '2-digit'
        });
        dateEl.textContent = now.toLocaleDateString('he-IL', {
          timeZone: 'Asia/Jerusalem',
          weekday: 'short',
          day: 'numeric',
          month: 'short'
        });
      } catch (e) {
        timeEl.textContent = pad(now.getHours()) + ':' + pad(now.getMinutes());
        dateEl.textContent = now.toLocaleDateString();
      }
    }

    tick();
    setInterval(tick, 15000);
  }

  function getSelectedCity() {
    if (customCity && customCity.id === selectedCityId) {
      return customCity;
    }
    for (var i = 0; i < CITIES.length; i++) {
      if (CITIES[i].id === selectedCityId) return CITIES[i];
    }
    return CITIES[0];
  }

  function selectCustomCity(cityObj) {
    customCity = cityObj;
    selectedCityId = cityObj.id;
    localStorage.setItem('israel_tv_city', selectedCityId);
    localStorage.setItem('israel_tv_city_obj_v1', JSON.stringify(cityObj));
    var resultsEl = document.getElementById('city-search-results');
    if (resultsEl) {
      resultsEl.innerHTML = '';
      resultsEl.hidden = true;
    }
    fetchWeather(selectedCityId);
  }

  function searchCity(query) {
    var resultsEl = document.getElementById('city-search-results');
    if (!resultsEl) return;
    var trimmed = (query || '').trim();
    if (!trimmed) {
      resultsEl.hidden = true;
      resultsEl.innerHTML = '';
      return;
    }

    resultsEl.hidden = false;
    resultsEl.innerHTML = '<span style="font-size:20px;color:#cbd5d0;">מחפש ישוב...</span>';

    var url =
      'https://geocoding-api.open-meteo.com/v1/search?name=' +
      encodeURIComponent(trimmed) +
      '&count=6&language=he&format=json';

    fetch(url)
      .then(function (res) {
        if (!res.ok) throw new Error('Geo HTTP ' + res.status);
        return res.json();
      })
      .then(function (data) {
        var list = (data && data.results) || [];
        resultsEl.innerHTML = '';
        if (list.length === 0) {
          resultsEl.innerHTML = '<span style="font-size:20px;color:#fca5a5;">לא נמצאו תוצאות עבור "' + trimmed + '"</span>';
          return;
        }
        list.forEach(function (item) {
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'city-btn focusable';
          var sub = item.admin1 || item.country || '';
          btn.textContent = item.name + (sub ? ' • ' + sub : '');
          btn.addEventListener('click', function () {
            selectCustomCity({
              id: 'custom-' + item.id,
              name: item.name,
              lat: item.latitude,
              lon: item.longitude
            });
          });
          resultsEl.appendChild(btn);
        });
        var firstResult = resultsEl.querySelector('.focusable');
        if (firstResult && global.SpatialNav) {
          global.SpatialNav.focusElement(firstResult);
        }
      })
      .catch(function () {
        resultsEl.innerHTML = '<span style="font-size:20px;color:#fca5a5;">שגיאה בחיפוש, נסה שוב</span>';
      });
  }

  function fetchWeather(cityId) {
    if (cityId) {
      selectedCityId = cityId;
      localStorage.setItem('israel_tv_city', selectedCityId);
    }
    var city = getSelectedCity();
    var url =
      'https://api.open-meteo.com/v1/forecast?latitude=' +
      city.lat +
      '&longitude=' +
      city.lon +
      '&current=temperature_2m,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=Asia%2FJerusalem&forecast_days=3';

    var iconEl = document.getElementById('weather-icon');
    var tempEl = document.getElementById('weather-temp');
    var cityEl = document.getElementById('weather-city');

    cityEl.textContent = city.name;

    fetch(url)
      .then(function (res) {
        if (!res.ok) throw new Error('Weather HTTP ' + res.status);
        return res.json();
      })
      .then(function (data) {
        latestWeather = { city: city, data: data };
        var current = data.current || {};
        var info = getWeatherInfo(current.weather_code);
        iconEl.innerHTML = info.svg;
        tempEl.textContent = Math.round(current.temperature_2m) + '°';
        renderWeatherModal();
      })
      .catch(function (err) {
        iconEl.innerHTML = SVG_ICONS.partly;
        tempEl.textContent = '22°';
        console.warn('Weather fallback:', err);
      });
  }

  function renderWeatherModal() {
    var selector = document.getElementById('city-selector');
    var body = document.getElementById('weather-modal-body');
    if (!selector || !body) return;

    selector.innerHTML = '';
    var listToShow = CITIES.slice();
    if (customCity && selectedCityId === customCity.id) {
      listToShow.unshift(customCity);
    }
    listToShow.forEach(function (c) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'city-btn focusable' + (c.id === selectedCityId ? ' active' : '');
      btn.textContent = c.name;
      btn.addEventListener('click', function () {
        fetchWeather(c.id);
      });
      selector.appendChild(btn);
    });

    if (!latestWeather || !latestWeather.data) {
      body.innerHTML = '<p>טוען תחזית מזג אוויר...</p>';
      return;
    }

    var current = latestWeather.data.current;
    var daily = latestWeather.data.daily;
    var curInfo = getWeatherInfo(current.weather_code);

    var html =
      '<div style="display:flex;align-items:center;justify-content:space-between;padding:10px 0;">' +
      '<div><div style="font-size:56px;font-weight:900;line-height:1.1;display:flex;align-items:center;">' +
      '<span>' + Math.round(current.temperature_2m) + '°C</span>' +
      '<span class="weather-current-icon">' + curInfo.svg + '</span>' +
      '</div><div style="font-size:24px;color:#cbd5e1;margin-top:8px;">' +
      latestWeather.city.name +
      ' • ' +
      curInfo.text +
      ' • רוח ' +
      Math.round(current.wind_speed_10m) +
      ' קמ"ש</div></div></div>' +
      '<div class="weather-forecast-grid">';

    for (var i = 0; i < (daily.time || []).length; i++) {
      var dInfo = getWeatherInfo(daily.weather_code[i]);
      var dayLabel =
        i === 0 ? 'היום' : i === 1 ? 'מחר' : new Date(daily.time[i]).toLocaleDateString('he-IL', { weekday: 'long' });
      html +=
        '<div class="weather-day-card">' +
        '<div style="font-size:24px;font-weight:800;">' + dayLabel + '</div>' +
        '<div class="weather-day-icon">' + dInfo.svg + '</div>' +
        '<div style="font-size:22px;color:#cbd5e1;">' + dInfo.text + '</div>' +
        '<div style="font-size:26px;font-weight:800;">' +
        Math.round(daily.temperature_2m_max[i]) + '° / ' +
        '<span style="color:#94a3b8;">' + Math.round(daily.temperature_2m_min[i]) + '°</span>' +
        '</div></div>';
    }
    html += '</div>';
    body.innerHTML = html;
  }

  function applyWikiArticle(chosen) {
    var titleEl = document.getElementById('wiki-title');
    var extractEl = document.getElementById('wiki-extract');
    var imgEl = document.getElementById('wiki-img');
    var placeholderEl = document.getElementById('wiki-img-placeholder');

    latestWiki = chosen;
    titleEl.textContent = chosen.title || 'ערך מויקיפדיה';
    extractEl.textContent = chosen.extract || '';

    var thumb = (chosen.thumbnail && chosen.thumbnail.source) || (chosen.originalimage && chosen.originalimage.source);
    if (thumb) {
      imgEl.src = thumb;
      imgEl.alt = chosen.title || 'תמונה מויקיפדיה';
      imgEl.style.display = 'block';
      placeholderEl.style.display = 'none';
    } else {
      imgEl.removeAttribute('src');
      imgEl.style.display = 'none';
      placeholderEl.style.display = 'flex';
    }

    var modalTitle = document.getElementById('wiki-modal-title');
    var modalExtract = document.getElementById('wiki-modal-extract');
    var modalImg = document.getElementById('wiki-modal-img');
    var modalLink = document.getElementById('wiki-modal-link');
    if (modalTitle) modalTitle.textContent = chosen.title || '';
    if (modalExtract) modalExtract.textContent = chosen.extract || '';
    if (modalImg) {
      if (thumb) {
        modalImg.src = thumb;
        modalImg.style.display = 'block';
      } else {
        modalImg.style.display = 'none';
      }
    }
    if (modalLink && chosen.content_urls && chosen.content_urls.desktop) {
      modalLink.href = chosen.content_urls.desktop.page;
    }
  }

  function fetchRandomWikipedia() {
    var titleEl = document.getElementById('wiki-title');
    titleEl.textContent = 'טוען ערך מויקיפדיה...';

    var attemptsLeft = 4;
    var lastData = null;

    function tryNext() {
      if (attemptsLeft <= 0) {
        applyWikiArticle(
          lastData || {
            title: 'ירושלים',
            extract: 'ירושלים היא עיר הבירה של מדינת ישראל והעיר הגדולה ביותר בה. העיר משלבת היסטוריה בת אלפי שנים עם תרבות מודרנית.',
            thumbnail: null,
            content_urls: { desktop: { page: 'https://he.wikipedia.org/wiki/%D7%99%D7%A8%D7%95%D7%A9%D7%9C%D7%99%D7%9D' } }
          }
        );
        return;
      }
      attemptsLeft -= 1;

      fetch('https://he.wikipedia.org/api/rest_v1/page/random/summary')
        .then(function (res) {
          if (!res.ok) throw new Error('Wiki HTTP ' + res.status);
          return res.json();
        })
        .then(function (data) {
          lastData = data;
          if (data.thumbnail && data.thumbnail.source && data.extract) {
            applyWikiArticle(data);
          } else {
            tryNext();
          }
        })
        .catch(function () {
          tryNext();
        });
    }

    tryNext();
  }

  function initWeatherSearch() {
    var form = document.getElementById('city-search-form');
    var input = document.getElementById('city-search-input');
    if (!form || !input) return;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      searchCity(input.value);
    });
  }

  global.TVWidgets = {
    startClock: startClock,
    fetchWeather: fetchWeather,
    renderWeatherModal: renderWeatherModal,
    initWeatherSearch: initWeatherSearch,
    fetchRandomWikipedia: fetchRandomWikipedia,
    getLatestWiki: function () { return latestWiki; }
  };
})(window);
