import * as React from 'react';

import { PluginApi } from 'bigbluebutton-html-plugin-sdk';

import {
  close as closePopup,
  getSnapshot as getPopupSnapshot,
  openOrFocus,
  subscribe as subscribeToPopup,
} from '../popup/store';

import {
  CURRENT_PAGE_SUBSCRIPTION,
  SPEAKER_NOTES_SUBSCRIPTION,
} from './queries';
import {
  Content,
  BringBackButton,
  Header,
  HeaderActions,
  IconButton,
  Panel,
  PopOutMessage,
  SlideHeading,
  StateMessage,
} from './styles';
import NotesRenderer from '../notes-renderer/component';
import Settings from '../settings/component';
import SlideNavigator from '../navigation/component';
import { useSlideNavigation } from '../navigation/useSlideNavigation';
import {
  CurrentPageData,
  Messages,
  SpeakerNotesData,
} from './types';

export const SPEAKER_NOTES_PANEL_ID = 'presentation-notes';

interface SpeakerNotesPanelProps {
  isPresenter: boolean;
  messages: Messages;
  pluginApi: PluginApi;
}

const message = (messages: Messages, key: string, fallback: string): string => (
  messages[key] || fallback
);

const SpeakerNotesPanel: React.FC<SpeakerNotesPanelProps> = ({
  isPresenter,
  messages,
  pluginApi,
}) => {
  const panelRef = React.useRef<HTMLElement>(null);
  const [showSettings, setShowSettings] = React.useState(false);
  const popup = React.useSyncExternalStore(subscribeToPopup, getPopupSnapshot);
  const useSubscription = pluginApi.useCustomSubscription!;
  const notesResult = useSubscription<SpeakerNotesData>(SPEAKER_NOTES_SUBSCRIPTION);
  const currentPageResult = useSubscription<CurrentPageData>(CURRENT_PAGE_SUBSCRIPTION);
  const currentPage = currentPageResult.data?.pres_page_curr?.[0];
  const navigation = useSlideNavigation(pluginApi, currentPage, isPresenter, 'Panel');
  const note = notesResult.data?.pres_page_speakerNotes?.[0];

  const renderContent = () => {
    if (currentPageResult.loading || notesResult.loading) {
      return <StateMessage data-test="speaker-notes-loading">{message(messages, 'loading', 'Loading speaker notes...')}</StateMessage>;
    }
    if (currentPageResult.error || notesResult.error) {
      return <StateMessage data-test="speaker-notes-error">{message(messages, 'error', 'Speaker notes could not be loaded.')}</StateMessage>;
    }
    if (!currentPage) {
      return <StateMessage data-test="speaker-notes-no-presentation">{message(messages, 'noPresentation', 'No presentation is currently available.')}</StateMessage>;
    }
    if (!note?.speakerNotes.trim()) {
      return <StateMessage data-test="speaker-notes-empty">{message(messages, 'empty', 'This slide has no speaker notes.')}</StateMessage>;
    }
    return <NotesRenderer plainText={note.speakerNotes} structured={note.speakerNotesJson} testId="speaker-notes-text" />;
  };

  return (
    <Panel data-test="speaker-notes-panel" ref={panelRef}>
      <Header>
        <HeaderActions data-test="speaker-notes-header-actions">
          <IconButton aria-label={message(messages, 'readingSettings', 'Reading settings')} data-test="speaker-notes-settings-button" onClick={() => setShowSettings((value) => !value)} title={message(messages, 'readingSettings', 'Reading settings')} type="button"><i className="icon-bbb-settings" aria-hidden="true" /></IconButton>
          <IconButton
            aria-label={message(messages, 'popOut', 'Pop out speaker notes')}
            data-test="speaker-notes-popout"
            onClick={() => openOrFocus(message(messages, 'popupTitle', 'Speaker notes'), panelRef.current?.getBoundingClientRect().width)}
            title={message(messages, 'popOut', 'Pop out speaker notes')}
            type="button"
          >
            <i className="icon-bbb-popout_window" aria-hidden="true" />
          </IconButton>
        </HeaderActions>
      </Header>
      <Content>
        {showSettings && <Settings messages={messages} onClose={() => setShowSettings(false)} />}
        {popup.status === 'open' ? (
          <PopOutMessage data-test="speaker-notes-in-another-window">
            <StateMessage>{message(messages, 'inAnotherWindow', 'Speaker notes are open in another window.')}</StateMessage>
            <BringBackButton
              data-test="speaker-notes-bring-back"
              onClick={closePopup}
              type="button"
            >
              {message(messages, 'bringBack', 'Bring notes back')}
            </BringBackButton>
          </PopOutMessage>
        ) : (
          <>
            {popup.status === 'blocked' && (
              <StateMessage data-test="speaker-notes-popout-blocked">
                {message(messages, 'popOutBlocked', 'The browser blocked the pop-out window.')}
              </StateMessage>
            )}
            {currentPage && (
              <SlideHeading data-test="speaker-notes-slide-heading">
                {message(messages, 'slide', 'Slide')} {currentPage.num}
              </SlideHeading>
            )}
            {renderContent()}
          </>
        )}
      </Content>
      {currentPage && (
        <SlideNavigator
          currentPage={currentPage}
          isPresenter={isPresenter}
          messages={messages}
          navigation={navigation}
          pluginApi={pluginApi}
          testIdPrefix="speaker-notes"
        />
      )}
    </Panel>
  );
};

export default SpeakerNotesPanel;
