import * as React from 'react';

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
import { FitController, fitPopupWindow } from './fit';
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
    const onResize = () => fitController.current.onResize(popupWindow.outerWidth, popupWindow.outerHeight);
    popupWindow.addEventListener('resize', onResize);
    return () => popupWindow.removeEventListener('resize', onResize);
  }, [popupWindow]);

  React.useLayoutEffect(() => {
    fitPopupWindow(popupWindow, fitController.current);
  }, [currentPage?.pageId, note?.speakerNotes, note?.speakerNotesJson, settings, popupWindow]);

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
      <IconButton aria-label="Reading settings" data-test="speaker-notes-popup-settings-button" onClick={() => setShowSettings((value) => !value)} title="Reading settings" type="button"><i className="icon-bbb-settings" aria-hidden="true" /></IconButton>
      {showSettings && <Settings onClose={() => setShowSettings(false)} />}
      <Content>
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
