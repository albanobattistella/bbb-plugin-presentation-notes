import styled from 'styled-components';

// One colour for every line and outline: the BBB separator token in light (the same line BBB draws under the
// panel header), and one dark grey for the pop-out's dark theme. The pop-out window has no BBB CSS variables,
// so the fallback gives it the same light value.
const strokeColor = ({ $dark }: { $dark?: boolean }) => ($dark ? '#33373a' : 'var(--color-border, #B8C9D8)');

export const Panel = styled.section`
  color: #1f2937;
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 420px;
  width: 100%;
`;

export const IconButton = styled.button<{ $dark?: boolean }>`
  align-items: center;
  background: transparent;
  border: 0;
  border-radius: 4px;
  color: inherit;
  cursor: pointer;
  display: inline-flex;
  font-size: 18px;
  height: 32px;
  justify-content: center;
  width: 32px;

  &:hover:not(:disabled), &:focus-visible {
    background: ${({ $dark }) => $dark ? '#2b2f33' : '#eef2f6'};
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.42;
  }
`;

export const Content = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 16px;
`;

export const SlideTitle = styled.h3`
  color: inherit;
  font-size: 18px;
  font-weight: 700;
  line-height: 1.3;
  margin: 0 0 12px;
`;

export const TitleBar = styled.div<{ $dark?: boolean }>`
  align-items: center;
  border-bottom: 1px solid ${strokeColor};
  display: flex;
  justify-content: space-between;
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 0.02em;
  min-height: 52px;
  padding: 0 16px;
  text-transform: uppercase;
`;

export const StateMessage = styled.p`
  color: inherit;
  font-size: 14px;
  line-height: 1.5;
  margin: 0;
`;

export const PopupPanel = styled.section<{ $background: string; $color: string }>`
  background: ${({ $background }) => $background};
  box-sizing: border-box;
  color: ${({ $color }) => $color};
  display: flex;
  flex-direction: column;
  font-family: "Source Sans Pro", Arial, sans-serif;
  height: 100%;
`;

export const PopOutMessage = styled.div`
  align-items: flex-start;
  display: flex;
  flex-direction: column;
  gap: 16px;
`;

export const BringBackButton = styled.button`
  background: var(--btn-primary-bg, #0F70D7);
  border: 0;
  border-radius: 4px;
  color: #fff;
  cursor: pointer;
  font-size: 14px;
  padding: 8px 12px;

  &:hover, &:focus-visible {
    background: var(--btn-primary-hover-bg, #0C57A7);
  }
`;

export const UpNext = styled.footer<{ $dark?: boolean }>`
  align-items: center;
  border: 1px solid ${strokeColor};
  border-radius: 10px;
  display: flex;
  gap: 10px;
  margin: 12px 16px;
  min-height: 72px;
  padding: 10px;
`;

export const UpNextThumbnail = styled.img<{ $dark?: boolean }>`
  background: ${({ $dark }) => $dark ? '#3a3f44' : '#eef2f6'};
  border: 1px solid ${strokeColor};
  border-radius: 4px;
  display: block;
  flex: 0 0 auto;
  height: 54px;
  object-fit: contain;
  width: 90px;
`;

export const UpNextText = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
`;

export const UpNextLabel = styled.span<{ $dark?: boolean }>`
  color: ${({ $dark }) => $dark ? '#aeb4bc' : '#667085'};
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
`;

export const UpNextTitle = styled.span`
  color: inherit;
  font-size: 14px;
  font-weight: 600;
  line-height: 1.3;
  display: -webkit-box;
  overflow: hidden;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
`;

export const ArrowButtons = styled.div`
  display: flex;
  flex: 0 0 auto;
  gap: 2px;
`;

export const ArrowButton = styled.button<{ $dark?: boolean }>`
  align-items: center;
  background: transparent;
  border: 0;
  border-radius: 4px;
  color: inherit;
  cursor: pointer;
  display: inline-flex;
  font-size: 18px;
  height: 32px;
  justify-content: center;
  width: 28px;

  &:hover:not(:disabled), &:focus-visible {
    background: ${({ $dark }) => $dark ? '#2b2f33' : '#eef2f6'};
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.35;
  }
`;

// Fixed above the scrolling notes, with the same 16 px inset as the BBB panel header and its separator line.
export const CommandBar = styled.div<{ $dark?: boolean }>`
  align-items: center;
  border-bottom: 1px solid ${strokeColor};
  display: flex;
  flex: 0 0 auto;
  gap: 8px;
  justify-content: space-between;
  padding: 12px 16px;
`;

export const Counter = styled.span<{ $dark?: boolean }>`
  align-items: center;
  color: ${({ $dark }) => $dark ? '#aeb4bc' : '#667085'};
  display: inline-flex;
  height: 32px;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  white-space: nowrap;
`;

export const FontButtons = styled.div<{ $dark?: boolean }>`
  border: 1px solid ${strokeColor};
  border-radius: 8px;
  display: inline-flex;
  overflow: hidden;

  button + button {
    border-left: 1px solid ${strokeColor};
  }
`;

export const FontButton = styled.button<{ $dark?: boolean }>`
  align-items: center;
  background: transparent;
  border: 0;
  color: inherit;
  cursor: pointer;
  display: inline-flex;
  font-size: 16px;
  height: 30px;
  justify-content: center;
  width: 34px;

  &:hover:not(:disabled), &:focus-visible {
    background: ${({ $dark }) => $dark ? '#2b2f33' : '#eef2f6'};
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.35;
  }
`;

// Same frame as the font buttons, so the pop-out reads as part of one control group.
export const PopOutButton = styled(IconButton)<{ $dark?: boolean }>`
  border: 1px solid ${strokeColor};
  border-radius: 8px;
  box-sizing: border-box;
`;

export const IndicatorActions = styled.div`
  align-items: center;
  display: flex;
  gap: 4px;
`;
