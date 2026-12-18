// Settings, progress and scores, kept in this browser only (localStorage). Nothing leaves the device.
const KEY = 'gatekeeper-lumen-bay';
export const store = (() => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } })();
// While the attract demo plays itself, nothing is written: every save goes through here and stops on this flag.
let demoActive = false;
export const setDemoActive = (on) => { demoActive = !!on; };
export const save = () => { if (demoActive) return; try { localStorage.setItem(KEY, JSON.stringify(store)); } catch {} };
export const today = () => new Date().toLocaleDateString('en-CA');
