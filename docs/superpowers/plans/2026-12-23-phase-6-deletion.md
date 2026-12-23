# Phase 6: Deletion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Delete the marked photos after two confirmations, and report only what really happened.

**Architecture:** `photoService.deletePhotos` is the only call that can delete. `deletionService` checks the library before and after it and returns one of five results. The deletion queue starts it from the confirmation button and shows the result. `reviewStore` records what was deleted.

**Tech Stack:** Existing packages only: `expo-media-library`, `expo-sqlite`, Jest.

**Spec:** `docs/superpowers/specs/2026-12-23-swipeclean-mvp-design.md`, sections "Deletion", "Screens", and "Stored data".

## Safety rules

1. A photo can be deleted only if the user marked it, it is still marked, and it was in the queue when the confirmation opened. The app may delete fewer photos than that, never more.
2. Two confirmations are always needed: the app's own, then the iOS one. The app cannot skip the iOS one.
3. Only `photoService.ts` may call `Asset.delete`. Only `deletionService.ts` may call `photoService.deletePhotos`, and only the confirmation button may start `deletionService`. No other delete call is allowed, including `asset.delete()` and `Album.delete`. A test scans the source for this.
4. One deletion at a time. The queue cannot be changed while one is running.
5. The app says photos were deleted only when iOS reported success **and** the photos are gone from the library.

## Facts checked in the package source

- `Asset.delete(assets)` makes one iOS request, so the user sees one prompt. iOS either applies the whole request or rejects it. `new Asset(id)` accepts the stored `ph://` ID.
- It works with limited access. It skips IDs that no longer exist.
- Cancelling the iOS prompt arrives as an error, not a separate result. Apple's code for it is 3072 in `PHPhotosErrorDomain`. The package passes on only the message text, so matching it must be confirmed on the iPhone.
- The package cannot say in advance whether iOS will allow a photo to be deleted. One protected photo could make iOS reject the whole request.

## Review Focus

- The library changes between the app's confirmation and the deletion: only photos still marked and present are requested (Task 1).
- The app closes after iOS deletes but before the app records it: no crash, no wrong count, and the photos do not return to the queue (Task 2).
- A deleted photo is restored from Recently Deleted: it appears as not reviewed, not as marked (Task 2).
- "Delete Photos" is triggered twice: one iOS request (Task 3).
- Deleting partway through a review: the summary does not claim the review is complete (Task 3).

---

### Task 1: Deleting and checking the result

**Files:**
- Modify: `src/services/photoService.ts`
- Create: `src/services/deletionService.ts`
- Test: `src/services/__tests__/deletionService.test.ts`, `deletionSafety.test.ts`; update `photoService.test.ts`

**Interfaces (produces):**

```ts
// photoService
deletePhotos(ids: string[]): Promise<'done' | 'cancelled'>    // throws on any other error

// deletionService
type DeletionResult =
  | { status: 'deleted'; deletedIds: string[]; remaining: number }
  | { status: 'cancelled' }     // the user declined the iOS prompt
  | { status: 'failed' }        // iOS reported an error
  | { status: 'unavailable' }   // none of the photos can be accessed any more
  | { status: 'unverified' };   // iOS reported success, but the library could not be checked
deleteMarkedPhotos(ids: string[]): Promise<DeletionResult>
```

Steps inside `deleteMarkedPhotos`:

1. Read access and the library. If access is not limited or full, or the read fails, return `failed` without asking iOS.
2. Keep only the IDs still in the library. If none are left, return `unavailable`.
3. Call `deletePhotos` once with those IDs.
4. Read access and the library again. If the read fails or the access level changed, return `unverified`.
5. `deletedIds` are the requested IDs now missing. `remaining` is how many are still there. If none are missing, return `failed`.

- [ ] Write failing `photoService` tests: `Asset.delete` is called once with exactly the given IDs; an error containing both `PHPhotosErrorDomain` and `3072` gives `cancelled`; any other error is thrown; an empty list never reaches `Asset.delete`.
- [ ] Write failing `deletionService` tests for each result above, plus: an ID that disappeared before step 2 is never requested; the count comes from the second library read, not from the request.
- [ ] Write a failing safety test that scans the files in `src/`, leaving out tests, and checks rule 3. It must fail when a sample file with a forbidden call is added to its input.
- [ ] Implement until they pass.

### Task 2: Recording deletions

**Files:**
- Modify: `src/types/review.ts`, `src/services/reviewService.ts`, `src/state/reviewReducer.ts`, `src/state/reviewStore.ts`, `src/state/ReviewProvider.tsx`, `src/testing/mockReviewService.ts`
- Test: update the tests for each

**Interfaces (produces):**

```ts
// SavedReview gains
roundDeleted: number                 // deleted in the current round; stored in review_meta

// reviewService
saveDeletion(photoIds: string[], roundDeleted: number): void   // one transaction

// useReview() gains
roundDeleted: number;
hasPending: boolean;                 // accessible photos still to review
recordDeletion(photoIds: string[]): void;
```

- [ ] Write failing tests:
  - Recording removes those decisions, adds to `roundDeleted`, and clears Undo history. Other decisions stay.
  - Two deletions in one round add up. `finishRound` and `startOver` return `roundDeleted` to 0.
  - `roundDeleted` survives a relaunch. A Phase 5 database without that value loads as 0.
  - If the save fails, the state still changes, because the photos really are gone. The "choice wasn't saved" alert is not shown.
  - Decisions left behind by an app that closed early are not counted or shown while their photos are missing.
  - A deleted photo that returns to the library is pending.
- [ ] Implement until they pass.

### Task 3: Queue and summary

**Files:**
- Modify: `src/app/deletion-queue.tsx`, `src/app/summary.tsx`
- Test: update `src/__tests__/screens.test.tsx` and `navigation.test.tsx`

"Delete Selected Photos" opens the spec's confirmation, using the IDs in the queue at that moment. On "Delete Photos", the IDs are filtered again to those still marked. While deleting, the screen shows "Deleting…" and the grid, delete button, and back button are disabled.

| Result | What the user sees |
|---|---|
| `deleted`, none remaining | The summary |
| `deleted`, some remaining | Alert: "Some photos couldn't be deleted. Please try again." They stay in the queue |
| `cancelled` | Alert: "No photos were deleted." The queue is unchanged |
| `failed` | Alert: "No photos were deleted. Your selection is saved. If this keeps happening, try deleting fewer photos at a time." |
| `unavailable` | Alert: "These photos are no longer available." |
| `unverified` | Alert: "iOS finished, but SwipeClean couldn't check the result. Open the Photos app to see what was deleted." No count is recorded |

The summary shows the real deleted count for the round. If photos are still waiting for review, its title is "Photos Deleted" instead of "Review Complete!", and it adds a "Continue Reviewing" button. Leaving it by either button starts a new round.

- [ ] Write failing tests:
  - The confirmation has the spec's exact title, message, and button styles. Cancel requests nothing.
  - Each row above, with its exact text and the resulting queue.
  - Pressing the confirmation button twice makes one request.
  - A photo removed from the queue is never requested. Neither is one that was only kept.
  - After deleting 2 of 12 photos partway through, the summary shows "Photos Deleted" and Deleted: 2, and "Continue Reviewing" opens the next pending photo.
  - After deleting at the end of a review, the summary shows "Review Complete!" and "Your gallery is now cleaner."
- [ ] Implement until they pass. Update the README if its description is out of date.

### Task 4: Phase 6 checkpoint

- [ ] Run the tests, type check, lint, expo-doctor, and an iOS export.
- [ ] **Owner, on the iPhone, in this order. Do not test on photos that matter.**
  1. Check whether iCloud Photos is on. If it is, deleted photos also leave the other devices.
  2. Take six throwaway photos. Set Expo Go's photo access to **Limited** and select only those six. The app then cannot see or delete anything else.
  3. Mark three. Open the queue, tap Delete, and tap **Cancel** in the app's message. Nothing changes.
  4. Tap Delete again, confirm in the app, then tap **Don't Allow** in the iOS prompt. The app should say "No photos were deleted." If it shows the longer message instead, send the exact text, because the cancel check needs adjusting.
  5. Tap Delete again and allow it. The summary should say Deleted: 3. In the Photos app, exactly those three should be in Recently Deleted.
  6. Restore one of them in Photos and add it to the selection. It should come back as not reviewed.
  7. If available, repeat with a Live Photo and a burst, and check what Photos shows.
  8. **Before returning to full access:** use Start Over in Settings, or carefully check the queue afterwards. Photos marked during Phase 5 testing are still marked and reappear with full access. Start Over clears choices for hidden photos too.
- [ ] Commit after the owner confirms.
