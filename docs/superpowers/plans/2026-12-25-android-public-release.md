# Android Public Release (APK) Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Anyone with an Android 11+ phone can download the finished Rollora app from one link, install it, and update it later without losing their progress.

**Architecture:** EAS builds a signed production APK that runs on its own, without a computer or Expo server. Each version is attached to a GitHub Release under the same filename, so one link always gives the newest version. The website has the Download button. There is no Google Play and no server.

**Tech Stack:** EAS Build, GitHub Releases, GitHub Pages.

**Spec:** [SwipeClean MVP design](../specs/2026-12-23-swipeclean-mvp-design.md). This plan replaces the `preview` build and sharing steps in Task 5 of the [Android plan](2026-12-24-android.md).

## The Three Kinds of Build

| Build | Who it's for | Needs the computer? |
|---|---|---|
| `development` | Testing while coding (on the Realme now) | Yes |
| `preview` | A finished-style build for testing | No |
| `production` (new) | **Everyone** | No |

## Global Constraints

- App ID `com.ferdiie.rollora` and its signing key never change after the first release. With a different key, people can't update without uninstalling, which erases their progress.
- The signing key, its passwords and `credentials.json` never go into the repository, which is public.
- Every public APK has a higher Android version code than the last. EAS handles this with `autoIncrement`.
- The owner installs and tests the exact APK file before it is published.
- Rollora itself still never connects to a server of ours, and never uploads photos.
- The download file is always named `rollora.apk`.
- Download link: `https://github.com/ferdiie/Rollora/releases/latest/download/rollora.apk`

## Review Focus

- An update installed over the old version keeps choices, trash and settings.
- An update installed over the development build on the Realme works, or gives a clear reason why not.
- A phone older than Android 11 can't install it, and the website says so before the download.
- On an iPhone, the website doesn't suggest that the APK will work.
- With no internet, Rollora still works, and "Check for updates" doesn't crash.

---

### Task 1: Finish and merge what we have

- [x] Owner finishes the six Realme checks: wording, swiping, zoom, Back, dark mode and large text, closing and reopening.
- [x] Owner rechecks the iPhone app with `npx expo start --go`.
- [ ] Owner opens and merges the demo website PR, after setting Pages to GitHub Actions.
- [ ] Commit `feature/android`, push it, and merge its PR when `checks` is green.

### Task 2: Prepare the public version

**Files:** modify `eas.json`, `src/app/(tabs)/settings.tsx`, `src/constants/deviceText.ts`, `src/constants/deviceText.android.ts`, `docs/android-install.md`, `website/index.html`, `README.md`; add tests next to the existing ones.

**Produces:** `updatesUrl: string | null` in `deviceText.ts`, which is `null` on iPhone and `https://github.com/ferdiie/Rollora/releases/latest` on Android.

- [x] Add a `production` profile: `distribution: "internal"`, `autoIncrement: true`, `android.buildType: "apk"`. In EAS, "internal" only means "not through a store".
- [x] Write failing tests: Android Settings shows a "Check for updates" row that opens `updatesUrl`; iPhone Settings has no such row; a failed open doesn't crash.
- [x] Add the row. It only opens the browser when tapped, so the app makes no hidden requests. It has to be in version 1.0.0, because an APK can't update itself and people with an older copy would have no way to find new versions.
- [x] Add an Android section to the website: a "Download for Android" button, "Android 11 or newer", the install steps, how to restore photos, how to update, and a short privacy statement. Say clearly that the iPhone app isn't available yet.
- [x] Remove "This is a test version" from the install guide. Keep the advice to start with photos you don't need.
- [ ] Merge the app changes first. Hold back the website's Download button until Task 4, so it never points to a missing file.

### Task 3: Build it and protect the key

- [ ] Owner runs `npx eas-cli@latest build --platform android --profile production`.
- [ ] Owner downloads a backup of the signing key with `npx eas-cli@latest credentials`, and keeps it with its passwords in two private places, such as a password manager and a USB drive.
- [ ] Download the APK, rename it `rollora.apk`, and record its size and SHA-256 checksum.
- [ ] Check inside it: app ID, version, and only the expected permissions.
- [ ] Owner installs it on the Realme with the computer's Expo server **off**, then repeats the three-photo test: decline, allow, find in Google Photos, restore.
- [ ] Owner opens it in airplane mode, and closes and reopens it.

**Stop here if deleting or restoring behaves differently from the development build.**

### Task 4: Release in two steps

- [ ] **Small group first:** the owner sends the file to 5 to 10 people for about a week, with at least one Samsung and one Xiaomi, Oppo or Vivo phone. Ask each: did it install, what warnings appeared, where did deleted photos go, and did restoring work?
- [ ] Fix anything that loses photos, blocks installing or crashes. Then repeat Task 3 with the new build.
- [ ] Owner creates a GitHub Release tagged `v1.0.0` on `main`, attaches `rollora.apk`, and adds short notes and the checksum.
- [ ] Check the download link from a phone that isn't signed in to GitHub, then fill in `website/release.json`, which shows the website's Download button.
- [ ] Owner shares the **website link**, not the file. People then always get the newest version, and can see that it came from you.

### Task 5: Practise an update before you need one

- [ ] Build `1.0.1` with a small visible change.
- [ ] Install it over `1.0.0` on the Realme without uninstalling. Choices, trash and settings must all still be there.
- [ ] Publish it as `v1.0.1` and check that the same link now gives the new file.

**For every later update:** raise the version in `app.json`, merge, build `production`, test the APK, publish a GitHub Release with `rollora.apk`.

## Costs and Limits

- **Cost: free.** GitHub hosts the file and the website. Expo's free plan lists up to 15 Android builds a month.
- **People will see a warning**, because the app isn't from the Play Store. Some will stop there. The install guide helps, but nothing in the app can remove it.
- **Updates are manual.** People have to download each new version themselves.
- **Google's developer verification** is planned to go worldwide in 2027. It also covers apps shared outside Google Play. The free limited account allows only 50 devices, so releasing to many users will need the full account. Check the cost, ID requirements and Philippine date before then.
- **Support is on you.** GitHub shows how many downloads there were, but not who installed it or whether it crashed. The website should say how to report a problem.

## Not in This Plan

Google Play, iPhone release, automatic updates, analytics, crash reporting, accounts and videos.
