# Responsive behaviour and installed layouts

[Visual rules](design-system.md) · [Component contracts](components.md) · [Screen map](screen-map.md)

Use mobile-first styles, content-driven height and logical inline properties. Widths below are CSS pixels. Use the same DOM and state at every width. CSS grids may change placement without changing reading or focus order. Do not select different application trees by user agent.

## Width contract

| Width | Navigation | Main layout | Catalogue |
|---|---|---|---|
| 320–369 | Phone menu, public dock, editor task menu | Single column. Reduce decorative overlap and wrap labels. | 1 column, portrait ratio 1.3 |
| 370–760 | Same | Stacked reading order. Form pairs may share a row only when both controls fit. | 2 columns, ratio .84, 12px column and 17px row gaps |
| 761–980 | Tablet menu and dock, no side rail | Two columns where specified. Compact full-card deck. | 3 columns, ratio 1.04 |
| 981–1020 | Same | Full deck geometry, no rail | 3 columns |
| 1021–1150 | Compact menu and dock | Bounded desktop grid | 4 columns |
| 1151 and wider | Full public header, member tabs or editor navigation | Bounded desktop grid | 4 columns, ratio 1.04, 22px column and 30px row gaps |

Use min(90%, 1250px) for the centred page. At 390px this gives 351px, at 1440px it gives 1250px. Use minmax(0, 1fr) and min-inline-size 0 so fields and long names wrap. Respect safe-area insets in landscape. A translated header that no longer fits may switch to the compact menu earlier. Never shrink controls to keep a row.

## Layout recipes

| Screen family | Desktop and tablet | Phone and constrained widths |
|---|---|---|
| Public chrome | 94px nominal desktop header. 78px tablet. Full logo, four primary links then favourites, account and giving. | 68px nominal header plus safe top. Logo and menu. Four equal dock targets above safe bottom. Footer and focused fields clear it. |
| Homepage | Welcome 52% collage, 4% gap, remainder copy. Collage ratio 1.32. Prints 58% wide rotated −10° and +7°. Below, three mission blocks and three linked stories. | Collage first, at most 390px. Centre headline and body, full-width main action. One mission block and one teaser per row. |
| Association, news and memorial | Single poster with two equal tracks and 8% gap, then a 680px article. Two location or three story tiles. | Poster photo at 1.65, then story. Drop extra paper and never crop a name. Memorial remains free of animal checkout. |
| Animal profile | Equal tracks with 6% gap. 1.12 photo and thumbnail strip beside facts, story lead and offer. | Photo at 1.3, thumbnails, name and jump to price, facts, offer and full story. Move price below long names. |
| Monthly checkout | 1060px maximum. 42% summary, 8% gap, remaining form. Keep next amount and cadence close to consent. | Compact horizontal summary with 30% photo. Form takes full width. Allow the pay action to scroll above the dock and keyboard. |
| Gift, donation and contact | Two equal tracks with 26–62px fluid gap. Gift preview may stick 20px from top when shorter than available height. | Static preview first. Inputs and recap follow. Offer a jump to the updated preview and return to the last field. Remove navigation and billing for print. |
| Login and recovery | Contextual print beside form. | Put sign-in or recovery task first. Avoid a photo before an urgent payment error. |
| Dashboard | 32% selector and impact, 5% gap, remainder current update. Tablet selector 35%. Update photo ratio 2.1. | Heading, selector, current update at 1.25, questions, impact. Wrap animal buttons and preserve pressed state. |
| Account or admin detail | Keep the four member tabs visible. Use a flexible main column. Editor detail up to 940px. Inner split changes to one column when either track cannot fit. | Keep member tabs reachable. A labelled menu button opens editor destinations. Rows wrap action below metadata. Keep amount and status readable. |
| Chat | 26% task column, flexible workspace. Stream up to 750px, draft up to 650px. Header and composer outside scrolling messages. | No dock. Tasks, connectivity and website switch stay in header. Composer at safe bottom. Stack draft image, text and review action. |
| Review and approval | Standard dialog up to 470px. Long reviews up to 730px, max 92dvh. Keep approval outside the rendered page. | Up to 94% width. One scroll area. German source before selected translation. Jump to summary and return to review. Preserve edits and selected language. |

## Stacked postcards

The homepage alone owns the interactive storytelling deck. The catalogue opens with its heading, search, filters, sort, active chips, count and grid. The non-modal filter panel sits beneath its trigger on desktop and expands in flow above results on phones. Keep two photo columns at 390px. The public shell owns a single 40px mobile or 56px desktop gap before the footer. Reserve dock clearance once after the footer.

On public and standard supporter pages hide the header after deliberate downward movement beyond its height. Restore it on upward movement or keyboard focus. Keep the dock fixed. Share the measured inset with catalogue controls. Allow the expanded mobile filter to scroll away so every action stays reachable. Skip animation for reduced motion. Leave editor task headers independent.

Use the nominal header inset before hydration and the measured inset afterwards. Allow 16px for section fragments and 20px around the focused donation region. Preserve browser history restoration. On short public pages reserve spare space above the footer within a minimum-height layout. The footer stays in flow.

Centre general giving in a single column up to 640px. Align the heading, purpose statement and form. Keep project details and monthly checkout separate. Use the rose hand face for current campaigns on help and regional pages, with the display serif for Greek. Use a check for the current locale. Reserve the active underline for desktop primary navigation.

- Desktop uses one shared grid cell sized for the tallest available story. Inset the deck 7% each side. Front card is level with 46% image and 54% text, rear cards offset ±5% and rotated ±4°. Rotate only the print −2.5°. Pointer arrows sit outside the card at either edge. Picker below mirrors the selected ID. At 761–980 use 43% and 57%, 6.5% inset and 36px heading. At 1151px and wider leave at least 16px between the header and every transformed card corner. Use compact deck spacing through 940px height to keep the named campaign action visible, including when a language fallback adds a line. Never crop text to fit the fold.
- Phone uses a maximum 480px album with 1.48 width-to-height ratio. Prints occupy 62% × 78% of deck, centred. Rear prints offset ±25%, rotated ±12° and scaled .92. The text below stays level. Use a single live copy of the active story. A 44px previous and next pair and named picker remain outside the artwork.
- Pointer movement below 7px is a tap. For vertical intent give control to page scroll. Allow pan-y and pinch-zoom. Turn only on horizontal release beyond the smaller of 68px and 16% of front width. Cancel on lost capture, pointer cancellation or insufficient travel. Never turn and open from the same gesture. Keep save and CTA actions out of drag handling.
- Tapping exposed rear paper selects that card. Tapping the active print opens the profile. Use equivalent named buttons. Keyboard Left and Right cycle only while the deck has focus, excluding text inputs. Preserve the initiating focus and announce the new animal and position once. Inactive story controls must be inert. Keep selection stable on resize. Hide redundant controls when fewer than two are available.
- Long translations enlarge the layout. Prefer stable reserved space and a short editorial excerpt to truncation. Disable animated movement when reduced motion is requested.

## Keyboard, installation and recovery

Set viewport width=device-width, initial-scale=1, viewport-fit=cover and use interactive-widget=resizes-content where supported. Preserve user zoom. Use dynamic viewport units with a conventional viewport fallback. The chat is a column of header, minmax(0,1fr) stream and auto-height composer. Grow the textarea to 24dvh then scroll internally. Maintain the caret and last submitted message above the keyboard. Do not jump to the bottom when the reader is reviewing an older message. Provide a new-message affordance instead.

Apply the safe bottom once. Reserve at least layout.dock-clear in page flow and scroll-padding, increasing this for wrapped dock labels. For overlay keyboards use visual viewport measurements where needed. Prevent the dock from covering inputs or modal actions. Keep the submit button reachable in landscape and with enlarged text. Use a 16px minimum input size. Keyboard dismissal must preserve unsent input and scroll position.

Use /launch only for an installed cold start. A verified editor opens the task chat. Everyone else enters the public home or completes required authentication. An explicit link or payment return retains its own validated destination. Preserve task context when switching to the website and revalidate on return. Disconnected launch exposes a content-free shell, a neutral count and eligible new local capture. See [handoff](developer-handoff.md) for storage and identity boundaries.

## Visual review matrix

Compare each approved route at 390 × 844 and 1440 × 960 using the supplied first-viewport captures. Check 320, 369/370, 760/761, 768, 980/981, 1020/1021, 1280 × 800, landscape phones and 200% text expansion. At 400% browser zoom on 1280px target 320 CSS pixels without page-level horizontal scrolling. Record clipping, cropped eyes, occluded controls, broken focus order and inconsistent price placement separately. Verify real iOS and Android keyboards, standalone safe areas, orientation changes, camera denial and interrupted uploads.

