import { PlaceholderScreen } from '@/components/PlaceholderScreen';

export default function SummaryScreen() {
  return (
    <PlaceholderScreen
      title="Review Complete!"
      description="Your cleanup results will appear here."
      links={[{ label: 'Back to Home', href: '/', dismiss: true }]}
    />
  );
}
