export const inr = (n, dp = 2) =>
  '₹' + Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: dp, maximumFractionDigits: dp });

export const inr0 = (n) => inr(n, 0);

// big amounts the way an Indian owner reads them: ₹5.6 L, ₹1.2 Cr
export const inrL = (n) => {
  const v = Number(n || 0);
  if (Math.abs(v) >= 1e7) return `₹${(v / 1e7).toFixed(2).replace(/\.?0+$/, '')} Cr`;
  if (Math.abs(v) >= 1e5) return `₹${(v / 1e5).toFixed(2).replace(/\.?0+$/, '')} L`;
  return inr0(v);
};

export const time = (ms) =>
  new Date(ms).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false });

export const date = (ms) =>
  new Date(ms).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

// a short day for grids: 14 Dec
export const dayMonth = (ms) => new Date(ms).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

export const dateTime = (ms) => `${date(ms)}, ${time(ms)}`;

export const tallyDate = (ms) => {
  const d = new Date(ms);
  return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
};

// Day-aware clock time: "today 17:00", "tomorrow 11:00", "yesterday 10:31", else "10 Nov 17:00"
export const when = (ms, now = Date.now()) => {
  const d0 = new Date(now); d0.setHours(0, 0, 0, 0);
  const days = Math.floor((ms - d0.getTime()) / 86400000);
  const label = days === 0 ? 'today' : days === 1 ? 'tomorrow' : days === -1 ? 'yesterday' : new Date(ms).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
  return `${label} ${time(ms)}`;
};

// "3h 20m", "45m"
export const duration = (ms) => {
  const m = Math.max(0, Math.round(ms / 60000));
  const h = Math.floor(m / 60);
  return h ? `${h}h ${m % 60}m` : `${m}m`;
};
