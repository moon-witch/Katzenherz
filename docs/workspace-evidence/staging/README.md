# Authenticated workspace on staging · 22 December 2026

[Release inputs for cbbdc67](https://github.com/moon-witch/Katzenherz/actions/runs/51165600809) · [Staging sign-in](https://katzenherz-staging.moonwitch.art/de/anmelden) · [Local workflows and comparisons](../README.md)

## Member area on the shared staging site

[Desktop Chromium, 1440 × 960](member-1440.png) · [Mobile WebKit, 390 × 844](member-390.png)

A fresh synthetic member signed in with a Mailpit code in Chromium. A separate WebKit browser context used that same session to check the phone layout and revocation. Both browsers loaded the overview, sponsorships, messages, account index, payments, impact, gifts, preferences and profile editor. Each route showed the signed-in indicator, four destinations and one active section. None had horizontal page overflow. Both browsers returned to the public German home on ordinary launch and received 403 for admin access. Signing out in Chromium returned both browsers to sign-in on the next protected visit.

## Preservation and release checks

The deployment kept the existing staging service configuration, STRATO bindings, database and media storage. The migration set was unchanged. No migrations, fixtures, imports, publication, payments or external mail were run against the shared site. The test account and normal authentication records were created. The web and worker containers reported healthy after a short 502/503 interval during replacement. HTTP redirected to HTTPS, the gate returned 401 and the public health endpoint returned 200. Both temporary build links were removed.

Before and after the release, the sets of 143 profile destinations, 189 news destinations and 27 campaign and report destinations matched across all listing pages. Checksums of the main text and image sources matched for home, association, help, contact, Chania, Peristeri, the winter campaign, the first listed profile and the first news article. These checks cover publicly visible content. Private draft rows were not compared.

## Editor area in an isolated staging instance

The shared database allows one active editor. The synthetic editor was unavailable there. Changing the active editor would have interrupted the existing administrator's access. The shared site denied admin access to the test member in both browsers. No existing staff grant, session or passkey was changed.

A disposable service on the staging server checked the release image revision before starting. It used a separate network, empty temporary PostgreSQL database, synthetic fixtures and private Mailpit. It had no public hostname, shared database, storage keys or live mail. Chromium used the synthetic editor's code, confirmed that email alone could not open the admin area, enrolled a virtual passkey and completed verification. WebKit reused that verified test session.

Desktop Chromium at 1440 × 960 and mobile WebKit at 390 × 844 loaded Heute, Katzen, Inhalte, Posteingang, Beiträge and Verlauf. Each view returned 200, had six navigation links, had no POST form in the underlying surface and fit the viewport. The assistant opened from each view. Desktop minimise and mobile Back closed it. Both launch checks opened the assistant immediately. Both browsers checked the disabled update action when the selected cat had no active sponsor, chose the correct Luna by location and retained an unsaved profile edit across minimise and reopen. Sign-out invalidated the second browser's access. The test revoked the virtual credential before teardown.

The editor run was automated. [Local editor visuals](../README.md) show the same design with synthetic records. This does not verify the real administrator's live data, their device passkey, physical installation or native camera. The isolated test used a loopback browser origin. No admin verification was performed with a personal account.
