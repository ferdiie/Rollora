# Rollora

An iPhone app for cleaning a photo library one swipe at a time. Runs entirely on the device.

## Run it on an iPhone

1. Install Expo Go from the App Store.
2. Run `npx expo login` here, and sign in to the same Expo account in Expo Go.
3. Connect both devices to the same Wi-Fi network.
4. Run `npx expo start` and scan the QR code with the Camera app.

If the phone cannot connect, try `npx expo start --tunnel`.

## Demo website

https://ferdiie.github.io/Rollora/ runs the app's real screens with sample photos. Every merge to `main` publishes it.

    npm run site
    npm run site:serve

The first line builds the website. The second shows it on this computer and on phones on the same Wi-Fi.

The website's own code is in `website/`, `assets/demo` and the files ending in `.web.ts` or `.web.tsx`. The iPhone app doesn't include any of it.

## Checks

    npm run lint
    npm run typecheck
    npm test
    npx expo-doctor

GitHub runs these on every pull request, and also checks that the iOS app can be bundled.

## Making a change

`main` is always ready to release, and changes reach it only through pull requests.

1. Start from the latest version: `git switch main`, then `git pull`.
2. Create a branch: `git switch -c feature/short-name`. Use `fix/` for bug fixes and `chore/` for tooling.
3. Commit, then run `git push -u origin HEAD` and open a pull request on GitHub.
4. Merge when the `checks` job passes, then delete the branch.

The design and phase plans are in `docs/superpowers`.
