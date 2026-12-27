# KatzenHerz product and acceptance criteria

This guide describes what supporters and volunteers should be able to do. The [launch checklist](production-readiness.md) tracks what still needs proof or approval. The scenario IDs also appear in the browser tests.

## How support works

The same website serves visitors, members and editors in the browser and as an installed app. A visitor can browse without an account. Saving a favourite, sponsoring a cat, buying a gift or claiming one requires a verified email. A favourite alone grants no private access.

- **Monthly sponsorship.** Choose a cat, then an amount, then sign in or pay. Offer 15, 25, 50 and a custom amount of at least 15 in the selected currency. A donor can change their monthly amount in the member area.
- **Single donation.** Start with the featured open campaign when available. Donors can change the campaign or choose the association. Offer account checkout first and a guest path with an email address. Confirm a settled donation on screen and by email.
- **Gift sponsorship.** A single payment of 45, 90 or 180 covers 3, 6 or 12 months in the selected currency. The buyer designs a card for personal delivery or scheduled email. The recipient can claim the gift and follow the cat during its term. A continuing sponsorship requires a separate decision.
- **Existing transfers.** Follow the [donor migration guide](direct-donors.md). Linking an account never initiates a payment.

## Currency and reporting

Use CHF for Switzerland and EUR elsewhere, including an unknown location. Respect the visitor’s manual choice. Fixed offers show only the selected currency. For converted campaign estimates, show the original CHF amount in parentheses only when the rounded EUR figure includes nonzero cents. Keep the original currency on existing agreements and transactions. PayPal supports both checkout currencies in the simulation. Offer TWINT for CHF only. Verify each live route before opening it.

Report net amounts in CHF using the [settlement rate policy](../ops/checkout.md#currency-and-reporting). Annual certificates are separate from receipts. Include eligible donations, buyer-paid gifts, sponsorship payments and documented transfers, net of refunds, by Zurich payment year. Flag cross-year refunds for review. Pascale approves closed-year certificates before delivery. Members can download issued PDFs from their account. Verify ownership before associating guest records.

## Shared support and recognition

Multiple people may independently sponsor the same cat. A supporter can have several cats, with separate amounts and cancellations. Show that sponsorship is shared before checkout. Keep sponsor identities private by default. From CHF 50 or EUR 50 per month, a donor may explicitly choose a public first name or nickname after confirmed payment or a verified direct sponsorship. The exact amount stays private, though the threshold may be inferred. The acknowledgement remains after reduction, cancellation or a refund unless withdrawn. A donor can change or remove their name at any time. Never republish withdrawn consent on a retry.

### Timeline access and renewals

Active sponsors and gift recipients can read the entire shared timeline for their animal. Private notes and questions remain restricted to their intended participants. Cancellation preserves access through the paid term. At expiry, retain shared posts published during any paid period for that user and animal. Use the gift term for recipients. A separate active entitlement still gives full shared history.

Email the sponsor once when a monthly renewal becomes overdue. If it is still unpaid 14 days after confirmed mail handoff, automatically request cancellation. An unresolved refund pauses further collection and requires staff review. Preserve existing recognition and paid history. A new sponsorship for the same cat must wait until the paid term ends. Review any payment arriving at least one full period late before booking it. Keep active access for seven days from the first failure for that billing period. Duplicate events and retries do not restart the clock. If unresolved, apply the expired access rule. Posts from an unpaid grace period are not retained unless payment later covers that period. Recheck access after confirmed recovery.

## Memorials

When a cat dies, staff first record the death privately. Immediately close checkout, stop future collection attempts, request cancellation of all relevant recurring agreements and suppress routine updates. Track cancellation confirmations and alert staff to unresolved or in-flight payments. Create a personal outreach list including gift contacts. A volunteer contacts sponsors individually before releasing the memorial. Keep existing stories accessible to their original audience. Offer another animal only by explicit choice. Flag unused prepaid time for individual resolution without silently transferring funds.

## Editorial policy and impact

Profiles are public. The timeline is restricted to sponsors of that animal, including entitled gift recipients. Questions are private between the asker and authorised staff. Keep public profile news separate from the timeline. A public Instagram source remains public on Instagram.

The assistant suggests animal and location matches, prepares edits and drafts translations. A staff member checks the source, media rights, animal, location, audience and wording before publishing. No automated publication. Staff write impact stories alongside personal contribution totals. Avoid claims that a particular payment purchased a specific item unless independently documented.

## Languages and identity

Standard German (de) is the source. Provide complete interfaces in German, Swiss Standard German (de-CH), English (en) and Greek (el). When an approved translation is missing, display the German original with a visible notice in the selected language. Keep navigation in the chosen language. Queue changed source text for renewed review.

Use one email form for registration and returning sign-in. Keep the public response neutral and personalize the private email. Verify both inboxes for a change of address. Editor access also requires a verified passkey session. Rehearse recovery with the [editor handover](../ops/editor-handover.md).

## Acceptance scenarios

### Discovery and foundations

| ID | Outcome | Acceptance example |
| --- | --- | --- |
| F1 | Association can collect recurring payments | Pass the [provider checks](production-readiness.md#work-that-needs-the-inputs-above) for each method. Record fees, approval lead time, settlement reports and test evidence. |
| F2 | Volunteers can supply launch content | Manually enter five representative profiles with locations and cleared media. Preview each in all four locales. Start with an empty sponsor database. |
| F3 | Supporters understand the journey | Review the [design guide](design/README.md) against the customer reference on desktop and test the mobile journey with prospective supporters and volunteers. They can identify the monthly commitment, find the cancellation path and tell which updates are private. |
| F4 | Users have appropriate access | Test one-time email codes, a mandatory passkey after the editor’s code and recovery with a second passkey on another device. Verify anonymous, supporter, gift recipient and editor access, including direct links to private media and other users’ records. |
| F5 | Team can deploy and recover | Deploy staging with test credentials. Restore PostgreSQL data and Garage objects from encrypted backups on a separate server into an isolated environment, roll back an app release and verify that no real mail or payments can escape from tests. |

### Discover and contribute

| ID | Outcome | Acceptance example |
| --- | --- | --- |
| D1 | Find the right animal | Combine name search with sex, age, special needs and location. Sort, clear filters and return from a profile without losing results. Two cats with the same name at different locations remain distinct in search, filters, profile links and staff edits. Show needs, history, personality, location and recent public updates. |
| D2 | Keep listings current | An editor previews, publishes, revises or withdraws a profile. Closing sponsorship prevents new checkout even through an old link. Recheck availability when confirmation arrives and flag conflicts for staff. |
| D3 | Sponsor a cat | Require sign-in before checkout. Reject CHF 14.99 on the server. Two sponsors can each support the same cat at CHF 15. One can add a second cat. Confirmation names the animal, amount, cadence, next payment and management link. |
| D4 | Manage renewals | Show upcoming charges, send advance notices, surface failed collections and let users cancel or revoke authorisation. Confirm the effective end date. Cancelling one agreement leaves the others running. |
| D5 | Donate once | Allow a guest to contribute in CHF through either method and in EUR through PayPal to the association or an open campaign. Issue a confirmation after settlement without creating a recurring agreement. Handle abandonment and retry. |
| D6 | Run a campaign | Staff set a purpose, target and end date. Count confirmed contributions once, account for refunds and explain what happens at closure. Closed campaigns reject new checkout. |
| D7 | Resolve exceptions | Staff can trace a provider reference to a contribution and see disputes, refunds, missed events and unmatched records. Reconciliation reports discrepancies without silently editing history. |
| D8 | Save favourites to an account | Tap a heart while signed out, complete sign-in and see the saved cat on a second device. Remove it from the profile and check the account list. A second account cannot see the list. Saving confers no sponsor access. |

### Gifts and memorials

| ID | Outcome | Acceptance example |
| --- | --- | --- |
| G1 | Give a fixed-term sponsorship | Require buyer sign-in. Choose a cat, start date, term (3, 6 or 12 months at 45, 90 or 180 in the selected currency), buyer and recipient names and personal message. Preview a downloadable digital card and total. One confirmed charge issues one gift, even after a retry. Verify a scheduled invitation is sent once on the chosen date and personal sharing sends no invitation. |
| G2 | Receive a gift privately | Verify that early redemption cannot expose private updates before the chosen date and late redemption cannot extend the term. A single-use invitation connects the recipient to the correct cat. A replacement invalidates the old invitation. An existing account can claim it. The recipient never sees billing data. |
| G3 | End a gift predictably | Display the expiry date, stop new private updates at expiry and never charge again. Staff can locate undelivered or unclaimed gifts. |
| G4 | Handle a death sensitively | With two monthly sponsors and one gift, verify both cancellations, a gift review task, no automated death announcement, recorded personal contact and a memorial with no checkout. Simulate one provider outage and verify escalation. |

### Stay connected

| ID | Outcome | Acceptance example |
| --- | --- | --- |
| S1 | Follow sponsored cats | A sponsor sees chronological photos, videos and notes for their animals. Another sponsor of the same cat sees shared updates. An individually addressed note is visible only to its intended recipient and authorised staff. Test direct media links after sign-out. |
| S2 | Ask privately | Ask from an animal page inside the account. The editor can answer and close the thread. Another sponsor of the same animal cannot read it. Email links require sign-in. |
| S3 | Control email | Choose update notifications and language. Receive one relevant message per approved update or answer. Suppress optional email after opt-out. Track failed delivery separately from essential payment notices. |
| S4 | Understand impact | Show a payer’s confirmed CHF contributions less refunds, with period and payment history. Link to staff-written stories and campaign results. Exclude pending charges and never imply exact allocation to a specific expense. |
| S5 | End access consistently | Active users see all shared history. After expiry only posts published in paid periods remain accessible. Test posts before, during and after each term, including overlapping access. Test a user with two animals and an expired gift. Never expose later private posts. |
| S6 | Recover a failed renewal | Notify once on failure. Verify full access just before seven days and paid-period history only at the deadline if unresolved. A repeated failure cannot extend the window. Test successful recovery and exclusion of unpaid grace-period posts after expiry. |

### Volunteer workflows

| ID | Outcome | Acceptance example |
| --- | --- | --- |
| V1 | Import Instagram posts | Connect one Katzenherz account and import new posts and Reels only. Test a photo, a multi-image post, a Reel and an older post that must be skipped. Save source ID and attribution. Repeat sync without duplicates. Show last successful sync, access errors and a manual upload route. |
| V2 | Match posts to animals and locations | Suggest links from names, aliases, tags and location clues. Test a shared name, multiple cats, no match and conflicting locations. Let staff correct or reject every suggestion. Nothing is published or emailed at import. |
| V3 | Maintain content through chat | The editor requests a profile edit through built-in chat. Verify no public MCP endpoint is exposed. The assistant shows the target, sources, audience and changes. Staff can edit, discard or approve. Block stale drafts when the source has changed. |
| V4 | Retain editorial control | Treat imported captions as content. Require explicit human approval for publication and sending. Keep financial and memorial decisions with the editor. Log the editor, previous version and approval. Revert a published edit and show which notifications already went out. |
| V5 | Serve four locales | Test de-CH, de, en and el across navigation, profiles, forms, errors, checkout handoff, gift cards and email. Remove an approved Greek translation and verify a labelled German original inside the Greek interface. Mark outdated translations after edits. AI translations require staff approval. Verify Greek glyphs and long text. |
| V6 | Continue work during outages | Disable OpenAI and Instagram in staging. Staff can still upload media, write, translate, approve and publish manually. A retry does not duplicate a post. |

### Website and installed experience

| ID | Outcome | Acceptance example |
| --- | --- | --- |
| W1 | Explore the association | Navigate the mobile menu and desktop header in all four languages. Edit Über uns, Unsere Arbeit, Helfen, Aktuelles and Kontakt independently through chat. Preview and approve each edit. Publish a public story. A visitor can read it without signing in and cannot access sponsor updates. |
| W2 | Install the website | On an iPhone and an Android phone, follow installation guidance, launch from the home screen and verify the icon, standalone layout and session handling. Verify a signed-in admin lands in chat and can switch to the website and back. Other users land on the public homepage. Repeat the main journeys in a browser without installation. |
| W3 | Publish from a phone | In the installed app, attach a camera photo and a library video, resolve two similar names, revise text with the keyboard open, preview translations and confirm audience. A repeated tap publishes once. Verify the update on a sponsor account. |
| W4 | Protect shared phones | Sign out, relaunch, navigate back and try a saved admin link as a supporter. No private content or privileged actions should be available. Repeat after withdrawing staff access. |
| W5 | Capture offline and recover | In airplane mode, write a draft and queue a photo and video. Close and reopen offline, reconnect, interrupt an upload and retry. Confirm a single complete server draft and no publication. Test full storage, expired sessions, switching accounts and revoked permissions. |

## Pilot script

Use two cats with similar names at different locations, two monthly sponsors, a gift buyer and a separate recipient. Have a volunteer publish an approved update and answer a private question. Ask a second sponsor to verify that the answer is hidden. Reconcile one renewal, one refund and a cancelled agreement. Rehearse a death with pending jobs. Run these scenarios on staging with synthetic data before the live pilot.
