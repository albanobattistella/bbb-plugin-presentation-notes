export interface SpeakerNotePage {
  presentationId: string;
  pageId: string;
  num: number;
  speakerNotes: string;
  speakerNotesJson: unknown;
  slideTitle?: string | null;
}

export interface SpeakerNotesData {
  pres_page_speakerNotes: SpeakerNotePage[];
}

export interface CurrentPage {
  presentationId: string;
  pageId: string;
  num: number;
  totalPages: number;
}

export interface CurrentPageData {
  pres_page_curr: CurrentPage[];
}

export interface PresentationPage {
  pageId: string;
  num: number;
  urlsJson: {
    thumb?: string;
  };
}

export interface PresentationPagesData {
  pres_page: PresentationPage[];
}

export interface SetPageVariables {
  presentationId: string;
  pageId: string;
}

export type Messages = Record<string, string>;
