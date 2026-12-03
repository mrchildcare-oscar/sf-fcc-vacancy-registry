// Build-time listings snapshot for the homepage's pre-hydration HTML (index.html #root fallback).
//
// Why: crawlers, answer engines and page reviewers (e.g. Click Architect) read the raw HTML, which before this
// held only the ELFA text, never the listings. React replaces #root on mount, so families with JS never see it
// for more than a moment. Plan: docs/listing-link-plan.md "Static homepage HTML (option 1)".
//
// PRIVACY (Oscar, 2026-12-02): program name + license # + neighborhood ONLY. No phone, website, email, address,
// ZIP or notes. The column allow-list below is the enforcement point; a response with any other field is refused.
//
// FRESHNESS (Oscar, 2026-12-02): refreshes only when the site is built/deployed — no scheduled rebuilds. The
// block is stamped "as of <date>" so an old snapshot says so.
//
// COUNTING: mirrors PublicListings.tsx — same query window as getPublicListings (expires_at within the last
// 30 days), same "open now" / "opening soon" rules (src/lib/upcoming.ts), same fresh-vs-older split
// (src/lib/vacancyTtl.ts getListingFreshness). The headline count = listingsWithOpenings.length, the number the
// app shows next to "programs with openings".
//
// READ-ONLY: one anon-key SELECT, the same access any visitor has. On any failure it returns null and the
// caller leaves index.html unchanged (ELFA-only fallback, as before) — a failed fetch never fails the build.

import { escapeHtml as esc } from './html.mjs';
import { isOpenNow, isUpcoming } from '../../src/lib/upcoming.ts';
import { getListingFreshness } from '../../src/lib/vacancyTtl.ts';

export const SNAPSHOT_MARKER = '<!-- LISTINGS-SNAPSHOT -->';

const APPROVED_COLUMNS = [
  'business_name',
  'license_number',
  'neighborhood',
  // Read only to apply the app's rules; never rendered.
  'available_date', 'total_spots_available', 'last_updated', 'expires_at', 'waitlist_available',
  'infant_spots', 'toddler_spots', 'preschool_spots', 'school_age_spots',
  'accepting_infants', 'accepting_toddlers', 'accepting_preschool', 'accepting_school_age',
];

const TZ = 'America/Los_Angeles';

async function fetchListings(url, key) {
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const qs = `select=${APPROVED_COLUMNS.join(',')}&expires_at=gt.${encodeURIComponent(since)}`;
  const res = await fetch(`${url}/rest/v1/public_listings?${qs}`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`public_listings fetch failed: ${res.status}`);
  const rows = await res.json();
  for (const r of rows) {
    const extra = Object.keys(r).filter(k => !APPROVED_COLUMNS.includes(k));
    if (extra.length) throw new Error(`disallowed fields in response: ${extra.join(', ')}`);
  }
  return rows;
}

/** "Dec. 3, 2026" — American, month-first (memory feedback-american-spelling). */
function usDate(d) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: TZ, month: 'short', day: 'numeric', year: 'numeric' })
    .formatToParts(d);
  const get = t => parts.find(p => p.type === t).value;
  const month = get('month');
  return `${month}${month === 'May' ? '' : '.'} ${get('day')}, ${get('year')}`;
}

function monthName(ymd) {
  const [y, m] = ymd.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleString('en-US', { month: 'long' });
}

// The intake form's catch-all choice ("Other (not listed)") isn't a place; treat it as no neighborhood.
const hoodOf = l => {
  const h = (l.neighborhood || '').trim();
  return /^other\b/i.test(h) ? '' : h;
};

// Grouped by neighborhood (as the app groups its list); programs with no neighborhood go last.
const byHoodThenName = (a, b) => {
  const ha = hoodOf(a), hb = hoodOf(b);
  return (!ha - !hb) || ha.localeCompare(hb) || a.business_name.localeCompare(b.business_name);
};

function item(l, extra = '') {
  const lic = String(l.license_number || '').replace(/\D/g, '');
  const name = esc(l.business_name.trim());
  const link = lic ? `<a href="/#public?license=${lic}">${name}</a>` : name;
  const hood = hoodOf(l) ? ` &middot; ${esc(hoodOf(l))}` : '';
  const licText = lic ? ` &middot; License ${lic}` : '';
  return `          <li>${link}${hood}${licText}${extra}</li>`;
}

function list(rows, extraFn) {
  return `        <ul>\n${rows.map(l => item(l, extraFn ? extraFn(l) : '')).join('\n')}\n        </ul>`;
}

/** Returns { html, counts } or null (caller then leaves index.html as is). */
export async function buildHomepageSnapshot({ url, key, now = new Date(), log = console }) {
  if (!url || !key) {
    log.warn('[homepage-snapshot] VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY missing — snapshot skipped');
    return null;
  }
  let listings;
  try {
    listings = await fetchListings(url, key);
  } catch (e) {
    log.warn(`[homepage-snapshot] ${e.message} — snapshot skipped, homepage keeps the ELFA-only fallback`);
    return null;
  }

  const withOpenings = listings.filter(l => isOpenNow(l, now)); // = listingsWithOpenings (headline count)
  const older = withOpenings.filter(l => getListingFreshness(l.last_updated, l.expires_at) === 'stale');
  const openNow = withOpenings.filter(l => !older.includes(l));
  const soon = listings.filter(l => isUpcoming(l, now)).sort((a, b) => a.available_date.localeCompare(b.available_date) || byHoodThenName(a, b));
  openNow.sort(byHoodThenName);
  older.sort(byHoodThenName);

  if (withOpenings.length + soon.length === 0) {
    log.warn('[homepage-snapshot] 0 listings returned — snapshot skipped');
    return null;
  }

  const date = usDate(now);
  const parts = [
    `<h2>${withOpenings.length} programs with openings</h2>`,
    `        <p>As of ${date}. This list is a snapshot from when the site was last published. <a href="/#public">See the live list</a> for today's openings and how to contact each program.</p>`,
  ];
  if (openNow.length) parts.push(`        <h3>Open now</h3>`, list(openNow));
  if (soon.length) parts.push(`        <h3>Opening soon</h3>`, `        <p>Openings expected in the next 6 months.</p>`, list(soon, l => ` &middot; Opening ${monthName(l.available_date)}`));
  if (older.length) parts.push(`        <h3>Older listings</h3>`, `        <p>These programs reported availability a while ago. Contact them directly to confirm.</p>`, list(older));

  return {
    html: parts.join('\n'),
    counts: { withOpenings: withOpenings.length, openNow: openNow.length, older: older.length, soon: soon.length, date },
  };
}
