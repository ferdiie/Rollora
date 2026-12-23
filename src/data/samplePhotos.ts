import type { Photo } from '@/types/photo';

const DAY = 24 * 60 * 60 * 1000;
const FIRST = new Date(2024, 2, 4, 12).getTime();

const images: [source: number, width: number, height: number][] = [
  [require('../../assets/sample/01.png'), 450, 600],
  [require('../../assets/sample/02.png'), 600, 450],
  [require('../../assets/sample/03.png'), 500, 500],
  [require('../../assets/sample/04.png'), 1200, 300],
  [require('../../assets/sample/05.png'), 337, 600],
  [require('../../assets/sample/06.png'), 600, 400],
  [require('../../assets/sample/07.png'), 450, 600],
  [require('../../assets/sample/08.png'), 500, 500],
  [require('../../assets/sample/09.png'), 300, 650],
  [require('../../assets/sample/10.png'), 600, 450],
  [require('../../assets/sample/11.png'), 450, 600],
  [require('../../assets/sample/12.png'), 600, 337],
];

/** Stand-ins until Phase 4 loads the real library. The third has no date on purpose. */
export const samplePhotos: Photo[] = images.map(([source, width, height], index) => ({
  id: `sample-${index + 1}`,
  source,
  width,
  height,
  createdAt: index === 2 ? null : FIRST + index * 9 * DAY,
}));
