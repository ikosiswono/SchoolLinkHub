/**
 * Centralized theme palette and smart Google Drive URL parser.
 * Ensures zero duplicated styling or classification branches across components.
 */

export const CARD_THEMES = {
  blue: {
    id: 'blue',
    label: 'Biru Resmi',
    lightBg: 'bg-gradient-to-r from-white/88 via-[#f2f7ff]/88 to-[#e3eeff]/85',
    darkBg: 'dark:bg-gradient-to-r dark:from-[#102042]/82 dark:via-[#122652]/82 dark:to-[#163066]/78',
    border: 'border-white/95 dark:border-blue-400/20 hover:border-blue-300/90 dark:hover:border-blue-400/45',
    iconBg: 'bg-gradient-to-b from-blue-400 via-blue-500 to-blue-700 text-white shadow-[0_4px_0_#1d4ed8,0_8px_16px_rgba(37,99,235,0.28),inset_0_1.5px_0_rgba(255,255,255,0.45)]',
    badgeBg: 'bg-blue-50 text-blue-700 border-blue-200/80 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-400/25',
    arrowBtn: 'bg-gradient-to-b from-[#3b8bff] via-[#1668ff] to-[#0b4fd6] text-white border border-white/25 shadow-[0_4px_0_#083aa3,0_8px_18px_rgba(22,104,255,0.35),inset_0_1.5px_0_rgba(255,255,255,0.48)] hover:-translate-y-0.5 hover:shadow-[0_5px_0_#083aa3,0_12px_22px_rgba(22,104,255,0.45),inset_0_1.5px_0_rgba(255,255,255,0.55)] active:translate-y-[2px] active:shadow-[0_1.5px_0_#083aa3,0_3px_8px_rgba(22,104,255,0.28)]',
    dotColor: 'bg-blue-500',
  },
  cyan: {
    id: 'cyan',
    label: 'Cyan Dokumentasi',
    lightBg: 'bg-gradient-to-r from-white/88 via-[#f0fbff]/88 to-[#ddf4ff]/85',
    darkBg: 'dark:bg-gradient-to-r dark:from-[#0e213d]/82 dark:via-[#10284a]/82 dark:to-[#13325c]/78',
    border: 'border-white/95 dark:border-cyan-400/20 hover:border-cyan-300/90 dark:hover:border-cyan-400/45',
    iconBg: 'bg-gradient-to-b from-cyan-400 via-cyan-500 to-blue-600 text-white shadow-[0_4px_0_#0369a1,0_8px_16px_rgba(14,165,233,0.28),inset_0_1.5px_0_rgba(255,255,255,0.5)]',
    badgeBg: 'bg-cyan-50 text-cyan-700 border-cyan-200/80 dark:bg-cyan-500/15 dark:text-cyan-300 dark:border-cyan-400/25',
    arrowBtn: 'bg-gradient-to-b from-[#38bdf8] via-[#0ea5e9] to-[#1668ff] text-white border border-white/25 shadow-[0_4px_0_#0369a1,0_8px_18px_rgba(14,165,233,0.35),inset_0_1.5px_0_rgba(255,255,255,0.5)] hover:-translate-y-0.5 hover:shadow-[0_5px_0_#0369a1,0_12px_22px_rgba(14,165,233,0.45),inset_0_1.5px_0_rgba(255,255,255,0.58)] active:translate-y-[2px] active:shadow-[0_1.5px_0_#0369a1,0_3px_8px_rgba(14,165,233,0.28)]',
    dotColor: 'bg-cyan-500',
  },
  amber: {
    id: 'amber',
    label: 'Kuning Hangat (Sarpras)',
    lightBg: 'bg-gradient-to-r from-white/88 via-[#fffaf0]/90 to-[#fef0cf]/85',
    darkBg: 'dark:bg-gradient-to-r dark:from-[#211d18]/82 dark:via-[#2a2318]/82 dark:to-[#332917]/78',
    border: 'border-white/95 dark:border-amber-400/20 hover:border-amber-300/90 dark:hover:border-amber-400/45',
    iconBg: 'bg-gradient-to-b from-amber-300 via-amber-400 to-orange-500 text-white shadow-[0_4px_0_#c2410c,0_8px_16px_rgba(245,158,11,0.3),inset_0_1.5px_0_rgba(255,255,255,0.6)]',
    badgeBg: 'bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-400/25',
    arrowBtn: 'bg-gradient-to-b from-[#fbbf24] via-[#f59e0b] to-[#d97706] text-white border border-white/30 shadow-[0_4px_0_#92400e,0_8px_18px_rgba(245,158,11,0.35),inset_0_1.5px_0_rgba(255,255,255,0.55)] hover:-translate-y-0.5 hover:shadow-[0_5px_0_#92400e,0_12px_22px_rgba(245,158,11,0.45),inset_0_1.5px_0_rgba(255,255,255,0.62)] active:translate-y-[2px] active:shadow-[0_1.5px_0_#92400e,0_3px_8px_rgba(245,158,11,0.28)]',
    dotColor: 'bg-amber-500',
  },
  emerald: {
    id: 'emerald',
    label: 'Hijau Emerald (Drive/Sheets)',
    lightBg: 'bg-gradient-to-r from-white/88 via-[#f0fdf7]/90 to-[#d9f9eb]/85',
    darkBg: 'dark:bg-gradient-to-r dark:from-[#0f2529]/82 dark:via-[#112d31]/82 dark:to-[#13383b]/78',
    border: 'border-white/95 dark:border-emerald-400/20 hover:border-emerald-300/90 dark:hover:border-emerald-400/45',
    iconBg: 'bg-gradient-to-b from-emerald-400 via-emerald-500 to-teal-700 text-white shadow-[0_4px_0_#0f766e,0_8px_16px_rgba(16,185,129,0.28),inset_0_1.5px_0_rgba(255,255,255,0.45)]',
    badgeBg: 'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-400/25',
    arrowBtn: 'bg-gradient-to-b from-[#34d399] via-[#10b981] to-[#0d9488] text-white border border-white/25 shadow-[0_4px_0_#065f46,0_8px_18px_rgba(16,185,129,0.35),inset_0_1.5px_0_rgba(255,255,255,0.48)] hover:-translate-y-0.5 hover:shadow-[0_5px_0_#065f46,0_12px_22px_rgba(16,185,129,0.45),inset_0_1.5px_0_rgba(255,255,255,0.55)] active:translate-y-[2px] active:shadow-[0_1.5px_0_#065f46,0_3px_8px_rgba(16,185,129,0.28)]',
    dotColor: 'bg-emerald-500',
  },
  purple: {
    id: 'purple',
    label: 'Ungu Proyek',
    lightBg: 'bg-gradient-to-r from-white/88 via-[#f8f5ff]/90 to-[#ece4ff]/85',
    darkBg: 'dark:bg-gradient-to-r dark:from-[#1a183b]/82 dark:via-[#211d4a]/82 dark:to-[#292259]/78',
    border: 'border-white/95 dark:border-purple-400/20 hover:border-purple-300/90 dark:hover:border-purple-400/45',
    iconBg: 'bg-gradient-to-b from-violet-400 via-violet-500 to-purple-700 text-white shadow-[0_4px_0_#5b21b6,0_8px_16px_rgba(124,58,237,0.28),inset_0_1.5px_0_rgba(255,255,255,0.45)]',
    badgeBg: 'bg-purple-50 text-purple-700 border-purple-200/80 dark:bg-purple-500/15 dark:text-purple-300 dark:border-purple-400/25',
    arrowBtn: 'bg-gradient-to-b from-[#a78bfa] via-[#7c3aed] to-[#5b21b6] text-white border border-white/25 shadow-[0_4px_0_#4c1d95,0_8px_18px_rgba(124,58,237,0.35),inset_0_1.5px_0_rgba(255,255,255,0.45)] hover:-translate-y-0.5 hover:shadow-[0_5px_0_#4c1d95,0_12px_22px_rgba(124,58,237,0.45),inset_0_1.5px_0_rgba(255,255,255,0.52)] active:translate-y-[2px] active:shadow-[0_1.5px_0_#4c1d95,0_3px_8px_rgba(124,58,237,0.28)]',
    dotColor: 'bg-purple-500',
  },
  indigo: {
    id: 'indigo',
    label: 'Indigo Drive',
    lightBg: 'bg-gradient-to-r from-white/88 via-[#f3f5ff]/90 to-[#e4e8ff]/85',
    darkBg: 'dark:bg-gradient-to-r dark:from-[#121a3d]/82 dark:via-[#17214d]/82 dark:to-[#1d295e]/78',
    border: 'border-white/95 dark:border-indigo-400/20 hover:border-indigo-300/90 dark:hover:border-indigo-400/45',
    iconBg: 'bg-gradient-to-b from-indigo-400 via-indigo-500 to-blue-800 text-white shadow-[0_4px_0_#312e81,0_8px_16px_rgba(79,70,229,0.28),inset_0_1.5px_0_rgba(255,255,255,0.45)]',
    badgeBg: 'bg-indigo-50 text-indigo-700 border-indigo-200/80 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-400/25',
    arrowBtn: 'bg-gradient-to-b from-[#818cf8] via-[#4f46e5] to-[#3730a3] text-white border border-white/25 shadow-[0_4px_0_#1e1b4b,0_8px_18px_rgba(79,70,229,0.35),inset_0_1.5px_0_rgba(255,255,255,0.45)] hover:-translate-y-0.5 hover:shadow-[0_5px_0_#1e1b4b,0_12px_22px_rgba(79,70,229,0.45),inset_0_1.5px_0_rgba(255,255,255,0.52)] active:translate-y-[2px] active:shadow-[0_1.5px_0_#1e1b4b,0_3px_8px_rgba(79,70,229,0.28)]',
    dotColor: 'bg-indigo-500',
  },
  sky: {
    id: 'sky',
    label: 'Biru Langit (Docs)',
    lightBg: 'bg-gradient-to-r from-white/88 via-[#f0f9ff]/90 to-[#dff1ff]/85',
    darkBg: 'dark:bg-gradient-to-r dark:from-[#0e203a]/82 dark:via-[#112747]/82 dark:to-[#143056]/78',
    border: 'border-white/95 dark:border-sky-400/20 hover:border-sky-300/90 dark:hover:border-sky-400/45',
    iconBg: 'bg-gradient-to-b from-sky-300 via-sky-500 to-blue-700 text-white shadow-[0_4px_0_#0369a1,0_8px_16px_rgba(2,132,199,0.28),inset_0_1.5px_0_rgba(255,255,255,0.5)]',
    badgeBg: 'bg-sky-50 text-sky-700 border-sky-200/80 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-400/25',
    arrowBtn: 'bg-gradient-to-b from-[#38bdf8] via-[#0284c7] to-[#1d4ed8] text-white border border-white/25 shadow-[0_4px_0_#0c4a6e,0_8px_18px_rgba(2,132,199,0.35),inset_0_1.5px_0_rgba(255,255,255,0.48)] hover:-translate-y-0.5 hover:shadow-[0_5px_0_#0c4a6e,0_12px_22px_rgba(2,132,199,0.45),inset_0_1.5px_0_rgba(255,255,255,0.55)] active:translate-y-[2px] active:shadow-[0_1.5px_0_#0c4a6e,0_3px_8px_rgba(2,132,199,0.28)]',
    dotColor: 'bg-sky-500',
  },
  slate: {
    id: 'slate',
    label: 'Slate Minimal',
    lightBg: 'bg-gradient-to-r from-white/90 via-[#f6f9ff]/90 to-[#edf2fb]/88',
    darkBg: 'dark:bg-gradient-to-r dark:from-[#121b30]/82 dark:via-[#16213b]/82 dark:to-[#1a2846]/78',
    border: 'border-white/95 dark:border-slate-400/20 hover:border-slate-300/90 dark:hover:border-slate-400/40',
    iconBg: 'bg-gradient-to-b from-[#2c4e8c] via-[#1b366a] to-[#0a1938] text-white shadow-[0_4px_0_#050d21,0_8px_16px_rgba(11,23,54,0.25),inset_0_1.5px_0_rgba(255,255,255,0.3)]',
    badgeBg: 'bg-slate-100 text-slate-700 border-slate-200/80 dark:bg-slate-700/40 dark:text-slate-300 dark:border-slate-600/40',
    arrowBtn: 'bg-gradient-to-b from-[#254580] via-[#0f244d] to-[#071636] text-white border border-white/20 shadow-[0_4px_0_#03091a,0_8px_18px_rgba(7,22,54,0.35),inset_0_1.5px_0_rgba(255,255,255,0.35)] hover:-translate-y-0.5 hover:shadow-[0_5px_0_#03091a,0_12px_22px_rgba(22,104,255,0.32),inset_0_1.5px_0_rgba(255,255,255,0.42)] active:translate-y-[2px] active:shadow-[0_1.5px_0_#03091a,0_3px_8px_rgba(7,22,54,0.25)]',
    dotColor: 'bg-slate-500',
  },
};

export const DRIVE_RULES = [
  {
    match: /drive\.google\.com\/drive\/(u\/\d+\/)?folders/i,
    type: 'drive_folder',
    label: 'Folder Drive',
    shortBadge: 'Folder Drive',
    description: 'Folder Google Drive Sekolah',
    iconName: 'FolderOpen',
    accentTheme: 'blue',
    suggestedCategory: 'Administrasi & Surat',
    isDrive: true,
  },
  {
    match: /docs\.google\.com\/spreadsheets/i,
    type: 'google_sheets',
    label: 'Google Sheets',
    shortBadge: 'Spreadsheet',
    description: 'Data / Keuangan / Absensi',
    iconName: 'FileSpreadsheet',
    accentTheme: 'emerald',
    suggestedCategory: 'Administrasi & Surat',
    isDrive: true,
  },
  {
    match: /docs\.google\.com\/document/i,
    type: 'google_docs',
    label: 'Google Docs',
    shortBadge: 'Dokumen',
    description: 'Surat / Laporan Sekolah',
    iconName: 'FileText',
    accentTheme: 'sky',
    suggestedCategory: 'Administrasi & Surat',
    isDrive: true,
  },
  {
    match: /docs\.google\.com\/forms/i,
    type: 'google_forms',
    label: 'Google Forms',
    shortBadge: 'Formulir',
    description: 'Formulir / Pendaftaran',
    iconName: 'ClipboardList',
    accentTheme: 'purple',
    suggestedCategory: 'Website & Layanan',
    isDrive: true,
  },
  {
    match: /docs\.google\.com\/presentation/i,
    type: 'google_slides',
    label: 'Google Slides',
    shortBadge: 'Presentasi',
    description: 'Materi & Presentasi Rapat',
    iconName: 'Presentation',
    accentTheme: 'amber',
    suggestedCategory: 'Dokumentasi & Media',
    isDrive: true,
  },
  {
    match: /drive\.google\.com\/(file|open|uc)|photos\.google\.com/i,
    type: 'drive_file',
    label: 'File Drive',
    shortBadge: 'File Drive',
    description: 'PDF / Video / Album / Arsip',
    iconName: 'FileArchive',
    accentTheme: 'indigo',
    suggestedCategory: 'Dokumentasi & Media',
    isDrive: true,
  },
];

export const DEFAULT_LINK_CLASSIFICATION = {
  type: 'website',
  label: 'Website / Tautan Umum',
  shortBadge: 'Website',
  description: 'Portal Eksternal / Tautan Web',
  iconName: 'Globe',
  accentTheme: 'slate',
  suggestedCategory: 'Website & Layanan',
  isDrive: false,
};

/**
 * Ensures URL has a valid scheme, prepending https:// when omitted.
 */
export function normalizeUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (/^(https?:\/\/|mailto:|tel:)/i.test(trimmed)) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

/**
 * Validates whether the provided string can be normalized into a valid HTTP/HTTPS/mailto URL.
 */
export function isValidUrl(rawUrl) {
  const normalized = normalizeUrl(rawUrl);
  if (!normalized) return false;
  if (/^(mailto:|tel:)/i.test(normalized)) return normalized.length > 7;
  try {
    const parsed = new URL(normalized);
    return Boolean(parsed.hostname && parsed.hostname.includes('.'));
  } catch {
    return false;
  }
}

/**
 * Classifies a URL into Google Drive resource types or general web links.
 */
export function parseDriveUrl(rawUrl) {
  const normalized = normalizeUrl(rawUrl);
  for (const rule of DRIVE_RULES) {
    if (rule.match.test(normalized)) {
      return {
        ...rule,
        normalizedUrl: normalized,
      };
    }
  }
  return {
    ...DEFAULT_LINK_CLASSIFICATION,
    normalizedUrl: normalized,
  };
}

/**
 * Helper to look up theme styles safely with fallback to blue.
 */
export function getCardTheme(themeKey) {
  return CARD_THEMES[themeKey] || CARD_THEMES.blue;
}

/**
 * Formats large click counts concisely (e.g., 24800 -> "24.8K").
 */
export function formatCompactNumber(num) {
  const n = Number(num) || 0;
  if (n >= 1000000) return `${(n / 1000000).toFixed(1).replace(/\.0$/, '')}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(n);
}
