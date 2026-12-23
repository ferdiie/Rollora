import type { Photo } from './photo';

export type LibraryState =
  | { status: 'loading' }
  | { status: 'needs-permission' }
  | { status: 'denied' }
  | { status: 'error' }
  | { status: 'ready'; access: 'all' | 'limited'; photos: Photo[] };
