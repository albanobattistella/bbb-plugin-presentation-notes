import * as React from 'react';

import { PluginApi } from 'bigbluebutton-html-plugin-sdk';

import NotesRenderer from '../notes-renderer/component';
import UpNextFooter from '../navigation/component';
import { slideStepForKey } from '../navigation/keyboard';
import { NavigationSurface, useSlideNavigation } from '../navigation/useSlideNavigation';
import {
  canDecrease,
  canIncrease,
  decreaseFontSize,
  getSnapshot as getFontSize,
  increaseFontSize,
  subscribe as subscribeToFontSize,
} from '../settings/store';
import {
  CURRENT_PAGE_SUBSCRIPTION,
  NEXT_NOTES_SUBSCRIPTION,
  SPEAKER_NOTES_SUBSCRIPTION,
} from '../speaker-notes-panel/queries';
import {
  Content,
  Counter,
  FontButton,
  FontButtons,
  IndicatorActions,
  IndicatorRow,
  SlideTitle,
  StateMessage,
} from '../speaker-notes-panel/styles';
import {
  CurrentPageData,
  Messages,
  SpeakerNotesData,
} from '../speaker-notes-panel/types';

interface NotesViewProps {
  dark?: boolean;
  // Extra action next to the font buttons, such as the side panel's pop-out button.
  indicatorAction?: React.ReactNode;
  isPresenter: boolean;
  keyboardWindow?: Window;
  messages: Messages;
  // Shown above the notes, such as the side panel's "pop-out blocked" message.
  notice?: React.ReactNode;
  onLayoutChange?: () => void;
  pluginApi: PluginApi;
  // Shown instead of the notes, such as the "open in another window" message of the side panel.
  replacement?: React.ReactNode;
  surface: NavigationSurface;
  testIdPrefix: string;
}

const message = (messages: Messages, key: string, fallback: string): string => (
  messages[key] || fallback
);

// "Slide N of TOTAL", from a locale template with {num} and {total}.
const slideOfTotal = (messages: Messages, num: number, total: number): string => (
  message(messages, 'slideOfTotal', 'Slide {num} of {total}')
    .replace('{num}', String(num))
    .replace('{total}', String(total))
);

// The notes area shared by the side panel and the pop-out: slide indicator with the font size
// buttons, slide title, notes and the "up next" footer, so both surfaces look and act the same.
const NotesView: React.FC<NotesViewProps> = ({
  dark = false,
  indicatorAction,
  isPresenter,
  keyboardWindow,
  messages,
  notice,
  onLayoutChange,
  pluginApi,
  replacement,
  surface,
  testIdPrefix,
}) => {
  const useSubscription = pluginApi.useCustomSubscription!;
  const notesResult = useSubscription<SpeakerNotesData>(SPEAKER_NOTES_SUBSCRIPTION);
  const currentPageResult = useSubscription<CurrentPageData>(CURRENT_PAGE_SUBSCRIPTION);
  const currentPage = currentPageResult.data?.pres_page_curr?.[0];
  const hasNextSlide = Boolean(currentPage && currentPage.num < currentPage.totalPages);
  const nextNotesResult = useSubscription<SpeakerNotesData>(NEXT_NOTES_SUBSCRIPTION, {
    variables: {
      presentationId: currentPage?.presentationId || '',
      num: hasNextSlide && currentPage ? currentPage.num + 1 : 0,
    },
  });
  const navigation = useSlideNavigation(pluginApi, currentPage, isPresenter, surface);
  const fontSize = React.useSyncExternalStore(subscribeToFontSize, getFontSize);
  const note = notesResult.data?.pres_page_speakerNotes?.[0];
  const nextNote = hasNextSlide ? nextNotesResult.data?.pres_page_speakerNotes?.[0] : undefined;
  const title = note?.slideTitle?.trim();
  const stepRef = React.useRef(navigation.step);
  stepRef.current = navigation.step;

  React.useEffect(() => {
    if (!keyboardWindow) return undefined;
    // Slide shortcuts of the meeting window do not reach the pop-out, so it handles its own.
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const direction = slideStepForKey(event.key, target?.tagName || '', Boolean(target?.isContentEditable));
      if (direction !== 0 && stepRef.current(direction)) event.preventDefault();
    };
    keyboardWindow.addEventListener('keydown', onKeyDown);
    return () => keyboardWindow.removeEventListener('keydown', onKeyDown);
  }, [keyboardWindow]);

  React.useLayoutEffect(() => {
    onLayoutChange?.();
  }, [currentPage?.pageId, currentPage?.totalPages, note?.speakerNotes, title,
    nextNote?.slideTitle, fontSize, Boolean(replacement), Boolean(navigation.nextPage)]);

  const renderContent = () => {
    if (currentPageResult.loading || notesResult.loading) {
      return <StateMessage data-test={`${testIdPrefix}-loading`}>{message(messages, 'loading', 'Loading speaker notes...')}</StateMessage>;
    }
    if (currentPageResult.error || notesResult.error) {
      return <StateMessage data-test={`${testIdPrefix}-error`}>{message(messages, 'error', 'Speaker notes could not be loaded.')}</StateMessage>;
    }
    if (!currentPage) {
      return <StateMessage data-test={`${testIdPrefix}-no-presentation`}>{message(messages, 'noPresentation', 'No presentation is currently available.')}</StateMessage>;
    }
    return (
      <>
        {title && <SlideTitle data-test={`${testIdPrefix}-slide-title`}>{title}</SlideTitle>}
        {note?.speakerNotes.trim()
          ? <NotesRenderer plainText={note.speakerNotes} structured={note.speakerNotesJson} testId={`${testIdPrefix}-text`} />
          : <StateMessage data-test={`${testIdPrefix}-empty`}>{message(messages, 'empty', 'This slide has no speaker notes.')}</StateMessage>}
      </>
    );
  };

  return (
    <>
      <Content data-test={`${testIdPrefix}-content`}>
        {notice}
        <IndicatorRow>
          <Counter $dark={dark} data-test={`${testIdPrefix}-counter`}>
            {currentPage ? slideOfTotal(messages, currentPage.num, currentPage.totalPages) : ''}
          </Counter>
          <IndicatorActions data-test={`${testIdPrefix}-header-actions`}>
            <FontButtons $dark={dark}>
              <FontButton
                $dark={dark}
                aria-label={message(messages, 'decreaseFont', 'Decrease font size')}
                data-test={`${testIdPrefix}-font-decrease`}
                disabled={!canDecrease(fontSize)}
                onClick={decreaseFontSize}
                title={message(messages, 'decreaseFont', 'Decrease font size')}
                type="button"
              >
                <i className="icon-bbb-text_decrease" aria-hidden="true" />
              </FontButton>
              <FontButton
                $dark={dark}
                aria-label={message(messages, 'increaseFont', 'Increase font size')}
                data-test={`${testIdPrefix}-font-increase`}
                disabled={!canIncrease(fontSize)}
                onClick={increaseFontSize}
                title={message(messages, 'increaseFont', 'Increase font size')}
                type="button"
              >
                <i className="icon-bbb-text_increase" aria-hidden="true" />
              </FontButton>
            </FontButtons>
            {indicatorAction}
          </IndicatorActions>
        </IndicatorRow>
        {replacement || renderContent()}
      </Content>
      {currentPage && (
        <UpNextFooter
          dark={dark}
          hasNextSlide={hasNextSlide}
          messages={messages}
          navigation={navigation}
          nextNote={nextNote}
          nextSlideNumber={currentPage.num + 1}
          pluginApi={pluginApi}
          testIdPrefix={testIdPrefix}
        />
      )}
    </>
  );
};

export default NotesView;
