# Staging verification · 22 December 2026

[Staging](https://katzenherz-staging.moonwitch.art/de) was captured at application revision `e0ed227` from the [private release archive](https://github.com/moon-witch/Katzenherz/actions/runs/51107608257). Both runtime containers reported healthy, HTTP redirected to HTTPS, the health endpoint returned 200 and anonymous access returned 401. The temporary build credential was removed and the builder stopped.

The web and worker image changed without migration, seeding or imports. The public sets of 143 profiles, 189 news items and 27 campaign and report destinations matched before and after deployment. Visible text and image references matched on association, work, regional, help and contact pages and the sampled Pirate profile and Bandito story after excluding the new UI labels. This was a public-content comparison. No private drafts were opened.

Both Chromium and WebKit verified phone and desktop layouts, language switching with 15 Peristeri results, filter cancellation and reset, paging, focus and scroll restoration, account choices, cancellation, project anchors, general giving, payment preview and unsaved form protection. Staging kept payment submission disabled. Verified email, private areas, staff authentication and simulated charges were tested in the isolated suite.

During a rapid profile visit the browser originally requested a locale-relative service worker. After the fix both engines registered `/service-worker.js` with root scope while the logo request was deliberately delayed. A separate rapid WebKit navigation run logged a transient script-load rejection. Root registration stayed active. A subsequent client hook retries an interrupted request once at the same root path and handles rejection. Both final screenshot runs finished without page errors or horizontal overflow. These are emulated viewports.

| Screen | Chromium 1440 × 960 | WebKit 390 × 844 |
| --- | --- | --- |
| Home | [Desktop](home-chromium-1440.png) | [Mobile](home-webkit-390.png) |
| Mission and footer | [Desktop](footer-chromium-1440.png) | [Mobile](footer-webkit-390.png) |
| Catalogue | [Desktop](cats-chromium-1440.png) | [Mobile](cats-webkit-390.png) |
| Filter disclosure | [Desktop](filters-chromium-1440.png) | [Mobile](filters-webkit-390.png) |
| Peristeri | [Desktop](applied-chromium-1440.png) | [Mobile](applied-webkit-390.png) |
| Footer languages | [Desktop](language-chromium-1440.png) | [Mobile](language-webkit-390.png) |
| Swiss German | [Desktop](applied-de-CH-chromium-1440.png) | [Mobile](applied-de-CH-webkit-390.png) |
| English | [Desktop](applied-en-chromium-1440.png) | [Mobile](applied-en-webkit-390.png) |
| Greek | [Desktop](applied-el-chromium-1440.png) | [Mobile](applied-el-webkit-390.png) |
| Profile | [Desktop](profile-chromium-1440.png) | [Mobile](profile-webkit-390.png) |
| Save | [Desktop](save-chromium-1440.png) | [Mobile](save-webkit-390.png) |
| Favourites | [Desktop](favorites-chromium-1440.png) | [Mobile](favorites-webkit-390.png) |
| Account | [Desktop](account-chromium-1440.png) | [Mobile](account-webkit-390.png) |
| Email entry | [Desktop](email-chromium-1440.png) | [Mobile](email-webkit-390.png) |
| Sponsorship | [Desktop](sponsor-chromium-1440.png) | [Mobile](sponsor-webkit-390.png) |
| Gift | [Desktop](gift-chromium-1440.png) | [Mobile](gift-webkit-390.png) |
| Project donation | [Desktop](campaign-chromium-1440.png) | [Mobile](campaign-webkit-390.png) |
| General giving | [Desktop](give-chromium-1440.png) | [Mobile](give-webkit-390.png) |
| Regional ending | [Desktop](region-chromium-1440.png) | [Mobile](region-webkit-390.png) |
| News ending | [Desktop](news-chromium-1440.png) | [Mobile](news-webkit-390.png) |
| Article ending | [Desktop](article-chromium-1440.png) | [Mobile](article-webkit-390.png) |

[Short viewport at 390 × 460](keyboard-webkit-390.png) · [Earlier baseline and isolated comparisons](../index.html)
