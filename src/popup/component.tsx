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
import { IconButton } from '../speaker-notes-panel/styles';
import { FitController, fitPopupWindow, isSettledWindowGeometry } from './fit';
import { getSnapshot as getSettingsSnapshot, subscribe as subscribeToSettings } from '../settings/store';
import { useTheme } from '../theme/useTheme';
import {
  CurrentPageData,
  Messages,
  SpeakerNotesData,
} from '../speaker-notes-panel/types';

interface PopupContentProps {
  messages: Messages;
  pluginApi: PluginApi;
  popupWindow: Window;
}

const PopupSettingsButton = styled(IconButton)<{ $dark: boolean }>`
  color: ${({ $dark }) => $dark ? '#f5f5f5' : '#1f2937'};
`;

const message = (messages: Messages, key: string, fallback: string): string => (
  messages[key] || fallback
);

const PopupContent: React.FC<PopupContentProps> = ({ messages, pluginApi, popupWindow }) => {
  const [showSettings, setShowSettings] = React.useState(false);
  const useSubscription = pluginApi.useCustomSubscription!;
  const notesResult = useSubscription<SpeakerNotesData>(SPEAKER_NOTES_SUBSCRIPTION);
  const currentPageResult = useSubscription<CurrentPageData>(CURRENT_PAGE_SUBSCRIPTION);
  const currentPage = currentPageResult.data?.pres_page_curr?.[0];
  const note = notesResult.data?.pres_page_speakerNotes?.[0];
  const settings = React.useSyncExternalStore(subscribeToSettings, getSettingsSnapshot);
  const theme = useTheme();
  const fitController = React.useRef(new FitController());
  const background = theme === 'dark' ? '#181a1b' : '#ffffff';
  const color = settings.color === 'auto' ? (theme === 'dark' ? '#f5f5f5' : '#1f2937') : settings.color;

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
  }, [currentPage?.pageId, note?.speakerNotes, note?.speakerNotesJson, settings, showSettings, popupWindow]);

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
      <PopupSettingsButton $dark={theme === 'dark'} aria-label="Reading settings" data-test="speaker-notes-popup-settings-button" onClick={() => setShowSettings((value) => !value)} title="Reading settings" type="button">
        <svg aria-hidden="true" data-test="speaker-notes-popup-settings-icon" fill="currentColor" height="18" viewBox="0 0 24 24" width="18">
          <path d="M19.14 12.94a7.7 7.7 0 0 0 .05-.94 7.7 7.7 0 0 0-.05-.94l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.61-.22l-2.39.96a7.3 7.3 0 0 0-1.62-.94L14.39 2.8a.5.5 0 0 0-.5-.42h-3.84a.5.5 0 0 0-.5.42l-.36 2.52c-.58.24-1.12.55-1.62.94L5.18 5.3a.5.5 0 0 0-.61.22L2.65 8.84a.5.5 0 0 0 .12.64l2.03 1.58a7.7 7.7 0 0 0-.05.94c0 .32.02.63.05.94l-2.03 1.58a.5.5 0 0 0-.12.64l1.92 3.32a.5.5 0 0 0 .61.22l2.39-.96c.5.39 1.04.7 1.62.94l.36 2.52a.5.5 0 0 0 .5.42h3.84a.5.5 0 0 0 .5-.42l.36-2.52a7.3 7.3 0 0 0 1.62-.94l2.39.96a.5.5 0 0 0 .61-.22l1.92-3.32a.5.5 0 0 0-.12-.64l-2.03-1.58ZM12 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7Z" />
        </svg>
      </PopupSettingsButton>
      {showSettings && <Settings onClose={() => setShowSettings(false)} />}
      <Content data-test="speaker-notes-popup-content">
        {currentPage && (
          <SlideHeading data-test="speaker-notes-popup-slide-heading">
            {message(messages, 'slide', 'Slide')} {currentPage.num}
          </SlideHeading>
        )}
        {renderContent()}
      </Content>
    </PopupPanel>
  );
};

export default PopupContent;
