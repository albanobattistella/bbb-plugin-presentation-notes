import * as React from 'react';
import styled from 'styled-components';

import { PluginApi } from 'bigbluebutton-html-plugin-sdk';

import {
  CURRENT_PAGE_SUBSCRIPTION,
  SPEAKER_NOTES_SUBSCRIPTION,
} from '../speaker-notes-panel/queries';
import {
  Content,
  PopupPanel,
  SlideHeading,
  StateMessage,
} from '../speaker-notes-panel/styles';
import NotesRenderer from '../notes-renderer/component';
import Settings from '../settings/component';
import { HeaderActions, IconButton } from '../speaker-notes-panel/styles';
import SlideNavigator from '../navigation/component';
import { slideStepForKey } from '../navigation/keyboard';
import { useSlideNavigation } from '../navigation/useSlideNavigation';
import { close as closePopup } from './store';
import { FitController, fitPopupWindow, isSettledWindowGeometry } from './fit';
import { getSnapshot as getSettingsSnapshot, subscribe as subscribeToSettings } from '../settings/store';
import { useTheme } from '../theme/useTheme';
import {
  CurrentPageData,
  Messages,
  SpeakerNotesData,
} from '../speaker-notes-panel/types';

interface PopupContentProps {
  isPresenter: boolean;
  messages: Messages;
  pluginApi: PluginApi;
  popupWindow: Window;
}

const PopupIconButton = styled(IconButton)<{ $dark: boolean }>`
  color: ${({ $dark }) => $dark ? '#f5f5f5' : '#1f2937'};
`;

const PopupHeader = styled.header`
  display: flex;
  justify-content: flex-end;
  padding: 6px 8px 0;
`;

const message = (messages: Messages, key: string, fallback: string): string => (
  messages[key] || fallback
);

const PopupContent: React.FC<PopupContentProps> = ({
  isPresenter,
  messages,
  pluginApi,
  popupWindow,
}) => {
  const [showSettings, setShowSettings] = React.useState(false);
  const useSubscription = pluginApi.useCustomSubscription!;
  const notesResult = useSubscription<SpeakerNotesData>(SPEAKER_NOTES_SUBSCRIPTION);
  const currentPageResult = useSubscription<CurrentPageData>(CURRENT_PAGE_SUBSCRIPTION);
  const currentPage = currentPageResult.data?.pres_page_curr?.[0];
  const note = notesResult.data?.pres_page_speakerNotes?.[0];
  const navigation = useSlideNavigation(pluginApi, currentPage, isPresenter, 'Popup');
  const settings = React.useSyncExternalStore(subscribeToSettings, getSettingsSnapshot);
  const theme = useTheme();
  const fitController = React.useRef(new FitController());
  const background = theme === 'dark' ? '#181a1b' : '#ffffff';
  // The reading color applies to the notes only (NotesRenderer); the window chrome follows the theme.
  const color = theme === 'dark' ? '#f5f5f5' : '#1f2937';
  const stepRef = React.useRef(navigation.step);
  stepRef.current = navigation.step;

  React.useEffect(() => {
    // Slide shortcuts of the meeting window do not reach the pop-out, so it handles its own.
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const direction = slideStepForKey(event.key, target?.tagName || '', Boolean(target?.isContentEditable));
      if (direction !== 0 && stepRef.current(direction)) event.preventDefault();
    };
    popupWindow.addEventListener('keydown', onKeyDown);
    return () => popupWindow.removeEventListener('keydown', onKeyDown);
  }, [popupWindow]);

  React.useEffect(() => {
    const onResize = () => {
      const result = fitController.current.onResize(
        popupWindow.outerWidth,
        popupWindow.outerHeight,
        Date.now(),
        isSettledWindowGeometry(popupWindow),
      );
      if (result === 'ready') fitPopupWindow(popupWindow, fitController.current);
    };
    popupWindow.addEventListener('resize', onResize);
    return () => popupWindow.removeEventListener('resize', onResize);
  }, [popupWindow]);

  React.useLayoutEffect(() => {
    fitPopupWindow(popupWindow, fitController.current);
  }, [currentPage?.pageId, currentPage?.totalPages, note?.speakerNotes, note?.speakerNotesJson, settings, showSettings, popupWindow]);

  React.useEffect(() => {
    popupWindow.document.body.style.background = background;
    popupWindow.document.body.style.color = color;
    return undefined;
  }, [background, color, popupWindow]);

  const renderContent = () => {
    if (currentPageResult.loading || notesResult.loading) {
      return <StateMessage data-test="speaker-notes-popup-loading">{message(messages, 'loading', 'Loading speaker notes...')}</StateMessage>;
    }
    if (currentPageResult.error || notesResult.error) {
      return <StateMessage data-test="speaker-notes-popup-error">{message(messages, 'error', 'Speaker notes could not be loaded.')}</StateMessage>;
    }
    if (!currentPage) {
      return <StateMessage data-test="speaker-notes-popup-no-presentation">{message(messages, 'noPresentation', 'No presentation is currently available.')}</StateMessage>;
    }
    if (!note?.speakerNotes.trim()) {
      return <StateMessage data-test="speaker-notes-popup-empty">{message(messages, 'empty', 'This slide has no speaker notes.')}</StateMessage>;
    }
    return <NotesRenderer plainText={note.speakerNotes} structured={note.speakerNotesJson} testId="speaker-notes-popup-text" />;
  };

  return (
    <PopupPanel $background={background} $color={color} data-test="speaker-notes-popup">
      <PopupHeader>
        <HeaderActions data-test="speaker-notes-popup-header-actions">
          <PopupIconButton $dark={theme === 'dark'} aria-label={message(messages, 'readingSettings', 'Reading settings')} data-test="speaker-notes-popup-settings-button" onClick={() => setShowSettings((value) => !value)} title={message(messages, 'readingSettings', 'Reading settings')} type="button">
            <svg aria-hidden="true" data-test="speaker-notes-popup-settings-icon" fill="currentColor" height="18" viewBox="0 0 24 24" width="18">
              <path d="M19.14 12.94a7.7 7.7 0 0 0 .05-.94 7.7 7.7 0 0 0-.05-.94l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.61-.22l-2.39.96a7.3 7.3 0 0 0-1.62-.94L14.39 2.8a.5.5 0 0 0-.5-.42h-3.84a.5.5 0 0 0-.5.42l-.36 2.52c-.58.24-1.12.55-1.62.94L5.18 5.3a.5.5 0 0 0-.61.22L2.65 8.84a.5.5 0 0 0 .12.64l2.03 1.58a7.7 7.7 0 0 0-.05.94c0 .32.02.63.05.94l-2.03 1.58a.5.5 0 0 0-.12.64l1.92 3.32a.5.5 0 0 0 .61.22l2.39-.96c.5.39 1.04.7 1.62.94l.36 2.52a.5.5 0 0 0 .5.42h3.84a.5.5 0 0 0 .5-.42l.36-2.52a7.3 7.3 0 0 0 1.62-.94l2.39.96a.5.5 0 0 0 .61-.22l1.92-3.32a.5.5 0 0 0-.12-.64l-2.03-1.58ZM12 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7Z" />
            </svg>
          </PopupIconButton>
          <PopupIconButton $dark={theme === 'dark'} aria-label={message(messages, 'bringBackToPanel', 'Bring notes back to the panel')} data-test="speaker-notes-popup-bring-back" onClick={closePopup} title={message(messages, 'bringBackToPanel', 'Bring notes back to the panel')} type="button">
            <svg aria-hidden="true" fill="none" height="18" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" width="18">
              <path d="M14 4h6v16H4v-6" />
              <path d="M3 3l9 9" />
              <path d="M12 6v6H6" />
            </svg>
          </PopupIconButton>
        </HeaderActions>
      </PopupHeader>
      {showSettings && <Settings messages={messages} onClose={() => setShowSettings(false)} />}
      <Content data-test="speaker-notes-popup-content">
        {currentPage && (
          <SlideHeading data-test="speaker-notes-popup-slide-heading">
            {message(messages, 'slide', 'Slide')} {currentPage.num}
          </SlideHeading>
        )}
        {renderContent()}
      </Content>
      {currentPage && (
        <SlideNavigator
          currentPage={currentPage}
          dark={theme === 'dark'}
          isPresenter={isPresenter}
          messages={messages}
          navigation={navigation}
          pluginApi={pluginApi}
          testIdPrefix="speaker-notes-popup"
        />
      )}
    </PopupPanel>
  );
};

export default PopupContent;
