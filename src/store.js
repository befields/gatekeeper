// Settings, progress and scores, kept in this browser only (localStorage). Nothing leaves the device.
const KEY = 'gatekeeper-lumen-bay';
export const store = (() => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } })();
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch {} };
export const today = () => new Date().toLocaleDateString('en-CA');
