import { StyleSheet, View } from 'react-native';

import { palette } from '@/constants/colors';

import { Icon, type IconName } from './Icon';

interface IconTileProps {
  icon: IconName;
  size?: 'small' | 'medium' | 'large';
}

const SIZES = {
  small: { width: 87, height: 109, borderRadius: 18, icon: 42, stroke: 2.4 },
  medium: { width: 111, height: 134, borderRadius: 22, icon: 58, stroke: 2.9 },
  large: { width: 153, height: 190, borderRadius: 26, icon: 78, stroke: 2.7 },
};

/** A tilted white card with an icon, as if it lay on top of the message. */
export function IconTile({ icon, size = 'large' }: IconTileProps) {
  const { icon: iconSize, stroke, ...shape } = SIZES[size];
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.tile, shape, { marginHorizontal: shape.height * 0.07, marginVertical: shape.width * 0.07 }]}>
      <Icon name={icon} size={iconSize} color={palette.ink} strokeWidth={stroke} />
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    alignSelf: 'flex-start',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.white,
    transform: [{ rotate: '-8deg' }],
  },
});
