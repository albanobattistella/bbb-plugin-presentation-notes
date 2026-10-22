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
interface SettingsProps { onClose: () => void }
const Settings: React.FC<SettingsProps> = ({ onClose }) => {
  const settings = React.useSyncExternalStore(subscribe, getSnapshot);
  const theme = useTheme();
  const families: Array<[FontFamily, string]> = [['default', 'Default'], ['sans-serif', 'Sans-serif'], ['serif', 'Serif'], ['monospace', 'Monospace']];
  return <Form $dark={theme === 'dark'} data-test="speaker-notes-settings">
    <strong>Reading settings</strong>
    <Row><span>Font family</span><FamilyChoices>{families.map(([value, label]) => <FamilyButton key={value} $selected={settings.family === value} onClick={() => setSettings({ ...settings, family: value })} type="button">{label}</FamilyButton>)}</FamilyChoices></Row>
    <Row><span>Size</span><RangeControl><input aria-label="Font size" max="48" min="10" onChange={(event) => setSettings({ ...settings, size: Number(event.target.value) })} type="range" value={settings.size} /><output>{settings.size}px</output></RangeControl></Row>
    <Row><span>Color</span><span><input aria-label="Text color" disabled={settings.color === 'auto'} onChange={(event) => setSettings({ ...settings, color: event.target.value })} type="color" value={settings.color === 'auto' ? '#1f2937' : settings.color} /> <label><input checked={settings.color === 'auto'} onChange={(event) => setSettings({ ...settings, color: event.target.checked ? 'auto' : '#1f2937' })} type="checkbox" /> Automatic</label></span></Row>
    <Choices><Button onClick={resetSettings} type="button">Reset to defaults</Button><Button onClick={onClose} type="button">Close</Button></Choices>
  </Form>;
};
export default Settings;
