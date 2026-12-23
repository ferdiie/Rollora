import {
  addListener,
  Asset,
  AssetField,
  getPermissionsAsync,
  MediaType,
  type PermissionResponse,
  presentPermissionsPicker,
  Query,
  requestPermissionsAsync,
} from 'expo-media-library';

import type { Photo } from '@/types/photo';

/** The only file that talks to the iPhone photo library. */

export type PhotoAccess = 'undetermined' | 'denied' | 'limited' | 'all';

function toAccess({ status, granted, accessPrivileges }: PermissionResponse): PhotoAccess {
  if (granted) return accessPrivileges === 'limited' ? 'limited' : 'all';
  return status === 'undetermined' ? 'undetermined' : 'denied';
}

export async function getAccess(): Promise<PhotoAccess> {
  return toAccess(await getPermissionsAsync());
}

/** Shows the iOS prompt if the user has not answered it yet. */
export async function requestAccess(): Promise<PhotoAccess> {
  return toAccess(await requestPermissionsAsync());
}

/** Every image the app may see, oldest first. Undated photos come last. */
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

/** Lets someone with limited access choose which photos the app may see. */
export async function openLimitedPicker(): Promise<void> {
  await presentPermissionsPicker(['photo']);
}

/** iOS reports a declined prompt as an error. This is its code, PHPhotosError.userCancelled. */
const USER_CANCELLED = /PHPhotosErrorDomain\D*3072(?!\d)/;

/**
 * Deletes photos with one request, which iOS asks the user to approve.
 * This is the only place in the app that can delete, and only deletionService may call it.
 */
export async function deletePhotos(ids: string[]): Promise<'done' | 'cancelled'> {
  if (ids.length === 0) throw new Error('No photos to delete');
  try {
    await Asset.delete(ids.map((id) => new Asset(id)));
    return 'done';
  } catch (error) {
    if (error instanceof Error && USER_CANCELLED.test(error.message)) return 'cancelled';
    throw error;
  }
}

/**
 * Calls the listener when the library changes, and returns a function that stops it.
 * Listening reads the library, so call this only once access has been granted.
 */
export function onLibraryChange(listener: () => void): () => void {
  const subscription = addListener(() => listener());
  return () => subscription.remove();
}
