import * as React from 'react';

import { PluginApi } from 'bigbluebutton-html-plugin-sdk';

import NotesView from '../notes-view/component';
import { IconButton, PopupPanel, TitleBar } from '../speaker-notes-panel/styles';
import { Messages } from '../speaker-notes-panel/types';
import { useTheme } from '../theme/useTheme';
import { FitController, fitPopupWindow, isSettledWindowGeometry } from './fit';
import { close as closePopup } from './store';

interface PopupContentProps {
  isPresenter: boolean;
  messages: Messages;
  pluginApi: PluginApi;
  popupWindow: Window;
}

const message = (messages: Messages, key: string, fallback: string): string => (
  messages[key] || fallback
);

// The pop-out shows the same notes view as the side panel, under the title bar that the meeting
// draws for the side panel; only its header action differs (bring the notes back).
const PopupContent: React.FC<PopupContentProps> = ({
  isPresenter,
  messages,
  pluginApi,
  popupWindow,
}) => {
  const theme = useTheme();
  const dark = theme === 'dark';
  const fitController = React.useRef(new FitController());
  const background = dark ? '#181a1b' : '#ffffff';
  const color = dark ? '#f5f5f5' : '#1f2937';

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

  const fit = React.useCallback(() => {
    fitPopupWindow(popupWindow, fitController.current);
  }, [popupWindow]);

  React.useEffect(() => {
    popupWindow.document.body.style.background = background;
    popupWindow.document.body.style.color = color;
    return undefined;
  }, [background, color, popupWindow]);

  const bringBackButton = (
    <IconButton
      $dark={dark}
      aria-label={message(messages, 'bringBackToPanel', 'Bring notes back to the panel')}
      data-test="speaker-notes-popup-bring-back"
      onClick={closePopup}
      title={message(messages, 'bringBackToPanel', 'Bring notes back to the panel')}
      type="button"
    >
      <i className="icon-bbb-exit_fullscreen" aria-hidden="true" />
    </IconButton>
  );

  return (
    <PopupPanel $background={background} $color={color} data-test="speaker-notes-popup">
      <TitleBar $dark={dark} data-test="speaker-notes-popup-title-bar">
        {message(messages, 'title', 'SPEAKER NOTES')}
      </TitleBar>
      <NotesView
        dark={dark}
        headerAction={bringBackButton}
        isPresenter={isPresenter}
        keyboardWindow={popupWindow}
        messages={messages}
        onLayoutChange={fit}
        pluginApi={pluginApi}
        surface="Popup"
        testIdPrefix="speaker-notes-popup"
      />
    </PopupPanel>
  );
};

export default PopupContent;
