import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  createZeroAnalytics,
  DEFAULT_APP_STATE,
  EMPTY_PRODUCTION_STATE,
} from '../data/defaultData';
import {
  apiService,
  consumeVisitorOpenCheck,
  getApiConfig,
  hasLocalRegisteredUsers,
  loadAuthSession,
  loadLocalState,
  parseImportedBackup,
  resetVisitorTrackingKeys,
  sanitizePublicState,
  saveAuthSession,
  saveLocalState,
} from '../services/apiService';
import { normalizeUrl, parseDriveUrl } from '../utils/driveParser';

const LinksStoreContext = createContext(null);
const SearchContext = createContext(null);

export function LinksStoreProvider({ children }) {
  const [appState, setAppState] = useState(() => loadLocalState());
  const [currentUser, setCurrentUser] = useState(() => loadAuthSession());
  const [hasRegisteredAdmin, setHasRegisteredAdmin] = useState(() =>
    Boolean(loadLocalState()?.hasRegisteredAdmin || hasLocalRegisteredUsers())
  );
  const [activeNav, setActiveNav] = useState('dashboard');
  const [isPublicMode, setIsPublicMode] = useState(() => {
    const sessionUser = loadAuthSession();
    if (!sessionUser) return true; // Publik otomatis secara bawaan
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('mode') === 'public') {
      return true;
    }
    return false;
  });
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('Semua');
  const [toasts, setToasts] = useState([]);
  const [syncStatus, setSyncStatus] = useState('idle'); // 'idle' | 'syncing' | 'synced' | 'error'

  // Unauthenticated visitors are ALWAYS locked to public view and cannot reach Dashboard views
  const effectivePublicMode = !currentUser ? true : isPublicMode;
  const effectiveActiveNav = !currentUser ? 'dashboard' : activeNav;

  const exposedAppState = useMemo(
    () => (!currentUser ? sanitizePublicState(appState) : appState),
    [appState, currentUser]
  );

  // Sync dark mode class on <html>
  useEffect(() => {
    const isDark = Boolean(appState?.appearance?.darkMode);
    document.documentElement.classList.toggle('dark', isDark);
  }, [appState?.appearance?.darkMode]);

  // Persist appState whenever it changes
  useEffect(() => {
    saveLocalState(appState);
  }, [appState]);

  const safeSetActiveNav = useCallback(
    (nav) => {
      if (!currentUser) return;
      setActiveNav(nav);
    },
    [currentUser]
  );

  const addToast = useCallback((message, type = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  // Initial hydrate from connected Google Apps Script:
  // Public visitors ONLY fetch sanitized public links (optional ?portal=slug filter),
  // whereas logged-in users load ONLY their own isolated profile, Drive media, and links.
  useEffect(() => {
    const cfg = getApiConfig();
    if (!cfg.autoSync || !cfg.endpointUrl || cfg.provider === 'local') return;

    const portalSlug =
      typeof window !== 'undefined'
        ? new URLSearchParams(window.location.search).get('portal') || ''
        : '';

    let cancelled = false;
    setSyncStatus('syncing');
    const loader = currentUser
      ? apiService.fetchFullState(currentUser.googleEmail)
      : apiService.fetchPublicState(portalSlug);

    loader
      .then((res) => {
        if (cancelled) return;
        if (typeof res.hasRegisteredAdmin === 'boolean') {
          setHasRegisteredAdmin(res.hasRegisteredAdmin || hasLocalRegisteredUsers());
        }
        if (res.ok && res.hasData && res.state) {
          setAppState(res.state);
        }
        setSyncStatus('synced');
      })
      .catch(() => {
        if (!cancelled) setSyncStatus('error');
      });

    return () => {
      cancelled = true;
    };
  }, [currentUser]);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toggleDarkMode = useCallback(() => {
    setAppState((prev) => {
      const nextAppearance = { ...prev.appearance, darkMode: !prev.appearance.darkMode };
      if (currentUser) {
        apiService.syncAction('updateAppearance', { appearance: nextAppearance });
      }
      return {
        ...prev,
        appearance: nextAppearance,
      };
    });
  }, [currentUser]);

  const togglePublicMode = useCallback(
    (forceValue) => {
      const next = typeof forceValue === 'boolean' ? forceValue : !effectivePublicMode;
      if (!currentUser) {
        setIsPublicMode(true);
        if (!next) {
          addToast('User belum login hanya dapat melihat link publik yang dibagikan.', 'info');
        }
        return false;
      }
      setIsPublicMode(next);
      addToast(
        next ? 'Mode Publik aktif — hanya menampilkan link yang dibagikan' : 'Masuk ke Dashboard Admin',
        'info'
      );
      if (next) {
        setActiveNav('dashboard');
        setIsMobileSidebarOpen(false);
      }
      return true;
    },
    [effectivePublicMode, currentUser, addToast]
  );

  const registerAccount = useCallback(
    async (regPayload) => {
      setSyncStatus('syncing');
      try {
        const res = await apiService.registerUser({
          ...regPayload,
          categories: appState.categories,
        });
        setCurrentUser(res.user);
        setHasRegisteredAdmin(true);

        if (res.data) {
          const merged = {
            ...appState,
            ...res.data,
            hasRegisteredAdmin: true,
            profile: res.data.profile || {
              ...appState.profile,
              name: regPayload.fullName,
              role: regPayload.role,
              institution: regPayload.institution,
              location: regPayload.location,
              registeredEmail: regPayload.googleEmail,
              verified: true,
            },
          };
          setAppState(merged);
        } else {
          setAppState((prev) => ({
            ...prev,
            hasRegisteredAdmin: true,
            profile: prev.profile?.registeredEmail
              ? prev.profile
              : {
                  ...prev.profile,
                  name: regPayload.fullName,
                  role: regPayload.role,
                  institution: regPayload.institution,
                  location: regPayload.location || prev.profile.location,
                  registeredEmail: regPayload.googleEmail,
                  verified: true,
                },
          }));
        }

        setIsPublicMode(false);
        setActiveNav('dashboard');
        setSyncStatus('synced');
        addToast(
          res.localOnly
            ? 'Akun Google terdaftar secara lokal & masuk Dashboard!'
            : 'Pendaftaran tersimpan di Google Sheets! Selamat datang.'
        );
        return res;
      } catch (err) {
        setSyncStatus('error');
        throw err;
      }
    },
    [appState, addToast]
  );

  const loginAccount = useCallback(
    async (loginPayload) => {
      setSyncStatus('syncing');
      try {
        const res = await apiService.loginUser(loginPayload);
        setCurrentUser(res.user);
        setHasRegisteredAdmin(true);
        if (res.data) {
          setAppState((prev) => ({
            ...prev,
            ...res.data,
            hasRegisteredAdmin: true,
            profile: res.data.profile || prev.profile,
            categories:
              Array.isArray(res.data.categories) && res.data.categories.length > 0
                ? res.data.categories
                : prev.categories,
            links: Array.isArray(res.data.links) ? res.data.links : prev.links,
          }));
        }
        setIsPublicMode(false);
        setActiveNav('dashboard');
        setSyncStatus('synced');
        addToast(`Selamat datang, ${res.user.fullName || res.user.googleEmail}!`);
        return res;
      } catch (err) {
        setSyncStatus('error');
        throw err;
      }
    },
    [addToast]
  );

  const logoutAccount = useCallback(() => {
    saveAuthSession(null);
    setCurrentUser(null);
    setIsPublicMode(true);
    setActiveNav('dashboard');
    setIsMobileSidebarOpen(false);
    addToast('Anda telah keluar. Portal kembali ke Mode Publik.', 'info');
  }, [addToast]);

  const updateProfile = useCallback(
    (profilePatch) => {
      if (!currentUser) return;
      const nextProfile = {
        ...appState.profile,
        ...profilePatch,
        registeredEmail: currentUser.googleEmail,
      };
      setAppState((prev) => ({
        ...prev,
        profile: nextProfile,
      }));
      const nextSessionUser = {
        ...currentUser,
        fullName: nextProfile.name || currentUser.fullName,
        role: nextProfile.role || currentUser.role,
        institution: nextProfile.institution || currentUser.institution,
        location: nextProfile.location || currentUser.location,
        avatarUrl: nextProfile.avatarUrl || currentUser.avatarUrl,
        bannerUrl: nextProfile.bannerUrl || currentUser.bannerUrl,
        publicSlug: nextProfile.publicSlug || currentUser.publicSlug,
      };
      setCurrentUser(nextSessionUser);
      saveAuthSession(nextSessionUser);
      apiService.syncAction('updateProfile', {
        profile: nextProfile,
        userEmail: currentUser.googleEmail,
      });
      addToast('Profil sekolah diperbarui');
    },
    [currentUser, appState.profile, addToast]
  );

  const uploadProfileImage = useCallback(
    async (preparedImage) => {
      if (!currentUser) {
        throw new Error('Silakan login terlebih dahulu.');
      }
      setSyncStatus('syncing');
      try {
        const res = await apiService.uploadProfileMedia({
          userEmail: currentUser.googleEmail,
          ...preparedImage,
        });
        const nextUrl = res.displayImageUrl;
        const field = preparedImage.mediaType === 'banner' ? 'bannerUrl' : 'avatarUrl';

        const nextProfile = res.profile
          ? { ...appState.profile, ...res.profile, [field]: nextUrl }
          : { ...appState.profile, [field]: nextUrl };

        setAppState((prev) => ({
          ...prev,
          profile: nextProfile,
        }));

        const nextUser = res.user
          ? { ...currentUser, ...res.user, [field]: nextUrl }
          : { ...currentUser, [field]: nextUrl };
        setCurrentUser(nextUser);
        saveAuthSession(nextUser);
        setSyncStatus('synced');

        addToast(
          res.localOnly
            ? `${preparedImage.mediaType === 'banner' ? 'Banner' : 'Avatar'} diperbarui di cache lokal`
            : `${preparedImage.mediaType === 'banner' ? 'Banner' : 'Avatar'} disimpan ke Drive & Google Sheets!`
        );
        return res;
      } catch (err) {
        setSyncStatus('error');
        addToast(err.message || 'Gagal mengunggah gambar', 'error');
        throw err;
      }
    },
    [currentUser, appState.profile, addToast]
  );

  const updateAppearance = useCallback(
    (appearancePatch) => {
      if (!currentUser) return;
      const nextAppearance = { ...appState.appearance, ...appearancePatch };
      setAppState((prev) => ({
        ...prev,
        appearance: nextAppearance,
      }));
      apiService.syncAction('updateAppearance', { appearance: nextAppearance });
    },
    [currentUser, appState.appearance]
  );

  const upsertLink = useCallback(
    async (linkPayload) => {
      if (!currentUser) return null;
      const normalizedUrl = normalizeUrl(linkPayload.url);
      const parsed = parseDriveUrl(normalizedUrl);
      const isEdit = Boolean(linkPayload.id);

      const prepared = {
        id: linkPayload.id || `link-${Date.now()}`,
        title: linkPayload.title.trim(),
        subtitle: (linkPayload.subtitle || '').trim(),
        url: normalizedUrl,
        category: linkPayload.category || parsed.suggestedCategory,
        theme: linkPayload.theme || parsed.accentTheme,
        iconName: linkPayload.iconName || parsed.iconName,
        thumbnailUrl: (linkPayload.thumbnailUrl || '').trim(),
        linkType: parsed.type,
        customBadge: linkPayload.customBadge || parsed.shortBadge,
        visible: linkPayload.visible !== undefined ? Boolean(linkPayload.visible) : true,
        pinned: Boolean(linkPayload.pinned),
        clicks: Number(linkPayload.clicks) || 0,
        ownerEmail: linkPayload.ownerEmail || currentUser.googleEmail || '',
        ownerName: linkPayload.ownerName || currentUser.fullName || '',
        tags: Array.isArray(linkPayload.tags)
          ? linkPayload.tags
          : String(linkPayload.tags || '')
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean),
        createdAt: linkPayload.createdAt || new Date().toISOString(),
      };

      setAppState((prev) => {
        const exists = prev.links.some((item) => item.id === prepared.id);
        const nextLinks = exists
          ? prev.links.map((item) => (item.id === prepared.id ? prepared : item))
          : [prepared, ...prev.links];
        return { ...prev, links: nextLinks };
      });

      apiService.syncAction('saveLink', {
        link: prepared,
        userEmail: currentUser.googleEmail,
      });
      addToast(isEdit ? 'Tautan berhasil diperbarui' : 'Link baru berhasil ditambah');
      return prepared;
    },
    [currentUser, addToast]
  );

  const deleteLink = useCallback(
    (linkId) => {
      if (!currentUser) return;
      setAppState((prev) => ({
        ...prev,
        links: prev.links.filter((item) => item.id !== linkId),
        appearance:
          prev.appearance.highlightLinkId === linkId
            ? { ...prev.appearance, highlightLinkId: '' }
            : prev.appearance,
      }));
      apiService.syncAction('deleteLink', {
        id: linkId,
        userEmail: currentUser.googleEmail,
      });
      addToast('Tautan dihapus', 'info');
    },
    [currentUser, addToast]
  );

  const togglePinLink = useCallback(
    (linkId) => {
      if (!currentUser) return;
      const target = appState.links.find((item) => item.id === linkId);
      if (!target) return;
      const updated = { ...target, pinned: !target.pinned };
      setAppState((prev) => ({
        ...prev,
        links: prev.links.map((item) => (item.id === linkId ? updated : item)),
      }));
      apiService.syncAction('saveLink', {
        link: updated,
        userEmail: currentUser.googleEmail,
      });
      addToast(updated.pinned ? 'Tautan di-pin ke posisi teratas' : 'Pin tautan dilepas', 'info');
    },
    [currentUser, appState.links, addToast]
  );

  const toggleVisibilityLink = useCallback(
    (linkId) => {
      if (!currentUser) return;
      const target = appState.links.find((item) => item.id === linkId);
      if (!target) return;
      const updated = { ...target, visible: !target.visible };
      setAppState((prev) => ({
        ...prev,
        links: prev.links.map((item) => (item.id === linkId ? updated : item)),
      }));
      apiService.syncAction('saveLink', {
        link: updated,
        userEmail: currentUser.googleEmail,
      });
      addToast(updated.visible ? 'Tautan dibagikan ke publik' : 'Tautan dipindahkan ke arsip privat', 'info');
    },
    [currentUser, appState.links, addToast]
  );

  const reorderLinks = useCallback(
    (sourceId, targetId) => {
      if (!currentUser) return;
      if (!sourceId || !targetId || sourceId === targetId) return;
      const list = [...appState.links];
      const fromIdx = list.findIndex((item) => item.id === sourceId);
      const toIdx = list.findIndex((item) => item.id === targetId);
      if (fromIdx === -1 || toIdx === -1) return;
      const [moved] = list.splice(fromIdx, 1);
      list.splice(toIdx, 0, moved);
      setAppState((prev) => ({ ...prev, links: list }));
      apiService.syncAction('reorderLinks', {
        links: list,
        userEmail: currentUser.googleEmail,
      });
    },
    [currentUser, appState.links]
  );

  const moveLinkStep = useCallback(
    (linkId, direction) => {
      if (!currentUser) return;
      const list = [...appState.links];
      const idx = list.findIndex((item) => item.id === linkId);
      if (idx === -1) return;
      const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (swapIdx < 0 || swapIdx >= list.length) return;
      [list[idx], list[swapIdx]] = [list[swapIdx], list[idx]];
      setAppState((prev) => ({ ...prev, links: list }));
      apiService.syncAction('reorderLinks', {
        links: list,
        userEmail: currentUser.googleEmail,
      });
    },
    [currentUser, appState.links]
  );

  const recordLinkAction = useCallback(async (linkId, sourceLabel = 'Portal') => {
    if (sourceLabel === 'Quick Copy') {
      return;
    }

    const { isNewVisitor, isUniqueLinkClick } = consumeVisitorOpenCheck(linkId);
    const nowTime = new Date().toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    });

    setAppState((prev) => {
      const target = prev.links.find((l) => l.id === linkId);
      if (!target) return prev;
      const nextLinks = prev.links.map((l) =>
        l.id === linkId ? { ...l, clicks: (Number(l.clicks) || 0) + 1 } : l
      );
      const totalClicks = nextLinks.reduce(
        (sum, l) => sum + (Number(l.clicks) || 0),
        0
      );
      const dayIndex = (new Date().getDay() + 6) % 7;
      const nextSeries = prev.analytics.weeklySeries.map((entry, idx) =>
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
        time: nowTime,
        source: sourceLabel,
      };
      return {
        ...prev,
        links: nextLinks,
        analytics: {
          ...prev.analytics,
          baseTotalClicks: totalClicks,
          visitors: (Number(prev.analytics.visitors) || 0) + (isNewVisitor ? 1 : 0),
          uniqueClicks:
            (Number(prev.analytics.uniqueClicks) || 0) + (isUniqueLinkClick ? 1 : 0),
          weeklySeries: nextSeries,
          recentLogs: [nextLog, ...(prev.analytics.recentLogs || [])].slice(0, 12),
        },
      };
    });
    apiService.syncAction('trackClick', {
      id: linkId,
      source: sourceLabel,
      isNewVisitor,
      isUniqueLinkClick,
    });
  }, []);

  const copyLinkUrl = useCallback(
    async (link) => {
      try {
        await navigator.clipboard.writeText(link.url);
        addToast(`Link "${link.title}" disalin!`);
      } catch {
        addToast('Gagal menyalin ke clipboard', 'error');
      }
    },
    [addToast]
  );

  // Category CRUD
  const addCategory = useCallback(
    (catPayload) => {
      if (!currentUser) return;
      const cleanName = catPayload.name.trim();
      if (!cleanName) return;
      const exists = appState.categories.some(
        (c) => c.name.toLowerCase() === cleanName.toLowerCase()
      );
      if (exists) {
        addToast('Kategori dengan nama tersebut sudah ada', 'error');
        return;
      }
      const nextCat = {
        id: cleanName,
        name: cleanName,
        description: (catPayload.description || '').trim() || 'Kategori folder tautan sekolah',
        theme: catPayload.theme || 'blue',
        iconName: catPayload.iconName || 'FolderOpen',
      };
      const nextCategories = [...appState.categories, nextCat];
      setAppState((prev) => ({
        ...prev,
        categories: nextCategories,
      }));
      apiService.syncAction('saveCategories', { categories: nextCategories });
      addToast(`Kategori "${cleanName}" ditambahkan`);
    },
    [currentUser, appState.categories, addToast]
  );

  const deleteCategory = useCallback(
    (categoryId) => {
      if (!currentUser) return;
      const fallback =
        appState.categories.find((c) => c.id !== categoryId)?.name || 'Website & Layanan';
      const nextCategories = appState.categories.filter((c) => c.id !== categoryId);
      const nextLinks = appState.links.map((l) =>
        l.category === categoryId ? { ...l, category: fallback } : l
      );
      setAppState((prev) => ({
        ...prev,
        categories: nextCategories,
        links: nextLinks,
      }));
      apiService.syncAction('saveCategories', { categories: nextCategories });
      apiService.syncAction('reorderLinks', { links: nextLinks });
      setActiveCategory('Semua');
      addToast('Kategori berhasil dihapus', 'info');
    },
    [currentUser, appState.categories, appState.links, addToast]
  );

  const markNotificationsRead = useCallback(() => {
    if (!currentUser) return;
    setAppState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, unread: false })),
    }));
  }, [currentUser]);

  const importStateJson = useCallback(
    (rawText) => {
      if (!currentUser) return false;
      try {
        const restored = parseImportedBackup(rawText);
        setAppState(restored);
        apiService.pushFullState(restored, 'syncAll').catch(() => {});
        addToast('Backup JSON berhasil dipulihkan');
        return true;
      } catch (err) {
        addToast(err.message || 'Gagal memproses file JSON', 'error');
        return false;
      }
    },
    [currentUser, addToast]
  );

  const resetAnalyticsOnly = useCallback(() => {
    if (!currentUser) return;
    resetVisitorTrackingKeys();
    const zeroAnalytics = createZeroAnalytics();
    const zeroLinks = appState.links.map((l) => ({ ...l, clicks: 0 }));
    const nextState = {
      ...appState,
      links: zeroLinks,
      analytics: zeroAnalytics,
      notifications: [],
    };
    setAppState(nextState);
    apiService.pushFullState(nextState, 'resetData').catch(() => {});
    addToast('Statistik analytics direset ke 0', 'info');
  }, [currentUser, appState, addToast]);

  const resetToDefaultState = useCallback(() => {
    if (!currentUser) return;
    resetVisitorTrackingKeys();
    const fresh = structuredClone(DEFAULT_APP_STATE);
    setAppState(fresh);
    setActiveCategory('Semua');
    setSearchQuery('');
    apiService.pushFullState(fresh, 'resetData').catch(() => {});
    addToast('Data portal dikembalikan ke tautan sekolah awal (statistik 0)', 'info');
  }, [currentUser, addToast]);

  const clearDemoData = useCallback(() => {
    if (!currentUser) return;
    resetVisitorTrackingKeys();
    const clean = {
      ...structuredClone(EMPTY_PRODUCTION_STATE),
      hasRegisteredAdmin,
      profile: {
        ...appState.profile,
      },
      categories: appState.categories,
    };
    setAppState(clean);
    setActiveCategory('Semua');
    setSearchQuery('');
    apiService.pushFullState(clean, 'resetData').catch(() => {});
    addToast('Semua tautan & statistik dibersihkan ke 0', 'info');
  }, [currentUser, appState.profile, appState.categories, hasRegisteredAdmin, addToast]);

  const pushAllToBackend = useCallback(async () => {
    if (!currentUser) return { ok: false };
    setSyncStatus('syncing');
    try {
      const res = await apiService.pushFullState(
        appState,
        'syncAll',
        currentUser.googleEmail
      );
      if (res?.skipped) {
        setSyncStatus('idle');
        addToast('Atur dan simpan URL endpoint Apps Script terlebih dahulu', 'error');
        return { ok: false };
      }
      setSyncStatus('synced');
      addToast('Seluruh data portal berhasil dipublish ke Google Sheets!');
      return { ok: true, ...res };
    } catch (err) {
      setSyncStatus('error');
      addToast(`Gagal sinkronisasi ke backend: ${err.message}`, 'error');
      return { ok: false, error: err.message };
    }
  }, [currentUser, appState, addToast]);

  const pullFromBackend = useCallback(async () => {
    if (!currentUser) return { ok: false };
    setSyncStatus('syncing');
    try {
      const res = await apiService.fetchFullState(currentUser.googleEmail);
      if (res?.skipped) {
        setSyncStatus('idle');
        addToast('Atur dan simpan URL endpoint Apps Script terlebih dahulu', 'error');
        return { ok: false };
      }
      if (res.ok && res.state) {
        setAppState(res.state);
        setSyncStatus('synced');
        addToast('Data terbaru berhasil ditarik dari Google Sheets!');
        return { ok: true, ...res };
      }
      setSyncStatus('error');
      return { ok: false };
    } catch (err) {
      setSyncStatus('error');
      addToast(`Gagal menarik data: ${err.message}`, 'error');
      return { ok: false, error: err.message };
    }
  }, [currentUser, addToast]);

  const storeValue = useMemo(
    () => ({
      appState: exposedAppState,
      currentUser,
      hasRegisteredAdmin,
      activeNav: effectiveActiveNav,
      setActiveNav: safeSetActiveNav,
      isPublicMode: effectivePublicMode,
      togglePublicMode,
      registerAccount,
      loginAccount,
      logoutAccount,
      isMobileSidebarOpen,
      setIsMobileSidebarOpen,
      toasts,
      addToast,
      dismissToast,
      syncStatus,
      toggleDarkMode,
      updateProfile,
      uploadProfileImage,
      updateAppearance,
      upsertLink,
      deleteLink,
      togglePinLink,
      toggleVisibilityLink,
      reorderLinks,
      moveLinkStep,
      recordLinkAction,
      copyLinkUrl,
      addCategory,
      deleteCategory,
      markNotificationsRead,
      importStateJson,
      resetAnalyticsOnly,
      resetToDefaultState,
      clearDemoData,
      pushAllToBackend,
      pullFromBackend,
    }),
    [
      exposedAppState,
      currentUser,
      hasRegisteredAdmin,
      effectiveActiveNav,
      safeSetActiveNav,
      effectivePublicMode,
      togglePublicMode,
      registerAccount,
      loginAccount,
      logoutAccount,
      isMobileSidebarOpen,
      toasts,
      addToast,
      dismissToast,
      syncStatus,
      toggleDarkMode,
      updateProfile,
      uploadProfileImage,
      updateAppearance,
      upsertLink,
      deleteLink,
      togglePinLink,
      toggleVisibilityLink,
      reorderLinks,
      moveLinkStep,
      recordLinkAction,
      copyLinkUrl,
      addCategory,
      deleteCategory,
      markNotificationsRead,
      importStateJson,
      resetAnalyticsOnly,
      resetToDefaultState,
      clearDemoData,
      pushAllToBackend,
      pullFromBackend,
    ]
  );

  const searchValue = useMemo(
    () => ({
      searchQuery,
      setSearchQuery,
      activeCategory,
      setActiveCategory,
    }),
    [searchQuery, activeCategory]
  );

  return (
    <LinksStoreContext.Provider value={storeValue}>
      <SearchContext.Provider value={searchValue}>{children}</SearchContext.Provider>
    </LinksStoreContext.Provider>
  );
}

export function useLinksStore() {
  const ctx = useContext(LinksStoreContext);
  if (!ctx) throw new Error('useLinksStore must be used inside LinksStoreProvider');
  return ctx;
}

export function useSearchFilter() {
  const ctx = useContext(SearchContext);
  if (!ctx) throw new Error('useSearchFilter must be used inside LinksStoreProvider');
  return ctx;
}
