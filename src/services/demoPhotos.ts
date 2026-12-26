import type { Photo } from '@/types/photo';

/** The demo website's pictures. The iPhone app doesn't use this file, so it doesn't contain them. */

const DAY_MS = 86_400_000;

/** On the web, a picture is an object with its address. */
const PICTURES: { image: { uri: string }; daysAgo: number }[] = [
  { image: require('../../assets/demo/beach.jpg'), daysAgo: 702 },
  { image: require('../../assets/demo/beach-blurry.jpg'), daysAgo: 701.99 },
  { image: require('../../assets/demo/receipt.jpg'), daysAgo: 540 },
  { image: require('../../assets/demo/coffee.jpg'), daysAgo: 398 },
  { image: require('../../assets/demo/coffee-again.jpg'), daysAgo: 397.99 },
  { image: require('../../assets/demo/parking.jpg'), daysAgo: 251 },
  { image: require('../../assets/demo/map.jpg'), daysAgo: 120 },
  { image: require('../../assets/demo/plant.jpg'), daysAgo: 23 },
];

/** Oldest first. The ID is the picture's address, because the app displays photos by ID. */
export function createDemoPhotos(): Photo[] {
  const now = Date.now();
  return PICTURES.map(({ image, daysAgo }) => ({
    id: image.uri,
    width: 720,
    height: 960,
    createdAt: now - daysAgo * DAY_MS,
  }));
}
