# Provider video: script (ZH first)

Status: DRAFT video built 2026-12-03 (70 s), sent to Oscar for review. Voice: Gemini TTS "Puck" (Oscar's pick);
draft uses gemini-3.8-flash-lite-tts because the free tier allows 10 requests/day/model — re-run vo.py on
gemini-3.8-flash-tts for the final. Key: ~/.config/gemini/key (free project, no billing). Pipeline:
`scripts/provider-video/` (vo.py → rec.py [Playwright scenes] → build.py [slides, subs, ffmpeg]); Google Sites
screenshots in `sites-screens/` were taken in Oscar's Chrome (can't be re-shot headless: needs his login).
Plan: ~75 s, phone-size screen recording made by script (Playwright) so each language is a re-run.
Demo uses the widget example number `000000000` (labeled 範例; no real program on screen).
Step 4 is filmed in Oscar's copy of his Google Sites template "Widget demo for provider video" (My Drive,
unpublished).

Lines marked (page) reuse wording already on /zh/providers (Oscar saw it with the go-to-prod, 2026-12-03).
Everything else is NEW and needs review.

| # | On screen | Narration (zh-TW) |
|---|---|---|
| 1 | familychildcaresf.com home, listings scrolling | 家長會在 familychildcaresf.com 搜尋有空位的持牌家庭托兒。(page) 資料保持最新，家長就能看到正確的資訊。(page) |
| 2 | /zh/providers/ title 家庭托兒者專區 → form button and 「已經有帳號？」 | 想刊登或更新空位，可以到「家庭托兒者專區」。第一次刊登就填表；已經有帳號的，直接登入就可以。空位有變動的時候，包括滿位，記得更新一下。(last sentence: page) |
| 3 | Widget builder: type 000000000, pick 中文, 顯示預覽, 複製代碼 → 已複製！ | 如果您有自己的網站，也可以把空位放上去。輸入您的九位數執照號碼，選擇語言，按「顯示預覽」。看到方框之後，按「複製代碼」。影片裡用的是範例號碼。 |
| 4 | Google Sites editor: Insert → Embed → Embed code → paste → Next → Insert; drag bottom edge up | 用 Google Sites 做例子：在右邊按「Embed」，選「Embed code」，把代碼貼上，按「Next」，再按「Insert」。方框下面如果有空白，把底邊往上拉就好。 |
| 5 | Published page with the widget; then /zh/providers/ URL on screen | 您在這裡更新資料，網站上的方框也會跟著更新。(page) 資料過期的話，方框會顯示「請直接聯絡查詢最新空位」。(page, shortened) 詳情請上 familychildcaresf.com/providers。 |

[CHECK] Step 4 button names are said in English because Oscar's Google Sites interface is English. If most
providers use Chinese Google Sites, film it with the Chinese interface and say those labels instead.
