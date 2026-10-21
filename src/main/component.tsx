import * as React from 'react';
import * as ReactDOM from 'react-dom/client';

import {
  BbbPluginSdk,
  GenericContentSidekickArea,
  PluginApi,
} from 'bigbluebutton-html-plugin-sdk';

import SpeakerNotesPanel, {
  SPEAKER_NOTES_PANEL_ID,
} from '../speaker-notes-panel/component';

interface MainComponentProps {
  pluginUuid: string;
}

function MainComponent(
  { pluginUuid: uuid }: MainComponentProps,
): React.ReactElement<MainComponentProps> {
  BbbPluginSdk.initialize(uuid);
  const pluginApi: PluginApi = BbbPluginSdk.getPluginApi(uuid);
  const currentUserResult = pluginApi.useCurrentUser!();
  const localeMessages = pluginApi.useLocaleMessages!();
  const currentUser = currentUserResult?.data;
  const isModerator = currentUser?.role === 'MODERATOR';
  const canReadNotes = Boolean(currentUser?.presenter || isModerator);
  const messages = localeMessages.messages || {};

  React.useEffect(() => {
    if (!canReadNotes || !currentUser) {
      pluginApi.setGenericContentItems([]);
      return;
    }

    pluginApi.setGenericContentItems([
      new GenericContentSidekickArea({
        id: SPEAKER_NOTES_PANEL_ID,
        name: messages.menuLabel || 'Speaker notes',
        section: messages.section || 'Presentation',
        buttonIcon: 'presentation',
        open: false,
        dataTest: 'speaker-notes-sidebar-button',
        contentFunction: (element: HTMLElement) => {
          const root = ReactDOM.createRoot(element);
          root.render(
            <SpeakerNotesPanel
              isPresenter={currentUser.presenter}
              messages={messages}
              pluginApi={pluginApi}
            />,
          );
          return root;
        },
      }),
    ]);

    return () => {
      pluginApi.setGenericContentItems([]);
    };
  }, [canReadNotes, currentUser?.presenter, currentUser?.role, localeMessages.currentLocale]);

  return null;
}

export default MainComponent;
