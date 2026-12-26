# KatzenHerz project guide

Start with [local setup](../README.md), the [implementation record](implementation-status.md) and the [delivery backlog](delivery-backlog.md). The implementation record tracks shipped work and remaining verification. The plans describe intended behaviour.

See the [production readiness roadmap](production-readiness.md) for launch gates and owners, the [stability record](stablity-improvements.md) for local evidence and [Kai operations](assistant-workflows.md#internal-mcp-operations) for the editor workflow.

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

## Product and design

- [Product plan](product-plan.md) · [Data and workflows](data-and-workflows.md) · [Technical plan](technical-implementation-plan.md)
- [Kai workflow inventory](assistant-workflows.md) · [Search and sharing](search-and-sharing.md)
- [Design handoff](design/developer-handoff.md) · [Screen map](design/screen-map.md) · [Approved screen gallery](design/screens/review.html) · [Design library](design/README.md)
- [Design direction](design-direction.md) and [original references](references/) provide historical context.

## Verification and operations

| Task | Where to start |
| --- | --- |
| Run checks | [Verification commands](../README.md#verification), [unit tests](../tests/unit/), [integration tests](../tests/integration/), [browser suites](../tests/browser/) and [reusable browser journeys](../tests/browser/journeys/) |
| Prepare local data | [Local setup](../ops/local.sh), [operator tools and configuration](../ops/local/), [fixtures](../ops/fixtures.ts) |
| Prepare assets | [Icon and photo tools](../ops/assets/), [catalogue packer](../ops/pack-catalogue.mjs), [catalogue and visual checks](../ops/checks/) |
| Change the database | [Schema](../src/lib/server/schema.ts), [ordered migrations](../migrations/), [migration runner](../ops/migrate.ts) |
| Verify a release | [Staging runbook](../README.md#private-staging-infrastructure), [archive inputs](../ops/staging-archive.sh), [runtime configuration](../ops/staging-runtime.mjs), [automation](../.github/workflows/) |

Run commands from the repository root. Local secrets belong in the ignored `.env` file. Keep temporary captures and diagnostic output in `.local/`. The build, browser reports and installed dependencies are generated locally.

## Review evidence

The following reports document specific revisions. Follow the [implementation record](implementation-status.md) for subsequent changes.

- [Catalogue](catalogue-review/) · [Regional content](regional-review/) · [Public staging acceptance](staging-acceptance.md)
- [Journey comparisons](staging-followup/index.html) · [Navigation](navigation-review/README.md) · [Layout refinements](polish-review/README.md)
- [Member and editor workspace](workspace-evidence/README.md) · [Staging workspace verification](workspace-evidence/staging/README.md)
