# KatzenHerz project guide

[Local setup](../README.md) · [Production readiness](production-readiness.md) · [Product and acceptance criteria](product-plan.md) · [Design library](design/README.md)

## Where to start

| Task | Guide |
| --- | --- |
| Decide whether to launch | [Latest evidence, outstanding approvals and cutover order](production-readiness.md) |
| Review the product with Pascale | [Acceptance scenarios](product-plan.md#acceptance-scenarios) and [weekly pilot handover](pilot-handover.md) |
| Invite existing donors | [Pascale’s German guide](direct-donors.md) |
| Manage content or private updates | [Kai workflows and approval boundaries](assistant-workflows.md) and [search and sharing](search-and-sharing.md) |
| Implement a change | [Architecture and data contracts](data-and-workflows.md), [design handoff](design/developer-handoff.md) and [accessibility checks](design/accessibility.md) |
| Investigate an earlier risk | [Stability audits and remediation history](stability-improvements.md) |

## Find a feature

| Area | Interface and shared logic | Server |
| --- | --- | --- |
| Sign-in and installation | [Account components](../src/lib/components/account/), [navigation](../src/lib/navigation/), [offline storage](../src/lib/offline/) | [Sessions, language, passkeys and login mail](../src/lib/server/auth/) |
| Catalogue and profiles | [Public components](../src/lib/components/public/), [profile model](../src/lib/profile.ts) | [Catalogue queries](../src/lib/server/catalogue.ts), [publication, options and memorials](../src/lib/server/animals/) |
| Member area | [Account logic](../src/lib/account/), [member routes](../src/routes/%5Blocale=lang%5D/mein-bereich/) | [Access, messages and delivery](../src/lib/server/supporters/) |
| Giving | [Checkout and campaign components](../src/lib/components/giving/), [donation and gift logic](../src/lib/donations/) | [Payments, renewals and reconciliation](../src/lib/server/payments/) |
| Kai | [Chat widgets](../src/lib/components/kai/), [task registry and state](../src/lib/kai/), [admin routes](../src/routes/%5Blocale=lang%5D/admin/) | [Assistant, translation and activity](../src/lib/server/kai/) |
| Publishing | [Editor controls](../src/lib/components/editorial/), [editorial models](../src/lib/editorial/) | [Content revisions](../src/lib/server/content/), [imports](../src/lib/server/imports/), [media](../src/lib/server/media/) |

[Shared controls](../src/lib/components/common/) include confirmations, tooltips, navigation and pagination. The [library root](../src/lib/) holds the homepage, shared display components, locale text and common models. Start with [routes](../src/routes/) for page composition and form actions. Keep server dependencies inside [server](../src/lib/server/) and use relative imports in code also bundled by the [worker](../worker/) or command-line tools.

## Verification and operations

| Task | Where to start |
| --- | --- |
| Run checks | [Verification commands](../README.md#verification), [unit tests](../tests/unit/), [integration tests](../tests/integration/), [browser suites](../tests/browser/) and [reusable browser journeys](../tests/browser/journeys/) |
| Prepare local data | [Local setup](../ops/local.sh), [operator tools and configuration](../ops/local/), [fixtures](../ops/fixtures.ts) |
| Prepare assets | [Icon and photo tools](../ops/assets/), [catalogue packer](../ops/pack-catalogue.mjs), [catalogue and visual checks](../ops/checks/) |
| Change the database | [Schema](../src/lib/server/schema.ts), [ordered migrations](../migrations/), [migration runner](../ops/migrate.ts) |
| Verify a release | [Staging runbook](../README.md#private-staging-infrastructure), [archive inputs](../ops/staging-archive.sh), [runtime configuration](../ops/staging-runtime.mjs), [automation](../.github/workflows/) |

Run commands from the repository root. Local secrets belong in the ignored `.env` file. Keep temporary captures and diagnostic output in `.local/`. The build, browser reports and installed dependencies are generated locally.

For earlier interface comparisons, staging walkthroughs and development logs, use the [repository snapshot before consolidation](https://github.com/moon-witch/Katzenherz/tree/96e731f5b473cae3200f82c558529b25758046e0/docs). The [source archive](design/assets/website/README.md) supplies catalogue and backup inputs. Keep its file paths stable.
