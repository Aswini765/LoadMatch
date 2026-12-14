// Demo clock: the owner can jump ahead a day to show promise reminders arriving.
// Real time plus an offset kept on this device. Tests and the server see real time.
const KEY = 'lm-clock-offset';
export const clockOffset = (): number => { try { return Number(localStorage.getItem(KEY)) || 0; } catch { return 0; } };
export const clockNow = (): number => Date.now() + clockOffset();
export const jumpDays = (n: number) => { try { localStorage.setItem(KEY, String(clockOffset() + n * 86400000)); } catch { /* ignore */ } };
export const clockReset = () => { try { localStorage.removeItem(KEY); } catch { /* ignore */ } };
