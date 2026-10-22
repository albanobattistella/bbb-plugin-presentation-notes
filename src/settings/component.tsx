import * as React from 'react';
import styled from 'styled-components';
import { DEFAULT_SETTINGS, FontFamily, getSnapshot, resetSettings, setSettings, subscribe } from './store';

const Form = styled.div`display: grid; gap: 14px; padding: 16px;`;
const Row = styled.label`align-items: center; display: grid; gap: 10px; grid-template-columns: 110px minmax(0, 1fr);`;
const Choices = styled.div`display: flex; flex-wrap: wrap; gap: 5px;`;
const Button = styled.button<{ $selected?: boolean }>`background: ${({ $selected }) => $selected ? '#1d4ed8' : '#eef2f6'}; border: 0; border-radius: 4px; color: ${({ $selected }) => $selected ? '#fff' : '#344054'}; cursor: pointer; padding: 6px 8px;`;
interface SettingsProps { onClose: () => void }
const Settings: React.FC<SettingsProps> = ({ onClose }) => {
  const settings = React.useSyncExternalStore(subscribe, getSnapshot);
  const families: Array<[FontFamily, string]> = [['default', 'Default'], ['sans-serif', 'Sans-serif'], ['serif', 'Serif'], ['monospace', 'Monospace']];
  return <Form data-test="speaker-notes-settings">
    <strong>Reading settings</strong>
    <Row><span>Font family</span><Choices>{families.map(([value, label]) => <Button key={value} $selected={settings.family === value} onClick={() => setSettings({ ...settings, family: value })} type="button">{label}</Button>)}</Choices></Row>
    <Row><span>Size</span><span><input aria-label="Font size" max="48" min="10" onChange={(event) => setSettings({ ...settings, size: Number(event.target.value) })} type="range" value={settings.size} /> <output>{settings.size}px</output></span></Row>
    <Row><span>Color</span><span><input aria-label="Text color" disabled={settings.color === 'auto'} onChange={(event) => setSettings({ ...settings, color: event.target.value })} type="color" value={settings.color === 'auto' ? '#1f2937' : settings.color} /> <label><input checked={settings.color === 'auto'} onChange={(event) => setSettings({ ...settings, color: event.target.checked ? 'auto' : '#1f2937' })} type="checkbox" /> Automatic</label></span></Row>
    <Choices><Button onClick={resetSettings} type="button">Reset to defaults</Button><Button onClick={onClose} type="button">Close</Button></Choices>
    <span hidden>{DEFAULT_SETTINGS.size}</span>
  </Form>;
};
export default Settings;
