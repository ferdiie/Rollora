import type { ReactNode } from 'react';
import { Linking, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { usePhotoLibrary } from '@/state/PhotoLibraryProvider';
import { useReview } from '@/state/ReviewProvider';

import { BusyScreen } from './BusyScreen';
import { MessageCard, type MessageProps } from './MessageCard';
import { Onboarding } from './Onboarding';

const openSettings = () => void Linking.openSettings();

/** Shows the app only when there are photos to work with. Otherwise it explains what to do. */
export function AccessGate({ children }: { children: ReactNode }) {
  const { state, requestAccess, changeSelection, reload } = usePhotoLibrary();
  const { status, retry } = useReview();
  const { colors } = useTheme();
  const tryAgain = () => void reload();

  let message: MessageProps;
  if (state.status === 'loading') {
    return <BusyScreen title="Loading your photos" body="A big library can take a moment." />;
  } else if (state.status === 'needs-permission') {
    return <Onboarding onContinue={() => void requestAccess()} />;
  } else if (state.status === 'denied') {
    message = {
      icon: 'lock',
      title: 'Photo access is off',
      body: "Rollora can't see your photos yet. Any choices you've made are still saved.",
      steps: {
        title: 'Turn it on',
        items: ['Tap the button below.', 'Tap Photos.', 'Choose Full Access, then come back.'],
      },
      action: { label: 'Open iPhone Settings', onPress: openSettings },
    };
  } else if (state.status === 'error') {
    message = {
      icon: 'refresh',
      title: "Your photos didn't load",
      body: "Rollora couldn't read your library. No photos were changed, and your choices are saved.",
      steps: { title: 'Still not working?', items: ['Close Rollora and open it again.', 'Restart your iPhone.'] },
      action: { label: 'Try again', onPress: tryAgain },
    };
  } else if (status === 'error') {
    message = {
      icon: 'bookmark',
      title: "Your progress didn't open",
      body: "Swiping is paused so your earlier choices aren't lost. No photos were changed.",
      steps: {
        title: 'Still not working?',
        items: [
          'Close Rollora and open it again.',
          'Check for free space in Settings > General > iPhone Storage.',
          'Restart your iPhone.',
        ],
      },
      action: { label: 'Try again', onPress: retry },
    };
  } else if (state.photos.length > 0) {
    return children;
  } else if (state.access === 'limited') {
    message = {
      icon: 'photo',
      title: 'No photos picked yet',
      body: "You're sharing only certain photos with Rollora, and none are selected. Pick some to start swiping.",
      action: { label: 'Select photos', onPress: () => void changeSelection() },
      secondary: { label: 'Share all photos in Settings', onPress: openSettings },
    };
  } else {
    message = {
      icon: 'photo',
      title: 'No photos to swipe',
      body: "Your library has no photos right now. Take or save some and they'll show up here. Videos aren't included.",
      action: { label: 'Check again', onPress: tryAgain },
    };
  }

  return (
    <SafeAreaView edges={['top']} style={[styles.screen, { backgroundColor: colors.background }]}>
      <MessageCard {...message} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({ screen: { flex: 1, paddingBottom: spacing.lg } });
