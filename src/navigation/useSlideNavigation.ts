import * as React from 'react';

import { PluginApi } from 'bigbluebutton-html-plugin-sdk';

import {
  PRESENTATION_PAGES_SUBSCRIPTION,
  setPresentationPageMutation,
} from '../speaker-notes-panel/queries';
import {
  CurrentPage,
  PresentationPage,
  PresentationPagesData,
  SetPageVariables,
} from '../speaker-notes-panel/types';

export interface SlideNavigation {
  previousPage?: PresentationPage;
  nextPage?: PresentationPage;
  previousDisabled: boolean;
  nextDisabled: boolean;
  goTo: (page?: PresentationPage) => void;
  step: (direction: number) => boolean;
}

// Previous/next slide of the current presentation and the action that moves the presenter
// there; shared by the side panel and the pop-out so both offer the same navigation.
export type NavigationSurface = 'Panel' | 'Popup';

export const useSlideNavigation = (
  pluginApi: PluginApi,
  currentPage: CurrentPage | undefined,
  isPresenter: boolean,
  surface: NavigationSurface,
): SlideNavigation => {
  const useSubscription = pluginApi.useCustomSubscription!;
  const useMutation = pluginApi.useCustomMutation!;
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
  const [setPage, setPageResult] = useMutation<SetPageVariables>(setPresentationPageMutation(surface));
  const pages = pagesResult.data?.pres_page || [];
  const previousPage = pages.find((page) => page.num === (currentPage?.num || 0) - 1);
  const nextPage = pages.find((page) => page.num === (currentPage?.num || 0) + 1);
  const mutationLoading = Boolean((setPageResult as { loading?: boolean } | null)?.loading);
  const previousDisabled = !isPresenter || !previousPage || mutationLoading;
  const nextDisabled = !isPresenter || !nextPage || mutationLoading;

  const goTo = React.useCallback((page?: PresentationPage) => {
    if (!isPresenter || !currentPage || !page || !setPage) return;
    setPage({
      variables: {
        presentationId: currentPage.presentationId,
        pageId: page.pageId,
      },
    });
  }, [currentPage, isPresenter, setPage]);

  const step = (direction: number): boolean => {
    if (direction > 0 && !nextDisabled) {
      goTo(nextPage);
      return true;
    }
    if (direction < 0 && !previousDisabled) {
      goTo(previousPage);
      return true;
    }
    return false;
  };

  return { previousPage, nextPage, previousDisabled, nextDisabled, goTo, step };
};
