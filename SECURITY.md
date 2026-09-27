# Security

This document describes what the app **actually does today**. Anything not yet
built is listed under [Not implemented](#not-implemented) rather than being
described as if it existed.

---

## Data protection

### Storage

All data lives in a local SQLite database (`personal_app.db`) created by
`sqflite`, plus a small amount of UI state in `SharedPreferences`.

**The database is not encrypted.** It is stored in the app's private data
directory, so on a non-rooted device other apps cannot read it — that isolation
is provided by Android, not by the app. On a rooted device, or from a device
backup, the contents are readable as plaintext.

Treat the app as suitable for everyday personal notes, habits and events. Do not
store passwords, financial credentials or other high-value secrets in it.

### Export and import

Settings → Data offers a full JSON export of every table, shared through the
system share sheet, and an import that replaces the current contents inside a
single database transaction.

**Exports are plaintext JSON and are not encrypted.** Once shared, the file is
outside the app's control — treat an export with the same care as the data it
contains. Import validates the file's shape before writing and refuses anything
that is not a recognisable backup.

### Deletion

Settings → Data → Clear All Data deletes every row from all six tables inside a
transaction, behind a two-step confirmation that requires typing `DELETE`.

---

## Network

The app makes **no network calls**. It has no accounts, no analytics, no crash
reporting and no remote configuration. Nothing leaves the device except through
an export the user explicitly shares.

No API keys or service credentials exist in the application source.

---

## Permissions

| Permission | Why |
| --- | --- |
| `POST_NOTIFICATIONS` | Habit, event and note reminders (Android 13+, requested at runtime) |
| `SCHEDULE_EXACT_ALARM` | Reminders that fire at the time set, rather than whenever the system batches them |

If exact-alarm permission is denied, scheduling falls back to inexact delivery
rather than failing — reminders still arrive, just less precisely.

Notification titles and bodies contain user content (habit names, event titles
and notes), so they are visible on the lock screen if the device is configured
to show notification content there.

---

## Build and signing

⚠️ **The release signing keystore is committed to this repository**, at
`android/app/upload-keystore.jks`, and its password is hardcoded in
`android/app/build.gradle.kts`.

Anyone with read access to the repository can sign an APK that Android will
accept as an update to this app. The repository is currently private, which
limits exposure, but this should be fixed before it is ever made public.

**It has deliberately not been removed**, because the release build signs with
it and deleting it would break `flutter build apk --release`. Note also that the
key cannot simply be replaced: Android requires an update to be signed with the
same key as the installed version, so rotating it would stop existing installs
from upgrading.

The recommended fix, which preserves the existing key:

1. Store the keystore as a base64 GitHub Actions secret and the passwords as
   separate secrets.
2. Have the release workflow decode the keystore and write `key.properties` at
   build time.
3. Change `build.gradle.kts` to read from `key.properties`, falling back to
   debug signing when it is absent, so local builds still work.
4. Remove the keystore from the working tree, and purge it from git history
   (`git filter-repo`) — deleting it in a new commit leaves it in every earlier
   commit.

Until step 4 is done, treat the key as compromised-if-published.

---

## Not implemented

These are worth doing, and are listed here so the gap is explicit. None of them
exist in the code today.

- **Database encryption at rest.** Would need `sqflite_sqlcipher` plus a key
  held in the Android Keystore via `flutter_secure_storage`, and a migration
  for existing plaintext databases.
- **App lock.** `local_auth` is declared in `pubspec.yaml` but is not imported
  or called anywhere in `lib/`. There is no biometric or PIN gate on any screen.
- **Encrypted exports.** Backups are plaintext JSON.
- **Play Integrity / app attestation.**
- **Certificate pinning** — not applicable while there are no network calls, but
  required before any are added.

---

## Reporting a vulnerability

Please report security issues privately through GitHub Security Advisories on
this repository, rather than opening a public issue.
