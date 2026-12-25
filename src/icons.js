const BRAND_PRESETS = [
  {
    match: ['github'],
    bg: '#18181b',
    fg: '#ffffff',
    svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .5a12 12 0 0 0-3.79 23.39c.6.11.82-.26.82-.58v-2.02c-3.34.73-4.04-1.61-4.04-1.61-.55-1.39-1.34-1.76-1.34-1.76-1.09-.75.08-.73.08-.73 1.2.09 1.84 1.24 1.84 1.24 1.07 1.84 2.81 1.31 3.5 1 .11-.78.42-1.31.76-1.61-2.66-.3-5.46-1.33-5.46-5.93 0-1.31.47-2.38 1.24-3.22-.13-.3-.54-1.52.12-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6.01 0c2.29-1.55 3.3-1.23 3.3-1.23.66 1.66.25 2.88.12 3.18.77.84 1.24 1.91 1.24 3.22 0 4.61-2.8 5.63-5.48 5.92.43.37.82 1.1.82 2.22v3.29c0 .32.22.7.82.58A12 12 0 0 0 12 .5Z"/></svg>',
  },
  {
    match: ['google', 'gmail'],
    bg: '#1a73e8',
    fg: '#ffffff',
    svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21.35 11.1H12v3.2h5.35a4.58 4.58 0 0 1-1.99 3.01v2.5h3.22c1.89-1.74 2.97-4.3 2.97-7.35 0-.48-.05-.93-.2-1.36Z"/><path d="M12 22c2.7 0 4.96-.9 6.62-2.43l-3.22-2.5c-.9.6-2.04.96-3.4.96-2.62 0-4.84-1.77-5.63-4.15H3.04v2.58A10 10 0 0 0 12 22Z" fill-opacity=".88"/><path d="M6.37 13.88a6 6 0 0 1 0-3.76V7.54H3.04a10 10 0 0 0 0 8.92l3.33-2.58Z" fill-opacity=".76"/><path d="M12 5.97c1.47 0 2.79.5 3.83 1.5l2.87-2.87C16.95 2.98 14.7 2 12 2a10 10 0 0 0-8.96 5.54l3.33 2.58C7.16 7.74 9.38 5.97 12 5.97Z" fill-opacity=".92"/></svg>',
  },
  {
    match: ['microsoft', 'azure', 'outlook', 'office'],
    bg: '#0078d4',
    fg: '#ffffff',
    svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="3" y="3" width="8.2" height="8.2" rx="1"/><rect x="12.8" y="3" width="8.2" height="8.2" rx="1" fill-opacity=".88"/><rect x="3" y="12.8" width="8.2" height="8.2" rx="1" fill-opacity=".76"/><rect x="12.8" y="12.8" width="8.2" height="8.2" rx="1" fill-opacity=".92"/></svg>',
  },
  {
    match: ['cloudflare'],
    bg: '#f38020',
    fg: '#ffffff',
    svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.3 15.8H6.5a3.7 3.7 0 0 1-.4-7.38 5.2 5.2 0 0 1 10.02-.95 3.8 3.8 0 0 1 2.18 8.33Z"/></svg>',
  },
  {
    match: ['discord'],
    bg: '#5865f2',
    fg: '#ffffff',
    svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19.27 5.33A16.6 16.6 0 0 0 15.2 4a.06.06 0 0 0-.06.03c-.18.31-.38.72-.52 1.04a15.3 15.3 0 0 0-4.61 0A10.9 10.9 0 0 0 9.48 4a.06.06 0 0 0-.06-.03 16.6 16.6 0 0 0-4.07 1.33.05.05 0 0 0-.02.02C2.73 9.2 2.02 12.95 2.37 16.66a.07.07 0 0 0 .03.05 16.7 16.7 0 0 0 5 2.53.07.07 0 0 0 .07-.02c.38-.52.73-1.08 1.02-1.66a.06.06 0 0 0-.03-.09 10.9 10.9 0 0 1-1.57-.75.06.06 0 0 1-.01-.11c.1-.08.21-.16.31-.24a.06.06 0 0 1 .06-.01c3.28 1.5 6.83 1.5 10.07 0a.06.06 0 0 1 .07.01c.1.08.2.16.31.24a.06.06 0 0 1-.01.11c-.5.29-1.03.54-1.57.75a.06.06 0 0 0-.03.09c.3.58.64 1.13 1.02 1.66a.06.06 0 0 0 .07.02 16.6 16.6 0 0 0 5-2.53.06.06 0 0 0 .03-.05c.41-4.29-.69-8.01-2.94-11.31a.05.05 0 0 0-.02-.02ZM9.25 14.37c-.98 0-1.8-.9-1.8-2.01 0-1.1.8-2.01 1.8-2.01 1 0 1.81.91 1.8 2.01 0 1.1-.8 2.01-1.8 2.01Zm5.51 0c-.99 0-1.8-.9-1.8-2.01 0-1.1.8-2.01 1.8-2.01 1 0 1.81.91 1.8 2.01 0 1.1-.8 2.01-1.8 2.01Z"/></svg>',
  },
  {
    match: ['aws', 'amazon'],
    bg: '#ff9900',
    fg: '#111827',
    svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 13.5h10a1 1 0 0 1 0 2H7a1 1 0 0 1 0-2Zm-.8-6h2.2l1.8 5.2H8.4l-.35-1.1H6.5l-.36 1.1H4.4L6.2 7.5Zm.72 2.9h.72l-.36-1.18-.36 1.18ZM12 18.2c2.8 0 5.3-.9 7.1-2.4.2-.16.43.1.24.3-1.9 1.9-4.55 3-7.34 3-2.9 0-5.58-1.13-7.5-3-.2-.2.03-.45.25-.29 1.86 1.46 4.4 2.39 7.25 2.39Z"/></svg>',
  },
  {
    match: ['npm'],
    bg: '#cb3837',
    fg: '#ffffff',
    svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 5h18v14h-4.5V9.5H12V19H3V5Zm4.5 4.5V16h2.2v-6.5H7.5Z"/></svg>',
  },
  {
    match: ['gitlab'],
    bg: '#e24329',
    fg: '#ffffff',
    svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 21.3 8.1 9.3H15.9L12 21.3Zm0 0L4 14.5l4.1-5.2L12 21.3Zm0 0 8-6.8-4.1-5.2L12 21.3ZM4 14.5 2.4 9.5a.8.8 0 0 1 .3-.9l3.3-2.4L8.1 9.3 4 14.5Zm16 0 1.6-5a.8.8 0 0 0-.3-.9l-3.3-2.4L15.9 9.3 20 14.5ZM8.1 9.3 6 6.2 7.2 3.1a.5.5 0 0 1 .9 0l1.9 6.2H8.1Zm7.8 0L18 6.2l-1.2-3.1a.5.5 0 0 0-.9 0l-1.9 6.2h1.9Z"/></svg>',
  },
  {
    match: ['apple', 'icloud'],
    bg: '#111827',
    fg: '#ffffff',
    svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.36 12.64c-.02-2.2 1.8-3.26 1.88-3.31-1.02-1.5-2.61-1.7-3.18-1.72-1.35-.14-2.64.8-3.33.8-.68 0-1.74-.78-2.86-.76-1.47.02-2.83.86-3.59 2.18-1.54 2.66-.39 6.6 1.1 8.76.73 1.06 1.6 2.25 2.74 2.2 1.1-.04 1.51-.71 2.84-.71 1.32 0 1.7.71 2.86.69 1.18-.02 1.93-1.08 2.65-2.14.84-1.22 1.18-2.4 1.2-2.46-.03-.01-2.29-.88-2.31-3.53ZM14.2 6.22c.61-.74 1.02-1.76.91-2.78-.88.04-1.95.59-2.58 1.33-.57.66-1.06 1.7-.93 2.7.98.08 1.99-.5 2.6-1.25Z"/></svg>',
  },
  {
    match: ['vercel'],
    bg: '#09090b',
    fg: '#ffffff',
    svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 4.5 21 20H3L12 4.5Z"/></svg>',
  },
  {
    match: ['openai', 'chatgpt'],
    bg: '#10a37f',
    fg: '#ffffff',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="7"/><path d="M12 5v7l5 3" stroke-linecap="round"/></svg>',
  },
];

const FALLBACK_COLORS = [
  '#2563eb', '#4f46e5', '#7c3aed', '#0891b2',
  '#059669', '#d97706', '#e11d48', '#475569',
];

function hashString(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = ((hash << 5) - hash + str.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

function escapeHtml(str) {
  return String(str || '').replace(/[&<>"']/g, (ch) => {
    const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    return map[ch];
  });
}

export function getServiceIcon(issuer = '') {
  const lower = String(issuer || '').trim().toLowerCase();
  const preset = BRAND_PRESETS.find((item) => item.match.some((kw) => lower.includes(kw)));
  if (preset) {
    return {
      bg: preset.bg,
      fg: preset.fg,
      html: preset.svg,
    };
  }

  const label = String(issuer || '?').trim();
  const initial = Array.from(label)[0]?.toUpperCase() || '?';
  const bg = FALLBACK_COLORS[hashString(lower || 'aura') % FALLBACK_COLORS.length];
  return {
    bg,
    fg: '#ffffff',
    html: `<span class="avatar-initial">${escapeHtml(initial)}</span>`,
  };
}

export const QUICK_ISSUERS = ['GitHub', 'Google', 'Cloudflare', 'Discord', 'Microsoft', 'npm', 'Vercel', 'OpenAI'];
