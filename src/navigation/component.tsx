import * as React from 'react';

import { PluginApi } from 'bigbluebutton-html-plugin-sdk';

import {
  Counter,
  NavigationButton,
  Navigator,
  Thumbnail,
  ThumbnailPlaceholder,
} from '../speaker-notes-panel/styles';
import { CurrentPage, Messages, PresentationPage } from '../speaker-notes-panel/types';
import { SlideNavigation } from './useSlideNavigation';

interface SlideNavigatorProps {
  currentPage: CurrentPage;
  dark?: boolean;
  isPresenter: boolean;
  messages: Messages;
  navigation: SlideNavigation;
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

const SlideNavigator: React.FC<SlideNavigatorProps> = ({
  currentPage,
  dark = false,
  isPresenter,
  messages,
  navigation,
  pluginApi,
  testIdPrefix,
}) => {
  const renderThumbnail = (page: PresentationPage | undefined, label: string) => {
    const thumbnailUrl = page?.urlsJson?.thumb;
    if (!thumbnailUrl) return <ThumbnailPlaceholder $dark={dark} aria-hidden="true" />;
    return (
      <Thumbnail
        $dark={dark}
        alt={label}
        src={authenticatedUrl(thumbnailUrl, pluginApi.getSessionToken?.())}
      />
    );
  };

  return (
    <Navigator $dark={dark} data-test={`${testIdPrefix}-navigator`}>
      <NavigationButton
        $dark={dark}
        aria-label={message(messages, 'previous', 'Previous')}
        data-test={`${testIdPrefix}-previous`}
        disabled={navigation.previousDisabled}
        onClick={() => navigation.goTo(navigation.previousPage)}
        type="button"
      >
        {isPresenter && renderThumbnail(navigation.previousPage, message(messages, 'previousSlide', 'Previous slide'))}
        <span>{message(messages, 'previous', 'Previous')}</span>
      </NavigationButton>
      <Counter $dark={dark} data-test={`${testIdPrefix}-counter`}>
        {currentPage.num}/{currentPage.totalPages}
      </Counter>
      <NavigationButton
        $dark={dark}
        aria-label={message(messages, 'next', 'Next')}
        data-test={`${testIdPrefix}-next`}
        disabled={navigation.nextDisabled}
        onClick={() => navigation.goTo(navigation.nextPage)}
        type="button"
      >
        {isPresenter && renderThumbnail(navigation.nextPage, message(messages, 'nextSlide', 'Next slide'))}
        <span>{message(messages, 'next', 'Next')}</span>
      </NavigationButton>
    </Navigator>
  );
};

export default SlideNavigator;
