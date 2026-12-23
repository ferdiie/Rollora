# Phase 1: Project Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** A clean SwipeClean app that opens in Expo Go, follows the iPhone's appearance, and navigates between six placeholder screens.

**Architecture:** Expo Router stack under `src/app`. Theme values live in `src/constants` and reach components through `useTheme()`. One temporary `PlaceholderScreen` component backs all routes until Phase 2.

**Tech Stack:** Expo SDK 58, TypeScript, Expo Router, Jest with `jest-expo`, React Native Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-23-swipeclean-mvp-design.md`

## Global Constraints

- Project path: `C:\dev\swipeclean`. App name: `SwipeClean`. Slug: `swipeclean`.
- iOS only. Install packages with `npx expo install`.
- No photo access, swiping, or deletion. `expo-media-library` is added in Phase 4.
- `#9CA3AF` is never used for text on light backgrounds.
- Do not set a bundle identifier. The owner chooses it before the first development build.

## Review Focus

- iPhone appearance is unknown: use the light theme.
- Text on every background and surface: contrast of at least 4.5:1 in both themes.
- White label on the primary button: contrast of at least 4.5:1.
- Unknown link: Expo Router's built-in not-found screen, no crash.
- Large text sizes: placeholder screens scroll instead of clipping.

### Task 1: Project skeleton

**Files:** Create the project from `default@sdk-58`. Modify `app.json` and `package.json`. Remove demo components, hooks, styles, images, and `scripts/reset-project.js`. Copy both design documents into `docs/superpowers/`.

- [ ] Create the project and confirm that git is initialized.
- [ ] Set name, slug, and scheme. Set `platforms` to `["ios"]`, and remove Android and web settings.
- [ ] Remove demo code and any direct dependency nothing needs. Restore a package if `expo-doctor` requires it.
- [ ] Add `jest-expo`, `jest`, `@types/jest`, and `@testing-library/react-native`, plus `test` and `typecheck` scripts.

### Task 2: Theme

**Files:** Create `src/constants/colors.ts`, `src/constants/theme.ts`, `src/hooks/useTheme.ts`. Test: `src/constants/__tests__/theme.test.ts`.

**Produces:**
- `palette`, with the PRD's eight hex values
- `lightTheme: Theme`, `darkTheme: Theme`, `getTheme(scheme): Theme`
- `spacing`, `radius`, `typography`
- `useTheme(): Theme`

- [ ] Write tests: PRD hex values are exact; `getTheme` returns dark only for `'dark'`; text and secondary text reach 4.5:1 on background and surface in both themes; `onPrimary` reaches 4.5:1 on `primary`.
- [ ] Run them and see them fail, implement, then see them pass.

### Task 3: Routes

**Files:** Create `src/components/PlaceholderScreen.tsx`, `src/app/_layout.tsx`, and `index`, `review`, `preview`, `deletion-queue`, `summary`, `settings` under `src/app`. Test: `src/__tests__/navigation.test.tsx`.

**Consumes:** `useTheme()`, `spacing`, `radius`, `typography`.

**Produces:** `PlaceholderScreen({ title, description, links })`, where `links` is `{ label: string; href: Href; dismiss?: boolean }[]`.

Links follow the PRD's navigation: Home to Review and Settings; Review to Preview, Deletion Queue, and Home; Deletion Queue to Summary and Home; Summary to Home.

- [ ] Write tests: each of the six paths renders its title; Home → Review → Deletion Queue → Summary → Home works by pressing links.
- [ ] Run them and see them fail, implement, then see them pass.

### Task 4: Verify

- [ ] `npm test`, `npm run typecheck`, and `npx expo-doctor` pass.
- [ ] `npx expo export --platform ios` bundles without errors. Delete the output.
- [ ] Commit.
- [ ] The owner opens the app in Expo Go and checks navigation and light and dark mode.
