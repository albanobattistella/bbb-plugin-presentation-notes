import * as React from 'react';

import { PluginApi } from 'bigbluebutton-html-plugin-sdk';

import {
  ArrowButton,
  ArrowButtons,
  UpNext,
  UpNextLabel,
  UpNextText,
  UpNextThumbnail,
  UpNextTitle,
} from '../speaker-notes-panel/styles';
import { Messages, SpeakerNotePage } from '../speaker-notes-panel/types';
import { SlideNavigation } from './useSlideNavigation';

interface UpNextFooterProps {
  dark?: boolean;
  hasNextSlide: boolean;
  messages: Messages;
  navigation: SlideNavigation;
  nextNote?: SpeakerNotePage;
  nextSlideNumber: number;
  pluginApi: PluginApi;
  testIdPrefix: string;
}

const message = (messages: Messages, key: string, fallback: string): string => (
  messages[key] || fallback
);

const authenticatedUrl = (url: string, sessionToken?: string): string => {
  if (!sessionToken) return url;
  const authenticated = new URL(url);
  authenticated.searchParams.set('sessionToken', sessionToken);
  return authenticated.toString();
};

// Footer shared by the side panel and the pop-out: the next slide (thumbnail and title) with the
// previous/next arrows that move the meeting slide for the presenter.
const UpNextFooter: React.FC<UpNextFooterProps> = ({
  dark = false,
  hasNextSlide,
  messages,
  navigation,
  nextNote,
  nextSlideNumber,
  pluginApi,
  testIdPrefix,
}) => {
  const thumbnailUrl = hasNextSlide ? navigation.nextPage?.urlsJson?.thumb : undefined;
  const nextTitle = nextNote?.slideTitle?.trim()
    || `${message(messages, 'slide', 'Slide')} ${nextSlideNumber}`;

  return (
    <UpNext $dark={dark} data-test={`${testIdPrefix}-up-next`}>
      {thumbnailUrl && (
        <UpNextThumbnail
          $dark={dark}
          alt={message(messages, 'nextSlide', 'Next slide')}
          src={authenticatedUrl(thumbnailUrl, pluginApi.getSessionToken?.())}
        />
      )}
      <UpNextText>
        <UpNextLabel $dark={dark} data-test={`${testIdPrefix}-up-next-label`}>
          {message(messages, 'upNext', 'Up next')}
        </UpNextLabel>
        <UpNextTitle data-test={`${testIdPrefix}-up-next-title`} title={hasNextSlide ? nextTitle : undefined}>
          {hasNextSlide ? nextTitle : message(messages, 'lastSlide', 'This is the last slide.')}
        </UpNextTitle>
      </UpNextText>
      <ArrowButtons data-test={`${testIdPrefix}-navigator`}>
        <ArrowButton
          $dark={dark}
          aria-label={message(messages, 'previousSlide', 'Previous slide')}
          data-test={`${testIdPrefix}-previous`}
          disabled={navigation.previousDisabled}
          onClick={() => navigation.goTo(navigation.previousPage)}
          title={message(messages, 'previousSlide', 'Previous slide')}
          type="button"
        >
          <i className="icon-bbb-left_arrow" aria-hidden="true" />
        </ArrowButton>
        <ArrowButton
          $dark={dark}
          aria-label={message(messages, 'nextSlide', 'Next slide')}
          data-test={`${testIdPrefix}-next`}
          disabled={navigation.nextDisabled}
          onClick={() => navigation.goTo(navigation.nextPage)}
          title={message(messages, 'nextSlide', 'Next slide')}
          type="button"
        >
          <i className="icon-bbb-right_arrow" aria-hidden="true" />
        </ArrowButton>
      </ArrowButtons>
    </UpNext>
  );
};

export default UpNextFooter;
