# KatzenHerz design library

Start with the [developer handoff](developer-handoff.md) for current journeys and the [design system](design-system.md) for typography, colour, spacing and motion. The [product contract](../product-plan.md) governs giving, access and privacy.

## Working references

- [Component library](library.html) and [component contracts](components.md) cover shared controls, states and interactions.
- [Responsive behaviour](responsive-behaviour.md) and [accessibility checks](accessibility.md) describe layout, keyboard, touch and motion requirements.
- [Screen map](screen-map.md) connects 46 reference designs to their routes, roles and review criteria. [Browse captures](screens/review.html) or [walk through the prototypes](screens/README.md).

The December 2026 prototypes use sample data. They predate the unified email form, current member area, custom contributions and EUR checkout. Use them for visual comparison. Test behaviour in the application.

## Assets and generated files

The [original website review](website-audit.md) records the source material and open editorial questions. The [photo archive](assets/website/README.md) is a build, import and backup input. Keep it private during review. Public use requires the publication workflow.

Edit [design-tokens.json](design-tokens.json), [components.md](components.md) or [screen-map.md](screen-map.md) as needed. From the repository root, run `node docs/design/build-design.mjs` to regenerate the CSS and library data, then `node docs/design/build-design.mjs --check`. The app imports [design-tokens.css](design-tokens.css) directly. Keep generated files in sync.
