# Editor continuity and browser checks

Pascale remains the only active editor. The association lead authorizes recovery and confirms identity through the existing independent contact channel. The technical maintainer performs the recovery. The release owner is the backup operator. Before launch, record the named operators, alternate contact, escalation route and credential custody in the association’s private register. Keep passkeys, passwords and recovery records out of Git and support tickets.

## Planned replacement

1. Have the current device, independent backup passkey, replacement device, mailbox access and trusted network ready. Confirm the last successful backup and the correct environment. Rehearse with synthetic data in isolation.
2. On the old device check offline uploads, unsubmitted notes and original media. Reconnect and transfer outstanding work as private drafts. Compare text, attachments and counts from a second session. A browser-local draft cannot be recovered from a server backup. Keep the device until the comparison is complete.
3. Start the new session with the existing editor identity. In Geräte & Offline approve registration for the session shown on the replacement device. Register a separate credential, verify it, reopen the installed app and check access to the private workspace. Check that the ordinary login alone cannot open a protected route.
4. Resume a draft. Open a donor follow-up, preview a synthetic invitation without sending it and review a story. Check photos, captions and the correct draft version. Compare queued messages with delivery records before retrying anything.
5. Revoke the retired key and invalidate its sessions. Verify that old tabs cannot save and the replacement device can authenticate again. Confirm another independent credential works. After reconciliation, remove the old device’s local drafts through the normal controls and complete device retirement.

## Lost device or missing credentials

Immediately notify the association lead and operator. Revoke the lost credential and active sessions through the authorized administration channel. If revocation cannot be confirmed, suspend privileged access and record the time. Recheck access after revocation. Do not waive the second factor or create another editor. Use the independent credential for supervised replacement. If neither key remains, keep access suspended pending the association’s verified operator recovery procedure. The local editor helper is restricted to synthetic identities. Review audit events, outstanding donor cases, changes in publication and pending delivery before resuming. Record inaccessible local drafts as potential data loss.

## Release evidence

| Journey                                                                            | Chromium                                 | WebKit               | Physical check still needed                           |
| ---------------------------------------------------------------------------------- | ---------------------------------------- | -------------------- | ----------------------------------------------------- |
| Public catalogue, diary, gifts, monthly support and guest payment                  | Playwright                               | Playwright           | Safari payment handoff with approved provider sandbox |
| Workspace navigation, keyboard, reduced motion and responsive layouts              | Playwright                               | Playwright           | Hardware keyboard, orientation and installed app      |
| Invitation preview, donor linking and year-end review                              | Virtual passkey, 390/820/1440 CSS pixels | No CDP authenticator | Pascale’s actual devices and mailbox preview          |
| Passkey recovery, private media, editorial approval, farewell and offline transfer | Virtual passkeys and isolated services   | No CDP authenticator | Device replacement and interrupted upload             |
| Blob persistence, delayed saves and changed files                                  | Playwright                               | Playwright           | Storage pressure, backgrounding and reopening Safari  |

Run `pnpm e2e` with the local isolated services, project browsers and FFmpeg. Keep browser-specific setup in the editor login helpers. Record skips separately from passes. On a physical phone and tablet, use Safari and the installed app. Switch to airplane mode, write a note with a photo, save, reopen, reconnect, interrupt an upload and verify one recoverable private draft. Confirm the keyboard can reach and dismiss the approval controls.

Repeat quarterly and after changes in staff, authentication or deployment. Record date, release revision, environment, devices and OS versions, participants, start and finish, draft counts, verification of old-session denial, unresolved items and responsible person. The automated drill uses separate browser contexts with virtual credentials. A physical handover with Pascale is outstanding.
