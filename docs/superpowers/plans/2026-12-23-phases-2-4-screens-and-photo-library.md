# Phases 2–4: Screens, Home, and Photo Library Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the placeholder screens with the real designs, make Home handle every library state, then show the iPhone's real photos.

**Architecture:** Screens are built from small shared components. Phase 2 feeds them sample photos. Phase 3 adds `PhotoLibraryProvider`, whose interface stays the same when Phase 4 swaps its sample data for `photoService`, the only file that touches the photo library.

**Tech Stack:** Expo SDK 58, TypeScript, Expo Router, `expo-image`, `expo-symbols` (Phase 2), `expo-media-library` (Phase 4), Jest with React Native Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-23-swipeclean-mvp-design.md`, with the PRD for anything it does not mention.

## Global Constraints

- iOS only. Install packages with `npx expo install`.
- Phases run in order. Each ends with all checks passing and the owner's confirmation on the iPhone. The next phase starts after that.
- **Nothing in these phases can delete a photo.** No file may call `Asset.delete`, `asset.delete`, or `Album.delete`. Deletion arrives in Phase 6.
- Not included: swipe gestures, recorded decisions, Undo, and saved progress (Phase 5); working settings (Phase 7); app icon and splash image.
- Until Phase 5, Keep and Delete only move to the next photo. Undo is shown disabled. Review shows the note "Preview: choices aren't saved yet."
- Components use theme colors only. `#9CA3AF` is never text on light backgrounds.
- White text is not placed on the green `#16A34A`, where its contrast is about 3.3:1. Keep and Delete are filled circles with white icons and a label below in the normal text color.
- Every button has an accessibility label and a touch target of at least 44 × 44.
- Never log or store photo IDs, filenames, dates, or locations. No backend, login, or cloud storage.

## Facts checked in the SDK 58 package source

The docs are silent or contradictory on these points.

- `new Query().exeForMetadata()` returns `id` as `ph://…` and `creationTime` in **milliseconds** or `null`. It also returns `filename`, which `photoService` must drop.
- `expo-image` loads `ph://` IDs, sizes them to the view, and downloads iCloud photos.
- When an iCloud photo cannot be downloaded, `expo-image` can finish with **neither `onLoad` nor `onError`**. A timeout is needed to offer Retry.
- `expo-image` caches to disk by default, which would store copies of photos. Use `cachePolicy="memory"`.
- `addListener` starts reading the library at once, which could trigger the iOS prompt early. Subscribe only after access is granted.

## Review Focus

- Library changes during review: stay on the same photo, or move to the one after it if it is gone (Task 7).
- iCloud photo while offline: show Retry instead of loading forever (Task 1).
- Many change events at once, such as an iCloud sync: never run two reads at once, and end with the newest list (Task 6).
- Access changed in iPhone Settings: Home is correct when the app returns (Task 6).
- Photos with no date or extreme shapes: no date line, and the whole photo is visible (Tasks 1 and 5).

---

# Phase 2: Screen designs with sample data

### Task 1: Shared components

**Files:**
- Create: `src/types/photo.ts`, `src/data/samplePhotos.ts`, `assets/sample/*.png`
- Create in `src/components/`: `AppButton.tsx`, `IconButton.tsx`, `PhotoImage.tsx`, `PhotoCard.tsx`, `ReviewControls.tsx`, `StatTile.tsx`, `EmptyState.tsx`
- Test: `src/components/__tests__/components.test.tsx`

**Interfaces (produces):**

```ts
export interface Photo {
  id: string;
  source: string | number;      // ph:// ID, or a bundled sample image
  width: number;
  height: number;
  createdAt: number | null;     // milliseconds
}
samplePhotos: Photo[]
AppButton({ label, onPress, variant?: 'primary' | 'secondary' | 'destructive', disabled? })
IconButton({ symbol: SFSymbol, label, onPress, disabled? })
PhotoImage({ photo, contentFit: 'contain' | 'cover', style? })
PhotoCard({ photo })
ReviewControls({ onDelete, onUndo?, onKeep })  // Undo is disabled without onUndo
StatTile({ label, value: number })
EmptyState({ symbol: SFSymbol, title, description, action?: { label, onPress } })
```

- [ ] Install `expo-symbols`. Generate 12 simple sample images, including portrait, landscape, square, and panorama shapes. Give one sample a `null` date.
- [ ] Write failing tests:
  - Pressing each button calls its handler once. A disabled button does not call it and reports `disabled` to VoiceOver.
  - `ReviewControls` exposes buttons named "Delete", "Undo", and "Keep".
  - `PhotoCard` shows a date such as "Mar 4, 2024", and no date line when `createdAt` is `null`.
  - `PhotoImage` shows a spinner until `onLoad`. It shows "Unable to load this photo." with "Try Again" after `onError`, **or** after 15 seconds with no `onLoad` or `onProgress` event.
  - "Try Again" mounts a new image and shows the spinner again.
- [ ] Implement until they pass. `PhotoImage` uses `cachePolicy="memory"` and `recyclingKey={photo.id}`. `PhotoCard` uses `contentFit="contain"` so photos are never cropped.

### Task 2: The six screens

**Files:**
- Modify: `src/app/_layout.tsx` and all six screens in `src/app/`
- Create: `src/components/PhotoGrid.tsx`, `src/components/SettingsRow.tsx`
- Delete: `src/components/PlaceholderScreen.tsx`
- Test: `src/__tests__/screens.test.tsx`; update `src/__tests__/navigation.test.tsx`

**Interfaces:** Consumes everything from Task 1. Produces `PhotoGrid({ photos, onOpen: (id: string) => void, onRemove: (id: string) => void })`, a three-column `FlatList`. Preview takes the route parameters `id` and `from: 'review' | 'queue'`.

| Screen | Content |
|---|---|
| Home | App name, Settings button, "Clean your camera roll, one swipe at a time.", photo count, Reviewed / To Keep / To Delete tiles, "Start Reviewing", link to the queue when it is not empty, "SwipeClean never uploads your photos." |
| Review | Close, "X of Y photos reviewed", button with the number marked, photo card, the note from Global Constraints, controls. Tapping the card opens Preview |
| Preview | Black background, whole photo, pinch to zoom, Close. From review: Delete and Keep. From the queue: Keep only |
| Deletion Queue | Title "Review Before Deleting", count, grid with a remove button on each photo, "Delete Selected Photos". Empty: "No photos marked for deletion." |
| Summary | Success icon, "Review Complete!", reviewed / kept / deleted counts, "Back to Home". "Your gallery is now cleaner." only when deleted is above 0 |
| Settings | Appearance (System), Haptic Feedback, and Start Over, all visibly disabled until Phase 7; Privacy, About, and Version |

- [ ] Write failing tests:
  - Each screen shows the content above.
  - Home → Review → Queue → confirm → Summary → Home works by pressing buttons.
  - Keep and Delete each move to the next sample photo. After the last one, Review shows "You've reviewed all available photos."
  - Preview opened from the queue has no Delete button. An unknown `id` shows "This photo is no longer available."
  - Removing a photo from the queue lowers its count.
  - "Delete Selected Photos" opens an iOS alert with the title "Delete 3 photos?" ("Delete 1 photo?" for one), the spec's exact message, a `cancel` button, and a `destructive` button. Cancel stays on the queue.
- [ ] Implement until they pass. In the layout:
  - Review hides the native header and sets `gestureEnabled: false`, so a swipe right cannot also mean "go back".
  - Preview uses `presentation: 'fullScreenModal'`.
  - Summary has no back button or back gesture.

### Task 3: Phase 2 checkpoint

- [ ] Run `npm test`, `npm run typecheck`, `npx expo lint`, `npx expo-doctor`, and an iOS export. Delete the export.
- [ ] **Owner, on the iPhone:** open every screen in light and dark mode, try larger text, and open the panorama. Say what should look different.
- [ ] Commit after the owner confirms.

---

# Phase 3: Home dashboard

### Task 4: Library state and Home behavior

**Files:**
- Create: `src/types/library.ts`, `src/state/PhotoLibraryProvider.tsx`, `src/components/HomeContent.tsx`
- Modify: `src/app/_layout.tsx`, `index.tsx`, `review.tsx`, `preview.tsx`
- Test: `src/components/__tests__/HomeContent.test.tsx`

**Interfaces (produces):**

```ts
export type LibraryState =
  | { status: 'loading' }
  | { status: 'needs-permission' }
  | { status: 'denied' }
  | { status: 'error' }
  | { status: 'ready'; access: 'all' | 'limited'; photos: Photo[] };

export interface PhotoLibrary {
  state: LibraryState;
  requestAccess(): Promise<void>;
  changeSelection(): Promise<void>;
  reload(): Promise<void>;
}
usePhotoLibrary(): PhotoLibrary
HomeContent({ state, counts: { reviewed, kept, marked }, onStart, onRequestAccess, onOpenSettings, onChangeSelection, onReload, onOpenQueue })
```

| State | Home shows | Button |
|---|---|---|
| `loading` | Spinner, "Loading your photos…" | None |
| `needs-permission` | "SwipeClean needs access to your photos so you can review them. Your photos are never uploaded." | "Continue" |
| `denied` | "Photo access is required to review your gallery." | "Open iPhone Settings" |
| `error` | "Unable to load your photos. Please try again." | "Try Again" |
| `ready`, no photos | "Your gallery is empty." and "There are no photos available to review." | None, or "Change Selection" when limited |
| `ready`, limited | Dashboard and "You're viewing only the photos you've selected." | "Start Reviewing" and "Change Selection" |
| `ready`, all | Dashboard | "Start Reviewing", or "Continue Reviewing" when `reviewed` is above 0 |

- [ ] Write a failing test for each row: the text, the buttons, the handler each button calls, and that "Start Reviewing" is absent unless there are photos.
- [ ] Implement until they pass. The provider returns `ready` with sample photos in this phase.
- [ ] Review and Preview read photos from `usePhotoLibrary()`. If the state is not `ready`, they return to Home.

### Task 5: Phase 3 checkpoint

- [ ] Run the Task 3 checks.
- [ ] **Owner, on the iPhone:** confirm that Home looks right and "Start Reviewing" opens Review. The other states are covered by tests here and appear for real in Phase 4.
- [ ] Commit after the owner confirms.

---

# Phase 4: Real photos

### Task 6: Photo service and provider

**Files:**
- Create: `src/services/photoService.ts`
- Modify: `src/state/PhotoLibraryProvider.tsx`, `app.json`
- Test: `src/services/__tests__/photoService.test.ts`, `src/state/__tests__/PhotoLibraryProvider.test.tsx`

**Interfaces (produces):**

```ts
export type PhotoAccess = 'undetermined' | 'denied' | 'limited' | 'all';
getAccess(): Promise<PhotoAccess>
requestAccess(): Promise<PhotoAccess>
loadPhotos(): Promise<Photo[]>
openLimitedPicker(): Promise<void>
onLibraryChange(listener: () => void): () => void   // returns unsubscribe
```

- [ ] Install `expo-media-library`. Configure its plugin with `photosPermission` "SwipeClean shows your photos so you can choose which to keep or delete. Your photos are never uploaded.", `savePhotosPermission: false`, and `preventAutomaticLimitedAccessAlert: true`. Expo Go shows its own text, so these take effect only in a development build.
- [ ] Write failing service tests against a mocked `expo-media-library`:
  - Undetermined, denied, limited, and full permission responses map to the four `PhotoAccess` values.
  - `loadPhotos` asks for images only. It sorts by `createdAt`, then `id`, with `null` dates last.
  - Results contain exactly the `Photo` fields, so no filename.
- [ ] Write failing provider tests against a mocked `photoService`:
  - Opening the app never calls `requestAccess`. Only "Continue" does.
  - `onLibraryChange` is not called until access is limited or full. It is unsubscribed on unmount.
  - A library change re-reads the list. Five changes during one read cause exactly one more read.
  - A re-read keeps showing the current photos, not the loading state.
  - Returning to the foreground checks access again: full → denied shows `denied`, and denied → full loads photos.
  - A failed first read gives `error`, and `reload()` recovers.
- [ ] Implement until they pass.

### Task 7: Real photos on screen

**Files:**
- Create: `src/utils/reviewPosition.ts`
- Modify: `src/app/index.tsx`, `review.tsx`, `deletion-queue.tsx`, `summary.tsx`
- Move: sample photos to `src/testing/samplePhotos.ts`, used only by tests. Delete `assets/sample/`
- Test: `src/utils/__tests__/reviewPosition.test.ts`; update the screen and navigation tests

**Interfaces (produces):** `resolvePosition(photos: Photo[], currentId: string | null, lastIndex: number): number`. It returns the index of `currentId`. If that photo is gone, it returns `lastIndex`, which now holds the photo after it. It returns `photos.length` when none remain.

- [ ] Write failing tests:
  - `resolvePosition` keeps the same photo when others are added or removed before it, moves on when the photo is gone, and handles an empty list.
  - Review mounts only the current photo and the next one.
  - Home shows the real photo count and zeros for the three tiles. The queue shows its empty state.
- [ ] Implement until they pass. The next photo is mounted hidden behind the current one, at the same size, so it is ready in memory.
- [ ] Confirm that `expo-media-library` is imported only in `photoService.ts` and its tests, and that no source file contains `.delete(`.

### Task 8: Phase 4 checkpoint

- [ ] Run the Task 3 checks.
- [ ] **Owner, on the iPhone:**
  1. First open: Home explains the access. The iOS prompt appears only after "Continue".
  2. Limited access: only the chosen photos appear, and "Change Selection" works.
  3. Full access: the count is close to the Photos app's photo count, without videos. Photos run oldest first.
  4. Move quickly through at least 50 photos. Check for blank photos, slowness, or crashes.
  5. In Airplane Mode, an iCloud-only photo offers "Try Again", which works once back online.
  6. Take a new photo, return to the app, and check that the count goes up by one.
  7. Turn access off in iPhone Settings and check that Home shows "Open iPhone Settings".
- [ ] Expo Go holds the photo permission, so the setting is under Settings → Apps → Expo Go. If iOS does not ask again, reinstall Expo Go to repeat step 1.
- [ ] Commit after the owner confirms.
