import { Image } from 'expo-image';
import { type ReactNode, useEffect, useState } from 'react';
import { ActivityIndicator, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';

import { useTheme } from '@/hooks/useTheme';
import type { Photo } from '@/types/photo';

/** An iCloud photo that can't download may never report an error, so stop waiting after this long. */
const STALLED_AFTER_MS = 15_000;
const PREVIEW_SCALE = 3;

interface PhotoImageProps {
  photo: Photo;
  contentFit: 'contain' | 'cover';
  /**
   * Starts with a small version, which appears much sooner. `only` leaves it at that, for photos
   * that are just passing by.
   */
  preview?: 'first' | 'only';
  /** Shown instead of the photo when it can't load. */
  renderFailure: (retry: () => void) => ReactNode;
  /** Drawn over the photo, unless it failed. */
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function PhotoImage({ photo, style, ...props }: PhotoImageProps) {
  const [attempt, setAttempt] = useState(0);

  return (
    <View style={[styles.container, style]}>
      <PhotoLoader key={`${photo.id}:${attempt}`} photo={photo} onRetry={() => setAttempt(attempt + 1)} {...props} />
    </View>
  );
}

interface PhotoLoaderProps extends Omit<PhotoImageProps, 'style'> {
  onRetry: () => void;
}

function PhotoLoader({ photo, contentFit, preview, renderFailure, children, onRetry }: PhotoLoaderProps) {
  const { colors } = useTheme();
  const [status, setStatus] = useState<'loading' | 'loaded' | 'failed'>('loading');
  const [progressCount, setProgressCount] = useState(0);
  const [previewed, setPreviewed] = useState(false);
  const passing = preview === 'only';

  useEffect(() => {
    if (status !== 'loading' || passing) return;
    const timer = setTimeout(() => setStatus('failed'), STALLED_AFTER_MS);
    return () => clearTimeout(timer);
  }, [status, progressCount, passing]);

  if (status === 'failed') return renderFailure(onRetry);

  return (
    <>
      {preview && (
        <Image
          source={{ uri: photo.id }}
          recyclingKey={photo.id}
          cachePolicy="memory"
          contentFit={contentFit}
          style={styles.preview}
          onLoad={() => setPreviewed(true)}
        />
      )}
      {!passing && (
        <Image
          source={{ uri: photo.id }}
          recyclingKey={photo.id}
          // The default would save copies of the user's photos to disk.
          cachePolicy="memory"
          contentFit={contentFit}
          style={StyleSheet.absoluteFill}
          onLoad={() => setStatus('loaded')}
          onError={() => setStatus('failed')}
          onProgress={() => setProgressCount((count) => count + 1)}
        />
      )}
      {status === 'loading' && !previewed && (
        <View style={styles.spinner} pointerEvents="none">
          <ActivityIndicator accessibilityLabel="Loading photo" color={colors.textSecondary} />
        </View>
      )}
      {children}
    </>
  );
}

const styles = StyleSheet.create({
  container: { overflow: 'hidden' },
  // Loaded at a third of the size, then drawn at full size.
  preview: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: `${100 / PREVIEW_SCALE}%`,
    height: `${100 / PREVIEW_SCALE}%`,
    transformOrigin: 'top left',
    transform: [{ scale: PREVIEW_SCALE }],
  },
  spinner: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
});
