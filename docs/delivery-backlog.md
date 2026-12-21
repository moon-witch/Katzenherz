# Katzenherz delivery backlog

All rows belong to the full release. Each row describes a demonstrable outcome. The examples below are proposed acceptance tests, subject to the business decisions in the [product plan](product-plan.md).

## Discovery and foundations

| ID | Outcome | Acceptance example |
| --- | --- | --- |
| F1 | Association can collect recurring payments | Pass the payment proof in the product plan for each method. Record fees, approval lead time, settlement reports and test evidence. |
| F2 | Volunteers can supply launch content | Manually enter five representative profiles with locations and cleared media. Preview each in all four locales. Start with an empty sponsor database. |
| F3 | Supporters understand the journey | Review the [gallery prototype](design-direction.md) against the customer reference on desktop and test the mobile journey with prospective supporters and volunteers. They can identify the monthly commitment, find the cancellation path and tell which updates are private. |
| F4 | Users have appropriate access | Test one-time email codes, a mandatory passkey after the editor’s code and recovery with a second passkey on another device. Verify anonymous, supporter, gift recipient and editor access, including direct links to private media and other users’ records. |
| F5 | Team can deploy and recover | Deploy staging with test credentials. Restore PostgreSQL data and Garage objects from encrypted backups on a separate server into an isolated environment, roll back an app release and verify that no real mail or payments can escape from tests. |

## Discover and contribute

| ID | Outcome | Acceptance example |
| --- | --- | --- |
| D1 | Find the right animal | Combine name search with sex, age, special needs and location. Sort, clear filters and return from a profile without losing results. Two cats with the same name at different locations remain distinct in search, filters, profile links and staff edits. Show needs, history, personality, location and recent public updates. |
| D2 | Keep listings current | An editor previews, publishes, revises or withdraws a profile. Closing sponsorship prevents new checkout even through an old link. Recheck availability when confirmation arrives and flag conflicts for staff. |
| D3 | Sponsor a cat | Require sign-in before checkout. Reject CHF 14.99 on the server. Two sponsors can each support the same cat at CHF 15. One can add a second cat. Confirmation names the animal, amount, cadence, next payment and management link. |
| D4 | Manage renewals | Show upcoming charges, send advance notices, surface failed collections and let users cancel or revoke authorisation. Confirm the effective end date. Cancelling one agreement leaves the others running. |
| D5 | Donate once | Allow a guest to contribute in CHF through either method to the association or an open campaign. Issue a confirmation after settlement without creating a recurring agreement. Handle abandonment and retry. |
| D6 | Run a campaign | Staff set a purpose, target and end date. Count confirmed contributions once, account for refunds and explain what happens at closure. Closed campaigns reject new checkout. |
| D7 | Resolve exceptions | Staff can trace a provider reference to a contribution and see disputes, refunds, missed events and unmatched records. Reconciliation reports discrepancies without silently editing history. |
| D8 | Save favourites to an account | Tap a heart while signed out, complete sign-in and see the saved cat on a second device. Remove it from the profile and check the account list. A second account cannot see the list. Saving confers no sponsor access. |

## Gifts and memorials

| ID | Outcome | Acceptance example |
| --- | --- | --- |
| G1 | Give a fixed-term sponsorship | Require buyer sign-in. Choose a cat, start date, term (3, 6 or 12 months at CHF 45, 90 or 180 respectively), buyer and recipient names and personal message. Preview a downloadable digital card and total. One confirmed charge issues one gift, even after a retry. Verify a scheduled invitation is sent once on the chosen date and personal sharing sends no invitation. |
| G2 | Receive a gift privately | Verify that early redemption cannot expose private updates before the chosen date and late redemption cannot extend the term. A single-use invitation connects the recipient to the correct cat. A replacement invalidates the old invitation. An existing account can claim it. The recipient never sees billing data. |
| G3 | End a gift predictably | Display the expiry date, stop new private updates at expiry and never charge again. Staff can locate undelivered or unclaimed gifts. |
| G4 | Handle a death sensitively | With two monthly sponsors and one gift, verify both cancellations, a gift review task, no automated death announcement, recorded personal contact and a memorial with no checkout. Simulate one provider outage and verify escalation. |

## Stay connected

| ID | Outcome | Acceptance example |
| --- | --- | --- |
| S1 | Follow sponsored cats | A sponsor sees chronological photos, videos and notes for their animals. Another sponsor of the same cat sees shared updates. An individually addressed note is visible only to its intended recipient and authorised staff. Test direct media links after sign-out. |
| S2 | Ask privately | Ask from an animal page inside the account. The editor can answer and close the thread. Another sponsor of the same animal cannot read it. Email links require sign-in. |
| S3 | Control email | Choose update notifications and language. Receive one relevant message per approved update or answer. Suppress optional email after opt-out. Track failed delivery separately from essential payment notices. |
| S4 | Understand impact | Show a payer’s confirmed CHF contributions less refunds, with period and payment history. Link to staff-written stories and campaign results. Exclude pending charges and never imply exact allocation to a specific expense. |
| S5 | End access consistently | Active users see all shared history. After expiry only posts published in paid periods remain accessible. Test posts before, during and after each term, including overlapping access. Test a user with two animals and an expired gift. Never expose later private posts. |
| S6 | Recover a failed renewal | Notify once on failure. Verify full access just before seven days and paid-period history only at the deadline if unresolved. A repeated failure cannot extend the window. Test successful recovery and exclusion of unpaid grace-period posts after expiry. |

## Volunteer workflows

| ID | Outcome | Acceptance example |
| --- | --- | --- |
| V1 | Import Instagram posts | Connect one Katzenherz account and import new posts and Reels only. Test a photo, a multi-image post, a Reel and an older post that must be skipped. Save source ID and attribution. Repeat sync without duplicates. Show last successful sync, access errors and a manual upload route. |
| V2 | Match posts to animals and locations | Suggest links from names, aliases, tags and location clues. Test a shared name, multiple cats, no match and conflicting locations. Let staff correct or reject every suggestion. Nothing is published or emailed at import. |
| V3 | Maintain content through chat | The editor requests a profile edit through built-in chat. Verify no public MCP endpoint is exposed. The assistant shows the target, sources, audience and changes. Staff can edit, discard or approve. Block stale drafts when the source has changed. |
| V4 | Retain editorial control | Treat imported captions as content. The assistant cannot approve, send mail, change billing or mark a cat deceased. Log the editor, previous version and approval. Revert a published edit and show which notifications already went out. |
| V5 | Serve four locales | Test de-CH, de, en and el across navigation, profiles, forms, errors, checkout handoff, gift cards and email. Remove an approved Greek translation and verify a labelled German original inside the Greek interface. Mark outdated translations after edits. AI translations require staff approval. Verify Greek glyphs and long text. |
| V6 | Continue work during outages | Disable OpenAI and Instagram in staging. Staff can still upload media, write, translate, approve and publish manually. A retry does not duplicate a post. |

## Website and installed experience

| ID | Outcome | Acceptance example |
| --- | --- | --- |
| W1 | Explore the association | Navigate the mobile menu and desktop header in all four languages. Edit Über uns, Unsere Arbeit, Helfen, Aktuelles and Kontakt independently through chat. Preview and approve each edit. Publish a public story. A visitor can read it without signing in and cannot access sponsor updates. |
| W2 | Install the website | On an iPhone and an Android phone, follow installation guidance, launch from the home screen and verify the icon, standalone layout and session handling. Verify a signed-in admin lands in chat and can switch to the website and back. Other users land on the public homepage. Repeat the main journeys in a browser without installation. |
| W3 | Publish from a phone | In the installed app, attach a camera photo and a library video, resolve two similar names, revise text with the keyboard open, preview translations and confirm audience. A repeated tap publishes once. Verify the update on a sponsor account. |
| W4 | Protect shared phones | Sign out, relaunch, navigate back and try a saved admin link as a supporter. No private content or privileged actions should be available. Repeat after withdrawing staff access. |
| W5 | Capture offline and recover | In airplane mode, write a draft and queue a photo and video. Close and reopen offline, reconnect, interrupt an upload and retry. Confirm a single complete server draft and no publication. Test full storage, expired sessions, switching accounts and revoked permissions. |

## Pilot script

Use two cats with similar names at different locations, two monthly sponsors, a gift buyer and a separate recipient. Have a volunteer publish an approved update and answer a private question. Ask a second sponsor to verify that the answer is hidden. Reconcile one renewal, one refund and a cancelled agreement. Rehearse a death with pending jobs. Run these scenarios on staging with synthetic data before the live pilot.
