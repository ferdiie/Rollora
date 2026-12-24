import { openSettings } from '@/services/systemService';
import { dismissSaveError, type SaveError, useSaveError } from '@/state/saveErrors';

import { Overlay } from './Overlay';
import { Sheet } from './Sheet';

const TEXT: Record<SaveError, { title: string; body: string; action: string }> = {
  swipe: {
    title: "That swipe wasn't saved",
    body: 'The photo is back on top so you can swipe it again. Your earlier swipes are safe.',
    action: 'Swipe again',
  },
  change: {
    title: "That change wasn't saved",
    body: 'Nothing was changed, and your earlier choices are safe.',
    action: 'Got it',
  },
  setting: {
    title: "Your setting wasn't saved",
    body: 'It works for now, but it will reset when you close Rollora.',
    action: 'Got it',
  },
};

export function SaveErrorSheet() {
  const error = useSaveError();
  if (!error) return null;
  const { title, body, action } = TEXT[error];

  return (
    <Overlay>
      <Sheet
        title={title}
        body={body}
        details={['Your iPhone may be low on storage. Check in Settings > General > iPhone Storage.']}
        action={{ label: action, onPress: dismissSaveError }}
        cancel={{
          label: 'Open iPhone Settings',
          onPress: () => {
            dismissSaveError();
            openSettings();
          },
        }}
        onClose={dismissSaveError}
      />
    </Overlay>
  );
}
