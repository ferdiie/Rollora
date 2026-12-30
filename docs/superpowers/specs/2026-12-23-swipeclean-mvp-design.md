# Rollora MVP Design

Date: 2026-12-23
Status: approved

The app was called SwipeClean until 2026-12-23. The PRD, the phase plans and the project folder still use that name.

This document amends the Rollora PRD. Where the two disagree, this one wins. Anything not mentioned here follows the PRD, including colors, typography, screen layouts, and error messages.

The owner approved an Android version on 2026-12-25. The Android section lists what differs there. Everything else applies to both phones.

The owner replaced the look and the screens on 2026-12-23 with the Sage design, a PDF named "Rollora screens - Sage". The Screens section describes the result, and the [Sage UI plan](../plans/2026-12-23-sage-ui.md) lists the colors, sizes and differences from the PDF. In the app, the deletion queue is called the trash.

Items marked **(call)** were chosen by the author of this document, not requested in the PRD.

## Intent

Cleaning a large iPhone photo library by selecting photos one at a time is slow. Rollora shows one photo at a time: swipe right to keep it, swipe left to mark it for deletion. Nothing is deleted until the user reviews the marked photos and confirms.

## Goals

- Review a library of thousands of photos smoothly, across several sittings.
- Never delete anything without an explicit confirmation.
- Report only results the app can verify.
- Run entirely on the device, with no account or backend.

## Non-goals for the MVP

- Storage recovered or photo storage estimates. The media library package does not provide file sizes.
- Videos. Settings omits the "Review Videos" option, since it would do nothing. **(call)**
- Duplicate detection, screenshot filters, date browsing, and the PRD's other future features.

## What would make this a failure

- A photo is deleted that the user did not mark and confirm.
- The app says photos were deleted when they were not.
- Progress is lost when the app closes.

## Constraints

- Development is on Windows 11, with testing on a physical iPhone running iOS 16.4 or later.
- Expo SDK 58 and TypeScript, tested in Expo Go. Install packages with `npx expo install` so versions match.
- Each Expo Go release supports one SDK. Once the App Store version moves to SDK 59, the project must upgrade or switch to a development build.
- A development build from Windows needs EAS Build and a paid Apple Developer account. The app's own permission text and limited-access settings can only be tested there, because Expo Go uses its own.
- The project lives at `C:\dev\swipeclean`, outside OneDrive.

## Approaches considered

**Review state**

1. *One app-wide provider using React context and a reducer (chosen).* All screens read the same decisions, with no extra dependency.
2. *Separate hooks per screen.* Rejected: hooks do not share state, so the screens could disagree about what is marked.
3. *Redux or Zustand.* Rejected: more than this app needs, and the PRD asks to avoid them.

**Working through the library**

1. *Load a lightweight list of photo IDs, then load only nearby images (chosen).* The order stays stable and memory use stays low.
2. *Fetch pages by position while swiping.* Rejected: positions shift when photos are added or deleted, so photos could be skipped or repeated.

**Kept photos in later reviews**

1. *Skip them (chosen by the product owner).* Cleanup continues where it left off.
2. *Show them again.* Rejected: it repeats work in large libraries.

## Review model

Every accessible photo is in one of three states: pending, keep, or delete. Only keep and delete are stored. A photo with no stored decision is pending.

- **Review order:** pending photos, oldest first by creation time. Ties are broken by ID. **(call)**
- **Current photo:** the first pending photo, or the photo just restored by Undo. No index is stored. Once shown, a photo stays current until it is decided, even if an older one appears.
- **Progress:** the Swipe screen shows how many photos are left, and Settings shows "X of Y photos sorted". Y is all accessible photos, and X is those with a decision.
- **Duplicate input:** on the Swipe screen, a decision counts only if it is for the current photo, so fast swipes and button taps cannot decide twice. Compare can decide any photo it shows, and choosing the same thing twice changes nothing.
- **New photos** appear as pending the next time the library is read.
- **Undo** steps back through decisions made since the app opened. Each step restores the photo and its previous state, which may be an earlier decision changed in Compare. History clears after a successful deletion and when the app restarts. **(call)**
- **Removing a photo from the deletion queue** changes it to keep.
- **Start over**, in Settings, asks for confirmation and then clears all decisions, including the deletion queue. It does not touch the photo library.

## Stored data

Stored locally:

- Each decision, keyed by photo ID, with the number of the cleanup round it was made in.
- The current round number.
- Appearance and haptic settings.

No images, filenames, locations, or other photo metadata are stored or logged.

Use one small `expo-sqlite` table, with one row per decision, plus a second for the current round. Each swipe then writes one small record, and opening the app reads all decisions in one query. The package's key-value store was the original choice, but it needs one query per decision to load them. The owner approved this change on 2026-12-23. All access goes through `reviewService`, so storage can be replaced.

If a decision cannot be saved, the app tells the user. It does not carry on as if progress were safe.

## Photo library

All `expo-media-library` calls live in `photoService`. Use the current class-based API, not the legacy import.

- Read the list with `Query`, filtered to images, sorted by creation time, using `exeForMetadata()`.
- Show photos through `expo-image` using the photo's `ph://` ID. It requests an image sized to the view.
- Mount only the current card and the next one. The deletion queue uses a virtualized grid.
- iCloud-only photos download through iOS when displayed. Show a loading state, and a retry option if it fails, such as when offline. The user can still decide or go back.
- Listen for library changes and re-read the list when they happen.
- Check permission again whenever the app returns to the foreground.

| Permission | Behavior |
|---|---|
| Not requested | Explain why access is needed, then show the iOS prompt |
| Full | Continue |
| Limited | Continue, state that only selected photos are visible, and offer to change the selection |
| Denied or revoked | Explain, and link to iPhone Settings |

A photo that becomes inaccessible is hidden, but its decision is kept in case access returns.

## Deletion

1. The user opens the trash, either from the tab bar at any time or after the last photo.
2. The user inspects the photos and can remove any of them.
3. The user taps Empty trash and sees the app's confirmation.
4. The app re-reads the library and drops marked photos that are no longer available.
5. The app makes one `Asset.delete([...])` call for the rest. iOS shows its own confirmation.
6. The app re-reads the library again.

Confirmation text:

> **Delete [number] photos?**
> They'll be removed from your photo library.
>
> Using iCloud Photos? They're also deleted from iCloud and all your devices. iCloud doesn't keep a separate copy.
>
> You can usually recover them for 30 days from Recently Deleted in the Photos app.
>
> If a photo is part of a burst, the whole burst is deleted.

Settings explains iCloud too, at the owner's request. The facts come from Apple's support pages [104967](https://support.apple.com/en-us/104967) and [108782](https://support.apple.com/en-us/108782). The app cannot tell whether iCloud Photos is on, so the text never says that it is.

Testing on 2026-12-23 showed that a burst appears as one photo and is deleted as a whole. The package does not say which photos are bursts, so the app cannot label them.

Results:

- **Success:** the deleted count is the number of requested photos now missing from the library. Their decisions are cleared.
- **Cancelled in the iOS prompt:** the trash is unchanged. Show "Nothing was deleted" and say that the user tapped Don't Allow.
- **Error:** the trash is unchanged. Show "Nothing was deleted" and suggest a smaller batch.
- **Access changed during deletion:** missing photos may be hidden rather than deleted. Do not report a count unless the delete call succeeded.

The package should return a cancel as an error. The exact error must be confirmed on a real iPhone. Until it can be identified reliably, use "No photos were deleted. Your selection is saved." for both cases.

Only `photoService` may call delete, and only the confirmation action may call that function.

## Android

The [Android plan](../plans/2026-12-24-android.md) has the details. Android 11 or newer is required.

- **Deleting moves photos to Android's trash.** `expo-media-library` can only delete permanently on Android, so `modules/photo-trash` asks Android to trash the photos instead. The app never deletes permanently there.
- The steps under Deletion stay the same, including both confirmations and the check of the library afterwards. A declined question is reported as "not OK", not as an error.
- One request holds up to 2,000 photos. Photos beyond that stay in the app's trash, and the app says how many moved.
- The app asks for photos only. Automatic backup is off, because it would copy the saved choices to Google Drive.
- Texts that name the phone, its apps or its cloud are in `deviceText.ts` and `deviceText.android.ts`.
- Back closes a question without deleting, and does nothing while photos are being deleted.

## Screens

Three tabs replace the PRD's Home screen: Swipe, Trash and Settings. The Trash tab shows how many photos are marked.

- **Getting started:** three intro cards that swipe like photos, where only right leads on, then a screen that explains swiping and asks for photo access. The intro shows only before iOS has asked for access. The button says "Continue", because Apple advises against "Allow" before its own prompt. Without access or photos, a message takes the place of the tabs and says what to do.
- **Swipe:** the current photo with its age and date, the next photos behind it, and Trash, Undo and Keep. Upright photos fill the card, and wide photos are shown whole. After the last photo it leads to the trash, and Undo stays available.
- **Full photo:** Trash and Keep record the decision and return to the next photo. When opened from the trash, it offers Keep only.
- **Compare:** opened by holding the photo, or with its Compare button. It shows up to 25 photos on each side, in library order, with their decisions. Swiping only looks. Trash and Keep decide the photo on screen, which stays there, and pressing the chosen one again takes the decision back. It never deletes anything.
- **Trash:** the marked photos. The heart keeps one. Empty trash asks for confirmation. The result of a deletion that did not fully succeed is shown above the photos.
- **Deleted:** the deleted and kept counts for the current round, shown only after everything in the trash was deleted. Leaving it starts a new round.
- **Settings:** progress, appearance, vibration, photo access, Start over, privacy, iCloud and deleting, and the version.

Privacy text: "Rollora never uploads your photos." This replaces "Your photos stay on your iPhone", because iCloud may hold copies.

Every swipe action also has a labelled button, so the app works with VoiceOver. Reduced Motion is respected. Text has a contrast of at least 4.5:1 in both themes.

## Structure

The PRD's folders stand, with these changes:

- Everything sits under `src/`, which is where the SDK 58 template is expected to put routes. Confirm this when the project is created.
- Add `src/state/ReviewProvider.tsx` for shared state and `src/state/reviewReducer.ts` for the rules as pure functions.
- `usePhotoReview` reads from the provider and holds no state of its own.
- Remove `storageUtils.ts`.
- Create files when their phase needs them, not as empty placeholders.

## Testing

- **Automated:** the review rules, saving and restoring decisions, and deletion result handling, using a fake photo service.
- **On the iPhone:** permissions, swiping, image loading, the iOS deletion prompt, and large libraries. Use disposable photos for deletion tests, and check first whether iCloud Photos is on.
- **Each phase:** TypeScript check, `npx expo-doctor`, and a run on the iPhone before continuing.

## Phases

The PRD's eight phases stand, with two changes: saved progress is built with swiping in Phase 5, and theme support is built in Phase 1 with its setting added in Phase 7.

**Phase 1 is done when:**

- The SDK 58 project exists at `C:\dev\swipeclean` under git, with the template's demo content removed.
- All six routes open and can be navigated between, using simple placeholder screens.
- Color, spacing, and typography tokens exist, and the app follows the iPhone's light or dark setting.
- The TypeScript check and `expo-doctor` pass.
- The app opens in Expo Go on the iPhone.

Phase 1 includes no photo access, swiping, or deletion.

## Left to the builder

Animation timing, swipe thresholds, haptic strength, exact spacing, icon choice, and grid column count.
