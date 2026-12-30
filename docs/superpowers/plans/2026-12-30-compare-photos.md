# Compare Nearby Photos Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Hold a photo to look back and forth through the ones around it, then keep the best and trash the rest on purpose.

**Architecture:** A long press on the Swipe card opens a new full-screen route, `/compare`. It pages through nearby photos in library order. A new store action, `choose`, can decide any photo there, not only the current one. Nothing is deleted: photos marked Trash go to Rollora's trash, as they do now.

**Tech Stack:** Existing packages only. No native code, so the test app doesn't need a new build.

**Spec:** [SwipeClean MVP design](../specs/2026-12-23-swipeclean-mvp-design.md). This plan changes two of its rules, listed under "Rules That Change".

## How It Works

```
┌──────────────────────────┐
│ ✕   Mar 4, 2025   3 of 8 │
│                          │
│                          │
│      ‹  the photo  ›     │   swipe = look only
│                          │
│                          │
│  ▫ ▫ [▣] ▫ ▫ ▫ ▫ ▫       │   small photos, tap to jump
│                          │
│  [  Trash  ]  [  Keep  ] │   buttons = decide
└──────────────────────────┘
```

1. **Open:** hold the photo for about a third of a second. The phone vibrates and Compare opens on that photo. It stays open after letting go, so both thumbs are free.
2. **Look:** swipe either way. Older photos are on the left and newer ones on the right. Pinch to zoom.
3. **Decide:** tap Trash or Keep. The photo stays on screen, gets a badge, and can be changed. Tapping the selected button again clears the choice.
4. **Close:** tap ✕ or press Back. The Swipe screen continues with the first photo that still has no choice.

## Design Decisions

| Question | Decision | Why |
|---|---|---|
| Browse on the card, or on its own screen? | Its own dark screen | On the card, the same swipe would sometimes look and sometimes trash. People would trash photos by accident. |
| Can swiping decide in Compare? | No, only buttons | One meaning per movement on each screen. |
| Keep holding, or let go? | Let go | Holding while swiping is tiring, and hard for some people. |
| How do people find it? | Long press, plus a small Compare button on the photo | A long press is invisible, and screen readers and some hands can't use it. |
| Which photos? | Up to 25 before and 25 after | Similar shots are usually taken together. More would make it easy to get lost. |
| Show photos already decided? | Yes, with a Keep or Trash badge | Going back to the previous photo is the point. |
| Move on after a choice? | No | You may still be comparing. |
| Two photos side by side? | Not now | Each would be half size on a phone. Flipping in place shows small differences better. |

## Rules That Change

- **Duplicate input.** Today only the current photo can be decided. That stays true for swiping. Compare may also decide other photos through `choose`, which sets a fixed value, so a double tap can't affect a different photo.
- **Undo.** Today it always returns a photo to "no choice". Compare can change an earlier choice, so Undo must restore the previous one. Otherwise, undoing Keep → Trash would lose the Keep.

## Global Constraints

- Compare never deletes from the phone and never calls the photo library's delete.
- Every choice is saved before the screen shows it. If saving fails, nothing changes and the existing error sheet appears.
- The photo on the Swipe screen stays current after Compare closes, unless it was decided there.
- Only the visible photo and its neighbours are loaded at full size.
- The same behaviour on iPhone, Android and the demo website.
- Badges use an icon as well as a colour. Buttons are at least 44 points.

## Review Focus

- A slow swipe that starts like a hold must still swipe, not open Compare.
- Deciding the current photo, then closing, shows the next undecided one, with the right "left" count.
- A photo removed from the library while Compare is open doesn't crash it or shift the choice to its neighbour.
- Swiping sideways while zoomed in moves around the photo, not to the next one.
- Compare works at the first photo, at the last photo, and with only one photo.

---

### Task 1: Choices for any photo

**Files:** modify `src/state/reviewReducer.ts`, `reviewStore.ts`, `ReviewProvider.tsx` and their tests.

**Produces:** `choose(photoId: string, decision: Decision | null): boolean`, where `null` clears; `decisionOf(photoId: string): Decision | null`; `history: readonly { photoId: string; previous: SavedDecision | null }[]`.

- [x] Write failing tests: choosing a later photo keeps the current one; choosing the current one moves on; choosing the same value twice adds one history step; clearing makes it pending; Undo restores Keep after Keep → Trash; a failed save changes nothing; a photo outside the library is refused.
- [x] Implement. Undo saves the previous decision when there was one, and removes it when there wasn't. The saved data format doesn't change.
- [x] All existing review and Undo tests still pass.

### Task 2: The Compare screen

**Files:** create `src/app/compare.tsx`, `src/components/ComparePager.tsx`, `src/components/CompareStrip.tsx`, `src/utils/nearby.ts`; `src/components/GestureZoomView.tsx`; modify `src/app/_layout.tsx`, `src/components/ZoomView.android.tsx`; add tests.

**Produces:** `nearbyIds(photos, id, reach = 25): string[]`, `pageTurn(translationX, velocityX, width)`, and `GestureZoomView` with an optional `paging`. The iPhone's full-photo zoom is unchanged.

- [x] Test and write `nearbyIds`: middle, both ends, one photo, unknown ID.
- [x] Write failing screen tests: opens on the held photo, moves both ways, strip jumps, badges, Trash and Keep, clearing, close, Back button.
- [x] Build the pager with the app's own gestures, with one neighbour loaded on each side. (Changed from `FlatList`: pinching could turn its page, and a mouse can't drag it on the website.) The strip uses small images.
- [x] Turn paging off while zoomed. On Android, one-finger dragging moves the photo only while zoomed. The full-photo screen must behave as before.
- [x] Screen reader: each photo reads as "Photo 3 of 8, date, marked Trash", and Previous and Next are available as actions.

### Task 3: Opening it

**Files:** modify `src/components/SwipeCard.tsx`, `PhotoCard.tsx`, `Icon.tsx`, `src/app/(tabs)/index.tsx`; add tests.

- [x] Write failing tests: a long press opens Compare and records nothing; a tap still opens the full photo; a swipe still decides; the Compare button opens it.
- [x] Add `onLongPress` with a 350 ms delay to the card, with a light vibration if vibration is on.
- [x] Add the "Compare nearby photos" button beside the full-screen button.

### Task 4: Check and release

- [x] Run tests, typecheck, lint, expo-doctor, and the iPhone, Android and website exports. Run the website flows with mouse and touch.
- [x] Update the spec with the two changed rules and the new screen.
- [ ] Owner tests on the iPhone 13 and the Realme: hold, swipe, zoom, change a choice, Undo, and a real set of similar photos. Check that flipping feels smooth.
- [x] Commit after the owner approves. Then open a pull request and merge.

## Limits

- iCloud photos may take a moment to appear the first time, because the iPhone downloads them.
- Zoom resets when you move to another photo.

## Not in This Plan

Finding similar photos automatically, picking the "best" one, side by side, and "keep this and trash the rest".
