import { createZeroAnalytics, DEFAULT_APP_STATE } from '../data/defaultData.js';

const STORAGE_KEY = 'school_linkhub_portal_state_v3';
const API_CONFIG_KEY = 'school_linkhub_api_config_v1';
const SESSION_VISITED_KEY = 'school_linkhub_session_visited_v3';
const UNIQUE_LINKS_KEY = 'school_linkhub_unique_links_v3';
const AUTH_SESSION_KEY = 'school_linkhub_auth_user_v3';
const LOCAL_USERS_KEY = 'school_linkhub_local_users_v3';

export function loadAuthSession() {
  try {
    const raw = localStorage.getItem(AUTH_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && parsed.googleEmail && parsed.id
      ? parsed
      : null;
  } catch {
    return null;
  }
}

export function saveAuthSession(user) {
  try {
    if (user) {
      localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(AUTH_SESSION_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

function getLocalUsers() {
  try {
    const raw = localStorage.getItem(LOCAL_USERS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalUserRecord(record) {
  try {
    const users = getLocalUsers().filter(
      (u) => String(u.googleEmail || '').toLowerCase() !== String(record.googleEmail || '').toLowerCase()
    );
    localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify([...users, record]));
  } catch {
    // Ignore storage errors
  }
}

export function hasLocalRegisteredUsers() {
  return getLocalUsers().length > 0;
}

export function consumeVisitorOpenCheck(linkId) {
  let isNewVisitor = false;
  let isUniqueLinkClick = false;
  try {
    if (typeof sessionStorage !== 'undefined') {
      if (!sessionStorage.getItem(SESSION_VISITED_KEY)) {
        isNewVisitor = true;
        sessionStorage.setItem(SESSION_VISITED_KEY, '1');
      }
    }
    if (typeof localStorage !== 'undefined' && linkId) {
      const raw = localStorage.getItem(UNIQUE_LINKS_KEY);
      const opened = raw ? JSON.parse(raw) : [];
      const arr = Array.isArray(opened) ? opened : [];
      if (!arr.includes(linkId)) {
        isUniqueLinkClick = true;
        localStorage.setItem(UNIQUE_LINKS_KEY, JSON.stringify([...arr, linkId]));
      }
    }
  } catch {
    // Fallback safe defaults
  }
  return { isNewVisitor, isUniqueLinkClick };
}

export function resetVisitorTrackingKeys() {
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem(SESSION_VISITED_KEY);
    }
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(UNIQUE_LINKS_KEY);
    }
  } catch {
    // Ignore storage access errors
  }
}

export const DEFAULT_APPS_SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycbwa4OR8AHM9kPng4g48ze8e7vtT37WH_Y6N-UP3Yber1fSqdB6UYedY-ALMsj4tNJRs5Q/exec';

/**
 * Backend Connector Abstraction (`apiService.js`)
 * Uses localStorage as immediate cache & offline persistence while defaulting
 * to the embedded Google Apps Script Web App endpoint (overridable via VITE_APPS_SCRIPT_URL).
 */
function getEnvDefaultConfig() {
  const env = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {};
  const envUrl = String(env.VITE_APPS_SCRIPT_URL || DEFAULT_APPS_SCRIPT_URL).trim();
  const envToken = String(env.VITE_APPS_SCRIPT_TOKEN || '').trim();

  if (envUrl) {
    return {
      provider: 'apps_script',
      endpointUrl: envUrl,
      apiKey: envToken,
      autoSync: true,
      lastSyncedAt: null,
      spreadsheetUrl: '',
      fromEnv: Boolean(env.VITE_APPS_SCRIPT_URL),
      manualLocal: false,
    };
  }

  return {
    provider: 'local', // 'local' | 'apps_script' | 'supabase' | 'custom_rest'
    endpointUrl: '',
    apiKey: '',
    autoSync: true,
    lastSyncedAt: null,
    spreadsheetUrl: '',
    fromEnv: false,
    manualLocal: false,
  };
}

export function getApiConfig() {
  const defaults = getEnvDefaultConfig();
  try {
    const raw = localStorage.getItem(API_CONFIG_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    if (!parsed.manualLocal && !parsed.endpointUrl && defaults.endpointUrl) {
      return {
        ...defaults,
        ...parsed,
        provider: defaults.provider,
        endpointUrl: defaults.endpointUrl,
      };
    }
    return {
      ...defaults,
      ...parsed,
    };
  } catch {
    return defaults;
  }
}

export function saveApiConfig(config) {
  try {
    localStorage.setItem(API_CONFIG_KEY, JSON.stringify(config));
    return config;
  } catch (err) {
    console.error('Failed to persist API config:', err);
    return config;
  }
}

export function mergeWithDefaults(parsed, { preserveEmptyLinks = false } = {}) {
  const hasLinksArray = Array.isArray(parsed?.links);
  return {
    ...DEFAULT_APP_STATE,
    ...parsed,
    profile: {
      ...DEFAULT_APP_STATE.profile,
      ...(parsed?.profile || {}),
      socials: Array.isArray(parsed?.profile?.socials)
        ? parsed.profile.socials
        : DEFAULT_APP_STATE.profile.socials,
    },
    categories:
      Array.isArray(parsed?.categories) && parsed.categories.length > 0
        ? parsed.categories
        : DEFAULT_APP_STATE.categories,
    links: hasLinksArray
      ? preserveEmptyLinks || parsed.links.length > 0
        ? parsed.links
        : []
      : DEFAULT_APP_STATE.links,
    analytics: {
      ...DEFAULT_APP_STATE.analytics,
      ...(parsed?.analytics || {}),
      trends: {
        ...DEFAULT_APP_STATE.analytics.trends,
        ...(parsed?.analytics?.trends || {}),
      },
      weeklySeries:
        Array.isArray(parsed?.analytics?.weeklySeries) &&
        parsed.analytics.weeklySeries.length > 0
          ? parsed.analytics.weeklySeries
          : DEFAULT_APP_STATE.analytics.weeklySeries,
      recentLogs: Array.isArray(parsed?.analytics?.recentLogs)
        ? parsed.analytics.recentLogs
        : DEFAULT_APP_STATE.analytics.recentLogs,
    },
    appearance: {
      ...DEFAULT_APP_STATE.appearance,
      ...(parsed?.appearance || {}),
    },
    notifications: Array.isArray(parsed?.notifications)
      ? parsed.notifications
      : DEFAULT_APP_STATE.notifications,
  };
}

export function loadLocalState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_APP_STATE);
    const parsed = JSON.parse(raw);
    return mergeWithDefaults(parsed, { preserveEmptyLinks: true });
  } catch (err) {
    console.warn('Corrupted local state detected, restoring defaults:', err);
    return structuredClone(DEFAULT_APP_STATE);
  }
}

export function saveLocalState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (err) {
    console.error('Failed to save state to localStorage:', err);
    return false;
  }
}

export function isAppsScriptEditorUrl(url) {
  const s = String(url || '').trim();
  return /script\.google\.com/i.test(s) && (/\/projects\//i.test(s) || /\/edit(\?|#|$)/i.test(s));
}

function buildAppsScriptGetUrl(baseUrl, action, token = '', extraParams = {}) {
  const url = new URL(baseUrl);
  url.searchParams.set('action', action);
  if (token) url.searchParams.set('token', token);
  Object.entries(extraParams || {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v) !== '') {
      url.searchParams.set(k, String(v));
    }
  });
  return url.toString();
}

async function remoteRequest(action, payload = {}, overrideConfig = null) {
  const cfg = overrideConfig || getApiConfig();
  if (!cfg.endpointUrl || cfg.provider === 'local') {
    return { skipped: true };
  }

  const isAppsScript = cfg.provider === 'apps_script';
  const isGet = action === 'fetch' || action === 'fetchPublic' || action === 'ping';

  let targetUrl = cfg.endpointUrl;
  const fetchOptions = {
    method: isGet ? 'GET' : 'POST',
    redirect: 'follow',
  };

  if (isAppsScript) {
    if (isGet) {
      targetUrl = buildAppsScriptGetUrl(cfg.endpointUrl, action, cfg.apiKey, payload);
    } else {
      // text/plain avoids CORS preflight OPTIONS which Google Apps Script Web App rejects
      fetchOptions.headers = { 'Content-Type': 'text/plain;charset=utf-8' };
      fetchOptions.body = JSON.stringify({
        action,
        token: cfg.apiKey || '',
        payload,
      });
    }
  } else {
    const headers = { 'Content-Type': 'application/json' };
    if (cfg.apiKey) {
      headers.Authorization = `Bearer ${cfg.apiKey}`;
      headers.apikey = cfg.apiKey;
    }
    fetchOptions.headers = headers;
    if (!isGet) {
      fetchOptions.body = JSON.stringify({ action, payload });
    }
  }

  const response = await fetch(targetUrl, fetchOptions);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const data = await response.json().catch(() => ({ ok: true }));
  if (data && data.ok === false) {
    throw new Error(data.error || 'Server backend mengembalikan error.');
  }
  return data;
}

export function sanitizePublicState(rawState) {
  const merged = mergeWithDefaults(rawState, { preserveEmptyLinks: true });
  const rawProfile = merged.profile || DEFAULT_APP_STATE.profile;
  const publicLinks = (merged.links || [])
    .filter((l) => Boolean(l && l.visible))
    .map(({ ownerEmail, ...rest }) => ({
      ...rest,
      visible: true,
      clicks: 0,
    }));

  return {
    ...merged,
    profile: {
      name: rawProfile.name || DEFAULT_APP_STATE.profile.name,
      verified: Boolean(rawProfile.verified),
      role: rawProfile.role || DEFAULT_APP_STATE.profile.role,
      institution: rawProfile.institution || DEFAULT_APP_STATE.profile.institution,
      location: rawProfile.location || '',
      tagline: rawProfile.tagline || '',
      avatarUrl: rawProfile.avatarUrl || DEFAULT_APP_STATE.profile.avatarUrl,
      bannerUrl: rawProfile.bannerUrl || DEFAULT_APP_STATE.profile.bannerUrl,
      publicSlug: rawProfile.publicSlug || 'portal-sekolah',
      socials: Array.isArray(rawProfile.socials) ? rawProfile.socials : [],
    },
    links: publicLinks,
    analytics: createZeroAnalytics(),
    appearance: {
      ...merged.appearance,
      showClickCounts: false,
    },
    notifications: [],
  };
}

export const apiService = {
  isRemoteActive() {
    const cfg = getApiConfig();
    return Boolean(cfg.autoSync && cfg.endpointUrl && cfg.provider !== 'local');
  },

  async fetchPublicState(portalSlug = '') {
    const cfg = getApiConfig();
    if (!cfg.endpointUrl || cfg.provider === 'local') {
      return { skipped: true, state: sanitizePublicState(loadLocalState()) };
    }

    const res = await remoteRequest('fetchPublic', portalSlug ? { portal: portalSlug } : {});
    const remoteState = res?.data && typeof res.data === 'object' ? res.data : res;
    if (res?.spreadsheetUrl) {
      saveApiConfig({
        ...cfg,
        spreadsheetUrl: res.spreadsheetUrl,
        lastSyncedAt: new Date().toISOString(),
      });
    }
    const sanitized = sanitizePublicState(remoteState);
    return {
      ok: true,
      publicOnly: true,
      hasData: Boolean(
        res?.hasData ||
          remoteState?.hasRegisteredAdmin ||
          remoteState?.profile?.name ||
          sanitized.links.length > 0
      ),
      hasRegisteredAdmin: Boolean(remoteState?.hasRegisteredAdmin),
      spreadsheetUrl: res?.spreadsheetUrl || cfg.spreadsheetUrl || '',
      state: sanitized,
    };
  },

  async fetchFullState(userEmail = '') {
    const cfg = getApiConfig();
    if (!cfg.endpointUrl || cfg.provider === 'local') {
      return { skipped: true, state: loadLocalState() };
    }

    const res = await remoteRequest('fetch', userEmail ? { userEmail } : {});
    const remoteState = res?.data && typeof res.data === 'object' ? res.data : res;
    if (res?.spreadsheetUrl) {
      saveApiConfig({
        ...cfg,
        spreadsheetUrl: res.spreadsheetUrl,
        lastSyncedAt: new Date().toISOString(),
      });
    }
    const merged = mergeWithDefaults(remoteState, { preserveEmptyLinks: true });
    return {
      ok: true,
      hasData: Boolean(
        res?.hasData ||
          remoteState?.hasRegisteredAdmin ||
          remoteState?.profile?.registeredEmail ||
          (remoteState?.links && remoteState.links.length > 0)
      ),
      hasRegisteredAdmin: Boolean(remoteState?.hasRegisteredAdmin),
      spreadsheetUrl: res?.spreadsheetUrl || cfg.spreadsheetUrl || '',
      state: merged,
    };
  },

  async registerUser(payload) {
    const cfg = getApiConfig();
    if (cfg.endpointUrl && cfg.provider !== 'local') {
      const res = await remoteRequest('register', payload);
      if (res?.spreadsheetUrl) {
        saveApiConfig({
          ...cfg,
          spreadsheetUrl: res.spreadsheetUrl,
          lastSyncedAt: new Date().toISOString(),
        });
      }
      saveLocalUserRecord({
        ...res.user,
        passwordHash: payload.passwordHash,
      });
      saveAuthSession(res.user);
      return res;
    }

    // Offline local mode registration fallback
    const users = getLocalUsers();
    const exists = users.some(
      (u) => String(u.googleEmail || '').toLowerCase() === payload.googleEmail
    );
    if (exists) {
      throw new Error('Akun Google ini sudah terdaftar. Silakan masuk melalui tab Login.');
    }
    const user = {
      id: `usr-${Date.now()}`,
      googleEmail: payload.googleEmail,
      fullName: payload.fullName,
      role: payload.role,
      institution: payload.institution,
      location: payload.location,
      verified: true,
      registeredAt: new Date().toISOString(),
    };
    saveLocalUserRecord({ ...user, passwordHash: payload.passwordHash });
    saveAuthSession(user);
    return { ok: true, user, localOnly: true };
  },

  async loginUser({ googleEmail, passwordHash }) {
    const cfg = getApiConfig();
    if (cfg.endpointUrl && cfg.provider !== 'local') {
      const res = await remoteRequest('login', { googleEmail, passwordHash });
      if (res?.spreadsheetUrl) {
        saveApiConfig({
          ...cfg,
          spreadsheetUrl: res.spreadsheetUrl,
          lastSyncedAt: new Date().toISOString(),
        });
      }
      saveAuthSession(res.user);
      return res;
    }

    const users = getLocalUsers();
    const found = users.find(
      (u) => String(u.googleEmail || '').toLowerCase() === googleEmail
    );
    if (!found) {
      throw new Error('Akun Google belum terdaftar. Silakan daftar terlebih dahulu.');
    }
    if (found.passwordHash !== passwordHash) {
      throw new Error('Password tidak sesuai untuk Akun Google tersebut.');
    }
    const safeUser = {
      id: found.id,
      googleEmail: found.googleEmail,
      fullName: found.fullName,
      role: found.role,
      institution: found.institution,
      location: found.location,
      verified: true,
      registeredAt: found.registeredAt,
    };
    saveAuthSession(safeUser);
    return { ok: true, user: safeUser, localOnly: true };
  },

  async uploadProfileMedia({
    userEmail,
    mediaType,
    base64Data,
    mimeType,
    fileName,
    previewDataUrl,
  }) {
    const cfg = getApiConfig();
    if (!cfg.endpointUrl || cfg.provider === 'local') {
      return {
        ok: true,
        localOnly: true,
        mediaType,
        displayImageUrl: previewDataUrl,
      };
    }

    try {
      const res = await remoteRequest('uploadProfileMedia', {
        userEmail,
        mediaType,
        base64Data,
        mimeType,
        fileName,
      });
      if (res?.spreadsheetUrl) {
        saveApiConfig({
          ...cfg,
          spreadsheetUrl: res.spreadsheetUrl,
          lastSyncedAt: new Date().toISOString(),
        });
      }
      if (res?.user) {
        saveAuthSession(res.user);
      }
      return res;
    } catch (err) {
      if (String(err?.message || '').includes('uploadProfileMedia')) {
        throw new Error(
          'Backend Apps Script belum diperbarui ke versi terbaru (perlu re-deploy Code.gs & mengizinkan akses Drive).'
        );
      }
      throw err;
    }
  },

  async pushFullState(state, actionName = 'syncAll', userEmail = '') {
    const cfg = getApiConfig();
    if (!cfg.endpointUrl || cfg.provider === 'local') {
      return { skipped: true };
    }
    const scopedEmail = userEmail || state?.profile?.registeredEmail || '';
    const res = await remoteRequest(actionName, { state, userEmail: scopedEmail });
    saveApiConfig({
      ...cfg,
      spreadsheetUrl: res?.spreadsheetUrl || cfg.spreadsheetUrl || '',
      lastSyncedAt: new Date().toISOString(),
    });
    return res;
  },

  async fetchLinks() {
    const state = loadLocalState();
    if (this.isRemoteActive()) {
      try {
        const res = await this.fetchFullState();
        if (res.ok && res.hasData) return res.state.links;
      } catch (err) {
        console.warn('Remote fetchLinks fallback to localStorage:', err.message);
      }
    }
    return state.links;
  },

  async saveLink(link, currentState) {
    const exists = currentState.links.some((item) => item.id === link.id);
    const nextLinks = exists
      ? currentState.links.map((item) => (item.id === link.id ? link : item))
      : [link, ...currentState.links];

    const nextState = { ...currentState, links: nextLinks };
    saveLocalState(nextState);

    if (this.isRemoteActive()) {
      remoteRequest('saveLink', { link }).catch((err) =>
        console.warn('Remote saveLink error:', err.message)
      );
    }
    return nextState;
  },

  async deleteLink(linkId, currentState) {
    const nextLinks = currentState.links.filter((item) => item.id !== linkId);
    const nextState = { ...currentState, links: nextLinks };
    saveLocalState(nextState);

    if (this.isRemoteActive()) {
      remoteRequest('deleteLink', { id: linkId }).catch((err) =>
        console.warn('Remote deleteLink error:', err.message)
      );
    }
    return nextState;
  },

  syncAction(action, payload) {
    if (!this.isRemoteActive()) return Promise.resolve({ skipped: true });
    return remoteRequest(action, payload).catch((err) => {
      console.warn(`Remote ${action} error:`, err.message);
      return { ok: false, error: err.message };
    });
  },

  async trackClick(linkId, sourceLabel, currentState) {
    const target = currentState.links.find((l) => l.id === linkId);
    if (!target) return currentState;

    const { isNewVisitor, isUniqueLinkClick } = consumeVisitorOpenCheck(linkId);
    const nextLinks = currentState.links.map((l) =>
      l.id === linkId ? { ...l, clicks: (Number(l.clicks) || 0) + 1 } : l
    );

    const totalClicks = nextLinks.reduce((sum, l) => sum + (Number(l.clicks) || 0), 0);
    const dayIndex = (new Date().getDay() + 6) % 7;
    const nextSeries = currentState.analytics.weeklySeries.map((entry, idx) =>
      idx === dayIndex
        ? {
            ...entry,
            clicks: (Number(entry.clicks) || 0) + 1,
            visitors: (Number(entry.visitors) || 0) + (isNewVisitor ? 1 : 0),
          }
        : entry
    );

    const nextLog = {
      id: `log-${Date.now()}`,
      linkTitle: target.title,
      action: 'Dibuka',
      time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
      source: sourceLabel,
    };

    const nextState = {
      ...currentState,
      links: nextLinks,
      analytics: {
        ...currentState.analytics,
        baseTotalClicks: totalClicks,
        visitors: (Number(currentState.analytics.visitors) || 0) + (isNewVisitor ? 1 : 0),
        uniqueClicks:
          (Number(currentState.analytics.uniqueClicks) || 0) + (isUniqueLinkClick ? 1 : 0),
        weeklySeries: nextSeries,
        recentLogs: [nextLog, ...(currentState.analytics.recentLogs || [])].slice(0, 12),
      },
    };
    saveLocalState(nextState);

    if (this.isRemoteActive()) {
      remoteRequest('trackClick', {
        id: linkId,
        source: sourceLabel,
        isNewVisitor,
        isUniqueLinkClick,
      }).catch(() => {});
    }
    return nextState;
  },

  async testConnection(endpointUrl, apiKey = '', provider = 'apps_script') {
    if (!endpointUrl) {
      return { ok: false, message: 'URL endpoint belum diisi.' };
    }
    if (provider === 'apps_script' && isAppsScriptEditorUrl(endpointUrl)) {
      return {
        ok: false,
        message:
          'URL yang dimasukkan masih URL Editor (/edit). Klik Deploy -> New deployment -> Web app di Apps Script lalu tempel URL yang berakhiran /exec.',
      };
    }
    try {
      const override = {
        provider,
        endpointUrl: endpointUrl.trim(),
        apiKey,
      };
      const res = await remoteRequest(
        provider === 'apps_script' ? 'ping' : 'fetch',
        {},
        override
      );
      return {
        ok: true,
        spreadsheetUrl: res?.spreadsheetUrl || '',
        spreadsheetName: res?.spreadsheetName || '',
        message:
          res?.message ||
          `Terhubung sukses ke backend${res?.spreadsheetName ? ` (${res.spreadsheetName})` : ''}!`,
      };
    } catch (err) {
      return {
        ok: false,
        message: `Gagal menghubungi endpoint: ${err.message}`,
      };
    }
  },
};

export function createBackupDownload(state) {
  const payload = {
    exportedAt: new Date().toISOString(),
    app: 'School LinkHub & Drive Portal',
    data: state,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const slug = state?.profile?.publicSlug || 'school-linkhub';
  a.href = url;
  a.download = `backup-${slug}-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseImportedBackup(rawText) {
  const parsed = JSON.parse(rawText);
  const candidate = parsed?.data && typeof parsed.data === 'object' ? parsed.data : parsed;
  if (!candidate || !Array.isArray(candidate.links) || !candidate.profile) {
    throw new Error('Format JSON tidak valid: properti profile atau links tidak ditemukan.');
  }
  return mergeWithDefaults(candidate, { preserveEmptyLinks: true });
}
