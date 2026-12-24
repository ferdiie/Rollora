import type { Photo } from '@/types/photo';

import { createDemoPhotos } from './demoPhotos';

/**
 * Replaces the photo library on the demo website. It never sees the visitor's own photos, and
 * everything resets when the page is opened again.
 */

export type PhotoAccess = 'undetermined' | 'denied' | 'limited' | 'all';

let access: PhotoAccess = 'undetermined';
let photos = createDemoPhotos();

export async function getAccess(): Promise<PhotoAccess> {
  return access;
}

export async function requestAccess(): Promise<PhotoAccess> {
  access = 'all';
  return access;
}

export async function loadPhotos(): Promise<Photo[]> {
  return photos;
}

export async function openLimitedPicker(): Promise<void> {}

/** Takes sample pictures out of the list above. Nothing real is deleted. */
export async function deletePhotos(ids: string[]): Promise<'done' | 'cancelled'> {
  if (ids.length === 0) throw new Error('No photos to delete');
  photos = photos.filter(({ id }) => !ids.includes(id));
  return 'done';
}

export function onLibraryChange(_listener: () => void): () => void {
  return () => {};
}
