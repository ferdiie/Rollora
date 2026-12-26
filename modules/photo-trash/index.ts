import { requireNativeModule } from 'expo';

interface PhotoTrashModule {
  trash: (uris: string[]) => Promise<boolean>;
}

/**
 * Shows Android's question about moving these photos to its trash, where they can be restored.
 * Returns false if the user declines. Android accepts up to 2,000 photos at a time.
 */
export function trash(uris: string[]): Promise<boolean> {
  return requireNativeModule<PhotoTrashModule>('PhotoTrash').trash(uris);
}
