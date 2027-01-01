# Rollora

An iPhone and Android app for cleaning a photo library one swipe at a time. Runs entirely on the device.

## Run it on an iPhone

1. Install Expo Go from the App Store.
2. Run `npx expo login` here, and sign in to the same Expo account in Expo Go.
3. Connect both devices to the same Wi-Fi network.
4. Run `npx expo start --go` and scan the QR code with the Camera app.

If the phone cannot connect, try `npx expo start --go --tunnel`.

## Run it on Android

Expo Go can't open the photo library on Android, so the phone needs a test version of Rollora. It works on Android 11 and newer.

1. Build it with `npx eas-cli@latest build --platform android --profile development`. Expo builds it online.
2. Open the link on the phone and install the app.
3. Connect both devices to the same Wi-Fi network, run `npx expo start`, and open the app.

Build again only after changing `app.json`, `modules/` or a package with native code.

### Release a new version

1. Raise `version` in `app.json` and merge it to `main`.
2. Build with `npx eas-cli@latest build --platform android --profile production`, then download the APK and name it `rollora.apk`.
3. Install that file over the old version on a phone. Check that choices are still there, and delete and restore a photo.
4. Create a GitHub Release tagged with the version, such as `v1.0.1`, and attach `rollora.apk`. The website always downloads the newest release, and the app's **Check for updates** opens the website.
5. Put the version and the file's size in `website/release.json`, such as `"android": { "version": "1.0.1", "size": "60 MB" }`, and merge it. For the first release, this is what shows the download. Set `compare` to `true` once the released app has Compare.

Every version must be signed with the same key, or people can't update. Expo keeps it, and `npx eas-cli@latest credentials` downloads a backup. Never commit it.

People install it with the steps in [Installing Rollora on Android](docs/android-install.md).

The Android code is in `modules/photo-trash` and the files ending in `.android.ts` or `.android.tsx`.

## Website

https://rollora-app.vercel.app/ presents Rollora, and has a demo that runs the app's real screens with sample photos. Every merge to `main` publishes it on Vercel, with the settings in `vercel.json`. Pull requests get a preview.

https://ferdiie.github.io/Rollora/ is the older address. `website-old-address/` forwards it to the new one. It has to stay, because **Check for updates** in version 1.0.0 opens it.

    npm run site
    npm run site:serve

The first line builds the website. The second shows it on this computer and on phones on the same Wi-Fi. To see the Install button and its pop-up before there is a release, use `npm run site:preview` instead of the first line.

The pages are in `website/`, and the demo's own code is in `assets/demo` and the files ending in `.web.ts` or `.web.tsx`. The iPhone app doesn't include any of it.

## Checks

    npm run lint
    npm run typecheck
    npm test
    npx expo-doctor

GitHub runs these on every pull request, and also checks that the iPhone app, the Android app and the website can be bundled.

## Making a change

`main` is always ready to release, and changes reach it only through pull requests.

1. Start from the latest version: `git switch main`, then `git pull`.
2. Create a branch: `git switch -c feature/short-name`. Use `fix/` for bug fixes and `chore/` for tooling.
3. Commit, then run `git push -u origin HEAD` and open a pull request on GitHub.
4. Merge when the `checks` job passes, then delete the branch.

The design and phase plans are in `docs/superpowers`.
