# Original website and staging recovery

The staging resource `kh-source-archive` runs the Dockerfile printed by `node ops/backup/image.mjs`. Its persistent volume is mounted at `/archive`. There is no listener or application database connection. The app checks the archive at startup and once per hour. It creates a missing revision directory from pinned Git content and refuses to replace a damaged archive. Preserve a damaged volume for investigation and recover to a fresh volume.

The baseline is the public site archive captured on 20 December 2026 plus reviewed import data and site photos. It covers the 149 sitemap URLs, three additional pagination captures, the source ZIP and all 1,973 manifest assets. This is a snapshot, not an assurance that every page remains unchanged. It contains old payment instructions, names, raw HTML and third-party scripts. Never serve the raw archive or use it to create member accounts. Check rights and consent before publishing additional material.

## Local verification

From a full checkout containing the pinned revision use Node 22, pnpm and the isolated local services. Do not use a production environment file.

```sh
node ops/backup/baseline.mjs save .local/backup
node ops/backup/baseline.mjs verify .local/backup
pnpm build
node --env-file=.env ops/checks/reset-stage.mjs .local/backup
```

The drill creates and drops a disposable database. It writes media to local Garage. It asserts the expected counts and verifies a repeat run is refused. Use `node ops/backup/baseline.mjs restore .local/backup /path/to/new-directory` to inspect a separate copy. A new approved snapshot needs a new revision and content digest, a new restore drill and updated counts. Retain the prior revision.

## Reset a replacement stage

1. Record the current image, database and bucket versions and preserve the existing stage. Provision separate PostgreSQL and Garage volumes on an isolated replacement network. Keep the staging mail sink private. Use a matching release with backup scripts and an immutable image tag.
2. Run the staging migration job in migrate mode. Enrol a supervised editor in the empty database. Skip fixture seeding. Confirm there are no other accounts, prior animals, contributions or editorial records.
3. Render `node ops/staging-runtime.mjs restore BUILDER_UUID REPLACEMENT_NETWORK FULL_COMMIT` and supply the replacement runtime credentials. Check the original archive volume is mounted read-only. Run this one-shot job with web and worker stopped on the replacement network. The job verifies the source archive, prepares only the approved media and imports the three selected cats, catalogue, stories and association pages.
4. Require a zero exit and check 143 profiles, 189 stories, five pages and zero payments. Inspect profile media, language fallback, the gift and member flows and editor access before switching routing. On failure keep the old stage online. Restart with an empty replacement environment. Never combine partial imports or reset the active database in place.

## Production boundary

The staging source contains no private production backup. Keep the live database, private media and backups on dedicated infrastructure and deny the staging role access. Before launch verify continuous database recovery, media history, off-server retention, restore time, matching release image and a full private restore. A successful archive checksum alone does not establish these guarantees.
