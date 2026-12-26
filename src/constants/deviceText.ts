/** Where to find new versions, or null where a store updates the app. */
export const updatesUrl: string | null = null;

/** Every text that names the phone, its own apps or its cloud. deviceText.android.ts has Android's. */
export const deviceText = {
  settings: 'iPhone Settings',
  openSettings: 'Open iPhone Settings',
  accessSteps: ['Tap the button below.', 'Tap Photos.', 'Choose Full Access, then come back.'],
  restart: 'Restart your iPhone.',
  freeSpace: 'Check for free space in Settings > General > iPhone Storage.',
  lowStorage: 'Your iPhone may be low on storage. Check in Settings > General > iPhone Storage.',

  photoFailed: 'It may still be in iCloud. Check your internet connection, then try again.',

  inTrash: 'Still on your iPhone until you empty the trash. Tap the heart to keep one.',
  deleteBody: (count: number) => `${count === 1 ? "It'll" : "They'll"} be removed from your photo library.`,
  deleteDetails: [
    "Using iCloud Photos? They're also deleted from iCloud and all your devices. iCloud doesn't keep a separate copy.",
    'You can usually recover them for 30 days from Recently Deleted in the Photos app.',
    'If a photo is part of a burst, the whole burst is deleted.',
  ],
  deleteDeclined: "You tapped Don't Allow, so your photos are still in the trash.",
  deleteFailed: "Your iPhone couldn't finish the request. Your photos are still in the trash.",
  deleteFailedAdvice:
    'Try again. If it keeps failing, restart your iPhone or keep a few and delete a smaller batch.',
  deleteUnverified: "Your iPhone accepted the request, but Rollora couldn't confirm the result.",
  deleteUnverifiedAdvice: 'Open Photos and look in Recently Deleted before you try again.',
  recover: 'Want one back? Look in Recently Deleted in the Photos app. iPhone usually keeps photos there for 30 days.',

  privacy:
    'Rollora never uploads your photos. No account, no server. It saves only your choices, your settings, and the photo IDs it needs to remember them. Photos in iCloud are downloaded by your iPhone when you view them.',
  cloudTitle: 'iCloud and deleting',
  cloud: [
    'Swiping never deletes anything. Photos are deleted only after you empty the trash and confirm.',
    'With iCloud Photos on, deleting a photo here also deletes it from iCloud and your other devices. To keep a photo, save a copy somewhere else first.',
    "To check if it's on, open the iPhone's Settings, tap your name, then iCloud, then Photos.",
    'In an iCloud Shared Photo Library, only the person who added a photo can recover it.',
  ],
};
