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
import { FitController, fittedOuterHeight } from './fit';
import { getSnapshot as getSettingsSnapshot, subscribe as subscribeToSettings } from '../settings/store';
import {
  CurrentPageData,
  Messages,
  SpeakerNotesData,
} from '../speaker-notes-panel/types';

interface PopupContentProps {
  messages: Messages;
  pluginApi: PluginApi;
}

const message = (messages: Messages, key: string, fallback: string): string => (
  messages[key] || fallback
);

const PopupContent: React.FC<PopupContentProps> = ({ messages, pluginApi }) => {
  const [showSettings, setShowSettings] = React.useState(false);
  const useSubscription = pluginApi.useCustomSubscription!;
  const notesResult = useSubscription<SpeakerNotesData>(SPEAKER_NOTES_SUBSCRIPTION);
  const currentPageResult = useSubscription<CurrentPageData>(CURRENT_PAGE_SUBSCRIPTION);
  const currentPage = currentPageResult.data?.pres_page_curr?.[0];
  const note = notesResult.data?.pres_page_speakerNotes?.[0];
  const settings = React.useSyncExternalStore(subscribeToSettings, getSettingsSnapshot);
  const fitController = React.useRef(new FitController());

  React.useEffect(() => {
    const onResize = () => fitController.current.onResize(window.outerWidth, window.outerHeight);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  React.useLayoutEffect(() => {
    if (!fitController.current.shouldFit()) return;
    const target = fittedOuterHeight(document.documentElement.scrollHeight, window.outerHeight - window.innerHeight, window.screen.availHeight);
    fitController.current.record(window.outerWidth, target);
    try { window.resizeTo(window.outerWidth, target); } catch { /* Browsers may deny scripted resizing. */ }
  }, [currentPage?.pageId, note?.speakerNotes, note?.speakerNotesJson, settings]);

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
    <PopupPanel data-test="speaker-notes-popup">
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
