import { PlaceholderScreen } from '@/components/PlaceholderScreen';

export default function HomeScreen() {
  return (
    <PlaceholderScreen
      title="SwipeClean"
      description="Clean your camera roll, one swipe at a time."
      links={[
        { label: 'Start Reviewing', href: '/review' },
        { label: 'Settings', href: '/settings' },
      ]}
    />
  );
}
