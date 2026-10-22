export const SPEAKER_NOTES_SUBSCRIPTION = `
  subscription SpeakerNotes {
    pres_page_speakerNotes(where: {isCurrentPage: {_eq: true}}) {
      presentationId
      pageId
      num
      speakerNotes
      speakerNotesJson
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

export const SET_PRESENTATION_PAGE_MUTATION = `
  mutation SetPresentationPage($presentationId: String!, $pageId: String!) {
    presentationSetPage(presentationId: $presentationId, pageId: $pageId)
  }
`;
