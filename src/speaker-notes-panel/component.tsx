import * as React from 'react';

import { PluginApi } from 'bigbluebutton-html-plugin-sdk';

import {
  CURRENT_PAGE_SUBSCRIPTION,
  PRESENTATION_PAGES_SUBSCRIPTION,
  SET_PRESENTATION_PAGE_MUTATION,
  SPEAKER_NOTES_SUBSCRIPTION,
} from './queries';
import {
  Content,
  Counter,
  Header,
  HeaderActions,
  IconButton,
  NavigationButton,
  Navigator,
  Notes,
  Panel,
  SlideHeading,
  StateMessage,
  Thumbnail,
  ThumbnailPlaceholder,
} from './styles';
import {
  CurrentPageData,
  Messages,
  PresentationPage,
  PresentationPagesData,
  SetPageVariables,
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

const authenticatedUrl = (url: string, sessionToken?: string): string => {
  if (!sessionToken) return url;
  const authenticated = new URL(url);
  authenticated.searchParams.set('sessionToken', sessionToken);
  return authenticated.toString();
};

const SpeakerNotesPanel: React.FC<SpeakerNotesPanelProps> = ({
  isPresenter,
  messages,
  pluginApi,
}) => {
  const [expanded, setExpanded] = React.useState(false);
  const useSubscription = pluginApi.useCustomSubscription!;
  const useMutation = pluginApi.useCustomMutation!;
  const notesResult = useSubscription<SpeakerNotesData>(SPEAKER_NOTES_SUBSCRIPTION);
  const currentPageResult = useSubscription<CurrentPageData>(CURRENT_PAGE_SUBSCRIPTION);
  const currentPage = currentPageResult.data?.pres_page_curr?.[0];
  const pageNumbers = currentPage
    ? [currentPage.num - 1, currentPage.num + 1].filter(
      (pageNumber) => pageNumber > 0 && pageNumber <= currentPage.totalPages,
    )
    : [];
  const pagesResult = useSubscription<PresentationPagesData>(PRESENTATION_PAGES_SUBSCRIPTION, {
    variables: {
      presentationId: currentPage?.presentationId || '',
      pageNumbers: isPresenter ? pageNumbers : [],
    },
  });
  const [setPage, setPageResult] = useMutation<SetPageVariables>(SET_PRESENTATION_PAGE_MUTATION);
  const note = notesResult.data?.pres_page_speakerNotes?.[0];
  const pages = pagesResult.data?.pres_page || [];
  const previousPage = pages.find((page) => page.num === (currentPage?.num || 0) - 1);
  const nextPage = pages.find((page) => page.num === (currentPage?.num || 0) + 1);
  const mutationLoading = Boolean((setPageResult as { loading?: boolean } | null)?.loading);

  const navigateTo = React.useCallback((page?: PresentationPage) => {
    if (!isPresenter || !currentPage || !page || !setPage) return;
    setPage({
      variables: {
        presentationId: currentPage.presentationId,
        pageId: page.pageId,
      },
    });
  }, [currentPage, isPresenter, setPage]);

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
    return <Notes data-test="speaker-notes-text">{note.speakerNotes}</Notes>;
  };

  const renderThumbnail = (page: PresentationPage | undefined, label: string) => {
    const thumbnailUrl = page?.urlsJson?.thumb;
    if (!thumbnailUrl) return <ThumbnailPlaceholder aria-hidden="true" />;
    return (
      <Thumbnail
        alt={label}
        src={authenticatedUrl(thumbnailUrl, pluginApi.getSessionToken?.())}
      />
    );
  };

  const previousDisabled = !isPresenter || !previousPage || mutationLoading;
  const nextDisabled = !isPresenter || !nextPage || mutationLoading;

  return (
    <Panel expanded={expanded} data-test="speaker-notes-panel">
      <Header>
        <HeaderActions>
          <IconButton
            aria-label={message(messages, 'expand', 'Expand panel')}
            aria-pressed={expanded}
            data-test="speaker-notes-expand"
            onClick={() => setExpanded((value) => !value)}
            title={message(messages, 'expand', 'Expand panel')}
            type="button"
          >
            {expanded ? '↙' : '↗'}
          </IconButton>
          <IconButton
            aria-label={message(messages, 'popOutUnavailable', 'Pop-out window is not available yet')}
            data-test="speaker-notes-popout"
            disabled
            title={message(messages, 'popOutUnavailable', 'Pop-out window is not available yet')}
            type="button"
          >
            ▣
          </IconButton>
        </HeaderActions>
      </Header>
      <Content>
        {currentPage && (
          <SlideHeading data-test="speaker-notes-slide-heading">
            {message(messages, 'slide', 'Slide')} {currentPage.num}
          </SlideHeading>
        )}
        {renderContent()}
      </Content>
      {currentPage && (
        <Navigator data-test="speaker-notes-navigator">
          <NavigationButton
            aria-label={message(messages, 'previous', 'Previous')}
            data-test="speaker-notes-previous"
            disabled={previousDisabled}
            onClick={() => navigateTo(previousPage)}
            type="button"
          >
            {isPresenter && renderThumbnail(previousPage, message(messages, 'previousSlide', 'Previous slide'))}
            <span>{message(messages, 'previous', 'Previous')}</span>
          </NavigationButton>
          <Counter data-test="speaker-notes-counter">
            {currentPage.num}/{currentPage.totalPages}
          </Counter>
          <NavigationButton
            aria-label={message(messages, 'next', 'Next')}
            data-test="speaker-notes-next"
            disabled={nextDisabled}
            onClick={() => navigateTo(nextPage)}
            type="button"
          >
            {isPresenter && renderThumbnail(nextPage, message(messages, 'nextSlide', 'Next slide'))}
            <span>{message(messages, 'next', 'Next')}</span>
          </NavigationButton>
        </Navigator>
      )}
    </Panel>
  );
};

export default SpeakerNotesPanel;
