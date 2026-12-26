# Original website and staging recovery

The staging resource `kh-source-archive` runs the Dockerfile printed by `node ops/backup/image.mjs`. Its persistent volume is mounted at `/archive`. There is no listener or application database connection. The app checks the archive at startup and once per hour. It creates a missing revision directory from pinned Git content and refuses to replace a damaged archive. Preserve a damaged volume for investigation and recover to a fresh volume.

The baseline is the public site archive captured on 20 December 2026 plus reviewed import data and site photos. It covers the 149 sitemap URLs, three additional pagination captures, the source ZIP and all 1,973 manifest assets. This is a snapshot, not an assurance that every page remains unchanged. It contains old payment instructions, names, raw HTML and third-party scripts. Never serve the raw archive or use it to create member accounts. Check rights and consent before publishing additional material.

## Local verification

From a full checkout containing the pinned revision use Node 26.15.1, pnpm and the isolated local services. Do not use a production environment file.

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

The staging source contains no private production backup. Keep the live database, private media and backups on dedicated infrastructure and deny the staging role access. Before launch verify continuous database recovery, media history, restore time, matching release image and a full private restore. A successful archive checksum alone does not establish these guarantees.

### Activation with the first live release

1. Merge the production web and worker Compose definitions with `ops/production/database.yaml` and `ops/production/activate.yaml` in the separate production project environment. Set the project-specific `KH_DB_PASSWORD`. Connect the migration owner and runtime to the private PostgreSQL network with distinct accounts. Keep the application database role separate from the backup owner. Use a fresh cluster and fresh volumes. Never share them with staging.
2. Enable the `live` Compose profile only at cutover. The database archives completed WAL segments, forcing a switch after 60 seconds of activity. The isolated socket-only backup job takes and verifies a base copy at startup and once per day. Web and worker wait for a verified base. Run the first data import with the media history volume already mounted. Confirm the application runs as UID 1000.
3. Each primary media write preserves its exact bytes first at `/media/objects/<bucket>/<key>/<sha256>`. Temporary multipart fragments are excluded. Verify representative originals, posters, videos and derivatives after import. A failed primary write can leave an unused backup. Keep old versions until the retention policy is approved.
4. Alert on increasing `pg_stat_archiver.failed_count`, a stale base backup, a failed media copy or low volume space. A WAL delay or server failure can lose recent changes. Neither volume is a substitute for an off-server copy. No automated pruning is enabled.
5. For recovery, mount the history volumes read-only in a disconnected replacement environment. Use the same PostgreSQL major version. Verify and copy the last complete base before the target, set restore_command to copy the requested segment from the WAL directory, and start with recovery.signal and archiving disabled. The executable drill is `sh ops/checks/production-recovery.sh`. Restore only referenced object keys from matching checksummed files. Compare counts, media and payment evidence with the private manifest before switching over. Keep mail and provider calls off during recovery.

### Post-launch

Add separately credentialed off-server storage, encrypted retention and an independent restore drill. Until then server loss can destroy both the production data and its backup. The developer copy covers the public website baseline only.

### Isolated release rehearsal

Run `sh ops/checks/rollout.sh <previous-full-sha> <candidate-full-sha>` on a Docker host with both commits. It builds from tracked files, runs a separate migration twice on the candidate and checks both images against the upgraded disposable database. Use only a schema-compatible predecessor. A failed rollback blocks the release. Preserve the previous tag and recover into separate volumes before redirecting traffic if schema compatibility is lost.

Run `pnpm exec tsx ops/checks/recovery.ts` with local Compose services and `sh ops/checks/production-recovery.sh` for the independent WAL drill. Record durations and recovery point privately.

At cutover pause writes, stop new jobs, allow current leases to finish and stop workers. With read-only mounts and a monitoring connection in DATABASE_URL (SELECT on jobs and access to pg_ls_archive_statusdir), run `pnpm exec tsx ops/checks/vault.ts drain /vault /media/objects`. Nonzero exit blocks release. Investigate active leases, exhausted jobs, free space under 15%, missing or older than 26h verified base, last archive failure or WAL waiting over five minutes. Review scheduled work separately before resuming workers. During normal operation leases are expected.

Export the expected object list from the selected recovery point privately as a JSON array with bucket, key and lowercase hex SHA-256 checksum per version. Run `pnpm exec tsx ops/checks/vault.ts media /media/objects /private/manifest.json` before restoring. Reconcile counts with the database separately. This checks supplied objects and cannot detect an omitted reference. Keep live profiles disabled until authorized cutover.
