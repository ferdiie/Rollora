import {
  addListener,
  AssetField,
  getPermissionsAsync,
  MediaType,
  type PermissionResponse,
  presentPermissionsPicker,
  Query,
  requestPermissionsAsync,
} from 'expo-media-library';

import type { Photo } from '@/types/photo';

import { trash } from '../../modules/photo-trash';

/**
 * The only file that talks to an Android phone's photo library. It mirrors photoService.ts, except
 * that photos move to Android's trash, because expo-media-library can only delete them for good.
 */

export type PhotoAccess = 'undetermined' | 'denied' | 'limited' | 'all';

/** Without this, Android would also ask for videos and audio. */
const PHOTOS_ONLY: ['photo'] = ['photo'];

function toAccess({ status, granted, accessPrivileges }: PermissionResponse): PhotoAccess {
  if (granted) return accessPrivileges === 'limited' ? 'limited' : 'all';
  return status === 'undetermined' ? 'undetermined' : 'denied';
}

export async function getAccess(): Promise<PhotoAccess> {
  return toAccess(await getPermissionsAsync(false, PHOTOS_ONLY));
}

/** Shows Android's prompt if the user has not answered it yet. */
export async function requestAccess(): Promise<PhotoAccess> {
  return toAccess(await requestPermissionsAsync(false, PHOTOS_ONLY));
}

/** Every image the app may see, oldest first. Undated photos come last. Android leaves out trashed ones. */
export async function loadPhotos(): Promise<Photo[]> {
  const assets = await new Query().eq(AssetField.MEDIA_TYPE, MediaType.IMAGE).exeForMetadata();
  return assets
    .map(({ id, width, height, creationTime }) => ({
      id,
      width: width ?? 0,
      height: height ?? 0,
      createdAt: creationTime,
    }))
    .sort(oldestFirst);
}

function oldestFirst(a: Photo, b: Photo): number {
  const aTime = a.createdAt ?? Infinity;
  const bTime = b.createdAt ?? Infinity;
  if (aTime !== bTime) return aTime < bTime ? -1 : 1;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

/** Lets someone with limited access choose which photos the app may see. Android 14 and newer. */
export async function openLimitedPicker(): Promise<void> {
  await presentPermissionsPicker(PHOTOS_ONLY);
}

/** Android refuses a request with more photos than this. */
const MOST_PER_REQUEST = 2000;

/**
 * Moves photos to Android's trash with one request, which Android asks the user to approve.
 * Photos beyond the limit stay where they are, and deletionService reports them as remaining.
 * Only deletionService may call this.
 */
export async function deletePhotos(ids: string[]): Promise<'done' | 'cancelled'> {
  if (ids.length === 0) throw new Error('No photos to delete');
  return (await trash(ids.slice(0, MOST_PER_REQUEST))) ? 'done' : 'cancelled';
}

/**
 * Calls the listener when the library changes, and returns a function that stops it.
 * Listening reads the library, so call this only once access has been granted.
 */
export function onLibraryChange(listener: () => void): () => void {
  const subscription = addListener(() => listener());
  return () => subscription.remove();
}
