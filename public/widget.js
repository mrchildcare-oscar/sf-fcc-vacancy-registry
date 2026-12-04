/*
 * familychildcaresf.com vacancy widget — embed on a provider's own website.
 *
 *   1. a div with id "fcc-vacancy-widget" and the data- attributes below
 *   2. a script tag loading https://familychildcaresf.com/widget.js
 *   (No literal HTML tags in this comment: a closing script tag here would break the file if inlined.)
 *
 *   data-provider  one program, by CCLD license number; 000000000 = labeled example with sample openings
 *   data-org       several programs (organization slug), instead of data-provider
 *   data-link-base org mode: link rows to <link-base>/<neighborhood>.html (daycaresf.com uses this)
 *   data-lang      en (default), es, zh / zh-TW
 *   data-spots     "hide" = no spot counts: "Openings" and the age groups, without how many (2026-12-04)
 *
 * Openings follow the same rules as the listings on familychildcaresf.com (2026-12-03):
 *   - data comes from the public_listings view (expired >30 days already dropped there);
 *   - a listing past its expires_at shows NO spot counts, only "Contact for current availability"
 *     (before this, the widget showed spots from listings that had expired months ago);
 *   - "Opening <month>" when the available date is in a later month, up to 6 months out
 *     (src/lib/upcoming.ts isUpcoming), before counting spots; shown with the day ("Opening January 17") and
 *     the age groups it is for (2026-12-04). Every age badge carries its range, e.g. "Toddler (2-3 yrs): 2".
 * Read-only, anon key, same access as any site visitor. Never shows phone, email or address.
 */
(function() {
  'use strict';

  var SUPABASE_URL = 'https://egaecoxcpwqldktxlmvi.supabase.co';
  var SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVnYWVjb3hjcHdxbGRrdHhsbXZpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njg2MjAyMzcsImV4cCI6MjA4NDE5NjIzN30.lHET39bJc6pkdyBIipTjJbJfofroRhC18dYXrBGG4aE';
  var SITE = 'https://familychildcaresf.com';
  var COLS = 'business_name,license_number,neighborhood,zip_code,infant_spots,toddler_spots,preschool_spots,' +
    'school_age_spots,total_spots_available,accepting_infants,accepting_toddlers,accepting_preschool,' +
    'accepting_school_age,waitlist_available,available_date,last_updated,expires_at';

  var container = document.getElementById('fcc-vacancy-widget');
  if (!container) {
    console.error('FCC Widget: Container #fcc-vacancy-widget not found');
    return;
  }

  var orgSlug = container.dataset.org;
  var providerLicense = (container.dataset.provider || '').replace(/\D/g, '');
  var linkBase = container.dataset.linkBase || container.getAttribute('data-link-base') || '';
  var isProviderMode = !!providerLicense;
  // A provider who'd rather not show how many spots are empty: age groups and dates still show, counts don't.
  var hideCounts = String(container.getAttribute('data-spots') || '').toLowerCase() === 'hide';
  // Example number for demos and the provider video (2026-12-03): sample data, no network call, labeled "Example".
  // Real CA license numbers never start with 0 (SF ones start with 38), so it can't match a program.
  var DEMO_LICENSE = '000000000';
  var isDemo = providerLicense === DEMO_LICENSE;

  // Strings. Reviewed site strings (src/i18n/*.json) where they exist; NEW = not yet reviewed (2026-12-03).
  var LANG = (container.dataset.lang || 'en').toLowerCase();
  LANG = LANG.indexOf('zh') === 0 ? 'zh' : LANG.indexOf('es') === 0 ? 'es' : 'en';
  var STR = {
    en: {
      locale: 'en-US',
      titleOne: 'Current Availability', titleMany: 'Program Availability', loading: 'Loading availability...',
      spotsOpen: function(n) { return n + ' spot' + (n > 1 ? 's' : '') + ' open'; },
      openingMonth: 'Opening {month}', waitlist: 'Waitlist Open', hasOpenings: 'Openings',
      contact: 'Contact for current availability', // NEW
      updated: 'Updated', seeListing: 'See full listing', // NEW
      error: 'Unable to load availability', noData: 'No data found', example: 'Example', // example NEW
      infant: 'Infant', toddler: 'Toddler', preschool: 'Preschool', schoolAge: 'School Age',
      infantAge: 'Under 2', toddlerAge: '2-3 yrs', preschoolAge: '3-5 yrs', schoolAgeAge: '6+ yrs'
    },
    es: {
      locale: 'es-US',
      titleOne: 'Disponibilidad actual', titleMany: 'Disponibilidad de los programas', // NEW
      loading: 'Cargando...', // NEW
      spotsOpen: function(n) { return n + ' espacios disponibles'; },
      openingMonth: 'Vacante en {month}', waitlist: 'Lista de espera disponible', hasOpenings: 'Disponible',
      contact: 'Comuníquese para confirmar la disponibilidad', // NEW
      updated: 'Última actualización', seeListing: 'Ver información completa', // seeListing NEW
      error: 'No se pudo cargar la disponibilidad', noData: 'No se encontraron datos', example: 'Ejemplo', // NEW
      infant: 'Bebé', toddler: 'Niño pequeño', preschool: 'Preescolar', schoolAge: 'Edad escolar',
      infantAge: 'Menor de 2', toddlerAge: '2-3 años', preschoolAge: '3-5 años', schoolAgeAge: '6+ años'
    },
    zh: {
      locale: 'zh-TW',
      titleOne: '目前空位', titleMany: '各托兒計畫空位', // NEW
      loading: '載入中…', // NEW
      spotsOpen: function(n) { return n + ' 個空缺'; },
      openingMonth: '{month}開放', waitlist: '候補名單開放', hasOpenings: '有空缺',
      contact: '請直接聯絡查詢最新空位', // NEW
      updated: '最後更新', seeListing: '查看完整資料', // seeListing NEW
      error: '暫時無法載入空位資料', noData: '找不到資料', example: '範例', // NEW
      infant: '嬰兒', toddler: '幼兒', preschool: '學前兒童', schoolAge: '學齡兒童',
      infantAge: '2歲以下', toddlerAge: '2-3歲', preschoolAge: '3-5歲', schoolAgeAge: '6歲以上'
    }
  };
  var S = STR[LANG];

  var style = document.createElement('style');
  style.textContent = `
    .fcc-widget { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 500px; background: #fff; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); overflow: hidden; }
    .fcc-widget-header { padding: 12px 16px; border-bottom: 1px solid #e5e7eb; background: #f9fafb; }
    .fcc-widget-title { font-size: 14px; font-weight: 600; color: #1f2937; margin: 0; }
    .fcc-widget-row { display: flex; align-items: center; justify-content: space-between; padding: 12px 16px; border-bottom: 1px solid #f3f4f6; text-decoration: none; color: inherit; transition: background 0.15s; }
    a.fcc-widget-row:hover { background: #f9fafb; }
    .fcc-widget-row:last-of-type { border-bottom: none; }
    .fcc-widget-name { font-size: 14px; font-weight: 500; color: #1f2937; }
    .fcc-widget-location { font-size: 12px; color: #6b7280; margin-top: 2px; }
    .fcc-widget-status { font-size: 13px; font-weight: 500; text-align: right; }
    .fcc-widget-status.open, .fcc-widget-single-status.open { color: #059669; }
    .fcc-widget-status.upcoming, .fcc-widget-single-status.upcoming { color: #d97706; }
    .fcc-widget-status.waitlist, .fcc-widget-single-status.waitlist { color: #2563eb; }
    .fcc-widget-status.contact, .fcc-widget-single-status.contact { color: #4b5563; }
    .fcc-widget-detail { font-size: 11px; color: #9ca3af; margin-top: 2px; text-align: right; }
    .fcc-widget-footer { display: flex; justify-content: space-between; gap: 8px; padding: 8px 16px; background: #f9fafb; border-top: 1px solid #e5e7eb; font-size: 11px; color: #9ca3af; }
    .fcc-widget-footer a { color: #2563eb; text-decoration: none; }
    .fcc-widget-loading { padding: 24px; text-align: center; color: #6b7280; }
    .fcc-widget-error { padding: 16px; text-align: center; color: #dc2626; font-size: 14px; }
    .fcc-widget-single { padding: 16px; }
    .fcc-widget-example { display: inline-block; margin-left: 6px; padding: 1px 8px; border-radius: 9999px; background: #fef3c7; color: #92400e; font-size: 11px; font-weight: 600; vertical-align: middle; }
    .fcc-widget-single-status { font-size: 18px; font-weight: 600; margin-bottom: 8px; }
    .fcc-widget-spots { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
    .fcc-widget-spot-badge { display: inline-flex; align-items: center; gap: 4px; padding: 4px 10px; border-radius: 9999px; font-size: 12px; font-weight: 500; }
    .fcc-widget-spot-badge.infant { background: #fce7f3; color: #be185d; }
    .fcc-widget-spot-badge.toddler { background: #ffedd5; color: #c2410c; }
    .fcc-widget-spot-badge.preschool { background: #dcfce7; color: #15803d; }
    .fcc-widget-spot-badge.school-age { background: #dbeafe; color: #1d4ed8; }
  `;
  document.head.appendChild(style);

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  container.innerHTML = '<div class="fcc-widget"><div class="fcc-widget-loading">' + esc(S.loading) + '</div></div>';

  var HEADERS = { 'apikey': SUPABASE_ANON_KEY, 'Authorization': 'Bearer ' + SUPABASE_ANON_KEY };

  function getJson(url, opts) {
    return fetch(url, opts || { headers: HEADERS }).then(function(r) {
      if (!r.ok) throw new Error('fetch failed: ' + r.status);
      return r.json();
    });
  }

  function listingsWhere(filter) {
    return getJson(SUPABASE_URL + '/rest/v1/public_listings?select=' + COLS + '&' + filter);
  }

  // Provider mode: [row] or [] (not currently listed). Org mode: one entry per org home,
  // { home, row } — home from get_org_vacancies (names only), row from public_listings or null.
  function fetchVacancyData() {
    if (isDemo) {
      var now = new Date();
      return Promise.resolve([{
        license_number: null, // no "See full listing" link
        infant_spots: 1, toddler_spots: 2, preschool_spots: 0, school_age_spots: 0, total_spots_available: 3,
        waitlist_available: false, available_date: null,
        last_updated: now.toISOString(), expires_at: new Date(now.getTime() + 864e5).toISOString()
      }]);
    }
    if (isProviderMode) {
      return listingsWhere('license_number=eq.' + encodeURIComponent(providerLicense));
    }
    return getJson(SUPABASE_URL + '/rest/v1/rpc/get_org_vacancies', {
      method: 'POST',
      headers: Object.assign({ 'Content-Type': 'application/json' }, HEADERS),
      body: JSON.stringify({ org_slug: orgSlug || 'modern-education' })
    }).then(function(homes) {
      if (!homes || homes.length === 0) return [];
      var names = homes.map(function(h) { return '"' + String(h.business_name).replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"'; });
      return listingsWhere('business_name=in.(' + encodeURIComponent(names.join(',')) + ')').then(function(rows) {
        return homes.map(function(h) {
          var row = rows.filter(function(r) { return r.business_name === h.business_name && r.zip_code === h.zip_code; })[0] || null;
          return { home: h, row: row };
        });
      });
    });
  }

  // ---- same rules as the listings page (src/lib/upcoming.ts) ----
  function parseDay(d) {
    var m = d ? /^(\d{4})-(\d{2})-(\d{2})/.exec(d) : null;
    return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
  }
  function reportedAges(l) {
    return (l.infant_spots > 0 || l.accepting_infants) || (l.toddler_spots > 0 || l.accepting_toddlers) ||
      (l.preschool_spots > 0 || l.accepting_preschool) || (l.school_age_spots > 0 || l.accepting_school_age);
  }
  function isUpcoming(l, now) {
    var a = parseDay(l.available_date);
    if (!a) return false;
    var months = (a.getFullYear() - now.getFullYear()) * 12 + (a.getMonth() - now.getMonth());
    if (months <= 0 || months > 6) return false;
    return l.total_spots_available > 0 || reportedAges(l);
  }

  function getVacancyStatus(l) {
    var now = new Date();
    if (!l || !l.expires_at || new Date(l.expires_at) < now) {
      return { status: 'contact', text: S.contact, sortOrder: 4 };
    }
    if (isUpcoming(l, now)) {
      // Day as well as month, and the age groups beside it (2026-12-04: a parent read Sunset's "Opening January"
      // as an opening for any age; the toddler-only detail had been dropped).
      var day = parseDay(l.available_date).toLocaleDateString(S.locale, { month: 'long', day: 'numeric' });
      return { status: 'upcoming', text: S.openingMonth.replace('{month}', day), sortOrder: 2, showSpots: true, upcoming: true };
    }
    if (l.total_spots_available > 0) {
      return { status: 'open', text: hideCounts ? S.hasOpenings : S.spotsOpen(l.total_spots_available), sortOrder: 1, showSpots: true };
    }
    if (l.waitlist_available) {
      return { status: 'waitlist', text: S.waitlist, sortOrder: 3 };
    }
    return { status: 'contact', text: S.contact, sortOrder: 4 };
  }

  var AGES = [['infant_spots', 'infant', 'infant', 'accepting_infants'], ['toddler_spots', 'toddler', 'toddler', 'accepting_toddlers'],
    ['preschool_spots', 'preschool', 'preschool', 'accepting_preschool'], ['school_age_spots', 'schoolAge', 'school-age', 'accepting_school_age']];

  // Each age group with its age range, e.g. "Toddler (2-3 yrs): 2". For an upcoming opening, age groups the home
  // marked as accepting but gave no count for are listed by name (same groups as the listings page's upcomingAges).
  function spotParts(l, upcoming) {
    return AGES.filter(function(a) { return l[a[0]] > 0 || (upcoming && l[a[3]]); }).map(function(a) {
      var name = S[a[1]] + ' (' + S[a[1] + 'Age'] + ')';
      return { label: l[a[0]] > 0 && !hideCounts ? name + ': ' + l[a[0]] : name, cls: a[2] };
    });
  }

  function updatedText(ts) {
    return ts ? S.updated + ' ' + new Date(ts).toLocaleDateString(S.locale, { month: 'short', day: 'numeric', year: 'numeric' }) : '';
  }

  function listingUrl(license) {
    var lic = String(license || '').replace(/\D/g, '');
    return lic.length === 9 ? SITE + '/' + lic : '';
  }

  function renderSingle(data) {
    var l = data && data[0] ? data[0] : null;
    var st = getVacancyStatus(l);
    var spots = st.showSpots ? spotParts(l, st.upcoming) : [];
    var badges = spots.map(function(s) { return '<span class="fcc-widget-spot-badge ' + s.cls + '">' + esc(s.label) + '</span>'; }).join('');
    var link = l ? listingUrl(l.license_number) : '';
    var updated = l ? updatedText(l.last_updated) : '';
    var footer = (updated || link)
      ? '<div class="fcc-widget-footer"><span>' + esc(updated) + '</span>' +
          (link ? '<a href="' + link + '" target="_blank" rel="noopener">' + esc(S.seeListing) + ' &rarr;</a>' : '') +
        '</div>'
      : '';
    container.innerHTML =
      '<div class="fcc-widget">' +
        '<div class="fcc-widget-header"><h3 class="fcc-widget-title">' + esc(S.titleOne) +
          (isDemo ? ' <span class="fcc-widget-example">' + esc(S.example) + '</span>' : '') + '</h3></div>' +
        '<div class="fcc-widget-single">' +
          '<div class="fcc-widget-single-status ' + st.status + '">' + esc(st.text) + '</div>' +
          (badges ? '<div class="fcc-widget-spots">' + badges + '</div>' : '') +
        '</div>' +
        footer +
      '</div>';
  }

  function renderMulti(items) {
    var locations = items.map(function(it) {
      return { home: it.home, row: it.row, st: getVacancyStatus(it.row) };
    }).sort(function(a, b) {
      return (a.st.sortOrder - b.st.sortOrder) || String(a.home.business_name).localeCompare(String(b.home.business_name));
    });

    var lastUpdated = locations.reduce(function(latest, loc) {
      var ts = loc.row && loc.row.last_updated;
      return ts && (!latest || new Date(ts) > new Date(latest)) ? ts : latest;
    }, null);

    var rows = locations.map(function(loc) {
      var h = loc.home;
      var href = '';
      if (linkBase) {
        var slug = (h.neighborhood || h.business_name).toLowerCase().replace(/\s+/g, '-');
        href = linkBase + '/' + slug + '.html';
      } else if (loc.row) {
        href = listingUrl(loc.row.license_number);
      }
      var detail = loc.st.showSpots ? spotParts(loc.row, loc.st.upcoming).map(function(s) { return s.label; }).join(', ') : '';
      var inner =
        '<div><div class="fcc-widget-name">' + esc(h.business_name) + '</div>' +
          '<div class="fcc-widget-location">' + esc(h.neighborhood || h.zip_code) + '</div></div>' +
        '<div><div class="fcc-widget-status ' + loc.st.status + '">' + esc(loc.st.text) + '</div>' +
          (detail ? '<div class="fcc-widget-detail">' + esc(detail) + '</div>' : '') + '</div>';
      return href
        ? '<a href="' + esc(href) + '" class="fcc-widget-row"' + (linkBase ? '' : ' target="_blank" rel="noopener"') + '>' + inner + '</a>'
        : '<div class="fcc-widget-row">' + inner + '</div>';
    }).join('');

    container.innerHTML =
      '<div class="fcc-widget">' +
        '<div class="fcc-widget-header"><h3 class="fcc-widget-title">' + esc(S.titleMany) + '</h3></div>' +
        rows +
        '<div class="fcc-widget-footer"><span>' + esc(updatedText(lastUpdated)) + '</span></div>' +
      '</div>';
  }

  fetchVacancyData()
    .then(function(data) {
      if (isProviderMode) {
        renderSingle(data);
      } else if (!data || data.length === 0) {
        container.innerHTML = '<div class="fcc-widget"><div class="fcc-widget-error">' + esc(S.noData) + '</div></div>';
      } else {
        renderMulti(data);
      }
    })
    .catch(function(err) {
      console.error('FCC Widget Error:', err);
      container.innerHTML = '<div class="fcc-widget"><div class="fcc-widget-error">' + esc(S.error) + '</div></div>';
    });
})();
