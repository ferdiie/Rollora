import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { palette } from '@/constants/colors';
import { deviceText } from '@/constants/deviceText';
import { radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import type { Photo } from '@/types/photo';
import { formatAge, formatDate } from '@/utils/format';

import { AppText } from './AppText';
import { CircleButton } from './CircleButton';
import { MessageContent } from './MessageCard';
import { PhotoImage } from './PhotoImage';

/** Darkens the bottom of the photo so the date is readable. */
function Shade() {
  return (
    <View style={styles.shade} pointerEvents="none">
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id="shade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#000000" stopOpacity="0" />
            <Stop offset="0.55" stopColor="#000000" stopOpacity="0.45" />
            <Stop offset="1" stopColor="#000000" stopOpacity="0.72" />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#shade)" />
      </Svg>
    </View>
  );
}

interface PhotoCardProps {
  photo: Photo;
  /** Shows how old the photo is. Off for the photo waiting underneath, whose text would show beside the current one's. */
  caption?: boolean;
  onOpen?: () => void;
  onCompare?: () => void;
}

export function PhotoCard({ photo, caption = true, onOpen, onCompare }: PhotoCardProps) {
  const { colors } = useTheme();
  // Filling the card would cut off the sides of a wide photo, so show it whole instead.
  const wide = photo.width > photo.height;
  const color = wide ? colors.text : palette.white;
  const button = {
    size: 40,
    iconSize: 20,
    color,
    backgroundColor: wide ? colors.control : 'rgba(255, 255, 255, 0.28)',
  };
  const age = photo.createdAt === null ? null : formatAge(photo.createdAt);

  return (
    <View style={[styles.card, { backgroundColor: colors.card }]}>
      <PhotoImage
        photo={photo}
        contentFit={wide ? 'contain' : 'cover'}
        style={styles.fill}
        renderFailure={(retry) => (
          <MessageContent
            compact
            icon="cloudOff"
            title="This photo didn't load"
            body={deviceText.photoFailed}
            note="Not sure what it is? Tap Keep and it stays in your library."
            action={{ label: 'Try again', onPress: retry }}
          />
        )}>
        {caption && !wide && <Shade />}
        <View style={styles.caption} pointerEvents="box-none">
          <View style={styles.fill} pointerEvents="none">
            {caption && age && (
              <AppText variant="sheetTitle" style={{ color }}>
                {age}
              </AppText>
            )}
            {caption && photo.createdAt !== null && (
              <AppText variant="photoDate" style={{ color }}>
                {formatDate(photo.createdAt)}
              </AppText>
            )}
          </View>
          {onCompare && (
            <CircleButton icon="compare" label="Compare nearby photos" onPress={onCompare} {...button} />
          )}
          {onOpen && <CircleButton icon="expand" label="View photo full screen" onPress={onOpen} {...button} />}
        </View>
      </PhotoImage>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, borderRadius: radius.photo, overflow: 'hidden' },
  fill: { flex: 1 },
  shade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 190 },
  caption: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.md,
    paddingLeft: 22,
    paddingRight: 20,
    paddingBottom: 22,
  },
});
