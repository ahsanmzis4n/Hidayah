# Hidayah (হিদায়াহ): Ramadan guide for Bangladesh (Android)

## Build the APK with GitHub
1. Create a repository and upload everything in this folder, **including the `.github` folder**, to the `main` branch.
2. Before the first install, add your signing key: Settings → Secrets and variables → Actions → New repository secret.
   Name: `ANDROID_KEYSTORE_BASE64`. Value: the text from your private key file. Never upload that file to the repository.
3. Open Actions → *Build Hidayah APK* → Run workflow. It also runs on every push.
4. Open the finished run, download **hidayah-apk**, unzip it and install `app-debug.apk`.

## Updating
- **Text only** (announcement, duas, essentials, food): edit `content/content.json`, raise `version`, commit.
  Installed apps pick it up when next opened online. This needs a **public** repository.
- **Features or design:** commit the change, then install the new APK over the old one. Same signing key required.

## Before sharing with others
- Compare prayer, Sehri and Iftar times with the Islamic Foundation Bangladesh timetable; adjust in Settings.
- Have a qualified scholar review the duas, Salah guide and Zakat text.
- Quran translations belong to their translators. Confirm you have permission (especially for the Bangla one) before publishing.
- Test notifications on a few phones. Battery savers can delay them: set the app's battery use to *Unrestricted*.
- Open the app at least every few weeks: it schedules alerts 30 days ahead.

## Limits
- Alerts use the phone's notification sound, not an Azan recording.
- Accounts stay on one phone. The password locks the app screen profile; it does not encrypt the data.
