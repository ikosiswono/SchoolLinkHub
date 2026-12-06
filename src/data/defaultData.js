export const DEFAULT_PROFILE = {
  name: 'Portal Sekolah',
  verified: false,
  role: 'Direktori Tautan & Google Drive Sekolah',
  institution: 'Portal Resmi Sekolah',
  location: 'Belum dikonfigurasi',
  tagline: 'Terhubung, Terorganisir, dan Transparan',
  avatarUrl: '/images/avatar-operator.jpg',
  bannerUrl: '/images/school-banner.jpg',
  publicSlug: 'portal-sekolah',
  registeredEmail: '',
  socials: [],
};

export const DEFAULT_CATEGORIES = [
  {
    id: 'Administrasi & Surat',
    name: 'Administrasi & Surat',
    description: 'Folder Drive utama, arsip surat masuk/keluar, SK guru, dan administrasi sekolah.',
    theme: 'blue',
    iconName: 'FolderOpen',
  },
  {
    id: 'Dokumentasi & Media',
    name: 'Dokumentasi & Media',
    description: 'Album foto & video kegiatan siswa, upacara, serta dokumentasi lomba.',
    theme: 'cyan',
    iconName: 'Images',
  },
  {
    id: 'Sarpras & Proyek',
    name: 'Sarpras & Proyek',
    description: 'Laporan sarana prasarana, inventaris aset, dan transparansi pembangunan.',
    theme: 'amber',
    iconName: 'HardHat',
  },
  {
    id: 'Website & Layanan',
    name: 'Website & Layanan',
    description: 'Portal web resmi, formulir PPDB, dan layanan informasi publik sekolah.',
    theme: 'purple',
    iconName: 'Globe',
  },
];

export const DEFAULT_LINKS = [];

export function createZeroAnalytics() {
  return {
    baseTotalClicks: 0,
    visitors: 0,
    uniqueClicks: 0,
    trends: {
      clicks: 0,
      visitors: 0,
      unique: 0,
    },
    weeklySeries: [
      { day: 'Sen', clicks: 0, visitors: 0, growth: 0 },
      { day: 'Sel', clicks: 0, visitors: 0, growth: 0 },
      { day: 'Rab', clicks: 0, visitors: 0, growth: 0 },
      { day: 'Kam', clicks: 0, visitors: 0, growth: 0 },
      { day: 'Jum', clicks: 0, visitors: 0, growth: 0 },
      { day: 'Sab', clicks: 0, visitors: 0, growth: 0 },
      { day: 'Min', clicks: 0, visitors: 0, growth: 0 },
    ],
    recentLogs: [],
  };
}

export const DEFAULT_ANALYTICS = createZeroAnalytics();

export const DEFAULT_APPEARANCE = {
  darkMode: false,
  cardDensity: 'comfortable', // 'comfortable' | 'compact'
  glassIntensity: 'high',
  showClickCounts: true,
  highlightLinkId: '',
};

export const DEFAULT_NOTIFICATIONS = [];

export const DEFAULT_APP_STATE = {
  version: '3.0.0',
  hasRegisteredAdmin: false,
  profile: DEFAULT_PROFILE,
  categories: DEFAULT_CATEGORIES,
  links: DEFAULT_LINKS,
  analytics: createZeroAnalytics(),
  appearance: DEFAULT_APPEARANCE,
  notifications: DEFAULT_NOTIFICATIONS,
};

export const EMPTY_PRODUCTION_STATE = DEFAULT_APP_STATE;
