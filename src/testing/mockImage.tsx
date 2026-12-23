import { View } from 'react-native';

/** Stands in for expo-image so tests can fire its load, error and progress events. */
export function Image(props: object) {
  return <View testID="image" {...props} />;
}
