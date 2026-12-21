# KatzenHerz local development

Use Node 22.21.1, pnpm 10.34.10 and Docker Compose v2. Keep the environment disposable. The local credentials are public dummies. Do not expose the app, services or mail viewer on a network.

```sh
cp -n .env.example .env
pnpm install --frozen-lockfile
sh ops/local.sh
pnpm migrate
pnpm seed
pnpm dev
```

Open [the catalogue](http://localhost:5173/de/katzen). Save Luna in Athen, enter a synthetic address such as lea@example.test, then read the six-digit code at [Mailpit](http://127.0.0.1:58025). Open a separate browser profile, visit /de/anmelden and use a new code with the same address. Check /de/mein-bereich/favoriten in both sessions. Compare with another test address. Use Mein Bereich to sign out. The seeded editor@example.test stops at the passkey requirement. No editor operation is enabled.

The seed inserts six synthetic records using stable IDs and leaves existing rows alone. Four are listed, one is a memorial and one is unpublished. The two Lunas have different locations. The Patras Luna has no known birth date. Nino is closed. Test profiles have no approved photography.

## Verification

Run the following with the local services up and the standalone worker stopped so it cannot consume test probes.

```sh
node docs/design/build-design.mjs --check
pnpm migrate && pnpm seed
pnpm check && pnpm lint && pnpm test
pnpm build && pnpm worker --once
pnpm integration
sh ops/restore.sh
pnpm exec playwright install chromium webkit
pnpm e2e
docker build -f ops/Dockerfile -t katzenherz-local:dev .
```

Playwright starts the built server on localhost port 54173. Tests write local accounts, mail, jobs and synthetic objects. The restore check creates a fresh database in the local container, compares profile counts and removes only its own successful restore. It does not back up Garage. Stop local services with `docker compose stop`. Volumes persist.

Run `pnpm generate` after schema changes, inspect the SQL in migrations and apply with `pnpm migrate`. Run `pnpm format` to format application files. For the built app stop Vite and run `HOST=127.0.0.1 PORT=5173 pnpm start`. In another terminal run `pnpm worker` for the polling process. The image commands are `node build/index.js` and `node build/worker.mjs`. No production configuration is supplied.

See [implementation status](docs/implementation-status.md) for boundaries, evidence and next work.
