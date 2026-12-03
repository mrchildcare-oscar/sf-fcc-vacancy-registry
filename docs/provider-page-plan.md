# Plan: provider page (familychildcaresf.com/providers) + website widget

Status: widget fix LIVE 2026-12-03 (dpl_AehNiWSppgHh9mbCffEnSZKoK4DF). Provider page LIVE 2026-12-03 (dpl_CYhRurcWpsiaRrSL8MRMxCfYaHtZ, commit 2d74dad). Self-built-site data option: planned, not built (Oscar to decide).
Agreed with Oscar 2026-12-03: one static provider page that explains this feature and hosts future ones;
widget fix first. Oscar: license-number links don't make sense for families/providers to share by hand; the
widget "could still have value for some", and "plan for self building website need too".
WeChat message (`docs/provider-link-message.md`) is ON HOLD — to be rewritten to point at /providers.

## 1. Widget fix (public/widget.js) — built

Problem (live query 2026-12-03): `get_provider_vacancy` / `get_org_vacancies` never check `expires_at`;
90 of 129 active providers had an expired listing that still carried spots, so the widget showed e.g.
"9 spots open" from a February listing. Also checked spots before dates (Sunset showed "2 spots open";
the site shows "Opening January").

Now: reads the `public_listings` view (no DB change); expired → "Contact for current availability", no
counts; same open / opening soon / waitlist rules as `src/lib/upcoming.ts`; `data-lang` en/es/zh; "See full
listing" → short link `familychildcaresf.com/<license>`; names HTML-escaped. Org mode keeps `data-link-base`
(daycaresf.com). Used today by daycaresf.com (6 location pages, provider mode; homepage, org mode) — they
change the moment widget.js ships to prod.
New strings flagged NEW in widget.js: EN "Contact for current availability", "See full listing"; all ES/ZH
titles, loading/error lines, contact line and see-listing link.

## 2. Provider page — next

Static, trilingual (`public/providers/`, `/es/providers/`, `/zh/providers/`, same scaffold as the
financial-assistance pages). No sign-in needed (most Jotform providers have no login). Sections:
1. List or update your openings (Jotform / sign in — both exist).
2. Show your openings on your own website: type license # → live widget preview → copy code; language pick.
3. Your listing link (short link), as a minor extra.
4. Future features get new sections; the URL never changes.
Point "Are you a licensed FCC provider?" (PublicListings) and the provider side of the top bar here.
Short go link: `/go/providers`.

## 3. Providers who build their own website — plan

For sites built by hand or with AI tools that want their own design instead of the widget box:
- Offer the same data as plain JSON, documented on the provider page with a copy-paste example
  (fetch → show status). Candidate: `familychildcaresf.com/api/listing/<license>.json`, or document the
  read-only `public_listings` REST call the widget already makes.
- Same allow-list as the widget: status, spot counts by age, opening month, last updated, listing link.
  No phone, email or address.
- Decide later (Oscar): build the JSON endpoint vs document the existing REST call. The endpoint is
  friendlier and lets us change the database without breaking providers' sites.
