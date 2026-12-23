# Phase 7: Settings Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Working Appearance and Haptic Feedback settings that are remembered, and a clear Privacy section. This completes the MVP's features.

**Architecture:** `settingsService` stores two values. `settingsStore` holds them outside React and applies the appearance through React Native's `Appearance.setColorScheme`, so the existing `useTheme()` and iOS alerts follow it. `useHaptics()` is the only way screens trigger vibration.

**Tech Stack:** `expo-haptics` (new), the key-value store in `expo-sqlite` (already installed), Jest.

**Spec:** `docs/superpowers/specs/2026-12-23-swipeclean-mvp-design.md`, sections "Screens" and "Stored data"; PRD sections 3.4 and "Screen 06".

The PRD's completion summary, statistics, and Start Over were finished in Phases 5 and 6.

## Global Constraints

- Defaults: Appearance is System and Haptic Feedback is on.
- Only `settingsService.ts` imports `expo-sqlite/kv-store`, and only `useHaptics.ts` imports `expo-haptics`. Install with `npx expo install`.
- The deletion code and its safety test do not change.
- Not included: the app icon, splash image, npm vulnerabilities, and large-library tuning. These belong to Phase 8.

## Facts checked

- `Appearance.setColorScheme` accepts `'light'`, `'dark'`, and `'auto'`. `'auto'` follows the iPhone again. The change is app-wide and is not remembered by React Native, so the app must apply it at each launch.
- iOS ignores haptics in Low Power Mode and when System Haptics is off in iPhone Settings. Expo's page does not say whether Expo Go includes the package, so this is confirmed on the iPhone.
- `expo-media-library` does not say whether a photo is part of a burst. The app cannot label bursts.

## Review Focus

- Stored settings are missing, damaged, or unreadable: use the defaults, and still open the app (Task 1).
- Launching with Dark chosen on a light iPhone: no flash of the light theme inside the app (Task 1).
- System is chosen again after Dark: the app follows the iPhone at once (Task 1).
- Haptics fail or are unavailable: swiping still works, with no error shown (Task 2).
- A decision that was not saved: no vibration that suggests success (Task 2).

---

### Task 1: Appearance

**Files:**
- Create: `src/types/settings.ts`, `src/services/settingsService.ts`, `src/state/settingsStore.ts`, `src/hooks/useSettings.ts`, `src/components/OptionGroup.tsx`
- Modify: `src/app/_layout.tsx`, `src/app/settings.tsx`
- Test: `src/services/__tests__/settingsService.test.ts`, `src/state/__tests__/settingsStore.test.ts`, `src/__tests__/screens.test.tsx`

**Interfaces (produces):**

```ts
export type AppearanceSetting = 'system' | 'light' | 'dark';
export interface Settings { appearance: AppearanceSetting; haptics: boolean }

loadSettings(): Settings                      // never throws; defaults for anything unreadable
saveSettings(settings: Settings): void        // throws on failure
useSettings(): { settings: Settings; update(change: Partial<Settings>): void }
OptionGroup({ label, options: { value, label }[], value, onChange })   // radio buttons for VoiceOver
```

- [ ] Write failing tests:
  - Defaults are used for no value, invalid JSON, an unknown appearance, and a read error. One bad value does not reset the other.
  - Settings survive a relaunch.
  - A saved `dark` calls `setColorScheme('dark')` before the first screen renders. `system` calls `setColorScheme('auto')`.
  - `update` applies the change at once. If saving fails, it still applies and an alert says "Your setting wasn't saved" with "It will reset when you close the app."
  - Settings shows System, Light, and Dark with the current one selected. Choosing Dark changes the theme on that screen.
- [ ] Implement until they pass. Load and apply the settings when the store module is first imported by the root layout.

### Task 2: Haptic feedback

**Files:**
- Create: `src/hooks/useHaptics.ts`
- Modify: `src/app/review.tsx`, `preview.tsx`, `deletion-queue.tsx`, `settings.tsx`
- Test: `src/hooks/__tests__/useHaptics.test.tsx`, `src/__tests__/screens.test.tsx`, `deletion.test.tsx`

**Interfaces (produces):** `useHaptics(): { keep(): void; mark(): void; undo(): void; deleted(): void }`

| Moment | Feedback |
|---|---|
| Keep recorded | Light impact |
| Marked for deletion | Medium impact, so the two can be told apart without looking |
| Undo | Selection |
| Photos really deleted | Success notification |

- [ ] Write failing tests: each moment triggers its feedback once; nothing is triggered when Haptic Feedback is off, when a decision was not saved, or when a deletion was cancelled or failed; a rejected haptics call is ignored; the switch in Settings turns it off and on, and gives a light impact when turned on.
- [ ] Implement until they pass.

### Task 3: Privacy and About

**Files:**
- Modify: `src/app/settings.tsx`, `README.md`
- Test: `src/__tests__/screens.test.tsx`

Privacy text:

> SwipeClean never uploads your photos. There is no account, and the app has no server.
>
> It saves only your choices, your settings, and the photo IDs it needs to remember them. Start Over clears your choices.
>
> Photos stored in iCloud are downloaded by iOS when you view them.

The section also has an "Open iPhone Settings" button for changing photo access. The note "These settings will work in a later version." is removed.

- [ ] Write failing tests for the exact text and the button, then implement until they pass.

### Task 4: Phase 7 checkpoint

- [ ] Run the tests, type check, lint, expo-doctor, and an iOS export.
- [ ] **Owner, on the iPhone:**
  1. Choose Dark while the iPhone is in light mode. Every screen and alert should be dark. Close the app fully and reopen it: still dark.
  2. Choose System, then switch the iPhone's appearance. The app should follow.
  3. Turn off Low Power Mode. Swipe both ways and feel the difference, then turn Haptic Feedback off and check that it stops.
  4. Read the Privacy text and say if anything should change.
- [ ] Commit after the owner confirms.
