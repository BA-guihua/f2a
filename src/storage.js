import { normalizeAlgorithm, normalizeBase32 } from './totp.js';

const ACCOUNTS_KEY = 'aura_2fa_accounts_v1';
const PREFS_KEY = 'aura_2fa_prefs_v1';

function generateId() {
  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }
  return `acc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

function sanitizeAccount(raw) {
  const issuer = String(raw?.issuer || '').trim() || '未命名服务';
  const account = String(raw?.account || '').trim();
  const secret = normalizeBase32(String(raw?.secret || ''));
  const algorithm = normalizeAlgorithm(raw?.algorithm || 'SHA1');
  const digits = Number(raw?.digits) === 8 ? 8 : 6;
  const periodNum = Number(raw?.period);
  const period = Number.isInteger(periodNum) && periodNum > 0 ? periodNum : 30;
  const createdAt = typeof raw?.createdAt === 'number' && Number.isFinite(raw.createdAt)
    ? raw.createdAt
    : Date.now();

  return {
    id: typeof raw?.id === 'string' && raw.id.trim() ? raw.id.trim() : generateId(),
    issuer,
    account,
    secret,
    algorithm,
    digits,
    period,
    createdAt,
  };
}

function accountDedupKey(acc) {
  return `${acc.secret}|${acc.issuer.toLowerCase()}|${acc.account.toLowerCase()}`;
}

export function loadAccounts() {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const list = [];
    for (const item of parsed) {
      try {
        list.push(sanitizeAccount(item));
      } catch {
        // Skip corrupted legacy entry without breaking other accounts
      }
    }
    return list;
  } catch {
    return [];
  }
}

export function saveAccounts(accounts) {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

export function addAccount(data) {
  const accounts = loadAccounts();
  const entry = sanitizeAccount({ ...data, id: generateId(), createdAt: Date.now() });
  accounts.push(entry);
  saveAccounts(accounts);
  return entry;
}

export function updateAccount(id, patch) {
  const accounts = loadAccounts();
  const idx = accounts.findIndex((item) => item.id === id);
  if (idx === -1) {
    throw new Error('未找到对应的账号记录');
  }
  const merged = sanitizeAccount({
    ...accounts[idx],
    ...patch,
    id: accounts[idx].id,
    createdAt: accounts[idx].createdAt,
  });
  accounts[idx] = merged;
  saveAccounts(accounts);
  return merged;
}

export function deleteAccount(id) {
  const accounts = loadAccounts();
  const next = accounts.filter((item) => item.id !== id);
  saveAccounts(next);
  return next;
}

export function exportBackupJson() {
  const accounts = loadAccounts();
  return JSON.stringify(
    {
      app: 'Aura 2FA',
      version: 1,
      exportedAt: new Date().toISOString(),
      accounts,
    },
    null,
    2,
  );
}

export function importBackupJson(jsonText) {
  let payload;
  try {
    payload = JSON.parse(jsonText);
  } catch {
    throw new Error('备份文件不是有效的 JSON 格式');
  }

  const rawList = Array.isArray(payload) ? payload : payload?.accounts;
  if (!Array.isArray(rawList)) {
    throw new Error('备份文件缺少 accounts 列表');
  }

  const existing = loadAccounts();
  const seen = new Set(existing.map(accountDedupKey));
  let added = 0;
  let skipped = 0;
  let invalid = 0;

  for (const item of rawList) {
    try {
      const normalized = sanitizeAccount({ ...item, id: generateId() });
      const key = accountDedupKey(normalized);
      if (seen.has(key)) {
        skipped += 1;
        continue;
      }
      seen.add(key);
      existing.push(normalized);
      added += 1;
    } catch {
      invalid += 1;
    }
  }

  if (added > 0) {
    saveAccounts(existing);
  }
  return { added, skipped, invalid, total: existing.length };
}

function loadPrefs() {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function savePrefs(prefs) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore quota errors on preference writes
  }
}

export function loadTheme() {
  const prefs = loadPrefs();
  if (prefs.theme === 'light' || prefs.theme === 'dark') {
    return prefs.theme;
  }
  return 'dark';
}

export function saveTheme(theme) {
  const prefs = loadPrefs();
  prefs.theme = theme === 'light' ? 'light' : 'dark';
  savePrefs(prefs);
}
