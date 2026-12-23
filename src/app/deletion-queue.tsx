import { PlaceholderScreen } from '@/components/PlaceholderScreen';

export default function DeletionQueueScreen() {
  return (
    <PlaceholderScreen
      title="Review Before Deleting"
      description="Photos marked for deletion will appear here."
      links={[
        { label: 'Finish', href: '/summary' },
        { label: 'Back to Home', href: '/', dismiss: true },
      ]}
    />
  );
}
