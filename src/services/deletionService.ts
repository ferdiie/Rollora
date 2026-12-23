import { deletePhotos, getAccess, loadPhotos } from './photoService';

export type DeletionResult =
  /** `remaining` photos were requested but are still in the library. */
  | { status: 'deleted'; deletedIds: string[]; remaining: number }
  /** The user declined the iOS prompt. */
  | { status: 'cancelled' }
  /** Nothing was deleted because of an error. */
  | { status: 'failed' }
  /** None of the photos can be accessed any more. */
  | { status: 'unavailable' }
  /** iOS reported success, but the library could not be checked. */
  | { status: 'unverified' };

async function readLibrary() {
  const access = await getAccess();
  if (access !== 'all' && access !== 'limited') throw new Error('No photo access');
  const photos = await loadPhotos();
  return { access, ids: new Set(photos.map(({ id }) => id)) };
}

/**
 * Asks iOS to delete these photos, then checks the library to see what really happened.
 * Call this only from the deletion queue's confirmation button.
 */
export async function deleteMarkedPhotos(photoIds: string[]): Promise<DeletionResult> {
  let access: string;
  let requested: string[];
  try {
    const before = await readLibrary();
    access = before.access;
    requested = photoIds.filter((id) => before.ids.has(id));
    if (requested.length === 0) return { status: 'unavailable' };
    if ((await deletePhotos(requested)) === 'cancelled') return { status: 'cancelled' };
  } catch {
    return { status: 'failed' };
  }

  try {
    const after = await readLibrary();
    // With different access, a missing photo may only be hidden.
    if (after.access !== access) return { status: 'unverified' };
    const deletedIds = requested.filter((id) => !after.ids.has(id));
    if (deletedIds.length === 0) return { status: 'failed' };
    return { status: 'deleted', deletedIds, remaining: requested.length - deletedIds.length };
  } catch {
    return { status: 'unverified' };
  }
}
