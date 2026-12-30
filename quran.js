(function () {
  'use strict';
  var DATA = "الفاتحة:7,البقرة:286,آل عمران:200,النساء:176,المائدة:120,الأنعام:165,الأعراف:206,الأنفال:75,التوبة:129,يونس:109,هود:123,يوسف:111,الرعد:43,إبراهيم:52,الحجر:99,النحل:128,الإسراء:111,الكهف:110,مريم:98,طه:135,الأنبياء:112,الحج:78,المؤمنون:118,النور:64,الفرقان:77,الشعراء:227,النمل:93,القصص:88,العنكبوت:69,الروم:60,لقمان:34,السجدة:30,الأحزاب:73,سبأ:54,فاطر:45,يس:83,الصافات:182,ص:88,الزمر:75,غافر:85,فصلت:54,الشورى:53,الزخرف:89,الدخان:59,الجاثية:37,الأحقاف:35,محمد:38,الفتح:29,الحجرات:18,ق:45,الذاريات:60,الطور:49,النجم:62,القمر:55,الرحمن:78,الواقعة:96,الحديد:29,المجادلة:22,الحشر:24,الممتحنة:13,الصف:14,الجمعة:11,المنافقون:11,التغابن:18,الطلاق:12,التحريم:12,الملك:30,القلم:52,الحاقة:52,المعارج:44,نوح:28,الجن:28,المزمل:20,المدثر:56,القيامة:40,الإنسان:31,المرسلات:50,النبأ:40,النازعات:46,عبس:42,التكوير:29,الانفطار:19,المطففين:36,الانشقاق:25,البروج:22,الطارق:17,الأعلى:19,الغاشية:26,الفجر:30,البلد:20,الشمس:15,الليل:21,الضحى:11,الشرح:8,التين:8,العلق:19,القدر:5,البينة:8,الزلزلة:8,العاديات:11,القارعة:11,التكاثر:8,العصر:3,الهمزة:9,الفيل:5,قريش:4,الماعون:7,الكوثر:3,الكافرون:6,النصر:3,المسد:5,الإخلاص:4,الفلق:5,الناس:6";
  var SURAHS = DATA.split(',').map(function (x, i) { var p = x.split(':'); return { n: i + 1, name: p[0], ayahs: +p[1] }; });
  var nf = new Intl.NumberFormat('ar-EG');
  var $ = function (id) { return document.getElementById(id); };

  /* ---------- المصادر ----------
     التلاوات: mp3quran.net (سيرفر cdn.mp3quran.net). ملفات السور كاملة + بيانات توقيت الآيات
     من نفس المصدر (api/v3/ayat_timing) بنفس معرّف المصحف، فالتزامن حقيقي مش تقديري. */
  var RECITERS = [
    { id: 'afasy', name: 'مشاري العفاسي', short: 'العفاسي', read: 123, slug: 'mishary-alafasy' },
    { id: 'husary', name: 'محمود خليل الحصري', short: 'الحصري', read: 118, slug: 'mahmoud-husary' },
    { id: 'luhaidan', name: 'محمد اللحيدان', short: 'اللحيدان', read: 107, slug: 'muhammad-luhaidan' }
  ];
  var AUDIO_BASE = 'https://cdn.mp3quran.net/audio/';
  var TIMING_BASE = 'https://www.mp3quran.net/api/v3/ayat_timing';
  function audioUrl(rec, n) { return AUDIO_BASE + rec.slug + '/r1/' + String(n).padStart(3, '0') + '.mp3'; }
  function timingUrl(rec, n) { return TIMING_BASE + '?surah=' + n + '&read=' + rec.read; }

  /* ---------- تخزين ---------- */
  var KEY_LAST = 'quran:last', KEY_FS = 'quran:fs', KEY_CACHE = 'quran:s:', KEY_REC = 'quran:reciter',
      KEY_VOL = 'quran:vol', KEY_TM = 'quran:tm:', KEY_TRACK = 'quran:track';
  function save(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

  function norm(s) {
    return s.replace(/[\u064B-\u065F\u0670]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').trim();
  }
  var BASM = 'بسم الله الرحمن الرحيم';
  function strip(s) { return s.replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '').replace(/[ٱأإآ]/g, 'ا'); }
  function dropBasmala(t) {   // بعض إصدارات الـ API تضيف البسملة لأول آية، وهي معروضة أعلاه
    var w = t.split(' ');
    return (w.length > 4 && strip(w.slice(0, 4).join(' ')) === BASM) ? w.slice(4).join(' ') : t;
  }
  function link(n, a) { return 'quran.html?s=' + n + (a ? '&a=' + a : ''); }
  function ayahLabel(c) { return nf.format(c) + (c <= 10 ? ' آيات' : ' آية'); }
  function mmss(sec) {
    if (!isFinite(sec) || sec < 0) sec = 0;
    sec = Math.floor(sec);
    var m = Math.floor(sec / 60), s = sec % 60;
    return nf.format(m) + ':' + (s < 10 ? '٠' : '') + nf.format(s);
  }

  /* ---------- القارئ المختار ---------- */
  var reciter = RECITERS.filter(function (r) { return r.id === read(KEY_REC); })[0] || RECITERS[0];
  function setReciter(id, keepPosition) {
    var r = RECITERS.filter(function (x) { return x.id === id; })[0];
    if (!r || r.id === reciter.id) return;
    reciter = r;
    save(KEY_REC, r.id);
    syncReciterUI();
    if (keepPosition) player.reload(true);
  }

  /* ---------- الفهرس ---------- */
  var listBuilt = false;
  function buildList() {
    if (listBuilt) return;
    listBuilt = true;
    var last = parseInt(read(KEY_LAST), 10);
    if (last >= 1 && last <= 114) {
      var r = $('resume');
      r.href = link(last);
      r.textContent = 'تابع القراءة: سورة ' + SURAHS[last - 1].name;
      r.hidden = false;
    }
    if (new Date().getDay() === 5) {   // الجمعة
      var p = $('pinned');
      p.href = link(18);
      p.hidden = false;
    }
    $('search').addEventListener('input', function (e) { renderList(e.target.value); });
  }

  function renderList(filter) {
    buildList();
    var f = norm(filter || '');
    var list = $('surah-list');
    var frag = document.createDocumentFragment();
    var shown = 0;
    SURAHS.forEach(function (s) {
      if (f && norm(s.name).indexOf(f) === -1 && String(s.n) !== f) return;
      var li = document.createElement('li');
      var a = document.createElement('a');
      a.className = 'surah';
      a.href = link(s.n);
      a.innerHTML = '<span class="num"></span><span class="s-name"></span><span class="s-meta"></span><span class="s-play" role="button" tabindex="0" aria-label="شغّل السورة"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4v16l13-8z"/></svg></span>';
      a.children[0].textContent = nf.format(s.n);
      a.children[1].textContent = s.name;
      a.children[2].textContent = ayahLabel(s.ayahs);
      a.dataset.n = s.n;
      li.appendChild(a);
      frag.appendChild(li);
      shown++;
    });
    list.innerHTML = '';
    list.appendChild(frag);
    $('empty').hidden = shown !== 0;
  }

  /* ---------- القراءة ---------- */
  var reader = { n: 0, loading: 0, ayahEls: {} };

  function setFont(v) {
    var fs = Math.min(3, Math.max(1.3, v));
    document.documentElement.style.setProperty('--q-size', fs + 'rem');
    save(KEY_FS, String(fs));
    return fs;
  }

  function renderAyahs(n, texts) {
    var box = $('quran-container');
    // نمسح كل حاجة ما عدا البسملة
    Array.prototype.slice.call(box.children).forEach(function (c) { if (c.id !== 'basmala') c.remove(); });
    reader.ayahEls = {};
    var frag = document.createDocumentFragment();
    texts.forEach(function (t, i) {
      var a = i + 1;
      if (a === 1 && n !== 1 && n !== 9) t = dropBasmala(t);
      var sp = document.createElement('span');
      sp.className = 'ayah';
      sp.dataset.a = a;
      sp.title = 'شغّل من الآية ' + nf.format(a);
      sp.appendChild(document.createTextNode(t + ' '));
      var m = document.createElement('span');
      m.className = 'ayah-no';
      m.textContent = '\uFD3F' + nf.format(a) + '\uFD3E';
      sp.appendChild(m);
      frag.appendChild(sp);
      frag.appendChild(document.createTextNode(' '));
      reader.ayahEls[a] = sp;
    });
    box.appendChild(frag);
  }

  function cacheSet(n, texts) {
    var v = JSON.stringify(texts);
    if (!save(KEY_CACHE + n, v)) {   // الذاكرة امتلأت: نمسح القديم ونحاول مرة
      try { Object.keys(localStorage).filter(function (k) { return k.indexOf(KEY_CACHE) === 0; }).forEach(function (k) { localStorage.removeItem(k); }); } catch (e) {}
      save(KEY_CACHE + n, v);
    }
  }

  function readerFail(n) {
    var box = $('quran-container');
    var e = document.createElement('div');
    e.className = 'error';
    e.innerHTML = '<p>تعذّر تحميل السورة. تأكد من اتصالك بالإنترنت ثم حاول مرة أخرى.</p><button class="tap" type="button">إعادة المحاولة</button>';
    e.querySelector('button').addEventListener('click', function () { e.remove(); showReader(n); });
    box.appendChild(e);
  }

  function showReader(n, startAyah) {
    var s = SURAHS[n - 1];
    if (!s) return;
    reader.n = n;
    $('view-list').hidden = true;
    $('view-reader').hidden = false;
    document.title = 'سورة ' + s.name + ' | القرآن الكريم';
    $('title').textContent = 'سورة ' + s.name;
    $('back').href = 'quran.html';
    $('back-label').textContent = 'الفهرس';
    $('hadith').hidden = n !== 18;
    $('basmala').hidden = (n === 1 || n === 9);   // الفاتحة آيتها الأولى هي البسملة، والتوبة بلا بسملة
    save(KEY_LAST, String(n));

    // السابقة والتالية
    var prev = $('prev'), next = $('next');
    if (n > 1) { prev.href = link(n - 1); prev.textContent = '→ ' + SURAHS[n - 2].name; prev.removeAttribute('aria-disabled'); }
    else { prev.href = 'quran.html'; prev.setAttribute('aria-disabled', 'true'); }
    if (n < 114) { next.href = link(n + 1); next.textContent = SURAHS[n].name + ' ←'; next.removeAttribute('aria-disabled'); }
    else { next.href = 'quran.html'; next.setAttribute('aria-disabled', 'true'); }

    player.onReaderOpened(n);
    var loader = $('loader');
    loader.style.display = 'block';
    var token = ++reader.loading;

    function done(texts) {
      if (token !== reader.loading) return;
      loader.style.display = 'none';
      renderAyahs(n, texts);
      player.onReaderRendered(n, startAyah);
    }

    var texts = null;
    try { texts = JSON.parse(read(KEY_CACHE + n)); } catch (e) {}
    if (texts && texts.length) { done(texts); return; }

    fetch('https://api.alquran.cloud/v1/surah/' + n + '/quran-uthmani')
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (j) {
        var t = j.data.ayahs.map(function (a) { return a.text; });
        if (!t.length) throw new Error('empty');
        cacheSet(n, t);
        done(t);
      })
      .catch(function () {
        if (token !== reader.loading) return;
        loader.style.display = 'none';
        readerFail(n);
      });
  }

  /* ---------- المشغل المصغر ---------- */
  var audio = $('quran-audio');
  var player = (function () {
    var el = {
      root: $('qp'), seek: $('qp-seek'), cur: $('qp-cur'), dur: $('qp-dur'),
      surah: $('qp-surah'), reciter: $('qp-reciter'), ayah: $('qp-ayah'),
      play: $('qp-play'), prev: $('qp-prev'), next: $('qp-next'),
      mute: $('qp-mute'), vol: $('qp-volume'), volWrap: $('qp-vol-wrap'), err: $('qp-error')
    };
    var st = {
      n: 1, ayah: 0, times: null, timesSurah: 0, timesRead: 0, timesLoading: false,
      scale: 1, dragging: false, pendingAyah: 0, hi: 0, userScrollAt: 0
    };
    var onChange = null;
    var mqNarrow = window.matchMedia('(max-width: 420px)');
    var PREF_VOL = read(KEY_VOL);

    function paint(range) {
      var p = (range.value - range.min) / (range.max - range.min) * 100;
      range.style.setProperty('--p', p + '%');
    }
    function syncPlay() {
      var playing = !audio.paused;
      el.root.classList.toggle('playing', playing);
      el.play.setAttribute('aria-pressed', String(playing));
      el.play.setAttribute('aria-label', playing ? 'إيقاف مؤقت' : 'تشغيل');
    }
    function syncAyahLabel() {
      var dot = $('qp-dot');
      var txt = '';
      if (st.ayah > 0) txt = 'الآية ' + nf.format(st.ayah);
      else if (st.times) txt = 'البسملة';
      el.ayah.textContent = txt;
      el.ayah.hidden = !txt;
      if (dot) dot.hidden = !txt;
    }
    function syncTrackInfo() {
      el.surah.textContent = 'سورة ' + SURAHS[st.n - 1].name;
      el.reciter.textContent = mqNarrow.matches ? reciter.short : reciter.name;
      el.prev.disabled = st.n <= 1;
      el.next.disabled = st.n >= 114;
      el.prev.setAttribute('aria-disabled', String(st.n <= 1));
      el.next.setAttribute('aria-disabled', String(st.n >= 114));
      syncAyahLabel();
    }
    function updateProgress() {
      var d = audio.duration, hasD = isFinite(d) && d > 0;
      el.seek.disabled = !hasD;
      if (st.dragging) return;
      el.seek.value = hasD ? Math.round(audio.currentTime / d * 1000) : 0;
      paint(el.seek);
      el.cur.textContent = mmss(audio.currentTime);
      el.dur.textContent = hasD ? mmss(d) : '٠:٠٠';
    }

    /* توقيتات الآيات: من نفس مصدر الصوت، ومعايرة النسبة لو المدة اختلفت شوية */
    function applyScale() {
      var d = audio.duration;
      if (!st.times || !st.times.length || !isFinite(d) || d <= 0) return;
      var last = st.times[st.times.length - 1][2];
      if (!last) return;
      var ratio = (d * 1000) / last;
      if (ratio > 0.85 && ratio < 1.15) st.scale = ratio;
      else { st.times = null; st.scale = 1; }   // توقيت مش مطابق للصوت: نلغي التظليل بدل تزامن وهمي
    }
    function ayahAt(ms) {
      if (!st.times || !st.times.length) return 0;
      var t = ms / st.scale, lo = 0, hi = st.times.length - 1, found = -1;
      while (lo <= hi) {
        var mid = (lo + hi) >> 1;
        if (st.times[mid][1] <= t + 200) { found = mid; lo = mid + 1; } else { hi = mid - 1; }
      }
      return found < 0 ? st.times[0][0] : st.times[found][0];
    }
    function ayahStart(a) {
      if (!st.times) return 0;
      for (var i = 0; i < st.times.length; i++) if (st.times[i][0] === a) return st.times[i][1] * st.scale / 1000;
      return 0;
    }
    function applyPending() {
      if (!st.pendingAyah || audio.readyState < 1) return;
      if (st.pendingAyah > 1) {
        if (!st.times) return;              // مستنيين التوقيتات
        audio.currentTime = ayahStart(st.pendingAyah);
      }
      st.pendingAyah = 0;
    }
    function loadTimings(n) {
      if (st.times && st.timesSurah === n && st.timesRead === reciter.read) return;
      var ck = KEY_TM + reciter.read + ':' + n;
      var cached = null;
      try { cached = JSON.parse(read(ck)); } catch (e) {}
      st.timesSurah = n;
      st.timesRead = reciter.read;
      if (cached && cached.length) { take(n, cached); return; }
      st.timesLoading = true;
      fetch(timingUrl(reciter, n))
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(function (d) {
          if (!Array.isArray(d) || !d.length) throw new Error('empty');
          var pairs = d.filter(function (x) { return x && x.end_time > 0 && x.start_time >= 0; })
            .map(function (x) { return [x.ayah | 0, x.start_time | 0, x.end_time | 0]; })
            .sort(function (a, b) { return a[1] - b[1]; });
          if (!pairs.length) throw new Error('empty');
          save(ck, JSON.stringify(pairs));
          take(n, pairs);
        })
        .catch(function () { st.timesLoading = false; });
    }
    function take(n, pairs) {
      st.timesLoading = false;
      if (n !== st.n || st.timesRead !== reciter.read) return;
      st.times = pairs;
      st.timesSurah = n;
      st.scale = 1;
      applyScale();
      applyPending();
      if (st.pendingAyah) { syncAyahLabel(); return; }   // فيه آية مطلوب البدء منها ولسه الميتاداتا ما جاهزة
      var a = ayahAt(audio.currentTime * 1000);
      st.ayah = a;
      highlight(a);
    }

    function ensureVisible(node) {
      if (Date.now() - st.userScrollAt < 7000) return;   // المستخدم بيتصفح بنفسه: ما نخطفش منه الصفحة
      var r = node.getBoundingClientRect();
      var barH = el.root.offsetHeight + 24;
      if (r.top < 80 || r.bottom > window.innerHeight - barH) {
        node.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }
    }
    function clearHighlight() {
      var cur = document.querySelectorAll('#quran-container .ayah.current, #basmala.current');
      for (var i = 0; i < cur.length; i++) cur[i].classList.remove('current');
      st.hi = 0;
    }
    function highlight(a) {
      clearHighlight();
      st.hi = a;
      if (reader.n !== st.n) { syncAyahLabel(); return; }
      var b = $('basmala');
      var node = a === 0 ? b : reader.ayahEls[a];
      if (node && !(node === b && b.hidden)) {
        node.classList.add('current');
        if (node !== b) ensureVisible(node);
      }
      syncAyahLabel();
    }

    function setTrack(n, o) {
      o = o || {};
      if (!(n >= 1 && n <= 114)) return;
      st.n = n;
      st.ayah = o.ayah || 0;
      st.pendingAyah = o.ayah || 0;
      st.times = null;
      st.timesSurah = 0;
      st.scale = 1;
      clearHighlight();
      el.err.hidden = true;
      audio.src = audioUrl(reciter, n);
      syncTrackInfo();
      updateProgress();
      if (onChange) onChange(n);
      if (o.autoplay || (o.ayah || 0) > 1) loadTimings(n);
      save(KEY_TRACK, JSON.stringify({ n: n, r: reciter.id }));
      if (o.autoplay) play();
    }
    function play() {
      var p = audio.play();
      if (p && p.catch) p.catch(function () { syncPlay(); });
    }
    function pause() { audio.pause(); }
    function toggle() { if (audio.paused) play(); else pause(); }
    function step(delta) {
      var n = st.n + delta;
      if (n < 1 || n > 114) return;
      setTrack(n, { autoplay: !audio.paused, ayah: 0 });
    }
    function seekTo(v) {
      var d = audio.duration;
      if (!isFinite(d) || d <= 0) return;
      audio.currentTime = Math.max(0, Math.min(d - 0.15, v));
      updateProgress();
    }

    /* ---------- الأحداث ---------- */
    el.play.addEventListener('click', toggle);
    el.prev.addEventListener('click', function () { step(-1); });
    el.next.addEventListener('click', function () { step(1); });

    el.seek.addEventListener('input', function () {
      st.dragging = true;
      var d = audio.duration;
      paint(el.seek);
      if (isFinite(d) && d > 0) el.cur.textContent = mmss(el.seek.value / 1000 * d);
    });
    function endDrag() {
      if (!st.dragging) return;
      st.dragging = false;
      var d = audio.duration;
      if (isFinite(d) && d > 0) seekTo(el.seek.value / 1000 * d);
      updateProgress();
    }
    el.seek.addEventListener('change', endDrag);
    el.seek.addEventListener('pointerup', endDrag);
    el.seek.addEventListener('touchend', endDrag);

    el.vol.value = PREF_VOL === null ? 100 : Math.max(0, Math.min(100, parseInt(PREF_VOL, 10) || 0));
    paint(el.vol);
    audio.volume = el.vol.value / 100;
    function syncMute() {
      el.mute.setAttribute('aria-pressed', String(audio.muted || audio.volume === 0));
      el.root.classList.toggle('muted', audio.muted || audio.volume === 0);
    }
    syncMute();
    el.vol.addEventListener('input', function () {
      var v = el.vol.value / 100;
      audio.volume = v;
      audio.muted = false;
      paint(el.vol);
      save(KEY_VOL, el.vol.value);
      syncMute();
    });
    el.mute.addEventListener('click', function (e) {
      var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
      if (!fine) { e.preventDefault(); el.volWrap.classList.toggle('open'); return; }
      audio.muted = !audio.muted;
      syncMute();
    });
    document.addEventListener('click', function (e) {
      if (!el.volWrap.contains(e.target)) el.volWrap.classList.remove('open');
    });

    audio.addEventListener('play', function () { loadTimings(st.n); syncPlay(); });
    if (mqNarrow.addEventListener) mqNarrow.addEventListener('change', syncTrackInfo);
    audio.addEventListener('waiting', function () { el.root.classList.add('buffering'); });
    ['playing', 'canplay', 'pause', 'error'].forEach(function (ev) {
      audio.addEventListener(ev, function () { el.root.classList.remove('buffering'); });
    });
    audio.addEventListener('pause', syncPlay);
    audio.addEventListener('loadedmetadata', function () {
      applyScale();
      applyPending();
      updateProgress();
    });
    audio.addEventListener('loadeddata', applyPending);
    audio.addEventListener('canplay', applyPending);
    audio.addEventListener('durationchange', updateProgress);
    audio.addEventListener('timeupdate', function () {
      updateProgress();
      if (!st.times) return;
      var a = ayahAt(audio.currentTime * 1000);
      if (a !== st.ayah) { st.ayah = a; highlight(a); }
    });
    audio.addEventListener('ended', function () {
      if (st.n < 114) setTrack(st.n + 1, { autoplay: true });
      else { st.ayah = 0; highlight(0); syncPlay(); }
    });
    audio.addEventListener('error', function () {
      if (!audio.src) return;
      el.err.hidden = false;
      syncPlay();
    });
    ['wheel', 'touchmove', 'keydown'].forEach(function (ev) {
      window.addEventListener(ev, function () { st.userScrollAt = Date.now(); }, { passive: true });
    });

    function playAyah(n, a) {
      var playing = !audio.paused;
      if (st.n !== n) { setTrack(n, { ayah: a, autoplay: true }); return; }
      st.ayah = a;
      st.pendingAyah = a;
      if (st.times && audio.readyState >= 1) { audio.currentTime = ayahStart(a); st.pendingAyah = 0; }
      else loadTimings(n);
      highlight(a);
      if (!playing) play();
    }
    function onReaderOpened(n) {
      if (audio.paused && st.n !== n) setTrack(n, { ayah: 0 });
      loadTimings(n);   // نجهّز توقيتات الآيات قبل ما يبدأ التشغيل
    }
    function onReaderRendered(n, startAyah) {
      if (startAyah > 0) {
        if (st.n !== n) setTrack(n, { ayah: startAyah });
        else {
          st.pendingAyah = startAyah;
          if (st.times && audio.readyState >= 1) { audio.currentTime = ayahStart(startAyah); st.pendingAyah = 0; }
          else { loadTimings(n); applyPending(); }
        }
        st.ayah = startAyah;
        highlight(startAyah);
        var node = reader.ayahEls[startAyah];
        if (node) setTimeout(function () { node.scrollIntoView({ block: 'center' }); }, 80);
        return;
      }
      if (st.n === n) highlight(st.ayah);
    }
    function reload() {
      var wasPlaying = !audio.paused;
      var a = st.ayah || 0;
      setTrack(st.n, { ayah: a, autoplay: wasPlaying });
    }
    function init() {
      var t = null;
      try { t = JSON.parse(read(KEY_TRACK)); } catch (e) {}
      var n = (t && t.n) || parseInt(read(KEY_LAST), 10) || 1;
      if (!(n >= 1 && n <= 114)) n = 1;
      setTrack(n, { ayah: 0 });
      var setH = function () { document.documentElement.style.setProperty('--qp-h', el.root.offsetHeight + 'px'); };
      setH();
      if (window.ResizeObserver) { new ResizeObserver(setH).observe(el.root); } else { window.addEventListener('resize', setH); }
      window.addEventListener('resize', setH);
    }

    return { setOnChange: function (fn) { onChange = fn; }, init: init, setTrack: setTrack, onReaderOpened: onReaderOpened, step: step, toggle: toggle, reload: reload, playAyah: playAyah, onReaderRendered: onReaderRendered };
  })();

  /* ---------- اختيار القارئ ---------- */
  function syncReciterUI() {
    var seg = $('reciter-seg');
    seg.innerHTML = '';
    RECITERS.forEach(function (r) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'seg-btn' + (r.id === reciter.id ? ' on' : '');
      b.textContent = r.short;
      b.setAttribute('aria-pressed', String(r.id === reciter.id));
      b.addEventListener('click', function () { setReciter(r.id, true); });
      seg.appendChild(b);
    });
    var sel = $('reciter-select');
    sel.innerHTML = '';
    RECITERS.forEach(function (r) {
      var o = document.createElement('option');
      o.value = r.id;
      o.textContent = r.name;
      if (r.id === reciter.id) o.selected = true;
      sel.appendChild(o);
    });

  }

  /* ---------- التنقل بين الفهرس والقارئ (بدون إعادة تحميل، فيفضل الصوت شغال) ---------- */
  function showList() {
    reader.n = 0;
    $('view-reader').hidden = true;
    $('view-list').hidden = false;
    document.title = 'القرآن الكريم | الأذكار';
    $('title').textContent = 'القرآن الكريم';
    $('back').href = 'index.html';
    $('back-label').textContent = 'الرئيسية';
    renderList($('search').value || '');
  }

  function route() {
    var q = new URLSearchParams(location.search);
    var n = parseInt(q.get('s'), 10);
    var a = parseInt(q.get('a'), 10);
    if (n >= 1 && n <= 114) showReader(n, a >= 1 ? a : 0);
    else showList();
  }

  function go(n, a) {
    if (n >= 1 && n <= 114) {
      history.pushState({ n: n }, '', link(n, a));
      showReader(n, a || 0);
    } else {
      history.pushState({}, '', 'quran.html');
      showList();
    }
    window.scrollTo(0, 0);
  }

  function init() {
    setFont(parseFloat(read(KEY_FS)) || 1.85);
    $('fs-minus').addEventListener('click', function () { setFont((parseFloat(read(KEY_FS)) || 1.85) - 0.15); });
    $('fs-plus').addEventListener('click', function () { setFont((parseFloat(read(KEY_FS)) || 1.85) + 0.15); });
    $('reciter-select').addEventListener('change', function (e) { setReciter(e.target.value, true); });
    syncReciterUI();
    player.init();

    // أي رابط داخل نفس الصفحة يفضل من غير إعادة تحميل
    document.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var play = e.target.closest && e.target.closest('.s-play');
      if (play) {
        e.preventDefault();
        var row = play.closest('.surah');
        var sn = parseInt(row && row.dataset.n, 10);
        if (sn >= 1) player.setTrack(sn, { autoplay: true, ayah: 1 });
        return;
      }
      var a = e.target.closest && e.target.closest('a');
      if (!a) return;
      var href = a.getAttribute('href') || '';
      if (href.indexOf('quran.html') !== 0) return;
      e.preventDefault();
      var url = new URL(a.href, location.href);
      go(parseInt(url.searchParams.get('s'), 10), parseInt(url.searchParams.get('a'), 10));
    });

    // الضغط على آية يبدأ التلاوة من أولها
    $('quran-container').addEventListener('click', function (e) {
      var sp = e.target.closest && e.target.closest('.ayah');
      if (!sp || !reader.n) return;
      var a = parseInt(sp.dataset.a, 10);
      if (a >= 1) player.playAyah(reader.n, a);
    });

    // مسافة = تشغيل/إيقاف، والأسهم للتنقل بين السور
    document.addEventListener('keydown', function (e) {
      var t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if (e.key === ' ' || e.key === 'k') { e.preventDefault(); player.toggle(); }
      else if (e.key === 'ArrowLeft') { player.step(1); }
      else if (e.key === 'ArrowRight') { player.step(-1); }
    });

    document.addEventListener('keydown', function (e) {
      var b = e.target && e.target.closest && e.target.closest('.s-play');
      if (!b) return;
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') { e.preventDefault(); b.click(); }
    });

    // لو المشغل انتقل لسورة تانية (التالي/السابق أو نهاية السورة) والصفحة مفتوحة على سورة، نتنقل معاه
    player.setOnChange(function (n) { if (reader.n && reader.n !== n) go(n, 0); });

    window.addEventListener('popstate', function () { route(); window.scrollTo(0, 0); });
    document.body.classList.add('has-player');
    route();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
