import { Pressable, StyleSheet } from 'react-native';

import { Icon, type IconName } from './Icon';

interface CircleButtonProps {
  icon: IconName;
  /** Read by VoiceOver. */
  label: string;
  onPress: () => void;
  size: number;
  iconSize: number;
  color: string;
  backgroundColor: string;
  strokeWidth?: number;
  shadow?: boolean;
}

/** Small circles still react to touches in the 44 points around them. */
export function CircleButton({ icon, label, onPress, size, iconSize, color, backgroundColor, strokeWidth, shadow = false }: CircleButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={Math.max(0, (44 - size) / 2)}
      onPress={onPress}
      style={({ pressed }) => [
        styles.circle,
        shadow && styles.shadow,
        { width: size, height: size, borderRadius: size / 2, backgroundColor, opacity: pressed ? 0.7 : 1 },
      ]}>
      <Icon name={icon} size={iconSize} color={color} strokeWidth={strokeWidth} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  circle: { alignItems: 'center', justifyContent: 'center' },
  shadow: {
    shadowColor: '#000000',
    shadowOpacity: 0.28,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
    // Android's shadow.
    elevation: 5,
  },
});
