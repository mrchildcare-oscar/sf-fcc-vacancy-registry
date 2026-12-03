# Plan: one link per listing (for provider-referred families)

Status: DIRECT LINK LIVE 2026-12-03; STATIC HOMEPAGE HTML LIVE 2026-12-03 (dpl_HzkKX4cd1eFbMRNrBav9upvzWozz) (prod `dpl_5wMqUD93W52rj7cZAZdEdVxeVRmb`, commit
`756ccc9`; see CHANGELOG). Static homepage HTML (commit 9ad1fd2):
Vite build step `homepage-listings-snapshot` (vite.config.ts) + `scripts/lib/homepage-snapshot.mjs`
fills the `<!-- LISTINGS-SNAPSHOT -->` marker in index.html with name · neighborhood · license #
(no phones), stamped "As of <date>", on every build; on fetch failure it leaves index.html as is.
Counts mirror the app: first build = 37 with openings (17 open now + 20 older), 2 opening soon;
live site headline read the same day = 37 / Older Listings (20).
Why `/openings/` said 20 vs the app's 38: it was generated 2026-11-26 and counts only non-expired
listings; the app headline also counts listings expired <30 days ago (its "Older Listings").
Orientation copy not started.
Drafted 2026-12-02.

Built: `PublicListings.tsx` (license param → narrowed list, card expanded, sections opened,
scroll below sticky header, not-found note), `analytics.ts` (`source: 'direct_link'` on
PostHog `listing_view`), new key `publicListings.linkedNotFound` ×3 (ES + ZH new, need
review). Verified on local build: open now / opening soon / older / currently full /
unknown license at 1280 + 390; `npm run review` PASS (2 pre-existing warnings).
Provider-dashboard "your link" box deliberately skipped — links go out via WeChat.

## Why

A provider who tells a family "find me on familychildcaresf.com" sends them to a page
where listings are in random daily order. The family has to search, then tap the card
open to see the phone number / Send Inquiry. Today the closest thing to a direct link is
`#public?q=<text>`, which is a text match (e.g. "Modern Education" returns 5 homes) and
leaves the card collapsed.

Live data, `page_views` table (project egaecoxcpwqldktxlmvi), Jun 1 – Nov 30 2026,
queried 2026-12-02:

| Event | Count |
|---|---|
| `page_view` on `public` | 2,186 |
| `listing_view` (= a card expanded, PublicListings.tsx:330) | 707 |
| `contact_click` phone | 3 |
| `contact_click` website | 43 |
| `parent_inquiries` rows created | 1 |

Caveats: page_views are events, not unique visitors; a phone number read off a desktop
screen and dialled by hand is never recorded; nothing in `page_views` says where a visit
came from, so provider-referred traffic can't be separated today.

## The change

1. **Link format:** `https://familychildcaresf.com/#public?license=384004767`
   - Key = CCLD license number. Checked 2026-12-02: 136 providers, 136 distinct licenses,
     0 empty. Already public on every card and already searchable.
2. **PublicListings.tsx, hydrate effect (~line 257):** read `license`. If present:
   - set `filters.search` to the license so only that home shows;
   - once listings load, `setExpandedListing(<that provider_id>)` and
     `scrollIntoView` the card;
   - fire `trackListingView` plus a new PostHog property `source: 'direct_link'`
     (PostHog only — no `page_views` schema change, which would need Oscar's OK).
   - If the license isn't found (listing full/removed): show the normal list with a
     one-line note, not an empty page. Card may be in "Opening soon" / "Currently full"
     sections — expansion state is shared, so all three render paths (≈ lines 634, 846,
     1397) should just work; verify each.
3. **URL write-back effect (~line 308):** keep `license` in the hash while it's the active
   view, so "Copy link" on that view copies the direct link.
4. **Getting the link to providers:**
   - A "Your listing link" + copy button in the provider's own view (VacancyForm /
     ProviderSettings).
   - ⚠ Most Jotform-created listings aren't linked to a login (memory
     `fcc-registry-identity-linkage.md`), so many providers will never see that box.
     The practical route is FCCASF sending each provider their link — that's an
     outward-facing send and needs Oscar's go.
5. **Strings:** any new UI text ("Your listing link", "This program isn't listed right
   now") added to en/es/zh-TW together; Chinese flagged for Oscar's review.

## Verify before preview

- `npm run review` PASS.
- Playwright: open `#public?license=<id>` for one listing in each section (open now,
  opening soon, currently full, older) at 1280 and 390 widths → card expanded, in view,
  phone visible; unknown license → list + note.
- Then `vercel` preview → Oscar checks → only then prod.

## Related pieces (same effort, separate changes)

- **Static homepage HTML (option 1):** at build time, write the current listings into the
  `<div id="root">` fallback in `index.html` so crawlers / Click Architect see the real
  page. KEEP the existing ELFA text there (it's the WP1 SEO target). Use the same
  counting rule as the app (check why `/openings/` showed 20 programs vs 38 live).
- **Orientation copy:** who runs the site, "if a provider sent you here", plain gloss on
  ELFA — EN/ES/ZH together, new Chinese flagged. No scarcity or social-proof copy.
- **Long term (option 2):** separate static homepage + per-provider pages belongs to the
  Astro rebuild (`fcc-registry-platform` Phase 1), not this repo.

## Oscar's decisions (2026-12-02)

- Static HTML may include **program names + license #**, **no phone numbers** (phones and
  inquiry stay in the app). Widens the 2026-07-01 `/openings/` allow-list for the homepage
  only.
- Freshness: static listings refresh **only when a deploy happens** — no scheduled
  auto-deploys. Stamp the block "As of <date>" so a stale snapshot says so.
- Providers get their link via a **WeChat/group message** — Claude drafts (trilingual,
  new Chinese flagged), Oscar sends.
- Oscar: "We don't have enough traffic to know how the site [is] doing with real
  families" — the page_views numbers above are directional only, not proof.

## Not in this change

Showing Call / Send Inquiry on the collapsed card, the headline wording, and moving
"A service of FCCASF" up are separate findings from the 2026-12-02 manual review.
