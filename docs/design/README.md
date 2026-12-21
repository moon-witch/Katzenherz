# Katzenherz design

## Implementation handoff · 1.0

[Start a new development session](development-session-prompt.md) with the full implementation prompt.

Start with the [developer handoff](developer-handoff.md) and [interactive library](library.html). All 46 responsive designs are approved as the visual baseline. Use the [screen map](screen-map.md) to trace a reference to its route, permissions, components and acceptance criteria.

- [Visual system](design-system.md) · [Token source](design-tokens.json) · [Generated CSS](design-tokens.css)
- [Component library](components.md) · [Responsive rules](responsive-behaviour.md) · [Accessibility acceptance](accessibility.md)
- [Visual review](screens/review.html) · [Prototype walkthroughs](screens/README.md)

Run `node docs/design/build-design.mjs --check` from the repository root to verify the handoff. The local browser studies use sample state. Follow the workflow contracts for implementation.

## Design decisions

**Approved visual direction · 21 December 2026.** The [stacked gallery](screens/stack.html) anchors the design. [Compare all 46 screens](screens/review.html) or open the [prototype walkthrough and handoff notes](screens/README.md). The studies cover the public site, supporter accounts and administration on phones and desktops. Earlier alternatives below document exploration.

**Confirmed pricing · 21 December 2026.** Each sponsorship costs exactly CHF 15 per cat per month. This supersedes variable-price wording in the earlier product, design, workflow, backlog and technical plans. Use “CHF 15 pro Monat” across gallery, profile, checkout, confirmation and account management. Show a read-only summary. No amount selector or price changes.

For implementation, derive the charge on the server and require exactly 1,500 rappen per monthly agreement for both PayPal and TWINT. Reject CHF 14.99 and CHF 15.01, and flag mismatched provider settlements for review. Gifts remain prepaid at CHF 45, 90 or 180 for 3, 6 or 12 months. One-time donations keep a separate amount entry.


The following discovery notes record the earlier review process. The [product plan](../product-plan.md) and [workflow contracts](../data-and-workflows.md) govern the new product. The [gallery reference](../references/gallery.png) guides presentation.

1. [Browse the local archive](assets/website/index.html) or read its [inventory and boundaries](assets/website/README.md).
2. Review [current website findings](website-audit.md), [UX strategy](ux-strategy.md), [information architecture](information-architecture.md) and [journeys](user-flows.md).
3. Review the [additional journeys](screens/README.md) with the association before implementation.

## Confirmed decisions · batch 1

1. **A · Existing logo.** Preserve the [complete KatzenHerz logo](assets/website/branding/logo.png), including the lettering, colours and proportions. Use the gallery reference for the surrounding design.
2. **B · Mitfutter-Katzen.** Include unnamed colony cats in Unsere Katzen as a distinct, filterable category with a visible label and explanation. Keep each cat individually identifiable.
3. **A · PayPal and TWINT only.** Offer these two providers for one-time donations, campaigns, monthly sponsorships and gifts. Exclude bank transfers, Teaming and flea market fundraising from the new public experience. Retain the historical evidence internally.

## Confirmed decisions · batch 2

4. **C · Creative reinterpretation.** Use the reference for warmth, photography, cream surfaces, rose accents and selective handwriting. Explore original compositions around the unchanged logo.
5. **C · Combined homepage narrative.** Open with cat photography, introduce the mission, showcase individual cats, then introduce the people behind the work.
6. **C · Editorial selection.** The administrator chooses which cats to feature before the regular gallery. The default order within the remaining catalogue is open.

## Confirmed decisions · batch 3

7. **A · Gentle and sentimental.** Use soft colours, handwritten notes, delicate illustrations and affectionate language.
8. **C · Volunteer storytelling.** Tell each cat’s story through the experiences of the people who care for them.
9. **C · Personal supporter homepage.** Combine a welcome, individual animal cards, recent updates, personal impact and account shortcuts.

## Confirmed decisions · batch 4

10. **B · Personal briefing.** Open the verified editor’s chat with a summary of outstanding work.
11. **B · Professional assistant.** Keep responses concise, factual and focused on the next action.
12. **C · Task-based conversations.** Keep each task in a separate resumable conversation linked to its relevant animals and drafts.

## Confirmed decisions · batch 5

13. **C · Proactive preparation.** Prepare suggested updates, translations and content improvements for human review.
14. **B · Instagram review inbox.** Show media, source, proposed animal and location matches, and suggested destination in review cards.
15. **C · Two-stage approval for every publication.** Structured review leads to a preview of the resulting page and a summary of changes, audience and notifications. Only the final explicit action publishes.

## Confirmed decisions · batch 6

16. **A · Text and media.** The editor types instructions and attaches photos or videos. No dedicated voice input or spoken replies.
17. **B · Combined translation review.** Generate translations from German, allow individual edits and approve the reviewed versions together.
18. **A · Task-based attachments.** Keep media with the conversation, draft and resulting content. No standalone admin media library.

Keep archive material out of public deployments. No production code or account migration is part of discovery.

## Confirmed decisions · batch 7

19. **B · Balanced handwriting.** Use handwritten page titles, animal names and occasional accents. Keep section headings and controls in a readable sans serif.
20. **C · Mixed mobile gallery.** Large editorial features precede a two-column catalogue. Use one column below 370 px in this study.
21. **C · Compare two directions.** Review [Sonnenlicht](screens/index.html) and [Fotoalbum](screens/b.html) before extending the visual system. See [review notes](screens/README.md).

## Additional gallery studies · archive

Compare [C · An deiner Seite](screens/c.html) and [D · Herzenskatzen](screens/d.html) with the original directions in the [visual review](screens/README.md). C emphasises a single relationship and D explores personality-led discovery with alternate navigation. Neither changes the agreed scope.

## Confirmed decisions · batch 8

22. **C · An deiner Seite.** Use an individual cat’s story and named sponsorship action as the foundation. Explore the postcard theme in [E](screens/e.html) and [F](screens/f.html).
23. **C · Navigation.** Simplified desktop header and persistent mobile bottom navigation. Keep the existing logo.
24. **C · Original gallery filters.** Search by name, filter by sex, age, special needs (including Mitfutter-Katzen as a separate option) and location. Sort by name or age in either direction. D’s temperament filters remain in the historical study only.

## Refining the preferred direction E

[Ein Brief aus Athen](screens/e.html) is the preferred starting point. [G · Doras Katzenbuch](screens/g.html) and [H · Herzpost](screens/h.html) explore new treatments of the same story. Navigation and filters remain as agreed. See the [review gallery](screens/README.md) for responsive previews.

## Interactive postcard stack

[Try the latest gallery prototype](screens/stack.html) or compare the [desktop](screens/stack-1440.png) and [phone](screens/stack-390.png) views. The [interaction notes](screens/README.md) describe gestures, controls and motion.

## Heading and hero rules

Use normal language-specific capitalisation for all headings and section labels, including gallery labels. Never set headlines in all capitals. Preserve proper names and standard abbreviations such as CHF. Keep the original logo.

In the [current gallery study](screens/stack.html), each desktop postcard carries the complete hero. Keep the active story level and readable, with its own photo, sponsorship action, price and impact copy. On phones the photos move above stationary text controls that update for the selected cat.
