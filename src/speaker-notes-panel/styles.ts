import styled from 'styled-components';

export const Panel = styled.section`
  color: #1f2937;
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 420px;
  width: 100%;
`;

export const Header = styled.header<{ $dark?: boolean }>`
  align-items: center;
  border-bottom: 1px solid ${({ $dark }) => $dark ? '#33373a' : '#e5e7eb'};
  display: flex;
  justify-content: flex-end;
  min-height: 44px;
  padding: 0 12px;
`;

export const HeaderActions = styled.div`
  display: flex;
  gap: 4px;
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
    color: ${({ $dark }) => $dark ? '#93c5fd' : '#1d4ed8'};
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.42;
  }
`;

export const Content = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 24px 28px;
`;

export const SlideHeading = styled.div`
  margin: 0 0 18px;
`;

export const SlideLabel = styled.div<{ $dark?: boolean }>`
  color: ${({ $dark }) => $dark ? '#aeb4bc' : '#667085'};
  font-size: 13px;
  line-height: 1.4;
`;

export const SlideTitle = styled.h3`
  color: inherit;
  font-size: 16px;
  font-weight: 600;
  line-height: 1.35;
  margin: 2px 0 0;
`;

export const ModeToggle = styled.div<{ $dark?: boolean }>`
  background: ${({ $dark }) => $dark ? '#26292b' : '#f2f4f7'};
  border-radius: 6px;
  display: inline-flex;
  gap: 2px;
  margin: 0 0 14px;
  padding: 2px;
`;

export const ModeButton = styled.button<{ $dark?: boolean; $selected: boolean }>`
  background: ${({ $dark, $selected }) => {
    if (!$selected) return 'transparent';
    return $dark ? '#3a3f44' : '#ffffff';
  }};
  border: 0;
  border-radius: 4px;
  box-shadow: ${({ $selected }) => $selected ? '0 1px 2px rgba(16, 24, 40, 0.12)' : 'none'};
  color: inherit;
  cursor: pointer;
  font: inherit;
  font-size: 13px;
  padding: 4px 12px;
`;

export const TitleBar = styled.div<{ $dark?: boolean }>`
  align-items: center;
  border-bottom: 1px solid ${({ $dark }) => $dark ? '#33373a' : '#e5e7eb'};
  display: flex;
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
  background: #1d4ed8;
  border: 0;
  border-radius: 4px;
  color: #fff;
  cursor: pointer;
  font-size: 14px;
  padding: 8px 12px;

  &:hover, &:focus-visible {
    background: #1e40af;
  }
`;

export const Navigator = styled.footer<{ $dark?: boolean }>`
  align-items: center;
  background: ${({ $dark }) => $dark ? '#26292b' : '#f6f7fb'};
  border-radius: 8px;
  display: grid;
  gap: 6px;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  margin: 12px;
  min-height: 112px;
  padding: 10px;
`;

export const NavigationButton = styled.button<{ $dark?: boolean }>`
  align-items: center;
  background: transparent;
  border: 0;
  color: ${({ $dark }) => $dark ? '#c4c9d1' : '#667085'};
  cursor: pointer;
  display: flex;
  flex-direction: column;
  font-size: 12px;
  gap: 6px;
  min-width: 0;

  &:disabled {
    cursor: not-allowed;
    opacity: 0.5;
  }
`;

export const Thumbnail = styled.img<{ $dark?: boolean }>`
  background: ${({ $dark }) => $dark ? '#3a3f44' : '#dce4f2'};
  border: 2px solid transparent;
  border-radius: 3px;
  display: block;
  aspect-ratio: 5 / 3;
  height: auto;
  max-height: 72px;
  object-fit: contain;
  width: 100%;
`;

export const ThumbnailPlaceholder = styled.span<{ $dark?: boolean }>`
  align-items: center;
  background: ${({ $dark }) => $dark ? '#3a3f44' : '#e5eaf2'};
  border-radius: 3px;
  display: flex;
  aspect-ratio: 5 / 3;
  height: auto;
  justify-content: center;
  width: 100%;
`;

export const Counter = styled.span<{ $dark?: boolean }>`
  color: ${({ $dark }) => $dark ? '#e5e7eb' : '#344054'};
  font-size: 14px;
  font-variant-numeric: tabular-nums;
  text-align: center;
  white-space: nowrap;
`;
