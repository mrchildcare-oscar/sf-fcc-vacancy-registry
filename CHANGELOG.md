# Changelog: familychildcaresf.com

What changed on the live site, newest first. For the team and for Oscar: one place to see what was added,
changed or removed, which commit and deployment it shipped in, what still needs a human review, and how to roll
back. Audience-facing announcements live in `docs/release-notes/`; the July search rebuild has its own notes in
`docs/rebuild-changelog.md`. Entries start 2026-10-01; earlier history is in `git log`.

Dates are Pacific time. "Prod" = the Vercel production deployment aliased to familychildcaresf.com.

## How to add an entry

Before any preview or production deploy, run `npm run review` (`scripts/review.mjs`). It must end in PASS;
WARN lines are open decisions listed below. When you fix a drift, add a check for it there.

One entry per production deploy, at the top. Copy this block:

```
## YYYY-MM-DD: short title
Prod deployment `dpl_...` (commit `abc1234`, deployed HH:MM). Roll back to: `dpl_...`.

Added / Changed / Removed / Fixed: one line each, with the file or page and the numbers.
Needs review: copy that went live without Oscar's review, unverified claims, open questions.
```

Rules: facts come from a source (state licensing data, sf.gov, DEC sheets), and the entry names it. New Spanish
or Chinese wording is always listed under "Needs review" until Oscar signs it off.

## Things that must change together

- **ELFA license list:** `src/lib/elfa.ts`, `supabase/functions/_shared/elfa.ts` and
  `supabase/functions/refresh-elfa/index.ts` must hold the identical set (381 licenses as of 2026-10-01).
- **Income ceilings (SMI, 85% SMI, AMI), reissued every July by SF DEC:** `src/lib/eligibility.ts`,
  `public/ca-eligibility-widget.js`, the family-of-2/4/6 lines in `src/i18n/*.json`, the static pages in
  `public/**` (financial-assistance, choose, infant-care, child-care, home, and the family-size doc pages that
  quote MONTHLY caps), and `scripts/generate-zh-subsidy-pdf.mjs`. Check the live site afterward; the repo can be
  ahead of production.
- **Tuition credit amounts (FY 2026-27, DEC rate sheet and sf.gov):** the age-group table on the
  financial-assistance, choose and infant-care pages in three languages.
- **"Open today" vs "Opening soon":** one rule, `isOpenNow` / `isUpcoming` in `src/lib/upcoming.ts`, used by the
  listings page, the inquiry form and `scripts/generate-openings.mjs`. Change it there, not in a copy.
- **Citywide facility counts:** the stat blocks on `family-child-care-vs-centers`, `child-care-san-francisco`
  and `infant-care-san-francisco`, in three languages. These were hard-coded in March 2026 and drifted; refresh
  from state licensing data.

## Parked and open (not shipped)

- On `staging`, not deployed: commit `2efca61` (`npm run review` harness, and the `/go/links` page now lists
  `/go/donate`). Ships with the next production deploy.
- Branch `fair-2026-wip` (`b1846ca`): Fair 2026 page edits (Jotform RSVP, per-language QR codes, partner logos).
  The Fair is over; contains unreviewed Chinese. Not merged.
- 13 family child care license numbers on DEC's CARES 3.0 list are closed and replaced; the draft message to
  DEC's stipend team has not been sent. Doc: https://claude.ai/artifact/CQnUyXxEU9raHb1z87aJax
- Hidden `?redesign=1` mockup screen (`src/redesign/screens/EligibilityScreen.tsx`) still says "ELFA covers your
  full tuition" with a made-up "$0/mo" and "About $400/mo". Not linked from the site.

## 2026-12-18: openings map and tappable history on /insights
Prod deployment `dpl_5vWuVuwbifjbrmzvFGCN17JMffFo` (commit `b2fb02c`). Roll back to: `dpl_WLRrJWzW2XPdf1qLLRNQ6uw7Pt1t`.

Added: neighborhood map of spots open now with an age filter (boundaries: DataSF `gfpk-269f`); monthly history as tappable bars, finished months only; separate line for spots opening later.
Changed: the whole page counts only unexpired listings open today with at least one spot (was 39 programs / 141 spots, now 23 / 82 on the same data).
Database (live, same day): confirmation tokens locked and provider approval/verification/organization fields made read-only to accounts (`docs/security/2026-12-17-token-and-fields.sql`); monthly snapshot moved to month end with the same counting rule (`docs/security/2026-12-18-monthly-count.sql`).
Needs review: nothing new in es/zh-TW (Oscar approved the wording 2026-12-18). Open: digest email still says "this month"; neighborhood merges on the map are a judgment call.

## 2026-12-15: daily report email shows new parent inquiries
Supabase edge function `send-daily-report` only, deployed 10:44; no Vercel deployment. Roll back: redeploy the
function from commit `0f54667`.

Added: when a non-test inquiry arrived in the last 24 hours, the subject starts with "N new inquiry/inquiries" and a
box at the top lists provider, age group and Pacific time. No parent names or contact details.
Fixed: "pending" was always 0 because that status does not exist in `parent_inquiries`. It now counts non-test
inquiries with status `new`, shown as "not yet opened on the site". "Replied" now reads "marked replied".
Note: deploy with Supabase CLI v2 (`npx supabase@2`); v3 rejects the `[inbucket]` section in `supabase/config.toml`.

## 2026-12-04: widget shows the opening day and age groups; providers can hide spot counts
Prod deployment `dpl_WLRrJWzW2XPdf1qLLRNQ6uw7Pt1t` (commit `1b90edd`, Oscar: "Go to prod"). Roll back to:
`dpl_6L1kMczqWzWFdUFJkiy9ELGzWQML`.

Fixed: `public/widget.js` upcoming openings read "Opening January 17" plus the age groups they are for (a parent
read Sunset's bare "Opening January" as an opening for any age; regression from the 12-03 entry below). Every age
badge carries its range from the reviewed `vacancy.*Age` strings, e.g. "Toddler (2-3 yrs): 2".
Added: `data-spots="hide"` on the embed code: "Openings" (reviewed `publicListings.hasOpenings`) and age groups,
no counts. `/providers` widget builder (EN/ES/ZH, `scripts/generate-providers-page.mjs`) has a
"Number of spots: Show / Hide" menu that sets it. Hidden counts are still in the public listing data and on the
listing page; this only changes the provider's own widget.
Reviewed (Oscar, 2026-12-04, "Chinese looks fine, keep it"): ZH 空位數量 / 顯示 / 不顯示, the builder note
「如果不想讓人看到有幾個空位，可以選「不顯示」。家長還是會看到收哪個年齡組、什麼時候開始。」 and the date fill 「1月17日開放」.
Needs review: new ES "Número de espacios: Mostrar / Ocultar" and its note; date fill "Vacante en 17 de enero".

## 2026-12-03: widget example number 000000000
Prod deployment `dpl_6L1kMczqWzWFdUFJkiy9ELGzWQML` (commit `4faa0d5`, deployed 11:27). Roll back to:
`dpl_CYhRurcWpsiaRrSL8MRMxCfYaHtZ`.

Added: `public/widget.js` with `data-provider="000000000"` shows sample openings (3 open: Infant 1, Toddler 2)
with an "Example" tag, no network call and no listing link. For the provider video and demos; real numbers unchanged.
Needs review: ZH 範例, ES "Ejemplo" (new). Embedders incl. daycaresf.com unaffected (only that number).

## 2026-12-03: provider page /providers (EN/ES/ZH)
Prod deployment `dpl_CYhRurcWpsiaRrSL8MRMxCfYaHtZ` (commit `2d74dad`, deployed 11:04). Roll back to:
`dpl_AehNiWSppgHh9mbCffEnSZKoK4DF`.

Added: `/providers/`, `/es/providers/`, `/zh/providers/` (generated by `scripts/generate-providers-page.mjs`):
list/update section (Jotform intake + sign-in, reviewed strings) and a widget builder (license check, live
preview, copy-the-code). `/go/providers` → `/providers/`. Sitemap: 3 URLs.
Changed: `public/assets/lang-switcher.js`: on static pages the provider tab now opens `/providers/` (was the
sign-in screen) and is active there. The SPA's own top bar still goes to sign-in.
Verified live: all three languages 200, no JS errors, widget preview, code, copy (system clipboard), links.
Needs review: ES page copy (Spanish reader). ZH page copy shown to Oscar 2026-12-03 with the go-to-prod.

## 2026-12-03: embed widget stops showing expired openings
Prod deployment `dpl_AehNiWSppgHh9mbCffEnSZKoK4DF` (commits `4da79f4` + `fadd4ec`, clean `git archive` export).
Roll back to: `dpl_Go4817yDtDdoGeiqR7LwmjbV1yEL`.

Fixed: `public/widget.js` read RPCs that ignore `expires_at` (90 of 129 active providers had an expired
listing still carrying spots; e.g. a Feb. 11 listing showed "9 spots open"). Now reads `public_listings`
(no DB change): expired → "Contact for current availability", no counts; open / opening soon / waitlist
rules match `src/lib/upcoming.ts` (Sunset: "2 spots open" → "Opening January", as on the site);
`data-lang` en/es/zh; "See full listing" → `familychildcaresf.com/<license>`; names escaped.
Affects every embed, incl. daycaresf.com — verified live: homepage (org mode), /locations/sunset/,
/locations/hayes-valley/. Plan for the provider page + self-built-site data: `docs/provider-page-plan.md`.
Needs review: ES strings marked NEW in widget.js. ZH 目前空位 / 各托兒計畫空位 / 請直接聯絡查詢最新空位 /
查看完整資料 approved by Oscar 2026-12-03 ("those labels are good").

## 2026-12-03: short listing links (familychildcaresf.com/<license #>)
Prod deployment `dpl_Go4817yDtDdoGeiqR7LwmjbV1yEL` (commit `a3638dc`, clean `git archive` export). Roll back
to: `dpl_HzkKX4cd1eFbMRNrBav9upvzWozz`.

Added: `vercel.json` redirect `/:license(\d{9})` → `/#public?license=:license` (307), at Oscar's request so
providers can type the link. Verified live: 384004096 / 384002797 / 384004036 redirect and open the card
(preview, 1280 + 390); unknown license shows the not-found note; `/12345` still 404; `/openings/` 200.
Provider message draft switched to short links: `docs/provider-link-message.md` (not sent; ZH/ES need review).

## 2026-12-03: homepage HTML lists the current programs (build-time snapshot)
Prod deployment `dpl_HzkKX4cd1eFbMRNrBav9upvzWozz` (commit `9ad1fd2`, clean `git archive` export). Roll back
to: `dpl_8X9s2a6EAMJFHLu5iKxPPbXAcQ2H`.

Added: Vite build step `homepage-listings-snapshot` + `scripts/lib/homepage-snapshot.mjs` fill the
`<!-- LISTINGS-SNAPSHOT -->` marker in `index.html`'s #root fallback with name · neighborhood · license #
(no phones, per Oscar 2026-12-02), stamped "As of <date>". Refreshes on every build/deploy only. A failed
fetch leaves the ELFA-only fallback (tested with a bad key). Counts mirror PublicListings.tsx. Verified live:
37 with openings (17 open now + 20 older), 2 opening soon, 39 links; app headline also 37.
Open decision: the app headline counts listings expired <30 days ago ("Older Listings", 20 of 37).
Needs review (EN only, new): "This list is a snapshot from when the site was last published" and
"Openings expected in the next 6 months."

## 2026-12-03: eligibility-tool source line translated (ES/ZH)
Prod deployment `dpl_8X9s2a6EAMJFHLu5iKxPPbXAcQ2H` (commit `47ceba6`, clean `git archive` export, deployed
01:18). Roll back to: `dpl_5uhL5RrXALZPGBtaoaudTfK2NSQP`.

Fixed: `eligibility.sourceNote` / `sourceLink` were still English in `es.json` and `zh-TW.json` (since
`d4527c0`); spotted by Oscar on the Chinese page. Built from reviewed static-page wording
(`/zh/financial-assistance/`, `/es/financial-assistance/`). Scan of all keys: no other ES/ZH value left in
English (only "Head Start" and email placeholders, intentional).
Needs review: ZH 「資料來源」 with 收入上限 and link 「到 sf.gov 看官方網頁」; ES "provienen del" and
"Vea la página oficial en sf.gov".

## 2026-12-03: direct links work in an already-open tab
Prod deployment `dpl_5uhL5RrXALZPGBtaoaudTfK2NSQP` (commit `a222f49`, clean `git archive` export, deployed
01:09). Roll back to: `dpl_5wMqUD93W52rj7cZAZdEdVxeVRmb`.

Fixed: `#public?license=` was ignored when the registry was already open in the tab (hash-only change never
remounts `PublicListings`); found by Oscar testing 384004096 and 384002797. Now listens for `hashchange`.
Verified live: 3 licenses × fresh / hash change / link-after-link × desktop + phone, 18/18.

## 2026-12-03: direct listing links + Children's Council web address fix
Prod deployment `dpl_5wMqUD93W52rj7cZAZdEdVxeVRmb` (commit `756ccc9`, clean `git archive` export, deployed
00:54). Roll back to: `dpl_Cp15MBviYaDFBVFWveXmhVXkGjWQ`.

Added: `/#public?license=<CCLD #>` opens one home with its card expanded and scrolled below the sticky header,
opening the Older / Currently Full section if needed; unknown license → full list + note
(`PublicListings.tsx`). PostHog `listing_view` carries `source: direct_link` for these opens (`analytics.ts`).
Plan, data and decisions: `docs/listing-link-plan.md`.
Fixed: homepage fallback text (`index.html`) gave Children's Council's site as `childcaresf.org`, a domain that
does not resolve; now `childrenscouncil.org`, matching `src/lib/eligibility.ts` and the static guide pages.
Also shipped (already committed, first time in prod): `npm run review` harness; `/links.html` lists `/go/donate`.
Needs review: new key `publicListings.linkedNotFound`. ES "Ese programa no aparece en la lista en este momento.
Aquí hay otros programas con vacantes." ZH 「這個托兒計畫暫時不在列表上，下面是其他有空位的托兒計畫。」

## 2026-11-26: code-review fixes (zh counts, one "open today" rule, zh donate wording)
Prod deployment `dpl_Cp15MBviYaDFBVFWveXmhVXkGjWQ` (commit `95f29ce`, built from GitHub, deployed 11:56).
Roll back to: `dpl_FoGwu7pHJqBibtnNra7KtznEhwnh`. Preview reviewed by Oscar (`sf-fcc-vacancy-registry-bq08jhpm8`);
`npm run review` PASS (0 failed, 2 warnings).

- **Fixed:** the zh child-care page said 892 facilities / 370 centers. It now says 1,252（2026年9月）/ 400, the same
  as en/es (state licensing data of Sept. 20, 2026, per commit `7d45fc7`). Checked live: no 892 left.
- **Fixed:** `/openings/` counted homes opening in a later month, and waitlist-only homes, as current openings. It
  now uses the listings page's rule (`isOpenNow` in `src/lib/upcoming.ts`). Regenerated 2026-11-26: 20 programs,
  84 spots (the old rule gave 26 and 86). Checked live.
- **Fixed:** the inquiry form offers the same age groups the listing card shows (spots or "accepting" flag).
- **Changed:** zh donate copy uses the glossary terms 家庭托兒者 and 家庭托兒所 (`src/i18n/zh-TW.json`,
  `public/zh/donate/`).
- **Removed:** the unused `language.spanish` key from `es.json`; en/es/zh are back to 534 keys each.
- **Needs review:** new Chinese tax line 「在法律允許的範圍內，您的捐款可以用作扣稅。」 ("to the extent allowed by
  law", which the English had and the Chinese dropped). Live since this deploy; not yet signed off word for word.

## 2026-11-25: "Opening soon" section on the listings
Prod deployment `dpl_FoGwu7pHJqBibtnNra7KtznEhwnh` (commits `1979bee`, `5869209`; clean export, deployed 2026-11-25).
Roll back to: `dpl_7TWJHb1hxBmxoGLsuMFKKg5bWEDD`. Preview reviewed by Oscar (`sf-fcc-vacancy-registry-pfry6f3zg`).

- **Added:** an "Opening soon" group on the public listings, between homes open now and "Currently full". A home
  lands there when its available date is in a later month, at most 6 months ahead, and it reported spots or age
  groups. Cards say "Opening <Mon YYYY>" with the age groups. Rule in `src/lib/upcoming.ts`, tests in
  `src/components/registry/isUpcoming.test.ts`.
- **Changed:** homes with future-dated spots no longer count as open today (MEFC Sunset's 2 January toddler spots;
  ME Playschool moved out of "Currently full"). The open-now totals, ELFA count and nearby fallback count only homes
  open today. The inquiry form for an upcoming home offers only the age groups it reported.
- **Needs review:** new Spanish ("Próximas vacantes", "Vacante en {month}", hint and info lines) and Chinese
  (即將開放, 未來6個月內預計開放的名額, {month}開放, the info line) strings. Open questions: spots dated more than
  6 months out still count as open (Lijun Ma, June 2027); the provider dashboard and Community Insights still
  count future-dated spots as open; the dashboard reads dates as UTC (a date on the 1st can show the prior month).

## 2026-10-09: corrected citywide facility counts
Prod deployment `dpl_7TWJHb1hxBmxoGLsuMFKKg5bWEDD` (commit `7d45fc7`, deployed 2026-10-09 00:33). Roll back to:
`dpl_FTvNsbfJYvq7ubmrhR7mpHeVyBCy`.

- **Fixed:** the stat blocks said 892 licensed facilities, ~900 homes and 370 centers, which cannot all be true.
  Now 1,252 licensed facilities, 852 family child care homes (297 large + 555 small) and 400 centers, labeled
  "Sept. 2026". Source: California Community Care Licensing download of 20 Sep 2026 (centers, large homes) plus
  the small-home count from the records request and the dashboard's small-home total.
- **Changed:** pages `family-child-care-vs-centers`, `child-care-san-francisco` (including its FAQ data),
  `infant-care-san-francisco`, in English, Spanish and Chinese. The Spanish child-care page said "892 centros"
  for all facilities; it now says "instalaciones".
- **Needs review:** whether showing the 555 small-home count publicly is OK. "Over 500 providers in the ELFA
  network" still appears on several pages and has not been re-verified (it reads like a family-child-care-only
  figure on the comparison page).

## 2026-10-07: the tuition credit explained
Prod deployment `dpl_FTvNsbfJYvq7ubmrhR7mpHeVyBCy` (commit `9f74fe2`, deployed 2026-10-07 12:48). Roll back to:
`dpl_cofvxFqLpNupJQKicoGaK2Mp9nNm` (Vercel no longer flags it as a rollback candidate; redeploying commit
`db1d069` from a clean checkout does the same).

- **Changed:** parents read "100% tuition credit" as 100% of their program's price. The pages now say the credit
  is a fixed monthly dollar amount equal to 100% (full) or 50% (half) of DEC's full-time ELFA rate for the
  child's age group, and the family pays the balance. Only up to 110% AMI is called free.
- **Added:** a "How the tuition credit works" block with the FY 2026-27 amounts (full credit infant $3,027,
  toddler $2,306, preschool $2,115 a month; half credit $1,514, $1,153, $1,058), a labeled hypothetical example
  ($2,500 program: $385 or $1,442 left for the family) and a new FAQ, on the financial-assistance, choose and
  infant-care pages in three languages. Source: DEC rate sheet FY 2026-27 and sf.gov (updated July 1, 2026).
- **Changed:** the eligibility tool no longer lists the 111-150% AMI tier under "FREE childcare"; the credit cards
  use the rate-based wording and the "coming soon" flag is gone. The family-size doc pages quoted last year's
  monthly caps ($15,587 and $22,600); now the FY 2026-27 150% AMI caps ($16,213 and $23,509), citing sf.gov.
- **Removed:** "effectively free", "fully covered", "at no extra cost", "50% off", the unsourced "$18,000 per
  year" savings claim, and the stale "Starting July 2026" wording for the half credit.
- **Needs review:** all new Spanish and Chinese wording; mixed 三藩市 and 舊金山 on the Chinese pages; the
  unsourced "approximately $36,000" subsidy line and "Covers full-time and part-time care" on the
  financial-assistance page (both left as they were); the English-language FAQ data on the Spanish and Chinese
  infant-care pages.

## 2026-10-01: FY 2026-27 income ceilings, sf.gov source line, ELFA list, Zeffy donations
Prod deployment `dpl_cofvxFqLpNupJQKicoGaK2Mp9nNm` (commit `db1d069`, deployed 2026-10-01 18:31). Roll back to:
`dpl_4ekXMSVGZWKiKAob2UyTXVr6HAaS` (the 2026-09-01 deployment).

- **Fixed:** the live site still served the FY 2025-26 income ceilings (family of four at 110% AMI: $171,450 shown
  vs $178,300 published), so families near a ceiling were told they did not qualify. The fix had been made in code
  on 2026-09-08 but never committed or deployed. Updated from DEC's combined eligibility sheet in
  `src/lib/eligibility.ts`, the embeddable widget, the i18n ceilings and the static pages (commit `da2319f`).
  85% SMI is now an explicit published table (115,632 for a family of four), not derived.
- **Added:** a source line under the eligibility tool, "Income limits come from the SF Department of Early
  Childhood, FY 2026-27 (updated July 1, 2026)", linking the sf.gov page (commit `d4527c0`).
- **Added:** five ELFA licenses confirmed on SFDEC's live directory: 384004639, 384004888, 384004825, 384005192
  and 384005252; the list went from 376 to 381 in all three copies (commits `e3d0717`, `99edd2f`). Found by
  cross-checking DEC's CARES 3.0 list: 13 of its family child care rows carry closed license numbers that were
  replaced by new ones.
- **Changed:** the donate page moved from the Join It widget to the Zeffy donation form, with the nonprofit
  disclosure (legal name, 501(c)(3), EIN 71-0958628) and `legalName`/`taxID` in the page data, in English,
  Spanish and Chinese; static donate pages use the 1200x630 PNG for `og:image` (commit `db1d069`).
- **Removed:** the Join It widget and its attribution link.
- **Needs review:** a test donation through Zeffy (the form URLs returned 403 to automated checks, so loading was
  never verified); the new Spanish and Chinese disclosure sentences; the source line is English-only on the
  Spanish and Chinese pages.
