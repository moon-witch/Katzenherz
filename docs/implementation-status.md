# Implementation record · 21 December 2026

[Local setup and commands](../README.md) · [Acceptance criteria](delivery-backlog.md) · [Route contracts](design/screen-map.md) · [Technical tickets](technical-implementation-plan.md)

This is local development. No stage or release is approved. The first demonstration currently starts with a seeded published profile. A supporter can filter the catalogue, choose a heart, sign in with a Mailpit code, see the favourite in another authenticated context and remove it. A different account sees its own records only.

## Resume here

1. **Ticket 3, F4.** Keep the deny-all admin gate in src/hooks.server.ts until both real passkey paths work. Add the next reviewed Drizzle migration for credential IDs, public keys, counters, revocation, short-lived supervised enrolment grants and single-use challenges bound to the OTP session. Implement SimpleWebAuthn verification with user verification, expected origin and RP ID, rotate the session, check current staff access on each operation and test two distinct credentials, replay, loss and revocation. Replace process-local throttles with shared rate controls. No general Better Auth API routes are exposed.
2. **Ticket 4, D2/V4.** Implement manual draft capture and separate staged, original and derivative media permissions. Add immutable revisions, explicit language decisions, rights and alt review, shared profile preview, stale conflict handling, unique publication operation and audit. Test a new profile through D8. Never make an existing seed or admin URL confer privileges.
3. Finish the approved gallery and mobile shell using cleared photos. Add remaining phase 2 routes, installed launch and the rest of the [delivery phases](technical-implementation-plan.md). The pilot and all launch gates remain outstanding.

## Evidence and limits

- Design check unchanged at 219 tokens, 41 contrast pairs, 51 components and 46 screens. Opened the library and review index in Chromium, examined the six core references at both widths and exercised the prototype language review through the publication summary. The current UI has three navigation destinations, placeholder prints, a basic home and profile, and no featured stack. No full visual or WCAG sign-off. The approved logo, font files and licences are copied to static. No archived photographs are published.
- Frozen install, strict check, formatting, lint, web and worker production builds and local Docker image build exercised. CI configured, hosted run pending. Worker handles probes only. No recurring work, lease renewal, operational alerts or production delivery.
- Fresh local PostgreSQL 17 migration, repeat migration and repeat seed passed. Local dump restored to a new disposable database with six matching profile rows. Garage 2.1.0 uses three private buckets with a single local development key. Real put, get and byte range passed. Test separate scoped keys, multipart, proxy and matched object restore before staging. Campaign, payment and entitlement fixtures await their schemas.
- tests/unit covers locale-independent catalogue ordering, configuration, local Instagram input and fixed monthly validation. The handoff supersedes older variable-price proof examples. Both method names accept exactly 1500 rappen and reject 1499 and 1501 in the validator. No checkout or payment adapter is active. Association account owner must verify both recurring methods in authorised sandboxes, eligibility, costs, settlement and cancellation. Meta account approval and real import tests pending. No AI connection.
- tests/integration covers Garage and job races, lease reclaim and retry exhaustion. tests/browser uses adapter-node, Better Auth, PostgreSQL and Mailpit. Login and catalogue checked at 320, 390, 768, 1024 and 1440 CSS pixels with reduced motion, Greek at 320 and focus checks. WebKit focus is set explicitly. Review the other layouts, keyboard flow, screen readers and physical phones separately.
- W5 is an isolated IndexedDB module test injected by Playwright. A second open tab reads an offline checkpoint after the writer closes. WebKit rejected direct Blob persistence in the private context. A bounded fallback copies at most 8 MiB to ArrayBuffers. Larger failures propagate. There is no installed offline shell, upload resume or device evidence yet.

## Screen register

Paths are relative to the locale. Queued rows have no implementation evidence. Their next step is to implement and test the linked screen-map contract in phase order.

| ID | Route | State and evidence | Next action |
|---|---|---|---|
| home | / | Partial · SSR shell | Add mission, approved prints and features |
| stack | /katzen | Partial · D1/D8 browser | Implement deck gestures, feature selection and pagination |
| profile | /katzen/[id] | Partial · D1 browser | Add shared preview and photo rail |
| checkout | /patenschaft/[animalId] | Queued | Implement screen contract |
| about | /verein | Queued | Implement screen contract |
| work | /arbeit | Queued | Implement screen contract |
| crete | /arbeit/chania | Queued | Implement screen contract |
| athens | /arbeit/peristeri | Queued | Implement screen contract |
| help | /helfen | Queued | Implement screen contract |
| news | /aktuelles | Queued | Implement screen contract |
| story | /aktuelles/[slug] | Queued | Implement screen contract |
| memorial | /erinnerung/[slug] | Queued | Implement screen contract |
| contact | /kontakt | Queued | Implement screen contract |
| donate | /spenden | Queued | Implement screen contract |
| campaign | /aktionen/[slug] | Queued | Implement screen contract |
| gift | /schenken | Queued | Implement screen contract |
| login | /anmelden | Partial · F4/D8 browser | Complete passkey gate and recovery |
| claim | /einladung/[token] | Queued | Implement screen contract |
| install | /installieren | Queued | Implement screen contract |
| missing | /[...missing] | Queued | Implement screen contract |
| dashboard | /mein-bereich | Queued | Implement screen contract |
| plans | /mein-bereich/patenschaften | Queued | Implement screen contract |
| timeline | /mein-bereich/katzen/[animalId] | Queued | Implement screen contract |
| video | /mein-bereich/medien/[attachmentId] | Queued | Implement screen contract |
| note | /mein-bereich/nachrichten/[entryId] | Queued | Implement screen contract |
| questions | /mein-bereich/fragen/[animalId] | Queued | Implement screen contract |
| saved | /mein-bereich/favoriten | Partial · D8 browser | Complete card design and back-cache checks |
| impact | /mein-bereich/wirkung | Queued | Implement screen contract |
| gifts | /mein-bereich/geschenke | Queued | Implement screen contract |
| billing | /mein-bereich/zahlungen | Queued | Implement screen contract |
| retry | /mein-bereich/zahlungen/[agreementId] | Queued | Implement screen contract |
| alerts | /mein-bereich/benachrichtigungen | Queued | Implement screen contract |
| settings | /mein-bereich/konto | Queued | Implement screen contract |
| admin | /admin | Blocked · F4 denial tested | Verify passkeys before enabling workspace |
| tasks | /admin/entwuerfe | Queued | Implement screen contract |
| imports | /admin/instagram | Queued | Implement screen contract |
| animals | /admin/katzen | Queued | Implement screen contract |
| edit | /admin/katzen/[animalId] | Queued | Implement screen contract |
| pages | /admin/inhalte/[entryId] | Queued | Implement screen contract |
| inbox | /admin/posteingang/[threadId] | Queued | Implement screen contract |
| funds | /admin/beitraege | Queued | Implement screen contract |
| cases | /admin/beitraege/[caseId] | Queued | Implement screen contract |
| fundraiser | /admin/aktionen/[campaignId] | Queued | Implement screen contract |
| farewell | /admin/gedenken/[animalId] | Queued | Implement screen contract |
| history | /admin/verlauf | Queued | Implement screen contract |
| offline | /admin/offline | Queued | Implement screen contract |

## Backlog register

Queued items have no passing evidence. Use the acceptance example in the backlog as the next test.

| ID | Outcome | State, evidence and next step |
|---|---|---|
| F1 | Association can collect recurring payments | Partial · Fixed price unit test only. Obtain sandbox evidence |
| F2 | Volunteers can supply launch content | Partial · Synthetic profiles only. Clear and enter content |
| F3 | Supporters understand the journey | Partial · Prototype review only. Run user walkthrough |
| F4 | Users have appropriate access | Partial · OTP and denial browser tests. Complete ticket 3 |
| F5 | Team can deploy and recover | Partial · Local build and database restore. Rehearse object restore |
| D1 | Find the right animal | Partial · Filter unit and browser tests. Complete deck and paging |
| D2 | Keep listings current | Partial · Seed visibility and closed state. Implement ticket 4 |
| D3 | Sponsor a cat | Partial · Validator only. Implement server quotes and provider proofs |
| D4 | Manage renewals | Queued |
| D5 | Donate once | Queued |
| D6 | Run a campaign | Queued |
| D7 | Resolve exceptions | Queued |
| D8 | Save favourites to an account | Partial · Browser journey passes. Retest on editor publication and devices |
| G1 | Give a fixed-term sponsorship | Queued |
| G2 | Receive a gift privately | Queued |
| G3 | End a gift predictably | Queued |
| G4 | Handle a death sensitively | Queued |
| S1 | Follow sponsored cats | Queued |
| S2 | Ask privately | Queued |
| S3 | Control email | Queued |
| S4 | Understand impact | Queued |
| S5 | End access consistently | Queued |
| S6 | Recover a failed renewal | Queued |
| V1 | Import Instagram posts | Partial · Local input test only. Verify authorised API |
| V2 | Match posts to animals and locations | Queued |
| V3 | Maintain content through chat | Queued |
| V4 | Retain editorial control | Queued |
| V5 | Serve four locales | Partial · Four UI catalogues. Complete translations and fallback review |
| V6 | Continue work during outages | Queued |
| W1 | Explore the association | Partial · SSR shell only. Add public content and navigation |
| W2 | Install the website | Queued |
| W3 | Publish from a phone | Queued |
| W4 | Protect shared phones | Partial · Sign-out and access denial tested. Test revocation and back navigation |
| W5 | Capture offline and recover | Partial · Storage proof only. Build offline shell and resume |
