/* Klient EduPage dla aplikacji mobilnej — port logiki z server.py.
 * W aplikacji (Capacitor) zapytania idą bezpośrednio do EduPage (natywny HTTP omija CORS).
 * W przeglądarce z server.py działa jak dotąd, przez /api/*. */
(function () {
  'use strict';
  const SCHOOL = 'https://elektryk.edupage.org', GSH = '00000000', TT_NUM = '190';
  const CACHE_SEC = 600, SUB_CACHE_SEC = 30;
  const NAMES = {"tea": {"-2": "Augustowska A.", "-209": "Balawajder A.", "-4": "Bargieł R.", "-126": "Bączar K.", "-5": "Bednarczyk A.", "-7": "Bek J.", "-178": "Bielamowicz A.", "-9": "Borek A.", "-11": "Cymerman P.", "-119": "Czekański M.", "-12": "Czerwonka J.", "-13": "Delimat A.", "-14": "Drozd J.", "-187": "Dziadosz D.", "-155": "Fejkiel R.", "-15": "Fornal M.", "-16": "Fortuna R.", "-17": "Frączek A.", "-19": "Gęsiak M.", "-20": "Gonet E.", "-21": "Gonet J.", "-22": "Góral J.", "-161": "Grzebień A.", "-24": "Guzik J.", "-26": "Harabin-Pudło A.", "-27": "Hejnar P.", "-128": "Jagieło M.", "-28": "Jedziniak I.", "-29": "Jurczak A.", "-30": "Juszczęć R.", "-31": "Kandefer E.", "-32": "Kania M.", "-35": "Konop K.", "-36": "Kosztyła A.", "-37": "Krochmal P.", "-152": "Krzysik A.", "-39": "Książkiewicz W.", "-40": "Kubit M.", "-34": "Kudroń K.", "-41": "Kukla B.", "-42": "Kurowska B.", "-167": "Lalek B.", "-44": "Litarowicz A.", "-130": "Lubaś G.", "-46": "Łanda A.", "-97": "Makoś A.", "-47": "Małeta K.", "-48": "Miara M.", "-142": "Michalak M.", "-132": "Michalczyk P.", "-49": "Michnowicz D.", "-50": "Morawiecka B.", "-51": "Moskal A.", "-52": "Moskal P.", "-133": "Mrozek M.", "-55": "Nowak A.", "-58": "Olbrycht A.", "-203": "Paluch A.", "-94": "Pernal W.", "-134": "Pochroń M.", "-64": "Półchłopek G.", "-157": "Prajznar B.", "-218": "Przewoźnik P.", "-135": "Przybyła T.", "-66": "Przymusińska A.", "-219": "MP", "-158": "Rączka P.", "-68": "Rysz R.", "-136": "Ryś B.", "-69": "Rzeźnikiewicz M.", "-138": "Słowik M.", "-211": "Skuba M.", "-139": "Stareńczak G.", "-72": "Szafran G.", "-140": "Szarłowicz T.", "-141": "Trybus K.", "-122": "Uliasz M.", "-76": "Wiklowska-Ivashkiv A.", "-111": "Wiśniewski B.", "-77": "Wojtanowska-Słabik B.", "-80": "Zajdel K.", "-220": "Zych P.", "-123": "Opiekun", "-151": "O", "-217": "OPZ", "-215": "Bek J.", "-216": "KK"}, "teaF": {"-2": "Augustowska Anna", "-209": "Balawajder Arleta", "-4": "Bargieł Radosław", "-126": "Bączar Katarzyna", "-5": "Bednarczyk Andrzej", "-7": "Bek Józef", "-178": "Bielamowicz Anna", "-9": "Borek Andrzej", "-11": "Cymerman Piotr", "-119": "Czekański Mariusz", "-12": "Czerwonka Joanna", "-13": "Delimat Artur", "-14": "Drozd Justyna", "-187": "Dziadosz Dorota", "-155": "Fejkiel Robert", "-15": "Fornal Marek", "-16": "Fortuna Renata", "-17": "Frączek Andrzej", "-19": "Gęsiak Marzena", "-20": "Gonet Edyta", "-21": "Gonet Jacek", "-22": "Góral Jolanta", "-161": "Grzebień Anna", "-24": "Guzik Joanna", "-26": "Harabin-Pudło Anastazja", "-27": "Hejnar Paweł", "-128": "Jagieło Maciej", "-28": "Jedziniak Izabela", "-29": "Jurczak Anna", "-30": "Juszczęć Radosław", "-31": "Kandefer Ewa", "-32": "Kania Maciej", "-35": "Konop Krzysztof", "-36": "Kosztyła Anna", "-37": "Krochmal Paweł", "-152": "Krzysik Aleksandra", "-39": "Książkiewicz Wojciech", "-40": "Kubit Marek", "-34": "Kudroń Katarzyna", "-41": "Kukla Beata", "-42": "Kurowska Barbara", "-167": "Lalek Bartosz", "-44": "Litarowicz Adam", "-130": "Lubaś Grzegorz", "-46": "Łanda Andrzej", "-97": "Makoś Anna", "-47": "Małeta Krystian", "-48": "Miara Marcin", "-142": "Michalak Małgorzata", "-132": "Michalczyk Piotr", "-49": "Michnowicz Damian", "-50": "Morawiecka Barbara", "-51": "Moskal Agnieszka", "-52": "Moskal Piotr", "-133": "Mrozek Marzena", "-55": "Nowak Agnieszka", "-58": "Olbrycht Anna", "-203": "Paluch Anna", "-94": "Pernal Wojciech", "-134": "Pochroń Mariusz", "-64": "Półchłopek Grzegorz", "-157": "Prajznar Bogusława", "-218": "Przewoźnik Przemysław", "-135": "Przybyła Tomasz", "-66": "Przymusińska Aleksandra", "-219": "MP", "-158": "Rączka Piotr", "-68": "Rysz Renata", "-136": "Ryś Bartosz", "-69": "Rzeźnikiewicz Magdalena", "-138": "Słowik Michał", "-211": "Skuba Marcin", "-139": "Stareńczak Grzegorz", "-72": "Szafran Grzegorz", "-140": "Szarłowicz Tomasz", "-141": "Trybus Krzysztof", "-122": "Uliasz Marzena", "-76": "Wiklowska-Ivashkiv Anna", "-111": "Wiśniewski Bogusław", "-77": "Wojtanowska-Słabik Barbara", "-80": "Zajdel Katarzyna", "-220": "Zych Piotr", "-123": "Opiekun", "-151": "O", "-217": "OPZ", "-215": "Bek Józef", "-216": "KK"}};
  const direct = !!window.EDU_DIRECT || !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());

  const cache = new Map();
  async function cached(key, fn, maxAge) {
    const hit = cache.get(key);
    if (hit && Date.now() - hit.t < maxAge * 1000) return hit.v;
    const v = await fn();
    cache.set(key, { t: Date.now(), v });
    if (cache.size > 40) cache.delete(cache.keys().next().value);
    return v;
  }

  async function post(path, args) {
    const r = await fetch(SCHOOL + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=UTF-8' },
      body: JSON.stringify({ __args: args, __gsh: GSH })
    });
    if (!r.ok) throw new Error('EduPage: HTTP ' + r.status);
    return r.json();
  }
  async function getPage(path) {
    const r = await fetch(SCHOOL + path, { headers: { 'Accept': 'text/html,application/xhtml+xml' } });
    if (!r.ok) throw new Error('EduPage: HTTP ' + r.status);
    return r.text();
  }
  async function currentTT() {
    try {
      const res = await post('/timetable/server/ttviewer.js?__func=getTTViewerData', [null, null]);
      return res.r.regular.default_num;
    } catch (e) { return TT_NUM; }
  }

  const pad = n => String(n).padStart(2, '0');
  function build(res) {
    const tables = {};
    for (const t of res.dbiAccessorRes.tables) {
      const m = {};
      for (const row of (t.data_rows || [])) m[row.id] = row;
      tables[t.id] = m;
    }
    const per = Object.values(tables.periods).sort((a, b) => parseInt(a.period) - parseInt(b.period));
    const tea = {}; for (const [k, v] of Object.entries(tables.teachers)) tea[k] = v.short;
    const grp = {}; for (const [k, v] of Object.entries(tables.groups)) grp[k] = v.entireclass ? '' : v.name;
    const cards = [];
    for (const card of Object.values(tables.cards)) {
      const lesson = tables.lessons[card.lessonid];
      if (!lesson || !/[^0]/.test(card.days)) continue;
      cards.push([card.days, card.weeks, parseInt(card.period), lesson.durationperiods, lesson.subjectid,
        lesson.teacherids, lesson.classids, lesson.groupids.map(g => grp[g]).filter(Boolean), card.classroomids]);
    }
    const map = (obj, f) => { const o = {}; for (const [k, v] of Object.entries(obj)) o[k] = f(v, k); return o; };
    const d = new Date();
    return {
      days: Object.keys(tables.days).sort().map(k => tables.days[k].name),
      weeks: Object.values(tables.weeks).sort((a, b) => String(a.id) < String(b.id) ? -1 : String(a.id) > String(b.id) ? 1 : 0).map(w => w.name),
      periods: per.map(p => [parseInt(p.period), p.short, p.starttime, p.endtime]),
      sub: map(tables.subjects, v => [v.short, v.name, v.color]),
      tea: map(tea, (v, k) => NAMES.tea[k] !== undefined ? NAMES.tea[k] : v),
      teaF: map(tea, (v, k) => NAMES.teaF[k] !== undefined ? NAMES.teaF[k] : v),
      cls: map(tables.classes, v => v.short),
      room: map(tables.classrooms, v => v.short),
      cards,
      fetched: d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes())
    };
  }
  async function getPlan() {
    const response = await post('/timetable/server/regulartt.js?__func=regularttGetData', [null, await currentTT()]);
    return build(response.r);
  }

  /* ---- zastępstwa ---- */
  const clean = v => (v || '').replace(/\s+/g, ' ').trim();
  function extractReportHtml(page) {
    const m = /["']report_html["']\s*:\s*/.exec(page);
    if (m) {
      const start = m.index + m[0].length;
      if (page[start] === '"') {
        let i = start + 1;
        while (i < page.length && page[i] !== '"') i += page[i] === '\\' ? 2 : 1;
        try { return JSON.parse(page.slice(start, i + 1)); }
        catch (e) { throw new Error('Nie udało się odczytać pola report_html: ' + e.message); }
      }
    }
    if (/class=["']print-nobreak["']/.test(page)) return page;
    throw new Error('W odpowiedzi GET EduPage nie znaleziono tabeli zastępstw ani pola report_html');
  }
  function makeEntry(row) {
    const period = clean(row.period), subject = clean(row.what), info = clean(row.info);
    const pm = /\d+/.exec(period);
    const tc = /Zastępstwa:\s*(.*?)\s*➔\s*(.*?)(?=,\s*Zmień salę lekcyjną:|$)/i.exec(info);
    const rc = /Zmień salę lekcyjną:\s*(.*?)\s*➔\s*(.*)$/i.exec(info);
    const mf = /Moved from period:\s*(\d+)/i.exec(info), mt = /Moved to period:\s*(\d+)/i.exec(info);
    const sp = subject.split(/\s*➔\s*/);
    const sub2 = sp.length > 1 ? [sp[0], sp.slice(1).join(' ➔ ')] : [sp[0]];
    return {
      period, period_number: pm ? parseInt(pm[0]) : null, period_cancelled: /^\(\d+\)$/.test(period),
      subject, subject_from: sub2.length > 1 ? sub2[0] : null, subject_to: sub2.length > 1 ? sub2[1] : null,
      info, cancelled: info.includes('Anulowano'),
      teacher_from: tc ? clean(tc[1]) : null, teacher_to: tc ? clean(tc[2]) : null,
      room_from: rc ? clean(rc[1]) : null, room_to: rc ? clean(rc[2]) : null,
      moved_from_period: mf ? parseInt(mf[1]) : null, moved_to_period: mt ? parseInt(mt[1]) : null
    };
  }
  function parseSubst(reportHtml) {
    const doc = new DOMParser().parseFromString(reportHtml, 'text/html');
    const groups = [];
    doc.querySelectorAll('tbody.print-nobreak').forEach(tb => {
      const g = { class: '', entries: [] };
      tb.querySelectorAll('tr').forEach(tr => {
        const row = {};
        tr.querySelectorAll(':scope > td').forEach(td => {
          const key = td.classList[0] || '';
          row[key] = clean(td.textContent);
          row[key + '_struck'] = clean([...td.querySelectorAll('s')].map(s => s.textContent).join(''));
        });
        if (row.header) g.class = row.header;
        if (row.period || row.what || row.info) g.entries.push(makeEntry(row));
      });
      if (g.class || g.entries.length) groups.push(g);
    });
    const absentLine = [...doc.querySelectorAll('span.print-font-resizable')]
      .filter(s => !s.closest('tbody.print-nobreak')).map(s => clean(s.textContent))
      .find(t => t.toLowerCase().startsWith('nieobecni nauczyciele:')) || '';
    const absentText = absentLine.includes(':') ? absentLine.split(':').slice(1).join(':') : '';
    const absent = absentText.split(/\s*,\s*/).map(clean).filter(Boolean);
    const dm = /data-date=["'](\d{4}-\d{2}-\d{2})["']/.exec(reportHtml);
    const entries = [];
    for (const g of groups) {
      g.entries.sort((a, b) => (a.period_number === null) - (b.period_number === null) || (a.period_number ?? -1) - (b.period_number ?? -1));
      for (const e of g.entries) entries.push({ class: g.class, ...e });
    }
    if (!groups.length) throw new Error('Znaleziono stronę EduPage, ale nie rozpoznano tabeli tbody.print-nobreak');
    return { date: dm ? dm[1] : null, absent_teachers: absent, groups, entries, entry_count: entries.length };
  }
  const warsawToday = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Warsaw' });
  async function getSubst(requested) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(requested || '') || isNaN(Date.parse(requested)))
      throw new Error('Nieprawidłowa data. Oczekiwany format: YYYY-MM-DD');
    const query = requested !== warsawToday() ? '?date=' + encodeURIComponent(requested) : '';
    const page = await getPage('/substitution/' + query);
    const parsed = parseSubst(extractReportHtml(page));
    if (parsed.date && parsed.date !== requested)
      throw new Error('EduPage zwróciło zastępstwa dla daty ' + parsed.date + ', a wybrano ' + requested +
        '. Publiczna strona może nie obsługiwać wyboru daty przez parametr GET.');
    if (!parsed.date) parsed.date = requested;
    return { ...parsed, requested_date: requested, source: 'GET /substitution/', source_url: SCHOOL + '/substitution/' + query, fetched: new Date().toLocaleString('sv-SE') };
  }

  /* ---- tryb serwerowy (przeglądarka + server.py) ---- */
  async function viaServer(url) {
    const r = await fetch(url, { cache: 'no-store' });
    let data = null; try { data = await r.json(); } catch (e) {}
    if (!r.ok || (data && data.error)) throw new Error((data && data.error) || ('HTTP ' + r.status));
    return data;
  }

  window.API = {
    direct,
    plan: () => direct ? cached('plan', getPlan, CACHE_SEC) : viaServer('/api/plan'),
    subst: date => direct ? cached('sub:' + date, () => getSubst(date), SUB_CACHE_SEC)
                          : viaServer('/api/zastepstwa?date=' + encodeURIComponent(date)),
    _test: { build, parseSubst, extractReportHtml }
  };
})();
