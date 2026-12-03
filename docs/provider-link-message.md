# Draft: WeChat / group message — "your own listing link"

Status: DRAFT 2026-12-03, for Oscar to send. Not sent by Claude.
Review: Chinese is NEW copy (needs Oscar's review). Spanish is new (needs a Spanish-reading peer; Oscar
doesn't review Spanish). Terms from memory `fcc-translation-glossary.md` and reviewed app strings
(執照號碼 / Número de licencia / 托兒計畫).

Facts behind it (checked 2026-12-03, live prod):
- Short link `familychildcaresf.com/<9-digit license #>` (vercel.json redirect, commit a3638dc) forwards to
  `/#public?license=<license #>` and opens that program's card, expanded, with
  contact details (PublicListings.tsx direct-link effect). Works for open now, opening soon, full with
  waitlist and older listings.
- If the program isn't in the list (no listing, expired more than 30 days ago, or full with no waitlist), the
  family sees "That program isn't listed right now. Here are other programs with openings."
- `384xxxxxx` is a placeholder; no real provider's number is used in the example.

---

## 中文

大家好！familychildcaresf.com 現在每個家庭托兒所都有自己的專屬連結。家長一打開，就會直接看到你的托兒計畫和聯絡方法，不用再自己慢慢找。

連結是這樣的：
familychildcaresf.com/你的執照號碼

例如你的執照號碼是 384xxxxxx，連結就是：
familychildcaresf.com/384xxxxxx

有家長問位的時候，可以直接把連結發給他們，也可以放在朋友圈或者名片上。

小提醒：如果你的空位資料很久沒更新，家長打開連結會看到「這個托兒計畫暫時不在列表上」。記得有空位或者滿位的時候都更新一下喔！

## English

Hi everyone! Every family child care program on familychildcaresf.com now has its own link. When a parent opens it, they go straight to your program and your contact details, with no searching.

Your link is:
familychildcaresf.com/YOUR LICENSE NUMBER

For example, if your license number is 384xxxxxx, your link is:
familychildcaresf.com/384xxxxxx

When a parent asks you about a spot, send them the link. You can also put it on your business card or social media.

A reminder: if your listing hasn't been updated in a long time, parents who open your link will see "That program isn't listed right now." Please update your openings whenever they change, including when you're full.

## Español

¡Hola a todos! Cada programa de cuidado infantil familiar en familychildcaresf.com ahora tiene su propio enlace. Cuando una familia lo abre, ve directamente su programa y cómo contactarle, sin tener que buscar.

Su enlace es:
familychildcaresf.com/SU NÚMERO DE LICENCIA

Por ejemplo, si su número de licencia es 384xxxxxx, su enlace es:
familychildcaresf.com/384xxxxxx

Cuando una familia le pregunte por un espacio, mándele el enlace. También puede ponerlo en su tarjeta o en sus redes sociales.

Un recordatorio: si su información no se ha actualizado en mucho tiempo, las familias que abran su enlace verán "Ese programa no aparece en la lista en este momento". Por favor actualice sus vacantes cada vez que cambien, también cuando esté lleno.
