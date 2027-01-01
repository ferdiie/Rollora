import type { deviceText as otherPhones } from './deviceText';

/** The website's Install section, which shows the newest version. */
export const updatesUrl = 'https://ferdiie.github.io/Rollora/#get';

/** Google Photos shows Android's trash. A phone maker's gallery may only show what it deleted itself. */
export const deviceText: typeof otherPhones = {
  settings: 'Phone Settings',
  openSettings: 'Open phone Settings',
  accessSteps: ['Tap the button below.', 'Tap Permissions.', 'Allow access to all photos, then come back.'],
  restart: 'Restart your phone.',
  freeSpace: 'Check for free space in Settings > Storage.',
  lowStorage: 'Your phone may be low on storage. Check in Settings > Storage.',

  photoFailed: 'The file may be damaged, or no longer on your phone. Try again.',

  inTrash: 'Still in your photos until you empty the trash. Tap the heart to keep one.',
  deleteBody: (count) => `${count === 1 ? "It'll" : "They'll"} move to your phone's trash.`,
  deleteDetails: [
    "You can usually restore them for 30 days, from Trash in Google Photos. Your phone's gallery may not show them. After that, they're deleted for good.",
    'Using Google Photos or another backup? Its copy may be removed too. Check there first if you need it.',
  ],
  deleteDeclined: "You didn't allow it, so your photos are still in Rollora's trash.",
  deleteFailed: "Your phone couldn't finish the request. Your photos are still in Rollora's trash.",
  deleteFailedAdvice: 'Try again. If it keeps failing, restart your phone or keep a few and delete a smaller batch.',
  deleteUnverified: "Your phone accepted the request, but Rollora couldn't confirm the result.",
  deleteUnverifiedAdvice: "Look in Trash in Google Photos before you try again. Your phone's gallery may not show them.",
  recover:
    "Want one back? Look in Trash in Google Photos, usually within 30 days. Your phone's gallery may not show it.",

  privacy:
    'Rollora never uploads your photos. No account, no server. It saves only your choices, your settings, and the photo IDs it needs to remember them.',
  cloudTitle: 'Backups and deleting',
  cloud: [
    "Swiping never deletes anything. Photos move to your phone's trash only after you empty Rollora's trash and confirm.",
    "You can usually restore them for 30 days, from Trash in Google Photos. Your phone's gallery may not show them.",
    'Using Google Photos or another backup? Its copy may be removed too. Check there first if you need it.',
    "Photos that are only in the cloud don't appear in Rollora.",
  ],
};
