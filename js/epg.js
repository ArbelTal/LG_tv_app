/**
 * Israeli TV EPG (Broadcast Schedule) Engine
 * Computes current live show, progress %, next show, and full daily schedule
 * in Asia/Jerusalem time for Kan 11, Keshet 12, and Reshet 13.
 */
(function (global) {
  'use strict';

  var SCHEDULES = {
    '11': [
      { start: '06:00', end: '08:00', title: 'קלמן וסג"ל / הבוקר הזה', desc: 'משדר הבוקר האקטואלי של כאן 11 עם סיכום כותרות הלילה וראיונות.' },
      { start: '08:00', end: '10:00', title: 'עולם הבוקר בכאן', desc: 'מגזין בוקר, תרבות, כלכלה וחברה.' },
      { start: '10:00', end: '12:00', title: 'המרדף — שידור חוזר', desc: 'שעשועון הטריוויה המוביל מול הצ׳ייסרים.' },
      { start: '12:00', end: '14:00', title: 'יומן צהריים', desc: 'עדכוני חדשות שוטפים ופרשנויות מהאולפן.' },
      { start: '14:00', end: '17:00', title: 'כאן תרבות ודוקו', desc: 'רצועת התעודה והתרבות של תאגיד השידור.' },
      { start: '17:00', end: '19:00', title: 'חמש עם כאן חדשות', desc: 'סיכום אירועי היום והתפתחויות בזירה המקומית והעולמית.' },
      { start: '19:00', end: '19:55', title: 'שבע עם איילה חסון', desc: 'אקטואליה, ראיונות ודיונים באולפן המרכזי.' },
      { start: '19:55', end: '21:15', title: 'חדשות הערב — כאן 11', desc: 'המהדורה המרכזית של כאן חדשות עם הכתבים והפרשנים.' },
      { start: '21:15', end: '22:30', title: 'קופה ראשית / פרק מרכזי', desc: 'התוכנית המרכזית של הערב בכאן 11.' },
      { start: '22:30', end: '23:30', title: 'זהו זה! / סאטירה ובידור', desc: 'תוכנית הבידור והסאטירה הקלאסית.' },
      { start: '23:30', end: '06:00', title: 'חדשות הלילה ושידורי כאן BOX', desc: 'מבזקים ורצועת לילה פתוחה.' }
    ],
    '12': [
      { start: '06:15', end: '09:00', title: 'חדשות הבוקר עם ניב רסקין', desc: 'העדכונים החמים, כלכלה, ספורט ופאנל הפרשנים.' },
      { start: '09:00', end: '11:30', title: 'פאולה וליאון / מאסטר שף', desc: 'מגזין לייף סטייל, אירוח ובישול.' },
      { start: '11:30', end: '15:00', title: 'מהדורת היום — חדשות 12', desc: 'שידור חי ממערכת חדשות 12.' },
      { start: '15:00', end: '17:00', title: 'שלוש עם עופר חדד', desc: 'דיווחים חיים, תחקירים וראיונות.' },
      { start: '17:00', end: '18:00', title: 'חמש עם רפי רשף', desc: 'תוכנית האקטואליה והראיונות היומית.' },
      { start: '18:00', end: '19:00', title: 'שש עם עודד בן עמי', desc: 'כל מה שחשוב לקראת המהדורה המרכזית.' },
      { start: '19:00', end: '19:55', title: 'תוכנית חיסכון', desc: 'צרכנות, כלכלה, יוקר המחיה וטיפים לצרכן.' },
      { start: '19:55', end: '21:30', title: 'המהדורה המרכזית — חדשות 12', desc: 'חדשות 12 בהגשת יונית לוי / דני קושמרו.' },
      { start: '21:30', end: '22:45', title: 'הזמר במסכה / ארץ נהדרת', desc: 'שידור הפריים-טיים המרכזי של קשת 12.' },
      { start: '22:45', end: '23:45', title: 'לילה טוב עם גיא פינס / חי בלילה', desc: 'חדשות הבידור והלילה של קשת 12.' },
      { start: '23:45', end: '06:15', title: 'שידורי הלילה של 12+', desc: 'מיטב התוכניות והמבזקים.' }
    ],
    '13': [
      { start: '06:00', end: '09:00', title: 'העולם הבוקר', desc: 'פותחים את היום ברשת 13 עם חדשות, פאנל ואירוח.' },
      { start: '09:00', end: '12:00', title: 'פותחים יום', desc: 'מגזין הבוקר של רשת 13.' },
      { start: '12:00', end: '15:00', title: 'הדו"ח היומי', desc: 'דיונים על נושאי היום, בידור ורשת.' },
      { start: '15:00', end: '17:00', title: 'לפני כולם — חדשות 13', desc: 'עדכוני שטח ופרשנות פוליטית וביטחונית.' },
      { start: '17:00', end: '18:00', title: 'חמש עם שרון גל / אמנון לוי', desc: 'מגזין אקטואליה חי.' },
      { start: '18:00', end: '19:00', title: 'אזור מלחמה / שש', desc: 'פאנל פרשנים ודיווחים חיים.' },
      { start: '19:00', end: '19:55', title: 'הצינור — מהדורה מוקדמת', desc: 'סיפורי רשת, תחקירים וצרכנות.' },
      { start: '19:55', end: '21:25', title: 'המהדורה המרכזית — חדשות 13', desc: 'חדשות 13 בשידור חי מהאולפן.' },
      { start: '21:25', end: '22:45', title: 'האח הגדול / משחקי השף', desc: 'תוכנית הפריים-טיים המרכזית של רשת 13.' },
      { start: '22:45', end: '23:50', title: 'הצינור עם גיא לרר', desc: 'מה קורה ברשת, חשיפות וסיפורים מרגשים.' },
      { start: '23:50', end: '06:00', title: 'היום שהיה ושידורי הלילה', desc: 'סיכום אירועי היום ומבזקים.' }
    ]
  };

  function getIsraelMinutesNow() {
    var now = new Date();
    try {
      var parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Jerusalem',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      }).formatToParts(now);
      var h = 0;
      var m = 0;
      parts.forEach(function (p) {
        if (p.type === 'hour') h = parseInt(p.value, 10);
        if (p.type === 'minute') m = parseInt(p.value, 10);
      });
      return (h % 24) * 60 + m;
    } catch (e) {
      return now.getHours() * 60 + now.getMinutes();
    }
  }

  function toMinutes(hhmm) {
    var parts = hhmm.split(':');
    return parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10);
  }

  function getSchedule(channelId) {
    var list = SCHEDULES[String(channelId)] || SCHEDULES['11'];
    var nowMin = getIsraelMinutesNow();
    var currentIndex = 0;

    var enriched = list.map(function (slot, idx) {
      var sMin = toMinutes(slot.start);
      var eMin = toMinutes(slot.end);
      var isLive = false;
      var progress = 0;

      if (eMin > sMin) {
        isLive = nowMin >= sMin && nowMin < eMin;
        if (isLive) {
          progress = Math.min(100, Math.max(0, Math.round(((nowMin - sMin) / (eMin - sMin)) * 100)));
          currentIndex = idx;
        }
      } else {
        // Overnight slot (e.g. 23:45 - 06:15)
        isLive = nowMin >= sMin || nowMin < eMin;
        if (isLive) {
          var total = (1440 - sMin) + eMin;
          var elapsed = nowMin >= sMin ? (nowMin - sMin) : (1440 - sMin + nowMin);
          progress = Math.min(100, Math.max(0, Math.round((elapsed / total) * 100)));
          currentIndex = idx;
        }
      }

      return Object.assign({}, slot, { isLive: isLive, progress: progress });
    });

    var current = enriched[currentIndex] || enriched[0];
    var next = enriched[(currentIndex + 1) % enriched.length];

    return {
      slots: enriched,
      current: current,
      next: next
    };
  }

  global.TVEpg = {
    getSchedule: getSchedule
  };
})(window);
