# Search, AI answers and sharing

## Editorial workflow

On a public profile, article, campaign or standalone association page, open **Vorschau für Suche & Teilen** in Kai. The preview uses the same title and excerpt formatter as the public route. Publication status, archive labels and page numbers are added by the route. A translated page can fall back to the German text. Check the original and the language tabs in **Prüfung**.

- Use a title that identifies the subject. For a profile, verify the cat and place. For a project, identify the purpose.
- Make the opening understandable on its own. State what happened, where and to whom if the source supports it. Keep uncertainty, dates, past tense and context intact.
- In a story, check the byline and source. Describe what each photo shows and confirm the rights for this use.
- **Klareren Einstieg vorschlagen** asks for a replacement first sentence. Compare the highlighted text, accept or discard it, and verify translations. Accepting a suggestion changes the draft in the editor. Saving, reviewing and approving publication remain separate steps.
- The writing assistant also applies these principles to ordinary public drafting requests. No additional generation runs while typing. The preview works without OpenAI.

The suggestions aim to make accurate text easy for readers, search engines and AI answer systems to understand. Actual snippets, ranking, citations and traffic depend on external services. [Google’s AI search guidance](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide) explains why useful visible content matters. [Google’s article guidance](https://developers.google.com/search/docs/appearance/structured-data/article) covers author and publication fields.

## Audit and implementation

| Area | Finding and change |
| --- | --- |
| Public route identity | The layout previously emitted canonical and language links for every path. Public components now render absolute URLs from the configured origin. Pagination has distinct titles and URLs. Filter and search results, previews, errors and private screens stay out of the index. |
| Social previews | Public pages now emit a description, Open Graph values and a card type. The public route selects an approved image or the brand icon. A snippet is derived from approved text on each render, so a separate stale model-written description cannot survive a correction. |
| Localisation | German, Swiss Standard German, English and Greek have reciprocal language links. Editorial fallbacks identify the source language. These links point to the localised interface and do not imply every story has already been translated. |
| Attribution and context | The structured graph relates the site, association, page, visible listings and articles. The help page exposes its existing cancellation question. Publication and revision dates are separate. Known historical imports keep archive context and omit unknown dates. Closed projects retain their status. |
| Crawl coverage | `/robots.txt` references `/sitemap.xml` outside staging. The sitemap reads current listed profiles, published stories, public memorials and released campaigns, in addition to the static public routes. It excludes the demonstration campaign and protected gift checkout. Filters, legacy aliases and pagination variants are omitted from the sitemap. |
| Private content | Authentication and object checks are still authoritative. Staging retains HTTP authentication and a no-index response header. The public metadata components never take a whole form, query string, account record or chat as input. |

## Internal MCP and safety

The existing public writing paths supply the editorial guidance as instructions. The optional `propose_public_lead` tool uses the verified, rate-limited editorial dialog endpoint. Only the heading, first sentence, public content kind and locale are sent to the model for this operation. The tool has no publish, approval or database action. Its result has a single plain-text field. The application rejects additional fields, markup, common sensitive patterns and changed number lists. These checks cannot verify every claim, attribution or personal name. Review the text before sending and accepting. The browser keeps the remaining sentences locally.

No dedicated search rewrite is offered for private messages, sponsor updates, financial operations, memorial workflows or the embedded work section. Public memorials use approved public text. No private notice, receipt or email is used for discovery.

## Verification and release

- Run `pnpm check`, `pnpm lint`, `pnpm test`, `pnpm integration` and `pnpm build`. Use `pnpm e2e` for isolated browser coverage. The search suite reads server HTML, verifies canonical and alternate URLs, exercises client navigation, and tests unpublished and adversarial content. The Kai test uses a stubbed model.
- Before a production launch, verify `ORIGIN`, approved public content and crawler access for the intended domain. Validate representative rendered articles and public image URLs. Submit the production sitemap in the owner’s search consoles after launch and monitor indexed URLs, impressions and referral traffic. Do not submit the protected staging domain.
- The sitemap currently returns one document. Revisit splitting it before approaching 50,000 localised URLs. No new database migration, external MCP server, automatic backfill or paid analytics service is required.
