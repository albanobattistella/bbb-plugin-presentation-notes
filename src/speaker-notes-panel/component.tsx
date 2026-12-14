import * as React from 'react';

import { PluginApi } from 'bigbluebutton-html-plugin-sdk';

import {
  close as closePopup,
  getSnapshot as getPopupSnapshot,
  openOrFocus,
  subscribe as subscribeToPopup,
} from '../popup/store';
import NotesView from '../notes-view/component';
import {
  BringBackButton,
  PopOutButton,
  Panel,
  PopOutMessage,
  StateMessage,
} from './styles';
import { Messages } from './types';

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
  const popup = React.useSyncExternalStore(subscribeToPopup, getPopupSnapshot);

  const popOutButton = (
    <PopOutButton
      aria-label={message(messages, 'popOut', 'Pop out speaker notes')}
      data-test="speaker-notes-popout"
      onClick={() => openOrFocus(message(messages, 'popupTitle', 'Speaker notes'), panelRef.current?.getBoundingClientRect().width)}
      title={message(messages, 'popOut', 'Pop out speaker notes')}
      type="button"
    >
      <i className="icon-bbb-popout_window" aria-hidden="true" />
    </PopOutButton>
  );

  let replacement: React.ReactNode = null;
  if (popup.status === 'open') {
    replacement = (
      <PopOutMessage data-test="speaker-notes-in-another-window">
        <StateMessage>{message(messages, 'inAnotherWindow', 'Speaker notes are open in another window.')}</StateMessage>
        <BringBackButton data-test="speaker-notes-bring-back" onClick={closePopup} type="button">
          {message(messages, 'bringBack', 'Bring notes back')}
        </BringBackButton>
      </PopOutMessage>
    );
  }

  return (
    <Panel data-test="speaker-notes-panel" ref={panelRef}>
      <NotesView
        indicatorAction={popOutButton}
        isPresenter={isPresenter}
        messages={messages}
        notice={popup.status === 'blocked' && (
          <StateMessage data-test="speaker-notes-popout-blocked">
            {message(messages, 'popOutBlocked', 'The browser blocked the pop-out window.')}
          </StateMessage>
        )}
        pluginApi={pluginApi}
        replacement={replacement}
        surface="Panel"
        testIdPrefix="speaker-notes"
      />
    </Panel>
  );
};

export default SpeakerNotesPanel;
