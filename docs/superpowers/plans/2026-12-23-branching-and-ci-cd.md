# Branching and CI/CD Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every change reaches `main` through a pull request that passed automatic checks, and a release goes from `main` to testers' iPhones without a Mac.

**Architecture:** GitHub hosts the code. GitHub Actions runs the checks (CI) and starts releases (CD). Expo's servers build and sign the app and send it to TestFlight. The app has no server, so there is nothing else to deploy.

**Spec:** `docs/superpowers/specs/2026-12-23-swipeclean-mvp-design.md`

## Global Constraints

- No passwords, tokens or signing keys in the repository. They live in GitHub secrets or Expo's credential storage.
- CI never changes code, and never runs `npm audit fix`.
- The app itself does not change in Part A, except for its new name, Rollora.
- Nothing is uploaded, and no paid service is started, without the owner's approval.

## Branching

One permanent branch, `main`, which is always ready to release. All other branches are short-lived.

| Branch | Use | Example |
|---|---|---|
| `main` | Finished, checked code | |
| `feature/...` | Something new | `feature/video-review` |
| `fix/...` | A bug fix | `fix/blank-card` |
| `chore/...` | Tooling and updates | `chore/ci` |

There is no `develop` branch. For one developer it means merging everything twice, with no added safety.

Everyday flow: branch from `main`, commit, push, open a pull request, wait for the checks, merge, delete the branch.

## Part A: Branching and CI (free, can start now)

### Task 1: Put the project on GitHub

- [ ] Check once more that no secrets or personal files would be uploaded. A first scan of all history found none, and commits use GitHub's private email address.
- [ ] Rename `master` to `main` on this computer.
- [ ] **Owner:** create an empty public GitHub repository. Done: `ferdiie/Rollora`.
- [ ] Connect it, then push `main` (Phase 1) and `phases-2-4`.

### Task 2: Add the CI workflow

**Files:** create `.github/workflows/ci.yml` and `.github/pull_request_template.md`, and update `README.md`.

The workflow runs on every pull request, and on every push to `main`. A newer push to the same pull request cancels the older run. It can only read the code. Node 24, the version used on this computer.

| Job | Steps | Required to merge |
|---|---|---|
| `checks` | `npm ci`, lint, type check, tests, iOS export | Yes |
| `doctor` | `npx expo-doctor` | No |

`doctor` is not required because it compares packages with Expo's latest releases. It can start failing on a day when nothing in this project changed.

The tests include the deletion safety test, so a pull request that adds an unapproved way to delete photos can't be merged.

- [ ] Test the same commands in a fresh copy of the project first, since CI starts without this computer's generated files.
- [ ] Commit to `phases-2-4` and push.

### Task 3: The first pull request

- [ ] **Owner:** open a pull request from `phases-2-4` to `main`. Both jobs should run.
- [ ] Fix anything that fails only on GitHub's Linux computers.

### Task 4: Protect `main`

- [ ] **Owner:** add a branch protection rule for `main`:
  - Require a pull request before merging, with **0** required approvals. GitHub doesn't let you approve your own pull request, so requiring 1 would block a solo developer.
  - Require the `checks` status check, and require branches to be up to date.
  - Turn on "Do not allow bypassing the above settings". Without it, the rule doesn't apply to the repository's owner.
  - Leave force pushes and deletions off.
- [ ] Merge the first pull request with a merge commit, which keeps the commit for each phase.
- [ ] Prove it works: open a pull request with a deliberately failing test, confirm that merging is blocked, then close it.

## Part B: CD to TestFlight (needs a paid Apple Developer account)

Builds are started by hand from GitHub's Actions tab, not on every merge. Expo's free plan lists up to 15 iOS builds, and not every merge needs a release.

### Task 5: First build by hand

- [ ] **Owner:** join the Apple Developer Program ($99 a year), and choose a bundle identifier. It can't be changed after the app is published.
- [ ] Add the identifier to `app.json`, and create `eas.json` with `preview` and `production` profiles. Expo tracks the build number and raises it for each build.
- [ ] Run the first build from this computer. Expo asks to create the signing certificate, which CI can't do.
- [ ] Set up the App Store Connect API key in Expo, and add the app's Apple ID number to `eas.json`.
- [ ] **Owner, on the iPhone:** check the icon, splash screen, photo permission message, and limited access.

### Task 6: Release workflow

**Files:** create `.github/workflows/release.yml`.

- [ ] **Owner:** add an Expo access token to GitHub as the secret `EXPO_TOKEN`.
- [ ] The workflow runs by hand, only from `main`. It repeats the CI checks, then asks Expo to build and send the app to TestFlight.
- [ ] Run it once and install the result from TestFlight.

### Task 7: Limited release, then the App Store

- [ ] Start with internal testers (up to 100, who must be members of the developer team), then external testers (up to 10,000, after Apple reviews the first build).
- [ ] Prepare the privacy policy, screenshots and description.
- [ ] **Owner:** submit to the App Store by hand. This step is not automated on purpose.
