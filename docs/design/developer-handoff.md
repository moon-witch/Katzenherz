# Interface handoff

[Design library](README.md) · [Code map](../README.md#find-a-feature) · [Acceptance scenarios](../product-plan.md#acceptance-scenarios)

## Public journeys

- **Home.** Put one cat, a personal story and a clear next action on the front postcard. Keep the deck and animated black cat on the start page. Use natural capitalization, generous spacing and handwritten accents. Keep controls and financial terms easy to read.
- **Discovery.** Open Unsere Katzen directly on the search and filter controls. Append results to the existing list. Preserve the query, position and focus when returning from a profile. Apply the same reading continuity to Aktuelles.
- **Giving.** The main Spenden link goes to `/helfen#hilfe`. Keep sponsorship, one-time donation and gift distinct. A campaign selection shows its summary and checkmark. Choosing Vereinsspende collapses the summary and retains a way back. Offer the guest path below the account option.
- **Sponsorship.** Select the cat, choose a monthly amount, then sign in or pay. Preserve the animal and amount. During the transition the selected print rocks gently for 1.5 seconds while the greeting appears. Let the portrait animation own the page reveal so the destination stays still. Support dismissal and reduced motion.
- **Content.** Use verified photos, names, locations and stories. Identify missing translations and keep navigation in the chosen language. Keep sensitive personal details and private correspondence out of public content.

## Members and editors

A single email form handles registration and sign-in. Present the six digits as separate boxes over one accessible input. Support paste, autofill, backspace, automatic submission and a way to re-enter the address. Distinguish a typo during sign-in from changing a verified address in Account.

The four member tabs cover the overview, sponsorships, messages and account. Keep the latest update and questions attached to the correct animal. The account page contains profile and notification controls, an annual certificate archive, email change and links to billing, gifts and impact.

Editors browse the six administrative views and use the persistent Kai panel for tasks. Verify passkey access, selected record, audience and revision on the server. Review the [approval matrix](../assistant-workflows.md#task-and-action-matrix) before changing any command. Test an interrupted draft by switching between two cats, then confirm the original text, attachments and audience are intact.

## Verification

Use the [responsive matrix](responsive-behaviour.md) and [accessibility criteria](accessibility.md). Check phone, tablet and desktop, including keyboard focus, a returning header, back navigation, slow images, offline recovery and reduced motion. Keep reusable animations in the shared motion directory.

Run the [browser suites](../../tests/browser/) against the production build with isolated fixtures. For workspace captures use `KH_WORKSPACE_CAPTURE=1 pnpm e2e workspace`. For transition recordings use `KH_TAB_CAPTURE=1 pnpm e2e workspace`. Both commands write to `.local/workspace-evidence/`. Never publish captures of real donor or editor records.
