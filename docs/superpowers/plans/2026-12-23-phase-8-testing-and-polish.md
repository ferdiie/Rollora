# Phase 8: Testing and Polish Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Keep SwipeClean fast with very large libraries, replace Expo's default artwork, and finish the checks the PRD asks for before a first release.

**Architecture:** The review rules stay pure functions and the store stays outside React. The rules read the photo list fewer times per swipe, and holding the current photo no longer causes a second calculation. No new packages.

**Spec:** `docs/superpowers/specs/2026-12-23-swipeclean-mvp-design.md`

## Global Constraints

- Nothing is deleted without the queue and a confirmation. The deletion code and its safety test do not change.
- Review behavior does not change. Existing tests must pass without edits to what they expect.
- No backend, login, cloud storage, or logging of photo information.
- Do not run `npm audit fix --force`.
- The app icon is a 1024x1024 PNG, fully opaque, with square corners. The splash image is a PNG with a transparent background.

## Findings

**Speed.** Time spent in the review rules for one swipe, measured on the development PC. The second figure has the JavaScript compiler's optimizer turned off, which is closer to how the iPhone runs the app. One smooth frame lasts about 16 ms.

| Library | None reviewed | 90% reviewed |
|---|---|---|
| 5,000 photos | 3 / 3 ms | 4 / 6 ms |
| 20,000 photos | 8 / 11 ms | 15 / 30 ms |
| 50,000 photos | 15 / 28 ms | 68 / 89 ms |

The iPhone has not been measured. Each swipe searches the list from the start several times, then does it all again when the next photo is held.

**Vulnerabilities.** npm reports 36: 17 high, 19 moderate, 0 critical. They trace to four packages, and none of them is in the iOS app bundle, which was checked with its source map.

| Package | Used by | Problem |
|---|---|---|
| glob | Jest | File search limits can be bypassed |
| minimatch | Jest, Expo build tools | Slow on hostile search patterns |
| parse5 | Jest's browser simulator | Slow on hostile HTML |
| plist | Expo's iOS project generator | Crash on a hostile settings file |

All four need hostile input, and here they only read this project's own files. npm's suggested fixes include moving Expo back to version 52. Recommendation: change nothing, and check again when Expo is updated.

**Artwork.** The icon and splash image are still Expo's. Expo's docs say the splash screen can't be tested in Expo Go or a development build, only in a preview or production build.

## Review Focus

- A held photo is still current after an older photo arrives.
- Fast double taps still count once.
- Undo after the held photo changes returns to the right photo.
- A photo that disappears while held is replaced by the next pending one.
- Large text sizes don't hide buttons.

## Task 1: Speed with large libraries

**Files:** `src/state/reviewReducer.ts`, `src/state/reviewStore.ts`, `src/state/ReviewProvider.tsx`, and their tests.

- [ ] Add a test that counts photo reads for one swipe with 20,000 photos, 90% reviewed. It must read each photo no more than twice. Run it and see it fail.
- [ ] Add one function, `deriveReview(state, photos)`, that finds the current photo, the next photo and all counts in a single pass.
- [ ] Holding the current photo must not trigger another calculation or render. Add a test that the provider calculates once per swipe.
- [ ] Repeat the measurement above. Target: at most half the time in every 20,000 and 50,000 case. Record the result here, including if the target is missed.

Result, in the same format as the table above. A swipe went through the photo list about 12 times before, and once now. The target was met except for 50,000 photos with none reviewed and the optimizer on, which took 56% of the earlier time.

| Library | None reviewed | 90% reviewed |
|---|---|---|
| 5,000 photos | 1 / 2 ms | 1 / 2 ms |
| 20,000 photos | 2 / 4 ms | 4 / 11 ms |
| 50,000 photos | 9 / 11 ms | 22 / 28 ms |


## Task 2: App icon and splash image

**Files:** `assets/images/icon.png`, `assets/images/splash-icon.png`, `app.json`. Delete `assets/expo.icon/`, which holds only Expo's template artwork.

- [ ] Draw the icon: two overlapping white photo cards on the app's blue, `#2563EB`, with the front card tilted right as if being swiped. No text.
- [ ] Use the same cards, without the background, for the splash image. Keep the blue background in light and dark mode.
- [ ] Remove `ios.icon` from `app.json`, so iOS uses the PNG.
- [ ] Check the size and that no icon pixel is transparent. View the icon at 60 px.
- [ ] The owner approves the artwork before it is committed.

## Task 3: Privacy and accessibility review

- [ ] Search the app for logging, network calls, and stored photo details. The spec allows only photo IDs, decisions, round numbers and settings.
- [ ] Check that every button has a VoiceOver label and is at least 44 points in both directions.
- [ ] Check color contrast for text in light and dark mode.
- [ ] Fix problems with a failing test first, and list them here.

Results:

- Privacy: the app's own code has no logging and no network calls, and stores only what the spec allows. Nothing to fix.
- Labels, button sizes and text contrast: nothing to fix.
- Large text: words could split in the number tiles, a large queue title could push the delete button off screen, and the end of a review could not scroll to its buttons. All three fixed.

- [ ] Change the spec's status from "awaiting approval" to "approved".

## Task 3b: iCloud information (added at the owner's request)

- [ ] Say in the queue, the confirmation, the summary and Settings that iCloud Photos deletes everywhere, and that photos can usually be recovered for 30 days. Only wording changes.

## Task 4: Checkpoint

- [ ] Run the tests, type check, lint, expo-doctor, and an iOS export.
- [ ] **Owner, on the iPhone, with Full Access to the whole library:**
  1. Note the photo count on Home and how long it takes to appear.
  2. Swipe 50 photos quickly. Note any stutter, blank cards or wrong photos.
  3. Mark at least 30 photos and scroll through the queue. Don't delete them unless you want to.
  4. Leave the app in the middle of a review, use other apps for a few minutes, and return. The same photo should be there.
  5. Turn on Airplane Mode and view a photo stored only in iCloud, if you have one. Retry should work after reconnecting.
  6. Set a large text size in the iPhone's settings. Every button should be readable and reachable.
- [ ] Commit after the owner confirms.

## Not in this phase

These need a preview build, which needs a paid Apple Developer account:

- Seeing the real icon and splash screen on the iPhone.
- SwipeClean's own photo permission message, and its limited access settings.

The build also needs a bundle identifier, a permanent app ID that the owner must choose. This should be a separate step after Phase 8.
