import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';

import { palette } from '@/constants/colors';
import { useTheme } from '@/hooks/useTheme';

import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';

interface SwipeControlsProps {
  onTrash: () => void;
  onKeep: () => void;
  /** Undo is disabled without a handler. */
  onUndo?: () => void;
  /** From -1 (trash) to 1 (keep). A button grows as the photo is dragged to its side. */
  drag: SharedValue<number>;
}

export function SwipeControls({ onTrash, onKeep, onUndo, drag }: SwipeControlsProps) {
  const { colors } = useTheme();
  return (
    <View style={styles.row}>
      <Control label="Trash" icon="trash" color={colors.strong} iconColor={colors.onStrong} onPress={onTrash} drag={drag} side={-1} />
      <Control label="Undo" icon="undo" size={52} color={colors.card} iconColor={colors.text} onPress={onUndo} drag={drag} side={0} />
      <Control label="Keep" icon="heart" color={colors.accent} iconColor={palette.white} onPress={onKeep} drag={drag} side={1} />
    </View>
  );
}

interface ControlProps {
  label: string;
  icon: IconName;
  color: string;
  iconColor: string;
  size?: number;
  onPress?: () => void;
  drag: SharedValue<number>;
  side: -1 | 0 | 1;
}

function Control({ label, icon, color, iconColor, size = 68, onPress, drag, side }: ControlProps) {
  const grow = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + 0.12 * Math.max(0, Math.min(1, drag.get() * side)) }],
  }));

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.control, { opacity: !onPress ? 0.4 : pressed ? 0.7 : 1 }]}>
      <Animated.View style={[styles.area, grow]}>
        <View style={[styles.circle, { width: size, height: size, borderRadius: size / 2, backgroundColor: color }]}>
          <Icon name={icon} size={size === 68 ? 32 : 25} color={iconColor} />
        </View>
      </Animated.View>
      <AppText variant="control">{label}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'center', gap: 16, paddingTop: 11 },
  control: { minWidth: 76, alignItems: 'center', gap: 2 },
  area: { height: 68, alignItems: 'center', justifyContent: 'center' },
  circle: { alignItems: 'center', justifyContent: 'center' },
});
