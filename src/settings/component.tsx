import * as React from 'react';
import styled from 'styled-components';
import { FontFamily, getSnapshot, resetSettings, setSettings, subscribe } from './store';
import { useTheme } from '../theme/useTheme';

const Form = styled.div<{ $dark: boolean }>`box-sizing: border-box; color: ${({ $dark }) => $dark ? '#f5f5f5' : '#1f2937'}; display: grid; font-family: "Source Sans Pro", Arial, sans-serif; font-size: 14px; gap: 8px; padding: 12px; width: 100%;`;
const Row = styled.div`align-items: center; display: grid; gap: 4px; grid-template-columns: 60px minmax(0, 1fr); min-width: 0;`;
const Choices = styled.div`display: flex; flex-wrap: wrap; gap: 5px;`;
const FamilyChoices = styled(Choices)`min-width: 0;`;
const RangeControl = styled.span`align-items: center; display: grid; gap: 6px; grid-template-columns: minmax(0, 1fr) auto; min-width: 0;
  input { margin: 0; min-width: 0; width: 100%; }
`;
const Button = styled.button<{ $selected?: boolean }>`background: ${({ $selected }) => $selected ? '#1d4ed8' : 'rgba(127, 127, 127, 0.18)'}; border: 0; border-radius: 4px; color: ${({ $selected }) => $selected ? '#fff' : 'inherit'}; cursor: pointer; font: inherit; min-width: 0; padding: 6px 5px; white-space: nowrap;`;
const FamilyButton = styled(Button)`flex: 1 0 auto; padding-inline: 8px;`;
interface SettingsProps { messages?: Record<string, string>; onClose: () => void }
const Settings: React.FC<SettingsProps> = ({ messages = {}, onClose }) => {
  const settings = React.useSyncExternalStore(subscribe, getSnapshot);
  const theme = useTheme();
  const text = (key: string, fallback: string): string => messages[key] || fallback;
  const families: Array<[FontFamily, string]> = [
    ['default', text('fontFamilyDefault', 'Default')],
    ['sans-serif', text('fontFamilySansSerif', 'Sans-serif')],
    ['serif', text('fontFamilySerif', 'Serif')],
    ['monospace', text('fontFamilyMonospace', 'Monospace')],
  ];
  return <Form $dark={theme === 'dark'} data-test="speaker-notes-settings">
    <strong>{text('readingSettings', 'Reading settings')}</strong>
    <Row><span>{text('fontFamily', 'Font family')}</span><FamilyChoices>{families.map(([value, label]) => <FamilyButton key={value} $selected={settings.family === value} onClick={() => setSettings({ ...settings, family: value })} type="button">{label}</FamilyButton>)}</FamilyChoices></Row>
    <Row><span>{text('size', 'Size')}</span><RangeControl><input aria-label={text('fontSize', 'Font size')} max="48" min="10" onChange={(event) => setSettings({ ...settings, size: Number(event.target.value) })} type="range" value={settings.size} /><output>{settings.size}px</output></RangeControl></Row>
    <Row><span>{text('color', 'Color')}</span><span><input aria-label={text('textColor', 'Text color')} disabled={settings.color === 'auto'} onChange={(event) => setSettings({ ...settings, color: event.target.value })} type="color" value={settings.color === 'auto' ? '#1f2937' : settings.color} /> <label><input checked={settings.color === 'auto'} onChange={(event) => setSettings({ ...settings, color: event.target.checked ? 'auto' : '#1f2937' })} type="checkbox" /> {text('automaticColor', 'Automatic')}</label></span></Row>
    <Choices><Button onClick={resetSettings} type="button">{text('resetDefaults', 'Reset to defaults')}</Button><Button onClick={onClose} type="button">{text('close', 'Close')}</Button></Choices>
  </Form>;
};
export default Settings;
