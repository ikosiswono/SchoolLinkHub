import React from 'react';
import { BarChart3, Clock, TrendingUp, MousePointerClick } from 'lucide-react';
import AnalyticsWidget from '../AnalyticsWidget';
import IconResolver from '../IconResolver';
import { useLinksStore } from '../../store/useLinksStore';
import { formatCompactNumber, getCardTheme } from '../../utils/driveParser';

export default function AnalyticsView() {
  const { appState, setActiveNav } = useLinksStore();
  const { links, categories, analytics } = appState;

  const sortedLinks = [...links].sort(
    (a, b) => (Number(b.clicks) || 0) - (Number(a.clicks) || 0)
  );
  const realTotalClicks = links.reduce((sum, l) => sum + (Number(l.clicks) || 0), 0);
  const maxClicks = Number(sortedLinks[0]?.clicks) || 0;

  return (
    <div className="space-y-6 mt-2">
      <div className="rounded-3xl glass-card p-5 sm:p-6 flex items-center gap-3.5">
        <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white flex items-center justify-center shadow-lg shadow-blue-500/25">
          <BarChart3 className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
            Statistik &amp; Analitik Portal
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Pantau folder Google Drive yang paling sering diakses guru, wali murid, dan pengawas.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 space-y-5">
          <AnalyticsWidget
            analytics={analytics}
            totalClicks={realTotalClicks}
            onViewDetail={() => setActiveNav('analytics')}
          />

          {/* Category Breakdown */}
          <div className="rounded-3xl glass-card p-5">
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-500" />
              <span>Distribusi Klik per Kategori</span>
            </h2>
            <div className="space-y-3">
              {categories.map((cat) => {
                const catClicks = links
                  .filter((l) => l.category === cat.name)
                  .reduce((sum, l) => sum + (Number(l.clicks) || 0), 0);
                const pct =
                  realTotalClicks > 0 ? Math.round((catClicks / realTotalClicks) * 100) : 0;
                const theme = getCardTheme(cat.theme);
                return (
                  <div key={cat.id}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-semibold text-slate-700 dark:text-slate-200">
                        {cat.name}
                      </span>
                      <span className="font-bold text-slate-900 dark:text-white">
                        {formatCompactNumber(catClicks)} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200/70 dark:bg-white/10 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${theme.dotColor} transition-all duration-300`}
                        style={{ width: `${pct === 0 ? 0 : Math.max(4, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Top Links + Activity Logs */}
        <div className="lg:col-span-7 space-y-5">
          <div className="rounded-3xl glass-card p-5 sm:p-6">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
              <MousePointerClick className="w-4 h-4 text-blue-600" />
              <span>Peringkat Tautan Terpopuler</span>
            </h2>

            <div className="space-y-3.5">
              {sortedLinks.map((item, idx) => {
                const itemClicks = Number(item.clicks) || 0;
                const pct = maxClicks > 0 ? Math.round((itemClicks / maxClicks) * 100) : 0;
                const theme = getCardTheme(item.theme);
                return (
                  <div key={item.id} className="flex items-center gap-3">
                    <span className="w-5 text-xs font-extrabold text-slate-400">
                      #{idx + 1}
                    </span>
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${theme.iconBg}`}
                    >
                      <IconResolver name={item.iconName} className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 text-xs mb-1">
                        <span className="font-bold text-slate-800 dark:text-slate-100 truncate">
                          {item.title}
                        </span>
                        <span className="font-extrabold text-blue-600 dark:text-blue-400 shrink-0">
                          {formatCompactNumber(itemClicks)} klik
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-200/70 dark:bg-white/10 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#1668FF] to-cyan-400 transition-all duration-300"
                          style={{ width: `${itemClicks === 0 ? 0 : Math.max(6, pct)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-3xl glass-card p-5 sm:p-6">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white mb-3.5 flex items-center gap-2">
              <Clock className="w-4 h-4 text-indigo-500" />
              <span>Log Aktivitas Terbaru</span>
            </h2>
            {(analytics.recentLogs || []).length > 0 ? (
              <div className="space-y-2">
                {analytics.recentLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-white/60 dark:bg-white/5 border border-white/80 dark:border-white/10 text-xs"
                  >
                    <div className="font-semibold text-slate-800 dark:text-slate-100">
                      {log.linkTitle}
                      <span className="ml-2 px-2 py-0.5 rounded-full text-[10px] bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-300 font-bold">
                        {log.action}
                      </span>
                    </div>
                    <div className="text-slate-500 dark:text-slate-400">
                      {log.source} • {log.time}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
                Belum ada aktivitas klik. Statistik akan tercatat otomatis saat pengunjung membuka tautan.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
