# Katzenherz product plan

Working draft for the association and delivery team · 20 December 2026

See the [technical implementation plan](technical-implementation-plan.md) for the agreed stack, delivery sequence and validation steps.

## Product outcome

Katzenherz is one mobile-first website with a public site, supporter accounts and a protected admin area. The website is installable as a progressive web app (PWA). All three areas remain usable in a browser without installation.

A visitor can meet a cat, understand what support means, contribute in CHF and come back to see what changed. A volunteer can tell that story once and share it with the right people without maintaining separate lists.

The first proof of value is a complete journey. A supporter chooses a cat on a phone, pays, finds the right animal in their account and later receives a relevant update published by a volunteer. The team can trace the contribution and resolve a missed payment or a misdirected update.

## Release contract

The full offer stays in scope. Internal increments and a closed pilot allow early feedback. Public launch requires all committed features, including **automatic monthly CHF payments through both PayPal and TWINT**. The original €1,500 and two to three months are reference points for re-estimation. No feature is silently deferred to meet them.

Each sponsorship supports one animal at CHF 15 or more per month. Multiple people may independently sponsor the same cat. A supporter can have several cats, with separate amounts and cancellations. Show that sponsorship is shared before checkout. Keep sponsor identities private by default. From CHF 50 per month, a donor may explicitly choose a public first name or nickname after confirmed payment or a verified direct sponsorship. The exact amount stays private, though the threshold may be inferred. The acknowledgement remains after reduction, cancellation or a refund unless withdrawn. A donor can change or remove their name at any time. Never republish withdrawn consent on a retry.

### Timeline access and renewals

Active sponsors and gift recipients can read the entire shared timeline for their animal. Private notes and questions remain restricted to their intended participants. Cancellation preserves access through the paid term. At expiry, retain shared posts published during any paid period for that user and animal. Use the gift term for recipients. A separate active entitlement still gives full shared history.

Email the sponsor once when a monthly renewal becomes overdue. If it is still unpaid 14 days after confirmed mail handoff, automatically request cancellation. An unresolved refund pauses further collection and requires staff review. Preserve existing recognition and paid history. A new sponsorship for the same cat must wait until the paid term ends. Review any payment arriving at least one full period late before booking it. Keep active access for seven days from the first failure for that billing period. Duplicate events and retries do not restart the clock. If unresolved, apply the expired access rule. Posts from an unpaid grace period are not retained unless payment later covers that period. Recheck access after confirmed recovery.

### Payment provider validation

[PayPal Subscriptions](https://developer.paypal.com/subscriptions/about) documents recurring billing. [TWINT automated payments](https://www.twint.ch/en/business-customers/products/twint-for-online-shops/automated-payments/) describes an initial payment with authorisation for future collections. TWINT lists merchant checks, advance renewal information and removal of the payment method. Confirm the association’s eligibility for this use case and account configuration with each provider.

Katzenherz already has PayPal and TWINT accounts. Start by inspecting enabled products and the current acquiring partner with the account owner. Consider new providers only if the existing setup cannot meet the requirements.

1. Obtain written confirmation for charitable sponsorships, CHF settlement, fees, cancellation and refund handling. Compare Payrexx and Wallee for TWINT’s initial payment with authorisation. Assess PayPal directly or through a partner if it supports the same lifecycle.
2. Prove a CHF 15 signup and a higher amount, a subsequent automatic collection, a failed renewal, external revocation and cancellation on each route in a test environment. Record who schedules each charge. Never let the app and provider both schedule it.
3. Reconcile provider transactions against the app. Demonstrate that replayed or late events cannot double-credit, reactivate a cancelled agreement or send duplicate mail. A browser redirect alone never activates a sponsorship.
4. Before release, verify production configuration with association-approved controlled transactions. If either method is blocked, escalate the provider decision and revise the date. Manual reminders do not meet the launch requirement.

### Gifts and end of life

Gift sponsorships start on the buyer’s chosen date, independent of redemption. At CHF 15 per month, the prepaid options are **3 months for CHF 45, 6 months for CHF 90 or 12 months for CHF 180**. The buyer receives the payment confirmation and a personalised digital card. The buyer can schedule delivery to the recipient on the gift start date or share the card and claim link personally. Personal delivery suppresses automatic recipient invitations. The recipient can follow the cat and receive updates. No recurring authorisation is taken. Show the start and end dates before purchase and invite the recipient to start a separate sponsorship at the end.

When a cat dies, staff first record the death privately. Immediately close checkout, stop future collection attempts, request cancellation of all relevant recurring agreements and suppress routine updates. Track cancellation confirmations and alert staff to unresolved or in-flight payments. Create a personal outreach list including gift contacts. A volunteer contacts sponsors individually before releasing the memorial. Keep existing stories accessible to their original audience. Offer another animal only by explicit choice. Flag unused prepaid time for individual resolution without silently transferring funds.

## Editorial policy and impact

Profiles are public. The timeline is restricted to sponsors of that animal, including entitled gift recipients. Questions are private between the asker and authorised staff. Keep public profile news separate from the timeline. A public Instagram source remains public on Instagram.

The assistant suggests animal and location matches, prepares edits and drafts translations. A staff member checks the source, media rights, animal, location, audience and wording before publishing. No automated publication. Staff write impact stories alongside personal contribution totals. Avoid claims that a particular payment purchased a specific item unless independently documented.

## Content and languages

Volunteers enter the launch catalogue manually. Pascale can [invite existing donors](direct-donors.md) and bring over their contact details, sponsorships and donation history. Each donor verifies their email and accepts the connection. Switching to online billing requires separate consent and a confirmed first payment. Prepare a profile template with name, location, story, personality, special needs, availability, photo rights and image descriptions. Time the first five entries to forecast the remaining volunteer effort.

Standard German (de) is the source. Provide complete interfaces in German, Swiss Standard German (de-CH), English (en) and Greek (el). When an approved translation is missing, display the German original with a visible notice in the selected language. Keep navigation in the chosen language. Queue changed source text for renewed review.

## Accounts and administration

Use one-time email codes for sign-in. Require a passkey after the email code, with a second passkey registered on another device, for the sole editor, who administers all locations, content, questions and payment exceptions. No staff assignment or location permission system is needed at launch. Plan a recovery path for loss of the editor’s device and test it before release. Operational responsibilities in the launch checklist can belong to the same person.

Require sign-in before monthly sponsorship or gift checkout. Recipients sign in to claim gifts. One-time donations, including campaign donations, allow guest checkout. Collect an email for guests and use the verified account address for members. Show confirmation after settlement and send one payment confirmation per accepted entry. Annual certificates remain separate. Keep guest contributions separate from account history unless ownership is verified.

## People and navigation

| Person | Main task | Entry points |
| --- | --- | --- |
| Visitor | Find a cat and decide how to help | Gallery, animal profile, campaigns, donate |
| Registered visitor | Save cats across devices | Gallery hearts, profiles, Mein Bereich → Favoriten |
| Sponsor | Follow each animal and manage support | My sponsorships, timeline, questions, payment status, preferences |
| Gift buyer and recipient | Give support and follow the animal without sharing billing access | Gift checkout, card, invitation |
| Editor (sole administrator) | Manage content, answer questions and resolve payments across all locations | Mobile admin chat, drafts, inbox, contributions, exceptions and activity history |

The homepage links to Unsere Katzen and five distinct public pages. **Über uns** introduces the association, **Unsere Arbeit** explains projects and care, **Helfen** presents ways to contribute, **Aktuelles** lists public stories and **Kontakt** provides contact details. Staff can edit every page through admin chat, preview changes and approve translations.

Mobile navigation places “Unsere Katzen”, “Spenden” and “Mein Bereich” within easy reach on phones. A shared profile link opens the cat directly. Returning from a profile restores gallery filters and position. Staff tools have a separate entry point.

## Installed admin workflow

On a normal home-screen launch, open chat directly for a signed-in admin and the public homepage for everyone else. Provide a visible switch between chat and the public site. Preserve deliberate deep links and check permissions before showing restricted content.

An admin can write a draft and queue photos and videos without connectivity. Show which items are saved only on this phone, uploading, awaiting review or blocked. On reconnect or reopening, verify the same staff account still has access, resume interrupted transfers and create a server draft once. AI assistance and publication require connectivity. Upload completion never publishes content.

Keep pending drafts and media in a separate account-scoped device store. Warn before sign-out if unsynced work would be discarded. Offer to cancel sign-out or explicitly discard local work. Warn about limited device space before accepting media and remove local copies after confirmed sync. The estimate assumes transfers can resume with the app open and does not promise uploads while closed.

## Experience direction

Use cream and beige surfaces, muted rose accents, rounded cards, subtle shadows and generous space. Let authentic photography carry the story. Reserve handwriting for short display headings. Use a readable modern face for stories, prices, controls and Greek text. Test the reference against real photos and long translated names. The [customer’s generated gallery concept](references/gallery.png) guides the desktop composition. See the [design direction](design-direction.md) for responsive behaviour, asset guidance and prototype checks.

Prototype the supporter journey and the mobile editorial workflow in the first increment.

1. **Gallery** — photo, name, age, location, a short personality detail and a visible special-needs indicator. Search by name, filter by sex, age, special needs and location, sort results and save favourites to the user account. Show how to clear filters when there are no matches.
2. **Profile** — lead with a portrait and the cat’s story. Show personality, needs, latest public news and a clear sponsorship action alongside the option to donate. Explain amount, duration and what the supporter receives before payment.
3. **My sponsorships** — show each cat, current support status and newest update. An empty timeline explains when to expect news and gives the sponsor a way to ask a question.
4. **Admin chat** — attach a photo or video, identify the animal and location, draft an update, review the audience and translations, then approve publication from the phone. Give editors the same workflow for public pages, news, campaigns and animal profiles.

Review at narrow phone and desktop widths with keyboard navigation, visible focus, sufficient contrast, useful photo descriptions, video captions and reduced motion. Never rely on colour alone for payment or animal status.

## How to measure value

| Signal | Definition | Decision it informs |
| --- | --- | --- |
| Sponsors receiving news | Share of first-time sponsors with a new update for their cat within 30 days of confirmation, using only cohorts old enough to qualify | Whether volunteers can sustain the promise |
| Profile to checkout | Sessions starting sponsorship divided by sessions viewing an eligible profile | Whether profiles explain the offer |
| Checkout completion | Distinct confirmed checkouts divided by distinct started checkouts, split by method and type | Where payment friction occurs |
| Coverage | Active sponsored animals without an update in the past 30 days | Which stories to prioritise next |
| Staff effort | Median time from receiving a photo and notes to publishing an approved update | Whether automation saves work |

Use internal records for payment and publication counts. Keep analytics free of names, email addresses, questions and payment details. Review weekly during the pilot. Establish a baseline before setting conversion targets. The 30-day window is a proposed measurement interval, not a public promise.

## Delivery forecast

Initial planning ranges assume one experienced full-stack developer working five days a week, an available association lead, timely access to provider accounts and a launch catalogue entered by volunteers. These are judgement estimates in developer days, including design and testing. They exclude provider waiting periods, data migration and volunteer translation or content work.

| Increment | Days | Demonstration before moving on |
| --- | ---: | --- |
| 1. Discovery and prototype | 6–9 | Test both recurring payment routes, inspect Instagram access, review the design reference and test both mobile journeys including offline video storage and recovery. Record external blockers. |
| 2. Website and accounts | 13–21 | Deploy staging, verify access controls and locale routing, install the PWA, publish association pages, filter the gallery, sync favourites and edit a profile with media. |
| 3. Contributions | 12–20 | Complete signup, renewal, cancellation, reconciliation, one-time donation and campaign flows for both payment methods. |
| 4. Sponsor experience | 10–16 | Follow two cats, receive media updates, ask a question, see impact, give and redeem a gift, and rehearse a memorial transition. |
| 5. Mobile admin and automation | 15–27 | Sync offline drafts and queued media, import Instagram media, match animals and locations, prepare multilingual content through chat on a phone and recover from failed imports. |
| 6. Pilot and release | 9–17 | Test interrupted sync, installation, mobile uploads and all locales, complete a closed pilot, verify payments, restore a backup and hand over operations. |
| **Total** | **65–110** | **13–22 full-time development weeks before external delays** |

The earlier 50–85 day estimate increases by 15–25 days for the public website pages, account favourites, expanded filtering, PWA installation, mobile editorial workflow, offline media queue and device testing.

Begin provider approvals, media collection and translation planning on day one. Build language support into each increment. Use simulated payment events to continue independent development while waiting for provider access. Keep the release blocked until both real integrations pass.

Re-estimate after increment 1 using the approved prototype, supported payment routes, sample Instagram sync and content workload. Quote development as agreed day rate × revised days plus any separately agreed services. At the current range €1,500 would cover €14–23 per developer day. Record any donated time or discount explicitly.

Budget the proposed €5/month server and €10/month AI allowance as unverified targets. Measure media storage and delivery, backups, transactional email, monitoring, payment fees and model usage separately. Track CHF collections separately from EUR operating costs. Review actual costs after the pilot and first live month.

## Technical delivery boundaries

| Area | Planned responsibility |
| --- | --- |
| Coolify | Self-host separate staging and production services. Keep credentials, databases, media and outbound messages isolated. |
| SvelteKit | Render public and signed-in pages, handle accounts and server actions, receive provider events and expose staff-only MCP tools. Reuse the same permission checks in forms and tools. |
| Installable PWA | Serve a web app manifest, branded icons and a standalone launch route over HTTPS. Provide installation guidance. Limit service worker caching to public static assets and a content-free offline editor shell. Keep private pages, media, chat and payment responses out of the cache. |
| PostgreSQL | Store accounts, roles, favourites, site pages, editorial drafts, animals, locations, translations, updates, questions, sponsorships, gifts, campaigns, payments, consent, audit history and queued work. Keep payment records separate from access rights. |
| Background work | Run a worker from the same codebase for email, provider reconciliation, scheduled work, media processing and imports. Retry safely and expose persistent failures to staff. |
| Media and email | Self-host Garage S3-compatible object storage on Coolify. Back up PostgreSQL and media with encryption to a separate user-managed server. Separate public and private assets, check access before serving private files and test independent backup restoration. Size storage using sample uploads. Use Nodemailer with configurable SMTP for codes, invitations and notifications. |
| Instagram | Import only new posts and Reels from one Katzenherz account from activation onward. Record the sync position and source IDs for recovery. No historical import. |
| OpenAI and MCP | Use OpenAI in the website’s built-in editor chat. Keep MCP tools internal to the backend with no external client access at launch. Offer narrowly scoped tools for content lookup, drafting and edits. Keep donor data, payment actions and private correspondence outside model context. |

A provider event is recorded once before processing. An approved update and its notification jobs are saved together. Before sending, check current access, language, preferences and memorial status again. Keep separate records for the person paying and the person entitled to updates.

## Launch and ownership

Use the [delivery backlog and pilot script](delivery-backlog.md) for acceptance. Record a named owner and evidence for each gate before release.

| Owner | Evidence for release |
| --- | --- |
| Association lead | Approves prototype, launch catalogue, gift and cancellation terms, refund handling, privacy notices, consent, media permissions and retention practices. Assigns cover for questions and personal memorial outreach. |
| Editorial lead | Reviews all four locales, real photos and a sample video. Demonstrates the weekly queue for unanswered questions, missing updates, translations and import exceptions. |
| Finance lead | Reconciles both payment methods, checks advance notices, proves cancellation and reviews returned funds and open exceptions. |
| Developer | Verifies access boundaries, mobile usability, backup restoration, monitoring, failed-job alerts and rollback. Hands over deployment, restore and incident instructions. |
| Product owner | Observes pilot tasks, records defects and verifies fixes. Holds release for incorrect billing, private data exposure, unapproved publishing or a broken core journey. |

In the first live week, check collections, notification errors and unanswered questions daily. If a payment route misbehaves, disable affected new checkouts, preserve cancellation access and reconcile in-flight payments before reopening. If a private update is exposed, restrict access immediately, pause related mail and escalate to the association lead. At day 30 review sponsor coverage, staff workload, actual spend and unresolved issues.
