import { PlaceholderScreen } from '@/components/PlaceholderScreen';

export default function ReviewScreen() {
  return (
    <PlaceholderScreen
      title="Photo Review"
      description="Photos will appear here one at a time."
      links={[
        { label: 'Deletion Queue', href: '/deletion-queue' },
        { label: 'Photo Preview', href: '/preview' },
        { label: 'Back to Home', href: '/', dismiss: true },
      ]}
    />
  );
}
