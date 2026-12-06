import React from 'react';
import { Zap, Pencil, Plus, ExternalLink, QrCode } from 'lucide-react';

export default function QuickActions({
  onEditProfile,
  onAddLink,
  onViewPublic,
  onShareQr,
}) {
  const actions = [
    {
      id: 'edit-profile',
      label: 'Edit Profile',
      icon: Pencil,
      onClick: onEditProfile,
      accent: 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-500/15',
    },
    {
      id: 'add-link',
      label: 'Add Link',
      icon: Plus,
      onClick: onAddLink,
      accent: 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-500/15',
    },
    {
      id: 'view-public',
      label: 'View Public',
      icon: ExternalLink,
      onClick: onViewPublic,
      accent: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/15',
    },
    {
      id: 'share-qr',
      label: 'Share QR',
      icon: QrCode,
      onClick: onShareQr,
      accent: 'text-cyan-600 dark:text-cyan-400 bg-cyan-50 dark:bg-cyan-500/15',
    },
  ];

  return (
    <section className="rounded-3xl glass-card card-3d-surface card-3d-enter p-5">
      <div className="flex items-center gap-2 mb-3.5">
        <Zap className="w-4 h-4 text-amber-500 fill-amber-400" />
        <h2 className="text-base font-bold text-slate-900 dark:text-white">Quick Actions</h2>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4 gap-2.5">
        {actions.map((act) => {
          const Icon = act.icon;
          return (
            <button
              key={act.id}
              type="button"
              onClick={act.onClick}
              className="flex flex-col items-center justify-center gap-2 py-3 px-2 rounded-2xl btn-3d-glass cursor-pointer group"
            >
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shadow-[0_2px_0_rgba(15,23,42,0.08),inset_0_1px_0_rgba(255,255,255,0.7)] dark:shadow-[0_2px_0_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.12)] transition-transform group-hover:scale-105 ${act.accent}`}
              >
                <Icon className="w-4 h-4" />
              </div>
              <span className="text-[11px] font-bold text-slate-700 dark:text-slate-100 text-center leading-tight">
                {act.label}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
