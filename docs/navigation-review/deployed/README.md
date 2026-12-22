# Staging verification · 22 December 2026

[Staging](https://katzenherz-staging.moonwitch.art/de) runs `baba112` from the [private staging archive](https://github.com/moon-witch/Katzenherz/actions/runs/51124088960). [Release checks passed](https://github.com/moon-witch/Katzenherz/actions/runs/51122806675). Compare the [previous deployment](../../staging-followup/deployed/README.md) and [local review](../README.md).

The web and worker containers are healthy. The proxy briefly returned 502 and 503 during replacement. HTTP now redirects to HTTPS, unauthenticated access returns 401, and the health check returns 200. The builder is stopped and its temporary download variable was removed.

No migration, seeding, import or editorial changes accompanied the restart. Before and after deployment the public destination sets matched for 143 profiles, 189 news items and 27 campaign and report links. Sampled Pirate and Bandito pages matched. Paragraphs, image sources and disclosure labels from the work, regional, association, help, contact and winter campaign pages were accounted for across the reorganised pages. This comparison covered public content only.

Chromium and WebKit exercised the revised header, menu, footer, search and filter controls, pagination, return focus and scroll, regional links, all four locales with 15 Peristeri results, installation guidance and root service worker registration. The legacy archive link opened 26 past reports. The named donation form retained its project, and the separate general giving path remained available. Staging payment submission stayed disabled.

Greek responsive checks covered widths 320, 390, 640, 768, 1150, 1151, 1280 and 1440. Browser viewports simulated phones. No physical installation, private session, live payment or external message was part of these deployed checks. The isolated suite covers authenticated launch and zero and multiple project scenarios.

[Mobile menu](menu390.png)

| View | Chromium 1440 × 960 | WebKit 390 × 844 |
| --- | --- | --- |
| Home | [Desktop](home1440.png) | [Mobile](home390.png) |
| Regional work | [Desktop](work1440.png) | [Mobile](work390.png) |
| Chania | [Desktop](region1440.png) | [Mobile](region390.png) |
| Footer | [Desktop](footer1440.png) | [Mobile](footer390.png) |
| Language picker | [Desktop](language1440.png) | [Mobile](language390.png) |
| Catalogue | [Desktop](top1440.png) | [Mobile](top390.png) |
| Scrolled to 1,350 px | [Desktop](down1440.png) | [Mobile](down390.png) |
| Returned to 935 px | [Desktop](up1440.png) | [Mobile](up390.png) |
| Open filters | [Desktop](filter1440.png) | [Mobile](filter390.png) |
| Active project | [Desktop](help1440.png) | [Mobile](help390.png) |
| Historic results | [Desktop](results1440.png) | [Mobile](results390.png) |
| Named donation | [Desktop](project1440.png) | [Mobile](project390.png) |
| Archive news | [Desktop](news1440.png) | [Mobile](news390.png) |
| Installation | [Desktop](install1440.png) | [Mobile](install390.png) |
