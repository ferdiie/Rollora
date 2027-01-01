import Svg, { Path } from 'react-native-svg';

/** Drawn on a 24 x 24 grid, traced from the design. */
const PATHS = {
  cards:
    'M8.5 5.5 4.1 6.7A1.5 1.5 0 0 0 3 8.5L5.9 18.6M10 4h8a1.5 1.5 0 0 1 1.5 1.5v13A1.5 1.5 0 0 1 18 20h-8a1.5 1.5 0 0 1-1.5-1.5v-13A1.5 1.5 0 0 1 10 4',
  trash: 'M4 7h16M9.5 7V4.5h5V7M6 7l1 13h10l1-13M10 11v5M14 11v5',
  sliders: 'M3.5 7h9M17.5 7h2M3.5 17h2M10.5 17h9M15 4.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5M8 14.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5',
  undo: 'M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3',
  heart:
    'M12 20.5S3.5 15.6 3.5 9.4A4.7 4.7 0 0 1 8.2 4.7 4.7 4.7 0 0 1 12 6.9 4.7 4.7 0 0 1 15.8 4.7 4.7 4.7 0 0 1 20.5 9.4C20.5 15.6 12 20.5 12 20.5Z',
  expand: 'M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7',
  compare: 'M12 4v16M8 8l-4 4 4 4M16 8l4 4-4 4',
  close: 'M6 6l12 12M18 6 6 18',
  check: 'M5 13l4.5 4.5L19 6.5',
  lock: 'M6.5 11h11A1.5 1.5 0 0 1 19 12.5v6a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 18.5v-6A1.5 1.5 0 0 1 6.5 11M8 11V8a4 4 0 0 1 8 0v3M12 14.8v1.4',
  photo: 'M3.5 4.5h17v15h-17zM4 16.5l4.5-5 4 4 2.5-2.5 5 4.5M15.5 8.7v.1',
  photoGone: 'M3.5 4.5h17v15h-17zM9.2 9.2l5.6 5.6M14.8 9.2l-5.6 5.6',
  refresh: 'M4.2 10.5a8 8 0 0 1 14.6-3M19.5 3.5v4.5H15M19.8 13.5a8 8 0 0 1-14.6 3M4.5 20.5V16H9',
  bookmark: 'M6 4h12v16l-6-4.5L6 20zM9.5 8.5h5',
  cloudOff: 'M8.8 6.5A6 6 0 0 1 17.2 10a4.2 4.2 0 0 1 2.5 6.9M16.5 18.5H7.2a4.7 4.7 0 0 1-.9-9.3M4 4l16.5 16.5',
} as const;

export type IconName = keyof typeof PATHS;

interface IconProps {
  name: IconName;
  size: number;
  color: string;
  strokeWidth?: number;
}

/** Decorative: whatever contains it must have its own label for VoiceOver. */
export function Icon({ name, size, color, strokeWidth = 2.4 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d={PATHS[name]}
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill={name === 'heart' ? color : 'none'}
      />
    </Svg>
  );
}
