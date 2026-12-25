import { getServiceIcon, QUICK_ISSUERS } from './icons.js';
import { createScanner } from './scanner.js';
import {
  addAccount,
  deleteAccount,
  exportBackupJson,
  importBackupJson,
  loadAccounts,
  loadTheme,
  saveTheme,
  updateAccount,
} from './storage.js';
import {
  buildOtpAuthUri,
  formatCode,
  generateTOTP,
  normalizeBase32,
  parseOtpAuthUri,
} from './totp.js';

const RING_RADIUS = 19;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

const state = {
  accounts: [],
  filter: '',
  activeTab: 'scan',
  parsedUriAccount: null,
  selectedAccountId: null,
  secretVisible: false,
  deleteArmed: false,
  deferredInstallPrompt: null,
  codeCache: new Map(),
  toastTimer: null,
  tickTimer: null,
  manualPreviewBucket: null,
  uriPreviewBucket: null,
};

const scanner = createScanner();

const el = {
  themeColorMeta: document.getElementById('themeColorMeta'),
  statusSub: document.getElementById('statusSub'),
  themeToggleBtn: document.getElementById('themeToggleBtn'),
  settingsBtn: document.getElementById('settingsBtn'),
  searchWrap: document.getElementById('searchWrap'),
  searchInput: document.getElementById('searchInput'),
  searchClearBtn: document.getElementById('searchClearBtn'),
  accountList: document.getElementById('accountList'),
  emptyState: document.getElementById('emptyState'),
  noResultState: document.getElementById('noResultState'),
  resetSearchBtn: document.getElementById('resetSearchBtn'),
  emptyScanBtn: document.getElementById('emptyScanBtn'),
  emptyManualBtn: document.getElementById('emptyManualBtn'),
  addFab: document.getElementById('addFab'),
  // Add sheet
  addSheetBackdrop: document.getElementById('addSheetBackdrop'),
  closeAddSheetBtn: document.getElementById('closeAddSheetBtn'),
  tabs: Array.from(document.querySelectorAll('.tab')),
  panels: {
    scan: document.getElementById('panel-scan'),
    uri: document.getElementById('panel-uri'),
    manual: document.getElementById('panel-manual'),
  },
  scannerVideo: document.getElementById('scannerVideo'),
  scannerOverlay: document.getElementById('scannerOverlay'),
  scannerOverlayText: document.getElementById('scannerOverlayText'),
  scannerHint: document.getElementById('scannerHint'),
  qrFileInput: document.getElementById('qrFileInput'),
  retryCameraBtn: document.getElementById('retryCameraBtn'),
  scanError: document.getElementById('scanError'),
  // URI tab
  uriInput: document.getElementById('uriInput'),
  uriPreview: document.getElementById('uriPreview'),
  uriPreviewAvatar: document.getElementById('uriPreviewAvatar'),
  uriPreviewIssuer: document.getElementById('uriPreviewIssuer'),
  uriPreviewAccount: document.getElementById('uriPreviewAccount'),
  uriPreviewMeta: document.getElementById('uriPreviewMeta'),
  uriPreviewCode: document.getElementById('uriPreviewCode'),
  uriError: document.getElementById('uriError'),
  saveUriBtn: document.getElementById('saveUriBtn'),
  // Manual tab
  quickChips: document.getElementById('quickChips'),
  manualForm: document.getElementById('manualForm'),
  issuerInput: document.getElementById('issuerInput'),
  accountInput: document.getElementById('accountInput'),
  secretInput: document.getElementById('secretInput'),
  manualPreview: document.getElementById('manualPreview'),
  manualPreviewCode: document.getElementById('manualPreviewCode'),
  manualPreviewTimer: document.getElementById('manualPreviewTimer'),
  algSelect: document.getElementById('algSelect'),
  digitsSelect: document.getElementById('digitsSelect'),
  periodInput: document.getElementById('periodInput'),
  manualError: document.getElementById('manualError'),
  // Detail sheet
  detailSheetBackdrop: document.getElementById('detailSheetBackdrop'),
  closeDetailSheetBtn: document.getElementById('closeDetailSheetBtn'),
  editForm: document.getElementById('editForm'),
  editIssuerInput: document.getElementById('editIssuerInput'),
  editAccountInput: document.getElementById('editAccountInput'),
  detailSecretText: document.getElementById('detailSecretText'),
  toggleSecretBtn: document.getElementById('toggleSecretBtn'),
  detailMetaInfo: document.getElementById('detailMetaInfo'),
  editError: document.getElementById('editError'),
  copyUriBtn: document.getElementById('copyUriBtn'),
  deleteAccountBtn: document.getElementById('deleteAccountBtn'),
  // Settings sheet
  settingsSheetBackdrop: document.getElementById('settingsSheetBackdrop'),
  closeSettingsSheetBtn: document.getElementById('closeSettingsSheetBtn'),
  installPwaBtn: document.getElementById('installPwaBtn'),
  exportBtn: document.getElementById('exportBtn'),
  importFileInput: document.getElementById('importFileInput'),
  envInfo: document.getElementById('envInfo'),
  // Toast
  toast: document.getElementById('toast'),
};

function escapeHtml(str) {
  return String(str || '').replace(/[&<>"']/g, (ch) => {
    const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    return map[ch];
  });
}

function showToast(message) {
  el.toast.textContent = message;
  el.toast.classList.add('show');
  if (state.toastTimer) window.clearTimeout(state.toastTimer);
  state.toastTimer = window.setTimeout(() => {
    el.toast.classList.remove('show');
  }, 2200);
}

function setError(target, message) {
  if (!message) {
    target.hidden = true;
    target.textContent = '';
  } else {
    target.hidden = false;
    target.textContent = message;
  }
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  el.themeColorMeta.setAttribute('content', theme === 'light' ? '#f1f5f9' : '#0b1120');
  saveTheme(theme);
}

async function copyText(text) {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function' && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', 'true');
  textarea.style.position = 'fixed';
  textarea.style.left = '-9999px';
  document.body.appendChild(textarea);
  textarea.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  document.body.removeChild(textarea);
  return ok;
}

function vibrate(pattern = 18) {
  if (typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore vibration failures
    }
  }
}

function getFilteredAccounts() {
  const kw = state.filter.trim().toLowerCase();
  if (!kw) return state.accounts;
  return state.accounts.filter((acc) => (
    acc.issuer.toLowerCase().includes(kw) || acc.account.toLowerCase().includes(kw)
  ));
}

function renderAccounts() {
  const hasAny = state.accounts.length > 0;
  el.searchWrap.hidden = !hasAny;
  el.emptyState.hidden = hasAny;

  const list = getFilteredAccounts();
  el.noResultState.hidden = !hasAny || list.length > 0;
  el.statusSub.textContent = hasAny ? `已保存 ${state.accounts.length} 个账号 · 纯离线` : '纯离线运行';

  el.accountList.innerHTML = list.map((acc) => {
    const icon = getServiceIcon(acc.issuer);
    const subtitle = acc.account ? escapeHtml(acc.account) : `${acc.algorithm} · ${acc.digits}位 · ${acc.period}秒`;
    return `
      <article class="account-card" role="listitem" data-id="${escapeHtml(acc.id)}">
        <div class="card-head">
          <div class="avatar" style="background:${icon.bg};color:${icon.fg}">${icon.html}</div>
          <div class="card-title-group">
            <div class="card-issuer">${escapeHtml(acc.issuer)}</div>
            <div class="card-account">${subtitle}</div>
          </div>
          <button type="button" class="card-more-btn" data-action="detail" data-id="${escapeHtml(acc.id)}" aria-label="编辑或管理 ${escapeHtml(acc.issuer)}">
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>
          </button>
        </div>
        <div class="card-body">
          <div class="code-block">
            <div class="otp-code" data-role="code">--- ---</div>
            <div class="next-code-row" data-role="hint"><span class="copy-hint">轻点卡片复制验证码</span></div>
          </div>
          <div class="countdown-ring" aria-label="剩余时间">
            <svg viewBox="0 0 46 46">
              <circle class="ring-track" cx="23" cy="23" r="${RING_RADIUS}"></circle>
              <circle class="ring-progress" data-role="ring" cx="23" cy="23" r="${RING_RADIUS}"
                stroke-dasharray="${RING_CIRCUMFERENCE.toFixed(2)}" stroke-dashoffset="0"></circle>
            </svg>
            <span class="ring-label" data-role="timer">--</span>
          </div>
        </div>
      </article>
    `;
  }).join('');

  refreshAllCodes(true);
}

async function refreshAllCodes(force = false) {
  const now = Date.now();
  const cards = el.accountList.querySelectorAll('.account-card');

  for (const card of cards) {
    const id = card.getAttribute('data-id');
    const acc = state.accounts.find((item) => item.id === id);
    if (!acc) continue;

    const period = acc.period || 30;
    const nowSec = now / 1000;
    const bucket = Math.floor(nowSec / period);
    const remaining = Math.max(0, period - (nowSec % period));
    const remainingSeconds = Math.max(1, Math.ceil(remaining));
    const progress = remaining / period;

    let cached = state.codeCache.get(acc.id);
    const cacheKey = `${acc.secret}:${acc.algorithm}:${acc.digits}:${period}:${bucket}`;
    if (force || !cached || cached.cacheKey !== cacheKey) {
      try {
        const res = await generateTOTP({
          secret: acc.secret,
          algorithm: acc.algorithm,
          digits: acc.digits,
          period,
          timestamp: now,
        });
        cached = { cacheKey, code: res.code, nextCode: res.nextCode };
        state.codeCache.set(acc.id, cached);
      } catch {
        const codeEl = card.querySelector('[data-role="code"]');
        if (codeEl) codeEl.textContent = 'ERR';
        continue;
      }
    }

    const codeEl = card.querySelector('[data-role="code"]');
    const hintEl = card.querySelector('[data-role="hint"]');
    const ringEl = card.querySelector('[data-role="ring"]');
    const timerEl = card.querySelector('[data-role="timer"]');

    if (codeEl) {
      const formatted = formatCode(cached.code);
      if (codeEl.textContent !== formatted) codeEl.textContent = formatted;
    }

    const expiring = remaining <= 5;
    card.classList.toggle('expiring', expiring);

    if (hintEl) {
      if (expiring) {
        hintEl.innerHTML = `即将刷新，下一组<strong>${formatCode(cached.nextCode)}</strong>`;
      } else {
        hintEl.innerHTML = '<span class="copy-hint">轻点卡片复制验证码</span>';
      }
    }

    if (ringEl) {
      const offset = RING_CIRCUMFERENCE * (1 - progress);
      ringEl.style.strokeDashoffset = offset.toFixed(2);
    }

    if (timerEl) {
      timerEl.textContent = String(remainingSeconds);
    }
  }

  await refreshFormPreviews(now);
}

async function refreshFormPreviews(now = Date.now()) {
  if (el.addSheetBackdrop.hidden) return;

  if (state.activeTab === 'manual') {
    const rawSecret = el.secretInput.value.trim();
    if (!rawSecret) {
      el.manualPreview.hidden = true;
      setError(el.manualError, '');
      return;
    }
    try {
      const secret = normalizeBase32(rawSecret);
      const algorithm = el.algSelect.value;
      const digits = Number(el.digitsSelect.value) || 6;
      const period = Number(el.periodInput.value) || 30;
      const bucket = Math.floor(now / 1000 / period);
      const remaining = Math.max(1, Math.ceil(period - ((now / 1000) % period)));
      const key = `${secret}:${algorithm}:${digits}:${period}:${bucket}`;
      if (state.manualPreviewBucket?.key !== key) {
        const res = await generateTOTP({ secret, algorithm, digits, period, timestamp: now });
        state.manualPreviewBucket = { key, code: res.code };
      }
      el.manualPreview.hidden = false;
      el.manualPreviewCode.textContent = formatCode(state.manualPreviewBucket.code);
      el.manualPreviewTimer.textContent = `${remaining}s 后刷新`;
      setError(el.manualError, '');
    } catch (err) {
      el.manualPreview.hidden = true;
      setError(el.manualError, err.message);
    }
  }

  if (state.activeTab === 'uri' && state.parsedUriAccount) {
    const acc = state.parsedUriAccount;
    const bucket = Math.floor(now / 1000 / acc.period);
    const key = `${acc.secret}:${acc.algorithm}:${acc.digits}:${acc.period}:${bucket}`;
    if (state.uriPreviewBucket?.key !== key) {
      try {
        const res = await generateTOTP({ ...acc, timestamp: now });
        state.uriPreviewBucket = { key, code: res.code };
      } catch {
        return;
      }
    }
    el.uriPreviewCode.textContent = formatCode(state.uriPreviewBucket.code);
  }
}

function setActiveTab(tabName) {
  state.activeTab = tabName;
  el.tabs.forEach((btn) => {
    const active = btn.dataset.tab === tabName;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', String(active));
  });
  Object.entries(el.panels).forEach(([key, panel]) => {
    const active = key === tabName;
    panel.hidden = !active;
    panel.classList.toggle('active', active);
  });

  if (tabName === 'scan' && !el.addSheetBackdrop.hidden) {
    startScanner();
  } else {
    scanner.stopCamera();
  }

  if (tabName === 'manual' || tabName === 'uri') {
    refreshFormPreviews();
  }
}

function openAddSheet(tab = 'scan') {
  el.addSheetBackdrop.hidden = false;
  setError(el.scanError, '');
  setError(el.uriError, '');
  setError(el.manualError, '');
  setActiveTab(tab);
}

function closeAddSheet() {
  scanner.stopCamera();
  el.addSheetBackdrop.hidden = true;
  el.scannerOverlay.hidden = true;
}

async function startScanner() {
  setError(el.scanError, '');
  el.retryCameraBtn.hidden = true;
  el.scannerOverlay.hidden = false;
  el.scannerOverlayText.textContent = '正在请求摄像头权限…';

  const ok = await scanner.startCamera(el.scannerVideo, {
    onResult: (raw) => handleScannedPayload(raw),
    onError: (msg) => {
      el.scannerOverlay.hidden = false;
      el.scannerOverlayText.textContent = msg;
      el.retryCameraBtn.hidden = false;
    },
  });

  if (ok) {
    el.scannerOverlay.hidden = true;
  }
}

function handleScannedPayload(rawText) {
  vibrate([20, 40, 20]);
  try {
    const parsed = parseOtpAuthUri(rawText);
    const created = addAccount(parsed);
    state.accounts = loadAccounts();
    renderAccounts();
    closeAddSheet();
    showToast(`已添加 ${created.issuer}${created.account ? ` (${created.account})` : ''}`);
  } catch (err) {
    // 如果是可解析的异常提示，切到粘贴链接 tab 展示详情方便用户排查
    if (/^otpauth/i.test(String(rawText || '').trim())) {
      el.uriInput.value = rawText;
      setActiveTab('uri');
      updateUriPreview();
      setError(el.uriError, err.message);
    } else {
      setError(el.scanError, `识别到的二维码不是有效的 2FA 密钥（${err.message}）`);
      el.retryCameraBtn.hidden = false;
    }
  }
}

function updateUriPreview() {
  const raw = el.uriInput.value.trim();
  state.parsedUriAccount = null;
  state.uriPreviewBucket = null;
  el.saveUriBtn.disabled = true;

  if (!raw) {
    el.uriPreview.hidden = true;
    setError(el.uriError, '');
    return;
  }

  try {
    const parsed = parseOtpAuthUri(raw);
    state.parsedUriAccount = parsed;
    const icon = getServiceIcon(parsed.issuer);
    el.uriPreviewAvatar.style.background = icon.bg;
    el.uriPreviewAvatar.style.color = icon.fg;
    el.uriPreviewAvatar.innerHTML = icon.html;
    el.uriPreviewIssuer.textContent = parsed.issuer;
    el.uriPreviewAccount.textContent = parsed.account || '无账号名';
    el.uriPreviewMeta.textContent = `${parsed.algorithm} · ${parsed.digits}位 · ${parsed.period}s`;
    el.uriPreview.hidden = false;
    el.saveUriBtn.disabled = false;
    setError(el.uriError, '');
    refreshFormPreviews();
  } catch (err) {
    el.uriPreview.hidden = true;
    setError(el.uriError, err.message);
  }
}

function openDetailSheet(id) {
  const acc = state.accounts.find((item) => item.id === id);
  if (!acc) return;
  state.selectedAccountId = id;
  state.secretVisible = false;
  state.deleteArmed = false;

  el.editIssuerInput.value = acc.issuer;
  el.editAccountInput.value = acc.account;
  el.detailSecretText.textContent = '•'.repeat(Math.min(20, acc.secret.length));
  el.toggleSecretBtn.textContent = '显示';
  el.deleteAccountBtn.textContent = '删除此账号';
  el.detailMetaInfo.textContent = `算法：${acc.algorithm} · 位数：${acc.digits} 位 · 刷新周期：${acc.period} 秒`;
  setError(el.editError, '');
  el.detailSheetBackdrop.hidden = false;
}

function closeDetailSheet() {
  el.detailSheetBackdrop.hidden = true;
  state.selectedAccountId = null;
  state.secretVisible = false;
  state.deleteArmed = false;
}

function openSettingsSheet() {
  const subtleStatus = globalThis.crypto?.subtle ? '原生 Web Crypto' : '纯 JS HMAC 降级';
  const cameraStatus = window.isSecureContext ? 'HTTPS / 安全上下文（支持实时扫码）' : '非 HTTPS 环境（建议使用拍照/相册识图）';
  const detectorStatus = scanner.hasNativeDetector ? '原生 BarcodeDetector + jsQR' : '离线 jsQR 解码';
  el.envInfo.textContent = `加密引擎：${subtleStatus} · 扫码引擎：${detectorStatus} · 环境：${cameraStatus}`;
  el.settingsSheetBackdrop.hidden = false;
}

function closeSettingsSheet() {
  el.settingsSheetBackdrop.hidden = true;
}

function initQuickChips() {
  el.quickChips.innerHTML = QUICK_ISSUERS.map(
    (name) => `<button type="button" class="chip" data-issuer="${escapeHtml(name)}">${escapeHtml(name)}</button>`,
  ).join('');

  el.quickChips.addEventListener('click', (event) => {
    const chip = event.target.closest('.chip');
    if (!chip) return;
    el.issuerInput.value = chip.dataset.issuer || '';
    el.quickChips.querySelectorAll('.chip').forEach((c) => c.classList.toggle('active', c === chip));
    el.accountInput.focus();
  });
}

function bindEvents() {
  el.themeToggleBtn.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme');
    applyTheme(current === 'light' ? 'dark' : 'light');
  });

  el.settingsBtn.addEventListener('click', openSettingsSheet);
  el.closeSettingsSheetBtn.addEventListener('click', closeSettingsSheet);
  el.settingsSheetBackdrop.addEventListener('click', (e) => {
    if (e.target === el.settingsSheetBackdrop) closeSettingsSheet();
  });

  el.addFab.addEventListener('click', () => openAddSheet('scan'));
  el.emptyScanBtn.addEventListener('click', () => openAddSheet('scan'));
  el.emptyManualBtn.addEventListener('click', () => openAddSheet('manual'));
  el.closeAddSheetBtn.addEventListener('click', closeAddSheet);
  el.addSheetBackdrop.addEventListener('click', (e) => {
    if (e.target === el.addSheetBackdrop) closeAddSheet();
  });

  el.tabs.forEach((btn) => {
    btn.addEventListener('click', () => setActiveTab(btn.dataset.tab));
  });

  el.searchInput.addEventListener('input', () => {
    state.filter = el.searchInput.value;
    el.searchClearBtn.hidden = !state.filter;
    renderAccounts();
  });

  el.searchClearBtn.addEventListener('click', () => {
    state.filter = '';
    el.searchInput.value = '';
    el.searchClearBtn.hidden = true;
    renderAccounts();
  });

  el.resetSearchBtn.addEventListener('click', () => {
    state.filter = '';
    el.searchInput.value = '';
    el.searchClearBtn.hidden = true;
    renderAccounts();
  });

  // 列表点击复制 / 编辑
  el.accountList.addEventListener('click', async (event) => {
    const detailBtn = event.target.closest('[data-action="detail"]');
    if (detailBtn) {
      event.stopPropagation();
      openDetailSheet(detailBtn.dataset.id);
      return;
    }

    const card = event.target.closest('.account-card');
    if (!card) return;
    const id = card.getAttribute('data-id');
    const cached = state.codeCache.get(id);
    if (!cached?.code) return;

    const ok = await copyText(cached.code);
    vibrate(18);
    if (ok) {
      card.classList.add('copied');
      window.setTimeout(() => card.classList.remove('copied'), 700);
      showToast(`已复制验证码 ${formatCode(cached.code)}`);
    } else {
      showToast('复制失败，请长按手动复制');
    }
  });

  // 扫码重连与图片识图
  el.retryCameraBtn.addEventListener('click', startScanner);
  el.qrFileInput.addEventListener('change', async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setError(el.scanError, '');
    try {
      const raw = await scanner.scanImageFile(file);
      handleScannedPayload(raw);
    } catch (err) {
      setError(el.scanError, err.message);
    }
  });

  // 粘贴 URI
  el.uriInput.addEventListener('input', updateUriPreview);
  el.saveUriBtn.addEventListener('click', () => {
    if (!state.parsedUriAccount) return;
    try {
      const created = addAccount(state.parsedUriAccount);
      state.accounts = loadAccounts();
      el.uriInput.value = '';
      updateUriPreview();
      renderAccounts();
      closeAddSheet();
      showToast(`已添加 ${created.issuer}`);
    } catch (err) {
      setError(el.uriError, err.message);
    }
  });

  // 手动输入
  [el.secretInput, el.algSelect, el.digitsSelect, el.periodInput].forEach((input) => {
    input.addEventListener('input', () => refreshFormPreviews());
    input.addEventListener('change', () => refreshFormPreviews());
  });

  el.manualForm.addEventListener('submit', (event) => {
    event.preventDefault();
    try {
      const issuer = el.issuerInput.value.trim();
      if (!issuer) throw new Error('请填写服务名称（如 GitHub）');
      const secret = normalizeBase32(el.secretInput.value);
      const created = addAccount({
        issuer,
        account: el.accountInput.value.trim(),
        secret,
        algorithm: el.algSelect.value,
        digits: Number(el.digitsSelect.value) || 6,
        period: Number(el.periodInput.value) || 30,
      });
      state.accounts = loadAccounts();
      el.manualForm.reset();
      el.algSelect.value = 'SHA1';
      el.digitsSelect.value = '6';
      el.periodInput.value = '30';
      el.manualPreview.hidden = true;
      el.quickChips.querySelectorAll('.chip').forEach((c) => c.classList.remove('active'));
      renderAccounts();
      closeAddSheet();
      showToast(`已添加 ${created.issuer}`);
    } catch (err) {
      setError(el.manualError, err.message);
    }
  });

  // 详情弹窗
  el.closeDetailSheetBtn.addEventListener('click', closeDetailSheet);
  el.detailSheetBackdrop.addEventListener('click', (e) => {
    if (e.target === el.detailSheetBackdrop) closeDetailSheet();
  });

  el.toggleSecretBtn.addEventListener('click', () => {
    const acc = state.accounts.find((item) => item.id === state.selectedAccountId);
    if (!acc) return;
    state.secretVisible = !state.secretVisible;
    el.detailSecretText.textContent = state.secretVisible
      ? acc.secret.replace(/(.{4})/g, '$1 ').trim()
      : '•'.repeat(Math.min(20, acc.secret.length));
    el.toggleSecretBtn.textContent = state.secretVisible ? '隐藏' : '显示';
  });

  el.editForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!state.selectedAccountId) return;
    try {
      const issuer = el.editIssuerInput.value.trim();
      if (!issuer) throw new Error('服务名称不能为空');
      updateAccount(state.selectedAccountId, {
        issuer,
        account: el.editAccountInput.value.trim(),
      });
      state.accounts = loadAccounts();
      renderAccounts();
      closeDetailSheet();
      showToast('已更新账号信息');
    } catch (err) {
      setError(el.editError, err.message);
    }
  });

  el.copyUriBtn.addEventListener('click', async () => {
    const acc = state.accounts.find((item) => item.id === state.selectedAccountId);
    if (!acc) return;
    const uri = buildOtpAuthUri(acc);
    const ok = await copyText(uri);
    showToast(ok ? '已复制 otpauth:// 链接' : '复制失败，请检查浏览器权限');
  });

  el.deleteAccountBtn.addEventListener('click', () => {
    if (!state.selectedAccountId) return;
    if (!state.deleteArmed) {
      state.deleteArmed = true;
      el.deleteAccountBtn.textContent = '再点一次确认删除（不可恢复）';
      showToast('请确认已在服务商保留恢复代码');
      return;
    }
    const acc = state.accounts.find((item) => item.id === state.selectedAccountId);
    deleteAccount(state.selectedAccountId);
    state.codeCache.delete(state.selectedAccountId);
    state.accounts = loadAccounts();
    renderAccounts();
    closeDetailSheet();
    showToast(`已删除 ${acc?.issuer || '账号'}`);
  });

  // 备份导出 / 导入
  el.exportBtn.addEventListener('click', () => {
    if (state.accounts.length === 0) {
      showToast('当前没有可导出的账号');
      return;
    }
    const json = exportBackupJson();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const stamp = new Date().toISOString().slice(0, 10);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aura-2fa-backup-${stamp}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(`已导出 ${state.accounts.length} 个账号`);
  });

  el.importFileInput.addEventListener('change', async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const res = importBackupJson(text);
      state.accounts = loadAccounts();
      renderAccounts();
      showToast(`导入成功：新增 ${res.added} 个，跳过重复 ${res.skipped} 个`);
      closeSettingsSheet();
    } catch (err) {
      showToast(`导入失败：${err.message}`);
    }
  });

  // PWA 安装提示
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    state.deferredInstallPrompt = event;
    el.installPwaBtn.hidden = false;
  });

  el.installPwaBtn.addEventListener('click', async () => {
    if (!state.deferredInstallPrompt) return;
    state.deferredInstallPrompt.prompt();
    const choice = await state.deferredInstallPrompt.userChoice;
    if (choice?.outcome === 'accepted') {
      showToast('正在安装 Aura 2FA 到主屏幕');
      el.installPwaBtn.hidden = true;
    }
    state.deferredInstallPrompt = null;
  });

  // 前后台切换即时同步 + 释放摄像头
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      scanner.stopCamera();
    } else {
      refreshAllCodes(true);
      if (!el.addSheetBackdrop.hidden && state.activeTab === 'scan') {
        startScanner();
      }
    }
  });

  window.addEventListener('beforeunload', () => scanner.stopCamera());
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (!el.addSheetBackdrop.hidden) closeAddSheet();
      else if (!el.detailSheetBackdrop.hidden) closeDetailSheet();
      else if (!el.settingsSheetBackdrop.hidden) closeSettingsSheet();
    }
  });
}

function registerServiceWorker() {
  if ('serviceWorker' in navigator && window.isSecureContext) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {
        // Ignore registration errors during local testing
      });
    });
  }
}

function init() {
  applyTheme(loadTheme());
  initQuickChips();
  state.accounts = loadAccounts();
  renderAccounts();
  bindEvents();
  registerServiceWorker();

  state.tickTimer = window.setInterval(() => {
    if (!document.hidden) {
      refreshAllCodes(false);
    }
  }, 200);
}

init();
