# Fourth review on staging · 22 December 2026

[Staging](https://katzenherz-staging.moonwitch.art/de) · [Local comparison](../README.md) · [Previous release](../../navigation-review/deployed/README.md)

The [initial release](https://github.com/moon-witch/Katzenherz/actions/runs/51141802186) deployed `2a88fbb` over `baba112`. The [follow-up](https://github.com/moon-witch/Katzenherz/actions/runs/51143846757) deployed `09311b1` to correct a WebKit jump within the help page. The same staging runtime, database and storage were retained. No migrations, seeds, imports or editorial actions were performed. The proxy briefly returned 502 and 503 during container replacement.

## Before and after

| Screen | Chromium 1440 × 960 | WebKit 390 × 844 |
| --- | --- | --- |
| Home | [Before](before/home1440.png) · [After](after/home1440.png) | [Before](before/home390.png) · [After](after/home390.png) |
| General giving | [Before](before/give1440.png) · [After](after/give1440.png) | [Before](before/give390.png) · [After](after/give390.png) |
| Favourites | [Before](before/saved1440.png) · [After](after/saved1440.png) | [Before](before/saved390.png) · [After](after/saved390.png) |
| Language picker | [Before](before/language1440.png) · [After](after/language1440.png) | [Before](before/language390.png) · [After](after/language390.png) |
| Current projects | [Before](before/help1440.png) · [After](after/help1440.png) | [Before](before/help390.png) · [After](after/help390.png) |
| Direct project section | [Before](before/anchor1440.png) · [After](after/anchor1440.png) | [Before](before/anchor390.png) · [After](after/anchor390.png) |
| Named donation | [Before](before/project1440.png) · [After](after/project1440.png) | [Before](before/project390.png) · [After](after/project390.png) |

[1280 × 800 before](before/home1280.png) · [1280 × 800 after](after/home1280.png)

## Acceptance checks

- **Home.** At 1280 × 800 the rotated cards moved from 10 px behind the header to 22 px below it. The German campaign button cleared the bottom by 23 px. At 1440 × 960 the gap above the cards went from −5 to 23 px and the button had 52 px below it.
- **Guest donation.** The desktop title and form now align at x=400 in a 640 px column. The phone gutters are 20 px. The standalone campaign and gift links are gone. Changing the beneficiary updates the payment preview and form destination. The named checkout keeps its project and staging submission stays disabled.
- **Footers.** The gaps under the favourites footer went from 340 px on desktop and 189 px on mobile to zero. Account, gift and sponsorship entry, donation and a sampled article were checked for footer clearance and overflow.
- **Campaign labels.** The help page and both regional pages use rose Caveat on German, Swiss German and English headings. Greek uses the display serif. Project titles retain their own styling.
- **Language picker.** The selected locale has a check and no inset shadow. The current desktop navigation link retains its underline.
- **Fragment navigation.** The mobile projects heading moved from flush with the header to 16 px below. The named donation form moved from 22 px behind it to 20 px below. The catalogue retained its search, sort, filter, focus and scroll behaviour.

### Additional WebKit correction

Changing the fragment from `#aktionen` to `#ergebnisse` could stop at the old end of the page before the archive opened. The correction applies only when the scroll position still matches that old boundary. Compare the WebKit captures on [desktop before](intermediate/archive1440.png) and [desktop after](after/archive1440.png), and [mobile before](intermediate/archive390.png) and [mobile after](after/archive390.png). These two pairs compare the initial fourth-review deployment with the follow-up.

Three successive jumps in each browser at each reference width placed the results heading about 16 px below the header. The old WebKit gaps were 129 px on mobile and 448 px on desktop. WebKit also restored a later scroll position in the expanded archive.

## Verification

The public destination sets matched before and after deployment for all 143 profiles, 189 news items and 27 campaign and report destinations. Text and image checksums matched for the home work section, association, help, contact, both regions, the winter campaign, Pirate and the sampled Bandito article.

Both runtime containers reported healthy. HTTP redirected to HTTPS, unauthenticated access returned 401, and the health endpoint returned 200. Both browsers registered the root service worker. The temporary download link was removed. Local type checks, lint, production build, design validation, 11 unit tests, 28 integration tests and 50 browser tests passed.

## Scope

The public inventory compares paths across all listing pages and checksums of sampled text and image sources. It does not read private drafts. The tests used desktop and mobile browser viewports. Physical installation, authenticated private sessions on staging, live payments and external messages were outside the deployed checks.
