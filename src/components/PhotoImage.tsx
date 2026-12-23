import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { ActivityIndicator, type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { spacing, typography } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import type { Photo } from '@/types/photo';

import { AppButton } from './AppButton';
import { IconButton } from './IconButton';

/** An iCloud photo that can't download may never report an error, so stop waiting after this long. */
const STALLED_AFTER_MS = 15_000;

interface PhotoImageProps {
  photo: Photo;
  contentFit: 'contain' | 'cover';
  /** Show only a retry icon on failure, for small grid tiles. */
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function PhotoImage({ photo, contentFit, compact = false, style }: PhotoImageProps) {
  const [attempt, setAttempt] = useState(0);

  return (
    <View style={[styles.container, style]}>
      <PhotoLoader
        key={`${photo.id}:${attempt}`}
        photo={photo}
        contentFit={contentFit}
        compact={compact}
        onRetry={() => setAttempt(attempt + 1)}
      />
    </View>
  );
}

interface PhotoLoaderProps extends Pick<PhotoImageProps, 'photo' | 'contentFit' | 'compact'> {
  onRetry: () => void;
}

function PhotoLoader({ photo, contentFit, compact, onRetry }: PhotoLoaderProps) {
  const { colors } = useTheme();
  const [status, setStatus] = useState<'loading' | 'loaded' | 'failed'>('loading');
  const [progressCount, setProgressCount] = useState(0);

  useEffect(() => {
    if (status !== 'loading') return;
    const timer = setTimeout(() => setStatus('failed'), STALLED_AFTER_MS);
    return () => clearTimeout(timer);
  }, [status, progressCount]);

  if (status === 'failed') {
    return compact ? (
      <View style={styles.message}>
        <IconButton symbol="arrow.clockwise" label="Try Again" onPress={onRetry} />
      </View>
    ) : (
      <View style={styles.message}>
        <Text style={[typography.body, styles.text, { color: colors.text }]}>
          Unable to load this photo.
        </Text>
        <AppButton label="Try Again" variant="secondary" onPress={onRetry} />
      </View>
    );
  }

  return (
    <>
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
      {status === 'loading' && (
        <View style={styles.message} pointerEvents="none">
          <ActivityIndicator accessibilityLabel="Loading photo" color={colors.textSecondary} />
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  container: { overflow: 'hidden' },
  message: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  text: { textAlign: 'center' },
});
