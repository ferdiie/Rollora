import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { BusyScreen } from '@/components/BusyScreen';
import { MessageCard } from '@/components/MessageCard';
import { type Notice, NoticeCard } from '@/components/NoticeCard';
import { Overlay } from '@/components/Overlay';
import { PhotoGrid } from '@/components/PhotoGrid';
import { PillButton } from '@/components/PillButton';
import { Sheet } from '@/components/Sheet';
import { spacing } from '@/constants/theme';
import { useHaptics } from '@/hooks/useHaptics';
import { useTheme } from '@/hooks/useTheme';
import { deleteMarkedPhotos } from '@/services/deletionService';
import { openSettings } from '@/services/systemService';
import { usePhotoLibrary } from '@/state/PhotoLibraryProvider';
import { useReview } from '@/state/ReviewProvider';
import { formatNumber, formatPhotoCount } from '@/utils/format';

const NOTICES = {
  cancelled: {
    title: 'Nothing was deleted',
    body: "You tapped Don't Allow, so your photos are still in the trash.",
    advice: 'Changed your mind? Empty the trash again and tap Delete.',
  },
  failed: {
    title: 'Nothing was deleted',
    body: "Your iPhone couldn't finish the request. Your photos are still in the trash.",
    advice: 'Try again. If it keeps failing, restart your iPhone or keep a few and delete a smaller batch.',
  },
  unverified: {
    title: 'Check what was deleted',
    body: "Your iPhone accepted the request, but Rollora couldn't confirm the result.",
    advice: 'Open Photos and look in Recently Deleted before you try again.',
  },
} satisfies Record<string, Notice>;

export default function TrashScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { reload } = usePhotoLibrary();
  const { marked, unmark, stillMarked, recordDeletion } = useReview();
  const haptics = useHaptics();
  /** The photos in the question on screen. */
  const [asking, setAsking] = useState<string[] | null>(null);
  const [deletingCount, setDeletingCount] = useState(0);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [gone, setGone] = useState(false);
  const running = useRef(false);

  // This screen stays open behind the other tabs. Old messages would be wrong by the next visit.
  useFocusEffect(
    useCallback(
      () => () => {
        setNotice(null);
        setGone(false);
      },
      []
    )
  );

  const runDeletion = async (confirmedIds: string[]) => {
    if (running.current) return;
    running.current = true;
    setAsking(null);
    setNotice(null);
    setDeletingCount(confirmedIds.length);

    // The trash may have changed since the question was asked. Delete fewer photos, never more.
    const result = await deleteMarkedPhotos(stillMarked(confirmedIds));
    // Drop deleted photos from the list first, so they can't come up for review again.
    await reload();

    switch (result.status) {
      case 'deleted': {
        const count = result.deletedIds.length;
        recordDeletion(result.deletedIds);
        haptics.deleted();
        if (result.remaining === 0) {
          router.push('/deleted');
        } else {
          setNotice({
            title: `${formatNumber(count)} of ${formatPhotoCount(count + result.remaining)} were deleted`,
            body: 'The ones below are still in your library.',
            advice: 'Empty the trash again to retry them.',
          });
        }
        break;
      }
      case 'unavailable':
        setGone(true);
        break;
      default:
        setNotice(NOTICES[result.status]);
    }
    running.current = false;
    setDeletingCount(0);
  };

  const close = () => setAsking(null);
  const overlay = asking ? (
    <Sheet
      destructive
      title={`Delete ${formatPhotoCount(asking.length)}?`}
      body={`${asking.length === 1 ? "It'll" : "They'll"} be removed from your photo library.`}
      details={[
        "Using iCloud Photos? They're also deleted from iCloud and all your devices. iCloud doesn't keep a separate copy.",
        'You can usually recover them for 30 days from Recently Deleted in the Photos app.',
        'If a photo is part of a burst, the whole burst is deleted.',
      ]}
      action={{ label: `Delete ${formatPhotoCount(asking.length)}`, onPress: () => void runDeletion(asking) }}
      cancel={{ label: 'Not yet', onPress: close }}
      onClose={close}
    />
  ) : deletingCount > 0 ? (
    <BusyScreen
      title={`Deleting ${formatPhotoCount(deletingCount)}`}
      body="Keep Rollora open until this finishes."
    />
  ) : null;

  const toSwiping = () => router.navigate('/');
  const noticeCard = notice && <NoticeCard notice={notice} onDismiss={() => setNotice(null)} />;

  let content;
  if (gone) {
    content = (
      <MessageCard
        icon="photoGone"
        title="These photos aren't here anymore"
        body="They may have been deleted in another app, or Rollora lost access to them. Rollora didn't delete anything."
        action={{ label: 'Back to swiping', onPress: toSwiping }}
        secondary={{ label: 'Check photo access', onPress: openSettings }}
      />
    );
  } else if (marked.length === 0) {
    content = (
      <MessageCard
        icon="trash"
        title="Your trash is empty"
        body="Photos you swipe left land here first, so you can double-check before anything is deleted."
        action={{ label: 'Keep swiping', onPress: toSwiping }}>
        {noticeCard && <View style={styles.notice}>{noticeCard}</View>}
      </MessageCard>
    );
  } else {
    content = (
      <>
        <View style={styles.fill}>
          <PhotoGrid
            photos={marked}
            onOpen={(id) => router.push({ pathname: '/preview', params: { id, from: 'trash' } })}
            onKeep={unmark}
            header={
              <View style={styles.header}>
                {noticeCard}
                <AppText variant="title" accessibilityRole="header">
                  {`${formatPhotoCount(marked.length)} in trash`}
                </AppText>
                <AppText variant="bodySmall" color="textSecondary">
                  Still on your iPhone until you empty the trash. Tap the heart to keep one.
                </AppText>
              </View>
            }
          />
        </View>
        <View style={styles.footer}>
          <PillButton tone="strong" label="Empty trash" onPress={() => setAsking(marked.map(({ id }) => id))} />
        </View>
      </>
    );
  }

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.screen, { backgroundColor: colors.background }]}>
      {content}
      {overlay && <Overlay>{overlay}</Overlay>}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingBottom: 10 },
  fill: { flex: 1 },
  header: { paddingTop: 11, paddingBottom: 6, gap: 4 },
  notice: { paddingHorizontal: spacing.md },
  footer: { paddingHorizontal: spacing.md, paddingTop: 10 },
});
