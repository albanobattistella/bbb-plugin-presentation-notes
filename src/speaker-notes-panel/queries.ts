export const SPEAKER_NOTES_SUBSCRIPTION = `
  subscription SpeakerNotes {
    pres_page_speakerNotes(where: {isCurrentPage: {_eq: true}}) {
      presentationId
      pageId
      num
      speakerNotes
      speakerNotesJson
      slideTitle
    }
  }
`;

export const NEXT_NOTES_SUBSCRIPTION = `
  subscription NextSpeakerNotes($presentationId: String!, $num: Int!) {
    pres_page_speakerNotes(where: {presentationId: {_eq: $presentationId}, num: {_eq: $num}}) {
      presentationId
      pageId
      num
      speakerNotes
      speakerNotesJson
      slideTitle
    }
  }
`;

export const CURRENT_PAGE_SUBSCRIPTION = `
  subscription CurrentPresentationPage {
    pres_page_curr(where: {isCurrentPage: {_eq: true}}) {
      presentationId
      pageId
      num
      totalPages
    }
  }
`;

export const PRESENTATION_PAGES_SUBSCRIPTION = `
  subscription PresentationPages($presentationId: String!, $pageNumbers: [Int!]!) {
    pres_page(
      where: {
        presentationId: {_eq: $presentationId},
        num: {_in: $pageNumbers}
      },
      order_by: {num: asc}
    ) {
      pageId
      num
      urlsJson
    }
  }
`;

// The plugin SDK tracks a custom mutation by its text, and a second hook with the same text never
// becomes ready. Each surface that navigates (side panel, pop-out) therefore names its own operation.
export const setPresentationPageMutation = (surface: string): string => `
  mutation SetPresentationPage${surface}($presentationId: String!, $pageId: String!) {
    presentationSetPage(presentationId: $presentationId, pageId: $pageId)
  }
`;
