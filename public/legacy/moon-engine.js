/* The Ancient Rhythm · moon-engine.js  (load AFTER your main script, just before </body>)
   1. Fixes the "stuck on January" bug (opens on today, rolls over at midnight)
   2. Computes real new/full moons, moon signs & lunar days for ANY year (2024-2036)
   3. Adds NASA Dial-A-Moon imagery, live lunar measurements, and Astronomy Picture of the Day */
(function () {
  'use strict';
  var NASA_KEY = 'DEMO_KEY';              // get a free key at https://api.nasa.gov and paste it here
  var RAD = Math.PI / 180, SYN = 29.530588, DAY = 864e5;
  var SVS_YEAR_IDS = { 2026: 5587, 2027: 5691 };
  var nrm = function (a) { return ((a % 360) + 360) % 360; };
  var jd = function (t) { return t / DAY + 2440587.5; };
  var NAMES = ['New Moon','Waxing Crescent','First Quarter','Waxing Gibbous','Full Moon','Waning Gibbous','Last Quarter','Waning Crescent'];
  var EMO = ['🌑','🌒','🌓','🌔','🌕','🌖','🌗','🌘'];
  var SIGNS = ['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'];
  var GLYPH = ['♈','♉','♊','♋','♌','♍','♎','♏','♐','♑','♒','♓'];
  var SG = SIGNS.map(function (s, i) { return s + ' ' + GLYPH[i]; });

  /* ---------- astronomy (Meeus-style series; phase times typically within ~30 minutes) ---------- */
  function astro(t) {
    var T = (jd(t) - 2451545) / 36525, s = function (x) { return Math.sin(x * RAD); }, c = function (x) { return Math.cos(x * RAD); };
    var L = 218.3164477 + 481267.88123421 * T, D = 297.8501921 + 445267.1114034 * T, M = 357.5291092 + 35999.0502909 * T,
        Mp = 134.9633964 + 477198.8675055 * T, F = 93.272095 + 483202.0175233 * T;
    var lon = nrm(L + 6.289 * s(Mp) + 1.274 * s(2 * D - Mp) + 0.658 * s(2 * D) + 0.214 * s(2 * Mp) - 0.186 * s(M) - 0.114 * s(2 * F));
    var dist = 385001 - 20905 * c(Mp) - 3699 * c(2 * D - Mp) - 2956 * c(2 * D) - 570 * c(2 * Mp);
    var sun = nrm(280.46646 + 36000.76983 * T + 1.914602 * s(M) + 0.019993 * s(2 * M));
    var elong = nrm(lon - sun);
    return { lon: lon, sun: sun, dist: dist, elong: elong, illum: (1 - Math.cos(elong * RAD)) / 2 };
  }
  function nextPhase(start, target) {
    var d = function (t) { return nrm(astro(t).elong - target + 180) - 180; }, t = start, p = d(t);
    for (var i = 0; i < 400; i++) {
      var n = t + 3 * 36e5, q = d(n);
      if (p < 0 && q >= 0) { var a = t, b = n; for (var k = 0; k < 22; k++) { var m = (a + b) / 2; if (d(m) < 0) a = m; else b = m; } return (a + b) / 2; }
      t = n; p = q;
    }
    return null;
  }
  var fmt = function (t) { return new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }); };
  var noonOf = function (d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12).getTime(); };
  function series(target) {
    var out = [], t = Date.UTC(2024, 0, 1), end = Date.UTC(2037, 0, 1);
    while (t < end) { var x = nextPhase(t, target); if (!x) break; out.push(x); t = x + 20 * DAY; }
    return out;
  }

  /* ---------- regenerate the moon date tables for every year (mutates your arrays in place) ---------- */
  var FM = ['Wolf','Snow','Worm','Pink','Flower','Strawberry','Buck','Sturgeon','Harvest',"Hunter's",'Beaver','Cold'];
  var GEN_F = {
    Worm: 'Awakening. The earth softens and the first life stirs beneath the thaw. Release the dead weight of winter and let what is ready to grow begin.',
    Harvest: 'Gathering. The fields are full and the light turns golden. Count what you have grown, give thanks, and set aside what no longer nourishes you.'
  };
  var GEN_N = {
    Aquarius: 'Visionary. New Moon in Aquarius. The old rules loosen. Break the mold and detach from who you were expected to be. Plant a seed for the collective future.',
    Leo: 'Crown. New Moon in Leo. The heart begins a new song. Drop the mask, set an intention for joy, and let your light be seen without apology.'
  };
  var fulls = series(180), news = series(0);
  FULL_MOONS_ARRAY.length = 0; NEW_MOONS_ARRAY.length = 0; REFERENCE_NEW_MOONS.length = 0;
  fulls.forEach(function (t) {
    var d = fmt(t), mo = new Date(t).getMonth(), nm = FM[mo], a = astro(t);
    FULL_MOONS_ARRAY.push({ d: d, z: SG[Math.floor(a.lon / 30)] });
    if (!FULL_MOON_DATA[d]) {
      var any = Object.values(FULL_MOON_DATA).filter(function (e) { return e.n.indexOf(nm) === 0; })[0];
      var clean = any && !/eclipse/i.test(any.n + any.w);
      FULL_MOON_DATA[d] = { n: nm + ' Moon', w: clean ? any.w : (GEN_F[nm] || (any && any.w) || 'The moon is full. Stand in her light and name what has ripened.'), r: any ? any.r : '1. Stand beneath the moon. 2. Breathe slowly. 3. Name what is complete. 4. Say: I am illuminated.' };
    }
  });
  news.forEach(function (t) {
    var d = fmt(t), sign = SIGNS[Math.floor(astro(t).lon / 30)];
    NEW_MOONS_ARRAY.push(d); REFERENCE_NEW_MOONS.push(d);
    if (!NEW_MOON_DATA[d]) {
      var any = Object.values(NEW_MOON_DATA).filter(function (e) { return e.s === sign; })[0];
      var clean = any && !/eclipse/i.test(any.w);
      NEW_MOON_DATA[d] = { s: sign, w: clean ? any.w : (GEN_N[sign] || (any && any.w) || 'The dark moon. Plant an intention in the silence.'), r: any ? any.r : '1. Sit in the dark. 2. Breathe. 3. Whisper your intention. 4. Say: I am new.' };
    }
  });

  /* ---------- accurate replacement for getCelestialData ---------- */
  var PIV = [[0, 'Mar 20'], [90, 'Jun 20'], [180, 'Sep 23'], [270, 'Dec 21']];
  window.getCelestialData = function (date) {
    try {
      var dFull = fmt(date.getTime()), dShort = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      var a = astro(noonOf(date));
      var zod = SG[Math.floor(a.lon / 30)], el = ZOD_ELEMENTS[zod] || 'EARTH', sunZod = SIGNS[Math.floor(a.sun / 30)];
      var isFull = FULL_MOONS_ARRAY.some(function (m) { return m.d === dFull; }), isNew = NEW_MOONS_ARRAY.indexOf(dFull) > -1;
      var waxing = a.elong < 180, idx = Math.floor(((a.elong + 22.5) % 360) / 45);
      if (isNew) idx = 0; else if (isFull) idx = 4; else { if (idx === 0) idx = waxing ? 1 : 7; if (idx === 4) idx = waxing ? 3 : 5; }
      var phase = NAMES[idx], ico = EMO[idx];
      var tDay = getLunarDayAnchor(date) || (Math.floor(a.elong / 360 * SYN) + 1); if (isNew) tDay = 1;
      // exact equinox / solstice day from the Sun's true longitude
      var ds = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime(), s0 = astro(ds).sun, span = nrm(astro(ds + DAY).sun - s0), pivotData = null;
      PIV.forEach(function (p) { if (nrm(p[0] - s0) < span) pivotData = PIVOT_DATA[p[1]]; });
      var isEvent = date.getFullYear() === 2026 ? CELESTIAL_EVENTS[dShort] : null; // retrograde/eclipse list is 2026-only
      var fm = FULL_MOON_DATA[dFull], nm = NEW_MOON_DATA[dFull], whisper, ritual, affirm;
      if (pivotData) { whisper = pivotData.w; ritual = pivotData.r; affirm = 'I am balanced. I am whole.'; }
      else if (isFull && fm) { whisper = fm.w; ritual = fm.r; affirm = 'I am illuminated.'; }
      else if (isNew && nm) { whisper = nm.w; ritual = nm.r; affirm = 'I am new.'; }
      else { var c = getDynamicContent(phase, zod, date.getDate()); whisper = c.whisper; ritual = c.ritual; affirm = getAffirmation(el); }
      var shadow = isNew ? (SHADOW_WORK[zod.split(' ')[0]] || 'What is hidden?') : '';
      return { phase: phase, ico: ico, zod: zod, sunZod: sunZod, tDay: tDay, el: el, elColor: ELEMENTS[el], dStr: dShort, year: date.getFullYear(),
               isFull: isFull, isNew: isNew, isPivot: pivotData, isEvent: isEvent, archetype: isFull ? fm : null, whisper: whisper, ritual: ritual, shadow: shadow, affirm: affirm };
    } catch (e) { console.log('Celestial calc error', e); return { phase: 'Moon', ico: '🌑', zod: 'Aries ♈', sunZod: 'Aries', tDay: 1, el: 'FIRE', elColor: '#fff', dStr: '', year: 2026, isFull: false, isNew: false, isPivot: null, isEvent: null, archetype: null, whisper: 'Quiet.', ritual: 'Breathe.', shadow: '', affirm: '' }; }
  };

  /* ---------- NASA lunar observatory + Astronomy Picture of the Day ---------- */
  var css = document.createElement('style');
  css.textContent = '.eng-row{display:flex;gap:14px;align-items:center;flex-wrap:wrap;justify-content:center}' +
    '.eng-stat{font-family:Quicksand,sans-serif;font-size:.82rem;line-height:1.8;text-align:left;color:#f0e8f5}.eng-stat b{color:var(--gold);font-weight:600}' +
    '.eng-cap{font-size:.72rem;opacity:.95;margin-top:9px;line-height:1.7;font-style:normal;text-align:left;color:#ded2e8}' +
    '.cycle-wheel{background:rgba(0,0,0,.35);border-radius:16px;max-width:100%}';
  document.head.appendChild(css);
  var frag = document.createElement('div');
  frag.innerHTML =
    '<div class="wisdom-card" style="border-left-color:var(--moon-glow)"><span class="wisdom-label">NASA LIVE · LUNAR OBSERVATORY</span><div class="eng-row">' +
    '<div id="nasaMoon" style="width:150px;height:150px;border-radius:50%;overflow:hidden;box-shadow:0 0 28px var(--aura);background:#020105"></div><div class="eng-stat" id="nasaStats">Connecting to NASA…</div></div><div class="eng-cap" id="nasaSrc" role="status" aria-live="polite">NASA Dial-A-Moon is loading.</div></div>' +
    '<div class="wisdom-card" id="apodCard" style="display:none;border-left-color:var(--zodiac)"><span class="wisdom-label">NASA · ASTRONOMY PICTURE OF THE DAY</span><div id="apodBody"></div></div>';
  var dash = document.getElementById('oracleDash'), anchor = dash.querySelector('.wisdom-card');
  while (frag.firstChild) dash.insertBefore(frag.firstChild, anchor);

  /* The annual 730px NASA SVS frames keep the real image available if a
     browser blocks the JSON API request. */
  function annualMoonFrame(t) {
    var date = new Date(t), year = date.getUTCFullYear(), id = SVS_YEAR_IDS[year];
    if (!id) return null;
    var yearStart = Date.UTC(year, 0, 1);
    var hoursInYear = (Date.UTC(year + 1, 0, 1) - yearStart) / 36e5;
    var hour = Math.round((t - yearStart) / 36e5), frame = Math.min(hoursInYear, Math.max(1, hour + 1));
    var group = Math.floor(id / 100) * 100;
    var base = 'https://svs.gsfc.nasa.gov/vis/a000000/a00' + group + '/a00' + id + '/';
    return {
      image: base + 'frames/730x730_1x1_30p/moon.' + String(frame).padStart(4, '0') + '.jpg',
      page: 'https://svs.gsfc.nasa.gov/' + id + '/'
    };
  }

  /* Both pages use NASA's official Dial-A-Moon API and original 730px image. */
  var seq = 0;
  function cosmos(date) {
    var my = ++seq;
    var isToday = date.toDateString() === new Date().toDateString();
    var t = isToday ? Date.now() : noonOf(date);
    var requestTime = new Date(t).toISOString().slice(0, 16);
    var url = 'https://svs.gsfc.nasa.gov/api/dialamoon/' + requestTime;
    var stats = document.getElementById('nasaStats');
    var src = document.getElementById('nasaSrc');
    var box = document.getElementById('nasaMoon');
    stats.textContent = 'Loading live lunar measurements…';
    src.textContent = 'Requesting the real Moon image from NASA / GSFC…';
    box.innerHTML = '';

    fetch(url).then(function (r) {
      if (!r.ok) throw new Error('NASA returned HTTP ' + r.status);
      return r.json();
    }).then(function (data) {
      if (my !== seq) return;
      var imageUrl = data && data.image && data.image.url;
      if (typeof imageUrl !== 'string' || !/^https:\/\/svs\.gsfc\.nasa\.gov\//.test(imageUrl)) {
        throw new Error('NASA did not return a verified NASA image URL.');
      }

      var phase = Number(data.phase), age = Number(data.age), distance = Number(data.distance), diameter = Number(data.diameter);
      if (![phase, age, distance, diameter].every(Number.isFinite)) throw new Error('NASA lunar measurements were incomplete.');

      stats.innerHTML = '<b>Illuminated</b> ' + phase.toFixed(1) + '%<br><b>Moon age</b> ' + age.toFixed(1) + ' days<br><b>Distance</b> ' + Math.round(distance).toLocaleString() + ' km<br><b>Angular size</b> ' + (diameter / 60).toFixed(2) + ' arcmin<br><b>Light travel</b> ' + (distance / 299792.458).toFixed(3) + ' s';

      var img = new Image();
      img.alt = 'Real lunar image from NASA Dial-A-Moon, ' + (data.time || requestTime) + ' UTC';
      img.style.cssText = 'display:block;width:100%;height:100%;object-fit:cover';
      img.onload = function () {
        if (my === seq) { box.innerHTML = ''; box.appendChild(img); }
      };
      var annualFrame = annualMoonFrame(t), usedAnnualFrame = false;
      img.onerror = function () {
        if (my !== seq) return;
        if (annualFrame && !usedAnnualFrame) {
          usedAnnualFrame = true;
          img.src = annualFrame.image;
          return;
        }
        src.textContent = 'NASA returned lunar measurements, but its image could not be displayed. No illustration has been substituted.';
      };
      img.src = imageUrl;

      var nasaApp = annualFrame ? annualFrame.page : 'https://svs.gsfc.nasa.gov/gallery/moonphase/';
      src.innerHTML = 'Live image and measurements from <a href="' + nasaApp + '" target="_blank" rel="noopener">NASA Dial-A-Moon</a> · NASA / GSFC Scientific Visualization Studio · Lunar Reconnaissance Orbiter data. Time: ' + (data.time || requestTime) + ' UTC.';
    }).catch(function () {
      if (my !== seq) return;
      var annualFrame = annualMoonFrame(t);
      var nasaYear = new Date(t).getUTCFullYear();
      stats.innerHTML = '<b>Illuminated</b> ' + calc.ill.toFixed(1) + '%<br><b>Moon age</b> ' + calc.age.toFixed(1) + ' days<br><b>Distance</b> ' + Math.round(calc.dist).toLocaleString() + ' km<br><b>Angular size</b> ' + (calc.diam / 60).toFixed(2) + ' arcmin';
      box.innerHTML = '';
      if (!annualFrame) {
        stats.textContent = 'NASA lunar measurements are temporarily unavailable.';
        src.textContent = 'NASA Dial-A-Moon could not be reached, and there is no published annual image set for this year. No illustration has been substituted.';
        return;
      }
      var fallbackImg = new Image();
      fallbackImg.alt = 'NASA / GSFC Moon Phase and Libration image, ' + nasaYear + ', based on Lunar Reconnaissance Orbiter data';
      fallbackImg.style.cssText = 'display:block;width:100%;height:100%;object-fit:cover';
      fallbackImg.onload = function () { if (my === seq) { box.innerHTML = ''; box.appendChild(fallbackImg); } };
      fallbackImg.onerror = function () {
        if (my === seq) src.textContent = 'NASA could not deliver its Moon image just now. Please try again later. No illustration has been substituted.';
      };
      fallbackImg.src = annualFrame.image;
      src.innerHTML = 'NASA / GSFC annual lunar image: <a href="' + annualFrame.page + '" target="_blank" rel="noopener">Moon Phase and Libration</a> · Lunar Reconnaissance Orbiter data. Measurements are calculated locally because the live NASA data request was unavailable.';
    });
  }

  var _upd = window.updateDash; window.updateDash = function (d) { _upd(d); cosmos(d); };

  /* APOD */
  fetch('https://api.nasa.gov/planetary/apod?api_key=' + NASA_KEY).then(function (r) { return r.json(); }).then(function (j) {
    if (!j || !j.title) return;
    var b = document.getElementById('apodBody'), media = j.media_type === 'image' ? '<img src="' + (j.url) + '" style="width:100%;border-radius:14px;margin-top:6px" alt="">' : '<a class="explore-btn" href="' + j.url + '" target="_blank" rel="noopener">WATCH ↗</a>';
    b.innerHTML = '<div class="wisdom-text" style="font-size:1.05rem">' + j.title.replace(/</g, '&lt;') + '</div>' + media + '<div class="eng-cap">' + (j.copyright ? '© ' + j.copyright.replace(/</g, '&lt;') + ' · ' : '') + (j.date || '') + ' · NASA APOD</div>';
    document.getElementById('apodCard').style.display = 'block';
  }).catch(function () {});

  /* ---------- today-aware navigation (the January fix) ---------- */
  window.changeMonth = function (n) { activeD = new Date(activeD.getFullYear(), activeD.getMonth() + n, 1); render(); };
  function goToday() { var n = new Date(); activeD = new Date(n); selectedDate = n.toDateString(); render(); updateDash(n); }
  var nb = document.createElement('button'); nb.className = 'nav-btn'; nb.textContent = '☾ TODAY'; nb.onclick = goToday;
  document.querySelector('.nav-container').appendChild(nb);
  var lastDay = new Date().toDateString();
  function tick() { var n = new Date(); if (n.toDateString() !== lastDay) { var wasToday = selectedDate === lastDay; lastDay = n.toDateString(); if (wasToday) goToday(); else render(); } }
  setInterval(tick, 60000); document.addEventListener('visibilitychange', function () { if (!document.hidden) tick(); });

  window.__astro = { astro: astro, nextPhase: nextPhase };   // handy for testing in the console
  goToday();
})();
