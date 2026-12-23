# Phase 5: Swiping and Saved Progress Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Swipe right to keep and left to mark for deletion, with Undo, and with every decision still there after the app closes.

**Architecture:** `reviewReducer` holds the rules as pure functions. `reviewStore` saves each change through `reviewService` first and updates the app only if the save worked. `ReviewProvider` combines the store with the photo library for the screens. `SwipeCard` handles only movement and reports a decision.

**Tech Stack:** Expo SDK 58, `expo-sqlite` (new), React Native Gesture Handler 3 (`usePanGesture`), Reanimated 4, `react-native-worklets` (`scheduleOnRN`), Jest.

**Spec:** `docs/superpowers/specs/2026-12-23-swipeclean-mvp-design.md`, sections "Review model" and "Stored data".

## Changes that need the owner's approval

1. **Storage: one small database table instead of the key-value store.** The key-value store in `expo-sqlite` cannot read all saved values at once. It would need one query per reviewed photo at every launch, so thousands for a large library. A table reads everything in one query and still writes one small record per swipe. It uses the same package and stores the same data. Task 1 updates the spec.
2. **Start Over moves here from Phase 7.** Decisions now persist, so without it there is no way to clear test choices made on the real library.

## Global Constraints

- **Still no deletion.** No file may call `Asset.delete`, `asset.delete`, or `Album.delete`. "Delete Selected Photos" is disabled, with the text "Deleting isn't available yet. Your marked photos are saved." Phase 6 enables it.
- Store only the photo ID, decision, and round number, plus the current round. No dates, filenames, or images. Never log them.
- Only `reviewService.ts` imports `expo-sqlite`. Install it with `npx expo install`.
- Not included: haptics and appearance settings (Phase 7).
- Every swipe action keeps its labelled button. Reduce Motion is respected.

## Review Focus

- Two decisions for one photo, from a fast double tap or a swipe plus a tap: only the first counts (Task 2).
- The save fails, for example because the iPhone is full: the photo stays, the count does not change, and the user is told (Tasks 2 and 3).
- Saved decisions cannot be read at launch: show an error with Try Again, never an empty start that looks like lost progress (Tasks 2 and 4).
- Undo when the photo has since disappeared: skip to the latest one still available (Task 2).
- A half-finished or reversed swipe: the card returns and nothing is recorded (Task 3).

---

### Task 1: Saving decisions

**Files:**
- Create: `src/types/review.ts`, `src/services/reviewService.ts`
- Modify: the spec's "Stored data" section, to match approved change 1
- Test: `src/services/__tests__/reviewService.test.ts`

**Interfaces (produces):**

```ts
export type Decision = 'keep' | 'delete';
export interface SavedDecision { decision: Decision; round: number }
export interface SavedReview { decisions: Map<string, SavedDecision>; round: number }

loadReview(): SavedReview                 // round is 1 on first use
saveDecision(photoId: string, saved: SavedDecision): void
removeDecision(photoId: string): void
saveRound(round: number): void
clearReview(): void                       // removes all decisions, round back to 1
```

All calls are synchronous and throw on failure, so writes cannot overlap or finish out of order. Tables: `decisions(photo_id TEXT PRIMARY KEY NOT NULL, decision TEXT NOT NULL, round INTEGER NOT NULL)` and `review_meta(key TEXT PRIMARY KEY NOT NULL, value INTEGER NOT NULL)`, in `swipeclean.db`.

- [ ] Write failing tests that run the real SQL through Node's built-in `node:sqlite`, behind a small stand-in for `openDatabaseSync`:
  - A new database loads as no decisions, round 1.
  - Saved decisions and the round are still there after the database is closed and reopened.
  - Saving the same photo again replaces its decision.
  - A row with an unknown decision value is ignored, so that photo is pending.
  - `clearReview` removes everything in one transaction. If it fails partway, nothing is removed.
  - Loading 20,000 decisions uses one query for decisions.
- [ ] Implement until they pass. Set `PRAGMA journal_mode = WAL`.

### Task 2: Review rules and store

**Files:**
- Create: `src/state/reviewReducer.ts`, `src/state/reviewStore.ts`
- Modify: `src/state/ReviewProvider.tsx`
- Delete: `src/utils/reviewPosition.ts` and its test, replaced by the rules here
- Test: `src/state/__tests__/reviewReducer.test.ts`, `reviewStore.test.ts`

**Interfaces (produces):**

```ts
interface ReviewState extends SavedReview {
  history: string[];          // photo IDs decided since the app opened, oldest first
  restoredId: string | null;  // the photo Undo just brought back
}
currentPhoto(state, photos): Photo | null
nextPhoto(state, photos): Photo | null    // the one after the current photo

// from useReview()
interface Review {
  status: 'ready' | 'error';
  retry(): void;
  current: Photo | null;
  next: Photo | null;
  reviewed: number;            // accessible photos with a decision
  kept: number;
  marked: Photo[];             // accessible photos marked for deletion, oldest first
  roundKept: number;           // kept in the current round, for the summary
  canUndo: boolean;
  decide(photoId: string, decision: Decision): boolean;  // false if not recorded
  undo(): void;
  unmark(photoId: string): void;
  finishRound(): void;
  startOver(): void;
}
```

Rules:

- The current photo is `restoredId` if it is still accessible and pending, otherwise the first pending photo.
- `decide` works only for the current photo. It adds the photo to `history` and clears `restoredId`.
- Undo removes the latest decision in `history` whose photo is still accessible, and makes that photo current. Entries for missing photos are dropped, but their saved decisions stay.
- `unmark` changes a photo to keep in the current round. It is not an Undo step.
- `startOver` also clears `history` and `restoredId`.
- **Save first.** Each action calls `reviewService` and changes the state only if that succeeds. On failure it shows an alert titled "Your choice wasn't saved" with "Your iPhone may be low on storage. Please try again."

- [ ] Write failing rule tests:
  - Oldest pending photo comes first, and kept photos are skipped.
  - Three decisions then three Undos restore the photos in reverse order.
  - An older photo that appears after Undo does not displace the restored photo.
  - Undo skips a missing photo and keeps its saved decision.
  - A photo that becomes inaccessible leaves the counts, and comes back with its decision when access returns.
  - Removing a photo from the queue moves it from `marked` to `kept`. Undo then acts on the latest swipe as usual.
- [ ] Write failing store tests with a fake `reviewService`:
  - `decide` twice for the same photo, before React renders, saves once.
  - `decide` for a photo that is not current returns `false` and saves nothing.
  - When a save throws, the state is unchanged, `decide` returns `false`, and the alert appears.
  - When loading throws, `status` is `error`, nothing can be saved, and `retry()` recovers.
  - A new store over the same service has the same counts and an empty history.
- [ ] Implement until they pass. The store lives outside React and is read with `useSyncExternalStore`, so a second call always sees the first one's result.

### Task 3: Swiping

**Files:**
- Create: `src/utils/swipe.ts`, `src/components/SwipeCard.tsx`
- Modify: `src/app/_layout.tsx` (add `GestureHandlerRootView`), `package.json` (Gesture Handler's Jest setup file)
- Test: `src/utils/__tests__/swipe.test.ts`, `src/components/__tests__/SwipeCard.test.tsx`

**Interfaces (produces):**

```ts
swipeOutcome(translationX: number, velocityX: number, width: number): Decision | null
SwipeCard({ photo, active, onDecide: (decision: Decision) => boolean, onOpen, ref })
interface SwipeCardHandle { swipe(decision: Decision): void }   // used by the buttons
```

`swipeOutcome` rules, which are easy to tune after trying them on the iPhone:

- Past 30% of the card's width: decide in that direction, unless the finger is moving back faster than 500 points per second.
- A flick faster than 800 points per second that has moved at least 40 points the same way: decide.
- Anything else: `null`, and the card springs back.

- [ ] Write failing `swipeOutcome` tests for each rule in both directions, on both sides of each limit.
- [ ] Write failing `SwipeCard` tests: a long right swipe calls `onDecide('keep')` once; a long left swipe calls `onDecide('delete')` once; a short one calls nothing; `swipe()` called twice decides once; if `onDecide` returns `false`, the card returns to the center and can be swiped again; an inactive card ignores swipes.
- [ ] Implement until they pass:
  - The card follows the finger and tilts slightly. A green check or red trash badge fades in with distance.
  - After a decision it slides off in about 180 ms, then calls `onDecide`. It accepts no input while leaving.
  - With Reduce Motion on, it does not tilt or slide off. It decides at once.
  - The gesture starts after 12 points of sideways movement, so a tap still opens the preview.
  - Review renders both the current and next photo as `SwipeCard`, keyed by photo ID. The next photo then becomes current without loading again.

### Task 4: Connect the screens

**Files:**
- Modify: `src/app/index.tsx`, `review.tsx`, `preview.tsx`, `deletion-queue.tsx`, `summary.tsx`, `settings.tsx`, and `src/testing/mockReview.tsx`
- Test: update `screens.test.tsx`, `navigation.test.tsx`, `realLibrary.test.tsx`

| Screen | Change |
|---|---|
| Home | Real counts. "Continue Reviewing" once anything is reviewed. If saved decisions cannot be read: "Unable to load your saved progress. Please try again." with "Try Again", and no Start button |
| Review | Swiping, real progress, and working Undo. The "choices aren't saved yet" note is removed. At the end: "Review Before Deleting" if photos are marked, "See Summary" if any were kept this round, otherwise "Back to Home". Undo stays available at the end |
| Preview | Keep and Delete record the decision. It closes only if the save worked |
| Deletion Queue | The photos really marked, newest state always. Delete is disabled, as in Global Constraints |
| Summary | Kept and reviewed for this round, 0 deleted. Leaving it starts a new round |
| Settings | Start Over is enabled. It asks "Start over?" with "This clears all your choices, including photos marked for deletion. Your photos won't be changed.", and buttons "Cancel" and "Start Over" |

- [ ] Write failing screen tests:
  - Swiping, the buttons, and Preview all update the same count.
  - Marking two photos, then rebuilding the app over the same saved data, shows them in the queue and "Continue Reviewing" on Home.
  - Undo from the end screen brings back the last photo.
  - Removing a photo from the queue raises To Keep by one.
  - Start Over does nothing on Cancel. On confirm, all counts are 0 and the photo library is not called.
  - "Delete Selected Photos" is disabled.
- [ ] Implement until they pass.

### Task 5: Phase 5 checkpoint

- [ ] Run `npm test`, `npm run typecheck`, `npx expo lint`, `npx expo-doctor`, and an iOS export. Confirm that no source file contains `.delete(` on a photo or album, and that only `reviewService.ts` imports `expo-sqlite`.
- [ ] **Owner, on the iPhone:**
  1. Swipe both ways, slowly and with quick flicks. Say if it feels too sensitive or too stiff.
  2. Start a swipe, change your mind, and let go near the middle. Nothing should be counted.
  3. Swipe quickly through 30 photos. The count should rise by exactly 30.
  4. Undo several times. The photos return in reverse order.
  5. Mark a few photos, close the app fully, and reopen it. The counts and queue should be the same.
  6. Remove a photo from the queue. It should move to To Keep.
  7. Turn on Reduce Motion and swipe again. Try the buttons with VoiceOver if possible.
  8. Use Start Over. The counts return to 0, and the Photos app is unchanged.
- [ ] Commit after the owner confirms.
