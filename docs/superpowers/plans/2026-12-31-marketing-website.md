# Marketing Website Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Turn the small demo page into a professional website that makes people want Rollora, answers their worries, and helps them install it.

**Audience:** Phone users in the Philippines with a full camera roll. Most arrive on a phone, from Facebook, Instagram or Messenger, often on mobile data.

**The page's one job:** get someone to install Rollora. Until the download is ready, get them to try the demo.

**Tech Stack:** Plain HTML and CSS with a little JavaScript, published by the existing GitHub Pages workflow. No framework, tracking, cookies or server.

**Spec:** [SwipeClean MVP design](../specs/2026-12-23-swipeclean-mvp-design.md) for what the app does. The owner's posters set the look and tone.

## The Idea

**The website works like the app.** The top of the page is a real stack of photos to swipe. Each one you keep lands in a grid beside the headline, "Keepers only." After six photos, the visitor has cleaned a tiny camera roll and understands Rollora without reading.

This is the page's one bold element. The rest stays calm.

## Design Direction

| Part | Choice |
|---|---|
| Colors | Sage `#52705F`, ink `#17181C`, white `#FFFFFF`, mist `#EEEFF3`, mint `#A9C7B5` in dark mode |
| Type | Nunito Black for large, tight headlines, Nunito Medium for reading. The same as the app and posters |
| Shapes | Tilted photo cards with white borders, round Trash, Undo and Keep buttons, and the tilted "Keep" stamp |
| Layout | Left-aligned. Whole sections in sage, ink or white, instead of rows of identical boxes |
| Motion | The swiping responds to the visitor. Nothing else moves by itself except one short hint on the first card |
| Voice | Short and plain, like the posters. No hype |

## The Page

```
┌───────────────────────────────────────────┐
│ Rollora     How it works  Questions  [Get]│  sage
│                                           │
│ Keepers            ┌────────┐             │
│ only.              │ photo  │  ▫ ▫ kept   │
│ Swipe through your │ swipe  │  ▫ ▫        │
│ camera roll…       └────────┘             │
│ [Get Rollora]       🗑  ↶  ♥               │
├───────────────────────────────────────────┤
│ Blurry. Tilted. Oops.      (messy photos) │  ink
├───────────────────────────────────────────┤
│ How it works   1 Swipe  2 Check  3 Empty  │  white
├───────────────────────────────────────────┤
│ You only need this one.   (compare row)   │  sage
├───────────────────────────────────────────┤
│ Your photos stay yours.                   │  white
├───────────────────────────────────────────┤
│ Try the whole app         (phone demo)    │  mist
├───────────────────────────────────────────┤
│ Get Rollora      Android  |  iPhone       │  sage
├───────────────────────────────────────────┤
│ Questions                                 │  white
│ Privacy   Report a problem   GitHub       │
└───────────────────────────────────────────┘
```

| Section | What it says | Proof shown |
|---|---|---|
| **Keepers only.** | Swipe through your camera roll. Keep the good ones, trash the rest. | The swipe stack |
| **Blurry. Tilted. Oops.** | The problem: duplicates, screenshots, receipts and accidents pile up | A messy pile of photos |
| **How it works** | 1. Swipe right to keep, left to trash. 2. Check your trash. 3. Empty it when you're sure. | Real app screens |
| **You only need this one.** | Hold a photo to compare it with the ones around it | A small working Compare row |
| **Your photos stay yours.** | No account, no uploads, no ads or tracking. Nothing is deleted until you confirm twice. Usually restorable for 30 days. | Plain facts, each true today |
| **Try the whole app** | A demo with sample photos. It can't see yours. | The existing demo |
| **Get Rollora** | Android: download, version, file size, Android 11 or newer, install steps. iPhone: not available yet. | The real download |
| **Questions** | See below | |

**Questions to answer:** Is it free? Does it upload my photos? Can I get a photo back? Why does Android show a warning? Is it on Google Play? When is the iPhone version coming? Will it free up space? How do I update it? What if I use Google Photos backup?

**Extra pages:** a Privacy page in plain words, and a matching "page not found" page.

## Global Constraints

- **Everything on the page is true.** No invented reviews, ratings, user numbers, awards or press logos. Real quotes from testers can be added later, with their permission.
- No App Store or Google Play badges, because Rollora isn't there.
- The Download button appears only once a GitHub Release has `rollora.apk`. Until then its place says "Android version coming soon", and the main button is "Try the demo". One switch in the build script controls this.
- Compare is shown only once it is in the released app.
- Every photo is one we have the right to publish. The files in `Claude outputs/` are never published.
- The first view loads under 700 KB on a phone. The demo loads only when asked for.
- Everything works with a keyboard and screen reader, without JavaScript except the swiping, in dark mode, and with reduced motion.
- Works from 320 pixels wide up to large screens.

## Review Focus

- Scrolling down the page on a phone must not get stuck on the swipe stack.
- Someone inside Facebook's or Messenger's browser may not be able to download an APK. The page tells them to open it in Chrome.
- An iPhone visitor never gets a download that can't work.
- A slow connection shows text first, without the page jumping.
- The shared link shows a good picture and title on Facebook and Messenger.

---

### Task 1: Words and pictures

- [ ] Replace the sample pictures with real photos once the owner sends them. About 12: 6 for the swipe stack, 3 similar ones for Compare, and 3 or more for the messy pile. Record where each came from and its license in `website/images/SOURCES.md`.
- [x] Take real screenshots of the app with sample photos, never the owner's own library.
- [x] Write all the text in the page, including Questions and Privacy. (The owner still has to read and approve it.)

### Task 2: The page

**Files:** `website/index.html`, `website/style.css`, `scripts/build-site.mjs`

- [x] Build every section for phones first, then large screens, in light and dark.
- [x] Add the release switch, with tests for both states.
- [x] Shrink the photos and fonts, and give every picture a fixed size.

### Task 3: Swiping and comparing

**Files:** `website/stack.js`, `website/compare.js`

- [x] The stack: drag, the three buttons, and arrow keys. Kept photos land in the grid, and Undo brings one back.
- [x] The end: "3 kept, 3 in the trash. Nothing deleted yet." with a button to get Rollora and one to start again.
- [x] The Compare row: slide the small photos and the large one follows.

### Task 4: Getting it, privacy and sharing

**Files:** `website/privacy.html`, `website/404.html`, `website/share.png`, `website/sitemap.xml`

- [x] The download section, install steps, and different advice for iPhone, computers and in-app browsers.
- [x] The Privacy page, checked against what the code really does.
- [x] A new share picture, title, description and app details for Google.

### Task 5: Check and publish

- [x] Browser tests with touch, mouse and keyboard at 320, 390, 768 and 1440 pixels, in light and dark, plus speed and accessibility checks.
- [ ] Owner checks it on the iPhone and the Realme, including opening the link from Messenger.
- [ ] Commit when the owner approves, open a pull request and merge.

## Needed from the Owner

1. **Photos.** The poster photos fit well, but the original files and proof that we may use them are needed: the owner's own, or free ones such as from Unsplash. Without them, the page uses the demo's sample pictures, which look less real.
2. **A Facebook or Instagram page**, if there is one, so iPhone users can follow for news. Without one, the page only says that the iPhone version isn't available yet.

## Not in This Plan

A blog, email sign-ups, analytics, ads, a paid address such as rollora.app, and a Filipino version. Each can be added later.

## Approved changes: a stronger design and the Install pop-up

- [x] Install is the main button. On Android it downloads the APK and opens a pop-up with four illustrated steps. Messenger and Facebook, iPhones and computers each get their own advice.
- [x] Larger phones in How it works, a visual for Privacy, a stronger last section, and an Install bar on phones.
- [x] Build only for ARM phones, to make the APK smaller. `npm run site:preview` shows the page as it looks after the release.
- [ ] Compare the install steps with what the Realme really shows, and correct them.
- [ ] Owner builds the smaller APK, tests it on the Realme and backs up the signing key.
- [ ] Owner uploads it to GitHub Releases, then `website/release.json` turns Install on.

## Requested redesign, January 1, 2027

The owner asked for a page like tarsi.cloud and an Install pop-up like Pendoo's. This replaces the earlier layout.

- [x] Light page with white rounded sections: a tilted phone with swipeable photos, three reasons, a row of app pictures, three steps, privacy, the demo, questions, and a large Install section.
- [x] Install shows a warning with download and install instructions first. The APK downloads only after **Download anyway**.
- [x] No links to the source code. A test checks this. The APK itself still comes from GitHub Releases.
- [x] No invented ratings, awards, user numbers or reviews. Add reviews when testers send some and agree to have them published.
- [ ] Add a way to report problems once the owner chooses a public address or page.
