import * as React from 'react';

import { PluginApi } from 'bigbluebutton-html-plugin-sdk';

import NotesRenderer from '../notes-renderer/component';
import SlideNavigator from '../navigation/component';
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
  Header,
  HeaderActions,
  IconButton,
  ModeButton,
  ModeToggle,
  SlideHeading,
  SlideLabel,
  SlideTitle,
  StateMessage,
} from '../speaker-notes-panel/styles';
import {
  CurrentPageData,
  Messages,
  SpeakerNotePage,
  SpeakerNotesData,
} from '../speaker-notes-panel/types';
import { getSnapshot as getMode, NotesMode, setMode, subscribe as subscribeToMode } from './modeStore';

interface NotesViewProps {
  dark?: boolean;
  headerAction: React.ReactNode;
  isPresenter: boolean;
  keyboardWindow?: Window;
  messages: Messages;
  // Shown above the notes, such as the side panel's "pop-out blocked" message.
  notice?: React.ReactNode;
  onLayoutChange?: () => void;
  // Shown instead of the notes, such as the "open in another window" message of the side panel.
  replacement?: React.ReactNode;
  pluginApi: PluginApi;
  surface: NavigationSurface;
  testIdPrefix: string;
}

const message = (messages: Messages, key: string, fallback: string): string => (
  messages[key] || fallback
);

// The notes area shared by the side panel and the pop-out: header actions, slide title,
// current/next toggle, notes and slide navigation, so both surfaces look and act the same.
const NotesView: React.FC<NotesViewProps> = ({
  dark = false,
  headerAction,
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
  const mode = React.useSyncExternalStore(subscribeToMode, getMode);
  const note = notesResult.data?.pres_page_speakerNotes?.[0];
  const nextNote = hasNextSlide ? nextNotesResult.data?.pres_page_speakerNotes?.[0] : undefined;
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
  }, [currentPage?.pageId, currentPage?.totalPages, note?.speakerNotes, note?.slideTitle,
    nextNote?.speakerNotes, nextNote?.slideTitle, fontSize, mode, Boolean(replacement)]);

  const renderHeading = (page: SpeakerNotePage | undefined, num: number, labelKey: string, labelFallback: string) => {
    const title = page?.slideTitle?.trim();
    return (
      <SlideHeading data-test={`${testIdPrefix}-slide-heading`}>
        <SlideLabel $dark={dark} data-test={`${testIdPrefix}-slide-label`}>
          {message(messages, labelKey, labelFallback)} {num}
        </SlideLabel>
        {title && <SlideTitle data-test={`${testIdPrefix}-slide-title`}>{title}</SlideTitle>}
      </SlideHeading>
    );
  };

  const renderNotes = (page: SpeakerNotePage | undefined) => {
    if (!page?.speakerNotes.trim()) {
      return <StateMessage data-test={`${testIdPrefix}-empty`}>{message(messages, 'empty', 'This slide has no speaker notes.')}</StateMessage>;
    }
    return <NotesRenderer plainText={page.speakerNotes} structured={page.speakerNotesJson} testId={`${testIdPrefix}-text`} />;
  };

  const renderModeToggle = () => {
    const options: Array<[NotesMode, string]> = [
      ['current', message(messages, 'currentMode', 'Current')],
      ['next', message(messages, 'nextMode', 'Next')],
    ];
    return (
      <ModeToggle $dark={dark} aria-label={message(messages, 'notesMode', 'Notes to show')} data-test={`${testIdPrefix}-mode`} role="group">
        {options.map(([value, label]) => (
          <ModeButton
            $dark={dark}
            $selected={mode === value}
            aria-pressed={mode === value}
            data-test={`${testIdPrefix}-mode-${value}`}
            key={value}
            onClick={() => setMode(value)}
            type="button"
          >
            {label}
          </ModeButton>
        ))}
      </ModeToggle>
    );
  };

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
    if (mode === 'next') {
      if (!hasNextSlide) {
        return (
          <>
            {renderModeToggle()}
            <StateMessage data-test={`${testIdPrefix}-last-slide`}>{message(messages, 'lastSlide', 'This is the last slide.')}</StateMessage>
          </>
        );
      }
      return (
        <>
          {renderModeToggle()}
          {renderHeading(nextNote, currentPage.num + 1, 'nextSlide', 'Next slide')}
          {renderNotes(nextNote)}
        </>
      );
    }
    return (
      <>
        {renderModeToggle()}
        {renderHeading(note, currentPage.num, 'slide', 'Slide')}
        {renderNotes(note)}
      </>
    );
  };

  return (
    <>
      <Header $dark={dark}>
        <HeaderActions data-test={`${testIdPrefix}-header-actions`}>
          <IconButton
            $dark={dark}
            aria-label={message(messages, 'decreaseFont', 'Decrease font size')}
            data-test={`${testIdPrefix}-font-decrease`}
            disabled={!canDecrease(fontSize)}
            onClick={decreaseFontSize}
            title={message(messages, 'decreaseFont', 'Decrease font size')}
            type="button"
          >
            <i className="icon-bbb-text_decrease" aria-hidden="true" />
          </IconButton>
          <IconButton
            $dark={dark}
            aria-label={message(messages, 'increaseFont', 'Increase font size')}
            data-test={`${testIdPrefix}-font-increase`}
            disabled={!canIncrease(fontSize)}
            onClick={increaseFontSize}
            title={message(messages, 'increaseFont', 'Increase font size')}
            type="button"
          >
            <i className="icon-bbb-text_increase" aria-hidden="true" />
          </IconButton>
          {headerAction}
        </HeaderActions>
      </Header>
      <Content data-test={`${testIdPrefix}-content`}>
        {notice}
        {replacement || renderContent()}
      </Content>
      {currentPage && (
        <SlideNavigator
          currentPage={currentPage}
          dark={dark}
          isPresenter={isPresenter}
          messages={messages}
          navigation={navigation}
          pluginApi={pluginApi}
          testIdPrefix={testIdPrefix}
        />
      )}
    </>
  );
};

export default NotesView;
