import { renderRouter, screen } from 'expo-router/testing-library';

import type { LibraryState } from '@/types/library';

let mockState: LibraryState;

jest.mock('expo-image', () => jest.requireActual('@/testing/mockImage'));
jest.mock('@/services/reviewService', () => jest.requireActual('@/testing/mockReviewService'));
jest.mock('@/state/PhotoLibraryProvider', () => ({
  PhotoLibraryProvider: ({ children }: { children: React.ReactNode }) => children,
  usePhotoLibrary: () => ({ state: mockState }),
}));

test.each(['/review', '/preview?id=sample-1&from=review'])(
  '%s returns Home when photos are not available',
  async (initialUrl) => {
    mockState = { status: 'denied' };
    await renderRouter('./src/app', { initialUrl });
    expect(screen).toHavePathname('/');
    expect(screen.getByText('Photo access is required to review your gallery.')).toBeTruthy();
  }
);
